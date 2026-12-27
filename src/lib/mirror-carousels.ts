import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { Locale } from "@/lib/i18n-routing";

export type MirrorCarouselApplyResult = {
  html: string;
  applied: number;
};

type CarouselKind = "brands" | "collections";

function stripLocale(href?: string) {
  return String(href || "")
    .replace(/^\/(?:nl|en)(?=\/|$)/, "")
    .split(/[?#]/)[0]
    .replace(/\/$/, "");
}

function isBrandHref(href?: string) {
  const pathname = stripLocale(href);
  return pathname === "/merken" || pathname.startsWith("/merken/");
}

function isCollectionHref(href?: string) {
  const pathname = stripLocale(href);
  return pathname === "/collecties" || pathname.startsWith("/collecties/");
}

function isVisualCard(
  $: cheerio.CheerioAPI,
  element: Element,
  kind: CarouselKind,
) {
  const anchor = $(element);
  const href = anchor.attr("href");
  const matchingHref = kind === "brands" ? isBrandHref(href) : isCollectionHref(href);
  if (!matchingHref) return false;
  return anchor.is(".group.no-underline:has(> div)") || anchor.find("img").length > 0;
}

function cardElements(
  $: cheerio.CheerioAPI,
  root: cheerio.Cheerio<Element>,
  kind: CarouselKind,
) {
  return root.find("a[href]").filter((_index, element) => (
    isVisualCard($, element as Element, kind)
  ));
}

function sectionCarouselKind(
  $: cheerio.CheerioAPI,
  section: cheerio.Cheerio<Element>,
): CarouselKind | undefined {
  const heading = section.find("h1, h2, h3").first().text().replace(/\s+/g, " ").trim().toLowerCase();
  const collectionCards = cardElements($, section, "collections");
  if (
    collectionCards.length >= 4 &&
    /(?:uitgelichte collecties|featured collections)/.test(heading)
  ) {
    return "collections";
  }
  return cardElements($, section, "brands").length >= 4 ? "brands" : undefined;
}

function cardTrack(
  $: cheerio.CheerioAPI,
  section: cheerio.Cheerio<Element>,
  kind: CarouselKind,
) {
  const cards = cardElements($, section, kind);
  if (cards.length < 4) return undefined;

  let candidate = cards.first().parent() as cheerio.Cheerio<Element>;
  while (candidate.length && !candidate.is(section)) {
    const candidateCards = cardElements($, candidate, kind);
    if (
      candidateCards.length === cards.length &&
      (candidate.is(".grid, ul, ol, [data-carousel-track]") || candidate.hasClass("cms-managed-grid"))
    ) {
      // A layout grid can contain an entire article alongside its cards.
      // Only replace the grid when no content outside the cards would be lost.
      const remainder = candidate.clone();
      cardElements($, remainder, kind).remove();
      if (remainder.text().trim() || remainder.find("a, img, form, video, .prose-article").length) return;
      return candidate;
    }
    candidate = candidate.parent() as cheerio.Cheerio<Element>;
  }
  return undefined;
}

function safeId(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "models";
}

function fallbackLabel(kind: CarouselKind, locale: Locale) {
  if (kind === "collections") return locale === "nl" ? "4x4-collecties" : "4x4 collections";
  return locale === "nl" ? "4x4-modellen" : "4x4 models";
}

function controlLabels(kind: CarouselKind, locale: Locale) {
  if (kind === "collections") {
    return locale === "nl"
      ? { previous: "Vorige collecties", next: "Volgende collecties" }
      : { previous: "Previous collections", next: "Next collections" };
  }
  return locale === "nl"
    ? { previous: "Vorige modellen", next: "Volgende modellen" }
    : { previous: "Previous models", next: "Next models" };
}

export function applyVehicleCarousels(
  html: string,
  locale: Locale,
): MirrorCarouselApplyResult {
  const $ = cheerio.load(html);
  let applied = 0;
  const usedTracks = new Set<Element>();

  $("main section").each((_sectionIndex, sectionElement) => {
    const section = $(sectionElement);
    const kind = sectionCarouselKind($, section);
    if (!kind) return;
    const track = cardTrack($, section, kind);
    const trackElement = track?.get(0);
    if (!track?.length || !trackElement || usedTracks.has(trackElement)) return;

    const cards = cardElements($, track, kind).toArray();
    if (cards.length < 4) return;

    usedTracks.add(trackElement);
    const trackHeadings = new Set(track.find("h1, h2, h3").toArray());
    const heading = section.find("h1, h2, h3").filter((_index, element) => (
      !trackHeadings.has(element)
    )).first();
    const headingText = heading.text().replace(/\s+/g, " ").trim();
    const carouselId = `mirror-carousel-${safeId(headingText)}-${applied + 1}`;
    const headingId = heading.length ? (heading.attr("id") || `${carouselId}-title`) : "";
    if (heading.length) heading.attr("id", headingId);
    const regionAttributes: Record<string, string> = {
      role: "region",
      "aria-roledescription": locale === "nl" ? "carrousel" : "carousel",
      "data-mirror-carousel": "true",
      "data-mirror-carousel-kind": kind,
    };
    if (headingId) regionAttributes["aria-labelledby"] = headingId;
    else regionAttributes["aria-label"] = fallbackLabel(kind, locale);
    section
      .addClass("mirror-carousel-section")
      .attr(regionAttributes);

    track
      .empty()
      .addClass("mirror-carousel__track")
      .attr({ id: `${carouselId}-track`, "data-carousel-track": "true" });
    cards.forEach((cardElement, slideIndex) => {
      const slide = $("<div>")
        .addClass("mirror-carousel__slide")
        .attr({
          role: "group",
          "aria-roledescription": "slide",
          "aria-label": locale === "nl"
            ? `${slideIndex + 1} van ${cards.length}`
            : `${slideIndex + 1} of ${cards.length}`,
        });
      slide.append($(cardElement));
      track.append(slide);
    });

    const labels = controlLabels(kind, locale);
    const controls = $("<div>").addClass("mirror-carousel__controls").attr("data-carousel-controls", "true");
    $("<p>")
      .addClass("mirror-carousel__status sr-only")
      .attr({ id: `${carouselId}-status`, role: "status", "aria-live": "polite", "aria-atomic": "true" })
      .appendTo(controls);
    const buttons = $("<div>").addClass("mirror-carousel__buttons");
    $("<button>")
      .addClass("mirror-carousel__button mirror-carousel__button--previous")
      .attr({ type: "button", "aria-label": labels.previous, "aria-controls": `${carouselId}-track`, "data-carousel-previous": "true" })
      .html('<span aria-hidden="true">←</span>')
      .appendTo(buttons);
    $("<button>")
      .addClass("mirror-carousel__button mirror-carousel__button--next")
      .attr({ type: "button", "aria-label": labels.next, "aria-controls": `${carouselId}-track`, "data-carousel-next": "true" })
      .html('<span aria-hidden="true">→</span>')
      .appendTo(buttons);
    controls.append(buttons);
    track.before(controls);
    applied += 1;
  });

  if (applied && !$('script[src="/mirror-carousel.js"]').length) {
    $("<script>").attr({ src: "/mirror-carousel.js", defer: "" }).appendTo("body");
  }

  return { html: $.html(), applied };
}
