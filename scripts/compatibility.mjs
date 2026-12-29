/** Writes docs/03-compatibility.md from lib/catalogue.ts. Run: npm run compat */
import fs from 'node:fs';
import * as c from '../lib/catalogue.ts';
import en from '../dictionaries/en.ts';

const PLACE = { desk: 'office and small homes', home: 'home' };
const word = (v) => (PLACE[v] ?? (v === true ? 'yes' : v === false ? 'no' : Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k} ${x}`).join(', ') : v));
const show = (f, unit = '') => (f.status === 'missing' ? '**missing**' : `${word(f.value)}${unit} (${f.status})`);
const fit = { yes: 'fits', no: 'does not fit', unknown: '**not confirmed**' };
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const sys = c.SYSTEMS;

const FACTS = {
  positions: ['Positions'], place: ['Made for'], colours: ['Colours'], lamp: ['Lamp'], slides: ['Lamp slides on its pole'], mark: ['Red mark for the water'],
  base: ['Base', ' mm'], rise: ['Base to lamp, pulled out', ' mm'], lampWide: ['Lamp, width', ' mm'],
  tank: ['Water it holds'], power: ['Power'], weight: ['Weight'], contents: ['In the box'], extras: ['Offered beside it'], warranty: ['Warranty'], stock: ['Stock'],
};
const all = [
  ...sys.flatMap((m) => Object.keys(FACTS).map((k) => c.models[m][k])),
  ...c.supplies.flatMap((s) => [s.pack, s.hasFood, s.stock]),
];
const n = (st) => all.filter((f) => f.status === st).length;
const open = [...c.CROPS.flatMap((k) => sys.filter((m) => c.cropFit[k][m] === 'unknown').map((m) => `${en.cat.crops[k]} in the ${m.toUpperCase()}`)),
  ...c.supplies.filter((s) => !s.crop).flatMap((s) => sys.filter((m) => s.fits[m] === 'unknown').map((m) => `${en.cat.supplies[s.sku].toLowerCase()} for the ${m.toUpperCase()}`))];
const plan = (p) => c.countCrops(p).map(([k, x]) => `${x} × ${en.cat.crops[k].toLowerCase()}`).join(', ');

const md = `# 3. Compatibility and data table

Generated from [lib/catalogue.ts](../lib/catalogue.ts) by \`npm run compat\`. Change the catalogue, never this file. The product pages, the comparison, the supplies shelf, the list, the reorder check and the server all read the same source.

**Status words.** *confirmed*: stated by the client, or readable on the client's own pictures and drawing. *provisional*: our working assumption, visible only while \`NEXT_PUBLIC_CATALOGUE=preview\`. *missing*: nobody has supplied it, and the site says "Not confirmed yet".

Today: ${n('confirmed')} confirmed, ${n('provisional')} provisional and ${n('missing')} missing facts below. Prices and delivery areas are missing for every item.

## The two products

${table(['Fact', ...sys.map((m) => en.cat.systems[m])], Object.entries(FACTS).map(([k, [name, unit]]) => [name, ...sys.map((m) => show(c.models[m][k], unit))]))}

Order codes: ${sys.flatMap((m) => c.coloursOf(m).map((x) => `\`${c.deviceCode(m, x)}\``)).join(', ')}.

## What grows in them

"Fits" means one thing only: the client's pictures show this plant growing in this product.

${table(['Plant', ...sys.map((m) => en.cat.systems[m]), 'Sold as'], c.CROPS.map((k) => [en.cat.crops[k], ...sys.map((m) => fit[c.cropFit[k][m]]), c.packsFor(k).map((s) => `\`${s.sku}\``).join(', ') || '–']))}

**Ready-made choices**

${table(['Product', 'Name', 'Plants'], sys.flatMap((m) => Object.entries(c.presets[m]).map(([k, p]) => [en.cat.systems[m], k, plan(p)])))}

## Supplies

${table(['Code', 'Item', 'Format', 'Pack', 'Seeds inside', 'Plant food inside', ...sys.map((s) => en.cat.systems[s]), 'Needs', 'Regions', 'Stock'], c.supplies.map((s) => [`\`${s.sku}\``, en.cat.supplies[s.sku], en.cat.formats[s.image], show(s.pack), s.hasSeeds ? 'yes' : 'no', show(s.hasFood), ...sys.map((x) => fit[s.fits[x]]), s.needs ? `\`${s.needs}\`` : '–', show(c.regionsOf(s.sku)), show(s.stock)]))}

## Waiting for an answer

${open.map((x) => `- ${x[0].toUpperCase()}${x.slice(1)}`).join('\n')}

Until somebody has tried it, the site shows these as "not confirmed" and does not let anybody order them together.

## What the rules do

1. \`unknown\` never counts as a yes. The item stays visible, says so, and cannot be added for that product.
2. Changing from one product to the other keeps every plant that also grows in the new one and names the rest with a reason (\`movePlan\`).
3. An order that is repeated later is checked again against this table (\`check\`). Items that no longer fit are left out and named.
4. The server repeats the same check before it accepts a request (\`cleanItems\`).
5. With \`NEXT_PUBLIC_CATALOGUE=live\`, anything that is not *confirmed* disappears from the shop.
`;
fs.writeFileSync(new URL('../docs/03-compatibility.md', import.meta.url), md);
console.log(`docs/03-compatibility.md: ${sys.length} products, ${c.CROPS.length} plants, ${c.supplies.length} supplies, ${n('confirmed')}/${n('provisional')}/${n('missing')} confirmed/provisional/missing`);
