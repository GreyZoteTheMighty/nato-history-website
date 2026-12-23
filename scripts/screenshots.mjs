// Screenshots of the brief's twelve design screens (Part 1: Claude Design), at desktop and phone
// sizes, for the side-by-side check against the design. Builds the site with a same-origin test
// feedback endpoint (intercepted, so nothing is sent anywhere), then restores the normal build.
// Output: docs/screens/<screen>-<size>.png
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs', 'screens');
mkdirSync(out, { recursive: true });
const cards = JSON.parse(readFileSync(join(root, 'src', 'data', 'cards.json'), 'utf8'));
const TEST_ENDPOINT = '/__feedback-test';

execSync('npx vite build', { cwd: root, stdio: 'ignore', env: { ...process.env, VITE_FEEDBACK_ENDPOINT: TEST_ENDPOINT } });
const server = await preview({ root, logLevel: 'silent', preview: { port: 4188, strictPort: false } });
const base = server.resolvedUrls.local[0];
let browser;
for (const channel of ['msedge', 'chrome']) {
  try { browser = await chromium.launch({ channel, headless: true }); break; } catch { /* next */ }
}
if (!browser) throw new Error('Could not start Microsoft Edge or Google Chrome.');

const posted = [];
async function shoot(size, label) {
  const ctx = await browser.newContext({ viewport: size, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.route('**' + TEST_ENDPOINT, async (route) => {
    const req = route.request();
    posted.push({ cookie: req.headers()['cookie'] ?? null, body: req.postData() });
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto(base);
  await page.waitForSelector('.start-title');
  await page.waitForTimeout(600);
  const H = await page.evaluate(() => document.querySelector('.story').clientHeight);
  const offsets = {};
  let y = H;
  for (const c of cards) { offsets[c.id] = y; y += (c.steps ? c.steps.length : 1) * H; }
  offsets.waves = y; offsets.feedback = y + H;
  const go = async (id, step = 0, showing = `${id}#${step}`) => {
    await page.evaluate((top) => { const sc = document.querySelector('.story'); sc.scrollTo({ top, behavior: 'instant' }); sc.dispatchEvent(new Event('scroll')); }, offsets[id] + step * H);
    if (showing) await page.waitForFunction((w) => { const s = document.querySelector('.map-stage'); return s?.dataset.showing === w && !s.classList.contains('map-stage--stale'); }, showing, { timeout: 20000 });
    await page.waitForTimeout(700);
  };
  const snap = (name) => page.screenshot({ path: join(out, `${name}-${label}.png`) });

  await snap('01-start');
  await go('intro-1945'); await snap('02a-intro-1945');
  await go('intro-blocs'); await snap('02b-intro-blocs');
  await go('founding'); await snap('03-founding');
  await go('article-5'); await snap('04a-article-5');
  await go('joining'); await snap('04b-joining');
  await go('w1955'); await snap('05-west-germany-1955');
  await go('w2004'); await snap('06a-wave-2004');
  await go('madrid-1997', 0); await snap('06b-madrid-1997-host');
  await go('madrid-1997', 1); await snap('06c-madrid-1997-invited');
  await go('warsaw-pact');
  await page.locator('[data-card="warsaw-pact"] .card-more').click();
  await page.waitForTimeout(700); await snap('07a-drawer-more');
  await page.keyboard.press('Escape');
  await page.locator('[data-card="warsaw-pact"] .chip').nth(4).click();
  await page.waitForTimeout(700); await snap('07b-drawer-country');
  await page.keyboard.press('Escape');
  await go('seek-ukr'); await snap('08-seeking-ukraine');
  await go('summary'); await snap('09-summary');
  await go('waves', 0, 'waves#0');
  await page.locator('.waves-row').nth(5).click();
  await page.waitForTimeout(600); await snap('10a-waves-highlight');
  await page.locator('.waves-row').nth(5).click();
  await page.locator('.waves-members summary').click();
  await page.locator('.waves-members .chip').nth(3).click();
  await page.waitForTimeout(700); await snap('10b-waves-country');
  await page.keyboard.press('Escape');
  await go('feedback', 0, null);
  await snap('11a-feedback-unsent');
  await page.waitForTimeout(3100);
  await page.fill('#fb-message', 'Screenshot test: the 1952 card reads well.');
  await page.locator('[data-card="feedback"] button[type=submit]').click();
  await page.waitForSelector('[data-card="feedback"] [role=status]');
  await snap('11b-feedback-sent');
  for (const p of ['text', 'glossary', 'bibliography']) {
    await page.goto(base + p + '.html');
    await page.waitForSelector('h1');
    await page.screenshot({ path: join(out, `12-${p}-${label}.png`) });
  }
  await ctx.close();
}

try {
  await shoot({ width: 1440, height: 900 }, 'desktop');
  await shoot({ width: 390, height: 844 }, 'phone');
} finally {
  await browser.close();
  await server.close();
  execSync('npx vite build', { cwd: root, stdio: 'ignore' });
}
console.log(`screenshots: written to docs/screens; feedback posts intercepted: ${posted.length}, any with a cookie header: ${posted.some((p) => p.cookie)}`);
console.log(posted[0]?.body ?? '');
