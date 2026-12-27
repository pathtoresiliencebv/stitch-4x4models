import type { CheerioAPI } from "cheerio";
import groups from "@/data/live-mirror/related-pages.json";
import { publicPathForLocale, type Locale } from "./i18n-routing";

const catalogue: Record<string, string | Record<Locale, string> | undefined>[] = groups;

export function appendRelatedPages($: CheerioAPI, base: string, locale: Locale) {
  if (base === "/merken") return appendModelIndex($, locale);
  const links = new Map<string, string>();
  const existing = new Set($("main a[href]").toArray().map(a => $(a).attr("href")));
  for (const group of catalogue.filter(item => Object.hasOwn(item, base))) {
    for (const [path, title] of Object.entries(group)) {
      if (!title || path === base) continue;
      const href = publicPathForLocale(path, locale);
      if (existing.has(href)) continue;
      links.set(href, typeof title === "string" ? title : title[locale]);
    }
  }
  appendRelatedLinks($, locale, links);
}

export function appendRelatedLinks($: CheerioAPI, locale: Locale, links: Map<string, string>) {
  if (!links.size) return;
  const existing = $("main .related-pages ul").first();
  if (existing.length) {
    // Reserve one slot for a catalogue destination when CMS stories fill the list.
    if (existing.children().length === 4) existing.children().last().remove();
    appendItems($, existing, links);
    return;
  }
  const heading = locale === "nl" ? "Ook interessant" : "Related pages";
  const aside = $("<aside>").addClass("related-pages").attr("aria-label", heading);
  $("<h2>").text(heading).appendTo(aside);
  const list = $("<ul>").appendTo(aside);
  $("main").first().append(aside);
  appendItems($, list, links);
}

function appendItems($: CheerioAPI, list: ReturnType<CheerioAPI>, links: Map<string, string>) {
  for (const [href, label] of [...links].slice(0, Math.max(0, 4 - list.children().length))) {
    $("<li>").append($("<a>").attr("href", href).text(label)).appendTo(list);
  }
}

const brands: Record<string, string> = {
  byd: "BYD", "chevrolet-gmc": "Chevrolet / GMC", dacia: "Dacia", ford: "Ford",
  hummer: "Hummer", ineos: "INEOS", "ineos-fusilier": "INEOS", isuzu: "Isuzu",
  jeep: "Jeep", "land-rover": "Land Rover", mahindra: "Mahindra",
  "mercedes-benz": "Mercedes-Benz", mitsubishi: "Mitsubishi", nissan: "Nissan",
  ram: "RAM", scout: "Scout", suzuki: "Suzuki", toyota: "Toyota",
};

function modelGroups(locale: Locale) {
  const index = new Map<string, Map<string, string>>();
  for (const group of catalogue) {
    for (const [path, title] of Object.entries(group)) {
      if (!title || !path.startsWith("/merken/")) continue;
      const brand = brands[path.split("/")[2]];
      if (!brand) continue;
      const links = index.get(brand) ?? new Map<string, string>();
      links.set(publicPathForLocale(path, locale), typeof title === "string" ? title : title[locale]);
      index.set(brand, links);
    }
  }
  return [...index].sort(([a], [b]) => a.localeCompare(b, locale));
}

function appendModelIndex($: CheerioAPI, locale: Locale) {
  if ($("#model-index").length) return;
  const nav = $("<nav>").addClass("model-index").attr("aria-labelledby", "model-index");
  $("<h2>").attr("id", "model-index")
    .text(locale === "nl" ? "Modellen en 4x4-systemen per merk" : "Models and 4x4 systems by brand")
    .appendTo(nav);
  const columns = $("<div>").appendTo(nav);
  for (const [brand, links] of modelGroups(locale)) {
    const group = $("<section>").appendTo(columns);
    $("<h3>").text(brand).appendTo(group);
    const list = $("<ul>").appendTo(group);
    for (const [href, label] of [...links].sort((a, b) => a[1].localeCompare(b[1], locale))) {
      $("<li>").append($("<a>").attr("href", href).text(label)).appendTo(list);
    }
  }
  $("main").first().append(nav);
}
