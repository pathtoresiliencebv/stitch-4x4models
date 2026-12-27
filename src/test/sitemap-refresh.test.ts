import { expect, it, vi } from "vitest";
import { base44List } from "@/lib/base44-api";
import sitemap from "@/app/sitemap";

vi.mock("next/cache", () => ({ unstable_cache: (load: unknown) => load }));
vi.mock("@/lib/base44-api", () => ({ base44List: vi.fn() }));
vi.mock("@/lib/base44-transport", () => ({ hasCmsConnection: () => true }));

it("rejects an incomplete refresh instead of publishing a static-only sitemap", async () => {
  vi.mocked(base44List).mockResolvedValueOnce({ records: [], total: 0 })
    .mockRejectedValueOnce(new Error("CMS offline"));
  await expect(sitemap()).rejects.toThrow("CMS offline");
});
