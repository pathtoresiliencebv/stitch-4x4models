import type { CheerioAPI } from "cheerio";
import { knownMirrorImagePaths, mirrorImageForPath } from "@/data/live-mirror/image-map";
import { editorialSize } from "./editorial-photos";

const localPhotos = new Set(knownMirrorImagePaths);
const logo = "/images/brand/logo.png";

function widthFor(path: string) {
  if (path === logo) return 480;
  if (path.startsWith("/images/editorial/")) return Number(editorialSize(path)?.width) || 0;
  if (localPhotos.has(path) && path.endsWith(".jpg")) return 1600;
  return 0;
}

function asset(path: string, width: number) {
  return path.replace("/images/", "/images/responsive/" + width + "/") + ".webp";
}

function candidates(path: string, width: number) {
  const sources = [];
  for (const size of [480, 960, 1600]) {
    sources.push(asset(path, size) + " " + Math.min(size, width) + "w");
    if (size >= width) break;
  }
  return sources.join(", ");
}

function prepareForumCards($: CheerioAPI) {
  $("main a.group[href]").each((_, node) => {
    const card = $(node);
    const href = card.attr("href")!;
    if (!/^\/(?:nl\/|en\/)?forum(?:\/[^/]+|\?categorie=.+)$/.test(href)) return;
    if (!card.children("h3").length) return;
    card.removeClass("group").addClass("forum-card");
    const current = card.attr("data-cms-image");
    if (current && !/^\/images\/(hero\/homepage|brands\/[\w-]+|collections\/beste-4x4-(sneeuw-ijs|voor-overlanding))\.jpg$/.test(current)) return;
    const photo = mirrorImageForPath(href);
    card.attr("data-cms-image", photo);
    for (const key of ["--forum-photo", "--forum-category-photo", "--card-photo"]) {
      card.css(key, "url('" + photo + "')");
    }
  });
}

// Keep original URLs for crawlers, social previews and browsers without srcset.
export function applyResponsiveImages($: CheerioAPI, base: string) {
  prepareForumCards($);
  const first = $("main img").first()[0];
  const sizesByPath = new Map<string, string>();
  $("img[src]").each((_index, node) => {
    const image = $(node);
    const path = image.attr("src")!;
    const width = widthFor(path);
    if (!width) return;
    const isShop = base === "/shop";
    const full = node === first && !isShop;
    const sizes = path === logo ? "200px" : full ? "100vw" : "(max-width: 640px) 100vw, 420px";
    image.attr({ srcset: candidates(path, width), sizes });
    if (node === first && isShop) image.attr({ loading: "eager", fetchpriority: "high" });
    if (!sizesByPath.has(path)) sizesByPath.set(path, sizes);
  });
  updatePreloads($, sizesByPath);
  $('[style*="/images/"]').each((_index, node) => {
    const el = $(node);
    el.attr("style", el.attr("style")!.replace(/url\((['"]?)(\/images\/[\w./-]+\.jpg)\1\)/g,
      (original, quote, path) => widthFor(path) ? `url(${quote}${asset(path, 480)}${quote})` : original));
  });
  applySectionCover($, base);
}

function applySectionCover($: CheerioAPI, base: string) {
  const banner = $("main > div > section:first-child, main article > section:first-child")
    .filter(":has(h1):not(:has(img))").first();
  if (banner.length) {
    const custom = banner.attr("data-cms-image");
    const cover = custom && custom !== "/images/hero/homepage.jpg" ? custom : mirrorImageForPath(base);
    if (cover !== "/images/hero/homepage.jpg" && widthFor(cover)) banner.css("--mirror-cover", "url('" + asset(cover, 960) + "')");
  }
}

function updatePreloads($: CheerioAPI, sizesByPath: Map<string, string>) {
  $('link[rel="preload"][as="image"]').each((_index, node) => {
    const preload = $(node);
    const path = preload.attr("href") || preload.attr("imagesrcset")?.split(" ")[0] || "";
    if (!widthFor(path)) return;
    const sizes = sizesByPath.get(path);
    if (!sizes) {
      preload.remove();
      return;
    }
    preload.removeAttr("href").attr({ imagesrcset: candidates(path, widthFor(path)), imagesizes: sizes });
  });
}
