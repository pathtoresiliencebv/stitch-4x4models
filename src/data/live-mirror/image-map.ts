import { editorialPhoto } from "@/lib/editorial-photos";
export const DEFAULT_MIRROR_IMAGE = "/images/hero/homepage.jpg";

const brandImages: Record<string, string> = {
  byd: "/images/brands/byd.jpg",
  "chevrolet-gmc": "/images/brands/chevrolet-gmc.jpg",
  dacia: "/images/brands/dacia.jpg",
  ford: "/images/brands/ford.jpg",
  hummer: "/images/brands/hummer.jpg",
  ineos: "/images/brands/ineos.jpg",
  "ineos-fusilier": "/images/brands/ineos.jpg",
  isuzu: "/images/brands/isuzu.jpg",
  jeep: "/images/brands/jeep.jpg",
  "land-rover": "/images/brands/land-rover.jpg",
  mahindra: "/images/brands/mahindra.jpg",
  "mercedes-benz": "/images/brands/mercedes-benz.jpg",
  mitsubishi: "/images/brands/mitsubishi.jpg",
  nissan: "/images/brands/nissan.jpg",
  ram: "/images/brands/ram.jpg",
  scout: "/images/brands/scout.jpg",
  suzuki: "/images/brands/suzuki.jpg",
  toyota: "/images/brands/toyota.jpg",
};

const blogImages: Record<string, string> = {
  "10-beste-4x4-modellen-aller-tijden": "/images/blog/10-beste-4x4-modellen-aller-tijden.jpg",
  "4x4-met-7-zitplaatsen-gezins-4x4": "/images/blog/4x4-met-7-zitplaatsen-gezins-4x4.jpg",
  "amerikaanse-v8-4x4-ford-raptor-ram-trx": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "approach-angle-departure-angle-wading-depth": "/images/blog/approach-angle-departure-angle-wading-depth.jpg",
  "beste-4x4-texaanse-woestijn-sasquatch": "/images/blog/beste-4x4-texaanse-woestijn-sasquatch.jpg",
  "beste-4x4-voor-overlanding-europa": "/images/blog/beste-4x4-voor-overlanding-europa.jpg",
  "budget-4x4-tweedehands-tot-10000-euro": "/images/blog/budget-4x4-tweedehands-tot-10000-euro.jpg",
  "defender-vs-wrangler-vs-land-cruiser": "/images/blog/defender-vs-wrangler-vs-land-cruiser.jpg",
  "differentieelslot-open-limited-slip-locking": "/images/blog/differentieelslot-open-limited-slip-locking.jpg",
  "elektrisch-off-road-de-toekomst-van-4x4": "/images/blog/elektrisch-off-road-de-toekomst-van-4x4.jpg",
  "elektrische-4x4-2025": "/images/blog/elektrische-4x4-2025.jpg",
  "geschiedenis-jeep-wrangler": "/images/blog/geschiedenis-jeep-wrangler.jpg",
  "hoe-een-4x4-werkt-techniek-uitgelegd": "/images/blog/hoe-een-4x4-werkt-techniek-uitgelegd.jpg",
  "land-cruiser-vs-defender-eeuwige-rivalen": "/images/blog/land-cruiser-vs-defender-eeuwige-rivalen.jpg",
  "overlanding-vs-europa-vs-amerika": "/images/collections/beste-4x4-voor-overlanding.jpg",
  "sema-show-2026-aftermarket-4x4-builds": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "verschil-4x4-awd-4wd": "/images/blog/verschil-4x4-awd-4wd.jpg",
};

const collectionImages: Record<string, string> = {
  "amerikaanse-4x4-v8-legacy": "/images/collections/amerikaanse-4x4-v8-legacy.jpg",
  "beste-4x4-sneeuw-ijs": "/images/collections/beste-4x4-sneeuw-ijs.jpg",
  "beste-4x4-voor-overlanding": "/images/collections/beste-4x4-voor-overlanding.jpg",
  "beste-4x4-woestijn": "/images/collections/beste-4x4-woestijn.jpg",
  "beste-elektrische-4x4-2026": "/images/collections/beste-elektrische-4x4-2026.jpg",
  "budget-4x4-betaalbaar-offroad": "/images/collections/budget-4x4-betaalbaar-offroad.jpg",
  "historische-iconen-4x4-legendes": "/images/collections/historische-iconen-4x4-legendes.jpg",
  "luxe-4x4-premium-offroad": "/images/collections/luxe-4x4-premium-offroad.jpg",
};

