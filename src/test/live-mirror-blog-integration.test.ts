import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as cheerio from "cheerio";
import { GET } from "@/app/live-mirror/[[...path]]/route";

const publishedPost = {
  id: "live-blog",
  title: "Automatisch gepubliceerd vanuit Base44",
  slug: "automatisch-gepubliceerd",
  locale: "nl",
  status: "published",
  is_product: false,
  excerpt: "Deze kaart en detailpagina komen rechtstreeks uit BlogPost.",
  content: "<p>Volledige backendinhoud.</p>",
  featured_image_url: "/images/brands/toyota.jpg",
  published_at: "2026-08-24T12:00:00.000Z",
};

const publishedJournalPost = {
  ...publishedPost,
  id: "live-journal",
  title: "Journalbericht rechtstreeks uit Base44",
  slug: "journalbericht-base44",
  journal_category: "NIEUWS",
  published_at: "2026-08-25T12:00:00.000Z",
};

function responseForUrl(url: string) {
  if (url.includes("/entities/BlogPost?")) {
    return new Response(JSON.stringify({ records: [publishedPost] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }
  return new Response(JSON.stringify({ records: [] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("live mirror BlogPost integration", () => {
  it.each(["/nl/merken", "/merken"])("offers mobile navigation on %s and its subpages", async (section) => {
    const path = section + "/isuzu/mu-x";
    const response = await GET(new Request("https://www.4x4models.com" + path), {
      params: Promise.resolve({ path: path.slice(1).split("/") }),
    });
    const $ = cheerio.load(await response.text());
    expect($('button[popovertarget="mobile-nav"]')).toHaveLength(1);
    expect($('#mobile-nav[popover="auto"] a')).toHaveLength(9);
    expect($('#mobile-nav a[aria-current="location"]').attr("href")).toBe(section);
    expect($("title").text()).toContain(section.startsWith("/nl") ? "2e generatie" : "2nd generation");
  });

  it("reports an upstream outage as temporary instead of a missing article", async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 502 }));
    vi.stubGlobal("fetch", fetch);
    const response = await GET(new Request("https://www.4x4models.com/nl/blog/new"), {
      params: Promise.resolve({ path: ["nl", "blog", "new"] }),
    });
    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("30");
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  beforeEach(() => {
    process.env.BASE44_API_KEY = "test-key";
    process.env.BASE44_MIRROR_ENABLED = "false";
    vi.stubGlobal("fetch", vi.fn((input: string | URL | Request) => (
      Promise.resolve(responseForUrl(String(input)))
    )));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.BASE44_API_KEY;
    delete process.env.BASE44_MIRROR_ENABLED;
  });

  it("adds a published backend article to the real Dutch homepage", async () => {
    const response = await GET(
      new Request("https://www.4x4models.com/nl"),
      { params: Promise.resolve({ path: ["nl"] }) },
    );
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("x-cms-blogposts")).toBe("1");
    expect(response.headers.get("x-cms-blog-read")).toBe("ok");
    expect(html).toContain("Automatisch gepubliceerd vanuit Base44");
    expect(html).toContain('href="/nl/blog/automatisch-gepubliceerd"');

    const blogCall = vi.mocked(fetch).mock.calls.find(([input]) => (
      String(input).includes("/entities/BlogPost?")
    ));
    const blogUrl = new URL(String(blogCall?.[0]));
    expect(JSON.parse(blogUrl.searchParams.get("q") || "{}")).toEqual({
      status: "published",
      is_product: false,
    });
  });

  it("keeps BlogPost cards visible with structured CMS sections but no duplicate WebsiteCards", async () => {
    process.env.BASE44_MIRROR_ENABLED = "true";
    const collectionCards = Array.from({ length: 4 }, (_value, index) => ({
      id: `collection-${index + 1}`,
      page_slug: "home",
      section_key: "uitgelichte-collecties",
      card_type: "collection",
      title: `CMS collectie ${index + 1}`,
      href: index === 0 ? "/collecties" : `/collecties/cms-${index + 1}`,
      image_url: `/images/collections/collection-${index + 1}.jpg`,
      status: "published",
      sort_order: index + 1,
      locale: "nl",
    }));
    const recordsByEntity: Record<string, unknown[]> = {
      BlogPost: [publishedPost, publishedJournalPost],
      WebsitePage: [{
        id: "home-page",
        slug: "home",
        title: "4x4models",
        status: "published",
      }],
      WebsiteSection: [
        {
          id: "collections-section",
          page_slug: "home",
          section_key: "uitgelichte-collecties",
          section_type: "card_grid",
          title: "Uitgelichte collecties",
          image_url: "/images/hero/homepage.jpg",
          status: "published",
          sort_order: 1,
          locale: "nl",
        },
        {
          id: "journal-section",
          page_slug: "home",
          section_key: "uit-het-journal",
          section_type: "article_grid",
          title: "Uit het journal",
          image_url: "/images/hero/homepage.jpg",
          status: "published",
          sort_order: 2,
          locale: "nl",
        },
        {
          id: "blog-section",
          page_slug: "home",
          section_key: "uitgelichte-artikelen",
          section_type: "article_grid",
          title: "Uitgelichte artikelen",
          image_url: "/images/hero/homepage.jpg",
          status: "published",
          sort_order: 3,
          locale: "nl",
        },
      ],
      WebsiteCard: collectionCards,
      SiteContent: [],
    };
    vi.stubGlobal("fetch", vi.fn((input: string | URL | Request) => {
      const entity = String(input).match(/\/entities\/([^?]+)/)?.[1] || "";
      return Promise.resolve(new Response(JSON.stringify({ records: recordsByEntity[entity] || [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }));
    }));

    const response = await GET(
      new Request("https://www.4x4models.com/nl"),
      { params: Promise.resolve({ path: ["nl"] }) },
    );
    const html = await response.text();
    const $ = cheerio.load(html);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-mirror-source")).toBe("base44-structured");
    expect(response.headers.get("x-cms-blogposts")).toBe("2");
    expect(response.headers.get("x-cms-carousels")).toBe("1");
    expect($(".cms-blog-home-grid[data-cms-blog-grid='journal'] > .cms-blog-card-slide")).toHaveLength(1);
    expect($(".cms-blog-home-grid[data-cms-blog-grid='blog'] > .cms-blog-card-slide")).toHaveLength(1);
    expect($('a[href="/nl/journal/journalbericht-base44"]')).toHaveLength(1);
    expect($('a[href="/nl/blog/automatisch-gepubliceerd"]')).toHaveLength(1);
    expect($(".bg-sky-soft")).toHaveLength(0);
    expect($("[data-cms-image='/images/hero/homepage.jpg']")).toHaveLength(0);
    expect($("[data-mirror-carousel-kind='collections'] .mirror-carousel__slide")).toHaveLength(4);
    $("[data-mirror-carousel-kind='collections'] .mirror-carousel__slide").each((_index, slide) => {
      expect($(slide).children("a[href]")).toHaveLength(1);
    });
  });

  it("serves a new BlogPost slug even when no static mirror file exists", async () => {
    const response = await GET(
      new Request("https://www.4x4models.com/nl/blog/automatisch-gepubliceerd"),
      { params: Promise.resolve({ path: ["nl", "blog", "automatisch-gepubliceerd"] }) },
    );
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("x-cms-blogposts")).toBe("1");
    expect(html).toContain("cms-blog-detail");
    expect(html).toContain("Volledige backendinhoud.");
  });

  it("updates the public listing count after inserting the backend article", async () => {
    const response = await GET(
      new Request("https://www.4x4models.com/nl/blog"),
      { params: Promise.resolve({ path: ["nl", "blog"] }) },
    );
    const html = await response.text();
    const $ = cheerio.load(html);
    const counter = $("main section").first().find("p").first().text().replace(/\s+/g, " ").trim();
    expect(response.status).toBe(200);
    expect(counter).toBe("18 artikelen");
  });

  it("restores structured local copy for a flattened legacy Base44 article", async () => {
    const flattenedJournalPost = {
      id: "flattened-journal",
      title: "Toyota Land Cruiser 250: twee nieuwe Europa-trims voor modeljaar 2026",
      slug: "toyota-land-cruiser-250-europa-2026-trims",
      locale: "nl",
      status: "published",
      is_product: false,
      excerpt: "Toyota voegt twee uitvoeringen toe.",
      content: `<p>${"Vervuilde broninhoud zonder structuur. ".repeat(30)}</p>`,
      featured_image_url: "/images/journal/toyota-land-cruiser-250-europa-2026-trims.jpg",
      published_at: "2026-07-01T12:00:00.000Z",
    };
    vi.stubGlobal("fetch", vi.fn((input: string | URL | Request) => (
      Promise.resolve(String(input).includes("/entities/BlogPost?")
        ? new Response(JSON.stringify({ records: [flattenedJournalPost] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
        : new Response(JSON.stringify({ records: [] }), { status: 200 }))
    )));

    const response = await GET(
      new Request("https://www.4x4models.com/nl/journal/toyota-land-cruiser-250-europa-2026-trims"),
      { params: Promise.resolve({ path: ["nl", "journal", "toyota-land-cruiser-250-europa-2026-trims"] }) },
    );
    const html = await response.text();
    const $ = cheerio.load(html);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-cms-blog-read")).toBe("ok");
    expect($(".cms-blog-detail__content h2").first().text()).toBe("Wat krijg je?");
    expect($(".cms-blog-detail__content p").length).toBeGreaterThan(3);
    expect(html).not.toContain("Vervuilde broninhoud zonder structuur");
  });
});
