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
      const e = typeof el === 'string' ? await p.waitForSelector(el, { timeout: 9000 }) : el;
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

/* ---------------------------------------------------------------- tabletop */
test('Desk plant: choose and add without entering gardens', async (p, h, seen) => {
  await h.go('/en');
  await h.click('Explore tabletop plants');
  await h.at('/en/tabletop');
  const box = () => p.$eval('.pick-stack', (e) => { const r = e.getBoundingClientRect(); return [r.width, r.height, r.left].map(Math.round).join(); });
  const before = await box();
  await h.click('Snake plant', '.pick-panel');
  await h.click('Soft square', '.pick-panel');
  await h.click('Grey stone', '.pick-panel');
  await wait(1200);
  same(await box(), before, 'the pot moved while choices changed');
  const code = await h.text('.pick-panel .code');
  same(code, 'T1-SN-S-ST', 'product code');
  ok((await p.$eval('.pick-stack', (e) => e.getAttribute('aria-label'))).includes('Snake plant'), 'the picture description did not follow the choice');
  ok(await p.$eval('.pick-stack img', (e) => e.currentSrc.includes('snake-square-stone')), 'the picture did not follow the choice');
  ok(await p.$$eval('.opt-finish input:disabled', (e) => e.length === 1), 'copper should be unavailable on the square casing');
  ok(/On request/.test(await h.text('.pick-buy')), 'no total or price state');
  await h.click('Add to my list', '.pick-buy');
  same(await h.count(), 1, 'list count');
  await h.click('See my list', '.pick-panel').catch(() => h.press('.done-line a'));
  await h.at('/en/list');
  ok(/Soft square, Grey stone/.test(await h.text('.list-items')), 'the list lost the configuration');
  ok(!seen.some((u) => /gardens/.test(u)), 'the journey went through gardens');
});

test('Desk plant: an impossible combination is flagged, never swapped', async (p, h) => {
  await h.go('/en/tabletop');
  await h.click('Brushed copper', '.pick-panel');
  await h.click('Soft square', '.pick-panel');
  ok(await h.has('.opt-finish [role="alert"]'), 'no message about the finish');
  ok(await p.$eval('.pick-buy .btn', (e) => e.getAttribute('aria-disabled') === 'true'), 'the button still offers the impossible pot');
  await h.press('.pick-buy .btn');
  same(await h.count(), 0, 'an impossible pot was added');
  await h.click('Fired clay', '.pick-panel');
  await h.click('Add to my list', '.pick-buy');
  same(await h.count(), 1, 'list count after fixing the finish');
});

