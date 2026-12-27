import { load } from "cheerio";
import { expect, it } from "vitest";
import { finishMirrorSeo } from "@/lib/mirror-seo";

it.each(["", "/nl"])("links the %s home hero to brands and model search", prefix => {
  const $ = load(finishMirrorSeo("<main><h1>4x4</h1></main>", prefix || "/", true));
  expect($(".page-actions a").map((_, a) => $(a).attr("href")).get())
    .toEqual([prefix + "/merken", prefix ? "/nl/zoeken" : "/search"]);
});

it.each(["", "/nl"])("gives %s cards a single visible action and matching accessible name", prefix => {
  const html = '<main><h1>Forum</h1><section id="threads"><a class="group" href="/forum/topic"><h3>Ford</h3></a></section></main>';
  const $ = load(finishMirrorSeo(html, prefix + "/forum", true));
  expect($(".page-actions a").attr("href")).toBe("#threads");
  const action = prefix ? "Lees discussie" : "Read discussion";
  expect($(".forum-card .card-action").text()).toBe(action);
  expect($(".forum-card").attr("aria-label")).toBe(action + ": Ford");
  expect($(".forum-card a, .forum-card button")).toHaveLength(0);
});
