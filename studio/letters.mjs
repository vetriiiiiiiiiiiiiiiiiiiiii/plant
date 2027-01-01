// Arabic lettering as a surface for the 3D wall: red = the letters, green = the same, softly rounded, for light on the edges.
//   node studio/letters.mjs
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const ROOT = path.join(import.meta.dirname, '..'), W = 2048, H = 1024;
const WORDS = { mazraa: ['مزرعة', 760] };
const font = fs.readFileSync(path.join(ROOT, 'public/fonts/v1/ruqaa-arabic.woff2')).toString('base64');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H });
for (const [name, [word, size]] of Object.entries(WORDS)) {
  await page.setContent(`<style>@font-face{font-family:R;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#000;color:#fff;font:${size}px/1 R;width:${W}px;height:${H}px;position:relative}span{position:absolute;white-space:nowrap}</style><span dir="rtl">${word}</span>`);
  await page.evaluate(() => document.fonts.ready);
  const raw = await sharp(await page.screenshot({ captureBeyondViewport: false })).greyscale().toBuffer();
  // the ink decides the middle, not the line of text
  const ink = await sharp(raw).trim({ background: '#000', threshold: 20 }).toBuffer({ resolveWithObject: true });
  const k = Math.min((W * 0.9) / ink.info.width, (H * 0.9) / ink.info.height);
  const w = Math.round(ink.info.width * k), h = Math.round(ink.info.height * k);
  const flat = await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite([{ input: await sharp(ink.data).resize(w, h).png().toBuffer(), left: (W - w) >> 1, top: (H - h) >> 1 }]).greyscale().raw().toBuffer();
  const soft = await sharp(flat, { raw: { width: W, height: H, channels: 1 } }).blur(7).greyscale().raw().toBuffer();
  const out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { out[i * 3] = flat[i]; out[i * 3 + 1] = soft[i]; }
  const i = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(1024, 512).webp({ quality: 92, smartSubsample: true }).toFile(path.join(ROOT, `public/media/v4/world/${name}.webp`));
  // the same word as a stencil for the page (styles/welcome.css), cut close
  const cut = await sharp(ink.data).resize({ width: 1200 }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(cut.info.width * cut.info.height * 4);
  for (let q = 0; q < cut.info.width * cut.info.height; q++) rgba[q * 4 + 3] = cut.data[q * cut.info.channels];
  await sharp(rgba, { raw: { width: cut.info.width, height: cut.info.height, channels: 4 } }).webp({ quality: 90, alphaQuality: 90 }).toFile(path.join(ROOT, `public/media/v4/world/${name}-cut.webp`));
  console.log(`${cut.info.width}x${cut.info.height}`, name, `${w}x${h}`, Math.round(i.size / 1024), 'KB');
}
await browser.close();
