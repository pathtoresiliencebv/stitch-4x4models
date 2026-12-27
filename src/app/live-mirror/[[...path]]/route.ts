import { unstable_cache } from "next/cache";
import { finishMirrorSeo } from "@/lib/mirror-seo";
import { bridgeSecret, hasCmsConnection, requestEntity } from "@/lib/base44-transport";
import { readFile } from "node:fs/promises";
import path from "node:path";
import manifest from "@/data/live-mirror/manifest.json";
import { mirrorCssVarsForHref } from "@/data/live-mirror/image-map";
import {
  localeForPublicPathname,
  movedDutchArticle,
  publicPathForLocale,
  stripSupportedLocalePrefix,
  type Locale,
} from "@/lib/i18n-routing";
import {
  alternateLocalePath,
  base44ContentPathname,
  isUsableBase44MirrorContent,
  resolveMirrorContentPathname,
  sanitizeBase44MirrorFragment,
  selectBase44MirrorRecord,
} from "@/lib/live-mirror-route-utils";
import { searchLiveMirror, type SearchResult } from "@/lib/live-mirror-search";
import {
  applyMirrorCmsContent,
  mirrorCmsFallbackBundle,
  type MirrorCmsBundle,
} from "@/lib/mirror-cms";
import {
  applyPublishedBlogPosts,
  blogSurfaceForPost,
  publishedPostsForLocale,
  extractStructuredArticleContent,
  isBlogPublicSurface,
  needsStructuredArticleFallback,
} from "@/lib/mirror-blog";
import { applyVehicleCarousels } from "@/lib/mirror-carousels";
import type { WebsiteCard, WebsitePage, WebsiteSection } from "@/types/base44";
import type { BlogPost } from "@/types/blog";
import type { SiteContent } from "@/types/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type MirrorManifest = {
  pages: Record<string, string>;
};

type Base44WebsitePage = WebsitePage;

type Base44ListResponse<T> = {
  records?: T[];
};

type Base44ReadResult<T> = {
  records: T[];
  status: "ok" | "not-requested" | "missing-key" | `http-${number}` | "network-error";
};

type MirrorSource =
  | "base44-full"
  | "base44-fragment"
  | "base44-structured"
  | "local";

type Base44MirrorPage = {
  html: string;
  source: Exclude<MirrorSource, "local">;
  cms: MirrorCmsBundle;
};

const SITE_ORIGIN = "https://www.4x4models.com";

const mobileNavItems = {
  nl: [
    ["Merken", "/merken"],
    ["Amerikaans", "/amerikaans"],
    ["Collecties", "/collecties"],
    ["Blog", "/blog"],
    ["Journal", "/journal"],
    ["Forum", "/forum"],
    ["Shop", "/shop"],
    ["Leren", "/leren"],
    ["Over ons", "/over-ons"],
  ],
  en: [
    ["Brands", "/merken"],
    ["American", "/amerikaans"],
    ["Collections", "/collecties"],
    ["Blog", "/blog"],
    ["Journal", "/journal"],
    ["Forum", "/forum"],
    ["Shop", "/shop"],
    ["Learn", "/leren"],
    ["About", "/over-ons"],
  ],
} satisfies Record<Locale, [string, string][]>;

const searchSuggestions = {
  nl: [
    "Hummer H2",
    "Toyota Land Cruiser",
    "Land Rover Defender",
    "differentiëel",
    "overlanding",
    "Mercedes G",
    "Jimny",
    "elektrische 4x4",
  ],
  en: [
    "Hummer H2",
    "Toyota Land Cruiser",
    "Land Rover Defender",
    "differential",
    "overlanding",
    "Mercedes G",
    "Jimny",
    "electric 4x4",
  ],
} satisfies Record<Locale, string[]>;

