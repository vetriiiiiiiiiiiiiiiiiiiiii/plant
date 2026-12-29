/**
 * Turn the 16-bit studio renders into web pictures.
 *
 *   node studio/export.mjs <render folder> [filter]
 *
 * - AVIF and WebP at several widths for the still pictures
 * - WebP frames for the camera move and the cut-open pot
 * - soft edges on cut-outs, so the shadow never ends in a visible box
 * - a whisper of grain before the step down to 8 bits, so walls do not band
 * - a fill light on the two dark patches that lie behind words, as in any retouch
 * - lib/pictures.json: sizes used by the <Pic> component
 *
 * Finished files are skipped. Delete a file to export it again.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const [src, filter = ''] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'public/media/v1');
const manifestFile = path.join(root, 'lib/pictures.json');
const manifest = {};
sharp.concurrency(2);

/**
 * Read, crop, resize in 16 bits, then dither to 8 bits.
 * The renders are sRGB. Their embedded profile must be ignored here: sharp turns any 16-bit picture
 * with a profile into Display P3, and those numbers read as sRGB make copper look tan and leaves grey.
 */
async function load(file, { w, h, crop, feather, fill, grain = 1.1, seed = 7 }) {
  let img = sharp(path.join(src, file), { limitInputPixels: false, ignoreIcc: true });
  if (crop) img = img.extract(crop);
  const { data, info } = await img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).toColourspace('rgb16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true });
  const px = new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const n = info.channels;
  const buf = Buffer.alloc(px.length);
  let r = seed * 48271;
  const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  const ss = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0, i = 0; y < info.height; y++) {
    const fy = y / info.height;
    const row = fill ? (fill.k ?? 1) * inside(fill.y, fy, ss) : 0;
    for (let x = 0; x < info.width; x++, i += n) {
      if (row) light(px, i, row * inside(fill.x, x / info.width, ss), fill.cloth);
      const g = (rnd() + rnd() - 1) * grain;
      for (let c = 0; c < 3; c++) buf[i + c] = Math.min(255, Math.max(0, Math.round(px[i + c] / 257 + g)));
      if (n === 4) {
        let a = px[i + 3] / 257;
        if (feather) {
          // the solid object is left alone; only the soft shadow layer fades out
          const fx = x / info.width;
          const e = ss(0, feather.x, Math.min(fx, 1 - fx)) * ss(0, feather.y, 1 - fy);
          const solid = ss(170, 235, a);
          const low = ss(feather.from - 0.05, feather.from + 0.05, fy);
          a *= 1 - low * (1 - e) * (1 - solid);
          // the ground that catches the shadow ends in a straight line behind the pot; its pixels
          // are pure black, so they can fade out before that line without touching leaves or rim
          if (feather.far && Math.max(px[i], px[i + 1], px[i + 2]) < 128) a *= ss(feather.far[0], feather.far[1], fy);
        }
        buf[i + 3] = Math.min(255, Math.max(0, Math.round(a + (rnd() - 0.5) * (a > 2 && a < 253 ? 1 : 0))));
      }
    }
  }
  return sharp(buf, { raw: { width: info.width, height: info.height, channels: n } });
}

/**
 * Fill light. Two shadows in the rooms fall behind words. They are lifted to the lightness that ink
 * needs for 4.5:1 and take the hue of the lit cloth beside them (`cloth`, linear, for a lightness
 * of 1). `x` and `y` say where, in shares of the picture: fade in from–to, fade out from–to.
 */
const FILL = {
  // office: the shaded end of the chair, where the Arabic paragraph runs
  chair: { x: [0.836, 0.845, 0.864, 0.872], y: [0.59, 0.62, 0.7195, 0.7225], cloth: [1.1, 0.994, 0.76] },
  // home: the gap between arm and seat of the sofa, behind the English words while the cartridge is out
  sofa: (k) => ({ k, x: [-1, 0, 0.325, 0.348], y: [0.26, 0.34, 0.68, 0.76], cloth: [1.186, 0.973, 0.727] }),
};
const inside = ([a, b, c, d], v, ss) => ss(a, b, v) * (1 - ss(c, d, v));
function light(px, i, k, cloth) {
  if (k <= 0) return;
  const lin = (v) => ((v /= 65535) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const back = (v) => 65535 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const [r, g, b] = [lin(px[i]), lin(px[i + 1]), lin(px[i + 2])];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const [floor, knee] = [0.226, 0.3];
  if (l >= knee || l < 1e-4) return;
  const lifted = floor + (knee - floor) * (l / knee) ** (knee / (knee - floor));
  const now = l + k * (lifted - l);
  const w = Math.min(1, (1.8 * (now - l)) / now);
  [r, g, b].forEach((v, c) => (px[i + c] = back(((v * now) / l) * (1 - w) + cloth[c] * now * w)));
}
const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));

