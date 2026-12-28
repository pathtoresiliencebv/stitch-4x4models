import { applyArticleCopy, isImportedGuide } from "./mirror-articles";
import type { CheerioAPI } from "cheerio";
import type { Locale } from "./i18n-routing";
import english from "@/data/live-mirror/english-copy.json";
import dutch from "@/data/live-mirror/dutch-copy.json";
import guides from "@/data/live-mirror/journal-guides.json";

const copy: Record<Locale, Record<string, string>> = { en: english, nl: dutch };
const boilerplate = {
  en: "Start with the use case, then compare size, payload, drivetrain, aftermarket support and maintenance. A good 4x4 build stays focused before it gets expensive.",
  nl: "Begin bij het gebruiksdoel en vergelijk daarna formaat, laadvermogen, aandrijving, aftermarket en onderhoud. Een goede 4x4 build blijft eerst gefocust.",
};

export function localized(text: string, locale: Locale) {
  const key = text.trim().replace(/\s+/g, " ");
  const dictionary = copy[locale];
  if (locale === "en" && key === "Lieren, bumpers, locking hubs") return "Winches, bumpers, locking hubs";
  if (!Object.hasOwn(dictionary, key)) return text;
  return text.replace(/\S[\s\S]*\S|\S/, () => dictionary[key]);
}

export function localizedMetadata(field: "title" | "description", text: string, locale: Locale) {
  const key = field + ":" + text.trim();
  return Object.hasOwn(copy[locale], key) ? copy[locale][key] : localized(text, locale);
}

function localizeGuide($: CheerioAPI, base: string, locale: Locale) {
  const slug = base.match(/^\/journal\/([^/]+)$/)?.[1];
  if (!slug || !Object.hasOwn(guides, slug)) return;
  const paragraphs = $(".cms-blog-detail__content > p");
  if (paragraphs.length !== 2 || paragraphs.last().text().trim() !== boilerplate[locale]) return;
  const guide = guides[slug as keyof typeof guides];
  paragraphs.last().text(guide[locale]);
  const example = guide.example[locale];
  paragraphs.last().after($("<h2>").text(example.heading), $("<p>").text(example.text));
  if (paragraphs.first().text() === $(".cms-blog-detail__intro").text()) paragraphs.first().remove();
  $(".cms-blog-detail__meta").each((_, node) => {
    const meta = $(node);
    meta.text(meta.text().replace(/\d+ min read$/, locale === "nl" ? "1 min leestijd" : "1 min read"));
  });
}

// Match the original copy exactly so later CMS edits always take precedence.
export function localizeMirrorCopy($: CheerioAPI, base: string, locale: Locale) {
  const path = locale === "nl" ? "/nl" + base : base;
  const imported = isImportedGuide($, path);
  localizeGuide($, base, locale);
  if (locale === "en") {
    $("main h1, main h2, main h3").each((_, node) => {
      const heading = $(node);
      if (heading.text().trim().endsWith("Ford Motor Company")) heading.text(heading.text());
    });
  }
  if (locale === "en" && base.startsWith("/amerikaans/tuners/")) {
    $("main h2, main p").each((_, node) => {
      const current = $(node).text().trim();
      const translated = current
        .replace(/^Waar (.+) voor staat$/, "What $1 stands for")
        .replace(/^Merken waarop (.+) past$/, "Brands $1 fits")
        .replace(/^De producten waar (.+) vandaag de dag mee wordt geassocieerd\.$/, "Products associated with $1.");
      if (current !== translated) $(node).text(translated);
    });
  }
  const title = $("title").first();
  title.text(localizedMetadata("title", title.text(), locale));
  $("body, body *").not("script, style, noscript, code, pre, svg, textarea").contents().each((_, node) => {
    if (node.type !== "text" || !node.data.trim()) return;
    node.data = localized(node.data, locale)
      .replace(/ \((?:the SUV variant is already (?:listed )?in|de SUV-variant staat al in) brands\.json\)/gi, "");
  });
  const description = $("meta[name=description]").first();
  const content = description.attr("content") || "";
  description.attr("content", localizedMetadata("description", content, locale));
  for (const [selector, attr] of [["img[alt]", "alt"], ["[aria-label]", "aria-label"]]) {
    $(selector).each((_, node) => {
      const current = $(node).attr(attr);
      if (current) $(node).attr(attr, localized(current, locale));
    });
  }
  applyArticleCopy($, path, imported);
  removeRepeatedCopy($);
}

function removeRepeatedCopy($: CheerioAPI) {
  $("main .cms-managed-section__body").each((_, node) => {
    const body = $(node);
    const text = body.text().trim();
    const cardCopy = body.closest("section").find("a p");
    if (text && cardCopy.toArray().some(el => $(el).text().trim() === text)) {
      body.remove();
      return;
    }
    const labels = body.siblings(".uppercase, h1, h2").add(body.parent().prev().children(".uppercase"));
    if (labels.toArray().some((el) => $(el).text().trim() === body.text().trim())) body.remove();
  });
  $("main .prose-article > p + p").each((_, node) => {
    const paragraph = $(node);
    if (!paragraph.children().length && paragraph.text().trim() && paragraph.prev().text() === paragraph.text()) {
      paragraph.remove();
    }
  });
}
