// Accessibility checks that fail the build (brief: "Zero automated accessibility violations on
// every page and state"; WCAG 2.2 AA). Runs against the production build in dist/ using the
// Microsoft Edge (or Chrome) already installed on this machine, through playwright-core.
//
// For every page, and every story state (start screen, each card and camera step, the waves
// map, the feedback box, the drawer open on a card and on a country) at desktop and phone sizes:
//  - axe-core with the WCAG 2.0/2.1/2.2 A and AA rules
//  - target size: every control at least 24 × 24 CSS px (2.5.8), except links inside text
// Also: reflow at 320 CSS px (1.4.10), and a keyboard pass that Tabs through the whole story
// page and fails if any focused item is entirely hidden behind something (2.4.11), plus
// Page Down moving the story and the drawer closing on Escape with focus returned.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const cards = JSON.parse(readFileSync(join(root, 'src', 'data', 'cards.json'), 'utf8'));
const QUICK = process.argv.includes('--quick'); // desktop only, for fast iteration

if (!existsSync(join(root, 'dist', 'index.html'))) {
  console.error('a11y-check: dist/ is missing. Run "vite build" first.');
  process.exit(1);
}

const problems = [];
const report = (where, what) => problems.push(`${where}: ${what}`);

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      /* try the next installed browser */
    }
  }
  console.error('a11y-check: could not start Microsoft Edge or Google Chrome. Install one of them.');
  process.exit(1);
}

async function axe(page, where) {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations'],
    }),
  );
  for (const v of result.violations) {
    report(where, `axe ${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  }
}

async function targets(page, where) {
  const small = await page.evaluate(() => {
    const out = [];
    const W = innerWidth, H = innerHeight;
    for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]')) {
      if (el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      // Exception (2.5.8): a link inside a sentence or list of text.
      if (el.tagName === 'A' && el.closest('p, li, dd') && cs.display === 'inline') continue;
      if (r.width < 23.5 || r.height < 23.5) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return out;
  });
  for (const s of small) report(where, `target under 24 px: ${s}`);
}

async function check(page, where) {
  await axe(page, where);
  await targets(page, where);
}

/** Scrolls the story to a section and waits until the map shows it. */
async function goTo(page, top, showing) {
  await page.evaluate((y) => {
    const sc = document.querySelector('.story');
    sc.scrollTo({ top: y, behavior: 'instant' });
    sc.dispatchEvent(new Event('scroll'));
  }, top);
  await page.waitForFunction(
    (want) => {
      const st = document.querySelector('.map-stage');
      return st && st.dataset.showing === want && !st.classList.contains('map-stage--stale');
    },
    showing,
    { timeout: 20000 },
  );
  await page.waitForTimeout(150);
}

async function storyStates(browser, base, size, label) {
  const ctx = await browser.newContext({ viewport: size, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => report(`${label} story`, `page error: ${e.message}`));
  await page.goto(base);
  await page.waitForSelector('.start-title');
  await check(page, `${label} start screen`);
  const H = await page.evaluate(() => document.querySelector('.story').clientHeight);
  let y = H;
  for (const c of cards) {
    const steps = c.steps ? c.steps.length : 1;
    for (let s = 0; s < steps; s++) {
      await goTo(page, y + s * H, `${c.id}#${s}`);
      await check(page, `${label} ${c.id}#${s}`);
    }
    if (c.id === 'warsaw-pact') {
      // Drawer: a card's More content, then a country card; Escape closes and returns focus.
      const more = page.locator('[data-card="warsaw-pact"] .card-more');
      await more.focus();
      await more.click();
      await page.waitForSelector('[role=dialog]');
      await check(page, `${label} drawer (card)`);
      await page.keyboard.press('Escape');
      await page.waitForSelector('[role=dialog]', { state: 'detached' });
      if (!(await more.evaluate((el) => el === document.activeElement))) report(label, 'focus did not return to More after Escape');
      await page.locator('[data-card="warsaw-pact"] .chip').first().click();
      await page.waitForSelector('[role=dialog]');
      await check(page, `${label} drawer (country)`);
      await page.keyboard.press('Escape');
      await page.waitForSelector('[role=dialog]', { state: 'detached' });
    }
    y += steps * H;
  }
  await goTo(page, y, 'waves#0');
  await check(page, `${label} waves map`);
  await page.evaluate((top) => {
    const sc = document.querySelector('.story');
    sc.scrollTo({ top, behavior: 'instant' });
    sc.dispatchEvent(new Event('scroll'));
  }, y + H);
  await page.waitForTimeout(300);
  await check(page, `${label} feedback`);
  await page.locator('[data-card="feedback"] button[type=submit]').click();
  await page.waitForFunction(() => document.querySelector('#fb-error')?.textContent);
  await check(page, `${label} feedback with an error`);
  await ctx.close();
}