const journalImages: Record<string, string> = {
  "trail-lighting-guide": "/images/shop/32-inch-led-lightbar-combo.jpg",
  "recovery-gear-pack-first": "/images/shop/terreinherstel-kit-compleet.jpg",
  "defender-octa-2026-update": "/images/journal/defender-octa-2026-update.jpg",
  "marktanalyse-4x4-verkopen-europa-q1-2026": "/images/journal/marktanalyse-4x4-verkopen-europa-q1-2026.jpg",
  "mercedes-g580-eq-range-kritiek": "/images/journal/mercedes-g580-eq-range-kritiek.jpg",
  "ram-1500-rho-vervangt-trx": "/images/journal/ram-1500-rho-vervangt-trx.jpg",
  "scout-traveler-productie-2027": "/images/journal/scout-traveler-productie-2027.jpg",
  "toyota-land-cruiser-250-europa-2026-trims": "/images/journal/toyota-land-cruiser-250-europa-2026-trims.jpg",
};

const shopImages: Record<string, string> = {
  "32-inch-led-lightbar-combo": "/images/shop/32-inch-led-lightbar-combo.jpg",
  "arb-zero-vrijstaande-koelbox-47l": "/images/shop/arb-zero-vrijstaande-koelbox-47l.jpg",
  "boek-defender-het-verhaal": "/images/shop/boek-defender-het-verhaal.jpg",
  "boek-land-cruiser-de-legende": "/images/shop/boek-land-cruiser-de-legende.jpg",
  "cap-trail-tested-oker": "/images/shop/cap-trail-tested-oker.jpg",
  "ford-bronco-first-gen-1966-1-24": "/images/shop/ford-bronco-first-gen-1966-1-24.jpg",
  "hoodie-oker-embreidery": "/images/shop/hoodie-oker-embreidery.jpg",
  "jeep-wrangler-rubicon-392-1-18": "/images/shop/jeep-wrangler-rubicon-392-1-18.jpg",
  "land-cruiser-70-troopcarrier-1-18": "/images/shop/land-cruiser-70-troopcarrier-1-18.jpg",
  "land-rover-defender-90-camel-trophy-1-18": "/images/shop/land-rover-defender-90-camel-trophy-1-18.jpg",
  "long-way-round-streaming-voucher": "/images/shop/long-way-round-streaming-voucher.jpg",
  "t-shirt-heavyweight-zwart": "/images/shop/t-shirt-heavyweight-zwart.jpg",
  "terreinherstel-kit-compleet": "/images/shop/terreinherstel-kit-compleet.jpg",
  "warn-zeon-12-s-lier": "/images/shop/warn-zeon-12-s-lier.jpg",
};

const shopCategoryImages: Record<string, string> = {
  "boeken-media": "/images/shop/boek-land-cruiser-de-legende.jpg",
  "kleding-merch": "/images/shop/hoodie-oker-embreidery.jpg",
  modelautos: "/images/shop/land-rover-defender-90-camel-trophy-1-18.jpg",
  "off-road-gear": "/images/shop/warn-zeon-12-s-lier.jpg",
};

const explainerImages: Record<string, string> = {
  "4x4-systemen-uitgelegd": "/images/explainers/4x4-systemen-uitgelegd.jpg",
  "wat-zijn-4x4-modellen": "/images/explainers/wat-zijn-4x4-modellen.jpg",
};

