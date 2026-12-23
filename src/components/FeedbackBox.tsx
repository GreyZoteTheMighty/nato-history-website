import { useRef, useState } from 'react';
import type { StoryLayout } from '../lib/layout';
import { NEW_ISSUE_URL, PAGES } from '../lib/pages';
import { t } from '../lib/strings';

const MAX = 1000;
/** GitHub refuses links over about 8,000 characters; non-Latin letters take 6 to 9 each once encoded. */
const MAX_ENCODED = 7500;

interface Props {
  layout: StoryLayout;
}

/**
 * The feedback form. It opens GitHub's new-issue page in a new tab with the message filled in;
 * the visitor reviews and posts it there, signed in to GitHub (which also handles spam). A plain
 * GET form, so the site needs no server or token. The message stays in the box in case the
 * visitor has to come back to it.
 */
export function FeedbackBox({ layout }: Props) {
  const [message, setMessage] = useState('');
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  const submit = (e: React.FormEvent) => {
    const problem = !message.trim() ? t('feedback.errEmpty') : message.length > MAX || new URLSearchParams({ body: message }).toString().length > MAX_ENCODED ? t('feedback.errTooLong') : '';
    setError(problem);
    setOpened(!problem);
    if (!problem) return; // the browser opens the issue page
    e.preventDefault();
    setTimeout(() => errorRef.current?.focus(), 0);
  };

  const [[x0, y0], [x1, y1]] = layout.slotBox;
  const align = layout.slot === 'top' ? 'flex-start' : layout.slot === 'bottom' ? 'flex-end' : 'center';
  return (
    <div className="card-slot" style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, alignItems: align, visibility: layout.cardHidden ? 'hidden' : undefined }}>
      <article className={layout.phone ? 'card card--phone' : 'card'} aria-labelledby="feedback-title" data-card="feedback" style={{ width: layout.cardWidth, maxHeight: layout.cardMaxHeight }}>
        <p className="card-year card-year--word">{t('feedback.heading')}</p>
        <h2 id="feedback-title" className="card-title">{t('feedback.title')}</h2>
        <form action={NEW_ISSUE_URL} method="get" target="_blank" rel="noopener" onSubmit={submit} noValidate>
          <input type="hidden" name="title" value={t('feedback.issueTitle')} />
          <p className="card-summary">{t('feedback.intro')}</p>
          <label htmlFor="fb-message" className="field-label">{t('feedback.message')}</label>
          <textarea
            id="fb-message"
            name="body"
            className="field"
            rows={4}
            maxLength={MAX}
            value={message}
            aria-describedby="fb-count fb-error"
            aria-invalid={!!error && !message.trim() ? true : undefined}
            onChange={(e) => setMessage(e.target.value)}
          />
          <p id="fb-count" className="field-hint">{t('feedback.count', { n: message.length.toLocaleString('en') })}</p>
          <p id="fb-error" ref={errorRef} tabIndex={-1} className="field-error" role="alert">{error}</p>
          <button type="submit" className="btn-primary">{t('feedback.send')}</button>
          <p role="status" className="field-status">{opened ? t('feedback.opened') : ''}</p>
        </form>
        <p className="card-note">
          {t('feedback.after')}{' '}
          <a href={PAGES.glossary}>{t('nav.glossary')}</a>
          <span aria-hidden="true">{t('card.metaSeparator')}</span>
          <a href={PAGES.bibliography}>{t('nav.bibliography')}</a>
          <span aria-hidden="true">{t('card.metaSeparator')}</span>
          <a href={PAGES.text}>{t('nav.text')}</a>
        </p>
      </article>
    </div>
  );
}
