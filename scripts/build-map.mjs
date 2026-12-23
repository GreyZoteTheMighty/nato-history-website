// Builds one TopoJSON file per map state from CShapes 2.0, plus Natural Earth
// gap-fill territories and disputed-area overlays. See scripts/map-config.json.
//
// Output: public/maps/<state>.topo.json and public/maps/manifest.json.
// Every precondition is checked; any failure stops the build with a clear error.
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import mapshaper from 'mapshaper';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const raw = (f) => join(root, 'data-raw', f);
const outDir = join(root, 'public', 'maps');
const config = JSON.parse(readFileSync(join(root, 'scripts', 'map-config.json'), 'utf8'));
const sources = JSON.parse(readFileSync(join(root, 'scripts', 'data-sources.json'), 'utf8'));

function fail(msg) {
  console.error(`\nbuild-map: ${msg}\n`);
  process.exit(1);
}

// ---------- preconditions ----------
for (const s of sources.files) {
  if (!existsSync(raw(s.file))) fail(`Missing ${s.file}. Run "npm run data:fetch" first.`);
}

// ---------- dates ----------
const isoOf = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const minIso = (a, b) => (a < b ? a : b);

// ---------- CShapes ----------
const cshapes = JSON.parse(readFileSync(raw('CShapes-2.0.geojson'), 'utf8'));
const shapes = cshapes.features.map((f, i) => {
  const p = f.properties;
  return {
    i,
    gw: p.gwcode,
    name: p.cntry_name,
    start: isoOf(p.gwsyear, p.gwsmonth, p.gwsday),
    end: isoOf(p.gweyear, p.gwemonth, p.gweday),
    geometry: f.geometry,
  };
});
const lastInData = shapes.reduce((m, s) => (s.end > m ? s.end : m), '0000');
if (lastInData !== config.cshapesLastDate) {
  fail(`CShapes last date is ${lastInData}, but map-config.json expects ${config.cshapesLastDate}.`);
}
const shapesOn = (date) => shapes.filter((s) => s.start <= date && date <= s.end);

// ---------- Gleditsch & Ward independent states ----------
function readGw(file) {
  return readFileSync(raw(file), 'latin1')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const c = l.split('\t');
      const dmy = (s) => {
        const [d, m, y] = s.split(':').map(Number);
        return isoOf(y, m, d);
      };
      if (c.length < 5) fail(`Unexpected line in ${file}: ${l}`);
      return { gw: Number(c[0]), start: dmy(c[3]), end: dmy(c[4]) };
    });
}
const gwRows = [...readGw('iisystem.dat'), ...readGw('microstatessystem.dat')];
const gwListEnd = gwRows.reduce((m, r) => (r.end > m ? r.end : m), '0000');
const independentOn = (gw, date) => {
  const d = minIso(date, gwListEnd);
  return gwRows.some((r) => r.gw === gw && r.start <= d && d <= r.end);
};

// ---------- ids ----------
function idFor(gw, date) {
  for (const t of config.timeDependentIds) {
    if (t.gw === gw) return date < t.before ? t.id : t.after;
  }
  const main = config.mainTerritory[String(gw)];
  if (main) return main.id;
  return config.gwToId[String(gw)] || `gw${gw}`;
}

// ---------- Natural Earth (read through mapshaper) ----------
async function readZipAsGeoJSON(zipFile, name) {
  const out = await mapshaper.applyCommands(`-i ${JSON.stringify(raw(zipFile))} -o format=geojson ${name}.json`);
  const key = Object.keys(out).find((k) => k.endsWith('.json') && JSON.parse(out[k]).features);
  if (!key) fail(`Could not read features from ${zipFile}`);
  return JSON.parse(out[key]);
}
const neCountries = await readZipAsGeoJSON('ne_50m_admin_0_countries.zip', 'ne_countries');
const neDisputed = await readZipAsGeoJSON('ne_50m_admin_0_breakaway_disputed_areas.zip', 'ne_disputed');

