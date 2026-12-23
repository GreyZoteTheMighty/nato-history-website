import { useEffect, type ReactNode } from 'react';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import type { PageId } from '../lib/pages';

/** Layout for the separate pages: header, one main column, footer. */
export function PageShell({ current, title, intro, children }: { current: PageId; title: string; intro?: string; children: ReactNode }) {
  // The page renders after the browser has looked for the #fragment, so go to it here
  // (a drawer's source link lands on its Bibliography entry, with focus there).
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.scrollIntoView({ block: 'center' });
    el.focus({ preventScroll: true });
  }, []);
  return (
    <div className="page">
      <SiteHeader current={current} />
      <main className="page-main" id="main">
        <h1 className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
