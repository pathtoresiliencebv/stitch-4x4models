// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { base44List, base44Fetch } from "@/lib/base44-api";
import { requestEntity } from "@/lib/base44-transport";
import { POST } from "@/app/api/auth/login/route";
import { isLocalDevAuthEnabled } from "@/lib/auth/casdoor";
import { AUTH_ACCESS_COOKIE } from "@/lib/auth/constants";

beforeEach(() => {
  vi.stubEnv("VERCEL_CMS_SECRET", "test-bridge");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("uses the private bridge for filtered reads and scoped writes", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json([{ slug: "home" }]));
  const pages = await base44List("WebsitePage", { q: { slug: "home" }, sort_by: "slug", limit: 1 });
  expect(pages.total).toBe(1);
  const [url, options] = vi.mocked(fetch).mock.calls[0];
  expect(url).toBe("https://base44.app/api/apps/699871557dfcaafa02868052/functions/vercelCms");
  expect(new Headers(options?.headers).get("x-cms-secret")).toBe("test-bridge");
  expect(JSON.parse(String(options?.body))).toMatchObject({
    entity: "WebsitePage", method: "GET", limit: 1, filter: { slug: "home" }, sort: "slug",
  });
  const id = "a".repeat(24);
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ id }));
  await base44Fetch(`/entities/WebsitePage/${id}`, { method: "PUT", body: JSON.stringify({ title: "Test" }) });
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body))).toMatchObject({
    entity: "WebsitePage", id, method: "PUT", data: { title: "Test" },
  });
  expect(() => requestEntity("/entities/BlogPost/../Order")).toThrow("Invalid CMS entity path");
});

const origin = "https://www.4x4models.com";
function loginRequest(from = origin) {
  return new NextRequest(origin + "/api/auth/login", {
    method: "POST", headers: { origin: from },
    body: new URLSearchParams({ email: "test@example.com", password: "example", returnTo: "/admin/content?slug=en" }),
  });
}

it("blocks cross-origin submissions and disables local admin when connected", async () => {
  expect(isLocalDevAuthEnabled()).toBe(false);
  expect((await POST(loginRequest("https://example.com"))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

it.each(["admin", "user"])("checks the server-side Base44 role for %s", async (role) => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ access_token: "sample", user: { role: "admin" } }))
    .mockResolvedValueOnce(Response.json({ id: "1", email: "test@example.com", role }));
  const result = await POST(loginRequest());
  expect(result.status).toBe(303);
  if (role === "admin") {
    expect(result.cookies.get(AUTH_ACCESS_COOKIE)?.httpOnly).toBe(true);
    expect(result.headers.get("location")).toBe(origin + "/admin/content?slug=en");
  } else {
    expect(result.cookies.has(AUTH_ACCESS_COOKIE)).toBe(false);
    expect(result.headers.get("location")).toContain("auth=failed");
  }
});

it("only lets the configured cron call the publication function", async () => {
  const { GET } = await import("@/app/api/cron/publish/route");
  const url = origin + "/api/cron/publish";
  vi.stubEnv("CRON_SECRET", "test-clock");
  expect((await GET(new Request(url))).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
  const request = new Request(url, { headers: { authorization: "Bearer test-clock" } });
  expect((await GET(request)).status).toBe(204);
  const [target, init] = vi.mocked(fetch).mock.calls[0];
  expect(target).toBe("https://base44.app/api/apps/699871557dfcaafa02868052/functions/publishScheduledPosts");
  expect(new Headers(init?.headers).get("x-cms-secret")).toBe("test-bridge");
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect((await GET(request)).status).toBe(502);
});
