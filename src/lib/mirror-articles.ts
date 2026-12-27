import type { CheerioAPI } from "cheerio";
import guides from "@/data/live-mirror/english-guides.json";
import descriptions from "@/data/live-mirror/page-descriptions.json";

const systemIntros = new Map<string, { previous: string; text: string }>([
  [
    "/nl/merken/land-rover/systemen",
    {
      "previous": "Land Rover hanteert 5 verschillende 4x4-systemen — van part-time transfer cases tot full-time AWD met elektronisch sperbare differentieellen. Op deze pagina: per systeem de werking, voor- en nadelen, en in welke modellen hij wordt toegepast.",
      "text": "Bij Land Rover bepaalt de gekozen terreinstand onder meer hoe de auto op het gaspedaal reageert. Controleer daarnaast of je model een lage gearing heeft. Een stand voor modder vervangt die extra overbrenging niet."
    }
  ],
  [
    "/nl/merken/mitsubishi/systemen",
    {
      "previous": "Mitsubishi Motors hanteert 5 verschillende 4x4-systemen — van part-time transfer cases tot full-time AWD met elektronisch sperbare differentieellen. Op deze pagina: per systeem de werking, voor- en nadelen, en in welke modellen hij wordt toegepast.",
      "text": "Bij Mitsubishi is het verschil tussen Easy Select en Super Select vooral merkbaar op asfalt. Met Super Select kun je in 4H ook op een droge weg rijden. Bij Easy Select gebruik je daar 2H. Kijk dus eerst welke aanduidingen er naast de pook staan."
    }
  ],
  [
    "/nl/merken/mercedes-benz/systemen",
    {
      "previous": "Mercedes-Benz hanteert 5 verschillende 4x4-systemen — van part-time transfer cases tot full-time AWD met elektronisch sperbare differentieellen. Op deze pagina: per systeem de werking, voor- en nadelen, en in welke modellen hij wordt toegepast.",
      "text": "Een G-Klasse met drie sperren vraagt om een andere aanpak dan een SUV met 4MATIC. Bekijk per Mercedes-Benz welke differentiëlen je zelf kunt blokkeren en wanneer de auto de aandrijfkracht automatisch verdeelt."
    }
  ],
  [
    "/merken/ford/systemen",
    {
      "previous": "Ford Motor Company uses 5 different 4x4 systems - from part-time transfer cases to full-time AWD with electronic locking differentialles. On this page: per system the operation, advantages and disadvantages, and in which models it is applied.",
      "text": "On a Ford truck, look for 4A as well as 4H on the selector. Where fitted, 4A can adapt to changing grip on paved roads. The locked 4H setting is for loose or slippery surfaces. Compare the controls by model below."
    }
  ]
]);

function paragraph($: CheerioAPI, text: string, links: Map<string, string>) {
  const p = $("<p>");
  let rest = text;
  while (rest) {
    const match = [...links.keys()].filter(label => rest.includes(label))
      .sort((a, b) => rest.indexOf(a) - rest.indexOf(b))[0];
    if (!match) {
      p.append($("<span>").text(rest).contents());
      break;
    }
    const start = rest.indexOf(match);
    p.append($("<span>").text(rest.slice(0, start)).contents());
    p.append($("<a>").attr("href", links.get(match)!).text(match));
    links.delete(match);
    rest = rest.slice(start + match.length);
  }
  return p;
}

export function applyArticleCopy($: CheerioAPI, path: string, imported: boolean) {
  const intro = systemIntros.get(path);
  if (intro) {
    $("main p").each((_, node) => {
      const p = $(node);
      if (!p.children().length && p.text().trim() === intro.previous) p.text(intro.text);
    });
  }
  const meta = $("meta[name=description]").first();
  if (Object.hasOwn(descriptions, path)) {
    const revision = descriptions[path as keyof typeof descriptions];
    const current = meta.attr("content");
    if (current === revision.previous || ("cmsPrevious" in revision && current === revision.cmsPrevious)) {
      meta.attr("content", revision.description);
    }
  }
  if (!Object.hasOwn(guides, path)) return;
  const guide = guides[path as keyof typeof guides];
  const body = $("main article .prose-article").first();
  if (!body.length || body.closest(".cms-blog-detail, .cms-managed-richtext").length) return;
  if (!imported) return;

  const links = new Map<string, string>(Object.entries(guide.links));
  body.empty().append(paragraph($, guide.lead, links));
  for (const section of guide.sections) {
    body.append($("<h2>").text(section.heading), paragraph($, section.text, links));
  }
  const heading = $("main h1").first();
  if ([guide.previousHeading, guide.localHeading].includes(heading.text().trim())) heading.text(guide.title);
  if ($("title").text().trim() === guide.previousTitle) $("title").text(guide.title + " · 4x4models");
  if (meta.attr("content") === guide.previousDescription) {
    meta.attr("content", guide.description);
  }
}

// Check the untranslated text before the shared dictionary changes individual fragments.
export function isImportedGuide($: CheerioAPI, path: string) {
  if (!Object.hasOwn(guides, path)) return false;
  const guide = guides[path as keyof typeof guides];
  const body = $("main article .prose-article").first();
  if (body.find(".cms-managed-richtext, .cms-managed-section__body").length) return false;
  return body.children("p").first().text().trim().replace(/\s+/g, " ").startsWith(guide.start);
}
