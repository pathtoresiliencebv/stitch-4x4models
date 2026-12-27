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
