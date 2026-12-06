// Contrast check for both themes (WCAG AA: 4.5:1 normal text, 3:1 large text).
// Run:  node tests/contrast.js        (needs: npm i -D playwright && npx playwright install chromium)
// Checks page text (incl. text on highlighter strokes, sticky notes, buttons) and the text colours
// drawn on the canvases (light: on white; dark: after the chalkboard filter, on the paper colour).
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

// ---- colour maths
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
// the dark theme's canvas filter: invert(.9) hue-rotate(180deg) saturate(1.3) brightness(1.05), then mix-blend-mode:lighten over the paper
function darkCanvas([r, g, b]) {
  const inv = c => c + (255 - 2 * c) * 0.9; let v = [inv(r), inv(g), inv(b)];
  const mul = (m, v) => [0, 1, 2].map(i => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]);
  const hue = a => { const c = Math.cos(a), s = Math.sin(a); return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]; };
  const sat = s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s];
  v = mul(hue(Math.PI), v); v = mul(sat(1.3), v); v = v.map(c => Math.max(0, Math.min(255, c * 1.05)));
  return v;
}

(async () => {
  const b = await chromium.launch(); const fails = [];
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await p.goto(URL); await p.evaluate(t => { localStorage.clear(); localStorage.setItem('wv-theme', t); }, theme); await p.reload(); await p.waitForTimeout(300);
    const nTabs = await p.evaluate(() => document.querySelectorAll('#tabs button').length);
    for (let i = 1; i <= nTabs; i++) {
      await p.click(`#tabs button:nth-child(${i})`); await p.waitForTimeout(150);
      const first = await p.$('section.on button.lesson'); if (first) { await first.click(); await p.waitForTimeout(100); }
      await p.click('#gear'); // include the settings card
      const res = await p.evaluate(() => {
        const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
        const over = (fg, bg) => [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3]));
        const bgOf = el => {
          const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
          let bg = parse(getComputedStyle(document.documentElement).backgroundColor) || [255, 255, 255, 1];
          bg = bg.slice(0, 3);
          for (const e of chain.reverse()) {
            const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (c && c[3] > 0) bg = over(c, bg);
            if (cs.backgroundImage.includes('gradient') && !/repeating/.test(cs.backgroundImage) && e === el.closest('b,.lab b,.read b,header h1 span,.tut-do b') ) {
              const stops = [...cs.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(x => x && x[3] > 0);
              if (stops.length) bg = over(stops.sort((a, b) => b[3] - a[3])[0], bg);
            }
            if (cs.opacity !== '1' && e !== el) { /* ignore */ }
          }
          return bg;
        };
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (walker.nextNode()) {
          const t = walker.currentNode; if (!t.textContent.trim()) continue;
          const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
          const r = el.getBoundingClientRect(); if (!r.width || !r.height || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          if (el.closest('button:disabled')) continue; // disabled controls are exempt in WCAG
          const cs = getComputedStyle(el); const fg = parse(cs.color);
          const bg = bgOf(el); const col = over(fg, bg);
          const px = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
          out.push({ text: t.textContent.trim().slice(0, 40), fg: col, bg, large: px >= 24 || (bold && px >= 18.66) });
        }
        // canvas text colours used by the drawing code
        const paper = parse(getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().replace(/^#(..)(..)(..)$/, (m, a, b, c) => `rgb(${parseInt(a, 16)},${parseInt(b, 16)},${parseInt(c, 16)})`));
        return { out, paper };
      });
      const tab = await p.evaluate(() => document.querySelector('#tabs button.on').textContent);
      for (const o of res.out) { const r = ratio(o.fg, o.bg), need = o.large ? 3 : 4.5; if (r < need) fails.push(`${theme} · ${tab} · "${o.text}" ${r.toFixed(2)}:1 (needs ${need})`); }
      await p.keyboard.press('Escape');
      const x = await p.$('section.on .tut-x'); if (x && await x.isVisible()) await x.click();
    }
    // canvas text: every colour passed to text(...) or COL used for labels
    const cols = await p.evaluate(() => {
      const src = [...document.scripts].map(s => s.textContent).join('\n');
      const set = new Set(Object.values(COL));
      for (const m of src.matchAll(/text\(g,[^;]*?'(#[0-9a-fA-F]{3,6})'/g)) set.add(m[1]);
      set.delete('#fff'); // white is only drawn on top of filled coloured handles, not on the graph
      return [...set].map(c => [c, TEXT_INK[c] || c]); // text() swaps line colours for darker text shades
    });
    const paper = hex(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()));
    for (const [c, ink] of cols) {
      const fg = theme === 'light' ? hex(ink) : darkCanvas(hex(ink)).map((v, i) => Math.max(v, paper[i])); // lighten blend
      const bg = theme === 'light' ? [255, 255, 255] : paper;
      const r = ratio(fg, bg); if (r < 4.5) fails.push(`${theme} · canvas text colour ${c} ${r.toFixed(2)}:1 (needs 4.5)`);
    }
    await p.close();
  }
  await b.close();
  const uniq = [...new Set(fails)];
  if (uniq.length) { console.log(uniq.length + ' contrast problem(s):\n' + uniq.join('\n')); process.exit(1); }
  console.log('Contrast OK in light and dark themes.');
})();