const exists = (f) => fs.existsSync(f) && fs.statSync(f).size > 0;
const has = (f) => fs.existsSync(path.join(src, f));

async function picture(name, file, widths, o = {}) {
  if (!name.includes(filter) || !has(file)) return;
  const meta = await sharp(path.join(src, file)).metadata();
  const W = o.crop?.width ?? meta.width;
  const H = o.crop?.height ?? meta.height;
  for (const w of widths) {
    const base = path.join(out, `${name}-${w}`);
    fs.mkdirSync(path.dirname(base), { recursive: true });
    const h = Math.round((w * H) / W);
    const want = [!o.alpha && `${base}.avif`, `${base}.webp`].filter(Boolean).filter((f) => !exists(f));
    if (!want.length) continue;
    const img = await load(file, { w, h, crop: o.crop, feather: o.feather, fill: o.fill });
    for (const f of want) {
      if (f.endsWith('.avif')) await img.clone().removeAlpha().avif({ quality: o.q ?? 70, effort: 4, chromaSubsampling: '4:4:4' }).toFile(f);
      else if (o.alpha) await img.clone().webp({ quality: o.qw ?? 80, alphaQuality: 88, effort: 4 }).toFile(f);
      else await img.clone().removeAlpha().webp({ quality: o.qw ?? 86, effort: 4 }).toFile(f);
    }
  }
  manifest[name] = { w: W, h: H, widths, ...(o.alpha ? { alpha: true } : {}) };
  console.log(name);
}

