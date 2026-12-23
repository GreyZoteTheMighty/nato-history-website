// Manual page check: paste into the browser console on the dev site (npm run dev) at each
// screen size from the brief. For every card and camera step it scrolls there, waits until the
// map shows that step (data-showing) with the camera settled, then reports any focus shape,
// marker or label that sits under the card. Complements tests/noOverlap.test.ts.
window.__overlapCheck = (async () => {
  const cards = window.__cards;
  const sc = document.querySelector('.story');
  const H = sc.clientHeight;
  const settled = (want) => {
    const st = document.querySelector('.map-stage');
    const g = document.querySelector('.map-layer:not(.map-layer--exit)');
    if (!st || st.dataset.showing !== want || st.classList.contains('map-stage--stale') || !g) return false;
    if (document.querySelector('.map-wipe, .map-layer--exit, .map-shape--enter')) return false; // transitions still running
    // The camera has settled when the layer's current transform equals the one it is easing to.
    const want = new DOMMatrix(g.style.transform);
    const c = new DOMMatrix(getComputedStyle(g).transform);
    return Math.abs(c.e - want.e) < 0.5 && Math.abs(c.f - want.f) < 0.5 && Math.abs(c.a - want.a) < 1e-3 && Math.abs(c.b - want.b) < 1e-3;
  };
  const out = [];
  let y = H; // the start screen takes the first screen
  for (const card of cards) {
    const steps = card.steps ?? [card.focus];
    for (let s = 0; s < steps.length; s++) {
      sc.scrollTo({ top: y + s * H, behavior: 'instant' });
      sc.dispatchEvent(new Event('scroll'));
      let ok = false;
      for (let t = 0; t < 150 && !(ok = settled(`${card.id}#${s}`)); t++) await new Promise((r) => setTimeout(r, 200));
      const box = document.querySelector(`[data-card="${card.id}"]`).getBoundingClientRect();
      const els = steps[s].flatMap((f) => (f === 'hostCity' ? [...document.querySelectorAll('.map-marker > *')] : [...document.querySelectorAll(`.map-layer:not(.map-layer--exit) > .map-shape[data-id="${f}"], .map-layer:not(.map-layer--exit) > .map-overlay[data-id="${f}"]`)]));
      els.push(...document.querySelectorAll('.map-labels text, .map-marker > *'));
      const hit = els.filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.left < box.right && box.left < b.right && b.top < box.bottom && box.top < b.bottom; })
        .map((e) => e.dataset.id || e.textContent || e.tagName);
      if (!ok || hit.length) out.push(`${card.id}#${s}: ${ok ? '' : 'UNSETTLED '}${hit.length ? 'OVERLAP ' + [...new Set(hit)].join(',') : ''}`);
    }
    y += steps.length * H;
  }
  return (window.__overlapResult = `${innerWidth}x${innerHeight}: ${out.length ? out.join(' | ') : 'all card steps clear'}`);
})();
// The result is also left in window.__overlapResult when the check finishes.
