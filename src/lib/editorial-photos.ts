import photos from "@/data/live-mirror/photos.json";
import { stripSupportedLocalePrefix } from "./i18n-routing";

const paths: Record<string, string> = photos.paths;
const sizes: Record<string, number[]> = photos.dimensions;

export function editorialPhoto(path: string) {
  const clean = stripSupportedLocalePrefix(path.split(/[?#]/)[0]);
  if (clean === "/merken/ineos-fusilier") return paths.fusilier;
  const match = clean.match(/^\/(?:merken\/[\w-]+|blog|journal)\/([\w-]+)$/);
  if (!match || !Object.hasOwn(paths, match[1])) return;
  return paths[match[1]];
}

export function editorialSize(path: string) {
  if (!path.startsWith("/images/editorial/")) return;
  const size = sizes[path.slice("/images/editorial/".length)];
  if (Array.isArray(size)) return { width: String(size[0]), height: String(size[1]) };
}

export function replaceDefaultPhoto(path: string, current: string) {
  const base = stripSupportedLocalePrefix(path);
  if (base === "/journal/trail-lighting-guide" && current === "/images/collections/beste-4x4-voor-overlanding.jpg") {
    return "/images/shop/32-inch-led-lightbar-combo.jpg";
  }
  const brand = base.match(/^\/merken\/([\w-]+)\//)?.[1];
  if (/^\/merken\/ineos-fusilier(\/|$)/.test(base) && current === "/images/brands/ineos.jpg") return editorialPhoto(path) || current;
  if (current === "/images/journal/scout-traveler-productie-2027.jpg") return editorialPhoto(path) || current;
  if (brand && current.startsWith("/images/brands/") && current !== "/images/brands/" + brand + ".jpg") return current;
  if (current && !/^\/images\/(?:hero\/homepage|brands\/[\w-]+|collections\/beste-4x4-voor-overlanding)\.jpg$/.test(current)) {
    return current;
  }
  return editorialPhoto(path) || current;
}
