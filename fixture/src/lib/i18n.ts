export const SUPPORTED_LOCALES = ['en-us', 'en-gb', 'sv-se', 'de-de'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en-us';

export const ROLLOUT_HREFLANG_LOCALES: readonly Locale[] = [
  'en-us',
  'en-gb',
  'sv-se',
];

export interface LocaleConfig {
  code: Locale;
  label: string;
  htmlLang: string;
  hreflang: string;
  currency: 'USD' | 'GBP' | 'SEK' | 'EUR';
  currencySymbol: string;
  priceMultiplier: number;
}

export const LOCALE_CONFIG: Record<Locale, LocaleConfig> = {
  'en-us': {
    code: 'en-us',
    label: 'United States',
    htmlLang: 'en-US',
    hreflang: 'en-US',
    currency: 'USD',
    currencySymbol: '$',
    priceMultiplier: 1,
  },
  'en-gb': {
    code: 'en-gb',
    label: 'United Kingdom',
    htmlLang: 'en-GB',
    hreflang: 'en-UK',
    currency: 'GBP',
    currencySymbol: '£',
    priceMultiplier: 0.79,
  },
  'sv-se': {
    code: 'sv-se',
    label: 'Sverige',
    htmlLang: 'sv-SE',
    hreflang: 'se-SE',
    currency: 'SEK',
    currencySymbol: 'kr',
    priceMultiplier: 10.6,
  },
  'de-de': {
    code: 'de-de',
    label: 'Deutschland',
    htmlLang: 'de-DE',
    hreflang: 'de-DE',
    currency: 'EUR',
    currencySymbol: '€',
    priceMultiplier: 0.92,
  },
};

export function isValidLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function detectLocaleFromAcceptLanguage(headerValue: string | null): Locale {
  if (!headerValue) {
    return DEFAULT_LOCALE;
  }

  const normalized = headerValue.toLowerCase();
  if (normalized.includes('de-de') || normalized.startsWith('de')) {
    return 'de-de';
  }
  if (normalized.includes('sv-se') || normalized.startsWith('sv')) {
    return 'sv-se';
  }
  if (normalized.includes('en-gb')) {
    return 'en-gb';
  }
  return DEFAULT_LOCALE;
}

export function convertPriceMinorUnits(baseUsdCents: number, locale: Locale): number {
  const { priceMultiplier } = LOCALE_CONFIG[locale];
  return Math.round(baseUsdCents * priceMultiplier);
}

export function formatMoney(minorUnits: number, locale: Locale): string {
  const { currencySymbol, code } = LOCALE_CONFIG[locale];
  const major = (minorUnits / 100).toFixed(2);
  if (code === 'sv-se') {
    return `${major} ${currencySymbol}`;
  }
  return `${currencySymbol}${major}`;
}

export interface SiteCopy {
  tagline: string;
  heroTitle: string;
  heroBody: string;
  navCollections: string;
  navGuides: string;
  navAbout: string;
  navStores: string;
  navSearch: string;
  navAccount: string;
  inStock: string;
  outOfStock: string;
  aboutHeading: string;
  aboutBody: string;
  storesHeading: string;
  storesBody: string;
  guidesHeading: string;
}

const COPY: Record<Locale, SiteCopy> = {
  'en-us': {
    tagline: 'Modular Alpine & Backcountry Gear',
    heroTitle: 'Built for Long Approaches and Bad Weather',
    heroBody:
      'Field-tested hardshells, ultralight shelters, and alpine packs engineered in Scandinavia for year-round mountain travel.',
    navCollections: 'Outerwear',
    navGuides: 'Field Guides',
    navAbout: 'About',
    navStores: 'Stores',
    navSearch: 'Search',
    navAccount: 'Account',
    inStock: 'In stock',
    outOfStock: 'Out of stock',
    aboutHeading: 'About FjordCraft',
    aboutBody:
      'FjordCraft designs repairable alpine outerwear, ultralight bivy systems, and modular packs tested across Nordic winter conditions.',
    storesHeading: 'FjordCraft Showrooms & Repair Hubs',
    storesBody:
      'Visit our flagship workshops in Seattle, London, Gothenburg, and Munich for custom shell fitting and seam-tape repairs.',
    guidesHeading: 'Technical Field Guides',
  },
  'en-gb': {
    tagline: 'Modular Alpine & Mountain Kit',
    heroTitle: 'Built for Highland Squalls and Long Approaches',
    heroBody:
      'Field-tested waterproof shells, ultralight bivy shelters, and alpine rucksacks engineered for year-round mountain conditions.',
    navCollections: 'Outerwear',
    navGuides: 'Field Guides',
    navAbout: 'About',
    navStores: 'Stores',
    navSearch: 'Search',
    navAccount: 'Account',
    inStock: 'In stock',
    outOfStock: 'Out of stock',
    aboutHeading: 'About FjordCraft UK',
    aboutBody:
      'FjordCraft designs repairable mountain outerwear and ultralight shelters built for wet, wind-scoured northern ranges.',
    storesHeading: 'UK & European Showrooms',
    storesBody:
      'Drop by our London, Gothenburg, Munich, or Seattle repair hubs for technical sizing and DWR reproofing.',
    guidesHeading: 'Technical Field Guides',
  },
  'sv-se': {
    tagline: 'Modulär fjäll- och alputrustning',
    heroTitle: 'Byggd för långa anmarscher och hårt fjällväder',
    heroBody:
      'Fälttestade skalplagg, ultralätta bivy-skydd och alpinryggsäckar utvecklade i Skandinavien för året-runt-turer.',
    navCollections: 'Skalplagg',
    navGuides: 'Guider',
    navAbout: 'Om oss',
    navStores: 'Butiker',
    navSearch: 'Sök',
    navAccount: 'Konto',
    inStock: 'I lager',
    outOfStock: 'Slut i lager',
    aboutHeading: 'Om FjordCraft',
    aboutBody:
      'FjordCraft utvecklar reparerbara skalplagg och modulär fjällutrustning testad under nordiska vinterförhållanden.',
    storesHeading: 'Butiker och reparationsverkstäder',
    storesBody:
      'Besök våra verkstäder i Göteborg, London, München och Seattle för utprovning och sömreparationer.',
    guidesHeading: 'Tekniska fältguider',
  },
  'de-de': {
    tagline: 'Modulare Alpin- & Backcountry-Ausrüstung',
    heroTitle: 'Gebaut für lange Zustiege und raues Bergwetter',
    heroBody:
      'Praxiserprobte Hardshells, ultraleichte Biwaksysteme und Alpinrucksäcke aus Skandinavien für ganzjährige Hochtouren.',
    navCollections: 'Bekleidung',
    navGuides: 'Ratgeber',
    navAbout: 'Über uns',
    navStores: 'Filialen',
    navSearch: 'Suche',
    navAccount: 'Konto',
    inStock: 'Auf Lager',
    outOfStock: 'Nicht auf Lager',
    aboutHeading: 'Über FjordCraft',
    aboutBody:
      'FjordCraft entwickelt reparierbare Alpinbekleidung und modulare Bergsportausrüstung für anspruchsvolle Winterbedingungen.',
    storesHeading: 'Showrooms & Reparaturwerkstätten',
    storesBody:
      'Besuche unsere Werkstätten in München, Göteborg, London und Seattle für Passformberatung und Imprägnier-Service.',
    guidesHeading: 'Technische Bergsport-Ratgeber',
  },
};

export function getCopy(locale: Locale): SiteCopy {
  return COPY[locale];
}
