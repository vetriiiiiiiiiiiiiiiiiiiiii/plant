// Takes the still pictures of the 3D scenes with the site's own engine, so picture and live view match.
//   node studio/posters.mjs [name ...]        all of them, or only the named ones
// Scenes go to public/media/v4/world; close-ups, guide pictures and share pictures to public/media/v4/pics.
// Needs Google Chrome (or CHROME=/path) and the packed files in public/media/v4/world (studio/ship.py).
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const ROOT = path.join(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/media/v4/world'), PICS = path.join(ROOT, 'public/media/v4/pics'), INDEX = path.join(ROOT, 'lib/pictures.json');
const SHAPES = { wide: [2600, 1000, [1300, 2600]], tall: [1000, 2000, [600, 1000]], mid: [1500, 1200, [750, 1500]], square: [960, 960, [480, 960]], card: [1600, 1200, [800, 1600]], og: [1200, 630, [1200]] };
/** Quality of the AVIF and WebP files. */
const Q = [58, 80];

/** `warm`: let everything settle first. Without it the picture is the very first moment of the live view. */
const s = (view, shapes, o = {}) => ({ view, shapes, intro: 1, hold: 0, ask: {}, warm: true, ...o });
const both = ['wide', 'tall'], mid = ['mid'];
const LIST = {
  'home-start': s('home', both, { intro: 0, warm: false }),
  'home-end': s('home', both),
  'home-parts': s('home', both, { hold: 0.20 }),
  'home-roots': s('home', both, { hold: 0.38 }),
  'home-low': s('home', both, { hold: 0.56 }),
  'home-full': s('home', both, { hold: 0.56, ask: { full: true } }),
  'home-evening': s('home', both, { hold: 0.74 }),
  'home-next': s('home', both, { hold: 1, extra: ['c08', 'lettuce', 'red', 'basil', 'tomato'] }),
  'c03-start': s('c03', mid, { intro: 0, warm: false }),
  ...Object.fromEntries(['chili', 'basil', 'mint', 'tomato', 'lettuce', 'red'].map((c) => [`c03-${c}`, s('c03', mid, { ask: { crops: [c, c, c] }, extra: [c] })])),
  'c08-start': s('c08', mid, { intro: 0, warm: false }),
  'c08-white': s('c08', mid),
  'c08-black': s('c08', mid, { ask: { black: true } }),
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`grow-${k + 1}`, s('grow', mid, { ask: { step: k } })])),
  ...Object.fromEntries(['supplies', 'pods', 'spares', 'plant-food', 'seeds', 'desk'].map((v) => [`${v}-end`, s(v, both)])),
  'gifting-start': s('gifting', both, { intro: 0, warm: false }),
  'gifting-end': s('gifting', both),
  'support-end': s('support', both, { warm: false }),
  'about-start': s('about', both, { intro: 0, warm: false }),
  'about-end': s('about', both),
  'welcome-start': s('welcome', both, { intro: 0, warm: false }),
  'welcome-end': s('welcome', both),
  'welcome-drop': s('welcome', both, { hold: 0.254 }),
  'welcome-green': s('welcome', both, { hold: 0.483 }),
  'welcome-eve': s('welcome', both, { hold: 1 }),
  'farms-end': s('farms', both, { warm: false }),
  'flight-start': s('flight', both, { warm: false }),
  'flight-end': s('flight', both, { warm: false, hold: 0.62 }),
  ...Object.fromEntries(['bare', 'boom', 'blade', 'mill'].map((tool) => [`machine-${tool}`, s('machine', mid, { ask: { tool }, warm: false })])),
};

