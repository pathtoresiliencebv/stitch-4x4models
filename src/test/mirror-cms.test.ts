import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import { applyMirrorCmsContent, mirrorCmsFallbackBundle } from "@/lib/mirror-cms";

const shell = `<!doctype html>
<html lang="nl">
  <head>
    <title>Lokale titel</title>
    <meta name="description" content="Lokale omschrijving">
    <link rel="canonical" href="https://www.4x4models.com/merken">
  </head>
  <body>
    <header>
      <img src="/images/brand/logo.png" alt="4x4models">
      <nav><a href="/merken">Merken</a><a href="/blog">Blog</a></nav>
      <nav id="mobile-nav"><a href="/merken">Merken</a><a href="/blog">Blog</a></nav>
    </header>
    <main>
      <section>
        <h1>Alle merken.</h1>
        <p>Lokale intro</p>
      </section>
      <section id="brand-grid">
        <h2>Lokale sectie</h2>
        <p>Lokale body</p>
        <div>
          <a class="group no-underline" href="/merken/toyota">
            <div><img src="/images/brands/toyota.jpg" alt="Toyota"></div>
            <div><h3>Toyota</h3><p>Lokale kaarttekst</p><span>Bekijk</span></div>
          </a>
        </div>
      </section>
    </main>
    <footer>
      <a class="powered-by-link" href="https://example.com">Voorbeeld</a>
    </footer>
  </body>
</html>`;

