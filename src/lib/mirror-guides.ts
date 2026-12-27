import type { CheerioAPI } from "cheerio";

const classics = "/blog/10-beste-4x4-modellen-aller-tijden";
const family = "/blog/4x4-met-7-zitplaatsen-gezins-4x4";

// Only replace inherited copy. New editorial titles and descriptions take precedence.
const titles = new Map([
  ["/amerikaans", ["Amerikaans · 4x4models", "Amerikaanse 4x4’s, tuners en offroadevenementen | 4x4models"]],
  ["/collecties", ["Collecties · 4x4models", "4x4’s voor overlanding, sneeuw en woestijn | 4x4models"]],
  ["/journal", ["Journal · 4x4models", "4x4-nieuws en analyses van nieuwe modellen | 4x4models"]],
  ["/leren", ["Kenniscentrum · 4x4models", "4x4, AWD en 4WD uitgelegd | 4x4models"]],
  ["/merken/hummer", ["Hummer · 4x4models", "Hummer-modellen van H1 tot Hummer EV | 4x4models"]],
  [classics, ["De 10 beste 4x4-modellen aller tijden · 4x4models", "De 10 beste 4x4’s aller tijden, van Willys tot Jimny | 4x4models"]],
  [family, ["4x4 met 7 zitplaatsen: de beste gezins-4x4-modellen · 4x4models", "4x4 met 7 zitplaatsen vergelijken op ruimte en gebruik | 4x4models"]],
]);

const descriptions = new Map([
  ["/forum", ["Het 4x4forum van 4x4models — discussies over techniek, mods & builds, evenementen en het bredere 4x4-leven. Voor off-road-liefhebbers, door off-road-liefhebbers.", "Lees ervaringen van de 4x4-community met banden, sperdifferentiëlen en ombouw. Bekijk projecten en offroadritten in Nederland en België."]],
  ["/shop", ["Een kleine, eerlijke shop voor 4x4-liefhebbers: schaalmodelauto's, off-road gear, boeken en media, kleding en merch. Geen dropship, geen snufjes — werktuig dat werkt als je het nodig hebt.", "Bekijk schaalmodellen van de Land Cruiser en Defender, boeken over terreinwagens en uitrusting voor je volgende offroadrit."]],
  ["/amerikaans", ["De Amerikaanse 4x4-wereld in detail: aftermarket-tuners, evenementen, iconische modellen en sub-culturen. Van SEMA tot King of the Hammers, van Warn...", "Verken de Amerikaanse offroadcultuur, van tuners en accessoires tot rock crawling en evenementen als King of the Hammers."]],
  [family, ["4x4 met 7 zitplaatsen vergeleken: Discovery, Defender 110, Land Cruiser 300, Grand Cherokee L — welke gezins-4x4 past bij jou?", "Welke 4x4 biedt genoeg ruimte op de derde zitrij? Vergelijk de Discovery, Defender 110, Land Cruiser en Grand Cherokee L voor dagelijks gebruik en terrein."]],
  [classics, ["Van Willys MB tot Land Cruiser: een onderbouwde top tien van 4x4-modellen die de maatstaf hebben gezet voor off-road rijden.", "Waarom staan de Willys MB, Land Cruiser FJ40 en Suzuki Jimny in de top tien? Ontdek per model welke techniek het verschil maakte in het terrein."]],
]);

const guides = [
  {
    path: classics,
    label: "De 10 beste 4x4’s aller tijden",
    models: ["land-rover/series-i", "toyota/land-cruiser-fj40", "mercedes-benz/g-class-w460",
      "land-rover/defender", "jeep/wrangler", "hummer/h1", "toyota/hilux", "suzuki/jimny", "ford/bronco-badlands"],
  },
  {
    path: family,
    label: "4x4’s met zeven zitplaatsen vergelijken",
    models: ["land-rover/discovery", "land-rover/defender", "toyota/land-cruiser-300",
      "jeep/grand-cherokee", "mitsubishi/outlander-phev"],
  },
];

export function applyDutchGuides($: CheerioAPI, base: string) {
  const title = titles.get(base);
  if (title && $("title").text().trim() === title[0]) $("title").text(title[1]);
  const description = descriptions.get(base);
  const meta = $('meta[name="description"]');
  if (description && meta.attr("content") === description[0]) meta.attr("content", description[1]);

  const related = guides.filter(guide => guide.models.some(model => base === "/merken/" + model));
  if (!related.length) return;
  const section = $('<aside class="model-guides" aria-label="Verder lezen"><h2>Verder lezen</h2></aside>');
  for (const guide of related) {
    const href = "/nl" + guide.path;
    if (!$('main a[href="' + href + '"]').length) section.append($("<a>").attr("href", href).text(guide.label));
  }
  if (section.find("a").length) $("main article").first().append(section);
}
