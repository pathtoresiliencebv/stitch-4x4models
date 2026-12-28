import type { CheerioAPI } from "cheerio";
import { DEFAULT_MIRROR_IMAGE, mirrorImageForPath } from "@/data/live-mirror/image-map";
import { replaceDefaultPhoto } from "./editorial-photos";

export function prepareCataloguePhotos($: CheerioAPI, base: string) {
  // Imported sections often repeat the page cover as a standalone image.
  $("main img.cms-managed-section__image").each((_, node) => {
    const image = $(node);
    const src = image.attr("src");
    if (src === DEFAULT_MIRROR_IMAGE || src === mirrorImageForPath(base)) image.remove();
  });
  prepareHero($, base);
  $('main img[src="/images/hero/homepage.jpg"]').each((_, node) => {
    const image = $(node);
    const href = image.closest("a").attr("href") || base;
    if (href === "/" && image.closest("section:has(h1)").length) return;
    const photo = mirrorImageForPath(href);
    if (photo === DEFAULT_MIRROR_IMAGE) image.remove();
    else image.attr("src", photo).removeAttr("srcset width height");
  });
  prepareCatalogueCards($, base);
}

function prepareHero($: CheerioAPI, base: string) {
  const hero = $("main img").not("a img").first();
  const src = hero.attr("src");
  const photo = replaceDefaultPhoto(base, src || "");
  if (src && photo !== src) {
    hero.attr("src", photo).removeAttr("srcset width height");
    hero.closest("[data-cms-image]").attr("data-cms-image", photo).css("--cms-section-photo", "url('" + photo + "')");
  }
  if (/^\/merken\/[^/]+\/(?!systemen$)[^/]+$/.test(base)) {
    hero.closest("section:has(h1)").addClass("model-hero");
    // Omit the decorative brand banner when it would illustrate a different vehicle.
    $('main article img[src^="/images/brands/"], main article img[src="/images/hero/homepage.jpg"]').each((_i, image) => {
      if (image === hero[0]) return;
      const section = $(image).closest("section");
      if ($(image).parent().hasClass("aspect-[21/9]") && !section.text().trim() &&
        section.find("img, a, button, video, iframe").length === 1) {
        section.remove();
      } else {
        $(image).remove();
      }
    });
  }
}

function prepareCatalogueCards($: CheerioAPI, base: string) {
  $("main a.group[href]").each((_, node) => {
    const card = $(node);
    const href = card.attr("href")!;
    const path = href.replace(/^\/nl\//, "/");
    const model = /^\/merken\/[^/]+$/.test(base) && path.startsWith(base + "/") &&
      card.hasClass("border-t") && card.find("h3").length > 0;
    if (model) {
      card.removeClass("group").addClass("catalogue-model");
      card.parent().parent(".space-y-2").addClass("catalogue-models");
    }
    if (!model && !/^\/(journal|amerikaans|blog)\//.test(path)) return;
    const source = card.attr("data-cms-image") || card.find("img").first().attr("src");
    const genericCover = path.startsWith("/amerikaans/cultuur/") &&
      (source?.startsWith("/images/brands/") || source === "/images/collections/beste-4x4-voor-overlanding.jpg");
    const photo = !source || source === DEFAULT_MIRROR_IMAGE || genericCover
      ? mirrorImageForPath(path) : replaceDefaultPhoto(path, source);
    if (photo.startsWith("/images/") && photo !== DEFAULT_MIRROR_IMAGE) card.css("--card-photo", "url('" + photo + "')");
  });
}
