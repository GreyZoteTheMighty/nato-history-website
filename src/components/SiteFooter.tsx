import { formatDate, t } from '../lib/strings';
import raw from '../data/strings.json';

/** One line: "By Huikjred · Covers events up to <launch date>". The site is frozen at that date. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        {t('footer.by', { author: t('site.author') })}
        <span aria-hidden="true">{t('card.metaSeparator')}</span>
        <span className="sr-only">. </span>
        {t('footer.covers', { date: formatDate(raw['site.coversUpTo']) })}
      </p>
    </footer>
  );
}
