// Downloads the raw map datasets listed in data-sources.json into data-raw/.
// Fails fast if a download fails or its SHA-256 does not match the pinned value.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = join(root, 'scripts', 'data-sources.json');
const rawDir = join(root, 'data-raw');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
mkdirSync(rawDir, { recursive: true });

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
let pinnedNew = false;

for (const entry of manifest.files) {
  const dest = join(rawDir, entry.file);
  let buf;
  if (existsSync(dest)) {
    buf = readFileSync(dest);
    console.log(`have   ${entry.file} (${buf.length} bytes)`);
  } else {
    console.log(`fetch  ${entry.url}`);
    const res = await fetch(entry.url, { headers: { 'User-Agent': 'map-data-build-script' } });
    if (!res.ok) throw new Error(`Download failed for ${entry.id}: HTTP ${res.status} from ${entry.url}`);
    buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(dest, buf);
    console.log(`saved  ${entry.file} (${buf.length} bytes)`);
  }
  const hash = sha256(buf);
  if (entry.sha256 == null) {
    entry.sha256 = hash;
    pinnedNew = true;
    console.log(`pinned ${entry.id} sha256 ${hash}`);
  } else if (entry.sha256 !== hash) {
    throw new Error(
      `SHA-256 mismatch for ${entry.file}: expected ${entry.sha256}, got ${hash}. ` +
        'The upstream file changed. Review it, then set sha256 to null in scripts/data-sources.json to re-pin.',
    );
  } else {
    console.log(`ok     ${entry.id} sha256 matches`);
  }
}

if (pinnedNew) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
