import { Children } from 'react';
import cardsData from '../data/cards.json';
import countriesData from '../data/countries.json';
import glossaryData from '../data/glossary.json';
import sourcesData from '../data/sources.json';
import { formatDate, t, tParts } from '../lib/strings';
import type { Card, Country, Source, Term } from '../lib/types';
import { PageShell } from './PageShell';

const sources = sourcesData as Source[];

/** Grouping follows the brief's order of preference for sources. `key` names the section's heading id. */
const GROUPS: { key: string; title: 'bib.groupNato' | 'bib.groupArchives' | 'bib.groupResearch'; ids: string[] }[] = [
  { key: 'nato', title: 'bib.groupNato', ids: ['nato-enlargement', 'nato-map', 'nato-study-1995', 'ankara-2026', 'nato-ukraine', 'nato-georgia', 'nato-bih', 'nato-record'] },
  { key: 'archives', title: 'bib.groupArchives', ids: ['nsa-gorbachev', 'putin-munich-2007'] },
  { key: 'research', title: 'bib.groupResearch', ids: ['shifrinson-2016', 'kramer-shifrinson-2017', 'sarotte-2019'] },
];
const MAP_DATA = ['cshapes', 'ne-disputed', 'ne-countries', 'gw-states'];
const STANDARDS = ['wcag'];

/** Every TODO marker in the data, for the development-only list. */
function todoSources(): string[] {
  const ids = [
    ...(cardsData as Card[]).flatMap((c) => [...c.sourceIds, ...(c.contested ?? []).flatMap((v) => v.sourceIds)]),
    ...(countriesData as Country[]).flatMap((c) => c.sourceIds),
    ...(glossaryData as Term[]).flatMap((g) => g.sourceIds),
  ];
  return [...new Set(ids.filter((id) => id.startsWith('TODO:')))].sort();
}

export function BibliographyPage() {
  const grouped = new Set([...GROUPS.flatMap((g) => g.ids), ...MAP_DATA, ...STANDARDS]);
  const other = sources.filter((s) => !grouped.has(s.id));
  const todos = import.meta.env.DEV ? todoSources() : [];
  return (
    <PageShell current="bibliography" title={t('page.bibliographyTitle')} intro={t('page.bibliographyIntro')}>
      <h2>{t('page.sources')}</h2>
      {GROUPS.map((g) => (
        <section key={g.key} aria-labelledby={`bib-${g.key}`}>
          <h3 id={`bib-${g.key}`}>{t(g.title)}</h3>
          <SourceEntries ids={g.ids} />
        </section>
      ))}
      {other.length > 0 && <SourceEntries ids={other.map((s) => s.id)} />}
      <h2>{t('page.mapData')}</h2>
      <SourceEntries ids={[...MAP_DATA, ...STANDARDS]} />
      {/* Licence credits the datasets and fonts require. */}
      <ul className="bib-licences">
        <li>
          {Children.toArray(tParts('bib.licenceCshapes', {
            licence: <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">{t('bib.licenceCshapesLink')}</a>,
            mapLicence: <a href="maps/LICENSE.txt">{t('bib.mapLicenceLink')}</a>,
          }))}
        </li>
        <li>{t('bib.licenceNaturalEarth')}</li>
        <li>{t('bib.licenceGw')}</li>
        <li>{Children.toArray(tParts('bib.licenceFonts', { fontLicence: <a href="fonts/OFL.txt">{t('bib.fontLicenceLink')}</a> }))}</li>
      </ul>
      {todos.length > 0 && (
        <>
          <h2>{t('page.todoSources')}</h2>
          <ul className="page-sources">
            {todos.map((id) => <li key={id} className="drawer-todo">{id.replace(/^TODO:/, '')}</li>)}
          </ul>
        </>
      )}
    </PageShell>
  );
}

function SourceEntries({ ids }: { ids: string[] }) {
  return (
    <ul className="bib-list">
      {ids.map((id) => {
        const s = sources.find((x) => x.id === id);
        if (!s) throw new Error(`Bibliography lists '${id}', which is not in sources.json`);
        return (
          <li key={id} id={`src-${id}`} tabIndex={-1}>
            {s.author && <>{s.author}. </>}
            {s.url ? <a href={s.url}><cite>{s.title}</cite></a> : <cite>{s.title}</cite>}. {s.publisher}
            {s.date ? `, ${formatDate(s.date)}` : ''}. <span className="bib-accessed">{t('page.accessed', { date: formatDate(s.accessed) })}.</span>
          </li>
        );
      })}
    </ul>
  );
}
