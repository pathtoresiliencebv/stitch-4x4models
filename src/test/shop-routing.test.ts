// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";
import { orderTotals } from "@/lib/order-totals";
import { sanitizeReturnTo } from "@/lib/auth/casdoor";

const origin = "https://www.4x4models.com";

describe("shop and admin routing", () => {
  it.each(["cart", "checkout", "order-confirmed"])("keeps %s on app routes in both languages", (page) => {
    for (const locale of ["en", "nl"]) {
      const url = new URL(`/shop/${page}?session_id=example`, origin);
      const response = proxy(new NextRequest(url, { headers: { "accept-language": locale } }));
      const destination = response.headers.get("location");
      expect(destination).toBe(`${origin}/${locale}${url.pathname}${url.search}`);
      expect(proxy(new NextRequest(destination!)).headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("preserves the requested CMS page through login", () => {
    const path = "/admin/content?slug=en%2Fshop";
    const location = proxy(new NextRequest(origin + path)).headers.get("location");
    expect(sanitizeReturnTo(new URL(location!).searchParams.get("returnTo"))).toBe(path);
  });

  it.each(["//example.org", "/\\example.org", "/shop/..//example.org", "/shop/../api/auth/login"])(
    "rejects invalid return path %s", (path) => expect(sanitizeReturnTo(path)).toBe("/")
  );
});

describe("order totals", () => {
  it("rounds tax once and applies the same shipping threshold to each summary", () => {
    expect(orderTotals([]).total).toBe(0);
    expect(orderTotals([{ price: 250, quantity: 2 }])).toEqual({ subtotal: 500, shipping: 45, tax: 105, total: 650 });
    expect(orderTotals([{ price: 500.50, quantity: 1 }])).toEqual({ subtotal: 500.50, shipping: 0, tax: 105.11, total: 605.61 });
  });
});

it.each(["/merken/suzuki/jimny", "/nl/merken/suzuki/jimny"])("keeps the language of %s", path => {
  const locale = path.startsWith("/nl/") ? "en" : "nl";
  const request = new NextRequest(origin + path, {
    headers: { "accept-language": locale, cookie: "4x4models_locale=" + locale },
  });
  const result = proxy(request);
  expect(result.headers.get("location")).toBeNull();
  expect(result.headers.get("x-middleware-rewrite")).toBe(origin + "/live-mirror" + path);
});
