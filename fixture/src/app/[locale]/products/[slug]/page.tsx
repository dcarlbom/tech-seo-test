import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ProductJsonLd } from '@/components/ProductJsonLd';
import { SmartLink } from '@/components/SmartLink';
import {
  getProductBySlug,
  LEGACY_PRODUCT_REDIRECTS,
} from '@/lib/catalog';
import {
  convertPriceMinorUnits,
  formatMoney,
  getCopy,
  isValidLocale,
} from '@/lib/i18n';
import { buildHreflangLanguages, getProductCanonical } from '@/lib/seo';

interface ProductPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const product = getProductBySlug(slug);
  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'This FjordCraft item could not be found.',
    };
  }

  return {
    title: product.name,
    description: product.description,
    alternates: {
      canonical: getProductCanonical(locale, product.slug),
      languages: buildHreflangLanguages(locale, `/products/${product.slug}`),
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const legacyTarget = LEGACY_PRODUCT_REDIRECTS[slug];
  if (legacyTarget) {
    redirect(`/${locale}/products/${legacyTarget}`);
  }

  const product = getProductBySlug(slug);
  if (!product) {
    return (
      <section className="panel">
        <h1>Product not found</h1>
        <p>
          Sorry, the product &ldquo;{slug}&rdquo; is no longer available in our
          catalog.
        </p>
        <SmartLink href={`/${locale}/collections/outerwear`}>
          Browse alpine outerwear
        </SmartLink>
      </section>
    );
  }

  const copy = getCopy(locale);
  const localizedMinorUnits = convertPriceMinorUnits(
    product.baseUsdCents,
    locale
  );

  return (
    <article className="panel">
      <ProductJsonLd product={product} locale={locale} />
      <p>SKU: {product.sku}</p>
      <h1>{product.name}</h1>
      <p className="price">{formatMoney(localizedMinorUnits, locale)}</p>
      <p>{product.inStock ? copy.inStock : copy.outOfStock}</p>
      <p>{product.description}</p>
      <ul>
        <li>Weight: {product.weightGrams} g</li>
        <li>Category: {product.category}</li>
      </ul>
      <p>
        <SmartLink href={`/${locale}/collections/${product.category}`}>
          Back to {product.category}
        </SmartLink>
      </p>
    </article>
  );
}