const americaImages: Record<string, string> = {
  "expedition-vehicles": "/images/collections/beste-4x4-voor-overlanding.jpg",
  overlanding: "/images/collections/beste-4x4-voor-overlanding.jpg",
  "pre-runner": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "rock-crawling": "/images/brands/jeep.jpg",
  "sand-duning": "/images/collections/beste-4x4-woestijn.jpg",
  "texas-lifted-trucks": "/images/blog/beste-4x4-texaanse-woestijn-sasquatch.jpg",
  "bronco-safari": "/images/brands/ford.jpg",
  "jeep-badge-of-honor": "/images/brands/jeep.jpg",
  "king-of-the-hammers": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "mint-400": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "overland-expo-west": "/images/collections/beste-4x4-voor-overlanding.jpg",
  "rednecks-with-paychecks": "/images/blog/beste-4x4-texaanse-woestijn-sasquatch.jpg",
  "sema-show": "/images/brands/ford.jpg",
  "ultimate-adventure": "/images/collections/beste-4x4-voor-overlanding.jpg",
  "addictive-desert-designs": "/images/brands/ford.jpg",
  "dv8-offroad": "/images/brands/jeep.jpg",
  "fox-factory": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "king-shocks": "/images/blog/amerikaanse-v8-4x4-ford-raptor-ram-trx.jpg",
  "method-race-wheels": "/images/brands/jeep.jpg",
  "old-man-emu-arb": "/images/collections/beste-4x4-voor-overlanding.jpg",
  "warn-industries": "/images/shop/warn-zeon-12-s-lier.jpg",
};

const forumImages: Record<string, string> = {
  "beste-budget-lift-voor-jimny": "/images/editorial/jimny.jpg",
  "bronco-sport-vs-bronco-eeuwige-discussie": "/images/editorial/bronco-badlands.jpg",
  "budget-build-jimny-33-cooper": "/images/brands/suzuki.jpg",
  "clubmeetup-nl-2026-zomer-locatie": "/images/editorial/rooftop-tent-vs-ground-tent.jpg",
  "defender-110-naar-130-conversie": "/images/editorial/defender.jpg",
  "dieselfilter-ontluchten-water-tank": "/images/brands/nissan.jpg",
  "hoeveel-km-gaat-lc70-motor-mee": "/images/brands/toyota.jpg",
  "iedereen-zegt-at-banden-maar": "/images/editorial/tire-size-without-ruining-the-build.jpg",
  "is-de-defender-octa-echt-off-road": "/images/editorial/defender-octa.jpg",
  "lada-niva-vs-nieuwe-defender-wie-wint": "/images/brands/land-rover.jpg",
  "mijn-1998-land-cruiser-hzj75-build": "/images/editorial/land-cruiser-70.jpg",
  "mijn-4h-schakelt-pas-na-3-seconden": "/images/explainers/4x4-systemen-uitgelegd.jpg",
  "differentieelslot-vs-lsd-wanneer-wat": "/images/blog/differentieelslot-open-limited-slip-locking.jpg",
  "overlanding-morocco-2026-groep": "/images/collections/beste-4x4-woestijn.jpg",
  "offroad-weekend-ardennen-oktober-tips": "/images/blog/beste-4x4-voor-overlanding-europa.jpg",
  "project-roxor-diesel-swap-35": "/images/editorial/roxor.jpg",
  "trophy-4x4-belgie-2026": "/images/blog/approach-angle-departure-angle-wading-depth.jpg",
  "waarom-na-3-toyotas-toch-jeep": "/images/editorial/wrangler.jpg",
};

const forumCategoryImages: Record<string, string> = {
  algemeen: "/images/blog/geschiedenis-jeep-wrangler.jpg",
  evenementen: "/images/collections/beste-4x4-voor-overlanding.jpg",
  "mods-en-builds": "/images/editorial/first-5-upgrades.jpg",
  techniek: "/images/blog/hoe-een-4x4-werkt-techniek-uitgelegd.jpg",
};

function cleanInternalPath(href?: string) {
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return "/";
  }

  try {
    const url = new URL(href, "https://www.4x4models.com");
    if (!["4x4models.com", "www.4x4models.com"].includes(url.hostname)) return "/";
    const pathname = url.pathname.replace(/\/$/, "") || "/";
    const localized = pathname.replace(/^\/(nl|en)(?=\/|$)/, "") || "/";
    return `${localized}${url.search}`;
  } catch {
    const [pathPart, queryPart] = href.split("?");
    const pathname = pathPart.replace(/\/$/, "") || "/";
    return `${pathname}${queryPart ? `?${queryPart}` : ""}`;
  }
}

function lastSegment(pathname: string) {
  return pathname.split("?")[0].split("/").filter(Boolean).at(-1) || "home";
}

