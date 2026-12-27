import type { CheerioAPI } from "cheerio";
import { knownMirrorImagePaths } from "@/data/live-mirror/image-map";
import { editorialSize } from "./editorial-photos";

const localPhotos = new Set(knownMirrorImagePaths);
const logo = "/images/brand/logo.png";

function widthFor(path: string) {
  if (path === logo) return 480;
  if (localPhotos.has(path) && path.endsWith(".jpg")) return 1600;
  return path.endsWith(".jpg") ? Number(editorialSize(path)?.width) : 0;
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

// Keep original URLs for crawlers, social previews and browsers without srcset.
export function applyResponsiveImages($: CheerioAPI, base: string) {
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
  $('[style*="/images/"]').each((_index, node) => {
    const el = $(node);
    el.attr("style", el.attr("style")!.replace(/url\((['"]?)(\/images\/[\w./-]+\.jpg)\1\)/g,
      (original, quote, path) => widthFor(path) ? `url(${quote}${asset(path, 480)}${quote})` : original));
  });
}
