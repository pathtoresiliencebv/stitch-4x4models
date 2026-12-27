import { unstable_cache } from "next/cache";
import { base44List } from "@/lib/base44-api";
import { hasCmsConnection } from "@/lib/base44-transport";
import { buildPublicSitemap, type PageInfo } from "@/lib/public-sitemap";
import type { BlogPost } from "@/types/blog";

export const dynamic = "force-dynamic";

async function published<T>(entity: "WebsitePage" | "BlogPost", webshop: string) {
  const blog = entity === "BlogPost";
  const { records } = await base44List<T>(entity, {
    q: { status: "published", ...(blog ? { is_product: false } : webshop ? { webshop_id: webshop } : {}) },
    limit: 1000,
    sort_by: blog ? "-published_at" : "-updated_date",
  });
  return records;
}

// Cache only a complete public sitemap. A failed refresh must not replace it
// with the smaller set of static routes or expose CMS records in the cache.
const completeSitemap = unstable_cache(async (webshop: string) => {
  const [pages, posts] = await Promise.all([
    published<PageInfo>("WebsitePage", webshop),
    published<BlogPost>("BlogPost", webshop),
  ]);
  return buildPublicSitemap(pages, posts);
}, ["public-sitemap-v1"], { revalidate: 60 });

export default async function sitemap() {
  if (!hasCmsConnection()) return buildPublicSitemap([], []);
  return completeSitemap(process.env.NEXT_PUBLIC_WEBSHOP_ID || "");
}
