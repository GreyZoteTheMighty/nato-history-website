// Map tests from the brief ("Checks that fail the build"). Exits non-zero on any failure.
//  - Crimea is inside Ukraine and hatched
//  - Kosovo is its own country
//  - Cyprus is one country with the dotted Northern Cyprus line
//  - the members drawn for each map state match the membership data
// Also checks that every shape is wound the way d3-geo expects.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'scripts', 'map-config.json'), 'utf8'));
const mapsDir = join(root, 'public', 'maps');
const errors = [];
const err = (m) => errors.push(m);
let checks = 0;
const ok = (cond, m) => { checks++; if (!cond) err(m); };

const manifestPath = join(mapsDir, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('check-map: public/maps/manifest.json is missing. Run "npm run data:build" first.');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

const countriesPath = join(root, 'src', 'data', 'countries.json');
const countries = existsSync(countriesPath) ? JSON.parse(readFileSync(countriesPath, 'utf8')) : null;
if (!countries) err('src/data/countries.json is missing, so member checks cannot run.');

const overlayCfg = Object.fromEntries(config.overlays.items.map((o) => [o.id, o]));

// A point well inside each test area (lon, lat).
const PROBE = {
  crimea: [34.1, 45.2],
  kosovo: [20.9, 42.6],
  nCyprus: [33.6, 35.25],
  sCyprus: [33.0, 34.8],
};

for (const cfg of config.mapStates) {
  const entry = manifest.states.find((s) => s.id === cfg.id);
  if (!entry) { err(`${cfg.id}: not in manifest. Rebuild with "npm run data:build".`); continue; }
  const file = join(mapsDir, entry.file);
  if (!existsSync(file)) { err(`${cfg.id}: ${entry.file} is missing.`); continue; }
  const topo = JSON.parse(readFileSync(file, 'utf8'));
  ok(topo.properties?.date === cfg.date, `${cfg.id}: file date ${topo.properties?.date} differs from config ${cfg.date}. Rebuild.`);
  const fc = feature(topo, topo.objects.countries);
  const byId = new Map();
  for (const f of fc.features) {
    const a = geoArea(f);
    ok(a > 0 && a < 2 * Math.PI, `${cfg.id}: shape ${f.properties.key} (${f.properties.cs}) is wound inside out (area ${a.toFixed(3)} sr).`);
    if (!byId.has(f.properties.id)) byId.set(f.properties.id, []);
    byId.get(f.properties.id).push(f);
  }
  const inId = (id, pt) => (byId.get(id) || []).some((f) => geoContains(f, pt));
  const date = cfg.date;

  if (cfg.set === 'frame') {
    const overlays = topo.objects.disputed ? feature(topo, topo.objects.disputed).features : [];
    const ov = (id) => overlays.find((o) => o.properties.id === id);
    for (const o of overlays) {
      const a = geoArea(o);
      ok(a > 0 && a < 2 * Math.PI, `${cfg.id}: overlay ${o.properties.id} is wound inside out.`);
    }
    for (const id of Object.keys(overlayCfg)) ok(!!ov(id), `${cfg.id}: overlay ${id} is missing.`);

    // Crimea: inside Ukraine whenever Ukraine exists; hatched from its 'from' date.
    if (date >= '1991-12-26') {
      ok(inId('ukr', PROBE.crimea), `${cfg.id}: Crimea is not inside Ukraine.`);
      ok(!inId('rus', PROBE.crimea), `${cfg.id}: Crimea is drawn as part of Russia.`);
    }
    if (date >= overlayCfg.crimea.from) {
      const c = ov('crimea');
      ok(!!c && geoContains(c, PROBE.crimea), `${cfg.id}: Crimea hatch overlay does not cover Crimea.`);
    }

    // Kosovo: its own country from its declaration of independence.
    if (date >= '2008-02-17') {
      ok(byId.has('kos'), `${cfg.id}: Kosovo is not drawn as its own country.`);
      ok(inId('kos', PROBE.kosovo), `${cfg.id}: the Kosovo probe point is not inside Kosovo.`);
      ok(!inId('srb', PROBE.kosovo), `${cfg.id}: Kosovo is drawn as part of Serbia.`);
    }

    // Cyprus: one country (north and south both inside 'cyp'), with a dotted line over the north.
    if (date >= '1960-08-16') {
      ok(inId('cyp', PROBE.nCyprus) && inId('cyp', PROBE.sCyprus), `${cfg.id}: Cyprus is not drawn as one country.`);
    }
    if (date >= overlayCfg['n-cyprus'].from) {
      const n = ov('n-cyprus');
      ok(!!n && n.properties.style === 'dotted', `${cfg.id}: Northern Cyprus is not drawn as a dotted line.`);
      ok(!!n && geoContains(n, PROBE.nCyprus), `${cfg.id}: the Northern Cyprus line does not cover the north of the island.`);
    }

    // Greenland and the Faroes are present and never a state.
    for (const id of ['grl', 'fro']) {
      ok((byId.get(id) || []).length > 0 && byId.get(id).every((f) => f.properties.kind === 'dependency'), `${cfg.id}: ${id} must be drawn as a grey dependency.`);
    }

    // Members: every country that has joined by this date is drawn as a state.
    if (countries) {
      for (const c of countries) {
        if (!c.joined || c.joined > date) continue;
        const shapes = (byId.get(c.id) || []).filter((f) => f.properties.kind === 'state');
        ok(shapes.length > 0, `${cfg.id}: member ${c.id} (joined ${c.joined}) has no state shape on the map.`);
      }
    }
  }
}

if (!config.post2019.confirmed) console.warn('WARNING: ' + config.post2019.todo);

if (errors.length) {
  console.error(`\ncheck-map: ${errors.length} of ${checks} checks failed:\n` + errors.map((e) => '  - ' + e).join('\n') + '\n');
  process.exit(1);
}
console.log(`check-map: all ${checks} checks passed across ${config.mapStates.length} map states.`);
