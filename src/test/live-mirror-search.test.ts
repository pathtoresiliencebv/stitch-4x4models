import { describe, expect, it } from "vitest";
import { getSearchIndex, searchLiveMirror } from "@/lib/live-mirror-search";

describe("live mirror search", () => {
  it("finds model pages from the mirror index", async () => {
    const results = await searchLiveMirror("hummer h2", "nl", 8);

    expect(results.some((result) => result.path === "/nl/merken/hummer/h2")).toBe(true);
  });

  it("keeps English search result URLs unprefixed", async () => {
    const results = await searchLiveMirror("hummer h2", "en", 8);

    expect(results.some((result) => result.path === "/merken/hummer/h2")).toBe(true);
    expect(results.every((result) => !result.path.startsWith("/nl/"))).toBe(true);
  });
});

it("uses the page language for Ford search titles and snippets", async () => {
  const en = await searchLiveMirror("Ford", "en", 50);
  const nl = await searchLiveMirror("Ford", "nl", 50);
  expect(en.find(item => item.path === "/merken/ford/systemen")).toMatchObject({
    title: "4x4 systems — Ford Motor Company",
    description: expect.stringContaining("Overview of all 5"),
  });
  expect(nl.find(item => item.path === "/nl/merken/ford/systemen")).toMatchObject({
    title: "4x4-systemen — Ford Motor Company",
    description: expect.stringContaining("Overzicht van alle 5"),
  });
});

it("keeps English section names and summaries in the search index", async () => {
  const documents = await getSearchIndex("en");
  expect(documents.find(item => item.path === "/merken")).toMatchObject({
    title: "4x4 brands", description: expect.stringContaining("Browse 4x4 brands"),
  });
  expect(documents.find(item => item.path === "/shop")?.description).toContain("scale models");
  expect(documents.find(item => item.path === "/forum")?.description).toContain("vehicle builds");
});
