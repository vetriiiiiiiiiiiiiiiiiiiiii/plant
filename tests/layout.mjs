/**
 * Layout and accessibility check for every page.
 *
 *   npm run test:layout -- [languages] [widths] [address filter]
 *   npm run test:layout -- en,ar 360,1440 gardens      (or home)
 *
 *   TEXT=2   doubles every piece of text on the page, like text-only zoom or a phone's text size setting
 *   FONT=32  sets the browser's own text size (16 is normal), as readers do in its settings
 *   CALM=1   asks for reduced motion
 *
 * Looks for: sideways scrolling, cut-off text, words on top of each other, missing
 * pictures, weak contrast, small targets, missing names and labels, repeated ids,
 * skipped heading levels, wrong reading direction, script errors.
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:3100';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TEXT = Number(process.env.TEXT) || 1;
const FONT = Number(process.env.FONT) || 16;
const [langs = 'en,ar,ur', widths = '360,390,768,1024,1440', only = ''] = process.argv.slice(2);
const ROUTES = ['', 'tabletop', 'gifting', 'gardens', 'gardens/12', 'gardens/30', 'supplies', 'supplies/pods', 'supplies/plant-food', 'supplies/seeds', 'supplies/cartridges', 'farms', 'support', 'support/tabletop', 'support/gardens', 'list', 'list#full', 'about', 'contact', 'delivery', 'returns', 'warranty', 'privacy', 'terms', 'shop-information', 'no-such-page'];
const HEIGHT = { 360: 740, 390: 844, 768: 1024, 1024: 768, 1440: 900 };

/** A list with one of everything, a gift note, and one item that needs attention. */
const FULL = {
  config: { plant: 'rubber', casing: 'square', finish: 'clay' }, surface: 'light', garden: 'g30', starters: { g12: { basil: 3, mint: 2 }, g30: { basil: 4, chard: 2 } }, moved: null, systems: ['tabletop', 'g30'],
  list: [
    { id: 'a', kind: 'tabletop', config: { plant: 'rubber', casing: 'square', finish: 'clay' }, gift: true, note: 'Good luck in the new office', qty: 1 },
    { id: 'b', kind: 'tabletop', config: { plant: 'zz', casing: 'square', finish: 'copper' }, gift: false, note: '', qty: 2 },
    { id: 'c', kind: 'garden', garden: 'g30', starters: { basil: 4, chard: 2, mint: 3 }, qty: 1 },
    { id: 'd', kind: 'supply', sku: 'POD-HERB', system: 'g30', qty: 12 },
  ],
  last: { ref: 'MT-7K2QXP', at: '2026-12-01T08:00:00.000Z', items: [{ id: 'd', kind: 'supply', sku: 'POD-HERB', system: 'g30', qty: 1 }] },
};

