import { addPageActions } from "./mirror-actions";
import { filterForum } from "./mirror-forum";
import { localizeEnglishControls } from "./mirror-english-controls";
import { prepareShop } from "./mirror-shop";
import { appendRelatedPages } from "./mirror-related";
import { applyDutchGuides } from "./mirror-guides";
import { applyResponsiveImages } from "./mirror-responsive-images";
import { localizeMirrorCopy } from "./mirror-localization";
import { editorialSize, replaceDefaultPhoto } from "./editorial-photos";
import { load, type CheerioAPI } from "cheerio";
import { knownMirrorImagePaths, mirrorImageForPath } from "@/data/live-mirror/image-map";
import { normalizeCmsImageUrl } from "./cms-images";
import { localeForPublicPathname, publicPathForLocale, stripSupportedLocalePrefix } from "./i18n-routing";
import { absoluteUrl, breadcrumbsJsonLd, jsonLd, organizationJsonLd, productJsonLd, websiteJsonLd } from "./seo";

const photos = new Set(knownMirrorImagePaths.filter((path) => path.endsWith(".jpg")));
const preview = "/images/og/og-1200x630.png";

// Verified intrinsic sizes of the two published Base44 assets. New uploads may have another ratio.
const squarePhotos = new Set([
  "https://media.base44.com/images/public/699871557dfcaafa02868052/d61b79baf_generated_image.png",
  "https://media.base44.com/images/public/699871557dfcaafa02868052/f6ab2e01a_generated_image.png",
]);

function dimensions(src: string) {
  const editorial = editorialSize(src);
  if (editorial) return editorial;
  if (squarePhotos.has(src)) return { width: "1024", height: "1024" };
  if (src === "/images/brand/logo.png") return { width: "1681", height: "329" };
  if (photos.has(src)) return { width: "2752", height: "1536" };
  if (src === preview) return { width: "1200", height: "630" };
}

function sizeImages($: CheerioAPI) {
  const first = $("main img").first()[0];
  const modelImage = $(".model-hero img").first();
  modelImage.attr({ loading: "eager", fetchpriority: "high" });
  $("img").each((_, node) => {
    const image = $(node);
    const size = dimensions(normalizeCmsImageUrl(image.attr("src")));
    if (size && !image.attr("width") && !image.attr("height")) image.attr(size);
    if (node !== first && !image.attr("loading") && image.attr("fetchpriority") !== "high") {
      image.attr("loading", "lazy");
    }
  });
}

const titles = {
  "/": ["4x4-modellen, merken en terreinwagentechniek | 4x4models", "4x4 models, brands and off-road technology | 4x4models"],
  "/forum": ["4x4-forum over techniek en evenementen | 4x4models", "4x4 forum and owner experiences · 4x4models"],
  "/shop": ["4x4-shop voor schaalmodellen en uitrusting | 4x4models", "4x4 scale models and off-road gear | 4x4models"],
  "/merken": ["4x4-merken en hun terreinwagens | 4x4models", "4x4 brands and their off-road vehicles | 4x4models"],
  "/blog": ["4x4-blog met koopadvies en technische uitleg | 4x4models", "4x4 buying guides and technical articles | 4x4models"],
};

function pageTitle($: CheerioAPI, base: string, locale: string) {
  const title = $("title").first().text().trim();
  const defaults = /^(?:4x4models — (?:kenniscentrum voor|knowledge centre for) 4x4|(?:Shop|Merken|Brands|Blog|Forum) · 4x4models)$/i;
  if (!Object.hasOwn(titles, base) || !defaults.test(title)) return title;
  const improved = titles[base as keyof typeof titles][locale === "nl" ? 0 : 1];
  $("title").first().text(improved);
  return improved;
}

function visibleProduct($: CheerioAPI, path: string, image: string, description: string) {
  const header = $("main header").first();
  const sku = header.find("span").toArray().map((node) => $(node).text()).join(" ").match(/\bSKU\s+([A-Z0-9_-]+)/i)?.[1];
  const title = header.find("h1").text().replace(/ · 4x4models$/, "").trim();
  const stock = header.find("span").last().text().trim().toLowerCase();
  const price = $("main span.tabular-nums").not("a span").toArray()
    .map((node) => $(node).text().trim()).find((text) => /^€\s*[0-9]+(?:,\d{2})?$/.test(text));
  if (!sku || !title || !price || !["op voorraad", "in stock", "uitverkocht", "out of stock"].includes(stock)) return;
  const amount = Number(price.replace(/^€\s*/, "").replace(",", "."));
  return productJsonLd({ title, sku, meta_description: description, featured_image_url: absoluteUrl(image) },
    path, amount, ["op voorraad", "in stock"].includes(stock) ? 1 : 0);
}

type Page = {
  path: string;
  base: string;
  locale: "nl" | "en";
  url: string;
  search: boolean;
};

type Preview = Page & { title: string; description: string; image: string };

