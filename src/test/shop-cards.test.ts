import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";

it.each(["nl", "en"])("keeps product photos and filters shop categories in %s", locale => {
  const name = locale === "nl" ? "shop" : "en__shop";
  const path = locale === "nl" ? "/nl/shop" : "/shop";
  const raw = load(readFileSync("src/data/live-mirror/pages/" + name + ".html", "utf8"));
  raw('main a[href*="?categorie="]').attr("data-cms-image", "/images/hero/homepage.jpg");
  const source = raw.html();
  const $ = load(finishMirrorSeo(source, path, true));
  const images = $(".shop-category").toArray().map(node => $(node).css("--card-photo"));
  expect(new Set(images).size).toBe(4);
  expect(images.join()).not.toContain("homepage");
  expect($(".shop-product img")).toHaveLength(14);
  expect($(".shop-product .bg-ink")).toHaveLength(0);
  expect($(".page-actions a").attr("href")).toBe("#producten");
  expect($(".shop-category .card-action")).toHaveLength(4);
  expect($(".shop-product span.mt-auto").first().text()).toBe(locale === "nl" ? "Bekijk product →" : "View product →");
  const links = new Set<string>();
  for (const [category, count] of Object.entries({
    modelautos: 4, "off-road-gear": 4, "boeken-media": 3, "kleding-merch": 3,
  })) {
    const filtered = load(finishMirrorSeo(source, path, true, category));
    expect(filtered(".shop-product"), category).toHaveLength(count);
    expect(filtered('.shop-category[aria-current="true"]').attr("href")).toContain(category);
    expect(filtered("#producten h2").siblings("a").attr("href")).toBe(path + "#producten");
    filtered(".shop-product").each((_, node) => { links.add(filtered(node).attr("href")!); });
  }
  expect(links.size).toBe(14);
  expect(load(finishMirrorSeo(source, path, true, "unknown"))(".shop-product")).toHaveLength(14);
});