/* ---------------------------------------------------------------- order and repeat */
test('Order request: errors, confirmation, then the same order again', async (p, h) => {
  await h.go('/en/supplies/pods');
  await h.press('#POD-HERB .item-buy .btn');
  await h.press('#POD-HERB .item-buy .btn').catch(() => {});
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
  test(`Desk plant in ${lang}: choose, add, send the request`, async (p, h) => {
    const own = (t) => /[\u0600-\u06ff]/.test(t);
    const pick = (group, n) => p.evaluate((g, i) => document.querySelectorAll(`${g} input`)[i].closest('label').click(), group, n);
    await h.go(`/${lang}/tabletop`);
    await pick('.opt-plant', 1);
    await pick('.opt-finish', 1);
    await h.until(() => document.querySelector('.pick-panel .code')?.textContent === 'T1-SN-R-ST', 'the code did not follow the choice');
    ok(own(await p.$eval('.pick-stack', (e) => e.getAttribute('aria-label'))), 'the picture is not described in this language');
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
  await h.click('Rubber plant', '.pick-panel');
  await h.click('Add to my list', '.pick-buy');
  await h.fails('fail');
  await h.press('#company .btn[type=submit]');
  await h.until(() => document.querySelectorAll('#company .err').length >= 4, 'an empty quotation was accepted');
  await h.fill('name', 'Test Buyer', '#company form');
  await h.fill('contact', '90000000', '#company form');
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

/* ---------------------------------------------------------------- gardens */
test('Gardens: two questions, one reasoned answer, or neither', async (p, h) => {
  await h.go('/en/gardens');
  for (const [where, what, want] of [
    ['On a kitchen counter', 'Herbs for cooking', '12-plant garden'],
    ['On the floor, against a wall', 'Salad leaves', '30-plant garden'],
    ['On a balcony or outdoors', 'Herbs for cooking', null],
    ['On a kitchen counter', 'Tomatoes, peppers or other fruit', null],
  ]) {
    await h.click(where, '.finder');
    await h.click(what, '.finder');
    const a = await h.text('.answer');
    if (want) ok((await h.text('.answer .btn')) === want, `${where} + ${what}: ${a}`);
    else ok(/Neither/.test(a) && (await p.$eval('.answer .btn', (e) => e.href.includes('/contact'))), `${where} + ${what} should fit neither: ${a}`);
  }
});

test('Gardens: starters stop at the allowance, positions counted apart', async (p, h) => {
  await h.go('/en/gardens/12');
  for (let i = 0; i < 9; i++) await h.press('.crops li:first-child .stepper button:last-child');
  same(await h.text('.crops li:first-child output'), '6', 'starters chosen');
  const key = await h.text('.tray-key');
  ok(/6.*6/.test(key), `planted and open positions: ${key}`);
  ok(await p.$eval('.crops li:first-child .stepper button:last-child', (e) => e.getAttribute('aria-disabled') === 'true'), 'more than the allowance is offered');
  ok(/On request/.test(await h.text('#starters .pick-buy')), 'no total before adding');
  await h.press('#starters .pick-buy .btn');
  same(await h.count(), 1, 'list count');
});

test('Gardens: tray and legend stay together, in view, while crops are chosen', async (p, h) => {
  for (const [w, height] of [[1024, 768], [1280, 640], [1440, 900]]) {
    await p.setViewport({ width: w, height });
    for (const path of ['/ur/gardens/30', '/en/gardens/12']) {
      await h.go(path);
      // one screen position per crop, as a reader works down the list
      for (let k = 0; k < 9; k++) {
        const r = await p.evaluate((k) => {
          document.querySelectorAll('.crops > li')[k].scrollIntoView({ block: 'center', behavior: 'instant' });
          const last = [...document.querySelectorAll('.tray svg')].at(-1).getBoundingClientRect();
          const key = document.querySelector('.tray-key').getBoundingClientRect();
          return { apart: key.top - last.bottom, end: innerHeight - key.bottom };
        }, k);
        ok(r.apart >= 0, `${path} at ${w}x${height}, crop ${k + 1}: the legend lies ${Math.round(-r.apart)}px over the tray`);
        if (k > 3) ok(r.end >= 0, `${path} at ${w}x${height}, crop ${k + 1}: the legend is ${Math.round(-r.end)}px below the screen`);
      }
    }
  }
});

test('Gardens: moving from 30 to 12 keeps what fits and flags the rest', async (p, h) => {
  await h.go('/en/gardens/30');
  const plus = async (name, n) => {
    for (let i = 0; i < n; i++) await h.press(`.stepper button[aria-label$=": ${name}"]:last-child`);
  };
  await plus('Chard', 2);
  await plus('Basil', 4);
  await plus('Mint', 4);
  await h.click('12-plant garden', '.gp-text');
  await h.at('/en/gardens/12');
  const note = await h.text('.moved');
  ok(/Chard 2/.test(note), `Chard should be flagged: ${note}`);
  const total = await p.$$eval('.crops output', (o) => o.reduce((a, e) => a + Number(e.textContent), 0));
  ok(total > 0 && total <= 6, `starters after the change: ${total}`);
  ok(!(await p.$$eval('.crops li', (l) => l.some((e) => /Chard/.test(e.innerText) && e.querySelector('output')))), 'Chard can still be chosen for the 12');
});

/* ---------------------------------------------------------------- supplies */
for (const [label, w] of [['desktop', 1440], ['phone', 390]])
  test(`Returning owner on a ${label}: from any page to the right pod`, async (p, h) => {
    await h.go('/en/about');
    await h.click(w > 1000 ? 'Pods, plant food & seeds' : 'Supplies', '.head');
    await h.until(() => document.querySelector('dialog[open]'), 'the supplies panel did not open');
    const panel = await h.text('dialog[open]');
    for (const t of ['Pods', 'Plant food', 'Seeds', 'Water cartridges', 'Tabletop plant', '12-plant garden', '30-plant garden']) ok(panel.includes(t), `${t} is not in the supplies panel`);
    await h.click('12-plant garden', 'dialog[open]');
    await h.at('/en/supplies');
    await h.until(() => document.querySelector('.mine input:nth-child(1)') && [...document.querySelectorAll('.mine label')].some((l) => /12/.test(l.innerText) && l.querySelector('input').checked), 'the system was not picked up');
    ok(!(await h.has('#CART-T1')) && !(await h.has('#POD-CHRD')), 'supplies for other systems are still listed');
    await p.type('.search input', 'basil');
    await h.until(() => document.querySelector('#SEED-BAS') && !document.querySelector('#SEED-ROC'), 'search did not narrow the shelf');
    await h.press('#SEED-BAS .item-buy .btn');
    same(await h.count(), 1, 'list count');
  }, { w });

test('Supplies: one owner, several systems', async (p, h) => {
  await h.go('/en/supplies');
  await h.click('Tabletop plant', '.mine');
  await h.until(() => document.querySelector('#CART-T1') && !document.querySelector('#POD-HERB'), 'filter by tabletop');
  await h.click('30-plant garden', '.mine');
  await h.until(() => document.querySelector('#CART-T1') && document.querySelector('#POD-CHRD'), 'two systems together');
  // a seed packet is confirmed for the 12 only: it stays visible, says so, and cannot be added for the 30
  ok(await h.has('#SEED-BAS .flag'), 'an unconfirmed fit is not marked');
  ok(!(await h.has('#SEED-BAS .item-buy .btn')), 'an unconfirmed fit can be added');
  await h.click('Browse all supplies', '.mine');
  await h.until(() => document.querySelectorAll('.item').length === 10, 'browse all should list everything');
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
  await h.go('/en/tabletop');
  await h.click('Rubber plant', '.pick-panel');
  await h.click('Fired clay', '.pick-panel');
  await h.click('Add to my list', '.pick-buy');
  const code = await h.text('.pick-panel .code');
  await p.evaluate(() => document.querySelector('.fins').scrollIntoView({ behavior: 'instant' }));
  await wait(300);
  const at = () => p.evaluate(() => [...document.querySelectorAll('main > *')].findIndex((e) => { const r = e.getBoundingClientRect(); return r.top <= 140 && r.bottom > 140; }));
  const before = await at();
  await p.$eval('.head-langs a[lang=ar], .langs a[lang=ar]', (e) => e.click());
  await h.at('/ar/tabletop');
  await h.until(() => document.querySelector('.head')?.style.getPropertyValue('--pg'), 'page did not start');
  await wait(900);
  same(await h.text('.pick-panel .code'), code, 'the choice changed with the language');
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
  same(cta.t, 'Explore tabletop plants', 'first stop in the page');
  ok(cta.ring, 'no visible focus on the main button');
  await p.keyboard.press('Enter');
  await h.at('/en/tabletop');
  await p.focus('.opt-plant input:checked');
  await p.keyboard.press('ArrowRight');
  await wait(200);
  same((await h.text('.pick-panel .code')).slice(0, 5), 'T1-SN', 'arrow keys on the plant choice');
  ok(await p.$eval('.opt-plant input:checked', (e) => { const s = getComputedStyle(e.closest('label')); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; }), 'no visible focus on the chosen plant');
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
  const text = await p.evaluate(() => [...document.querySelectorAll('.stage h1, .stage h2')].every((e) => { const r = e.getBoundingClientRect(); return r.height > 20 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.9; }));
  ok(text, 'part of the opening is hidden');
  ok(await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused && !v.autoplay)), 'a film plays by itself');
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/take\//.test(r.name)))), 'moving frames were downloaded');
}, { reduced: true });

test('Slow connection or data saver: no moving frames are fetched', async (p, h) => {
  await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '3g' } }));
  await h.go('/en');
  await wait(1500);
  same(await p.evaluate(() => document.documentElement.dataset.motion), 'lite', 'motion mode');
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/take\//.test(r.name)))), 'moving frames were downloaded');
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
  const going = p.goto(`${BASE}/en/tabletop`, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await p.waitForSelector('.opt-plant input', { timeout: 20000 });
  await p.evaluate(() => {
    document.querySelectorAll('.opt-plant input')[1].closest('label').click();
    document.querySelectorAll('.opt-finish input')[1].closest('label').click();
  });
  open();
  await going;
  await h.until(() => document.querySelector('.pick-panel .code')?.textContent.startsWith('T1-SN-R-ST'), 'an early choice was dropped');
});