describe("mirror CMS structured rendering", () => {
  it("applies page SEO, sections, cards, images, buttons, and global content", () => {
    const result = applyMirrorCmsContent(shell, {
      page: {
        id: "page-1",
        slug: "merken",
        title: "Merken",
        seo_title: "Alle 4x4 merken | 4x4models",
        meta_description: "Vind alle belangrijke 4x4 merken.",
        canonical_url: "https://www.4x4models.com/merken",
        seo_score: 91,
      },
      sections: [
        {
          id: "section-1",
          page_slug: "merken",
          section_key: "brand-grid",
          section_type: "brand_grid",
          title: "Merken uit het CRM",
          body: "Deze tekst komt uit de beheeromgeving.",
          status: "published",
          sort_order: 20,
        },
      ],
      cards: [
        {
          id: "card-1",
          page_slug: "merken",
          section_key: "brand-grid",
          card_type: "brand",
          title: "Toyota Land Cruiser",
          body: "Beheerbare kaarttekst.",
          image_url: "/images/brands/hummer.jpg",
          image_alt: "Toyota Land Cruiser in terrein",
          href: "/merken/toyota/land-cruiser-300",
          cta_label: "Bekijk model",
          status: "published",
          sort_order: 10,
        },
      ],
      globalContent: [
        {
          id: "nav",
          page: "global",
          section: "navigation",
          key: "main_links",
          value_long: JSON.stringify([
            { label: "4x4models", href: "/" },
            { label: "4x4 merken", href: "/merken" },
            { label: "Verhalen", href: "/blog" },
          ]),
        },
        {
          id: "powered",
          page: "global",
          section: "footer",
          key: "powered_by",
          value: "jasonmohabali.com",
          link_url: "https://jasonmohabali.com",
        },
      ],
      pageContent: [],
    }, "/merken");

    expect(result.html).toContain("<title>Alle 4x4 merken | 4x4models</title>");
    expect(result.html).toContain('content="Vind alle belangrijke 4x4 merken."');
    expect(result.html).toContain("Merken uit het CRM");
    expect(result.html).toContain("Deze tekst komt uit de beheeromgeving.");
    expect(result.html).toContain("Toyota Land Cruiser");
    expect(result.html).toContain("Beheerbare kaarttekst.");
    expect(result.html).toContain('href="/merken/toyota/land-cruiser-300"');
    expect(result.html).toContain('src="/images/brands/hummer.jpg"');
    expect(result.html).toContain("--card-photo: url('/images/brands/hummer.jpg')");
    const header = cheerio.load(result.html)("header nav a");
    expect(header.map((_index, a) => a.attribs.href).get()).toEqual(["/merken", "/blog", "/merken", "/blog"]);
    expect(header.eq(2).text()).toBe("4x4 merken");
    expect(result.html).toContain('href="https://jasonmohabali.com"');
    expect(result.applied).toEqual({
      page: true,
      sections: 1,
      cards: 1,
      globals: 2,
    });
  });

  it("keeps the local mirror untouched when managed data is absent", () => {
    const result = applyMirrorCmsContent(shell, mirrorCmsFallbackBundle(), "/merken");

    expect(result.html).toContain("Lokale sectie");
    expect(result.html).toContain("Lokale kaarttekst");
    expect(result.applied).toEqual({
      page: false,
      sections: 0,
      cards: 0,
      globals: 0,
    });
  });

  it("adds, removes, and reorders managed sections and cards", () => {
    const result = applyMirrorCmsContent(shell, {
      page: {
        id: "page-1",
        slug: "merken",
        title: "Beheerbare merken",
        featured_image_url: "/images/brands/ford.jpg",
      },
      sections: [
        {
          id: "new-section",
          page_slug: "merken",
          section_key: "nieuw",
          section_type: "card_grid",
          eyebrow: "Nieuw",
          title: "Toegevoegd in Base44",
          body: "Deze sectie bestond niet in de lokale mirror.",
          cta_label: "Alle modellen",
          cta_url: "/merken",
          status: "published",
          sort_order: 10,
        },
        {
          id: "section-1",
          page_slug: "merken",
          section_key: "brand-grid",
          section_type: "brand_grid",
          title: "Bestaande sectie",
          status: "published",
          sort_order: 20,
        },
      ],
      cards: [
        {
          id: "new-card",
          page_slug: "merken",
          section_key: "nieuw",
          section_id: "new-section",
          card_type: "model",
          title: "Nieuwe Ford-kaart",
          body: "Volledig toegevoegd vanuit het CMS.",
          image_url: "/images/brands/ford.jpg",
          href: "/merken/ford",
          cta_label: "Open Ford",
          status: "published",
          sort_order: 10,
        },
      ],
      globalContent: [],
      pageContent: [],
    }, "/merken");

    expect(result.html.indexOf("Toegevoegd in Base44")).toBeLessThan(
      result.html.indexOf("Bestaande sectie"),
    );
    expect(result.html).toContain("Nieuwe Ford-kaart");
    expect(result.html).toContain("Volledig toegevoegd vanuit het CMS.");
    expect(result.html).toContain('href="/merken/ford"');
    expect(result.html).toContain("Open Ford →");
    expect(result.html).not.toContain("Toyota</h3>");
    expect(result.html).not.toContain("Alle merken.</h1>");
    expect(result.applied.sections).toBe(2);
    expect(result.applied.cards).toBe(1);
  });

  it("renders safe rich text from the WYSIWYG editor", () => {
    const result = applyMirrorCmsContent(shell, {
      page: { id: "page-1", slug: "merken", title: "Merken" },
      sections: [
        {
          id: "text-section",
          page_slug: "merken",
          section_key: "brand-grid",
          section_type: "text",
          title: "Beheerbare tekst",
          body: '<h3>Subkop</h3><p>Tekst met <strong>opmaak</strong> en <a href="/merken/ford">een link</a>.</p><script>alert("no")</script>',
          status: "published",
          sort_order: 10,
        },
      ],
      cards: [],
      globalContent: [],
      pageContent: [],
    }, "/merken");

    expect(result.html).toContain("<h3>Subkop</h3>");
    expect(result.html).toContain("<strong>opmaak</strong>");
    expect(result.html).toContain('href="/merken/ford"');
    expect(result.html).not.toContain("<script>");
    expect(result.html).not.toContain("alert(");
  });

  it("creates missing rich text, image, and button markup on dynamic CMS pages", () => {
    const dynamicShell = `<!doctype html>
      <html><head><title>4x4models</title></head><body><main>
        <section id="cms-dynamic-placeholder"><h1>4x4models</h1></section>
      </main></body></html>`;
    const result = applyMirrorCmsContent(dynamicShell, {
      page: {
        id: "dynamic-page",
        slug: "en/cms-check",
        title: "CMS acceptance",
      },
      sections: [
        {
          id: "dynamic-section",
          page_slug: "en/cms-check",
          section_key: "cms-dynamic-placeholder",
          section_type: "text",
          eyebrow: "CMS",
          title: "Rich text and media",
          body: '<p>Formatted <strong>content</strong>.</p><p><a href="/merken/hummer/h2" data-cms-button="true">Explore Hummer H2</a></p>',
          image_url: "/images/journal/defender-octa-2026-update.jpg",
          image_alt: "Land Rover Defender OCTA",
          status: "published",
          sort_order: 0,
        },
      ],
      cards: [
        {
          id: "dynamic-card",
          page_slug: "en/cms-check",
          section_key: "cms-dynamic-placeholder",
          title: "Managed card",
          href: "/journal/defender-octa-2026-update",
          status: "published",
          sort_order: 0,
        },
      ],
      globalContent: [],
      pageContent: [],
    }, "/cms-check");

    expect(result.html).toContain("Formatted <strong>content</strong>");
    expect(result.html).toContain('data-cms-button="true"');
    expect(result.html).toContain(">Explore Hummer H2</a>");
    expect(result.html).toContain('src="/images/journal/defender-octa-2026-update.jpg"');
    expect(result.html).toContain('alt="Land Rover Defender OCTA"');
    expect(result.html).toContain("Managed card");
  });

  it("does not append a standalone hero image below a CMS card grid", () => {
    const result = applyMirrorCmsContent(shell, {
      page: { id: "page-1", slug: "merken", title: "Merken" },
      sections: [{
        id: "grid-section",
        page_slug: "merken",
        section_key: "brand-grid",
        section_type: "brand_grid",
        title: "Merken uit het CMS",
        image_url: "/images/hero/homepage.jpg",
        image_alt: "Decoratief overzicht",
        status: "published",
      }],
      cards: [],
      globalContent: [],
      pageContent: [],
    }, "/merken");
    const $ = cheerio.load(result.html);
    const section = $('[data-cms-section-key="brand-grid"]');

    expect(section.find(".cms-managed-section__image")).toHaveLength(0);
    expect(section.attr("data-cms-image")).toBeUndefined();
    expect(section.attr("style") || "").not.toContain("--cms-section-photo");
  });
});

