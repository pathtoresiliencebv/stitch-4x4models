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
  "/journal/lean-overland-setup",
  "/journal/plan-electrical-loads",
  "/nl/blog/de-beste-off-road-truck-modellen-voor-avonturiers",
  "/nl/blog/de-geschiedenis-van-de-toyota-hilux",
  "/nl/blog/ontdek-de-beste-4x4-modellen-van-2025-4x4models-com",
  "/nl/blog/welk-4x4-model-is-het-beste-voor-off-road-rijden",

  "/nl/blog/10-beste-4x4-modellen-aller-tijden",
  "/nl/blog/4x4-met-7-zitplaatsen-gezins-4x4",
  "/nl/amerikaans", "/nl/collecties", "/nl/leren", "/nl/forum", "/nl/journal", "/nl/merken/hummer", "/nl/shop",
]);

// Pages where the December 27 release added reading links in both languages.
const linkedPages = new Set([
  "/amerikaans/cultuur/expedition-vehicles",
  "/amerikaans/cultuur/overlanding",
  "/amerikaans/cultuur/pre-runner",
  "/amerikaans/cultuur/rock-crawling",
  "/amerikaans/cultuur/sand-duning",
  "/amerikaans/cultuur/texas-lifted-trucks",
  "/amerikaans/events/bronco-safari",
  "/amerikaans/events/jeep-badge-of-honor",
  "/amerikaans/events/king-of-the-hammers",
  "/amerikaans/events/mint-400",
  "/amerikaans/events/overland-expo-west",
  "/amerikaans/events/rednecks-with-paychecks",
  "/amerikaans/events/sema-show",
  "/amerikaans/events/ultimate-adventure",
  "/amerikaans/tuners/addictive-desert-designs",
  "/amerikaans/tuners/dv8-offroad",
  "/amerikaans/tuners/fox-factory",
  "/amerikaans/tuners/king-shocks",
  "/amerikaans/tuners/method-race-wheels",
  "/amerikaans/tuners/old-man-emu-arb",
  "/amerikaans/tuners/warn-industries",
  "/blog/4x4-met-7-zitplaatsen-gezins-4x4",
  "/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx",
  "/blog/approach-angle-departure-angle-wading-depth",
  "/blog/beste-4x4-texaanse-woestijn-sasquatch",
  "/blog/beste-4x4-voor-overlanding-europa",
  "/blog/budget-4x4-tweedehands-tot-10000-euro",
  "/blog/defender-vs-wrangler-vs-land-cruiser",
  "/blog/differentieelslot-open-limited-slip-locking",
  "/blog/elektrisch-off-road-de-toekomst-van-4x4",
  "/blog/elektrische-4x4-2025",
  "/blog/geschiedenis-jeep-wrangler",
  "/blog/hoe-een-4x4-werkt-techniek-uitgelegd",
  "/blog/overlanding-vs-europa-vs-amerika",
  "/blog/verschil-4x4-awd-4wd",
  "/collecties/amerikaanse-4x4-v8-legacy",
  "/collecties/beste-4x4-sneeuw-ijs",
  "/collecties/beste-4x4-voor-overlanding",
  "/collecties/beste-4x4-woestijn",
  "/collecties/beste-elektrische-4x4-2026",
  "/collecties/budget-4x4-betaalbaar-offroad",
  "/collecties/historische-iconen-4x4-legendes",
  "/collecties/luxe-4x4-premium-offroad",
  "/forum/clubmeetup-nl-2026-zomer-locatie",
  "/forum/offroad-weekend-ardennen-oktober-tips",
  "/forum/trophy-4x4-belgie-2026",
  "/journal/mercedes-g580-eq-range-kritiek",
  "/journal/ram-1500-rho-vervangt-trx",
  "/journal/scout-traveler-productie-2027",
  "/leren/4x4-systemen-uitgelegd",
  "/leren/wat-zijn-4x4-modellen",
]);

function lastModified(path: string, base: string, cmsDate?: string) {
  const updated = Date.parse(cmsDate || "");
  const cmsTime = Number.isFinite(updated) && updated <= Date.now() ? updated : 0;
  const catalogue = base === "/merken" || (/^\/merken\/[^/]+\/[^/]+$/.test(base) && routes.has(base));
  const journal = base.startsWith("/journal/") && Object.hasOwn(guides, base.slice("/journal/".length));
  const revised = catalogue || journal || guideRevision.has(path) || linkedPages.has(base);
  const localTime = revised ? Date.UTC(2026, 11, 27) : 0;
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