function queryValue(pathname: string, key: string) {
  const query = pathname.split("?")[1];
  if (!query) return "";

  return new URLSearchParams(query).get(key) || "";
}

function imageFromKeywords(pathname: string) {
  if (/bronco|ford|raptor|pre-runner|sema|truck/.test(pathname)) return brandImages.ford;
  if (/jeep|wrangler|gladiator|rock|badge/.test(pathname)) return brandImages.jeep;
  if (/land-cruiser|toyota|hilux|4runner|fj-cruiser|lc70/.test(pathname)) return brandImages.toyota;
  if (/defender|range-rover|discovery|camel/.test(pathname)) return brandImages["land-rover"];
  if (/g-class|g550|g580|mercedes/.test(pathname)) return brandImages["mercedes-benz"];
  if (/overland|expedition|trail|recovery|tent|camp/.test(pathname)) return collectionImages["beste-4x4-voor-overlanding"];
  if (/snow|ijs|winter|ardennen/.test(pathname)) return collectionImages["beste-4x4-sneeuw-ijs"];
  if (/woestijn|desert|sand|dune|texas/.test(pathname)) return collectionImages["beste-4x4-woestijn"];
  if (/electric|elektrisch|ev/.test(pathname)) return collectionImages["beste-elektrische-4x4-2026"];
  if (/differentieel|locker|lock|awd|4wd|techniek/.test(pathname)) return blogImages["differentieelslot-open-limited-slip-locking"];
  return DEFAULT_MIRROR_IMAGE;
}

export function mirrorImageForPath(href?: string) {
  const pathname = cleanInternalPath(href);
  const slug = lastSegment(pathname);
  const photo = editorialPhoto(pathname);
  if (photo) return photo;

  if (pathname === "/" || pathname === "/home") return DEFAULT_MIRROR_IMAGE;
  if (pathname.startsWith("/forum?categorie=")) {
    return forumCategoryImages[queryValue(pathname, "categorie")] || imageFromKeywords(pathname);
  }
  if (pathname.startsWith("/shop?categorie=")) {
    return shopCategoryImages[queryValue(pathname, "categorie")] || imageFromKeywords(pathname);
  }
  if (pathname.startsWith("/blog/")) return blogImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/journal/")) return journalImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/collecties/")) return collectionImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/shop/")) return shopImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/leren/")) return explainerImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/amerikaans/")) return americaImages[slug] || imageFromKeywords(pathname);
  if (pathname.startsWith("/forum/")) return forumImages[slug] || imageFromKeywords(pathname);

  if (pathname.startsWith("/merken/")) {
    const brand = pathname.split("/").filter(Boolean)[1];
    return brandImages[brand] || imageFromKeywords(pathname);
  }

  if (pathname === "/merken") return brandImages.toyota;
  if (pathname === "/blog") return blogImages["defender-vs-wrangler-vs-land-cruiser"];
  if (pathname === "/journal") return journalImages["defender-octa-2026-update"];
  if (pathname === "/collecties") return collectionImages["beste-4x4-voor-overlanding"];
  if (pathname === "/shop") return shopImages["land-rover-defender-90-camel-trophy-1-18"];
  if (pathname === "/leren") return explainerImages["wat-zijn-4x4-modellen"];
  if (pathname === "/amerikaans") return blogImages["amerikaanse-v8-4x4-ford-raptor-ram-trx"];
  if (pathname === "/forum") return collectionImages["historische-iconen-4x4-legendes"];

  return imageFromKeywords(pathname);
}

export function mirrorCssVarsForHref(href?: string) {
  const image = mirrorImageForPath(href);
  return `--card-photo: url('${image}'); --forum-photo: url('${image}'); --forum-category-photo: url('${image}');`;
}

export const knownMirrorImagePaths = Array.from(
  new Set([
    DEFAULT_MIRROR_IMAGE,
    ...Object.values(brandImages),
    ...Object.values(blogImages),
    ...Object.values(collectionImages),
    ...Object.values(journalImages),
    ...Object.values(shopImages),
    ...Object.values(shopCategoryImages),
    ...Object.values(explainerImages),
    ...Object.values(americaImages),
    ...Object.values(forumImages),
    ...Object.values(forumCategoryImages),
  ])
).sort();
