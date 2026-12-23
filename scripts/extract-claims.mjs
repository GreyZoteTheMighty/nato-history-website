// Builds the fact-check ledger, factcheck/claims.json: one entry per factual claim on the site,
// with the sources it cites. Run it after content changes: claims whose text changed are reset
// to "unchecked"; verdicts on unchanged claims are kept.
// Brief: "Claude checks every card, country history, glossary entry and map note against its
// listed sources ... in a fresh Claude session that did not write the content ... It marks each
// claim confirmed, wrong or unsupported, and nothing unconfirmed ships."
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const cards = read('src/data/cards.json');
const countries = read('src/data/countries.json');
const waves = read('src/data/waves.json');
const glossary = read('src/data/glossary.json');
const strings = read('src/data/strings.json');
const mapConfig = read('scripts/map-config.json');
const name = Object.fromEntries(countries.map((c) => [c.id, c.name]));

const claims = [];
const add = (id, where, text, sourceIds) => claims.push({ id, where, text, sourceIds: [...new Set(sourceIds)] });

for (const c of cards) {
  const at = `card ${c.id}`;
  add(`${c.id}:headline`, at, `${c.heading ?? c.date} — ${c.title}`, c.sourceIds);
  add(`${c.id}:summary`, at, c.summary, c.sourceIds);
  if (c.context) add(`${c.id}:context`, at, c.context, c.sourceIds);
  if (c.hostCity) add(`${c.id}:host`, at, `Host city: ${c.hostCity.name}`, c.sourceIds);
  if (c.body) add(`${c.id}:body`, `${at} (drawer)`, c.body, c.sourceIds);
  (c.contested ?? []).forEach((v, i) => add(`${c.id}:viewpoint-${i + 1}`, `${at} (Why it was contested)`, `${v.label} ${v.text}`, v.sourceIds));
  (c.keyDates ?? []).forEach((k, i) => add(`${c.id}:date-${i + 1}`, `${at} (${c.kind === 'seeking' ? 'milestones' : 'key dates'})`, `${k.date}: ${k.text}`, c.sourceIds));
  for (const g of c.map?.groups ?? []) add(`${c.id}:map-group-${g.fill}`, `${at} (map)`, `${g.label}: ${g.ids.map((id) => name[id] ?? id).join(', ')}`, c.sourceIds);
  if (c.map?.note) add(`${c.id}:map-note`, `${at} (map)`, c.map.note, c.sourceIds);
}
for (const c of countries) {
  const at = `country ${c.id}`;
  if (c.joined) add(`country-${c.id}:joined`, at, `${c.name} joined NATO on ${c.joined} (wave ${c.waveId}).`, c.sourceIds);
  if (c.note) add(`country-${c.id}:note`, at, c.note, c.sourceIds);
  if (c.history) add(`country-${c.id}:history`, at, c.history, c.sourceIds);
  (c.keyEvents ?? []).forEach((e, i) => add(`country-${c.id}:event-${i + 1}`, at, `${e.date}: ${e.text}`, e.sourceIds));
  if (c.sovietBloc) add(`country-${c.id}:bloc`, `${at} (map shading)`, `${c.name} is shaded as Soviet bloc / Warsaw Pact from ${c.sovietBloc.from} until ${c.sovietBloc.to}.`, c.sourceIds);
}
for (const w of waves) add(`wave-${w.id}`, 'waves', `Wave "${w.name}" joined on ${w.date}.`, ['nato-enlargement']);
for (const g of glossary) add(`glossary-${g.id}`, `glossary ${g.term}`, `${g.term}: ${g.definition}`, g.sourceIds);
for (const o of mapConfig.overlays.items) add(`overlay-${o.id}`, 'map (hatched area)', `The ${name[o.id] ?? o.id} hatch starts on ${o.from}.`, ['ne-disputed']);
add('map-post2019', 'map', 'No internationally recognised border inside the map frame changed between 2020 and the launch date.', []);
add('site-start-line', 'start screen', strings['site.startLine'], ['nato-enlargement']);

const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const file = join(root, 'factcheck', 'claims.json');
const old = existsSync(file) ? Object.fromEntries(read('factcheck/claims.json').claims.map((c) => [c.id, c])) : {};
let kept = 0, reset = 0;
const ledger = claims.map((c) => {
  const h = hash(`${c.text}|${c.sourceIds.join(',')}`);
  const prev = old[c.id];
  if (prev && prev.hash === h) { kept++; return { ...c, hash: h, status: prev.status, evidence: prev.evidence ?? [], note: prev.note ?? '' }; }
  if (prev && prev.status !== 'unchecked') reset++;
  return { ...c, hash: h, status: 'unchecked', evidence: [], note: '' };
});
const out = JSON.stringify({
  _comment: 'Fact-check ledger. status: unchecked | confirmed | wrong | unsupported. evidence: [{ sourceId or url, quote (under 25 words), locator }]. Regenerate with npm run factcheck:extract; a changed claim resets to unchecked.',
  claims: ledger,
}, null, 2) + '\n';

// --check: compare only, never write (the test uses this, so a test run cannot "fix" the ledger).
if (process.argv.includes('--check')) {
  const current = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current === out) { console.log(`factcheck: ledger is up to date (${ledger.length} claims).`); process.exit(0); }
  console.error(`factcheck: ledger is out of date with the content (${reset} checked claims would reset). Run npm run factcheck:extract and review it.`);
  process.exit(1);
}

mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, out);
const counts = ledger.reduce((m, c) => ({ ...m, [c.status]: (m[c.status] ?? 0) + 1 }), {});
console.log(`factcheck: ${ledger.length} claims (${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}); kept ${kept} verdicts, reset ${reset} changed claims.`);
