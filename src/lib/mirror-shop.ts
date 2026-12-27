import type { CheerioAPI } from "cheerio";
import { mirrorImageForPath } from "@/data/live-mirror/image-map";

const categoryBySku = new Map([
  ["MM", "modelautos"], ["GR", "off-road-gear"],
  ["BK", "boeken-media"], ["MD", "boeken-media"], ["AP", "kleding-merch"],
]);

function filterShop($: CheerioAPI, selected: string, path: string) {
  const section = $("#producten");
  const category = $("main .shop-category").filter((_, node) =>
    $(node).attr("href")?.split("?")[1] === "categorie=" + selected + "#producten"
  ).first();
  if (!category.length) return;
  const cards = section.find(".shop-product");
  const matches = cards.filter((_, node) => {
    const sku = $(node).find("h3").prev().text().match(/SKU\s*([A-Z]+)-/);
    return sku !== null && categoryBySku.get(sku[1]) === selected;
  });
  if (!matches.length) return;
  cards.not(matches).each((_, node) => {
    const card = $(node);
    if (card.parent().children().length === 1 && card.parent().parent().is(".grid")) card.parent().remove();
    else card.remove();
  });
  category.attr("aria-current", "true");
  const heading = section.find("h2").first();
  const reset = $("<a>").attr("href", path + "#producten").text(heading.text());
  heading.text(category.find("h3").text());
  heading.siblings("span").replaceWith(reset);
}

export function prepareShop($: CheerioAPI, path: string, selected?: string | null) {
  $("main a.group[href]").each((_, node) => {
    const card = $(node);
    const href = card.attr("href")!;
    if (!card.find("h3").length) return;
    if (/^\/(?:nl\/|en\/)?shop\?categorie=/.test(href)) {
      card.removeClass("group").addClass("shop-category");
      const image = card.attr("data-cms-image");
      if (!image || image === "/images/hero/homepage.jpg") {
        const photo = mirrorImageForPath(href);
        card.attr("data-cms-image", photo).css("--card-photo", "url('" + photo + "')");
      }
    } else if (/^\/(?:nl\/|en\/)?shop\//.test(href) && card.find("img").length) {
      card.removeClass("group").addClass("shop-product");
      card.children("div").first().removeClass("bg-ink aspect-square");
    }
  });
  $("main .items-baseline > .cms-managed-section__body").each((_, node) => {
    const text = $(node).text().trim();
    if (text === "Models that belong in a true enthusiast's showcase" ||
      text.startsWith("An honest scale model of the workhorse that Australia literally drives around.")) {
      $(node).remove();
    }
  });
  if (selected) filterShop($, selected, path);
}
