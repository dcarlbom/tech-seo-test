import type { Product } from '@/lib/catalog';
import { convertPriceMinorUnits, type Locale } from '@/lib/i18n';
import { SITE_ORIGIN } from '@/lib/seo-config';

interface ProductJsonLdProps {
  product: Product;
  locale: Locale;
}

export function ProductJsonLd({ product, locale }: ProductJsonLdProps) {
  const priceMinorUnits = convertPriceMinorUnits(product.baseUsdCents, locale);
  const availability = product.inStock ? 'in_stock' : 'out_of_stock';
  const offerUrl = `/${locale}/products/${product.slug}`;

  const rawJsonLd = `{
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "${product.name}",
    "sku": "${product.sku}",
    "description": "${product.description}",
    "image": "${SITE_ORIGIN}${product.imagePath}",
    "brand": {
      "@type": "Brand",
      "name": "FjordCraft"
    },
    "offers": {
      "@type": "Offer",
      "url": "${offerUrl}",
      "priceCurrency": "USD",
      "price": ${priceMinorUnits},
      "availability": "${availability}"
    }
  }`;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: rawJsonLd }}
    />
  );
}