function ringCentroid(ring) {
  let x = 0, y = 0;
  for (const p of ring) { x += p[0]; y += p[1]; }
  return [x / ring.length, y / ring.length];
}
function gapFillFeature(item) {
  const src = neCountries.features.find((f) => f.properties.ADM0_A3 === item.adm0);
  if (!src) fail(`Natural Earth has no ADM0_A3 ${item.adm0} for gap fill "${item.key}".`);
  let polys = src.geometry.type === 'Polygon' ? [src.geometry.coordinates] : src.geometry.coordinates;
  if (item.within) {
    const [x0, y0, x1, y1] = item.within;
    polys = polys.filter((p) => {
      const [cx, cy] = ringCentroid(p[0]);
      return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1;
    });
  }
  if (!polys.length) fail(`Gap fill "${item.key}" selected no polygons from Natural Earth ${item.adm0}.`);
  return { type: 'MultiPolygon', coordinates: polys };
}

const overlayFeatures = config.overlays.items.map((o) => {
  const src = neDisputed.features.find((f) => f.properties.BRK_A3 === o.brk);
  if (!src) fail(`Natural Earth disputed areas has no BRK_A3 ${o.brk} for overlay "${o.id}".`);
  if (!isIso(o.from)) fail(`Overlay ${o.id} has a bad 'from' date: ${o.from}`);
  return {
    type: 'Feature',
    properties: { id: o.id, from: o.from, style: o.style || 'hatch', ne: src.properties.BRK_NAME },
    geometry: src.geometry,
  };
});

// ---------- one feature collection per map state ----------
function featuresFor(state) {
  const bordersAsOf = minIso(state.date, config.cshapesLastDate);
  let selected = shapesOn(bordersAsOf);
  for (const rule of config.recognisedBorders) {
    if (bordersAsOf < rule.from) continue;
    selected = selected.filter((s) => !rule.gw.includes(s.gw));
    for (const gw of rule.gw) {
      const keep = shapesOn(rule.useShapesOn).filter((s) => s.gw === gw);
      if (keep.length !== 1) fail(`Recognised-border rule: expected one shape for gw ${gw} on ${rule.useShapesOn}, found ${keep.length}.`);
      selected.push(keep[0]);
    }
  }
  const seen = new Map();
  for (const s of selected) {
    if (seen.has(s.gw)) fail(`Two CShapes shapes for gw ${s.gw} on ${bordersAsOf} (${state.id}).`);
    seen.set(s.gw, s);
  }
  const features = selected.map((s) => {
    const main = config.mainTerritory[String(s.gw)];
    const kind = main || independentOn(s.gw, state.date) ? 'state' : 'dependency';
    return {
      type: 'Feature',
      properties: { key: `${s.gw}@${s.start}`, id: idFor(s.gw, state.date), gw: s.gw, kind, cs: s.name, src: 'cshapes' },
      geometry: s.geometry,
    };
  });
  for (const item of config.gapFill.items) {
    features.push({
      type: 'Feature',
      properties: {
        key: `ne:${item.key}`,
        id: item.id || idFor(item.gw, state.date),
        gw: item.gw || null,
        kind: item.kind,
        cs: item.name,
        src: 'naturalearth',
      },
      geometry: gapFillFeature(item),
    });
  }
  addOwners(state, features);
  return { bordersAsOf, features };
}

// ---------- rulers of dependencies (map-config.json dependencyOwners) ----------
const ownerCfg = config.dependencyOwners;
const ownerOf = new Map();
for (const [owner, list] of Object.entries(ownerCfg.owners)) {
  for (const ref of list) {
    const key = String(ref);
    if (ownerOf.has(key)) fail(`dependencyOwners lists ${key} under both ${ownerOf.get(key)} and ${owner}.`);
    ownerOf.set(key, owner);
  }
}
for (const id of ownerCfg.mapStates) if (!config.mapStates.some((s) => s.id === id)) fail(`dependencyOwners names unknown map state ${id}.`);

