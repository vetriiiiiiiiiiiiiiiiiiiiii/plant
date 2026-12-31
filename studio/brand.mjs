// Makes the browser icons and the sharing pictures from the logo in lib/logo.ts.
//   node studio/brand.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CHANNELS, COLOURS, LEAVES, MARK_BOX, NODES, WORD_BOX, markSvg, wordSvg } from '../lib/logo.ts';

const ROOT = path.join(import.meta.dirname, '..');
const at = (...p) => path.join(ROOT, ...p);
const GROUND = '#f5f5ef';

// tab icon: at 16 px the whole mark is a blur, so only the sprout with its node on the channel
const [x, y, o, i] = NODES[2];
const small = `<rect width="64" height="64" rx="12" fill="${GROUND}"/><g transform="translate(-35.5 1.5) scale(.0555 .0555) translate(200 0)"><path fill="${COLOURS.green}" d="${LEAVES.join('')}"/><rect x="560" y="905" width="920" height="72" rx="36" fill="${COLOURS.green}"/><circle cx="${x + 10}" cy="${y}" r="${o + 26}" fill="${COLOURS.node[1]}"/><circle cx="${x + 10}" cy="${y}" r="${i + 8}" fill="${GROUND}"/></g>`;
fs.writeFileSync(at('app/icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${small}</svg>\n`);

// phone home screen: the whole mark on the paper colour
const full = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 2200 2200"><rect width="2200" height="2200" fill="${GROUND}"/><svg x="240" y="579" width="1720" height="1042" viewBox="${MARK_BOX}">${markSvg('c')}</svg></svg>`;
await sharp(Buffer.from(full(180))).png().toFile(at('app/apple-icon.png'));
await sharp(Buffer.from(full(512))).png().toFile(at('public/media/brand/icon-512.png'));

// the logo as files, for letters, invoices and the like
const lock = (green, word) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2900 640"><svg x="0" y="0" width="1056" height="640" viewBox="${MARK_BOX}">${markSvg('l', green)}</svg><svg x="1190" y="216" width="1710" height="211" viewBox="${WORD_BOX}">${wordSvg(word)}</svg></svg>`;
fs.writeFileSync(at('public/media/brand/mazrarobo.svg'), lock(COLOURS.green, COLOURS.green));
fs.writeFileSync(at('public/media/brand/mazrarobo-on-dark.svg'), lock('#63b56b', '#f0f1ea'));

// sharing pictures: the photograph above, the logo on paper below
const src = at('public/media/v4/pics/og'), out = at('public/media/v4/pics/share');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.jpg'))) {
  const bar = await sharp({ create: { width: 1200, height: 130, channels: 3, background: GROUND } })
    .composite([{ input: await sharp(Buffer.from(lock(COLOURS.green, COLOURS.green)), { density: 200 }).resize({ width: 400 }).png().toBuffer(), left: 48, top: 21 }]).png().toBuffer();
  await sharp(path.join(src, f)).composite([{ input: bar, left: 0, top: 500 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(out, f));
}
