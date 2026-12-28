import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { expect, it } from "vitest";
import manifest from "@/data/live-mirror/manifest.json";
import { finishMirrorSeo } from "@/lib/mirror-seo";

const pages: Record<string, string> = manifest.pages;
const read = (path: string) => readFileSync("src/data/live-mirror/pages/" + pages[path], "utf8");

it.each(["", "/nl"])("renders every model once in each %s brand grid", prefix => {
  const paths = Object.keys(pages);
  for (const brand of paths.filter(path => /^\/merken\/[^/]+$/.test(path))) {
    const expected = paths.filter(path => path.startsWith(brand + "/") && !path.endsWith("/systemen"));
    const $ = load(finishMirrorSeo(read(brand), prefix + brand, true));
    const links = $(".catalogue-model").map((_, el) => $(el).attr("href")).get();
    expect(links.sort(), brand).toEqual(expected.sort());
    expect($(".catalogue-models > div"), brand).toHaveLength(expected.length);
    expect($("main h1").prev("p").text(), brand).toContain(String(expected.length) + " model");
  }
});

it("counts distinct models on the homepage and the brand overview", () => {
  const $ = load(finishMirrorSeo(read("/"), "/", true));
  expect($("main h1").prev("p").text()).toContain("72 models");
  expect($("#stats-heading").closest("section").text()).not.toContain("91+");
  const brands = load(finishMirrorSeo(read("/merken"), "/merken", true));
  expect(brands('main a[href="/merken/byd"]').first().text()).toContain("2 models");
});

it("uses the light bar in the trail lighting guide", () => {
  const html = '<main><img src="/images/collections/beste-4x4-voor-overlanding.jpg"></main>';
  const $ = load(finishMirrorSeo(html, "/nl/journal/trail-lighting-guide", true));
  expect($("main img").attr("src")).toContain("32-inch-led-lightbar");
});
