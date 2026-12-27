import type { Locale } from './i18n';

export type CategorySlug = 'outerwear' | 'shelters' | 'packs';

export interface Category {
  slug: CategorySlug;
  names: Record<Locale, string>;
  descriptions: Record<Locale, string>;
}

export interface Product {
  slug: string;
  sku: string;
  category: CategorySlug;
  name: string;
  shortTagline: string;
  description: string;
  baseUsdCents: number;
  inStock: boolean;
  weightGrams: number;
  imagePath: string;
}

export interface Guide {
  slug: string;
  publishedAt: string;
  updatedAt: string;
  author: string;
  titles: Record<Locale, string>;
  summaries: Record<Locale, string>;
  sections: {
    heading: string;
    body: string;
  }[];
  relatedProductSlugs: string[];
}

export const PAGE_SIZE = 4;

export const CATEGORIES: Category[] = [
  {
    slug: 'outerwear',
    names: {
      'en-us': 'Alpine Outerwear',
      'en-gb': 'Mountain Outerwear',
      'sv-se': 'Alpin skalbeklädnad',
      'de-de': 'Alpine Bekleidung',
    },
    descriptions: {
      'en-us': 'Stormproof 3-layer hardshells, insulated parkas, and breathable alpine midlayers.',
      'en-gb': 'Stormproof 3-layer shells, insulated belay jackets, and breathable hillwalking midlayers.',
      'sv-se': 'Stormtäta trelagers skaljackor, värmejackor och ventilerande mellanlager för vinterfjäll.',
      'de-de': 'Wetterfeste 3-Lagen-Hardshells, Isolationsjacken und atmungsaktive Midlayer für Hochtouren.',
    },
  },
  {
    slug: 'shelters',
    names: {
      'en-us': 'Ultralight Shelters',
      'en-gb': 'Ultralight Bivies & Shelters',
      'sv-se': 'Ultralätta vindskydd',
      'de-de': 'Ultraleichte Biwaks & Zelte',
    },
    descriptions: {
      'en-us': 'High-altitude bivy sacks and modular single-wall storm shelters.',
      'en-gb': 'High-altitude bivy bags and modular storm shelters for exposed ridges.',
      'sv-se': 'Lätta bivacksäckar och stormtåliga skydd för utsatta kammar.',
      'de-de': 'Hochalpine Biwaksäcke und modulare Sturmschutzsysteme.',
    },
  },
  {
    slug: 'packs',
    names: {
      'en-us': 'Alpine Packs',
      'en-gb': 'Alpine Rucksacks',
      'sv-se': 'Alpinryggsäckar',
      'de-de': 'Alpinrucksäcke',
    },
    descriptions: {
      'en-us': 'Strippable haul-ready climbing packs built with woven Dyneema reinforcements.',
      'en-gb': 'Strippable climbing rucksacks engineered with woven Dyneema panels.',
      'sv-se': 'Avskalade klätterryggsäckar förstärkta med vävd Dyneema.',
      'de-de': 'Reduzierbare Kletterrucksäcke mit robusten Dyneema-Verstärkungen.',
    },
  },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'fjord-shell-pro',
    sku: 'FC-OUT-001',
    category: 'outerwear',
    name: 'Fjord Shell Pro 3L',
    shortTagline: '28,000mm 3-layer storm hardshell',
    description:
      'Waterproof 3-layer "StormWeave" alpine hardshell built for multi-day ridge traverses in sleet and high winds.',
    baseUsdCents: 44900,
    inStock: true,
    weightGrams: 465,
    imagePath: '/images/fjord-shell-pro.jpg',
  },
  {
    slug: 'nord-insulated-parka',
    sku: 'FC-OUT-002',
    category: 'outerwear',
    name: 'Nord Insulated Belay Parka',
    shortTagline: 'Synthetic wet-cold belay insulation',
    description:
      'High-loft recycled synthetic belay parka engineered to retain warmth over damp shells during sub-zero stops.',
    baseUsdCents: 38900,
    inStock: true,
    weightGrams: 610,
    imagePath: '/images/nord-insulated-parka.jpg',
  },
  {
    slug: 'skagerrak-wind-anorak',
    sku: 'FC-OUT-003',
    category: 'outerwear',
    name: 'Skagerrak Wind Anorak',
    shortTagline: 'Packable breathable ridge windshell',
    description:
      'Air-permeable nylon ripstop anorak that blocks spindrift and coastal gusts while venting moisture on steep ascents.',
    baseUsdCents: 21900,
    inStock: true,
    weightGrams: 175,
    imagePath: '/images/skagerrak-wind-anorak.jpg',
  },
  {
    slug: 'tundra-fleece-midlayer',
    sku: 'FC-OUT-004',
    category: 'outerwear',
    name: 'Tundra Grid Fleece Hoody',
    shortTagline: 'High-output grid fleece active layer',
    description:
      'Lofted merino-grid midlayer designed for continuous movement under a harness and pack straps.',
    baseUsdCents: 16500,
    inStock: true,
    weightGrams: 280,
    imagePath: '/images/tundra-fleece-midlayer.jpg',
  },
  {
    slug: 'arctic-down-belay',
    sku: 'FC-OUT-005',
    category: 'outerwear',
    name: 'Arctic 850 Down Belay Jacket',
    shortTagline: 'Box-wall expedition down parka',
    description:
      'Full box-wall 850-fill hydrophobic goose down jacket built for dry cold summits and winter bivouacs.',
    baseUsdCents: 52900,
    inStock: false,
    weightGrams: 690,
    imagePath: '/images/arctic-down-belay.jpg',
  },
  {
    slug: 'solstice-softshell',
    sku: 'FC-OUT-006',
    category: 'outerwear',
    name: 'Solstice Double-Weave Softshell',
    shortTagline: 'Abrasion-resistant granite climbing jacket',
    description:
      'Four-way stretch double-weave softshell built for mixed rock routes and fast spring ski tours.',
    baseUsdCents: 24900,
    inStock: true,
    weightGrams: 390,
    imagePath: '/images/solstice-softshell.jpg',
  },
  {
    slug: 'glacier-bivy-v2',
    sku: 'FC-SHL-002',
    category: 'shelters',
    name: 'Glacier Bivy V2',
    shortTagline: 'Breathable electrospun alpine bivy',
    description:
      'Second-generation high-altitude bivy shelter with reinforced tub floor, dual-zipper storm hood, and taped seams.',
    baseUsdCents: 31900,
    inStock: true,
    weightGrams: 430,
    imagePath: '/images/glacier-bivy-v2.jpg',
  },
  {
    slug: 'granite-45-pack',
    sku: 'FC-PCK-001',
    category: 'packs',
    name: 'Granite 45 Alpine Pack',
    shortTagline: 'Modular 45L ice and alpine rucksack',
    description:
      'Removable framesheet, dual ice-tool holsters, and waterproof roll-top closure built for fast multi-day climbs.',
    baseUsdCents: 27900,
    inStock: true,
    weightGrams: 920,
    imagePath: '/images/granite-45-pack.jpg',
  },
];

