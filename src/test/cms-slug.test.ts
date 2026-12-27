import { expect, it } from "vitest";
import { cmsSlugForPublicPath, publicPathForCmsSlug } from "@/lib/i18n-routing";

it.each(["home", "en", "merken/toyota", "en/merken/toyota"])("matches Search Console paths back to CMS page %s", slug => {
  expect(cmsSlugForPublicPath(publicPathForCmsSlug(slug))).toBe(slug);
});
