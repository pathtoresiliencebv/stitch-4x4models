import { readFileSync } from "node:fs";
import guides from "@/data/live-mirror/english-guides.json";
import descriptions from "@/data/live-mirror/page-descriptions.json";
import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";
import { localizeMirrorCopy } from "@/lib/mirror-localization";

it("translates inherited labels and metadata without replacing new CMS edits, links or code", () => {
  const html = '<title>4Runner (5th gen N280) — Toyota · 4x4models</title><main><h1>4Runner</h1><a href="/merken">Alle merken</a><p>Latest CMS copy</p><code>Overzicht</code></main>';
  const en = load(finishMirrorSeo(html, "/merken/toyota/4runner", true));
  expect(en("title").text()).toContain("specs and history");
  expect(en('meta[property="og:title"]').attr("content")).toBe(en("title").text());
  expect(en('a[href="/merken"]').text()).toBe("All brands");
  expect(en("p").text()).toBe("Latest CMS copy");
  expect(en("code").text()).toBe("Overzicht");
  const nl = load(finishMirrorSeo(html, "/nl/merken/toyota/4runner", true));
  expect(nl("title").text()).not.toBe(en("title").text());
  expect(nl('a[href="/merken"]').text()).toBe("Alle merken");
});

it("replaces only the matching boilerplate on journal pages", () => {
  const $ = load('<main><div class="cms-blog-detail__content"><p>Intro</p><p>Start with the use case, then compare size, payload, drivetrain, aftermarket support and maintenance. A good 4x4 build stays focused before it gets expensive.</p></div></main>');
  localizeMirrorCopy($, "/journal/bronco-vs-wrangler", "en");
  expect($("p").eq(1).text()).toContain("independent front suspension");
  expect($("h2").text()).toBe("Try the rear door on your own drive");
  expect($("p").last().text()).toContain("spare wheel");
  $("p").last().text("New editorial paragraph");
  localizeMirrorCopy($, "/journal/bronco-vs-wrangler", "en");
  expect($("p").last().text()).toBe("New editorial paragraph");
});

it("keeps the article but removes repeated labels and consecutive identical paragraphs", () => {
  const $ = load('<main><div><p class="uppercase">Overzicht</p></div><div class="prose-article"><p class="cms-managed-section__body">Overview</p><p>Original text</p><p>Original text</p></div></main>');
  localizeMirrorCopy($, "/merken/toyota/hilux", "en");
  expect($("main p").toArray().map(node => $(node).text())).toEqual(["Overview", "Original text"]);
});

it("keeps English metadata during a CMS outage when only the Dutch shell is available", () => {
  const page = '<title>International Scout II — International Harvester / Scout Motors · 4x4models</title><meta name="description" content="International Scout II van International Harvester / Scout Motors. Specificaties, off-road-materiaal en productiehistorie."><main><h1>International Scout II</h1></main>';
  const en = load(finishMirrorSeo(page, "/merken/scout/scout-ii", true));
  expect(en("title").text()).toContain("specs and history");
  expect(en('meta[name=description]').attr("content")).toContain("Specifications");
});

it("restores the imported English articles with working editorial anchors and preserves CMS replacements", () => {
  for (const [path, guide] of Object.entries(guides)) {
    const file = path.slice(1).replaceAll("/", "__");
    const $ = load(readFileSync("src/data/live-mirror/pages/" + file + ".html", "utf8"));
    localizeMirrorCopy($, path, "en");
    const article = $("main article .prose-article").first();
    expect(article.find("h2").first().text(), path).toBe(guide.sections[0].heading);
    expect($("main h1"), path).toHaveLength(1);
    for (const href of Object.values(guide.links)) expect(article.find('a[href="' + href + '"]').length, path).toBeGreaterThan(0);
    article.html("<p>New editorial copy</p>");
    localizeMirrorCopy($, path, "en");
    expect(article.text()).toBe("New editorial copy");
  }
});

it("only revises descriptions matching the old page copy", () => {
  for (const [path, copy] of Object.entries(descriptions)) {
    const $ = load('<meta name="description">');
    const base = path.replace(/^\/nl\//, "/");
    const locale = path === base ? "en" : "nl";
    $("meta").attr("content", copy.previous);
    localizeMirrorCopy($, base, locale);
    expect($("meta").attr("content"), path).toBe(copy.description);
    $("meta").attr("content", "Latest editorial description");
    localizeMirrorCopy($, base, locale);
    expect($("meta").attr("content")).toBe("Latest editorial description");
  }
});

it("publishes the Dutch ranking and Jimny summaries in the final HTML and link previews", () => {
  for (const path of ["/nl/blog/10-beste-4x4-modellen-aller-tijden", "/nl/forum/beste-budget-lift-voor-jimny"] as const) {
    const file = path.slice(4).replaceAll("/", "__");
    const html = readFileSync("src/data/live-mirror/pages/" + file + ".html", "utf8");
    const $ = load(finishMirrorSeo(html, path, true));
    expect($("meta[name=description]").attr("content"), path).toBe(descriptions[path].description);
    expect($('meta[property="og:description"]').attr("content")).toBe(descriptions[path].description);
  }
});

it("recognises the shorter Base44 version of the Jimny forum description", () => {
  const path = "/nl/forum/beste-budget-lift-voor-jimny";
  const copy = descriptions[path];
  const $ = load('<meta name="description">');
  $("meta").attr("content", copy.cmsPrevious);
  localizeMirrorCopy($, path.slice(3), "nl");
  expect($("meta").attr("content")).toBe(copy.description);
});
