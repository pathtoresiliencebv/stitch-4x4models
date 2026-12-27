import type { CheerioAPI } from "cheerio";
import { publicPathForLocale, type Locale } from "./i18n-routing";

const destinations = [
  { page: "/", path: "/merken", nl: "Bekijk alle merken", en: "Browse brands" },
  { page: "/", path: "/search", nl: "Zoek een model", en: "Find a model" },
  { page: "/forum", path: "#threads", nl: "Lees discussies", en: "Browse discussions" },
  { page: "/shop", path: "#producten", nl: "Bekijk producten", en: "Browse products" },
];

const cards = [
  { selector: 'a.forum-card[href*="?categorie="]', nl: "Bekijk discussies", en: "View discussions" },
  { selector: 'a.forum-card:not([href*="?categorie="])', nl: "Lees discussie", en: "Read discussion" },
  { selector: "a.shop-category", nl: "Bekijk producten", en: "View products" },
  { selector: 'a.group.border-t[href^="/merken/"], a.group.border-t[href^="/nl/merken/"]', nl: "Bekijk modellen", en: "View models" },
];

function addCardActions($: CheerioAPI, locale: Locale) {
  const main = $("main");
  if (locale === "nl") {
    main.find("a.shop-product span.mt-auto")
      .filter((_, node) => $(node).text().trim() === "Bekijk →").text("Bekijk product →");
  }
  for (const action of cards) {
    main.find(action.selector).each((_, node) => {
      const card = $(node);
      if (card.find(".card-action, .cms-managed-card__cta").length) return;
      const title = card.children("h3, span").first().text().trim();
      if (!title) return;
      card.attr("aria-label", action[locale] + ": " + title);
      card.append($("<span>").addClass("card-action").text(action[locale]));
    });
  }
}

export function addPageActions($: CheerioAPI, base: string, locale: Locale) {
  addCardActions($, locale);
  const heading = $("main h1").first();
  if (heading.siblings(".page-actions").length) return;
  const actions = $("<div>").addClass("page-actions");
  for (const action of destinations.filter(item => item.page === base)) {
    const fragment = action.path.startsWith("#");
    if (fragment && !$(action.path).length) continue;
    const href = fragment ? action.path : publicPathForLocale(action.path, locale);
    actions.append($("<a>").attr("href", href).text(action[locale]));
  }
  if (!actions.children().length) return;
  const intro = heading.next("p");
  (intro.length ? intro : heading).after(actions);
}