const searchCopy = {
  nl: {
    eyebrow: "4x4models zoeken",
    title: "Zoek door het complete 4x4 dossier.",
    intro: "Vind merken, modellen, collecties, artikelen, forumtopics en shop-items in één snelle zoeklaag.",
    placeholder: "Zoek Hummer, Land Cruiser, techniek...",
    button: "Zoeken",
    compactLabel: "Zoeken",
    suggestions: "Populaire zoekopdrachten",
    emptyTitle: "Begin met zoeken.",
    emptyText: "Typ een merk, model, techniekterm of collectie. De resultaten komen uit de bestaande 4x4models pagina's.",
    noResultsTitle: "Geen resultaten gevonden.",
    noResultsText: "Probeer een merknaam, modelnaam of bredere off-road term.",
    resultsSingular: "resultaat",
    resultsPlural: "resultaten",
    resultAction: "Bekijk pagina",
    metaTitle: "Zoeken",
    metaDescription: "Zoek door merken, modellen, artikelen, collecties, forumtopics en shop-items op 4x4models.",
  },
  en: {
    eyebrow: "4x4models search",
    title: "Search the full 4x4 dossier.",
    intro: "Find brands, model pages, collections, articles, forum threads and shop items from one fast search layer.",
    placeholder: "Search Hummer, Land Cruiser, suspension...",
    button: "Search",
    compactLabel: "Search",
    suggestions: "Popular searches",
    emptyTitle: "Start searching.",
    emptyText: "Type a brand, model, technical term or collection. Results are built from the existing 4x4models pages.",
    noResultsTitle: "No results found.",
    noResultsText: "Try a brand name, model name or broader off-road term.",
    resultsSingular: "result",
    resultsPlural: "results",
    resultAction: "View page",
    metaTitle: "Search",
    metaDescription: "Search brands, models, articles, collections, forum threads and shop items on 4x4models.",
  },
} satisfies Record<Locale, Record<string, string>>;

function injectMirrorOverrides(html: string) {
  const href = "/mirror-overrides.css";
  if (html.includes(href)) return html;
  return html.replace("</head>", `<link rel="stylesheet" href="${href}"/></head>`);
}

function addPremiumBodyClass(html: string) {
  return html.replace('<body class="', '<body class="mirror-premium ');
}

