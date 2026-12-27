import { describe, expect, it, vi } from "vitest";
import { load } from "cheerio";
import { buildPublicSitemap } from "@/lib/public-sitemap";
import { finishMirrorSeo } from "@/lib/mirror-seo";
import { applyPublishedBlogPosts } from "@/lib/mirror-blog";
import robots from "@/app/robots";
import type { BlogPost } from "@/types/blog";

const post: BlogPost = {
  id: "1", status: "published", locale: "nl", title: "Nieuws uit het veld",
  slug: "nieuws-uit-het-veld", content: "Een verhaal over de Hilux. ".repeat(40),
  updated_date: "2025-11-05T05:10:00Z", featured_image_url: "/images/brands/toyota.jpg",
};
const shell = `<html><head><title>Test</title><meta name="viewport" content="width=device-width">
<meta name="viewport"><meta name="description" content="Test &lt;/script&gt;">
<link rel="canonical" href="/"><link rel="alternate" hreflang="en" href="/">
<meta property="og:image" content="/old.jpg"></head>
<body><main><h1>Toyota</h1><img src="/images/brands/toyota.jpg"></main></body></html>`;

describe("Public SEO", () => {
  it("only lists published public records and matches dates and languages to actual entries", () => {
    const sitemap = buildPublicSitemap([
      { slug: "en/new-page", status: "published" },
      { slug: "admin/secret", status: "published" },
      { slug: "draft", status: "draft" },
      { slug: "//example.com", status: "published" },
    ], [post, post, { ...post, slug: "product", is_product: true },
      { ...post, slug: "scheduled", status: "draft" }, { ...post, slug: "../secret" }]);
    const paths = sitemap.map((entry) => new URL(entry.url).pathname);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/new-page");
    expect(paths.join(" ")).not.toMatch(/secret|draft|scheduled|\/blog\/product\b|example\.com/);
    const article = sitemap.find((entry) => entry.url.endsWith(post.slug!));
    expect(article?.url).toBe("https://www.4x4models.com/nl/blog/nieuws-uit-het-veld");
    expect(article?.lastModified).toEqual(new Date(post.updated_date!));
    expect(article?.alternates).toBeUndefined();
    expect(sitemap.find((entry) => entry.url.endsWith("/new-page"))?.lastModified).toBeUndefined();
    expect(robots().sitemap).toBe("https://www.4x4models.com/sitemap.xml");
  });

  it("pairs journal translations and uses the public language paths", () => {
    const journal = { ...post, journal_category: "TECH" as const };
    const entries = buildPublicSitemap([], [journal, { ...journal, locale: "en" }])
      .filter((entry) => entry.url.endsWith(post.slug!));
    expect(entries).toHaveLength(2);
    for (const entry of entries) expect(entry.alternates?.languages).toMatchObject({
      en: "https://www.4x4models.com/journal/nieuws-uit-het-veld",
      nl: "https://www.4x4models.com/nl/journal/nieuws-uit-het-veld",
    });
  });

  it("keeps English metadata, breadcrumbs, photo dimensions and safe JSON consistent", () => {
    const $ = load(finishMirrorSeo(shell, "/merken/toyota", true));
    expect($('meta[name="viewport"]')).toHaveLength(1);
    expect($('link[hreflang="nl"]').attr("href")).toBe("https://www.4x4models.com/nl/merken/toyota");
    expect($('meta[property="og:locale"]').attr("content")).toBe("en_US");
    expect($('meta[property="og:image"]')).toHaveLength(1);
    expect($("img").attr("width")).toBe("2752");
    expect($("img").attr("height")).toBe("1536");
    const graph = JSON.parse($('script[type="application/ld+json"]').text())["@graph"];
    expect(graph[1].itemListElement.at(-1).item).toBe($('link[rel="canonical"]').attr("href"));
  });

  it("does not invent translations or expose the full article in the description", () => {
    const path = "/nl/blog/nieuws-uit-het-veld";
    const article = applyPublishedBlogPosts(shell, [post], path, "nl");
    const $ = load(finishMirrorSeo(article.html, path, false));
    expect($("link[hreflang]")).toHaveLength(0);
    expect($('meta[name="description"]').attr("content")!.length).toBeLessThanOrEqual(155);
    const schema = JSON.parse($('script[type="application/ld+json"]').first().text());
    expect(schema.image[0]).toBe("https://www.4x4models.com/images/brands/toyota.jpg");
    expect(schema.image[0]).toBe($('meta[name="twitter:image"]').attr("content"));
    expect(applyPublishedBlogPosts(shell, [post], "/blog/nieuws-uit-het-veld", "en").detail).toBe(false);
  });

  it("uses only the visible product offer and ignores unrelated card prices", () => {
    const product = shell.replace("<h1>Toyota</h1>", `
      <header><span>SKU ABC-123</span><span>Op voorraad</span><h1>Lier</h1></header>
      <a href="/shop/other"><span class="tabular-nums">€ 999</span></a>
      <span class="tabular-nums">€ 349,50</span>`);
    const $ = load(finishMirrorSeo(product, "/nl/shop/lier", true));
    const graph = JSON.parse($('script[type="application/ld+json"]').text())["@graph"];
    expect(graph.at(-1)).toMatchObject({
      "@type": "Product", sku: "ABC-123", offers: { price: 349.5, priceCurrency: "EUR" },
    });
  });

  it("keeps editorial titles and removes identical duplicate article headings", () => {
    const $ = load(finishMirrorSeo(shell.replace("</h1>", "</h1><h1>Toyota</h1>"), "/blog", true));
    expect($("h1")).toHaveLength(1);
    expect($("title").text()).toBe("Test");
  });

  it("excludes internal search from indexing", () => {
    const $ = load(finishMirrorSeo(shell, "/nl/zoeken", false));
    expect($('meta[name="robots"]').attr("content")).toBe("noindex, follow");
    expect($("link[hreflang]")).toHaveLength(0);
  });
});