async function frames(dir, to, n, w, h, o = {}) {
  if (!to.includes(filter)) return;
  fs.mkdirSync(path.join(out, to), { recursive: true });
  let bytes = 0;
  const list = [...Array(n).keys()];
  const work = async () => {
    for (let i; (i = list.shift()) !== undefined; ) {
      const id = String(i).padStart(o.pad ?? 3, '0');
      const f = path.join(out, to, `${id}.webp`);
      if (!exists(f) && has(`${dir}/${id}.png`)) {
        const img = await load(`${dir}/${id}.png`, { w, h, feather: o.feather, fill: o.fill?.(i), grain: 0.7, seed: 11 });
        // the last frame of a move stays on screen, so it gets more care than the ones passing by
        const q = o.rest === i ? 92 : (o.q ?? (o.alpha ? 78 : 76));
        await (o.alpha ? img.webp({ quality: q, alphaQuality: 80, effort: 4 }) : img.removeAlpha().webp({ quality: q, effort: 4 })).toFile(f);
      }
      if (exists(f)) bytes += fs.statSync(f).size;
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  console.log(to, `${(bytes / 1e6).toFixed(2)} MB`);
}

const SH = { x: 0.16, y: 0.12, from: 0.5, far: [0.66, 0.8] };

// --- rooms and close-ups
await picture('hero/office', 'office-wide.png', [1280, 1920, 2880], { fill: FILL.chair });
await picture('hero/home', 'home-wide.png', [1280, 1920, 2880]);
await picture('hero/close', 'close-wide.png', [1280, 1920, 2880]);
await picture('hero/lifted', 'take-wide/071.png', [1280, 2160], { fill: FILL.sofa(1) });
await picture('hero/office-port', 'office-port.png', [780, 1040, 1560, 2080]);
await picture('hero/home-port', 'home-port.png', [780, 1040, 1560, 2080]);
await picture('hero/close-port', 'close-tall.png', [780, 1170]);
await picture('hero/lifted-port', 'take-tall/071.png', [756]);
for (const g of ['tabletop-1', 'tabletop-2', 'gardens-1', 'gardens-2', 'gardens-3', 'gardens-4', 'gardens-5']) await picture(`guide/${g}`, `guide/${g}.png`, [600, 1200]);
await picture('surface/wide', 'surface-wide.png', [1280, 1920, 2880]);
await picture('surface/tall', 'surface-tall.png', [780, 1170]);
for (const k of [1, 2, 3]) await picture(`care/${k}`, `care-${k}.png`, [600, 1200]);
await picture('gift/row', 'gifting-row.png', [1000, 1600, 2400]);
await picture('gardens/pair', 'gardens-pair.png', [1200, 1920, 2880]);
await picture('gardens/12', 'garden-12.png', [900, 1440, 2160]);
await picture('gardens/30', 'garden-30.png', [720, 1440]);
for (const k of ['light', 'dark']) await picture(`selector/plate-${k}`, `selector/plate-${k}.png`, [1200, 2250]);

// --- cut-outs
if (fs.existsSync(path.join(src, 'selector')))
  for (const f of fs.readdirSync(path.join(src, 'selector')).filter((f) => f.endsWith('.png') && !f.startsWith('plate') && !f.includes('.part'))) await picture(`selector/${f.slice(0, -4)}`, `selector/${f}`, [600, 1200], { alpha: true, feather: SH });
for (const k of ['pods', 'inserts', 'seeds', 'food', 'cartridge']) await picture(`supplies/${k}`, `supplies/${k}.png`, [480, 960], { alpha: true, feather: { x: 0.18, y: 0.18, from: 0.25 } });

// --- moving parts
await frames('take-wide', 'take/w', 72, 2160, 900, { fill: (i) => FILL.sofa(ramp(45, 56, i)), rest: 71 });
await frames('take-tall', 'take/t', 72, 756, 1300, { rest: 71 });
for (const t of ['bare', 'boom', 'blade', 'rotor']) await frames(`machine/${t}`, `machine/${t}`, 40, 1200, 760, { pad: 2 });
await frames('section', 'section', 52, 1100, 1250, { alpha: true, feather: { x: 0.14, y: 0.1, from: 0.5 } });

// --- plant silhouettes for the water line
for (const [k, w, h] of [['wide', 720, 300], ['tall', 292, 503]])
  if (`mask/${k}`.includes(filter) && has(`mask-${k}.png`)) {
    fs.mkdirSync(path.join(out, 'mask'), { recursive: true });
    await sharp(path.join(src, `mask-${k}.png`)).extractChannel('alpha').resize(w, h, { fit: 'fill' }).toColourspace('b-w').webp({ quality: 90 }).toFile(path.join(out, 'mask', `${k}.webp`));
    console.log(`mask/${k}`);
  }

// --- small pictures for the selector: plant crowns and patches of the real finish
const thumb = async (name, file, crop, w, h, alpha) => {
  const f = path.join(out, 'thumb', `${name}.webp`);
  if (!`thumb/${name}`.includes(filter) || exists(f) || !has(file)) return;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  // crowns lose their shadow altogether: they stand on a plain button
  const img = alpha ? await load(file, { w, h, crop, feather: { x: 0, y: 0, from: 1, far: [2, 3] } }) : sharp(path.join(src, file)).extract(crop).resize(w, h).flatten({ background: '#dedfd8' });
  await img.webp({ quality: 86, alphaQuality: 90 }).toFile(f);
  console.log(`thumb/${name}`);
};
for (const p of ['zz', 'snake', 'rubber']) await thumb(p, `selector/${p}-round-lime.png`, { left: 160, top: 60, width: 880, height: 1100 }, 320, 400, true);
for (const k of ['lime', 'stone', 'copper', 'clay']) await thumb(k, `selector/zz-round-${k}.png`, { left: 452, top: 1060, width: 150, height: 150 }, 240, 240);
await thumb('g12', 'garden-12.png', { left: 560, top: 180, width: 980, height: 980 }, 480, 480);
await thumb('g30', 'garden-30.png', { left: 240, top: 180, width: 1080, height: 1080 }, 480, 480);

// --- the field cursor: the same machine seen from above
const top = path.join(out, 'machine/top.webp');
if ('machine/top'.includes(filter) && !exists(top) && has('machine/top.png')) {
  fs.mkdirSync(path.dirname(top), { recursive: true });
  await sharp(path.join(src, 'machine/top.png')).resize(192, 192).webp({ quality: 88 }).toFile(top);
  console.log('machine/top');
}

// --- link previews
const og = async (name, file, crop) => {
  const f = path.join(out, 'og', `${name}.jpg`);
  if (!`og/${name}`.includes(filter) || exists(f) || !fs.existsSync(file)) return;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  await sharp(file).extract(crop).resize(1200, 630).removeAlpha().jpeg({ quality: 84, mozjpeg: true }).toFile(f);
  console.log(`og/${name}`);
};
await og('home', path.join(src, 'office-wide.png'), { left: 300, top: 0, width: 2286, height: 1200 });
await og('gardens', path.join(src, 'gardens-pair.png'), { left: 68, top: 0, width: 2743, height: 1440 });
await og('gifting', path.join(src, 'gifting-row.png'), { left: 0, top: 0, width: 2400, height: 1260 });
await og('farms', path.join(root, 'public/media/stills/platform.jpg'), { left: 60, top: 0, width: 937, height: 492 });

// several exports may run side by side, so merge with what is on disk now
const known = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
const all = Object.entries({ ...known, ...manifest }).sort(([a], [b]) => a.localeCompare(b));
fs.writeFileSync(manifestFile, `{\n${all.map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