function fixMirrorA11ySemantics(html: string) {
  return html.replaceAll('<span aria-label="Recent"', '<span role="img" aria-label="Recent"').replace(
    /(<div class="mt-5 flex items-center gap-2") role="list"(?= aria-label="(?:Volg|Follow))/g,
    '$1 role="navigation"',
  );
}

function rewriteBrandAssets(html: string) {
  return html
    .replace(/<link rel="icon"[^>]*>/g, "")
    .replace(/<link rel="apple-touch-icon"[^>]*>/g, "")
    .replace(
      "</head>",
      '<link rel="icon" href="/favicon.ico" sizes="32x32" type="image/x-icon"/><link rel="apple-touch-icon" href="/images/brand/icon.png" sizes="180x180"/></head>'
    )
    .replaceAll('src="/images/brand/logo.svg"', 'src="/images/brand/logo.png"')
    .replaceAll('href="/images/brand/logo.svg"', 'href="/images/brand/logo.png"')
    .replace(
      '<div class="text-base tracking-tightest font-medium text-ink">4x4models<span class="text-accent">.</span></div>',
      '<a class="footer-brand-logo inline-flex no-underline" aria-label="4x4models" href="/"><img src="/images/brand/logo.png" alt="4x4models"/></a>'
    )
    .replace(
      "<span>Gebouwd met Next.js · Statisch gegenereerd</span>",
      '<span>Powered by <a class="powered-by-link" href="https://jasonmohabali.com" target="_blank" rel="noopener noreferrer">jasonmohabali.com</a></span>'
    )
    .replace(
      "<span>Built with Next.js · Statically generated</span>",
      '<span>Powered by <a class="powered-by-link" href="https://jasonmohabali.com" target="_blank" rel="noopener noreferrer">jasonmohabali.com</a></span>'
    );
}

function localizedPath(pathname: string, locale: Locale) {
  return publicPathForLocale(pathname, locale);
}

function languageSwitchHref(pathname: string, targetLocale: Locale) {
  const href = alternateLocalePath(pathname, targetLocale);
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}lang=${targetLocale}`;
}

function languageSwitcherHtml(pathname: string) {
  const locale = localeForPublicPathname(pathname);
  const nlClass = locale === "nl" ? " is-active" : "";
  const enClass = locale === "en" ? " is-active" : "";
  const label = locale === "nl" ? "Taalkeuze" : "Language";

  return [
    `<div class="language-switcher" aria-label="${label}">`,
    `<a class="language-switcher__link${nlClass}" href="${languageSwitchHref(pathname, "nl")}" aria-label="Bekijk de Nederlandse versie"><span aria-hidden="true" class="nl-flag">🇳🇱</span><span>NL</span></a>`,
    '<span class="language-switcher__divider" aria-hidden="true">/</span>',
    `<a class="language-switcher__link${enClass}" href="${languageSwitchHref(pathname, "en")}" aria-label="View the English version"><span>EN</span></a>`,
    "</div>",
  ].join("");
}

function rewriteLanguageSwitcher(html: string, pathname: string) {
  return html.replace(
    /<div class="relative shrink-0">\s*<button\b(?=[^>]*aria-haspopup="listbox")(?=[^>]*aria-label="(?:Taal|Language)")[\s\S]*?<\/button>\s*<\/div>/g,
    languageSwitcherHtml(pathname)
  );
}

function searchPublicPath(locale: Locale) {
  return locale === "nl" ? "/nl/zoeken" : "/search";
}

function isSearchPathname(pathname: string) {
  return pathname === "/search" ||
    pathname === "/zoeken" ||
    pathname === "/nl/zoeken" ||
    pathname === "/nl/search";
}

function searchLocaleForPathname(pathname: string): Locale {
  return pathname === "/nl/zoeken" || pathname === "/nl/search" || pathname === "/zoeken"
    ? "nl"
    : "en";
}

function searchIconSvg() {
  return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M16.5 16.5 L21 21"></path></svg>';
}

function searchHeaderHtml(pathname: string) {
  const locale = localeForPublicPathname(pathname);
  const copy = searchCopy[locale];
  const action = searchPublicPath(locale);

  return [
    '<div class="mirror-search-shell">',
    `<form class="mirror-search-form" action="${action}" method="get" role="search" aria-label="${copy.compactLabel}">`,
    '<label class="mirror-search-label">',
    `<span class="mirror-search-icon">${searchIconSvg()}</span>`,
    `<input class="mirror-search-input" name="q" type="search" placeholder="${copy.placeholder}" autoComplete="off"/>`,
    "</label>",
    `<button class="mirror-search-submit" type="submit">${copy.button}</button>`,
    "</form>",
    `<a class="mirror-search-compact" href="${action}" aria-label="${copy.compactLabel}">${searchIconSvg()}</a>`,
    "</div>",
  ].join("");
}

function injectHeaderSearch(html: string, pathname: string) {
  if (html.includes("mirror-search-shell")) return html;

  return html.replace(
    /(<div class="language-switcher"[\s\S]*?<\/div>)/g,
    `$1${searchHeaderHtml(pathname)}`
  );
}

function mobileNavHtml(pathname: string) {
  const locale = localeForPublicPathname(pathname);
  const currentPath = stripSupportedLocalePrefix(pathname);
  const links = mobileNavItems[locale]
    .map(([label, href]) => {
      const localizedHref = localizedPath(href, locale);
      const isCurrent = currentPath === href || currentPath.startsWith(`${href}/`);
      const currentAttr = isCurrent ? ` aria-current="${currentPath === href ? "page" : "location"}"` : "";
      const currentClass = isCurrent ? " is-active" : "";
      return `<a class="mirror-mobile-nav__link${currentClass}" href="${localizedHref}"${currentAttr}>${label}</a>`;
    })
    .join("");

  return `<nav id="mobile-nav" popover="auto" class="mirror-mobile-nav" aria-label="${locale === "nl" ? "Mobiele navigatie" : "Mobile navigation"}"><div class="mirror-mobile-nav__inner">${links}</div></nav>`;
}

function injectMobileNav(html: string, pathname: string) {
  if (html.includes("mirror-mobile-nav")) return html;
  // Native popovers expose expanded state and handle Escape and outside taps.
  return html.replace(
    /<button\b[^>]*aria-controls="mobile-nav"[^>]*>[\s\S]*?<\/button>/,
    (button) => button.replace(/ aria-expanded="[^"]*"/, "")
      .replace(/ aria-label="[^"]*"/, ' aria-label="Menu" popovertarget="mobile-nav"') + mobileNavHtml(pathname),
  );
}

function rewriteHtmlLang(html: string, locale: Locale) {
  if (/<html\b[^>]*\blang="/i.test(html)) {
    return html.replace(/<html\b([^>]*)\blang="[^"]*"/i, `<html$1lang="${locale}"`);
  }

  return html.replace(/<html\b/i, `<html lang="${locale}"`);
}

function shouldLocalizeHref(pathname: string) {
  return ![
    "/api",
    "/admin",
    "/_next",
    "/live-mirror",
    "/mirror-next-static",
    "/images",
    "/favicons",
    "/brand-kit",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) && ![
    "/favicon.ico",
    "/mirror-overrides.css",
    "/robots.txt",
    "/sitemap.xml",
  ].includes(pathname);
}

function rewriteLocalizedInternalLinks(html: string, locale: Locale) {
  return html.replace(/href="\/([^"#?]*)(\?[^"]*)?"/g, (match, pathPart: string, query = "") => {
    const pathname = `/${pathPart}`;
    if (!shouldLocalizeHref(pathname) || /^\?lang=(nl|en)$/.test(query)) return match;

    return `href="${publicPathForLocale(pathname, locale)}${query}"`;
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readSearchShellPath(locale: Locale, pages: Record<string, string>) {
  if (locale === "en" && pages["/en"]) return "/en";
  return "/";
}

async function readSearchShellHtml(locale: Locale, pages: Record<string, string>) {
  const contentPathname = readSearchShellPath(locale, pages);
  const fileName = pages[contentPathname] || pages["/"];

  if (!fileName) return undefined;

  return {
    contentPathname,
    html: await readLocalMirrorHtml(fileName),
  };
}

function rewriteSearchMetadata(html: string, locale: Locale, query: string) {
  const copy = searchCopy[locale];
  const pageTitle = query
    ? `${query} - ${copy.metaTitle} · 4x4models`
    : `${copy.metaTitle} · 4x4models`;

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\/?>/i,
      `<meta name="description" content="${escapeHtml(copy.metaDescription)}"/>`
    );
}

function resultCountLabel(count: number, locale: Locale) {
  const copy = searchCopy[locale];
  const noun = count === 1 ? copy.resultsSingular : copy.resultsPlural;
  return locale === "nl" ? `${count} ${noun}` : `${count} ${noun}`;
}

function renderSuggestionLinks(locale: Locale) {
  const action = searchPublicPath(locale);

  return searchSuggestions[locale]
    .map((suggestion) => (
      `<a class="mirror-search-chip" href="${action}?q=${encodeURIComponent(suggestion)}">${escapeHtml(suggestion)}</a>`
    ))
    .join("");
}

function renderSearchResult(result: SearchResult, locale: Locale) {
  const copy = searchCopy[locale];
  const pathLabel = result.path === "/" ? "4x4models.com" : result.path;

  return [
    `<a class="mirror-search-card" href="${escapeHtml(result.path)}">`,
    '<span class="mirror-search-card__media" aria-hidden="true">',
    `<img src="${escapeHtml(result.image)}" alt="" loading="lazy"/>`,
    "</span>",
    '<span class="mirror-search-card__content">',
    '<span class="mirror-search-card__meta">',
    `<span>${escapeHtml(result.section)}</span>`,
    `<span>${escapeHtml(pathLabel)}</span>`,
    "</span>",
    `<span class="mirror-search-card__title">${escapeHtml(result.title)}</span>`,
    `<span class="mirror-search-card__description">${escapeHtml(result.description)}</span>`,
    `<span class="mirror-search-card__cta">${copy.resultAction} <span aria-hidden="true">→</span></span>`,
    "</span>",
    "</a>",
  ].join("");
}

function renderSearchContent(query: string, results: SearchResult[], locale: Locale) {
  const copy = searchCopy[locale];
  const trimmedQuery = query.trim();
  const hasQuery = Boolean(trimmedQuery);
  const action = searchPublicPath(locale);

  return [
    '<div class="mirror-search-page">',
    '<section class="mirror-search-hero" aria-labelledby="mirror-search-title">',
    '<div class="mirror-search-hero__inner">',
    `<p class="mirror-search-eyebrow">${copy.eyebrow}</p>`,
    `<h1 id="mirror-search-title">${copy.title}</h1>`,
    `<p class="mirror-search-intro">${copy.intro}</p>`,
    '<form class="mirror-search-page-form" action="' + action + '" method="get" role="search">',
    '<label class="mirror-search-page-label">',
    `<span class="mirror-search-page-icon">${searchIconSvg()}</span>`,
    `<input name="q" type="search" value="${escapeHtml(trimmedQuery)}" placeholder="${copy.placeholder}" autoComplete="off" autofocus/>`,
    "</label>",
    `<button type="submit">${copy.button}</button>`,
    "</form>",
    '<div class="mirror-search-suggestions" aria-label="' + copy.suggestions + '">',
    `<span>${copy.suggestions}</span>`,
    renderSuggestionLinks(locale),
    "</div>",
    "</div>",
    "</section>",
    '<section class="mirror-search-results" aria-live="polite">',
    hasQuery
      ? `<div class="mirror-search-results__head"><p>${escapeHtml(resultCountLabel(results.length, locale))}</p><h2>${escapeHtml(trimmedQuery)}</h2></div>`
      : `<div class="mirror-search-empty"><h2>${copy.emptyTitle}</h2><p>${copy.emptyText}</p></div>`,
    hasQuery && results.length
      ? `<div class="mirror-search-grid">${results.map((result) => renderSearchResult(result, locale)).join("")}</div>`
      : "",
    hasQuery && !results.length
      ? `<div class="mirror-search-empty"><h2>${copy.noResultsTitle}</h2><p>${copy.noResultsText}</p></div>`
      : "",
    "</section>",
    "</div>",
  ].join("");
}

async function renderSearchPage(request: Request, pathname: string, pages: Record<string, string>) {
  const requestUrl = new URL(request.url);
  const locale = searchLocaleForPathname(pathname);
  const canonicalPathname = searchPublicPath(locale);

  if (pathname !== canonicalPathname) {
    const redirectUrl = new URL(request.url);
    redirectUrl.pathname = canonicalPathname;
    return Response.redirect(redirectUrl, 308);
  }

  const query = requestUrl.searchParams.get("q")?.trim() || "";
  const shell = await readSearchShellHtml(locale, pages);
  if (!shell) return notFoundResponse();

  const results = query ? await searchLiveMirror(query, locale) : [];
  const shellWithMetadata = rewriteSearchMetadata(shell.html, locale, query);
  const html = replaceMainContent(shellWithMetadata, renderSearchContent(query, results, locale));

  const transformed = applyMirrorTransforms(html, canonicalPathname, locale);
  return new Response(finishMirrorSeo(transformed, canonicalPathname, false), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "x-mirror-source": "local",
      "x-mirror-locale": locale,
      "x-mirror-content-path": "search-index",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}

function mergeInlineStyle(tag: string, cssVars: string) {
  if (tag.includes('style="')) {
    return tag.replace(/style="([^"]*)"/, (_match, style: string) => {
      const separator = style.trim().endsWith(";") || !style.trim() ? "" : ";";
      return `style="${style}${separator} ${cssVars}"`;
    });
  }

  return tag.replace("<a ", `<a style="${cssVars}" `);
}

function addCardImageVars(html: string) {
  return html.replace(
    /<a\b(?=[^>]*\bclass="[^"]*\bgroup\b[^"]*\bno-underline\b[^"]*")(?=[^>]*\bhref="([^"]+)")[^>]*>/g,
    (tag: string, href: string) => mergeInlineStyle(tag, mirrorCssVarsForHref(href))
  );
}

function rewriteLocalImageUrls(html: string) {
  return html.replace(
    /\/_next\/image\?url=([^&"'\s,]+)(?:&amp;|&)w=\d+(?:&amp;|&)q=\d+(?:(?:&amp;|&)[^"'\s,]+)*/g,
    (_match, encodedUrl: string) => {
      try {
        return decodeURIComponent(encodedUrl);
      } catch {
        return encodedUrl;
      }
    }
  );
}

function normalizePathname(parts?: string[]) {
  if (!parts?.length) return "/";
  const pathname = `/${parts.join("/")}`;
  return pathname !== "/" && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

function pathnameToSlug(pathname: string) {
  return pathname === "/" ? "home" : pathname.replace(/^\/+/, "");
}

function hasFullHtmlDocument(html: string) {
  return /<html(?:\s|>)/i.test(html) && /<\/html>/i.test(html);
}

function replaceMainContent(shellHtml: string, content: string) {
  const sanitizedContent = sanitizeBase44MirrorFragment(content);

  if (/<main(?:\s|>)/i.test(content) && /<\/main>/i.test(content)) {
    return shellHtml.replace(
      /(<main\b[^>]*>)[\s\S]*?(<\/main>)/i,
      `$1${sanitizedContent}$2`
    );
  }

  return shellHtml.replace(/(<main\b[^>]*>)[\s\S]*?(<\/main>)/i, `$1${sanitizedContent}$2`);
}

function shouldReadBase44Mirror() {
  return Boolean(bridgeSecret()) || (process.env.BASE44_MIRROR_ENABLED === "true" && hasCmsConnection());
}

async function readLocalMirrorHtml(fileName: string) {
  return readFile(
    path.join(process.cwd(), "src", "data", "live-mirror", "pages", fileName),
    "utf8"
  );
}

async function readBase44EntityResult<T>(
  entity: string,
  filter: Record<string, unknown>,
  options: { limit?: number; sortBy?: string } = {},
): Promise<Base44ReadResult<T>> {
  const query = new URLSearchParams({
    q: JSON.stringify(filter),
    limit: String(options.limit || 250),
  });
  if (options.sortBy) query.set("sort_by", options.sortBy);

  try {
    const response = await requestEntity(`/entities/${entity}?${query}`);

    if (!response.ok) {
      console.warn(`Base44 ${entity} read failed: ${response.status}`);
      return { records: [], status: `http-${response.status}` };
    }

    const payload = (await response.json()) as Base44ListResponse<T> | T[];
    return {
      records: Array.isArray(payload) ? payload : payload.records || [],
      status: "ok",
    };
  } catch (error) {
    console.warn(`Base44 ${entity} read failed`, error);
    return { records: [], status: "network-error" };
  }
}

async function loadMirrorRecords(
  entity: string,
  filter: Record<string, unknown>,
  options: { limit?: number; sortBy?: string },
) {
  const result = await readBase44EntityResult(entity, filter, options);
  if (result.status !== "ok") throw new Error("Mirror records unavailable: " + entity);
  return result.records;
}

const cachedMirrorRecords = unstable_cache(loadMirrorRecords, ["public-mirror-v1"], { revalidate: 60 });

async function readBase44Entity<T>(
  entity: string,
  filter: Record<string, unknown>,
  options: { limit?: number; sortBy?: string } = {},
) {
  const read = bridgeSecret() ? cachedMirrorRecords : loadMirrorRecords;
  return await read(entity, filter, options) as T[];
}

async function preparePublishedBlogPosts(posts: BlogPost[]) {
  const pages = (manifest as MirrorManifest).pages;
  return Promise.all(posts.map(async (post) => {
    const slug = (post.slug || "").trim();
    if (!slug) return post;
    const blogPath = `/blog/${slug}`;
    const journalPath = `/journal/${slug}`;
    const localPath = pages[blogPath]
      ? blogPath
      : pages[journalPath]
        ? journalPath
        : undefined;
    const mirrorSurface = localPath?.startsWith("/journal/")
      ? "journal"
      : localPath?.startsWith("/blog/")
        ? "blog"
        : undefined;
    const prepared = mirrorSurface
      ? { ...post, _mirror_surface: mirrorSurface }
      : post;

    if (!localPath || !needsStructuredArticleFallback(post.content)) {
      return prepared;
    }

    try {
      const localHtml = await readLocalMirrorHtml(pages[localPath]);
      const structuredContent = extractStructuredArticleContent(localHtml);
      return structuredContent ? { ...prepared, content: structuredContent } : prepared;
    } catch (error) {
      console.warn(`Local article fallback read failed for ${localPath}`, error);
      return prepared;
    }
  }));
}

async function readPublishedBlogPosts(pathname: string) {
  if (!isBlogPublicSurface(pathname)) {
    return { records: [], status: "not-requested" } satisfies Base44ReadResult<BlogPost>;
  }
  if (!hasCmsConnection()) {
    return { records: [], status: "missing-key" } satisfies Base44ReadResult<BlogPost>;
  }
  try {
    return { status: "ok", records: await (bridgeSecret() ? cachedArticles() : loadArticles()) } satisfies Base44ReadResult<BlogPost>;
  } catch {
    return { status: "network-error", records: [] } satisfies Base44ReadResult<BlogPost>;
  }
}

// Only cache successful public reads. A failing upstream must not turn into a cached empty list.
async function loadArticles() {
  for (const delay of [0, 400, 1400]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const result = await readBase44EntityResult<BlogPost>("BlogPost", {
      status: "published", is_product: false,
    }, { limit: 1000, sortBy: "-published_at" });
    if (result.status === "ok") return preparePublishedBlogPosts(result.records);
  }
  throw new Error("Published articles unavailable");
}

const cachedArticles = unstable_cache(loadArticles, ["public-articles-v1"], { revalidate: 30 });

function recordsForLocale<T extends { locale?: string | null }>(
  records: T[],
  locale: Locale,
) {
  const localized = records.filter((record) => record.locale === locale);
  if (localized.length) return localized;
  return records.filter((record) => !record.locale || record.locale === "nl");
}

async function readBase44MirrorPage(
  pathname: string,
  localHtml: string,
  locale: Locale,
): Promise<Base44MirrorPage | undefined> {
  if (!shouldReadBase44Mirror()) return undefined;

  const slug = pathnameToSlug(pathname);
  const queryFilter: Record<string, string> = {
    slug,
    status: "published",
  };
  if (process.env.NEXT_PUBLIC_WEBSHOP_ID) {
    queryFilter.webshop_id = process.env.NEXT_PUBLIC_WEBSHOP_ID;
  }

  try {
    const structuredFilter: Record<string, string> = {
      page_slug: slug,
      status: "published",
    };
    if (process.env.NEXT_PUBLIC_WEBSHOP_ID) {
      structuredFilter.webshop_id = process.env.NEXT_PUBLIC_WEBSHOP_ID;
    }

    const [pageRecords, sectionRecords, cardRecords, globalRecords, pageContentRecords] =
      await Promise.all([
        readBase44Entity<Base44WebsitePage>("WebsitePage", queryFilter, { limit: 10 }),
        readBase44Entity<WebsiteSection>("WebsiteSection", structuredFilter, {
          limit: 250,
          sortBy: "sort_order",
        }),
        readBase44Entity<WebsiteCard>("WebsiteCard", structuredFilter, {
          limit: 500,
          sortBy: "sort_order",
        }),
        readBase44Entity<SiteContent>("SiteContent", { page: "global" }, {
          limit: 100,
          sortBy: "sort_order",
        }),
        readBase44Entity<SiteContent>("SiteContent", { page: slug }, {
          limit: 250,
          sortBy: "sort_order",
        }),
      ]);

    const record = selectBase44MirrorRecord(pageRecords, slug);
    const cms: MirrorCmsBundle = {
      page: record,
      sections: recordsForLocale(sectionRecords, locale),
      cards: recordsForLocale(cardRecords, locale),
      globalContent: recordsForLocale(globalRecords, locale),
      pageContent: recordsForLocale(pageContentRecords, locale),
    };
    const content = record?.content?.trim();
    const hasStructuredRecords = Boolean(
      cms.sections.length ||
      cms.cards.length ||
      cms.globalContent.length ||
      cms.pageContent.length
    );
    const hasStructuredContent = Boolean(
      record ||
      hasStructuredRecords
    );

    if (hasStructuredRecords) {
      return { html: localHtml, source: "base44-structured", cms };
    }

    if (!content || !isUsableBase44MirrorContent(content)) {
      return hasStructuredContent
        ? { html: localHtml, source: "base44-structured", cms }
        : undefined;
    }

    if (hasFullHtmlDocument(content)) {
      return { html: content, source: "base44-full", cms };
    }

    const sanitizedContent = sanitizeBase44MirrorFragment(content);
    if (!isUsableBase44MirrorContent(sanitizedContent)) {
      return hasStructuredContent
        ? { html: localHtml, source: "base44-structured", cms }
        : undefined;
    }

    return {
      html: replaceMainContent(localHtml, sanitizedContent),
      source: "base44-fragment",
      cms,
    };
  } catch (error) {
    console.warn(`Base44 mirror read failed for ${pathname}`, error);
    return undefined;
  }
}

function applyMirrorTransforms(html: string, pathname: string, locale: Locale) {
  const normalized = html
    .replaceAll("https://4x4models.com", SITE_ORIGIN)
    .replaceAll("http://4x4models.com", SITE_ORIGIN);
  const assets = addCardImageVars(rewriteBrandAssets(rewriteLocalImageUrls(normalized)));
  const localized = rewriteLanguageSwitcher(rewriteLocalizedInternalLinks(assets, locale), pathname);
  const navigation = injectMobileNav(injectHeaderSearch(localized, pathname), pathname);
  const transformed = rewriteHtmlLang(navigation, locale);

  return injectMirrorOverrides(
    addPremiumBodyClass(fixMirrorA11ySemantics(transformed)),
  );
}

function notFoundResponse() {
  return new Response("Pagina niet gevonden.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

async function readMirrorHtml(contentPathname: string, fileName?: string) {
  if (!fileName) {
    return undefined;
  }

  return {
    contentPathname,
    html: await readLocalMirrorHtml(fileName),
  };
}

async function readResolvedMirrorHtml(
  publicPathname: string,
  pages: Record<string, string>
) {
  const resolved = resolveMirrorContentPathname(publicPathname, pages);
  const primary = await readMirrorHtml(resolved.contentPathname, pages[resolved.contentPathname]);

  if (primary) return { ...resolved, ...primary };

  const fallbackPathname = stripSupportedLocalePrefix(publicPathname);
  const fallback = await readMirrorHtml(fallbackPathname, pages[fallbackPathname]);

  if (fallback) return { ...resolved, ...fallback, contentPathname: fallbackPathname };

  return undefined;
}

async function readDynamicMirrorHtml(
  publicPathname: string,
  pages: Record<string, string>,
) {
  const locale = localeForPublicPathname(publicPathname);
  const basePathname = stripSupportedLocalePrefix(publicPathname);
  const contentPathname = locale === "en"
    ? basePathname === "/" ? "/en" : `/en${basePathname}`
    : basePathname;
  const templatePathname = locale === "en" && pages["/en"] ? "/en" : "/";
  const templateFile = pages[templatePathname];
  if (!templateFile) return undefined;

  const templateHtml = await readLocalMirrorHtml(templateFile);
  const dynamicMain = [
    '<div class="cms-dynamic-page-shell">',
    '<section id="cms-dynamic-placeholder" class="cms-dynamic-placeholder">',
    "<h1>4x4models</h1>",
    "</section>",
    "</div>",
  ].join("");

  return {
    locale,
    publicPathname: publicPathForLocale(publicPathname, locale),
    contentPathname,
    html: replaceMainContent(templateHtml, dynamicMain),
    dynamic: true,
  };
}

export async function GET(
  request: Request,
  props: { params: Promise<{ path?: string[] }> }
) {
  const { path: routeParts } = await props.params;
  const pathname = normalizePathname(routeParts);

  if (isSearchPathname(pathname)) {
    return renderSearchPage(request, pathname, (manifest as MirrorManifest).pages);
  }

  const pages = (manifest as MirrorManifest).pages;
  const resolved =
    await readResolvedMirrorHtml(pathname, pages) ||
    await readDynamicMirrorHtml(pathname, pages);

  if (!resolved) {
    return notFoundResponse();
  }

  const cmsContentPathname = base44ContentPathname(
    resolved.publicPathname,
    resolved.locale,
  );
  const publishedBlogRead = await readPublishedBlogPosts(resolved.publicPathname);
  const publishedBlogPosts = publishedBlogRead.records;
  const base = stripSupportedLocalePrefix(resolved.publicPathname);
  const dynamicArticle = "dynamic" in resolved && /^\/(blog|journal)\/[^/]+$/.test(base);
  if (dynamicArticle && publishedBlogRead.status === "network-error") {
    return new Response("Temporarily unavailable", {
      status: 503, headers: { "Retry-After": "30", "Cache-Control": "no-store" },
    });
  }
  const hasArticle = dynamicArticle && publishedBlogPosts.some(post =>
    "/" + blogSurfaceForPost(post) + "/" + post.slug === base &&
    ((post.locale || "nl") === resolved.locale || movedDutchArticle(resolved.publicPathname, post.locale === "nl")));
  const base44Page = hasArticle ? undefined
    : await readBase44MirrorPage(cmsContentPathname, resolved.html, resolved.locale);
  const hasDynamicCmsContent = Boolean(
    base44Page?.cms.page ||
    base44Page?.cms.sections.length ||
    base44Page?.cms.cards.length ||
    base44Page?.cms.pageContent.length
  );
  if (
    "dynamic" in resolved &&
    resolved.dynamic &&
    !hasDynamicCmsContent &&
    !publishedBlogPosts.length
  ) {
    return notFoundResponse();
  }
  const html = base44Page?.html || resolved.html;
  const source: MirrorSource = base44Page?.source || "local";
  const transformedHtml = applyMirrorTransforms(
    html,
    resolved.publicPathname,
    resolved.locale,
  );
  const cmsResult = applyMirrorCmsContent(
    transformedHtml,
    base44Page?.cms || mirrorCmsFallbackBundle(),
    resolved.publicPathname,
  );
  const blogResult = applyPublishedBlogPosts(
    cmsResult.html,
    publishedBlogPosts,
    resolved.publicPathname,
    resolved.locale,
  );
  const otherLocale = resolved.locale === "nl" ? "en" : "nl";
  const hasAlternate = "dynamic" in resolved &&
    publishedPostsForLocale(publishedBlogPosts, otherLocale).some((post) =>
      "/" + blogSurfaceForPost(post) + "/" + post.slug === base);
  if (
    "dynamic" in resolved &&
    resolved.dynamic &&
    !hasDynamicCmsContent &&
    !blogResult.detail
  ) {
    const destination = movedDutchArticle(resolved.publicPathname, hasAlternate);
    if (destination) {
      const params = new URL(request.url).searchParams;
      params.delete("lang");
      params.delete("locale");
      return new Response(null, {
        status: 308,
        headers: { Location: destination + (params.size ? "?" + params : "") },
      });
    }
    return notFoundResponse();
  }
  const carouselResult = applyVehicleCarousels(blogResult.html, resolved.locale);
  const localizedHtml = rewriteLocalizedInternalLinks(carouselResult.html, resolved.locale);

  const translated = !("dynamic" in resolved) || (blogResult.detail && hasAlternate);
  const result = finishMirrorSeo(localizedHtml, resolved.publicPathname, translated, new URL(request.url).searchParams.get("categorie"));
  return new Response(result, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "x-mirror-source": source,
      "x-mirror-locale": resolved.locale,
      "x-mirror-content-path": cmsContentPathname,
      "x-mirror-shell-path": resolved.contentPathname,
      "x-cms-page": cmsResult.applied.page ? "1" : "0",
      "x-cms-sections": String(cmsResult.applied.sections),
      "x-cms-cards": String(cmsResult.applied.cards),
      "x-cms-globals": String(cmsResult.applied.globals),
      "x-cms-blogposts": String(blogResult.applied),
      "x-cms-blog-read": publishedBlogRead.status,
      "x-cms-carousels": String(carouselResult.applied),
    },
  });
}
