import type { CheerioAPI } from "cheerio";
import type { Locale } from "./i18n-routing";

const actions = {
  merken: { nl: "Bekijk modellen", en: "View models" },
  collecties: { nl: "Bekijk collectie", en: "View collection" },
  blog: { nl: "Lees artikel", en: "Read article" },
  journal: { nl: "Lees verhaal", en: "Read story" },
  tuners: { nl: "Bekijk specialist", en: "View specialist" },
  events: { nl: "Bekijk evenement", en: "View event" },
  cultuur: { nl: "Ontdek meer", en: "Explore" },
  model: { nl: "Bekijk model", en: "View model" },
};

function prepareHomeIntro($: CheerioAPI) {
  const hero = $("main section:has(h1)").first();
  const photo = hero.children(".absolute").children("img");
  if (!photo.length) return;
  hero.addClass("home-intro");
  photo.removeClass("animate-ken-burns").attr("alt", "");
  hero.prevAll("div:has(> .divider:only-child)").remove();
}

function actionKey(href: string) {
  const [, section, item, slug] = href.replace(/^\/(nl|en)\//, "/").split("/");
  if (section === "amerikaans") return item;
  return section === "merken" && slug ? "model" : section;
}

export function prepareMirrorLayout($: CheerioAPI, base: string, locale: Locale) {
  if (base === "/") prepareHomeIntro($);
  $("main a.group.no-underline[href]:has(h3)").each((_, node) => {
    const card = $(node);
    const key = actionKey(card.attr("href")!);
    if (!Object.hasOwn(actions, key)) return;
    const media = card.children("div.relative").first();
    if (base === "/amerikaans" && key === "model" && card.hasClass("border-t")) {
      card.removeClass("group").addClass("catalogue-model");
      card.parent().parent(".space-y-2").addClass("catalogue-models");
      card.children(".flex").removeClass("sm:flex-row sm:items-baseline sm:gap-6");
      card.find(".sm\\:w-44").removeClass("sm:w-44");
      card.append($("<div>").text(actions.model[locale] + " →"));
      card.removeAttr("aria-label");
      return;
    }
    if (!media.length || card.find(".card-action, .cms-managed-card__cta").length) return;
    const title = card.find("h3").first();
    const label = actions[key as keyof typeof actions][locale];
    const directory = (key === "tuners" || key === "events") && !media.find("img").length;
    const caption = media.children(".bottom-0, .cms-blog-card__headline");
    if (media.find("h3").length && !caption.length) return;
    card.removeClass("group").addClass("guide-link");
    card.attr("aria-label", title.text().trim() + " – " + label);
    media.children("[aria-hidden=true]").remove();
    caption.removeClass("absolute").addClass("guide-caption").insertAfter(media);
    if (directory) {
      card.addClass("guide-directory");
      media.remove();
    } else {
      media.addClass("guide-photo");
      media.find("img").attr("alt", "");
    }
    card.append($("<span>").addClass("guide-action").text(label));
  });
}
