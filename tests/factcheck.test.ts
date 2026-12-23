// The fact-check gate (brief: "nothing unconfirmed ships"). In development it reports the
// ledger's state; with LAUNCH=1 every claim must be confirmed and unchanged since its check.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..');
const LAUNCH = process.env.LAUNCH === '1';

describe('fact-check ledger', () => {
  it('is up to date with the content', () => {
    // The ledger file must already match the content. --check compares without writing, so
    // the test keeps failing until someone runs npm run factcheck:extract and reviews the result.
    let ok = true;
    try {
      execFileSync(process.execPath, [join(root, 'scripts', 'extract-claims.mjs'), '--check'], { cwd: root, stdio: 'pipe' });
    } catch {
      ok = false;
    }
    expect(ok, 'factcheck/claims.json is out of date: run npm run factcheck:extract and review it').toBe(true);
  });

  it(LAUNCH ? 'every claim is confirmed (launch)' : 'reports unconfirmed claims (fails only when LAUNCH=1)', () => {
    const { claims } = JSON.parse(readFileSync(join(root, 'factcheck', 'claims.json'), 'utf8')) as { claims: { id: string; status: string }[] };
    const open = claims.filter((c) => c.status !== 'confirmed');
    if (open.length) console.warn(`fact-check: ${open.length} of ${claims.length} claims not confirmed`);
    if (LAUNCH) expect(open.map((c) => `${c.id}: ${c.status}`), 'unconfirmed claims').toEqual([]);
  });
});
