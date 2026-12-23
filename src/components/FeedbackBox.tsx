import { useEffect, useRef, useState } from 'react';
import type { StoryLayout } from '../lib/layout';
import { PAGES } from '../lib/pages';
import { t } from '../lib/strings';

/** Where feedback is posted. TODO(open question): choose the form service and set VITE_FEEDBACK_ENDPOINT. */
const ENDPOINT: string | undefined = import.meta.env.VITE_FEEDBACK_ENDPOINT;
const MAX = 1000;
/** Submissions made sooner than this after the box appears are treated as automated. */
const MIN_MS = 3000;

interface Props {
  layout: StoryLayout;
  /** True once the feedback section is on screen: the 3-second clock starts then. */
  active: boolean;
}

type Status = 'unsent' | 'sending' | 'sent';

/**
 * The feedback form. Spam protection without a CAPTCHA (brief): a honeypot field hidden
 * from everyone including screen readers, a 3-second minimum, a 1,000-character limit, and
 * the service's own filter and rate limit. Posts with credentials omitted, so no cookies
 * are sent or stored.
 */
export function FeedbackBox({ layout, active }: Props) {
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    if (active && shownAt.current === null) shownAt.current = Date.now();
  }, [active]);
  const [message, setMessage] = useState('');
  const [trap, setTrap] = useState('');
  const [status, setStatus] = useState<Status>('unsent');
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  const fail = (msg: string) => {
    setError(msg);
    setStatus('unsent');
    setTimeout(() => errorRef.current?.focus(), 0);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trap) { setStatus('sent'); return; } // a bot filled the hidden field: pretend it worked
    if (!message.trim()) return fail(t('feedback.errEmpty'));
    if (message.length > MAX) return fail(t('feedback.errTooLong'));
    if (shownAt.current === null || Date.now() - shownAt.current < MIN_MS) return fail(t('feedback.errTooSoon'));
    if (!ENDPOINT) return fail(t('feedback.errNotConnected'));
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('sent');
      setMessage('');
    } catch {
      fail(t('feedback.errFailed'));
    }
  };

  const [[x0, y0], [x1, y1]] = layout.slotBox;
  const align = layout.slot === 'top' ? 'flex-start' : layout.slot === 'bottom' ? 'flex-end' : 'center';
  return (
    <div className="card-slot" style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, alignItems: align, visibility: layout.cardHidden ? 'hidden' : undefined }}>
      <article className={layout.phone ? 'card card--phone' : 'card'} aria-labelledby="feedback-title" data-card="feedback" style={{ width: layout.cardWidth, maxHeight: layout.cardMaxHeight }}>
        <p className="card-year card-year--word">{t('feedback.heading')}</p>
        <h2 id="feedback-title" className="card-title">{t('feedback.title')}</h2>
        {status === 'sent' ? (
          <div role="status">
            <p className="card-summary">{t('feedback.sent')}</p>
            <button type="button" className="btn-ghost card-more" onClick={() => setStatus('unsent')}>{t('feedback.sendAnother')}</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="card-summary">{t('feedback.intro')}</p>
            <label htmlFor="fb-message" className="field-label">{t('feedback.message')}</label>
            <textarea
              id="fb-message"
              className="field"
              rows={4}
              maxLength={MAX}
              value={message}
              aria-describedby="fb-count fb-error"
              aria-invalid={!!error && !message.trim() ? true : undefined}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p id="fb-count" className="field-hint">{t('feedback.count', { n: message.length.toLocaleString('en') })}</p>
            {/* Honeypot: hidden from sight, from screen readers and from the tab order. */}
            <div className="honeypot" aria-hidden="true">
              <label htmlFor="fb-website">{t('feedback.honeypot')}</label>
              <input id="fb-website" type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </div>
            <p id="fb-error" ref={errorRef} tabIndex={-1} className="field-error" role="alert">{error}</p>
            <button type="submit" className="btn-primary" disabled={status === 'sending'}>
              {status === 'sending' ? t('feedback.sending') : t('feedback.send')}
            </button>
          </form>
        )}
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
