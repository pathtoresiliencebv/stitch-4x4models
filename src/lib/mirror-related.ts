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
  if (!links.size || $("main .related-pages").length) return;
  const heading = locale === "nl" ? "Ook interessant" : "Related pages";
  const aside = $("<aside>").addClass("related-pages").attr("aria-label", heading);
  $("<h2>").text(heading).appendTo(aside);
  const list = $("<ul>").appendTo(aside);
  for (const [href, label] of [...links].slice(0, 4)) {
    $("<li>").append($("<a>").attr("href", href).text(label)).appendTo(list);
  }
  $("main").first().append(aside);
}