describe("Moved Dutch articles", () => {
  it("only redirects former English addresses after the target is published", async () => {
    const { movedDutchArticle } = await import("@/lib/i18n-routing");
    const path = "/blog/de-geschiedenis-van-de-toyota-hilux";
    expect(movedDutchArticle(path, false)).toBeUndefined();
    expect(movedDutchArticle(path, true)).toBe("/nl" + path);
    expect(movedDutchArticle("/nl" + path, true)).toBeUndefined();
    expect(movedDutchArticle("/blog/another-post", true)).toBeUndefined();
  });

  it("links to the other language listing when no translation exists", () => {
    const html = shell.replace("<main>", '<a class="language-switcher__link" href="/blog/example">EN</a><main>');
    const $ = load(finishMirrorSeo(html, "/nl/blog/example", false));
    expect($(".language-switcher__link").attr("href")).toBe("/blog?lang=en");
  });
});

it("removes a duplicate CMS heading with the site name suffix", () => {
  const page = shell.replace("<h1>Toyota</h1>", "<h1>Toyota · 4x4models</h1><h1>Toyota</h1>");
  expect(load(finishMirrorSeo(page, "/blog/toyota", true))("h1")).toHaveLength(1);
});

it("keeps the model hero visible and removes unrelated brand banners", () => {
  const page = `<main><article><section><div class="absolute"><img src="/images/brands/ford.jpg"></div>
    <h1>Bronco Everglades</h1></section><section><div class="aspect-[21/9]">
    <img src="/images/hero/homepage.jpg"></div></section><section><p>Details</p>
    <img src="/images/uploads/custom.jpg"></section></article></main>`;
  const $ = load(finishMirrorSeo(page, "/nl/merken/ford/bronco-everglades", true));
  expect($(".model-hero img").attr("src")).toBe("/images/editorial/bronco-everglades.jpg");
  expect($('.model-hero img[loading="eager"][fetchpriority="high"]')).toHaveLength(1);
  expect($("article section")).toHaveLength(2);
  expect($("article img").last().attr("src")).toBe("/images/uploads/custom.jpg");
});

it("makes the default forum title descriptive while preserving a custom title", () => {
  const page = shell.replace("<title>Test</title>", "<title>Forum · 4x4models</title>");
  expect(load(finishMirrorSeo(page, "/nl/forum", true))("title").text()).toContain("4x4-forum over techniek");
  expect(load(finishMirrorSeo(shell, "/nl/forum", true))("title").text()).toBe("Test");
});

it("matches responsive preloads to the displayed shop photo and preserves CMS uploads", () => {
  const src = "/images/brands/toyota.jpg";
  const page = shell.replace("</head>", `<link rel="preload" as="image" href="${src}"></head>`)
    .replace("</main>", '<img src="https://media.base44.com/upload.jpg"></main>');
  const $ = load(finishMirrorSeo(page, "/nl/shop", true));
  const first = $("main img").first();
  expect(first.attr("src")).toBe(src);
  expect(first.attr("loading")).toBe("eager");
  expect(first.attr("srcset")).toContain("/images/responsive/480/brands/toyota.jpg.webp 480w");
  expect($("link[as=image]").attr("imagesrcset")).toBe(first.attr("srcset"));
  expect($("main img").last().attr("srcset")).toBeUndefined();
});

it("connects relevant Dutch models with guides and leaves English pages alone", () => {
  const html = "<main><article><h1>Defender</h1></article></main>";
  const path = "/merken/land-rover/defender";
  const nl = load(finishMirrorSeo(html, "/nl" + path, true));
  expect(nl('.model-guides a[href^="/nl/blog/"]')).toHaveLength(2);
  expect(load(finishMirrorSeo(html, path, true))(".model-guides")).toHaveLength(0);
});

