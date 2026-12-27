import guides from "@/data/live-mirror/journal-guides.json";
import type { MetadataRoute } from "next";
import manifest from "@/data/live-mirror/manifest.json";
import { imageWithFallback } from "./cms-images";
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

// These editorial changes shipped outside Base44. Preserve later CMS edits
// and never substitute the time of a crawler request.
const guideRevision = new Set([
  "/nl/blog/10-beste-4x4-modellen-aller-tijden",
  "/nl/blog/4x4-met-7-zitplaatsen-gezins-4x4",
  "/nl/amerikaans", "/nl/collecties", "/nl/leren", "/nl/forum", "/nl/journal", "/nl/merken/hummer", "/nl/shop",
]);

function lastModified(path: string, base: string, cmsDate?: string) {
  const updated = Date.parse(cmsDate || "");
  const cmsTime = Number.isFinite(updated) && updated <= Date.now() ? updated : 0;
  const model = /^\/merken\/[^/]+\/(?!systemen$)[^/]+$/.test(base);
  const journal = base.startsWith("/journal/") && Object.hasOwn(guides, base.slice("/journal/".length));
  const localTime = journal || guideRevision.has(path) || (model && routes.has(base)) ? Date.UTC(2026, 11, 27) : 0;
  const latest = Math.max(cmsTime, localTime <= Date.now() ? localTime : 0);
  return latest ? new Date(latest) : undefined;
}

function addEntry(entries: SitemapEntries, path: string, record?: Pick<PageInfo, "updated_date" | "featured_image_url">) {
  const base = stripSupportedLocalePrefix(path);
  if (reserved.test(base)) return;
  const image = imageWithFallback(record?.featured_image_url, base);
  entries.set(path, {
    url: absoluteUrl(path),
    lastModified: lastModified(path, base, record?.updated_date),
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
