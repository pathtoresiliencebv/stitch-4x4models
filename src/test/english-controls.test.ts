import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";

it("uses English for navigation, product actions and assistive labels", () => {
  const html = `<nav aria-label="Hoofdnavigatie"><a href="/amerikaans">American</a></nav>
    <main><a href="/shop/example" class="group" aria-label="Boek — bekijk product">
    <img alt="Book"><h3>Book</h3><span aria-label="Prijs € 45">€ 45</span><span class="mt-auto">View →</span></a>
    <a class="inline-flex" href="/over-ons">Enquire →</a>
    <a href="/shop?categorie=boeken-media#producten">All in Books &amp; Media →</a></main>`;
  const $ = load(finishMirrorSeo(html, "/shop/item", true));
  expect($("nav").attr("aria-label")).toBe("Main navigation");
  expect($("nav a").text()).toBe("American 4x4s");
  expect($(".shop-product").attr("aria-label")).toBe("View product: Book");
  expect($(".mt-auto").text()).toBe("View product →");
  expect($("span[aria-label]").attr("aria-label")).toBe("Price € 45");
  expect($("main a.inline-flex").text()).toBe("About 4x4models →");
  expect($("main a").last().text()).toBe("View all books and media →");
});

it("retains Dutch labels and custom editorial links", () => {
  const html = '<nav aria-label="Hoofdnavigatie"></nav><main><a class="inline-flex" href="/over-ons">Meet the team</a></main>';
  expect(load(finishMirrorSeo(html, "/nl/shop", true))("nav").attr("aria-label")).toBe("Hoofdnavigatie");
  expect(load(finishMirrorSeo(html, "/shop", true))("main a").text()).toBe("Meet the team");
});
