import { describe, expect, it } from "vitest";
import {
  imageForArticleRecord,
  imageForProductRecord,
  imageForVehicleRecord,
  localCmsMediaItems,
  normalizeCmsImageUrl,
} from "@/lib/cms-images";
import { buildDefaultPuckData } from "@/lib/puck/default-data";

describe("CMS image helpers", () => {
  it("normalizes Next image optimizer URLs back to local public images", () => {
    expect(normalizeCmsImageUrl("/_next/image?url=%2Fimages%2Fbrands%2Fhummer.jpg&w=1200&q=75"))
      .toBe("/images/brands/hummer.jpg");
  });

  it("allows Base44 uploads while rejecting malformed or insecure sources", () => {
    const photo = "https://media.base44.com/images/public/4x4/photo.webp";
    expect(normalizeCmsImageUrl(photo)).toBe(photo);
    expect(normalizeCmsImageUrl(photo.replace("https:", "http:"))).toBe("");
    expect(normalizeCmsImageUrl("//foreign.example/banner.jpg")).toBe("");
  });

  it("maps real public upload paths to the CDN and rejects other shops and private uploads", () => {
    const app = "699871557dfcaafa02868052";
    const upload = `https://base44.app/api/apps/${app}/files/mp/public/${app}/photo.png`;
    expect(normalizeCmsImageUrl(upload)).toBe(`https://media.base44.com/images/public/${app}/photo.png`);
    expect(normalizeCmsImageUrl(upload.replace("public", "private"))).toBe("");
    expect(normalizeCmsImageUrl(upload.replace(app, "other"))).toBe("");
  });

  it("rejects expired demo images so admin previews can fall back", () => {
    expect(normalizeCmsImageUrl("https://lh3.googleusercontent.com/aida-public/demo"))
      .toBe("");
  });

  it("falls back to known local route images for admin records", () => {
    expect(imageForVehicleRecord({ brand: "Hummer", slug: "h2" })).toBe("/images/editorial/h2.jpg");
    expect(imageForVehicleRecord({ brand: "Hummer", slug: "unknown" })).toBe("/images/brands/hummer.jpg");
    expect(imageForArticleRecord({ slug: "defender-octa-2026-update", journal_category: "TECH" }))
      .toBe("/images/journal/defender-octa-2026-update.jpg");
    expect(imageForProductRecord({ slug: "warn-zeon-12-s-lier" })).toBe("/images/shop/warn-zeon-12-s-lier.jpg");
  });

  it("exposes local public images to the admin media library", () => {
    expect(localCmsMediaItems().some((item) => item.url === "/images/brands/hummer.jpg")).toBe(true);
  });

  it("uses local images for default admin editor data", () => {
    const data = buildDefaultPuckData({
      page: "home",
      locale: "nl",
      content: {},
      vehicles: [],
      products: [],
      articles: [],
    });
    const serialized = JSON.stringify(data);

    expect(serialized).toContain("/images/hero/homepage.jpg");
    expect(serialized).not.toContain("aida-public");
  });
});