function addOwners(state, features) {
  if (!ownerCfg.mapStates.includes(state.id)) return;
  const used = new Set();
  for (const f of features) {
    const p = f.properties;
    if (p.kind !== 'dependency') continue;
    const ref = p.src === 'naturalearth' ? p.key : String(p.gw);
    if (ownerCfg.none[ref]) { used.add(ref); continue; }
    const owner = ownerOf.get(ref);
    if (!owner) fail(`${state.id}: dependency ${ref} (${p.cs}) has no ruler in dependencyOwners. Add it to 'owners' or 'none'.`);
    p.owner = owner;
    used.add(ref);
  }
  for (const ref of [...ownerOf.keys(), ...Object.keys(ownerCfg.none)]) {
    if (!used.has(ref)) fail(`${state.id}: dependencyOwners lists ${ref}, which is not a dependency on this map.`);
  }
}

// ---------- run ----------
if (!Array.isArray(config.mapStates) || !config.mapStates.length) fail('map-config.json lists no mapStates.');
const ids = new Set();
for (const st of config.mapStates) {
  if (ids.has(st.id)) fail(`Duplicate map state id ${st.id}`);
  ids.add(st.id);
  if (!isIso(st.date)) fail(`Map state ${st.id} has a bad date: ${st.date}`);
  if (!config.sets[st.set]) fail(`Map state ${st.id} uses unknown set ${st.set}`);
}
if (!config.post2019.confirmed && config.mapStates.some((s) => s.date > config.cshapesLastDate)) {
  console.warn('WARNING: ' + config.post2019.todo);
}

if (existsSync(outDir)) for (const f of readdirSync(outDir)) if (f.endsWith('.topo.json') || f === 'manifest.json') rmSync(join(outDir, f));
mkdirSync(outDir, { recursive: true });

const manifest = { generated: new Date().toISOString().slice(0, 10), licence: 'CC BY-NC-SA 4.0 (derived from CShapes 2.0); Natural Earth parts are public domain', states: [] };
let total = 0;
for (const st of config.mapStates) {
  const set = config.sets[st.set];
  const { bordersAsOf, features } = featuresFor(st);
  const input = { 'countries.json': JSON.stringify({ type: 'FeatureCollection', features }) };
  const layers = ['countries.json'];
  if (st.set === 'frame') {
    input['disputed.json'] = JSON.stringify({ type: 'FeatureCollection', features: overlayFeatures });
    layers.push('disputed.json');
  }
  const [lat0, lat1] = set.clipLat;
  const cmd = [
    `-i ${layers.join(' ')} combine-files`,
    `-clip bbox=-180,${lat0},180,${lat1} target=countries`,
    `-filter-islands min-area=${set.minIslandKm2}km2 target=countries`,
    `-simplify interval=${set.simplifyIntervalMeters} keep-shapes target=*`,
    `-clean target=countries`,
    `-o format=topojson quantization=100000 target=* out.topo.json`,
  ].join(' ');
  const out = await mapshaper.applyCommands(cmd, input);
  const text = out['out.topo.json'];
  if (!text) fail(`mapshaper produced no output for ${st.id}`);
  const topo = JSON.parse(typeof text === 'string' ? text : Buffer.from(text).toString('utf8'));
  if (!topo.objects.countries) fail(`No countries object in output for ${st.id}`);
  topo.properties = { state: st.id, set: st.set, date: st.date, bordersAsOf };
  const body = JSON.stringify(topo);
  const file = `${st.id}.topo.json`;
  writeFileSync(join(outDir, file), body);
  total += body.length;
  const n = topo.objects.countries.geometries.length;
  manifest.states.push({ id: st.id, set: st.set, date: st.date, bordersAsOf, file, features: n, bytes: body.length });
  console.log(`${st.id.padEnd(18)} borders ${bordersAsOf}  ${String(n).padStart(3)} shapes  ${(body.length / 1024).toFixed(0).padStart(5)} KB`);
}
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(
  join(outDir, 'LICENSE.txt'),
  [
    'Map data in this folder is derived from:',
    '',
    '- CShapes 2.0, ' + sources.files.find((s) => s.id === 'cshapes').citation,
    '  Licensed CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/).',
    '  These derived files are shared under the same licence.',
    '- Natural Earth 1:50m Admin 0 countries and breakaway/disputed areas (public domain).',
    '- Gleditsch and Ward list of independent states, version 7.0, used to tell states from dependencies.',
    '',
  ].join('\n'),
);
console.log(`\n${config.mapStates.length} map states, ${(total / 1024 / 1024).toFixed(2)} MB total`);
