import { base44List } from "@/lib/base44-api";
import { buildPublicSitemap, type PageInfo } from "@/lib/public-sitemap";
import type { BlogPost } from "@/types/blog";

export const dynamic = "force-dynamic";

async function published<T>(entity: "WebsitePage" | "BlogPost") {
  const blog = entity === "BlogPost";
  const webshop = process.env.NEXT_PUBLIC_WEBSHOP_ID;
  try {
    const { records } = await base44List<T>(entity, {
      q: { status: "published", ...(blog ? { is_product: false } : webshop ? { webshop_id: webshop } : {}) },
      limit: 1000,
      sort_by: blog ? "-published_at" : "-updated_date",
    });
    return records;
  } catch {
    console.warn("Sitemap could not refresh", entity);
    return [];
  }
}

export default async function sitemap() {
  const [pages, posts] = await Promise.all([published<PageInfo>("WebsitePage"), published<BlogPost>("BlogPost")]);
  return buildPublicSitemap(pages, posts);
}
