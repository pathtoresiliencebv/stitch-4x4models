import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import photos from "@/data/live-mirror/photos.json";
import { mirrorImageForPath } from "@/data/live-mirror/image-map";
import { imageWithFallback } from "@/lib/cms-images";
import { editorialSize } from "@/lib/editorial-photos";

it("resolves model images for both locales without replacing custom uploads", () => {
  const path = "/merken/toyota/hilux";
  const hilux = mirrorImageForPath("/nl" + path);
  expect(hilux).toBe("/images/editorial/hilux.jpg");
  expect(mirrorImageForPath(path)).toBe(hilux);
  expect(imageWithFallback("/images/brands/toyota.jpg", path)).toBe(hilux);
  expect(mirrorImageForPath("/merken/toyota/4runner")).not.toBe(hilux);
  const upload = "https://media.base44.com/images/custom.jpg";
  expect(imageWithFallback(upload, path)).toBe(upload);
});

it("ships each credited photo with its measured dimensions", () => {
  for (const photo of Object.values(photos.paths)) {
    expect(existsSync("public" + photo)).toBe(true);
    expect(Number(editorialSize(photo)?.width)).toBeGreaterThan(0);
  }
  expect(imageWithFallback("/images/hero/homepage.jpg", "/journal/dual-battery-basics"))
    .toBe("/images/editorial/dual-battery-basics.jpg");
});

it("keeps article photos distinct and model navigation readable without generic images", async () => {
  const { applyMirrorCmsContent, mirrorCmsFallbackBundle } = await import("@/lib/mirror-cms");
  expect(photos.paths["lean-overland-setup"]).not.toBe(photos.paths["rooftop-tent-vs-ground-tent"]);
  const html = '<main><a href="/nl/merken/toyota" class="cms-managed-card"><img src="generic.jpg"><h3>Toyota</h3></a></main>';
  const result = applyMirrorCmsContent(html, mirrorCmsFallbackBundle(), "/nl/merken/toyota/hilux");
  expect(result.html).toContain(">Toyota</a>");
  expect(result.html).not.toContain("generic.jpg");
});

it.each([
  ["toyota/4runner", "4runner-n280.jpg"],
  ["toyota/fj-cruiser-ultimate", "fj-final.jpg"],
  ["mitsubishi/outlander-phev", "outlander-gnw.jpg"],
  ["mitsubishi/l200-triton", "triton-4wd.jpg"],
  ["ineos-fusilier/fusilier", "fusilier-profile.png"],
  ["ford/bronco-everglades", "bronco-everglades-profile.png"],
  ["scout/scout-traveler", "scout-traveler-profile.png"],
])("does not substitute the brand or another generation for %s", (slug, filename) => {
  const path = "/merken/" + slug;
  const brand = slug.split("/")[0].replace("-fusilier", "");
  expect(imageWithFallback("/images/brands/" + brand + ".jpg", path)).toBe("/images/editorial/" + filename);
  expect(mirrorImageForPath("/nl" + path)).toBe("/images/editorial/" + filename);
});