/** One product posed by hand: `cam` is [from, to, angle], the rest goes to Machine.set and the time of day. */
const pose = (view, shape, cam, o) => ({ view, shapes: [shape], intro: 1, hold: 0, ask: {}, warm: false, cam, pose: { grow: 1, up: 1, dome: 0, level: 0.62, ripe: 1, T: 1, lamp: 0, turn: 0.28, ...o }, pic: true });
/** Some of the things from the supplies scene; `show` names them, `add` puts more of them down. */
const shelf = (cam, show, add = []) => ({ view: 'supplies', shapes: ['square'], intro: 1, hold: 0, ask: {}, warm: false, cam, shelf: { show, add }, pic: true });
const NONE3 = [null, null, null], NONE8 = Array(8).fill(null);
const PICTURES = {
  'item/sponges': shelf([[-0.02, 0.150, 0.34], [-0.118, 0.022, 0.020], 21], [0, 1, 2, 3]),
  'item/pods': shelf([[-0.02, 0.150, 0.34], [-0.122, 0.022, 0.026], 21], [0, 1, 2], [['shelf/seeds', 'solid', -0.118, 0, 0.062]]),
  'item/baskets': shelf([[0.10, 0.150, 0.36], [0.000, 0.020, 0.008], 19], [5], [['parts/basket', 'solid', -0.034, 0.040, -0.014, -0.4], ['parts/basket', 'solid', -0.012, 0.040, 0.040, 1.2]]),
  'item/domes': shelf([[0.10, 0.130, 0.34], [0.030, 0.014, 0.016], 17], [], [['parts/dome', 'glass', 0.006, -0.0062, -0.008], ['parts/dome', 'glass', 0.052, -0.0062, 0.002], ['parts/dome', 'glass', 0.030, -0.0062, 0.042]]),
  'item/food': shelf([[0.20, 0.200, 0.56], [0.128, 0.066, -0.030], 21], [7]),
  'item/seeds': shelf([[0.24, 0.180, 0.46], [0.204, 0.046, 0.010], 21], [8, 9]),
  'guide/c03-1': pose('c03', 'card', [[-0.05, 0.42, 1.30], [0, 0.214, 0], 24], { crops: NONE3, bare: true, level: 0 }),
  'guide/c03-2': pose('c03', 'card', [[-0.10, 0.360, 0.40], [0.000, 0.116, -0.020], 23], { crops: NONE3, bare: true, up: 0.30, turn: 1.2, level: 0.95 }),
  'guide/c03-3': pose('c03', 'card', [[-0.115, 0.285, 0.46], [0.004, 0.122, -0.012], 23], { grow: 0.105, up: 0.18, dome: 1, turn: 1.2, level: 0.92 }),
  'guide/c03-4': pose('c03', 'card', [[-0.10, 0.290, 0.72], [0.004, 0.140, -0.006], 23], { grow: 0.105, up: 0.05, dome: 1, turn: 0.55, level: 0.86, T: 4, lamp: 1 }),
  'guide/c03-5': pose('c03', 'card', [[-0.08, 0.42, 1.30], [0, 0.214, 0], 24], { level: 0.86 }),
  'guide/c08-1': pose('c08', 'card', [[-0.12, 0.50, 1.36], [0, 0.180, 0], 23], { crops: NONE8, bare: true, level: 0, turn: 0.2 }),
  'guide/c08-2': pose('c08', 'card', [[0.24, 0.330, 0.42], [0.110, 0.100, -0.010], 23], { crops: NONE8, bare: true, up: 0.35, turn: 0.1, level: 0.95 }),
  'guide/c08-3': pose('c08', 'card', [[-0.20, 0.330, 0.66], [0.000, 0.110, 0], 25], { grow: 0.105, up: 0.30, dome: 1, turn: 0.18, level: 0.92 }),
  'guide/c08-4': pose('c08', 'card', [[-0.16, 0.330, 0.98], [0, 0.135, 0], 24], { grow: 0.105, up: 0.05, dome: 1, turn: 0.2, level: 0.86, T: 4, lamp: 1 }),
  'guide/c08-5': pose('c08', 'card', [[-0.12, 0.48, 1.40], [0, 0.195, 0], 23], { level: 0.86, turn: 0.2 }),
  ...Object.fromEntries(Object.entries({
    mixed: ['lettuce', 'red', 'basil', 'lettuce', 'tomato', 'chili', 'basil', 'tomato'],
    salad: ['lettuce', 'red', 'lettuce', 'red', 'red', 'lettuce', 'red', 'lettuce'],
    fruits: ['chili', 'tomato', 'chili', 'tomato', 'tomato', 'chili', 'tomato', 'chili'],
  }).map(([k, crops]) => [`mix/${k}`, pose('c08', 'card', [[-0.10, 0.44, 1.32], [0, 0.202, 0], 23], { crops, turn: 0.16, up: k === 'salad' ? 0.42 : 1 })])),
  'og/c03': pose('c03', 'og', [[-0.10, 0.36, 1.45], [0.05, 0.215, 0], 20], {}),
  'og/c08': pose('c08', 'og', [[-0.10, 0.42, 1.55], [0.02, 0.205, 0], 20], { turn: 0.16 }),
  'og/both': { view: 'about', shapes: ['og'], intro: 1, hold: 0, ask: {}, warm: true, cam: [[-0.02, 0.44, 1.95], [0.00, 0.205, 0], 19], pic: true },
  'og/gifting': { view: 'gifting', shapes: ['og'], intro: 1, hold: 0, ask: {}, warm: true, cam: [[-0.04, 0.42, 1.6], [0.09, 0.200, 0], 21], pic: true },
  'og/farms': { view: 'farms', shapes: ['og'], intro: 1, hold: 0, ask: {}, warm: false, pic: true },
};
Object.assign(LIST, PICTURES);