it("only updates inherited Dutch catalogue titles", () => {
  const raw = shell.replace("<title>Test</title>", "<title>Collecties · 4x4models</title>");
  expect(load(finishMirrorSeo(raw, "/nl/collecties", true))("title").text()).toContain("overlanding");
  expect(load(finishMirrorSeo(shell, "/nl/collecties", true))("title").text()).toBe("Test");
});

it("reports local model revisions without overwriting more recent CMS dates", () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2027, 0, 3));
  try {
    const sitemap = buildPublicSitemap([
      { slug: "merken/toyota/hilux", status: "published", updated_date: "2027-01-02" },
    ], []);
    const dateFor = (path: string) => sitemap.find(item => new URL(item.url).pathname === path)?.lastModified;
    expect(dateFor("/nl/merken/toyota/hilux")).toEqual(new Date("2027-01-02"));
    expect(dateFor("/merken/toyota/hilux")).toEqual(new Date("2026-12-27"));
    expect(dateFor("/")).toBeUndefined();
    expect(dateFor("/nl/merken")).toEqual(new Date("2026-12-27"));
    expect(dateFor("/merken/jeep/systemen")).toEqual(new Date("2026-12-27"));
    expect(dateFor("/nl/amerikaans/events/bronco-safari")).toEqual(new Date("2026-12-27"));
    expect(dateFor("/shop/boek-defender-het-verhaal")).toBeUndefined();
  } finally {
    clock.mockRestore();
  }
});

it("keeps the family guide search title and social cards in sync", () => {
  const page = shell.replace("<title>Test</title>", "<title>4x4 met 7 zitplaatsen: de beste gezins-4x4-modellen · 4x4models</title>");
  const $ = load(finishMirrorSeo(page, "/nl/blog/4x4-met-7-zitplaatsen-gezins-4x4", true));
  expect($("title").text()).toContain("welke past bij je gezin?");
  expect($('meta[property="og:title"]').attr("content")).toBe($("title").text());
});

it("links to related models in the current language only once", () => {
  const $ = load(finishMirrorSeo(shell, "/nl/merken/suzuki/jimny", true));
  const links = $(".related-pages a").map((_, a) => $(a).attr("href")).get();
  expect(links).toContain("/nl/merken/suzuki/samurai-sj");
  expect(links).not.toContain("/nl/merken/suzuki/jimny");
  expect(new Set(links).size).toBe(links.length);
});

it("limits further reading to published articles in the same locale", () => {
  const guide = { ...post, slug: "bronco-vs-wrangler", journal_category: "TECH" as const };
  const page = applyPublishedBlogPosts(shell, [
    guide,
    { ...post, id: "2", slug: "geschiedenis-jeep-wrangler" },
    { ...post, id: "3", slug: "land-cruiser-vs-defender", status: "draft" },
    { ...post, id: "4", slug: "defender-vs-wrangler-vs-land-cruiser", locale: "en" },
  ], "/nl/journal/bronco-vs-wrangler", "nl");
  const $ = load(page.html);
  expect($(".related-pages a")).toHaveLength(1);
  expect($(".related-pages a").attr("href")).toBe("/nl/blog/geschiedenis-jeep-wrangler");
});

it("combines static and CMS reading suggestions without claiming a missing CMS record", () => {
  const path = "/nl/journal/mercedes-g580-eq-range-kritiek";
  const article = applyPublishedBlogPosts(shell, [
    { ...post, slug: "electric-off-roaders", journal_category: "TECH" },
    { ...post, slug: "elektrisch-off-road-de-toekomst-van-4x4" },
    { ...post, slug: "elektrische-4x4-2025" },
    { ...post, slug: "scout-traveler-productie-2027", journal_category: "TECH" },
  ], path, "nl");
  expect(article.detail).toBe(false);
  const $ = load(finishMirrorSeo(article.html, path, true));
  expect($(".related-pages")).toHaveLength(1);
  const paths = $(".related-pages a").map((_, a) => $(a).attr("href")).get();
  expect(paths).toContain("/nl/journal/electric-off-roaders");
  expect(paths).toContain("/nl/collecties/beste-elektrische-4x4-2026");
  expect(paths.length).toBeLessThanOrEqual(4);
});

it.each(["", "/nl"])("links every model and system once from %s/merken", prefix => {
  const path = prefix + "/merken";
  const html = finishMirrorSeo(shell, path, true);
  const $ = load(finishMirrorSeo(html, path, true));
  const links = $("nav.model-index a").map((_, a) => $(a).attr("href")).get();
  const expected = buildPublicSitemap([], []).map(item => new URL(item.url).pathname)
    .filter(url => url.startsWith(path + "/") && url.slice(path.length + 1).split("/").length === 2);
  expect(links.sort()).toEqual(expected.sort());
  expect(links).toContain(path + "/isuzu/mu-x");
  expect(links).toContain(path + "/suzuki/systemen");
  expect($("#model-index")).toHaveLength(1);
  expect($("#model-index").text()).toContain(prefix ? "per merk" : "by brand");
  expect($("nav.model-index a").toArray().every(a => $(a).text().trim())).toBe(true);
});
