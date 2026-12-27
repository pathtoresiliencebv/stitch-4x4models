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