const names = process.argv.slice(2).length ? Object.keys(LIST).filter((k) => process.argv.slice(2).some((a) => k === a || k.startsWith(`${a}-`) || k.startsWith(`${a}/`))) : Object.keys(LIST);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('error in the page:', e.message));
await page.setRequestInterception(true);
page.on('request', (r) => {
  const u = new URL(r.url()).pathname, js = u.match(/^\/(\w+)\.js$/);
  if (js) return r.respond({ contentType: 'text/javascript', body: stripTypeScriptTypes(fs.readFileSync(path.join(ROOT, 'components/world', `${js[1]}.ts`), 'utf8'), { mode: 'transform' }).replace(/from '\.\/(\w+)'/g, "from '/$1.js'") });
  if (u === '/') return r.respond({ contentType: 'text/html', body: '<canvas></canvas>' });
  const f = path.join(OUT, path.basename(u));
  return fs.existsSync(f) ? r.respond({ body: fs.readFileSync(f), contentType: 'application/octet-stream' }) : r.respond({ status: 404, body: '' });
});
await page.goto('http://stills.localhost/');

let bytes = 0;
const jobs = [], index = {};
for (const name of names) {
  const { view, shapes, intro, hold, ask, warm, extra, cam, pose, shelf, pic } = LIST[name];
  for (const shape of shapes) {
    const [w, h, widths] = SHAPES[shape];
    const url = await page.evaluate(async (view, w, h, tall, intro, hold, ask, warm, extra, cam, pose, shelf) => {
      const { Engine, Part } = await import('/engine.js');
      const { VIEWS, begin, step, studio } = await import('/views.js');
      document.body.innerHTML = '<canvas></canvas>';
      const e = Engine.make(document.querySelector('canvas')), v = VIEWS[view];
      await e.load('/w', v.packs, v.maps, v.top, false);
      for (const x of extra ?? []) await e.more('/w', x);
      // drawn twice as large and scaled down: calm edges
      e.size(w, h, 2);
      e.frame = { x: 0, y: 0, w, h };
      const n = { t: 0, dt: 0, intro, away: 0, hold: 0, turn: 0, ask };
      const scene = begin(e, v, tall, n);
      n.hold = hold;
      if (warm) { n.dt = 0.05; for (let i = 0; i < 260; i++) { n.t += n.dt; step(e, scene, n); } n.t = 0; n.dt = 0; }
      step(e, scene, n);
      if (pose) {
        const { m } = scene.scene;
        pose.crops?.forEach((c, i) => m.plant(i, c));
        if (pose.bare) m.sponges.forEach((x) => { x.show = false; });
        m.set({ grow: pose.grow, up: pose.up, dome: pose.dome, level: pose.level, ripe: pose.ripe });
        m.root.turn = e.stands[0].turn = pose.turn;
        studio.day(e, pose.T, pose.lamp);
        if (pose.bare) e.full = 0;
      }
      if (shelf) {
        const all = scene.scene.all.map((x) => x.p);
        all.forEach((x, i) => { x.show = shelf.show.includes(i); });
        e.parts.forEach((x) => { if (x.on && !shelf.show.includes(all.indexOf(x.on))) x.show = false; });
        for (const [mesh, kind, x, y, z, turn = 0] of shelf.add) { const q = new Part(e.meshes[mesh], kind); q.at = [x, y, z]; q.turn = turn; q.open = 1; e.parts.push(q); }
      }
      if (cam) { [e.cam.at, e.cam.to, e.cam.fov] = cam; }
      e.draw();
      const url = e.canvas.toDataURL('image/webp', 1);
      if (e.gl.getError()) console.log('gl error', view);
      e.dispose();
      e.gl.getExtension('WEBGL_lose_context')?.loseContext();
      return url;
    }, view, w, h, shape === 'tall', intro, hold, ask, warm, extra, cam, pose, shelf);
    const raw = Buffer.from(url.split(',')[1], 'base64');
    if (shape === 'og') { fs.mkdirSync(path.join(PICS, 'og'), { recursive: true }); jobs.push(sharp(raw).resize({ width: w }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(PICS, `${name}.jpg`)).then((i) => { bytes += i.size; })); continue; }
    if (pic) {
      fs.mkdirSync(path.dirname(path.join(PICS, name)), { recursive: true });
      index[name] = { w, h, widths };
      for (const width of widths) for (const [ext, quality] of [['avif', Q[0]], ['webp', Q[1]]]) jobs.push(sharp(raw).resize({ width, kernel: 'lanczos3' })[ext]({ quality, effort: 4 }).toFile(path.join(PICS, `${name}-${width}.${ext}`)).then((i) => { bytes += i.size; }));
      continue;
    }
    for (const width of widths) for (const [ext, quality] of [['avif', Q[0]], ['webp', Q[1]]])
      jobs.push(sharp(raw).resize({ width, kernel: 'lanczos3' })[ext]({ quality, effort: 4 }).toFile(path.join(OUT, `${name}-${shape}-${width}.${ext}`)).then((i) => { bytes += i.size; }));
    if (jobs.length > 24) await Promise.all(jobs.splice(0));
  }
}
await Promise.all(jobs);
if (Object.keys(index).length) {
  // several runs may write at the same time: read again just before writing
  const all = { ...JSON.parse(fs.readFileSync(INDEX, 'utf8')), ...index };
  fs.writeFileSync(INDEX, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
}
console.log(names.length, 'stills,', Math.round(bytes / 1024), 'KB in all formats');
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
process.exit(0);
