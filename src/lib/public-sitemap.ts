import type { MetadataRoute } from "next";
import manifest from "@/data/live-mirror/manifest.json";
import { mirrorImageForPath } from "@/data/live-mirror/image-map";
import { normalizeCmsImageUrl } from "./cms-images";
import { publicPathForCmsSlug, publicPathForLocale, stripSupportedLocalePrefix } from "./i18n-routing";
import { blogSurfaceForPost, publishedPostsForLocale } from "./mirror-blog";
import { absoluteUrl } from "./seo";
import type { BlogPost } from "@/types/blog";

export type PageInfo = {
  slug: string;
  status?: string;
  updated_date?: string;
  featured_image_url?: string | null;
};

const routes = new Set(Object.keys(manifest.pages).map(stripSupportedLocalePrefix));
const reserved = /^\/(?:api|admin|live-mirror|login|register|search|zoeken|checkout|images|favicons|brand-kit|mirror-next-static|en|nl|shop\/(?:cart|checkout|order-confirmed))(?:\/|$)/;

type SitemapEntries = Map<string, MetadataRoute.Sitemap[number]>;

function addEntry(entries: SitemapEntries, path: string, record?: Pick<PageInfo, "updated_date" | "featured_image_url">) {
  const base = stripSupportedLocalePrefix(path);
  if (reserved.test(base)) return;
  const updated = Date.parse(record?.updated_date || "");
  const image = normalizeCmsImageUrl(record?.featured_image_url) || mirrorImageForPath(base);
  entries.set(path, {
    url: absoluteUrl(path),
    lastModified: Number.isFinite(updated) && updated <= Date.now() ? new Date(updated) : undefined,
    // Next serializes image URLs directly into XML.
    images: image ? [absoluteUrl(image).replaceAll("&", "&amp;")] : undefined,
  });
}

function addPosts(entries: SitemapEntries, posts: BlogPost[]) {
  for (const locale of ["en", "nl"] as const) {
    for (const post of publishedPostsForLocale(posts, locale)) {
      const slug = post.slug?.trim();
      if (!slug || !/^[\w-]+$/.test(slug)) continue;
      const path = ["/blog/" + slug, "/journal/" + slug].find((candidate) => routes.has(candidate))
        || "/" + blogSurfaceForPost(post) + "/" + slug;
      addEntry(entries, publicPathForLocale(path, locale), post);
    }
  }
}

export function buildPublicSitemap(pages: PageInfo[], posts: BlogPost[]): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const locale of ["en", "nl"] as const) {
    for (const path of routes) addEntry(entries, publicPathForLocale(path, locale));
  }
  for (const page of pages) {
    if (page.status !== "published" || !page.slug || !/^[\w-]+(?:\/[\w-]+)*$/.test(page.slug)) continue;
    addEntry(entries, publicPathForCmsSlug(page.slug), page);
  }
  addPosts(entries, posts);
  for (const [path, entry] of entries) {
    const en = entries.get(publicPathForLocale(path, "en"))?.url;
    const nl = entries.get(publicPathForLocale(path, "nl"))?.url;
    if (en && nl) entry.alternates = { languages: { en, nl, "x-default": en } };
  }
  return [...entries.values()];
}
