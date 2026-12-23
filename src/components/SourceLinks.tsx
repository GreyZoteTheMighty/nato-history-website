import sourcesData from '../data/sources.json';
import { sourceHref } from '../lib/pages';
import { t } from '../lib/strings';
import type { Source } from '../lib/types';

const sources = new Map((sourcesData as Source[]).map((s) => [s.id, s]));

/** A list of sources, each linking to its Bibliography entry. Missing (TODO) sources are named as such. */
export function SourceLinks({ ids, className = 'drawer-sources' }: { ids: string[]; className?: string }) {
  const unique = [...new Set(ids)];
  if (!unique.length) return null;
  return (
    <ul className={className}>
      {unique.map((id) => {
        const s = sources.get(id);
        return (
          <li key={id}>
            {s ? (
              <a href={sourceHref(id)}>
                {s.author ? `${s.author}, ` : ''}
                <cite>{s.title}</cite>
                {` (${s.publisher}${s.date ? `, ${s.date.slice(0, 4)}` : ''})`}
              </a>
            ) : (
              <span className="drawer-todo">{t('drawer.sourceTodo', { what: id.replace(/^TODO:/, '') })}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
