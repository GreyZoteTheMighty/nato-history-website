import { t } from '../lib/strings';

interface Props {
  onStart: () => void;
}

/** The site name, one line saying what the site is, and a Start button, over a faint world map. */
export function StartScreen({ onStart }: Props) {
  return (
    <div className="start">
      <h1 className="start-title">{t('site.name')}</h1>
      <p className="start-line">{t('site.startLine')}</p>
      <button type="button" className="btn-primary" onClick={onStart}>
        {t('start.button')}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5v14M5 12l7 7 7-7" />
        </svg>
      </button>
    </div>
  );
}