async function keyboardPass(browser, base, size, label) {
  const ctx = await browser.newContext({ viewport: size, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.waitForSelector('.start-title');
  // Page Down from the start screen moves to the first card.
  await page.keyboard.press('PageDown');
  await page.waitForFunction((id) => document.querySelector('.map-stage')?.dataset.showing === `${id}#0`, cards[0].id, { timeout: 10000 })
    .catch(() => report(label, 'Page Down did not move the story to the first card'));
  await page.evaluate(() => { document.querySelector('.story').scrollTo({ top: 0, behavior: 'instant' }); document.activeElement?.blur(); });
  await page.waitForTimeout(200);
  const seen = new Set();
  let hidden = 0;
  for (let i = 0; i < 600; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(40);
    const r = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { key: 'body' };
      const b = el.getBoundingClientRect();
      if (!el.dataset.a11yKey) el.dataset.a11yKey = String((window.__a11yN = (window.__a11yN || 0) + 1));
      const name = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || el.tagName;
      const key = `${el.dataset.a11yKey} ${name}`;
      const pts = [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].map(([fx, fy]) => [b.left + b.width * fx, b.top + b.height * fy]);
      const visible = pts.some(([x, y]) => {
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
        const hit = document.elementFromPoint(x, y);
        return hit && (hit === el || el.contains(hit));
      });
      return { key: `${el.tagName}:${key}`, visible };
    });
    if (r.key === 'body') continue;
    if (seen.has(r.key)) break; // back at an item already visited: wrapped around
    seen.add(r.key);
    if (!r.visible) { hidden++; report(label, `focused item entirely hidden: ${r.key}`); }
  }
  console.log(`  ${label}: tabbed through ${seen.size} items, ${hidden} hidden`);
  await ctx.close();
}

async function pages(browser, base, size, label) {
  const ctx = await browser.newContext({ viewport: size });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => report(`${label} pages`, `page error: ${e.message}`));
  for (const p of ['text.html', 'glossary.html', 'bibliography.html']) {
    await page.goto(base + p);
    await page.waitForSelector('h1');
    await check(page, `${label} ${p}`);
  }
  await ctx.close();
}

async function reflow(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  for (const p of ['', 'text.html', 'glossary.html', 'bibliography.html']) {
    await page.goto(base + p);
    await page.waitForSelector('h1');
    const H = await page.evaluate(() => document.querySelector('.story')?.clientHeight ?? 0);
    if (!p) await goTo(page, H, `${cards[0].id}#0`);
    const over = await page.evaluate(() => {
      const els = [document.documentElement, document.querySelector('.story')].filter(Boolean);
      return els.map((e) => e.scrollWidth - e.clientWidth).find((d) => d > 1) ?? 0;
    });
    if (over) report(`320px ${p || 'story'}`, `content is ${over}px wider than the screen (no reflow)`);
  }
  await ctx.close();
}

const server = await preview({ root, logLevel: 'silent', preview: { port: 4178, strictPort: false, open: false } });
const base = server.resolvedUrls.local[0];
const browser = await launch();
console.log(`a11y-check: ${base}`);
try {
  const sizes = QUICK ? [[{ width: 1440, height: 900 }, 'desktop']] : [[{ width: 1440, height: 900 }, 'desktop'], [{ width: 360, height: 800 }, 'phone']];
  for (const [size, label] of sizes) {
    await storyStates(browser, base, size, label);
    await pages(browser, base, size, label);
    await keyboardPass(browser, base, size, label);
  }
  await reflow(browser, base);
} finally {
  await browser.close();
  await server.close();
}

if (problems.length) {
  console.error(`\na11y-check: ${problems.length} problems:\n` + problems.map((p) => '  - ' + p).join('\n') + '\n');
  process.exit(1);
}
console.log('a11y-check: no violations on any page or state.');
