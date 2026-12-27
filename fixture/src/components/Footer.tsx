import { LOCALE_CONFIG, SUPPORTED_LOCALES, type Locale } from '@/lib/i18n';
import { SmartLink } from './SmartLink';

export function Footer({ locale }: { locale: Locale }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong>FjordCraft</strong> — Modular Alpine Equipment
        </div>
        <div className="locale-links" aria-label="Region selector">
          {SUPPORTED_LOCALES.map((loc) => (
            <SmartLink
              key={loc}
              href={`/${loc}`}
              className={loc === locale ? 'active-locale' : undefined}
            >
              {LOCALE_CONFIG[loc].label}
            </SmartLink>
          ))}
        </div>
      </div>
    </footer>
  );
}
