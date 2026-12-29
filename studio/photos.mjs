// The client's product pictures, in the sizes the site needs.
//   node studio/photos.mjs <folder with c03/ and c08/>
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.join(import.meta.dirname, '..'), PICS = path.join(ROOT, 'public/media/v3/pics'), INDEX = path.join(ROOT, 'lib/pictures.json');
/** name: file, widths, shot on white. Those are laid on the page's own ground, so their background becomes pure white. */
const LIST = {
  'photo/c03-stone': ['c03/C03-7.jpg', [620, 1240]],
  'photo/c03-three': ['c03/C03-4.jpg', [600, 1215]],
  'photo/c03-peppers': ['c03/C03-1.jpg', [600, 1200], true],
  'photo/c03-empty': ['c03/C03-2.jpg', [532], true],
  'photo/c08-black': ['c08/C08-8.jpg', [1050, 2100]],
  'photo/c08-heights': ['c08/C08-6.jpg', [800, 1600]],
  'photo/c08-peppers': ['c08/C08-4.jpg', [896], true],
  'photo/c08-trio': ['c08/C08-7.jpg', [860, 1730], true],
  'photo/c08-empty': ['c08/C08-2.jpg', [533, 1066], true],
};
const src = process.argv[2], index = {};
fs.mkdirSync(path.join(PICS, 'photo'), { recursive: true });
await Promise.all(Object.entries(LIST).map(async ([name, [file, widths, white]]) => {
  const raw = fs.readFileSync(path.join(src, file)), m = await sharp(raw).metadata(), w = widths.at(-1);
  index[name] = { w, h: Math.round((m.height / m.width) * w), widths };
  // sharp drops camera data and colour profiles turn into sRGB
  await Promise.all(widths.flatMap((width) => [['avif', 58], ['webp', 82]].map(([ext, quality]) => (white ? sharp(raw).resize({ width }).linear(1.05, 0) : sharp(raw).resize({ width })).toColourspace('srgb')[ext]({ quality, effort: 5 }).toFile(path.join(PICS, `${name}-${width}.${ext}`)))));
}));
const all = { ...JSON.parse(fs.readFileSync(INDEX, 'utf8')), ...index };
fs.writeFileSync(INDEX, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
console.log(Object.keys(index).length, 'pictures');
