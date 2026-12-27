import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";

function fallback(file: string, url: string) {
  const html = readFileSync("src/data/live-mirror/pages/" + file + ".html", "utf8");
  return load(finishMirrorSeo(html, url, true));
}

it("keeps Ford's name and separates the four model photos from their captions", () => {
  const $ = fallback("merken__ford", "/merken/ford");
  expect($("h1").text()).toBe("Ford Motor Company");
  expect($(".catalogue-models .catalogue-model")).toHaveLength(4);
  expect($(".catalogue-model.group")).toHaveLength(0);
  expect(new Set($(".catalogue-model").map((_, el) => $(el).css("--card-photo")).get()).size).toBe(4);
});

it("uses English forum and shop categories without a CMS response", () => {
  expect(fallback("en__forum", "/forum")("main h2").first().text()).toBe("Categories");
  expect(fallback("en__shop", "/shop")("main h2 + span").first().text()).toBe("4 categories");
});

it("replaces homepage placeholders with editorial photos", () => {
  const html = '<main><a href="/journal/dual-battery-basics" class="group" data-cms-image="/images/hero/homepage.jpg">Battery</a></main>';
  const $ = load(finishMirrorSeo(html, "/", true));
  expect($("main a").css("--card-photo")).toContain("dual-battery-basics");
});

it.each(["/", "/nl"])("keeps the lineup only in the opening hero on %s", path => {
  const html = `<main><section><img src="/images/hero/homepage.jpg"><h1>4x4</h1></section>
    <section><h2>Stats</h2><img class="cms-managed-section__image" src="/images/hero/homepage.jpg">
    <img class="cms-managed-section__image" src="https://media.base44.com/custom.jpg"></section></main>`;
  const $ = load(finishMirrorSeo(html, path, true));
  expect($('main img[src="/images/hero/homepage.jpg"]')).toHaveLength(1);
  expect($("section").last().find("img").attr("src")).toBe("https://media.base44.com/custom.jpg");
});

it("uses recovery equipment on a journal card instead of the homepage lineup", () => {
  const html = '<main><a href="/journal/recovery-gear-pack-first"><img src="/images/hero/homepage.jpg"></a></main>';
  const $ = load(finishMirrorSeo(html, "/journal", true));
  expect($("main img").attr("src")).toBe("/images/shop/terreinherstel-kit-compleet.jpg");
});
