import { Children } from 'react';
import cardsData from '../data/cards.json';
import { SourceLinks } from '../components/SourceLinks';
import { AREA_IDS, areasOf, countries, nameOf, waves } from '../lib/membership';
import { formatDate, listItems, listNames, t, tParts } from '../lib/strings';
import type { Card, Country } from '../lib/types';
import { membersOfWave, waveLabel } from '../lib/wavesStyle';
import { PageShell } from './PageShell';

const cards = cardsData as Card[];
const story = cards.filter((c) => c.kind !== 'seeking' && c.kind !== 'summary');
const seeking = cards.filter((c) => c.kind === 'seeking');
const summary = cards.filter((c) => c.kind === 'summary');
const byName = (a: Country, b: Country) => a.name.localeCompare(b.name);
/** Non-members and areas whose card has a note: on the map they are reached by clicking their shape. */
const others = countries.filter((c) => !c.joined && c.note).sort(byName);

/** Links to the areas a country's note refers to, further down this page. */
function AreaLinks({ id }: { id: string }) {
  const areas = areasOf(id).filter((a) => a.note);
  if (!areas.length) return null;
  const links = listItems(areas.map((a) => <a key={a.id} href={`#country-${a.id}`}>{a.name}</a>));
  return <p>{Children.toArray(tParts('text.areaLinks', { links: <>{links}</> }))}</p>;
}

/**
 * The text version: everything the map tells, as plain HTML (brief, Accessibility):
 * the story, the seeking chapter, the waves map as a table, all 32 country cards, and the
 * notes on other countries and areas (the keyboard route to what the map shows only on click).
 */
export function TextVersion() {
  return (
    <PageShell current="text" title={t('page.textTitle')} intro={t('page.textIntro')}>
      <h2>{t('text.story')}</h2>
      {story.map((c) => <CardText key={c.id} card={c} />)}
      <h2>{t('text.seeking')}</h2>
      {seeking.map((c) => <CardText key={c.id} card={c} />)}
      {summary.map((c) => <CardText key={c.id} card={c} level={2} />)}

      <h2 id="waves">{t('text.wavesTable')}</h2>
      {/* A data table may scroll sideways on narrow screens; the page itself never does. */}
      <div className="table-wrap" role="region" aria-labelledby="waves" tabIndex={0}>
      <table className="page-table">
        <thead>
          <tr>
            <th scope="col">{t('text.wave')}</th>
            <th scope="col">{t('text.joined')}</th>
            <th scope="col">{t('text.members')}</th>
          </tr>
        </thead>
        <tbody>
          {waves.map((w) => (
            <tr key={w.id}>
              <th scope="row">{waveLabel(w)}</th>
              <td>{formatDate(w.date)}</td>
              <td>{listNames(membersOfWave(w).map((c) => nameOf(c.id, w.date)))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <h2 id="countries">{t('text.countries')}</h2>
      {countries
        .filter((c) => c.joined)
        .sort(byName)
        .map((c) => {
          const w = waves.find((x) => x.id === c.waveId)!;
          return (
            <section key={c.id} id={`country-${c.id}`} aria-labelledby={`country-title-${c.id}`}>
              <h3 id={`country-title-${c.id}`}>{c.name}</h3>
              <p>{t('text.joinedWave', { date: formatDate(c.joined!), wave: waveLabel(w) })}</p>
              {c.note && <p>{c.note}</p>}
              <AreaLinks id={c.id} />
              {c.history && <p>{c.history}</p>}
              {c.keyEvents?.length ? (
                <ul>{c.keyEvents.map((e) => <li key={e.date + e.text}>{t('text.dated', { date: formatDate(e.date), text: e.text })}</li>)}</ul>
              ) : null}
              <SourceLinks ids={c.sourceIds} className="page-sources" />
            </section>
          );
        })}

      <h2 id="others">{t('text.others')}</h2>
      {others.map((c) => (
        <section key={c.id} id={`country-${c.id}`} aria-labelledby={`country-title-${c.id}`}>
          <h3 id={`country-title-${c.id}`}>{c.name}</h3>
          <p>{t(AREA_IDS.has(c.id) ? 'drawer.areaKind' : 'drawer.notMember')}</p>
          <p>{c.note}</p>
          <AreaLinks id={c.id} />
          <SourceLinks ids={c.sourceIds} className="page-sources" />
        </section>
      ))}
    </PageShell>
  );
}

function CardText({ card: c, level = 3 }: { card: Card; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  const Sub = level === 2 ? 'h3' : 'h4';
  return (
    <section id={`card-${c.id}`} aria-labelledby={`text-title-${c.id}`}>
      <H id={`text-title-${c.id}`}>
        <span className="page-kicker">{c.heading ?? formatDate(c.date)}</span> {c.title}
      </H>
      <p>{c.summary}</p>
      {c.context && <p>{c.context}</p>}
      {c.hostCity && <p>{t('card.hostCity', { name: c.hostCity.name })}</p>}
      {c.map?.note && <p>{c.map.note}</p>}
      {c.countryIds.length > 0 && <p>{t('text.cardCountries', { names: listNames(c.countryIds.map((id) => nameOf(id, c.date))) })}</p>}
      {c.body && <p>{c.body}</p>}
      {c.contested && (
        <>
          <Sub>{t('text.contested')}</Sub>
          {c.contested.map((v) => (
            <p key={v.label}><strong>{v.label}</strong> {v.text}</p>
          ))}
        </>
      )}
      {c.keyDates?.length ? (
        <>
          <Sub>{t(c.kind === 'seeking' ? 'text.milestones' : 'text.keyDates')}</Sub>
          <ul>{c.keyDates.map((k) => <li key={k.date + k.text}>{t('text.dated', { date: formatDate(k.date), text: k.text })}</li>)}</ul>
        </>
      ) : null}
      <SourceLinks ids={[...c.sourceIds, ...(c.contested ?? []).flatMap((v) => v.sourceIds)]} className="page-sources" />
    </section>
  );
}
