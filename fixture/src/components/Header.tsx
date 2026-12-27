import { getCopy, type Locale } from '@/lib/i18n';
import { SmartLink } from './SmartLink';

export function Header({ locale }: { locale: Locale }) {
  const copy = getCopy(locale);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <SmartLink href={`/${locale}`} className="brand">
          FjordCraft
        </SmartLink>
        <nav aria-label="Primary navigation" className="main-nav">
          <SmartLink href={`/${locale}/collections/outerwear`}>
            {copy.navCollections}
          </SmartLink>
          <SmartLink href={`/${locale}/collections/shelters`}>Shelters</SmartLink>
          <SmartLink href={`/${locale}/collections/packs`}>Packs</SmartLink>
          <SmartLink href={`/${locale}/guides`}>{copy.navGuides}</SmartLink>
          <SmartLink href={`/${locale}/about`}>{copy.navAbout}</SmartLink>
          <SmartLink href={`/${locale}/stores`}>{copy.navStores}</SmartLink>
          <SmartLink href={`/${locale}/search`}>{copy.navSearch}</SmartLink>
          <SmartLink href={`/${locale}/account`}>{copy.navAccount}</SmartLink>
        </nav>
      </div>
    </header>
  );
}