it("retains the original model introduction when the imported body repeats its translated label", () => {
  const page = '<main><section id="intro"><div><p class="uppercase">Overzicht</p></div><div><p>Original model introduction</p></div></section></main>';
  const result = applyMirrorCmsContent(page, {
    ...mirrorCmsFallbackBundle(),
    sections: [{ id: "intro", section_key: "intro", page_slug: "en/merken/toyota/hilux", section_type: "text", body: "Overview" }],
  }, "/merken/toyota/hilux");
  expect(result.html).toContain("Original model introduction");
});

it("keeps editorial links inline and prevents navigation from replacing product cards", () => {
  const html = '<main><section id="models"><a href="/nl/merken">Alle merken</a>'
    + '<p class="prose-article"><a href="/nl/merken/ford">Ford</a></p>'
    + '<div class="grid"><a href="/nl/merken/ford/bronco"><h3>Bronco</h3></a></div></section></main>';
  const result = applyMirrorCmsContent(html, {
    ...mirrorCmsFallbackBundle(),
    sections: [{ id: "s", section_key: "models", page_slug: "merken", section_type: "brand_grid" }],
    cards: ["/merken", "/merken/ford", "/merken/ford/bronco"].map((href, i) => ({
      id: String(i), section_id: "s", section_key: "models", page_slug: "merken", href, title: i === 0 ? "Alle merken" : "Link " + i,
    })),
  }, "/nl/merken");
  const $ = cheerio.load(result.html);
  expect($("a")).toHaveLength(3);
  expect($(".prose-article a").text()).toBe("Ford");
  expect($("h3").text()).toBe("Link 2");
});

it("keeps a translated category action from taking a product card's place", () => {
  const href = "/shop?categorie=boeken-media#producten";
  const product = "/shop/boek-land-cruiser-de-legende";
  const html = `<main><section id="related"><a href="${href}">Alle in Boeken →</a>
    <div class="grid"><a href="${product}"><h3>Book</h3><span>€ 45</span></a></div></section></main>`;
  const result = applyMirrorCmsContent(html, {
    ...mirrorCmsFallbackBundle(),
    sections: [{ id: "s", section_key: "related", page_slug: "shop", section_type: "product_grid" }],
    cards: [href, product].map((url, i) => ({
      id: String(i), section_id: "s", section_key: "related", page_slug: "shop", href: url,
      title: i === 0 ? "All in Books & Media →" : "Land Cruiser",
    })),
  }, "/nl/shop");
  const $ = cheerio.load(result.html);
  expect($("a")).toHaveLength(2);
  expect($("h3").text()).toBe("Land Cruiser");
  expect($("h3").parent().attr("href")).toBe(product);
  expect($("h3").siblings("span").text()).toBe("€ 45");
});