/** Runs in the page. Returns a list of problems. */
function inspect({ lang, route, zoom }) {
  const out = [];
  const W = document.documentElement.clientWidth;
  const say = (e) => {
    const t = (e.innerText || e.getAttribute?.('aria-label') || e.getAttribute?.('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 36);
    const c = typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/)[0]}` : '';
    return `${e.tagName.toLowerCase()}${c}${t ? ` "${t}"` : ''}`;
  };
  const shown = (e) => {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let p = e; p; p = p.parentElement) if (getComputedStyle(p).opacity === '0') return false;
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  // how much of a box its ancestors let through
  const seen = (e) => {
    let { left, right, top, bottom } = e.getBoundingClientRect();
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      if (s.overflowX !== 'visible') [left, right] = [Math.max(left, r.left), Math.min(right, r.right)];
      if (s.overflowY !== 'visible') [top, bottom] = [Math.max(top, r.top), Math.min(bottom, r.bottom)];
    }
    return { left, right, top, bottom };
  };
  const all = [...document.body.querySelectorAll('*')].filter((e) => !e.closest('script, style, noscript, .trap, template, svg *'));
  const texts = all.filter((e) => !e.closest('.sr, [aria-hidden=true], .rev') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && shown(e));

  // reading direction and structure
  if (document.documentElement.lang.slice(0, 2) !== lang) out.push(`language is ${document.documentElement.lang}`);
  if ((document.documentElement.dir === 'rtl') !== (lang !== 'en')) out.push(`direction is ${document.documentElement.dir}`);
  const heads = [...document.querySelectorAll('h1, h2, h3, h4, h5')].filter((h) => h.checkVisibility() && !h.closest('dialog'));
  if (heads.filter((h) => h.tagName === 'H1').length !== 1) out.push(`${heads.filter((h) => h.tagName === 'H1').length} main headings`);
  heads.reduce((was, h) => {
    const n = Number(h.tagName[1]);
    if (was && n > was + 1) out.push(`heading jumps from ${was} to ${n}: ${say(h)}`);
    return n;
  }, 0);
  const ids = {};
  document.querySelectorAll('[id]').forEach((e) => (ids[e.id] = (ids[e.id] ?? 0) + 1));
  Object.entries(ids).filter(([, n]) => n > 1).forEach(([k]) => out.push(`id used twice: ${k}`));

  // sideways scrolling
  if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} in ${W}`);
  texts.forEach((e) => {
    const s = seen(e);
    const r = e.getBoundingClientRect();
    if (s.right <= s.left || s.bottom <= s.top) return;
    // while the opening is one moving scene, parts of it wait outside the frame on purpose
    if (document.documentElement.dataset.motion === 'full' && e.closest('.stage')) return;
    // a strip that can be slid with a finger or the arrow keys may continue past the edge
    const strip = e.closest('[tabindex="0"]');
    if ((r.left < -1 || r.right > W + 1) && !(strip && getComputedStyle(strip).overflowX === 'auto')) out.push(`runs off the screen: ${say(e)}`);
    const range = document.createRange();
    range.selectNodeContents(e);
    const t = range.getBoundingClientRect();
    if (t.width > 0 && (t.left < s.left - 2 || t.right > s.right + 2) && !e.closest('.sr')) {
      const cut = [...(function* () { for (let p = e; p; p = p.parentElement) yield p; })()].find((p) => getComputedStyle(p).overflowX !== 'visible' && p !== document.body && p !== document.documentElement);
      if (cut && getComputedStyle(cut).overflowX !== 'auto') out.push(`text is cut off: ${say(e)}`);
      else if (!cut && (t.left < -1 || t.right > W + 1)) out.push(`text runs off the screen: ${say(e)}`);
    }
  });

  // words on top of other words
  const boxes = texts.filter((e) => !['fixed', 'sticky'].includes(getComputedStyle(e).position) && !e.closest('.head, .stage, dialog, video, .film-bar, .rev, canvas')).flatMap((e) => {
    const g = document.createRange();
    return [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => (g.selectNodeContents(n), [...g.getClientRects()].filter((r) => r.width > 2 && r.height > 6).map((r) => ({ e, r }))));
  });
  boxes.sort((a, b) => a.r.top - b.r.top);
  const seenPair = new Set();
  boxes.forEach((a, i) => {
    for (let k = i + 1; k < boxes.length && boxes[k].r.top < a.r.bottom; k++) {
      const b = boxes[k];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      // a font's box reaches well above and below the letters: compare the letters, a fifth in from each side
      const y = Math.min(a.r.bottom - a.r.height * 0.2, b.r.bottom - b.r.height * 0.2) - Math.max(a.r.top + a.r.height * 0.2, b.r.top + b.r.height * 0.2);
      // line boxes of Nastaliq are taller still: only a real overlap counts
      const lim = 1 + Math.min(a.r.height, b.r.height) * (lang === 'ur' ? 0.15 : 0);
      const key = say(a.e) + say(b.e);
      if (x > 4 && y > lim && !seenPair.has(key)) (seenPair.add(key), out.push(`words overlap: ${say(a.e)} and ${say(b.e)}`));
    }
  });

  // pictures
  [...document.images].filter((i) => shown(i) && i.currentSrc && i.complete && !i.naturalWidth).forEach((i) => out.push(`picture missing: ${i.currentSrc.replace(location.origin, '')}`));
  [...document.images].filter((i) => !i.hasAttribute('alt')).forEach((i) => out.push(`picture without a description: ${i.currentSrc}`));

  if (zoom === 1) {
    // contrast, on plain grounds (words over pictures are judged by eye)
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    cv.canvas.width = cv.canvas.height = 1;
    const rgba = (c) => {
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      return [...cv.getImageData(0, 0, 1, 1).data];
    };
    const memo = new Map();
    const col = (c) => memo.get(c) ?? (memo.set(c, rgba(c)), memo.get(c));
    const L = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const OVER = '.stage, .film, .mach-view, .care-fig, .pick-view, .fields-pic, .fin, .rev';
    texts.filter((e) => !e.closest(OVER) && !e.closest('[aria-disabled=true], :disabled')).forEach((e) => {
      const s = getComputedStyle(e);
      // the care section paints its ground with a full-width layer behind the drawing
      const fig = e.closest('.care')?.querySelector('.care-fig')?.getBoundingClientRect();
      const under = fig && e.getBoundingClientRect().top > fig.top + fig.height * 0.505;
      let bg = under ? col(getComputedStyle(document.documentElement).getPropertyValue('--moss').trim()) : null;
      for (let p = e; p && !(bg && p.matches('.care')); p = p.parentElement) {
        const c = col(getComputedStyle(p).backgroundColor);
        if (c[3] > 250) { bg = c; break; }
      }
      const a = L(col(s.color).slice(0, 3));
      const b = L((bg ?? [255, 255, 255]).slice(0, 3));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const px = parseFloat(s.fontSize);
      const need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
      if (ratio < need - 0.02) out.push(`contrast ${ratio.toFixed(1)}: ${say(e)}`);
    });

    // things to press
    all.filter((e) => e.matches('a[href], button, input:not([type=hidden]), select, textarea, summary') && shown(e)).forEach((e) => {
      const own = e.matches('input') && e.closest('label') ? e.closest('label') : e;
      const r = own.getBoundingClientRect();
      const inline = e.matches('a, button.link') && e.closest('p, dd, li, label')?.innerText.trim().length > e.innerText.trim().length + 3;
      if (!inline && (r.width < 24 || r.height < 24)) out.push(`small target ${Math.round(r.width)}x${Math.round(r.height)}: ${say(e)}`);
      const name = e.getAttribute('aria-label') || e.innerText?.trim() || e.closest('label')?.innerText.trim() || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.innerText) || e.getAttribute('title') || e.querySelector?.('img[alt]:not([alt=""])')?.alt;
      if (!name) out.push(`control without a name: ${say(e)} ${e.outerHTML.slice(0, 80)}`);
    });
  }
  return [...new Set(out)].map((x) => `${x}`);
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--mute-audio', '--no-first-run', '--use-angle=metal'] });
const jobs = langs.split(',').flatMap((lang) => ROUTES.filter((r) => (only === 'home' ? r === '' : r.includes(only))).map((route) => ({ lang, route })));
const t0 = Date.now();
let checks = 0;
const found = new Map();
async function worker() {
  for (let j; (j = jobs.shift()); ) {
    // one clean profile for each address; the widths share it, so pictures load once
    const ctx = await browser.createBrowserContext();
    for (const w of widths.split(',').map(Number)) {
      const p = await ctx.newPage();
      const logs = [];
      p.on('pageerror', (e) => logs.push(`script error: ${String(e).slice(0, 140)}`));
      p.on('response', (r) => r.status() >= 400 && !(j.route === 'no-such-page' && r.url().includes('no-such-page')) && logs.push(`${r.status()} ${r.url().replace(BASE, '')}`));
      await p.setViewport({ width: w, height: HEIGHT[w] ?? 900, hasTouch: w < 900, isMobile: w < 900 });
      if (FONT !== 16) await (await p.createCDPSession()).send('Page.setFontSizes', { fontSizes: { standard: FONT, fixed: FONT * 0.8125 } });
      if (process.env.CALM) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      // the browser's guess about the network depends on how busy this computer is
      await p.evaluateOnNewDocument(() => Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ effectiveType: '4g', saveData: false }), configurable: true }));
      if (j.route === 'list#full') await p.evaluateOnNewDocument((s) => localStorage.setItem('mt-shop-1', JSON.stringify(s)), FULL);
      const url = `${BASE}/${j.lang}${j.route ? `/${j.route.split('#')[0]}` : ''}`;
      try {
        const r = await p.goto(url, { waitUntil: 'load', timeout: 45000 });
        if (![j.route === 'no-such-page' ? 404 : 200, 304].includes(r.status())) logs.push(`status ${r.status()}`);
        await p.waitForFunction(() => document.querySelector('.head')?.style.getPropertyValue('--pg'), { timeout: 15000 }).catch(() => logs.push('the page did not start'));
        await p.evaluate(async (zoom) => {
          await document.fonts.ready;
          document.querySelectorAll('details').forEach((d) => (d.open = true));
          document.querySelectorAll('img[loading=lazy]').forEach((i) => (i.loading = 'eager'));
          if (zoom > 1) {
            const list = [...document.body.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)]; });
            list.forEach(([e, f, l]) => { e.style.setProperty('font-size', `${f * zoom}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * zoom}px`, 'important'); });
            dispatchEvent(new Event('resize'));
          }
          await Promise.race([Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 6000))]);
          // a picture the browser gave up on because the page was still being arranged gets one more try
          await Promise.all([...document.images].filter((i) => i.currentSrc && i.complete && !i.naturalWidth).map((i) => new Promise((r) => { const s = i.src; i.onload = i.onerror = r; i.src = ''; i.src = s; setTimeout(r, 3000); })));
          await new Promise((r) => setTimeout(r, 120));
        }, TEXT);
        logs.push(...(await p.evaluate(inspect, { lang: j.lang, route: j.route, zoom: TEXT * (FONT / 16) })));
      } catch (e) {
        logs.push(`failed: ${String(e.message).split('\n')[0]}`);
      }
      checks++;
      for (const l of new Set(logs)) {
        const key = `${l}`;
        if (!found.has(key)) found.set(key, []);
        found.get(key).push(`${j.lang}/${j.route} ${w}`);
      }
      await p.close();
    }
    await ctx.close();
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS) || 5 }, worker));
await browser.close();
for (const [k, where] of [...found].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(where.length).padStart(3)}x  ${k}\n        ${where.slice(0, 4).join(', ')}${where.length > 4 ? ` and ${where.length - 4} more` : ''}`);
console.log(`\n${checks} page views checked in ${((Date.now() - t0) / 1000).toFixed(0)}s, ${found.size} kinds of problem`);
process.exit(found.size ? 1 : 0);