function setLinks($: CheerioAPI, { path, base, locale, url, search }: Page, translated: boolean) {
  const head = $("head");
  const hero = $("main img").first();
  const src = hero.attr("src");
  const photo = replaceDefaultPhoto(base, src || "");
  if (src && photo !== src) {
    hero.attr("src", photo).removeAttr("srcset width height");
    hero.closest("[data-cms-image]").attr("data-cms-image", photo).css("--cms-section-photo", "url('" + photo + "')");
  }
  if (/^\/merken\/[^/]+\/(?!systemen$)[^/]+$/.test(base)) {
    hero.closest("section:has(h1)").addClass("model-hero");
    // Omit the decorative brand banner when it would illustrate a different vehicle.
    $('main article img[src^="/images/brands/"], main article img[src="/images/hero/homepage.jpg"]').each((_i, image) => {
      if (image === hero[0]) return;
      const section = $(image).closest("section");
      if ($(image).parent().hasClass("aspect-[21/9]") && !section.text().trim() &&
        section.find("img, a, button, video, iframe").length === 1) {
        section.remove();
      } else {
        $(image).remove();
      }
    });
  }
  sizeImages($);
  applyResponsiveImages($, base);
  const credits = $("<a>").attr({ href: "/images/editorial/credits.html", class: "photo-credits" })
    .text(locale === "nl" ? "Fotobronnen" : "Photo credits");
  const footer = $("footer").last();
  credits.appendTo(footer.length ? footer : $("body"));
  $('meta[name="viewport"]').slice(1).remove();
  $('link[rel="canonical"],link[rel="alternate"][hreflang]').remove();
  $("<link>").attr({ rel: "canonical", href: url }).appendTo(head);
  if (translated && !search) {
    for (const lang of ["nl", "en", "x-default"] as const) {
      const href = absoluteUrl(publicPathForLocale(path, lang === "nl" ? "nl" : "en"));
      $("<link>").attr({ rel: "alternate", hreflang: lang, href }).appendTo(head);
    }
  }
  if (!translated && !search) {
    // A missing translation should lead to the other language's listing, never a 404.
    const lang = locale === "nl" ? "en" : "nl";
    const listing = base.match(/^\/(blog|journal)\//)?.[1];
    const target = publicPathForLocale(listing ? "/" + listing : "/", lang);
    $(".language-switcher__link:not(.is-active)").attr({
      href: target + "?lang=" + lang,
      "aria-label": lang === "en" ? "Browse in English" : "Bekijk in het Nederlands",
    });
  }
  if (search) {
    $('meta[name="robots"]').remove();
    $("<meta>").attr({ name: "robots", content: "noindex, follow" }).appendTo(head);
  }
}

function setSocialTags($: CheerioAPI, { title, description, image, locale, url }: Preview, alt: string, article: boolean) {
  const size = dimensions(image);
  const meta = {
    "og:title": title, "og:description": description, "og:url": url, "og:site_name": "4x4models",
    "og:locale": locale === "nl" ? "nl_NL" : "en_US", "og:type": article ? "article" : "website",
    "og:image": absoluteUrl(image), "og:image:alt": alt,
    "og:image:width": size?.width, "og:image:height": size?.height,
    "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description,
    "twitter:image": absoluteUrl(image), "twitter:image:alt": alt, "twitter:url": url,
  };
  for (const [key, content] of Object.entries(meta)) {
    const attribute = key.startsWith("og:") ? "property" : "name";
    $(`meta[${attribute}="${key}"]`).remove();
    if (content) $("<meta>").attr({ [attribute]: key, content }).appendTo("head");
  }
}

function addSchema($: CheerioAPI, { title, description, image, locale, url, base, path }: Preview) {
  const home = absoluteUrl(publicPathForLocale("/", locale));
  const site = { ...websiteJsonLd(), "@id": home + "#website", url: home, inLanguage: locale };
  const graph: object[] = [{
    "@type": "WebPage", url, name: title, description, inLanguage: locale, isPartOf: site,
    primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl(image) },
  }];
  if (base === "/") {
    graph.push({ ...organizationJsonLd(), logo: absoluteUrl("/images/brand/logo.png") });
  } else {
    const [, section, detail] = base.split("/");
    const crumbs = [{ name: "Home", path: home }];
    if (detail && ["merken", "shop", "blog", "journal", "collecties", "forum"].includes(section)) {
      const name = locale === "en" && section === "merken" ? "Brands"
        : locale === "en" && section === "collecties" ? "Collections" : section[0].toUpperCase() + section.slice(1);
      crumbs.push({ name, path: publicPathForLocale("/" + section, locale) });
    }
    crumbs.push({ name: $("main h1").first().text().trim() || title, path });
    graph.push(breadcrumbsJsonLd(crumbs));
    if (section === "shop" && detail) {
      const product = visibleProduct($, path, image, description);
      if (product) graph.push(product);
    }
  }
  const data = jsonLd({ "@context": "https://schema.org", "@graph": graph });
  $("<script>").attr("type", "application/ld+json").text(data).appendTo("head");
}

export function finishMirrorSeo(html: string, path: string, translated: boolean, category?: string | null) {
  const $ = load(html);
  const locale = localeForPublicPathname(path);
  const base = stripSupportedLocalePrefix(path);
  const search = base === "/zoeken" || base === "/search";
  const url = absoluteUrl(path);
  const page = { path, base, locale, url, search };
  if (!search) localizeMirrorCopy($, base, locale);
  if (base === "/shop" || base.startsWith("/shop/")) prepareShop($, path, category);
  setLinks($, page, translated);
  if (base === "/forum") filterForum($, path, locale, category);
  if (locale === "en") localizeEnglishControls($, base);
  if (locale === "nl") applyDutchGuides($, base);
  appendRelatedPages($, base, locale);
  addPageActions($, base, locale);
  const title = pageTitle($, base, locale);
  const headings = $("main h1");
  if (headings.length === 2 && headings.first().text().trim().replace(/ · 4x4models$/, "") === headings.last().text().trim()) {
    headings.last().remove();
  }
  const description = $('meta[name="description"]').first().attr("content") || "";
  const hero = $("main img").first();
  const article = /^\/(blog|journal)\/[^/]+$/.test(base);
  const image = (base === "/" ? preview : normalizeCmsImageUrl(hero.attr("src"))) || mirrorImageForPath(base);
  const alt = base === "/" ? title : hero.attr("alt") || title;
  const previewData = { ...page, title, description, image };
  setSocialTags($, previewData, alt, article);
  if (!search) addSchema($, previewData);
  return $.html();
}
