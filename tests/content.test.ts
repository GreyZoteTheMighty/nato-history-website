// Content checks that fail the build (brief, Part 2 → Checks that fail the build):
// any sourceIds or countryIds entry that doesn't exist, or any text over its limit.
//
// A source id written "TODO:<what is missing>" marks a claim whose source is still to be
// found (brief: "leave a clearly marked TODO wherever content is missing"). It passes in
// development and fails when LAUNCH=1, so nothing unsourced ships.
import { join } from 'node:path';
import { loadEnv } from 'vite';
import { describe, expect, it } from 'vitest';
import cards from '../src/data/cards.json';
import countries from '../src/data/countries.json';
import sources from '../src/data/sources.json';
import waves from '../src/data/waves.json';
import glossary from '../src/data/glossary.json';
import manifest from '../public/maps/manifest.json';
import type { Card, Country, Source, Term, Wave } from '../src/lib/types';
import { HOST_CITY } from '../src/lib/focus';

const C = cards as Card[];
const K = countries as Country[];
const S = sources as Source[];
const W = waves as Wave[];
const LAUNCH = process.env.LAUNCH === '1';

const LIMITS = { title: 8, body: 200, contested: 120, keyDates: 5 };
/** Word limit for a card's main text, by kind (brief: Cards → Other text limits). */
const SUMMARY_LIMIT: Record<string, number> = {
  intro: 70, explainer: 90, seeking: 120, summary: 150,
  wave: 30, event: 30, structure: 30, summit: 30,
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const sourceIds = new Set(S.map((s) => s.id));
const countryIds = new Set(K.map((c) => c.id));
const mapStates = new Set(manifest.states.map((s) => s.id));
const isoDay = /^\d{4}-\d{2}-\d{2}$/;
const isoAny = /^\d{4}(-\d{2}(-\d{2})?)?$/;

function checkSources(where: string, ids: string[], problems: string[]) {
  for (const id of ids) if (!id.startsWith('TODO:') && !sourceIds.has(id)) problems.push(`${where}: source '${id}' is not in sources.json`);
}

/** Every TODO marker in the content. Worked out here, so the launch test does not depend on the others running. */
function allTodos(): string[] {
  const out: string[] = [];
  const scan = (where: string, ids: string[]) => { for (const id of ids) if (id.startsWith('TODO:')) out.push(`${where}: ${id}`); };
  for (const c of C) {
    scan(`card ${c.id}`, c.sourceIds);
    (c.contested ?? []).forEach((v, i) => scan(`card ${c.id} viewpoint ${i + 1}`, v.sourceIds));
  }
  for (const g of glossary as Term[]) scan(`glossary ${g.id}`, g.sourceIds);
  for (const c of K) {
    scan(`country ${c.id}`, c.sourceIds);
    for (const e of c.keyEvents ?? []) scan(`country ${c.id} event ${e.date}`, e.sourceIds);
    if (c.note?.startsWith('TODO')) out.push(`country ${c.id}: note`);
  }
  return out;
}

describe('sources.json', () => {
  it('has unique ids and the required fields', () => {
    const seen = new Set<string>();
    for (const s of S) {
      expect(seen.has(s.id), `duplicate source ${s.id}`).toBe(false);
      seen.add(s.id);
      expect(s.title && s.publisher && s.accessed, `source ${s.id} is missing title, publisher or accessed`).toBeTruthy();
    }
  });
});

describe('cards.json', () => {
  it('every card is valid and within its text limits', () => {
    const problems: string[] = [];
    const seen = new Set<string>();
    for (const c of C) {
      const at = `card ${c.id}`;
      if (seen.has(c.id)) problems.push(`${at}: duplicate id`);
      seen.add(c.id);
      if (!isoDay.test(c.date)) problems.push(`${at}: date '${c.date}' is not YYYY-MM-DD`);
      if (!mapStates.has(c.mapState)) problems.push(`${at}: map state '${c.mapState}' does not exist`);
      if (!['left', 'right', 'top', 'bottom'].includes(c.slot)) problems.push(`${at}: bad slot '${c.slot}'`);
      if (words(c.title) > LIMITS.title) problems.push(`${at}: title has ${words(c.title)} words (limit ${LIMITS.title})`);
      const lim = SUMMARY_LIMIT[c.kind];
      if (!lim) problems.push(`${at}: unknown kind '${c.kind}'`);
      else if (words(c.summary) > lim) problems.push(`${at}: text has ${words(c.summary)} words (limit ${lim} for ${c.kind} cards)`);
      if (c.context && words(c.context) > 30) problems.push(`${at}: context line has ${words(c.context)} words`);
      if (c.body && words(c.body) > LIMITS.body) problems.push(`${at}: body has ${words(c.body)} words (limit ${LIMITS.body})`);
      // A seeking card's keyDates are its milestone list, which has no fixed limit.
      if (c.kind !== 'seeking' && c.keyDates && c.keyDates.length > LIMITS.keyDates) problems.push(`${at}: ${c.keyDates.length} key dates (limit ${LIMITS.keyDates})`);
      for (const k of c.keyDates ?? []) if (!isoAny.test(k.date)) problems.push(`${at}: key date '${k.date}' is not ISO`);
      if (c.contested) {
        if (c.contested.length < 2) problems.push(`${at}: "Why it was contested" needs at least two viewpoints`);
        const n = c.contested.reduce((t, v) => t + words(v.label) + words(v.text), 0);
        if (n > LIMITS.contested) problems.push(`${at}: contested block has ${n} words (limit ${LIMITS.contested})`);
        c.contested.forEach((v, i) => checkSources(`${at} viewpoint ${i + 1}`, v.sourceIds, problems));
      }
      for (const id of c.countryIds) if (!countryIds.has(id)) problems.push(`${at}: country '${id}' is not in countries.json`);
      const mapIds = [...(c.map?.groups ?? []).flatMap((g) => g.ids), ...(c.map?.line ? [...c.map.line.between, ...c.map.line.and] : [])];
      for (const id of mapIds) if (!countryIds.has(id)) problems.push(`${at}: map id '${id}' is not in countries.json`);
      if (['intro', 'explainer', 'seeking', 'summary'].includes(c.kind) && !c.heading) problems.push(`${at}: ${c.kind} cards need a heading`);
      const focusIds = [...c.focus, ...(c.steps ?? []).flat()];
      for (const id of focusIds) {
        if (id === HOST_CITY) {
          if (!c.hostCity) problems.push(`${at}: focus uses '${HOST_CITY}' but the card has no hostCity`);
        } else if (!countryIds.has(id)) problems.push(`${at}: focus '${id}' is not a country or area in countries.json`);
      }
      if (c.steps && c.kind !== 'summit' && !(c.kind === 'wave' && c.hostCity)) problems.push(`${at}: only summit cards and the founding card have camera steps`);
      if (c.kind === 'summit' && (!c.steps || c.steps.length !== 2 || !c.hostCity)) problems.push(`${at}: a summit card needs two camera steps and a hostCity`);
      checkSources(at, c.sourceIds, problems);
      if (!c.sourceIds.length) problems.push(`${at}: no sourceIds`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
});

describe('glossary.json', () => {
  it('has every term the brief lists, each with a definition and sources', () => {
    const problems: string[] = [];
    const G = glossary as Term[];
    const want = ['Article 5', 'Article 6', 'Article 10', 'Open Door policy', 'Partnership for Peace', 'Membership Action Plan',
      'Accession protocol', 'North Atlantic Council', 'Integrated military command', 'Warsaw Pact', 'NATO-Russia Founding Act', 'NATO-Ukraine Council'];
    for (const term of want) if (!G.some((g) => g.term === term)) problems.push(`glossary: missing '${term}'`);
    for (const g of G) {
      if (!g.definition.trim()) problems.push(`glossary ${g.id}: empty definition`);
      if (!g.sourceIds.length) problems.push(`glossary ${g.id}: no sourceIds`);
      checkSources(`glossary ${g.id}`, g.sourceIds, problems);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
});

describe('countries.json and waves.json', () => {
  it('ids exist and join dates match their wave', () => {
    const problems: string[] = [];
    const waveById = new Map(W.map((w) => [w.id, w]));
    const seen = new Set<string>();
    for (const c of K) {
      if (seen.has(c.id)) problems.push(`country ${c.id}: duplicate id`);
      seen.add(c.id);
      if (c.waveId) {
        const w = waveById.get(c.waveId);
        if (!w) problems.push(`country ${c.id}: wave '${c.waveId}' does not exist`);
        else if (w.date !== c.joined) problems.push(`country ${c.id}: joined ${c.joined} but wave ${w.id} is ${w.date}`);
      }
      checkSources(`country ${c.id}`, c.sourceIds, problems);
      for (const e of c.keyEvents ?? []) checkSources(`country ${c.id} event ${e.date}`, e.sourceIds, problems);
      if (c.partOf && (!countryIds.has(c.partOf) || c.partOf === c.id)) problems.push(`country ${c.id}: partOf '${c.partOf}' is not another country in countries.json`);
    }
    expect(W.length, 'the founding plus 10 enlargement rounds').toBe(11);
    expect(K.filter((c) => c.joined).length, 'members in 2026').toBe(32);
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it(LAUNCH ? 'has no TODO markers (launch)' : 'lists TODO markers (fails only when LAUNCH=1)', () => {
    const todos = allTodos();
    if (todos.length) console.warn(`${todos.length} TODO markers:\n  ` + todos.join('\n  '));
    if (LAUNCH) expect(todos, todos.join('\n')).toEqual([]);
  });
});

describe('launch settings', () => {
  it(LAUNCH ? 'the feedback form has an endpoint (launch)' : 'reports a missing feedback endpoint (fails only when LAUNCH=1)', () => {
    // What `vite build` sees: .env files for production mode, then the environment.
    const url = loadEnv('production', join(__dirname, '..'), 'VITE_').VITE_FEEDBACK_ENDPOINT ?? '';
    if (!url) console.warn('VITE_FEEDBACK_ENDPOINT is not set: the feedback form cannot send (see .env.example).');
    if (LAUNCH) expect(url, 'VITE_FEEDBACK_ENDPOINT must be an https URL').toMatch(/^https:\/\/\S+$/);
  });
});
