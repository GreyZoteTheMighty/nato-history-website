import { PAGES, type PageId } from '../lib/pages';
import { t } from '../lib/strings';

interface Props {
  current: PageId;
  /** On the story page the site name scrolls back to the start screen instead of linking. */
  onHome?: () => void;
}

/** The thin header: the site name and three links (Text version, Glossary, Bibliography). */
export function SiteHeader({ current, onHome }: Props) {
  const link = (id: PageId, key: 'nav.text' | 'nav.glossary' | 'nav.bibliography') => (
    <a className="site-link" href={PAGES[id]} aria-current={current === id ? 'page' : undefined}>
      {t(key)}
    </a>
  );
  return (
    <header className="site-header">
      {onHome ? (
        <button type="button" className="site-name" onClick={onHome}>{t('site.name')}</button>
      ) : (
        <a className="site-name" href={PAGES.story}>{t('site.name')}</a>
      )}
      <nav aria-label={t('nav.label')} className="site-nav">
        {link('text', 'nav.text')}
        {link('glossary', 'nav.glossary')}
        {link('bibliography', 'nav.bibliography')}
      </nav>
    </header>
  );
}
