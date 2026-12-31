// The client's product pictures, in the sizes the site needs.
//   node studio/photos.mjs <folder with c03/ and c08/>
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.join(import.meta.dirname, '..'), PICS = path.join(ROOT, 'public/media/v4/pics'), INDEX = path.join(ROOT, 'lib/pictures.json');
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
  'photo/c08-full': ['c08/C08-1.jpg', [480, 960], true],
  'photo/c08-empty': ['c08/C08-2.jpg', [533, 1066], true],
};
/**
 * Real parts and plants, cut square out of the same pictures for the four kinds of supply.
 * box: left, top, size. lines: pointer lines of the drawing [x from, x to, y, half thickness], filled from the picture above and below.
 * wipe: boxes made white. copy: a box filled from the same rows a little to the right. Nothing else is changed.
 */
const PARTS = {
  'photo/part-sponges': { file: 'c03/C03-6.jpg', box: [470, 1140, 480], wipe: [[470, 1140, 480, 88], [470, 1140, 62, 160], [532, 1140, 34, 103], [663, 1140, 5, 130], [658, 1268, 8, 15]], copy: [[666, 1268, 8, 15, 10]] },
  'photo/part-baskets': { file: 'c03/C03-6.jpg', box: [0, 365, 640], lines: [[165, 183, 480, 9], [183, 640, 481, 3], [468, 487, 656, 9], [487, 640, 657, 3], [262, 281, 724, 9], [281, 640, 724, 3]] },
  'photo/part-lettuce': { file: 'c08/C08-7.jpg', box: [1100, 700, 600] },
  'photo/part-peppers': { file: 'c08/C08-4.jpg', box: [130, 560, 640] },
};
const src = process.argv[2], index = {};
fs.mkdirSync(path.join(PICS, 'photo'), { recursive: true });
await Promise.all(Object.entries(LIST).map(async ([name, [file, widths, white]]) => {
  const raw = fs.readFileSync(path.join(src, file)), m = await sharp(raw).metadata(), w = widths.at(-1);
  index[name] = { w, h: Math.round((m.height / m.width) * w), widths };
  // sharp drops camera data and colour profiles turn into sRGB
  await Promise.all(widths.flatMap((width) => [['avif', 58], ['webp', 82]].map(([ext, quality]) => (white ? sharp(raw).resize({ width }).linear(1.05, 0) : sharp(raw).resize({ width })).toColourspace('srgb')[ext]({ quality, effort: 5 }).toFile(path.join(PICS, `${name}-${width}.${ext}`)))));
}));
await Promise.all(Object.entries(PARTS).map(async ([name, { file, box: [x, y, size], lines = [], wipe = [], copy = [] }]) => {
  const { data, info } = await sharp(path.join(src, file)).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const at = (i, j) => (j * info.width + i) * 3;
  for (const [a, b, row, r] of lines) for (let i = a; i < b; i++) for (let j = row - r + 1; j < row + r; j++) for (let c = 0; c < 3; c++) {
    const k = (j - row + r) / (2 * r);
    data[at(i, j) + c] = data[at(i, row - r) + c] * (1 - k) + data[at(i, row + r) + c] * k;
  }
  for (const [a, b, w, h] of wipe) for (let j = b; j < b + h; j++) data.fill(255, at(a, j), at(a + w, j));
  for (const [a, b, w, h, dx] of copy) for (let j = b; j < b + h; j++) data.copy(data, at(a, j), at(a + dx, j), at(a + dx + w, j));
  const cut = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).extract({ left: x, top: y, width: size, height: size }).linear(1.05, 0).png().toBuffer();
  const widths = [320, size];
  index[name] = { w: size, h: size, widths };
  await Promise.all(widths.flatMap((width) => [['avif', 62], ['webp', 84]].map(([ext, quality]) => sharp(cut).resize({ width })[ext]({ quality, effort: 5 }).toFile(path.join(PICS, `${name}-${width}.${ext}`)))));
}));
const all = { ...JSON.parse(fs.readFileSync(INDEX, 'utf8')), ...index };
fs.writeFileSync(INDEX, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
console.log(Object.keys(index).length, 'pictures');
