import type { CheerioAPI } from "cheerio";
import type { Locale } from "./i18n-routing";

export function filterForum($: CheerioAPI, path: string, locale: Locale, category?: string | null) {
  const heading = $("#threads h2").first();
  const summary = heading.siblings(".cms-managed-section__body");
  const updated = summary.text().trim().replace(/^Updated to /, "Updated through ");
  if (updated && updated === $("#threads > p").first().text().trim()) summary.remove();

  if (locale === "en") {
    $('main a.forum-card[href*="?categorie=techniek#"] h3, #threads a.forum-card div:first-child > span:first-child')
      .filter((_, node) => $(node).text().trim() === "Engineering").text("Technical");
  }
  if (!category) return;
  const selected = $('main a.forum-card[href*="?categorie="]').filter((_, node) =>
    $(node).attr("href")?.split("?")[1] === "categorie=" + category + "#threads"
  ).first();
  const label = selected.find("h3").text().trim();
  if (!label) return;

  selected.attr("aria-current", "true");
  heading.text(label);
  const reset = $("<a>").attr("href", path + "#threads").addClass("text-sm underline inline-flex items-center min-h-11")
    .text(locale === "en" ? "All discussions" : "Alle discussies");
  heading.siblings("span").replaceWith(reset);
  $("#threads a.forum-card").each((_, node) => {
    const card = $(node);
    const tag = card.find("div span").first();
    if (tag.text().trim() === label) return;
    const wrapper = card.parent();
    if (wrapper.parent().hasClass("grid") && wrapper.children().length === 1) wrapper.remove();
    else card.remove();
  });
}
