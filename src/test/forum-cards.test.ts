import { existsSync, readFileSync } from "node:fs";
import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";

it.each(["nl", "en"])("gives all %s forum cards distinct photos despite imported defaults", locale => {
  const file = locale === "nl" ? "forum" : "en__forum";
  const page = load(readFileSync("src/data/live-mirror/pages/" + file + ".html", "utf8"));
  const prefix = locale === "nl" ? "/nl" : "";
  page("main a.group").each((_, node) => {
    const card = page(node);
    card.attr("href", prefix + card.attr("href"));
    card.attr("data-cms-image", "/images/hero/homepage.jpg");
    card.css("--forum-photo", "url('/images/hero/homepage.jpg')");
  });
  const $ = load(finishMirrorSeo(page.html(), prefix + "/forum", true));
  const cards = $("main .forum-card");
  expect(cards).toHaveLength(22);
  const photos = cards.toArray().map(node => $(node).css("--forum-photo"));
  expect(new Set(photos).size).toBe(22);
  for (const photo of photos) {
    expect(photo).not.toContain("homepage");
    const path = photo?.match(/url\('([^']+)'\)/)?.[1];
    expect(existsSync("public" + path), path).toBe(true);
  }
});

it("keeps a custom forum upload and leaves plain links alone", () => {
  const url = "https://media.base44.com/example.jpg";
  const html = `<main><a href="/forum/topic" class="group" data-cms-image="${url}" style="--forum-photo:url('${url}')"><h3>Topic</h3></a><a href="/forum/topic">Topic</a></main>`;
  const $ = load(finishMirrorSeo(html, "/forum", true));
  expect($(".forum-card").css("--forum-photo")).toContain(url);
  expect($("main a").not(".forum-card").text()).toBe("Topic");
});