export const LEGACY_PRODUCT_REDIRECTS: Record<string, string> = {
  'glacier-bivy-v1': 'glacier-bivy-v2',
};

export const GUIDES: Guide[] = [
  {
    slug: 'layering-for-wet-cold',
    publishedAt: '2026-09-14',
    updatedAt: '2026-11-20',
    author: 'Astrid Lindholm',
    titles: {
      'en-us': 'Layering Systems for Wet-Cold Alpine Approaches',
      'en-gb': 'Layering Systems for Wet-Cold Mountain Conditions',
      'sv-se': 'Lager-på-lager för blött och kallt fjällväder',
      'de-de': 'Schichtsysteme für nasskalte Hochtouren',
    },
    summaries: {
      'en-us':
        'How to pair grid fleece, breathable windshells, and synthetic belay layers when temperatures hover around freezing.',
      'en-gb':
        'How to combine grid midlayers, air-permeable windshells, and synthetic insulation in sleet and driving rain.',
      'sv-se':
        'Så kombinerar du mellanlager, vindskydd och syntetisk isolering när temperaturen pendlar kring nollstrecket.',
      'de-de':
        'Wie du Fleece-Midlayer, Windjacken und Kunstfaser-Isolation rund um den Gefrierpunkt optimal kombinierst.',
    },
    sections: [
      {
        heading: 'Moisture Management Beats Maximum Waterproofness',
        body: 'During steep approaches, sweating out your base layer causes faster heat loss at the belay than light external precipitation. Use an air-permeable wind layer while moving and reserve your 3-layer hardshell for sustained sleet or ridge winds.',
      },
      {
        heading: 'Throw-Over Synthetic Belay Insulation',
        body: 'Keep an oversized synthetic parka accessible near the top of your pack so you can pull it directly over a wet hardshell without exposing your midlayer to spindrift.',
      },
    ],
    relatedProductSlugs: ['fjord-shell-pro', 'tundra-fleece-midlayer', 'nord-insulated-parka'],
  },
  {
    slug: 'bivy-vs-alpine-tent',
    publishedAt: '2026-10-03',
    updatedAt: '2026-11-28',
    author: 'Henrik Solberg',
    titles: {
      'en-us': 'Bivy Sack vs Single-Wall Tent on Technical Routes',
      'en-gb': 'Bivy Bag vs Single-Wall Tent on Technical Routes',
      'sv-se': 'Bivacksäck eller enväggstält på tekniska turer',
      'de-de': 'Biwaksack vs. Einwandzelt auf technischen Routen',
    },
    summaries: {
      'en-us':
        'Weight, condensation management, and ledge footprint trade-offs when choosing an overnight shelter above 3,000 meters.',
      'en-gb':
        'Comparing pack weight, condensation control, and small-ledge pitching when choosing an overnight mountain shelter.',
      'sv-se':
        'Vikt, kondenshantering och platsbehov på smala klipphyllor när du väljer övernattningsskydd.',
      'de-de':
        'Gewicht, Kondensmanagement und Standfläche auf schmalen Bändern im Vergleich.',
    },
    sections: [
      {
        heading: 'When Ledge Size Dictates Shelter Choice',
        body: 'On narrow ridge crests or chopped snow ledges, a breathable bivy sack saves up to 800 grams and requires half the flat space of a solo tent.',
      },
      {
        heading: 'Ventilation Discipline',
        body: 'Keep the storm hood partially cracked and avoid breathing inside the footbox to minimize frost buildup overnight.',
      },
    ],
    relatedProductSlugs: ['glacier-bivy-v2', 'granite-45-pack'],
  },
  {
    slug: 'care-and-dwr-reproofing',
    publishedAt: '2026-10-18',
    updatedAt: '2026-12-01',
    author: 'Maja Bergstrom',
    titles: {
      'en-us': 'Washing and Reproofing 3-Layer Alpine Hardshells',
      'en-gb': 'Washing and Reproofing 3-Layer Waterproof Shells',
      'sv-se': 'Tvätt och återimpregnering av trelagers skaljackor',
      'de-de': 'Pflege und Imprägnierung von 3-Lagen-Hardshells',
    },
    summaries: {
      'en-us':
        'Step-by-step maintenance to prevent wetting out, preserve seam tape adhesion, and extend membrane lifespan.',
      'en-gb':
        'Practical maintenance steps to stop face-fabric wetting out and keep seam tape bonded for years.',
      'sv-se':
        'Steg-för-steg-guide för att förhindra genomblötning och förlänga livslängden på membran och tejpade sömmar.',
      'de-de':
        'Schritt-für-Schritt-Anleitung gegen Durchnässen des Oberstoffs und für langlebige Nahtbänder.',
    },
    sections: [
      {
        heading: 'Why Dirty Membranes Delaminate',
        body: 'Body oils and trail grime clog microporous membranes and degrade seam tape adhesives. Wash active shells every 15 to 20 field days with liquid technical wash.',
      },
      {
        heading: 'Heat Reactivation and Spray-On DWR',
        body: 'A warm tumble-dry cycle restores factory DWR performance; once water stops beading on shoulders and cuffs, apply a PFAS-free spray-on treatment while damp.',
      },
    ],
    relatedProductSlugs: ['fjord-shell-pro', 'solstice-softshell'],
  },
];

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}

export function getProductsByCategory(
  category: CategorySlug,
  sort?: string
): Product[] {
  const filtered = PRODUCTS.filter((p) => p.category === category);
  if (sort === 'price_asc') {
    return [...filtered].sort((a, b) => a.baseUsdCents - b.baseUsdCents);
  }
  if (sort === 'price_desc') {
    return [...filtered].sort((a, b) => b.baseUsdCents - a.baseUsdCents);
  }
  return filtered;
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getGuideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
