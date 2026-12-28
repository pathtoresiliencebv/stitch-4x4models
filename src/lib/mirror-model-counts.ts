import type { CheerioAPI } from "cheerio";
import manifest from "@/data/live-mirror/manifest.json";
import { stripSupportedLocalePrefix, type Locale } from "./i18n-routing";

const models = Object.keys(manifest.pages).filter(path => /^\/merken\/[^/]+\/(?!systemen$)[^/]+$/.test(path));
const counts = new Map<string, number>();
for (const path of models) {
  const brand = path.slice(0, path.lastIndexOf("/"));
  counts.set(brand, (counts.get(brand) ?? 0) + 1);
}

function cleanGrid($: CheerioAPI) {
  const seen = new Set<string>();
  $(".catalogue-models > div").each((_, node) => {
    const wrapper = $(node);
    const link = wrapper.children(".catalogue-model").first();
    const href = link.attr("href");
    if (href && seen.has(href)) link.remove();
    if (href) seen.add(href);
    if (!wrapper.children().length && !wrapper.text().trim()) wrapper.remove();
  });
}

function modelLabel(n: number, locale: Locale) {
  if (n === 1) return "1 model";
  return n + (locale === "nl" ? " modellen" : " models");
}

function updateIntro($: CheerioAPI, total: number, locale: Locale) {
  const label = modelLabel(total, locale);
  const intro = $("main h1").first().prev("p");
  const text = intro.text().replace(/\d+\+? (?:modellen|models?)\b/, label);
  if (text !== intro.text()) intro.text(text);
  $(".catalogue-models").prev("p").each((_, node) => {
    const summary = $(node);
    if (/^\d+ (?:modellen|models?) in /.test(summary.text())) {
      summary.text(label + (locale === "nl" ? " in dit overzicht." : " in this guide."));
    }
  });
}

export function syncModelCounts($: CheerioAPI, base: string, locale: Locale) {
  const count = counts.get(base);
  if (count) {
    cleanGrid($);
    updateIntro($, count, locale);
  }
  if (base === "/") {
    updateIntro($, models.length, locale);
    $('section[aria-labelledby="stats-heading"] .font-display').each((_, node) => {
      if (/^(Models|Modellen)$/.test($(node).next().text().trim())) $(node).text(String(models.length));
    });
  }
  $('main a[href*="/merken/"]').each((_, node) => {
    const card = $(node);
    const n = counts.get(stripSupportedLocalePrefix(card.attr("href")!));
    if (!n) return;
    card.find("span, div").filter((_, el) => /^\d+ (?:models?|modellen)$/i.test($(el).text().trim())).text(modelLabel(n, locale));
  });
}
