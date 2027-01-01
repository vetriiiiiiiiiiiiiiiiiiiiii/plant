/**
 * Acceptance tests from the brief, run in a real browser against a running site.
 *
 *   npm run dev            (or npm run build && npm start)
 *   npm run test:journeys  [name filter]
 *
 * Uses the Chrome that is already installed. Set BASE or CHROME to change either.
 * Every journey gets its own clean profile. Enquiries go to the site under test, so
 * never point this at the live shop.
 */
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:3100';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const filter = (process.argv[2] || '').toLowerCase();
// every run pretends to come from its own part of the network, so runs side by side never share the flood limit
const NET = `10.${1 + (process.pid % 250)}.${Math.floor(Math.random() * 250)}`;
const tests = [];
const test = (name, fn, o = {}) => name.toLowerCase().includes(filter) && tests.push({ name, fn, o });
const ok = (c, msg) => {
  if (!c) throw new Error(msg);
};
const same = (a, b, msg) => ok(a === b, `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

/** Small helpers bound to one page. */
function hands(p) {
  const h = {
    go: async (path) => {
      await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
      // the header writes this once the page answers to clicks
      await p.waitForFunction(() => document.querySelector('.head')?.style.getPropertyValue('--pg'), { timeout: 20000 });
      await wait(120);
    },
    /** Click the visible control whose text is, or contains, `t`. */
    click: async (t, within = 'body') => {
      const el = await p.waitForFunction(
        (t, within) => {
          const all = [...document.querySelectorAll(`${within} :is(a, button, label, summary)`)].filter((e) => e.checkVisibility?.() && e.getClientRects().length);
          const text = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
          return all.find((e) => text(e) === t || e.getAttribute('aria-label') === t) || all.find((e) => text(e).startsWith(t));
        },
        { timeout: 9000 },
        t,
        within,
      ).catch(() => null);
      ok(el, `nothing to click called "${t}" in ${within}`);
      await h.press(el.asElement());
    },
    press: async (el) => {
      const e = typeof el === 'string' ? await p.waitForSelector(el, { timeout: 9000 }) : await el;
      // like a person: bring it into view, wait until nothing covers it, then click it
      await e.evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const free = await p.waitForFunction(
        (x) => {
          const r = x.getClientRects()[0];
          if (!r) return false;
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return !!hit && (x.contains(hit) || hit.closest('label')?.contains(x) || hit.contains(x) && getComputedStyle(x).pointerEvents === 'none');
        },
        { timeout: 4000 },
        e,
      ).catch(() => null);
      ok(free, `something covers ${await e.evaluate((x) => (x.innerText || x.getAttribute('aria-label') || x.name || x.tagName).slice(0, 40))}`);
      await e.click();
      await wait(90);
    },
    fill: async (name, value, form = 'form') => {
      const e = await p.waitForSelector(`${form} [name="${name}"]`, { timeout: 5000 });
      const tag = await e.evaluate((x) => (x.closest('details')?.setAttribute('open', ''), x.tagName + (x.type ?? '')));
      if (tag.startsWith('SELECT')) await e.select(value);
      else if (tag === 'INPUTdate')
        await e.evaluate((x, v) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(x, v);
          x.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
      else if (tag === 'INPUTradio') await h.press(await p.$(`${form} [name="${name}"][value="${value}"]`));
      else {
        await e.click({ count: 3 });
        await e.type(value);
      }
    },
    agree: () => h.press('form [name="consent"]'),
    text: (s) => p.$eval(s, (e) => e.innerText.replace(/\s+/g, ' ').trim()),
    has: (s) => p.$(s).then(Boolean),
    until: (fn, msg, ...a) => p.waitForFunction(fn, { timeout: 9000 }, ...a).catch(() => ok(false, msg)),
    count: () => p.$eval('.head-count', (e) => Number(e.dataset.n)),
    /** Choose a plant for a position of the chooser on this page. */
    plant: async (position, crop) => {
      await h.press((await p.$$('.pick-where .plan-at'))[position - 1]);
      await h.press((await p.waitForSelector(`.pick-crops input[value="${crop}"]`)).evaluateHandle((x) => x.closest('label')).then((x) => x.asElement()));
    },
    chosen: () => p.$eval('.sum dd', (e) => e.innerText.replace(/\s+/g, ' ').trim()),
    world: (sel) => p.$eval(sel, (e) => e.__world?.state ?? null),
    at: async (path) => {
      await p.waitForFunction((x) => location.pathname === x, { timeout: 15000 }, path).catch(async () => ok(false, `expected ${path}, at ${await p.evaluate(() => location.pathname)}`));
      await wait(250);
    },
    fails: (mode) => p.evaluate((m) => (window.__mtSimulate = m), mode),
    sent: async () => {
      await h.until(() => document.querySelector('.sent .ref')?.textContent.length > 5, 'no confirmation with a reference');
      return h.text('.sent .ref');
    },
  };
  return h;
}

/* ---------------------------------------------------------------- the desk product */
test('C03: choose and add without entering the C08', async (p, h, seen) => {
  await h.go('/en');
  await h.click('Look at the C03');
  await h.at('/en/c03');
  const box = () => p.$eval('.pick-view', (e) => { const r = e.getBoundingClientRect(); return [r.width, r.height, r.left].map(Math.round).join(); });
  const before = await box();
  await h.plant(1, 'mint');
  await h.plant(2, 'tomato');
  same(await h.chosen(), 'Mint 1, Peppers 1, Cherry tomatoes 1', 'the choice');
  same(await box(), before, 'the product moved while choices changed');
  same(await h.text('.pick-panel .code'), 'C03-WH', 'product code');
  ok((await p.$eval('.pick-view', (e) => e.getAttribute('aria-label'))).includes('Mint'), 'the picture description did not follow the choice');
  ok(/On request/.test(await h.text('.pick-buy')), 'no total or price state');
  await h.click('Add to my list', '.pick-buy');
  same(await h.count(), 1, 'list count');
  await h.press('.done-line a');
  await h.at('/en/list');
  ok(/C03/.test(await h.text('.list-items')) && /Mint 1, Peppers 1, Cherry tomatoes 1/.test(await h.text('.list-items')), 'the list lost the choice');
  ok(!seen.some((u) => /\/(c08|compare)/.test(u)), 'the journey went through the C08');
});

test('C03: an unconfirmed plant says so and cannot be chosen', async (p, h) => {
  await h.go('/en/c03');
  for (const k of ['lettuce', 'red']) ok(await p.$eval(`.pick-crops input[value="${k}"]`, (e) => e.disabled && /Not confirmed for the C03/.test(e.closest('label').innerText)), `${k} is offered for the C03`);
  await h.click('Leave it open', '.pick-panel');
  same(await h.chosen(), 'Peppers 2', 'leaving a position open');
  await h.click('Herbs', '.presets');
  same(await h.chosen(), 'Basil 2, Mint 1', 'a ready mix');
  await h.click('Add to my list', '.pick-buy');
  same(await h.count(), 1, 'list count');
  // nothing that costs extra was added along the way
  await h.go('/en/list');
  same(await p.$$eval('.list-items > li', (e) => e.length), 1, 'things on the list');
});

/* ---------------------------------------------------------------- order and repeat */
for (const lang of ['en', 'ar', 'ur'])
  test(`A visitor from Dubai (${lang}) can send a request and reads that delivery is not settled`, async (p, h) => {
    await h.go(`/${lang}/supplies/pods`);
    await h.press('#POD-BASIL .item-buy .btn');
    await h.go(`/${lang}/list`);
    await h.fill('name', 'Test Person');
    await h.fill('contact', '+971 50 000 0000');
    same(await p.$$eval('form [name="region"] optgroup', (e) => e.map((g) => g.children.length).join()), '11,7', 'places in the list');
    same(await p.$eval('.f-note', (e) => e.textContent), '', 'note before choosing');
    await h.fill('region', 'dubai');
    await h.until(() => document.querySelector('.f-note')?.textContent.length > 40, 'nothing is said about delivery to the UAE');
    await h.fill('city', 'Dubai');
    await h.agree();
    await h.press('form .btn[type=submit]');
    await h.sent();
  }, { w: lang === 'en' ? 1440 : 390 });

test('Order request: errors, confirmation, then the same order again', async (p, h) => {
  await h.go('/en/supplies/pods');
  await h.press('#POD-BASIL .item-buy .btn');
  await h.press('#POD-BASIL .item-buy .btn').catch(() => {});
  await h.go('/en/list');
  await h.press('form .btn[type=submit]');
  await h.until(() => document.querySelectorAll('form .err').length >= 2, 'an empty request was accepted');
  ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-invalid') === 'true'), 'focus did not move to the first problem');
  await h.fill('name', 'Test Person');
  await h.fill('contact', '+968 9000 0000');
  for (const [n, v] of [['region', 'muscat'], ['city', 'Muttrah']]) if (await h.has(`form [name="${n}"]`)) await h.fill(n, v);
  await h.agree();
  await h.press('form .btn[type=submit]');
  await h.sent();
  same(await h.count(), 0, 'the list should be empty after sending');
  await h.go('/en/supplies');
  ok(await h.has('.again'), 'no way to repeat the order');
  await h.press('.again .btn');
  await wait(200);
  ok((await h.count()) >= 1, 'repeat order added nothing');
  ok(await p.evaluate(() => window.mtEvents?.some((e) => e.name === 'repeat_order')), 'the repeat order was not announced for measuring');
});

for (const lang of ['ar', 'ur'])
  test(`C03 in ${lang}: choose, add, send the request`, async (p, h) => {
    const own = (t) => /[\u0600-\u06ff]/.test(t);
    await h.go(`/${lang}/c03`);
    await h.plant(3, 'mint');
    ok(/ 1/.test(await h.chosen()) && own(await h.chosen()), `the choice is not in this language: ${await h.chosen()}`);
    ok(own(await p.$eval('.pick-view', (e) => e.getAttribute('aria-label'))), 'the picture is not described in this language');
    await h.press('.pick-buy .btn');
    same(await h.count(), 1, 'list count');
    await h.go(`/${lang}/list`);
    ok(own(await h.text('.list-items')), 'the list is not in this language');
    await h.press('form .btn[type=submit]');
    await h.until(() => document.querySelectorAll('form .err').length >= 2, 'an empty request was accepted');
    ok(own(await h.text('form .err')), 'the message is not in this language');
    await h.fill('name', 'Test Person');
    await h.fill('contact', '+968 9000 0000');
    for (const [n, v] of [['region', 'muscat'], ['city', 'Muttrah']]) if (await h.has(`form [name="${n}"]`)) await h.fill(n, v);
    await h.agree();
    await h.press('form .btn[type=submit]');
    await h.sent();
    ok(own(await h.text('.sent')), 'the confirmation is not in this language');
    same(await h.count(), 0, 'the list should be empty after sending');
  });

/* ---------------------------------------------------------------- gifts */
test('Gift: contents shown, note kept; company quotation fails, then succeeds', async (p, h) => {
  await h.go('/en/gifting');
  ok((await p.$$eval('.side-l .lines li', (e) => e.length)) >= 4, 'the contents are not listed');
  await h.plant(1, 'basil');
  await h.click('Add to my list', '.pick-buy');
  await h.fails('fail');
  await h.press('#company .btn[type=submit]');
  await h.until(() => document.querySelectorAll('#company .err').length >= 5, 'an empty quotation was accepted');
  await h.fill('name', 'Test Buyer', '#company form');
  await h.fill('contact', '90000000', '#company form');
  await h.fill('model', 'c03', '#company form');
  await h.fill('quantity', '40', '#company form');
  await h.fill('city', 'Sohar', '#company form');
  await h.fill('date', inDays(40), '#company form');
  await h.press('#company [name="consent"]');
  await h.press('#company .btn[type=submit]');
  await h.until(() => { const a = document.querySelector('#company .form-alert'); return a && !a.hidden && a.innerText.length > 10; }, 'a failure showed no message');
  ok(!(await h.has('#company .sent')), 'success was shown after a failure');
  same(await p.$eval('#company [name=quantity]', (e) => e.value), '40', 'answers were lost after the failure');
  await h.fails('');
  await h.press('#company .btn[type=submit]');
  await h.sent();
  await h.go('/en/list');
  ok(await p.$eval('.list-gift input', (e) => e.checked), 'the gift choice was lost');
  await p.type('.list-gift textarea', 'Good luck in the new office');
  await wait(150);
  await p.reload({ waitUntil: 'networkidle0' });
  same(await p.$eval('.list-gift textarea', (e) => e.value), 'Good luck in the new office', 'the gift note was not kept');
});

/* ---------------------------------------------------------------- C03 or C08 */
test('Which one: two questions, one reasoned answer, or neither', async (p, h) => {
  await h.go('/en/compare');
  for (const [where, what, want] of [
    ['On a desk in the office', 'Peppers or cherry tomatoes', 'C03'],
    ['In a small home', 'Herbs for cooking', 'C03'],
    ['On a counter in a family home', 'Salad leaves', 'C08'],
    ['On a desk in the office', 'Salad leaves', 'C08'],
    ['On a balcony or outdoors', 'Herbs for cooking', null],
  ]) {
    await h.click(where, '.finder');
    await h.click(what, '.finder');
    const a = await h.text('.answer');
    if (want) ok((await h.text('.answer .btn')) === want, `${where} + ${what}: ${a}`);
    else ok(/Neither/.test(a) && (await p.$eval('.answer .btn', (e) => e.href.includes('/contact'))), `${where} + ${what} should fit neither: ${a}`);
  }
  const table = await h.text('.versus');
  ok(/120 mm wide/.test(table) && /Not confirmed yet/.test(table), 'known and unknown measurements are not told apart');
});

test('C08: eight positions, two colours, one plant everywhere', async (p, h) => {
  await h.go('/en/c08');
  same((await p.$$('.pick-where .plan-at')).length, 8, 'positions');
  await h.plant(8, 'basil');
  await h.click('Same plant everywhere', '.pick-panel');
  same(await h.chosen(), 'Basil 8. White', 'one plant everywhere');
  await h.click('Black', '.pick-panel');
  same(await h.text('.pick-panel .code'), 'C08-BK', 'code of the black one');
  await h.click('Add to my list', '.pick-buy');
  await h.go('/en/list');
  ok(/Black/.test(await h.text('.list-items')) && /Basil 8/.test(await h.text('.list-items')), 'the list lost colour or plants');
});

test('Homepage to the C08: a ready-made choice comes along', async (p, h) => {
  await h.go('/en');
  await h.press('.mixes li:nth-child(2) a');
  await h.at('/en/c08');
  await h.until(() => /Green lettuce\s4, Red lettuce\s4/.test(document.querySelector('.sum dd')?.textContent ?? ''), 'the plants did not come along');
  await h.go('/en/c03');
  same(await h.chosen(), 'Peppers 3', 'the choice for the C03 changed too');
});

test('Chooser: the product stays in view while the choices scroll', async (p, h) => {
  for (const [w, height] of [[1024, 768], [1280, 640], [1440, 900], [390, 844]]) {
    await p.setViewport({ width: w, height, isMobile: w < 700, hasTouch: w < 700 });
    for (const path of ['/ur/c08', '/en/c03']) {
      await h.go(path);
      for (const sel of ['.pick-where', '.pick-crops', '.presets', '.sum']) {
        const r = await p.evaluate((sel) => {
          document.querySelector(sel).scrollIntoView({ block: 'end', behavior: 'instant' });
          const v = document.querySelector('.pick-view').getBoundingClientRect(), t = document.querySelector(sel).getBoundingClientRect();
          return { seen: Math.min(v.bottom, innerHeight) - Math.max(v.top, 0), under: v.right > t.left + 1 && v.left < t.right - 1 ? v.bottom - t.bottom : -1 };
        }, sel);
        ok(r.seen > height * 0.38, `${path} at ${w}x${height}, ${sel}: only ${Math.round(r.seen)}px of the product are in view`);
        ok(r.under < 0, `${path} at ${w}x${height}: ${sel} is hidden behind the picture`);
      }
    }
  }
});

test('From the C08 to the C03: keeps what fits and flags the rest', async (p, h) => {
  await h.go('/en/c08');
  await h.plant(1, 'chili');
  await h.click('C03', '.pick-panel');
  await h.at('/en/c03');
  const note = await h.text('.moved');
  ok(/Red lettuce 1: not confirmed for the C03/.test(note) && /Green lettuce 1: not confirmed for the C03/.test(note), `lettuces should be flagged: ${note}`);
  ok(/more than the C03 has room for/.test(note), `the surplus should be named: ${note}`);
  same(await h.chosen(), 'Basil 1, Peppers 1, Cherry tomatoes 1', 'what is left for three positions');
  await h.click('Got it', '.moved');
  ok(!(await h.has('.moved')), 'the note cannot be closed');
});

/* ---------------------------------------------------------------- moving scenes */
test('Moving scenes: they follow the choice, tell the growing story, and can be stopped', async (p, h) => {
  await h.go('/en/c03');
  if (process.env.CALM) {
    // a visitor who asked for calm gets the same story in still pictures, and no buttons without a use
    const shown = (box, file) => h.until((box, file) => [...document.querySelectorAll(`${box} img`)].find((e) => e.checkVisibility())?.currentSrc.includes(file), `the picture ${file} is not shown`, box, file);
    await shown('.pick-view', 'c03-chili');
    for (const i of [1, 2, 3]) await h.plant(i, 'mint');
    await shown('.pick-view', 'c03-mint');
    ok(!(await p.evaluate(() => [...document.querySelectorAll('.pick-look')].some((e) => e.checkVisibility()))), 'buttons for a moving view are shown');
    await h.go('/en');
    await p.$eval('#grow', (e) => e.scrollIntoView({ behavior: 'instant' }));
    await h.press('.grow-steps li:nth-child(2) button');
    await shown('.grow-view', 'grow-2');
    await wait(1200);
    ok(!(await p.evaluate(() => [...document.querySelectorAll('[data-live]')].length)), 'a scene moves although calm was asked for');
    return;
  }
  await h.until(() => document.querySelector('.pick-view')?.dataset.live !== undefined, 'the 3D view did not start');
  await h.plant(1, 'mint');
  await h.until(() => document.querySelector('.pick-view').__world.e.meshes['mint/mint'], 'the chosen plant was not fetched');
  await h.click('In the evening', '.pick-look');
  await h.until(() => document.querySelector('.pick-view').__world.e.on > 0.9, 'the lamp did not come on');
  await h.press('.pick-view .w3-pause');
  await wait(5600);
  const a = await h.world('.pick-view');
  await wait(400);
  same((await h.world('.pick-view')).t, a.t, 'the scene moves although it was stopped');
  // while the live view takes over, picture or live view must cover the wall at every moment
  await p.evaluateOnNewDocument(() => {
    let low = 1, since = 0;
    const look = () => {
      const e = document.querySelector('.w3-home');
      if (e?.dataset.live !== undefined) {
        since ||= performance.now();
        const of = (x) => (x ? Number(getComputedStyle(x).opacity) : 0);
        const pic = [...e.querySelectorAll('.w3-one .w3-pic picture')].find((x) => x.checkVisibility());
        low = Math.min(low, 1 - (1 - of(pic)) * (1 - of(e.querySelector('canvas'))));
      }
      window.__cover = { low, done: since > 0 && performance.now() - since > 800 };
      if (!window.__cover.done) requestAnimationFrame(look);
    };
    look();
  });
  await h.go('/en');
  await h.until(() => document.querySelector('.w3-home')?.dataset.live !== undefined, 'the opening did not start');
  await h.until(() => window.__cover?.done, 'the change to the live view was not seen');
  const cover = await p.evaluate(() => window.__cover.low);
  ok(cover > 0.97, `the opening blinks when the live view takes over (${Math.round(cover * 100)}% covered)`);
  for (const [at, scene] of [[0.2, '2'], [0.38, '3'], [0.56, '4'], [0.74, '5'], [1, '6']]) {
    await p.evaluate((at) => { const e = document.querySelector('.w3-home'); scrollTo({ top: (e.offsetHeight - innerHeight) * at, behavior: 'instant' }); }, at);
    await h.until((s) => document.querySelector('.w3-home').dataset.scene === s, `scene ${scene} did not come`, scene);
  }
  await h.until(() => document.querySelector('.w3-home').__world.e.heads.c08, 'the C08 was not fetched on the way');
  await wait(500);
  same(await p.evaluate(() => [...document.querySelectorAll('.w3-home h2')].filter((e) => e.checkVisibility({ visibilityProperty: true })).length), 1, 'headlines shown at the end of the ride');
  // from the parts in the air straight to the end: everything has to be back in its place
  for (const at of [0.2, 0.44, 0.74]) { await p.evaluate((at) => { const e = document.querySelector('.w3-home'); scrollTo({ top: (e.offsetHeight - innerHeight) * at, behavior: 'instant' }); }, at); await wait(350); }
  await wait(1200);
  const high = await p.evaluate(() => { const e = document.querySelector('.w3-home').__world.e; return Math.max(...e.parts.filter((x) => x.mesh === e.meshes['parts/basket']).map((x) => x.at[1])); });
  ok(high < 0.11, `a basket hangs in the air (${high.toFixed(3)} m)`);
  ok(await p.evaluate(() => document.querySelector('.w3-ride').__world === undefined), 'the field is fetched long before anybody comes near it');
  await p.$eval('.w3-ride', (e) => e.scrollIntoView({ behavior: 'instant' }));
  await h.until(() => document.querySelector('.w3-ride')?.dataset.live !== undefined, 'the flight over the field did not start');
  await p.$eval('#grow', (e) => e.scrollIntoView({ behavior: 'instant' }));
  await h.until(() => document.querySelector('.grow-view')?.dataset.live !== undefined, 'the growing story did not start');
  await h.press('.grow-steps li:nth-child(2) button');
  await h.until(() => document.querySelector('.grow-view').__world.e.parts.some((x) => x.open > 0.8 && x.show), 'the basket was not lifted');
  ok((await p.$eval('.grow-view', (e) => e.getAttribute('aria-label'))).startsWith('Take root'), 'the scene is not described');
});

test('Memory: far scenes are given back, and return as they were left', async (p, h) => {
  await h.go('/en');
  if (process.env.CALM) return;
  const to = (s) => p.$eval(s, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const lives = () => p.evaluate(() => document.querySelectorAll('[data-live]').length);
  await to('.pick-view');
  await h.until(() => document.querySelector('.pick-view').dataset.live !== undefined, 'the chooser did not start');
  for (const i of [1, 2, 3]) await h.plant(i, 'mint');
  await h.press('.pick-view .w3-pause');
  await to('footer');
  await h.until(() => document.querySelector('.pick-view').dataset.live === undefined, 'the chooser still holds its memory');
  same(await p.$eval('.pick-view canvas', (e) => e.width), 1, 'the drawing surface that is left');
  ok((await lives()) <= 1, `${await lives()} scenes are alive at the end of the page`);
  await to('.pick-view');
  await h.until(() => document.querySelector('.pick-view').dataset.live !== undefined, 'the chooser did not come back');
  await h.until(() => { const e = document.querySelector('.pick-view').__world.e; return e.parts.filter((x) => x.show && x.mesh === e.meshes['mint/mint']).length === 3; }, 'the chosen plants did not come back');
  ok(/Go|Start|Continue|Play/i.test(await p.$eval('.pick-view .w3-pause', (e) => e.getAttribute('aria-label'))), 'the pause was forgotten');
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await h.until(() => document.querySelector('.w3-home').dataset.live !== undefined, 'the opening did not come back');
  same(await p.evaluate(() => document.querySelector('.w3-home').dataset.plain), undefined, 'fallback to still pictures');
});

for (const [label, w] of [['desktop', 1440], ['phone', 390]])
  test(`From page to page on a ${label}: the water rises, choices and links keep working`, async (p, h) => {
    await p.evaluateOnNewDocument(() => {
      const real = document.startViewTransition?.bind(document);
      window.__ways = [];
      if (real) document.startViewTransition = (f) => { const t = real(f); t.ready.then(() => window.__ways.push('ok'), (e) => window.__ways.push(String(e))); return t; };
    });
    await h.go('/en');
    if (w < 1000) same(await p.evaluate(() => document.documentElement.scrollWidth), w, 'width of the page');
    await h.until(() => document.querySelector('.w3-home')?.dataset.live !== undefined || document.documentElement.dataset.motion !== 'full', 'the opening did not start');
    await p.bringToFront();
    await h.press('.w3-one .btn');
    await h.at('/en/c03');
    await wait(1600);
    const ways = await p.evaluate(() => window.__ways);
    same(ways.join(), process.env.CALM ? '' : 'ok', 'the change of page');
    same(await p.evaluate(() => Math.round(scrollY)), 0, 'the new page starts at its top');
    if (!process.env.CALM) await h.until(() => document.querySelector('.pick-view')?.dataset.live !== undefined, 'the next scene did not start');
    await p.goBack();
    await h.at('/en');
    // a place on the same page is no journey
    await h.press('#real a, .w3-one .acts .link').catch(() => {});
    same((await p.evaluate(() => window.__ways)).length, process.env.CALM ? 0 : 1, 'number of changes');
  }, { w });

/* -------------------------------------------------------------- front page */
test('The bare address opens in Arabic for everybody, and a chosen language is remembered', async (p, h) => {
  await p.setExtraHTTPHeaders({ 'accept-language': 'en-GB,en' });
  await h.go('/');
  await h.at('/ar/welcome');
  same(await p.evaluate(() => document.documentElement.dir), 'rtl', 'direction');
  await h.click('English', '.langs');
  await h.at('/en/welcome');
  await h.go('/');
  await h.at('/en/welcome');
}, { w: 1440 });
for (const [lang, w] of [['en', 1440], ['ar', 390], ['ur', 390]])
  test(`Front page in ${lang}: every way on works`, async (p, h) => {
    await h.go(`/${lang}/welcome`);
    const to = await p.$$eval('.wel a[href]', (e) => e.map((x) => x.getAttribute('href')));
    for (const t of ['', '/c03', '/c08', '/farms', '/gifting', '/gifting#company', '/supplies', '#how']) ok(to.includes(t[0] === '#' ? t : `/${lang}${t}`), `no way to ${t || 'the homepage'}: ${to}`);
    same(await p.$$eval('.wel-steps li', (e) => e.length), 4, 'steps of growing');
    ok(!/Arabic word/.test(await h.text('.wel')), 'the name is explained to people who know the word');
    await h.press('.wel .wel-btn');
    await h.at(`/${lang}`);
    await h.go(`/${lang}/welcome`);
    await h.press('.wel-ways li:nth-child(2) a');
    await h.at(`/${lang}/c08`);
  }, { w });

for (const [lang, w] of [['ar', 1440], ['en', 390]])
  test(`Front page ride in ${lang} at ${w}: four chapters, letters in place, one set of words at a time`, async (p, h) => {
    await h.go(`/${lang}/welcome`);
    if (process.env.CALM) { same(await p.$$eval('.w3-wel .w3-text', (e) => e.filter((x) => x.checkVisibility()).length), 4, 'chapters without motion'); return; }
    await h.until(() => document.querySelector('.w3-wel')?.dataset.live !== undefined, 'the room did not come alive');
    for (const [at, scene] of [[0.3, '2'], [0.55, '3'], [0.78, '4'], [0, '1']]) {
      await p.evaluate((at) => { const e = document.querySelector('.w3-wel'); scrollTo({ top: (e.offsetHeight - innerHeight) * at, behavior: 'instant' }); }, at);
      await h.until((s) => document.querySelector('.w3-wel').dataset.scene === s, `chapter ${scene} did not come`, scene);
      await wait(700);
      same(await p.$$eval('.w3-wel .w3-copy', (e) => e.filter((x) => x.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length), 1, `texts shown in chapter ${scene}`);
      if (scene === '4') same(await p.evaluate(() => { const e = document.querySelector('.w3-wel').__world.e; const set = new Set(Object.entries(e.meshes).filter(([k]) => k.startsWith('mazraa/')).map(([, m]) => m)); return e.parts.filter((x) => set.has(x.mesh) && x.show && x.size > 0.99 && Math.abs(x.turn) < 0.02).length; }), 5, 'pieces of the word in place');
      if (scene === '3') { const g = await p.evaluate(() => { const e = document.querySelector('.w3-wel').__world.e; return { water: e.parts.find((x) => x.kind === 'stream').grow, plants: e.parts.filter((x) => x.kind === 'plant' && !x.on && x.show && x.grow > 0.8).length }; }); ok(g.water > 0.3 && g.plants >= 5, `the water has not made anything grow: ${JSON.stringify(g)}`); }
    }
  }, { w });

for (const [lang, w] of [['ar', 1440], ['ar', 390]])
  test(`Star gate at ${w}: closed, half open, then the field fills the screen with its words`, async (p, h) => {
    await h.go(`/${lang}/welcome`);
    if (process.env.CALM) { ok(await p.$eval('.wel-gate', (e) => !e.hasAttribute('data-gate') && e.querySelector('.w3-text').checkVisibility()), 'the field is not simply the next picture'); return; }
    await h.until(() => document.querySelector('.w3-wel')?.dataset.live !== undefined, 'the room did not come alive');
    const to = (k) => p.evaluate((k) => { const e = document.querySelector('.wel-gate'); scrollTo({ top: e.getBoundingClientRect().top + scrollY + innerHeight * k, behavior: 'instant' }); }, k);
    const cut = () => p.$eval('.wel-gate .w3-pin', (e) => e.style.clipPath), words = () => p.$eval('.wel-gate .w3-text', (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    await to(0.45); await h.until(() => document.querySelector('.wel-gate .w3').dataset.live !== undefined, 'the field did not come alive'); await wait(300);
    ok(/^polygon/.test(await cut()) && !(await words()), 'the star is not half open, or the words are there too early');
    await to(1.3); await wait(900);
    ok(!(await cut()) && (await words()), 'the field does not fill the screen');
  }, { w });

/* ---------------------------------------------------------------- supplies */
// the layout check only sees closed panels, so this one opens them
for (const [lang, w] of [['en', 1440], ['ur', 1024], ['ar', 768], ['en', 390], ['ur', 360]])
  test(`Supplies panel in ${lang} at ${w}: pictures stay in their frames, words stay clear`, async (p, h) => {
    await h.go(`/${lang}/supplies`);
    await p.evaluate(() => [...document.querySelectorAll('.head-supplies, .head-nav button')].find((e) => e.checkVisibility()).click());
    await h.until(() => document.querySelector('.shelf[open]') && [...document.querySelectorAll('.shelf img')].every((i) => i.complete && i.naturalWidth), 'the panel or its pictures did not appear');
    const wrong = await p.evaluate(() => {
      const box = (e) => e.getBoundingClientRect(), out = [], d = document.querySelector('.shelf');
      if (d.scrollWidth > d.clientWidth) out.push('the panel scrolls sideways');
      const all = [...d.querySelectorAll('li a')];
      if (all.length !== 6) out.push(`${all.length} links instead of 6`);
      for (const a of all) {
        const name = a.innerText.split('\n')[0], A = box(a), P = box(a.querySelector('picture'));
        if (getComputedStyle(a.querySelector('picture')).overflow !== 'hidden') out.push(`${name}: the picture is not held by its frame`);
        if (P.left < A.left - 1 || P.right > A.right + 1 || P.top < A.top - 1 || P.bottom > A.bottom + 1) out.push(`${name}: the picture leaves its card`);
        for (const t of a.querySelectorAll('b, span')) {
          const T = box(t);
          if (T.left < P.right - 1 && T.right > P.left + 1 && T.top < P.bottom - 1 && T.bottom > P.top + 1) out.push(`${name}: words on the picture`);
          if (t.scrollWidth > t.clientWidth + 1) out.push(`${name}: words cut off`);
        }
      }
      return out;
    });
    ok(!wrong.length, wrong.join('; '));
  }, { w });
for (const [label, w] of [['desktop', 1440], ['phone', 390]])
  test(`Returning owner on a ${label}: from any page to the right pod`, async (p, h) => {
    await h.go('/en/about');
    await h.click(w > 1000 ? 'Pods, plant food & seeds' : 'Supplies', '.head');
    await h.until(() => document.querySelector('dialog[open]'), 'the supplies panel did not open');
    const panel = await h.text('dialog[open]');
    for (const t of ['Pods', 'Plant food', 'Seeds', 'Baskets and domes', 'C03', 'C08']) ok(panel.includes(t), `${t} is not in the supplies panel`);
    await h.click('C03', 'dialog[open]');
    await h.at('/en/supplies');
    await h.until(() => [...document.querySelectorAll('.mine label')].some((l) => /C03/.test(l.innerText) && l.querySelector('input').checked), 'the system was not picked up');
    ok(!(await h.has('#POD-LETTUCE .item-buy .btn')), 'supplies that are not confirmed for the C03 can be added');
    await p.type('.search input', 'basil');
    await h.until(() => document.querySelector('#SEED-BASIL') && !document.querySelector('#SEED-CHILI'), 'search did not narrow the shelf');
    await h.press('#SEED-BASIL .item-buy .btn');
    same(await h.count(), 1, 'list count');
  }, { w });

test('Supplies: one owner, both products', async (p, h) => {
  await h.go('/en/supplies');
  await h.click('C08', '.mine');
  // spare baskets are confirmed for the C03 only: they stay visible, say so, and cannot be added for the C08
  await h.until(() => document.querySelector('#BASKET-3 .flag'), 'an unconfirmed fit is not marked');
  ok(!(await h.has('#BASKET-3 .item-buy .btn')), 'an unconfirmed fit can be added');
  await h.click('C03', '.mine');
  await h.until(() => document.querySelector('#BASKET-3 .item-buy .btn') && document.querySelector('#POD-LETTUCE .item-buy .btn'), 'two systems together');
  await h.click('Browse all supplies', '.mine');
  await h.until(() => document.querySelectorAll('.item').length === 13, 'browse all should list everything');
});

/* ---------------------------------------------------------------- farms */
for (const lang of ['en', 'ar', 'ur'])
  test(`Farm enquiry in ${lang}: prefilled, checked, failed, retried, sent`, async (p, h) => {
    await h.go(`/${lang}/farms`);
    await h.press('.fields-paths a, .fields-paths button');
    await h.until(() => document.querySelector('[name=farmSize][value=small]')?.checked, 'the farm size was not carried into the form');
    await h.press('#request .btn[type=submit]');
    await h.until(() => document.querySelectorAll('#request .err').length >= 5, 'an empty enquiry was accepted');
    const msg = await h.text('#request .err');
    ok(lang === 'en' ? /[a-z]/i.test(msg) : /[\u0600-\u06ff]/.test(msg), `message is not in ${lang}: ${msg}`);
    ok(await p.evaluate((l) => document.documentElement.dir === (l === 'en' ? 'ltr' : 'rtl'), lang), 'reading direction');
    await h.fill('ask', 'consultation', '#request form');
    await h.fill('operation', await p.$eval('#request [name=operation]', (e) => e.options[1].value), '#request form');
    await h.fill('crop', 'Dates', '#request form');
    await h.fill('area', lang === 'en' ? '12.5' : '١٢٫٥', '#request form');
    await h.fill('unit', await p.$eval('#request [name=unit]', (e) => e.options[1].value), '#request form');
    if (await h.has('#request [name=needs]')) await h.fill('needs', 'Weeding between palm rows', '#request form');
    await h.fill('name', 'Test Farmer', '#request form');
    await h.fill('method', 'email', '#request form');
    await h.fill('contact', 'test@example.com', '#request form');
    await h.fill('region', await p.$eval('#request [name=region]', (e) => e.options[2].value), '#request form');
    await h.press('#request [name="consent"]');
    await h.fails('fail');
    await h.press('#request .btn[type=submit]');
    await h.until(() => { const a = document.querySelector('#request .form-alert'); return a && !a.hidden && a.innerText.length > 5; }, 'no message after a failure');
    ok(!(await h.has('#request .sent')), 'success was shown after a failure');
    same(await p.$eval('#request [name=crop]', (e) => e.value), 'Dates', 'answers were lost');
    await h.fails('');
    await h.press('#request .btn[type=submit]');
    await h.sent();
    ok(!(await p.evaluate(() => /cart|basket/i.test(document.querySelector('main').innerText))), 'a cart appears in the farm journey');
  });

/* ---------------------------------------------------------------- language, keyboard, comfort */
test('Language change keeps the choice, the list and the place', async (p, h) => {
  await h.go('/en/c03');
  await h.plant(2, 'mint');
  await h.click('Add to my list', '.pick-buy');
  const plan = () => p.$$eval('.pick-where .plan-at input', (l) => l.map((e) => e.closest('label').querySelector('img')?.src.match(/top-(\w+)/)?.[1]).join());
  const before3 = await plan();
  await p.evaluate(() => document.querySelector('.shots').scrollIntoView({ behavior: 'instant' }));
  await wait(300);
  const at = () => p.evaluate(() => [...document.querySelectorAll('main > *')].findIndex((e) => { const r = e.getBoundingClientRect(); return r.top <= 140 && r.bottom > 140; }));
  const before = await at();
  await p.$eval('.head-langs a[lang=ar], .langs a[lang=ar]', (e) => e.click());
  await h.at('/ar/c03');
  await h.until(() => document.querySelector('.head')?.style.getPropertyValue('--pg'), 'page did not start');
  await wait(900);
  same(await plan(), before3, 'the choice changed with the language');
  same(await h.count(), 1, 'the list changed with the language');
  same(await at(), before, 'the reader lost their place');
});

test('Keyboard only: skip link, menu, panels, choices', async (p, h) => {
  await h.go('/en');
  const focus = () => p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { t: (e.innerText || e.getAttribute('aria-label') || '').trim(), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, id: e.id }; });
  await p.keyboard.press('Tab');
  ok(/Skip/.test((await focus()).t), 'the first stop is not the skip link');
  await p.keyboard.press('Enter');
  await wait(100);
  same((await focus()).id, 'main', 'skip link target');
  await p.keyboard.press('Tab');
  const cta = await focus();
  same(cta.t, 'Look at the C03', 'first stop in the page');
  ok(cta.ring, 'no visible focus on the main button');
  await p.keyboard.press('Enter');
  await h.at('/en/c03');
  await p.focus('.pick-where input:checked');
  await p.keyboard.press('ArrowRight');
  await wait(150);
  ok(/position 2/.test(await h.text('.pick-what legend')), 'arrow keys on the positions');
  await p.focus('.pick-crops input:checked');
  await p.keyboard.press('ArrowRight');
  await wait(200);
  same(await h.chosen(), 'Peppers 2, Cherry tomatoes 1', 'arrow keys on the plants');
  ok(await p.$eval('.pick-crops input:checked', (e) => { const s = getComputedStyle(e.closest('label')); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; }), 'no visible focus on the chosen plant');
  await p.focus('.head-nav button');
  await p.keyboard.press('Enter');
  await h.until(() => document.querySelector('dialog[open]'), 'the panel did not open from the keyboard');
  ok(await p.evaluate(() => document.querySelector('dialog[open]').contains(document.activeElement)), 'focus stayed behind the panel');
  await p.keyboard.press('Escape');
  await wait(150);
  ok(!(await h.has('dialog[open]')), 'Escape did not close the panel');
  ok(await p.evaluate(() => !!document.activeElement.closest('.head-nav')), 'focus did not return to the button');
});

test('Reduced motion: still pictures, all words, nothing plays', async (p, h) => {
  await h.go('/en');
  same(await p.evaluate(() => document.documentElement.dataset.motion), 'lite', 'motion mode');
  const text = await p.evaluate(() => [...document.querySelectorAll('.w3 h1, .w3 h2')].every((e) => { const r = e.getBoundingClientRect(); return r.height > 20 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.9; }));
  ok(text, 'part of the opening is hidden');
  ok(await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused && !v.autoplay)), 'a film plays by itself');
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/world\/.*\.bin/.test(r.name)))), '3D files were downloaded');
}, { reduced: true });

test('Slow connection or data saver: no 3D files are fetched', async (p, h) => {
  await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '3g' } }));
  await h.go('/en');
  await wait(1500);
  same(await p.evaluate(() => document.documentElement.dataset.motion), 'lite', 'motion mode');
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/world\/.*\.bin/.test(r.name)))), '3D files were downloaded');
});

test('Slow phone: a choice tapped before the page is ready still counts', async (p, h) => {
  // hold every script back for a moment, tap, then let them through
  let open;
  const gate = new Promise((r) => (open = r));
  await p.setRequestInterception(true);
  p.on('request', async (r) => {
    if (r.resourceType() === 'script') await gate;
    r.continue().catch(() => {});
  });
  const going = p.goto(`${BASE}/en/c03`, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await p.waitForSelector('.pick-crops input', { timeout: 20000 });
  await p.evaluate(() => {
    document.querySelectorAll('.pick-where .plan-at')[1].click();
    document.querySelector('.pick-crops input[value=mint]').closest('label').click();
  });
  open();
  await going;
  await h.until(() => /Mint\s1, Peppers\s2/.test(document.querySelector('.sum dd')?.textContent ?? ''), 'an early choice was dropped');
  ok(await p.$eval('.pick-where .plan-at:nth-of-type(2) img', (e) => e.src.includes('mint')), 'the early choice went to another position');
});

test('Without scripts: words, pictures and links still work', async (p) => {
  await p.setJavaScriptEnabled(false);
  await p.goto(`${BASE}/en`, { waitUntil: 'load' });
  ok(/grown on your desk/.test(await p.$eval('h1', (e) => e.innerText)), 'no headline');
  ok((await p.$eval('.w3 a.btn', (e) => e.getAttribute('href'))) === '/en/c03', 'main link');
  await p.goto(`${BASE}/ar/supplies`, { waitUntil: 'load' });
  ok((await p.$$eval('.item', (e) => e.length)) === 13, 'the shelf is empty without scripts');
});

/* ---------------------------------------------------------------- pages and data */
test('Unknown addresses: our own page, in the right language, with status 404', async (p) => {
  for (const [path, word] of [['/en/nope', 'not here'], ['/ar/a/b/c', null], ['/ur/supplies/x', null], ['/en/support/c99', 'not here']]) {
    const r = await p.goto(BASE + path, { waitUntil: 'networkidle0' });
    same(r.status(), 404, path);
    const t = await p.$eval('.w3-text', (e) => e.innerText);
    ok(word ? t.includes(word) : /[\u0600-\u06ff]/.test(t), `${path}: ${t.slice(0, 60)}`);
  }
});

test('Old addresses lead to the new pages', async (p) => {
  for (const [from, to] of [['/en/tabletop', '/en/c03'], ['/ar/gardens', '/ar/compare'], ['/ur/gardens/30', '/ur/c08'], ['/en/supplies/cartridges', '/en/supplies/spares'], ['/ar/support/tabletop', '/ar/support/c03'], ['/en/growing', '/en/c08'], ['/en/robotics', '/en/farms']]) {
    await p.goto(BASE + from, { waitUntil: 'domcontentloaded' });
    same(new URL(p.url()).pathname, to, from);
  }
});

test('Measuring: each key action is announced once, with nothing personal in it', async (p, h) => {
  const seen = (name) => p.evaluate((n) => (window.mtEvents ?? []).filter((e) => e.name === n).length, name);
  await h.go('/en/c03');
  same(await p.evaluate(() => window.mtEvents?.length ?? 0), 0, 'something was announced before the visitor did anything');
  await h.plant(1, 'basil');
  await h.plant(2, 'mint');
  same(await seen('config_start'), 1, 'configuration started');
  await h.click('Add to my list', '.pick-buy');
  same(await seen('product_select'), 1, 'product selected');
  await h.go('/en/compare');
  await h.click('In a small home', '.finder');
  await h.click('Herbs for cooking', '.finder');
  ok((await seen('model_compare')) >= 1, 'the comparison was not announced');
  await h.go('/en/supplies');
  await p.type('.search input', 'basil');
  await wait(1000);
  same(await seen('supply_search'), 1, 'supply search');
  ok(!(await p.evaluate(() => JSON.stringify(window.mtEvents))).includes('basil'), 'the searched words were passed on');
  await h.go('/en/list');
  await h.press('form .btn[type=submit]');
  same(await seen('enquiry_sent'), 0, 'a refused request counted as sent');
  await h.fill('name', 'Test Person');
  await h.fill('contact', '+968 9000 0000');
  for (const [n, v] of [['region', 'muscat'], ['city', 'Muttrah']]) if (await h.has(`form [name="${n}"]`)) await h.fill(n, v);
  await h.agree();
  await h.press('form .btn[type=submit]');
  await h.sent();
  same(await seen('enquiry_sent'), 1, 'request sent');
  ok(!/Test Person|9000|Muttrah/.test(await p.evaluate(() => JSON.stringify(window.mtEvents))), 'personal details were passed on');
});

test('Search data: language links, canonical, structured data', async (p) => {
  for (const path of ['', '/c03', '/c08', '/compare', '/supplies/pods', '/farms']) {
    await p.goto(`${BASE}/ar${path}`, { waitUntil: 'domcontentloaded' });
    const d = await p.evaluate(() => ({
      alt: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map((l) => l.hreflang).sort().join(),
      can: document.querySelector('link[rel=canonical]')?.href,
      desc: document.querySelector('meta[name=description]')?.content ?? '',
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)['@type']),
      h1: document.querySelectorAll('h1').length,
      lang: document.documentElement.lang,
    }));
    ok(/ar.*en.*ur.*x-default/.test(d.alt), `${path || '/'} language links: ${d.alt}`);
    ok(d.can?.endsWith(`/ar${path}`), `${path || '/'} canonical: ${d.can}`);
    ok(d.desc.length > 30 && d.ld.includes('Organization') && d.h1 === 1 && d.lang.startsWith('ar'), `${path || '/'}: ${JSON.stringify(d)}`);
  }
});

test('Enquiry service: refuses bad data, traps robots, slows floods', async () => {
  const send = (body, n) => fetch(`${BASE}/api/enquiry`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `${NET}.${n}` }, body: typeof body === 'string' ? body : JSON.stringify(body) }).then(async (r) => [r.status, await r.json().catch(() => ({}))]);
  const good = { kind: 'general', locale: 'en', consent: true, consentText: 'x', values: { name: 'Test Person', method: 'email', contact: 'test@example.com', message: 'Hello', topic: 'other' }, website: '' };
  same((await send('{', 201))[0], 400, 'broken data');
  same((await send({ ...good, kind: 'nope' }, 201))[0], 400, 'unknown form');
  same((await send({ ...good, consent: false }, 201))[0], 422, 'no consent');
  same((await send({ ...good, values: { ...good.values, topic: 'hack' } }, 202))[0], 422, 'unknown topic');
  same((await send({ ...good, kind: 'order', items: [{ kind: 'supply', sku: 'X', system: 'c03', qty: 1 }] }, 202))[0], 422, 'unknown item');
  // a robot that fills the hidden field is told it worked, and nothing is passed on
  const mark = `Robot ${Date.now()}`;
  same((await send({ ...good, values: { ...good.values, name: mark }, website: 'spam' }, 203))[0], 200, 'robot');
  const kept = '.data/enquiries.ndjson';
  if (existsSync(kept)) ok(!readFileSync(kept, 'utf8').includes(mark), 'a robot message was passed on');
  const codes = [];
  for (let i = 0; i < 8; i++) codes.push((await send(good, 204))[0]);
  ok(codes[0] === 200 && codes.at(-1) === 429, `flood: ${codes}`);
});

/** Run on its own against a live build that has no address for requests: NO_INBOX=1 npm run test:journeys */
if (process.env.NO_INBOX) {
  tests.length = 0;
  for (const lang of ['en', 'ar', 'ur'])
    test(`No inbox connected (${lang}): the page says so and shows no success`, async (p, h) => {
      await h.go(`/${lang}/contact`);
      await h.fill('name', 'Test Person');
      await h.fill('contact', '+968 9000 0000');
      await h.fill('message', 'Hello');
      await h.agree();
      await h.press('form .btn[type=submit]');
      await h.until(() => { const a = document.querySelector('.form-alert'); return a && !a.hidden && a.innerText.length > 10; }, 'no message');
      ok(!(await h.has('.sent')), 'success was shown although nothing was sent');
      if (lang === 'en') ok(/nothing was sent/.test(await h.text('.form-alert')), await h.text('.form-alert'));
      same(await p.$eval('[name=message]', (e) => e.value), 'Hello', 'the message was lost');
    });
}

/* ---------------------------------------------------------------- run */
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--mute-audio', '--no-first-run', '--use-angle=metal'] });
const t0 = Date.now();
const out = [];
const queue = [...tests];
let ip = 1;
async function worker() {
  for (let t; (t = queue.shift()); ) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    const w = t.o.w ?? 1440;
    await p.setViewport({ width: w, height: w > 1000 ? 900 : 844, hasTouch: w < 900, isMobile: w < 900 });
    // each visitor has an address of their own, so the flood limit does not mix them up
    await p.setExtraHTTPHeaders({ 'x-forwarded-for': `${NET}.${ip++}` });
    if (t.o.reduced || process.env.CALM) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const errs = [];
    const seen = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    p.on('console', (m) => m.type() === 'error' && !/status of (404|4\d\d|503)|Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 200)));
    p.on('framenavigated', (f) => f === p.mainFrame() && seen.push(f.url()));
    const t1 = Date.now();
    let bad = '';
    try {
      await t.fn(p, hands(p), seen);
      if (errs.length) bad = `script errors: ${[...new Set(errs)].join(' | ')}`;
    } catch (e) {
      bad = String(e.message ?? e).split('\n')[0];
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/fail-${out.length}.jpg`, type: 'jpeg', quality: 70 }).catch(() => {});
    }
    out.push({ name: t.name, bad, s: (Date.now() - t1) / 1000 });
    console.log(`${bad ? 'FAIL' : 'pass'}  ${t.name}  (${((Date.now() - t1) / 1000).toFixed(1)}s)${bad ? `\n      ${bad}` : ''}`);
    await ctx.close();
  }
}
await Promise.all([1, 2, 3].map(worker));
await browser.close();
const failed = out.filter((r) => r.bad).length;
console.log(`\n${out.length - failed} of ${out.length} passed in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(failed ? 1 : 0);