test('Without scripts: words, pictures and links still work', async (p) => {
  await p.setJavaScriptEnabled(false);
  await p.goto(`${BASE}/en`, { waitUntil: 'load' });
  ok(/A plant for your desk/.test(await p.$eval('h1', (e) => e.innerText)), 'no headline');
  ok((await p.$eval('.stage a.btn', (e) => e.getAttribute('href'))) === '/en/tabletop', 'main link');
  await p.goto(`${BASE}/ar/supplies`, { waitUntil: 'load' });
  ok((await p.$$eval('.item', (e) => e.length)) === 10, 'the shelf is empty without scripts');
});

/* ---------------------------------------------------------------- pages and data */
test('Unknown addresses: our own page, in the right language, with status 404', async (p) => {
  for (const [path, word] of [['/en/nope', 'not here'], ['/ar/a/b/c', null], ['/ur/supplies/x', null], ['/en/gardens/20', 'not here']]) {
    const r = await p.goto(BASE + path, { waitUntil: 'networkidle0' });
    same(r.status(), 404, path);
    const t = await p.$eval('.lost', (e) => e.innerText);
    ok(word ? t.includes(word) : /[\u0600-\u06ff]/.test(t), `${path}: ${t.slice(0, 60)}`);
  }
});

test('Measuring: each key action is announced once, with nothing personal in it', async (p, h) => {
  const seen = (name) => p.evaluate((n) => (window.mtEvents ?? []).filter((e) => e.name === n).length, name);
  await h.go('/en/tabletop');
  same(await p.evaluate(() => window.mtEvents?.length ?? 0), 0, 'something was announced before the visitor did anything');
  await h.click('Snake plant', '.pick-panel');
  await h.click('Fired clay', '.pick-panel');
  same(await seen('config_start'), 1, 'configuration started');
  await h.click('Add to my list', '.pick-buy');
  same(await seen('product_select'), 1, 'product selected');
  await h.go('/en/gardens');
  await h.click('On a kitchen counter', '.finder');
  await h.click('Herbs for cooking', '.finder');
  ok((await seen('model_compare')) >= 1, 'the garden comparison was not announced');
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
  for (const path of ['', '/tabletop', '/gardens/12', '/supplies/pods', '/farms']) {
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
  same((await send({ ...good, kind: 'order', items: [{ kind: 'supply', sku: 'X', system: 'g12', qty: 1 }] }, 202))[0], 422, 'unknown item');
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
