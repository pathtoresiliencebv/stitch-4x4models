import type { CheerioAPI } from "cheerio";

const labels = new Map([
  ["4x4models — terug naar home", "4x4models home"],
  ["Hoofdnavigatie", "Main navigation"],
  ["Kruimelpad", "Breadcrumbs"],
  ["Nieuwsbrief aanmelding", "Newsletter sign-up"],
  ["Meld je aan voor de wekelijkse update", "Subscribe to weekly updates"],
  ["Volg 4x4models op social media", "Follow 4x4models on social media"],
  ["See 4x4 systems → - View", "See 4x4 systems"],
  ["Vierwielaandrijving", "Four-wheel drive"],
  ["Bekijk de Nederlandse versie", "NL – Switch to Dutch"],
  ["Bekijk in het Nederlands", "NL – Browse in Dutch"],
  ["View the English version", "EN – View in English"],
]);

const categoryLinks = new Map([
  ["modelautos", "View all scale models"],
  ["off-road-gear", "View all off-road gear"],
  ["boeken-media", "View all books and media"],
  ["kleding-merch", "View all clothing and merchandise"],
]);

function accessibleNames($: CheerioAPI) {
  $("[aria-label]").each((_, node) => {
    const control = $(node);
    const original = control.attr("aria-label")!;
    const label = labels.get(original) ?? original
      .replace(/^Volg ons op /, "Follow us on ")
      .replace(/^Prijs(?=\s*€)/, "Price");
    if (label !== original) control.attr("aria-label", label);
  });

  $("main a[aria-label]").each((_, node) => {
    const link = $(node);
    const heading = link.find("h2, h3").first().text().trim();
    if (!heading) return;
    const label = link.attr("aria-label")!;
    if (link.is(".shop-product") && /(?: - View| — bekijk product)$/i.test(label)) {
      link.attr("aria-label", "View product: " + heading);
      link.find("span.mt-auto").filter((_, el) => $(el).text().trim() === "View →").text("View product →");
    } else if (/— bekijk (details|modellen|product)$/i.test(label)) {
      link.attr("aria-label", heading + (/modellen$/.test(label) ? " – View models" : " – View details"));
    }
  });
  $('input[placeholder="jij@voorbeeld.nl"]').attr("placeholder", "you@example.com");
}

function removeRepeatedActions($: CheerioAPI) {
  $("main a.cms-managed-card[href]").each((_, node) => {
    const card = $(node);
    const title = card.find("h3").text().trim();
    if (!/^(?:Request(?: info(?:rmation)?)?|Ask about|Enquire|All makes|All marques)\s*→$|^our editorial team$|\d+ models$/i.test(title)) return;
    const links = card.closest("section").find("a[href]:not(.cms-managed-card)");
    if (links.toArray().some(el => $(el).attr("href") === card.attr("href"))) card.remove();
  });
}

function shopActions($: CheerioAPI) {
  $("main h2 + span").each((_, node) => {
    const text = $(node).text().trim();
    if (/^\d+ boards$/.test(text)) $(node).text(text.replace("boards", "categories"));
  });
  $('main a[href="/over-ons"].inline-flex').each((_, node) => {
    const link = $(node);
    if (/^(Enquire|Request|Vraag aan|Request info|Request information|Ask about)\s*→$/.test(link.text().trim())) {
      link.text("About 4x4models →").removeAttr("aria-label");
    }
  });
  $('main a[href*="/shop?categorie="]').each((_, node) => {
    const link = $(node);
    if (!/^All in /.test(link.text().trim())) return;
    const key = link.attr("href")?.match(/[?&]categorie=([a-z-]+)/)?.[1];
    const text = categoryLinks.get(key || "");
    if (text) link.text(text + " →");
  });
  $("main p").each((_, node) => {
    const paragraph = $(node);
    if (paragraph.text().startsWith("Catalogue is for demonstration. Ordering is done")) {
      paragraph.text("This is a demo catalogue. Online ordering is unavailable.");
    }
  });
}

export function localizeEnglishControls($: CheerioAPI, base: string) {
  removeRepeatedActions($);
  if (base === "/shop" || base.startsWith("/shop/")) shopActions($);
  $('footer a.inline-flex[href="/over-ons"]').each((_, node) => {
    const link = $(node);
    if (/^(Subscribe to updates|Sign up for the update)/.test(link.text().trim())) {
      link.text("About 4x4models →").removeAttr("aria-label");
    }
  });
  $('a[href="/amerikaans"]').each((_, node) => {
    const link = $(node);
    const text = link.text().trim();
    if (text === "American" && !link.children().length) link.text("American 4x4s");
    if (text === "America deep-dive →") link.text("Explore American 4x4s →");
    if (text === "← All American features") link.text("← All American 4x4 articles");
  });
  accessibleNames($);
}
