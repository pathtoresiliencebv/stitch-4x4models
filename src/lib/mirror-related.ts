import type { CheerioAPI } from "cheerio";
import groups from "@/data/live-mirror/related-pages.json";
import { publicPathForLocale, type Locale } from "./i18n-routing";

const catalogue: Record<string, string | Record<Locale, string> | undefined>[] = groups;

export function appendRelatedPages($: CheerioAPI, base: string, locale: Locale) {
  const links = new Map<string, string>();
  for (const group of catalogue) {
    if (!Object.hasOwn(group, base)) continue;
    for (const [path, title] of Object.entries(group)) {
      if (!title || path === base) continue;
      const href = publicPathForLocale(path, locale);
      if (!$('main a[href="' + href + '"]').length) {
        links.set(href, typeof title === "string" ? title : title[locale]);
      }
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
