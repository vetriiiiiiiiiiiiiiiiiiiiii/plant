/** Writes docs/03-compatibility.md from lib/catalogue.ts. Run: npm run compat */
import fs from 'node:fs';
import * as c from '../lib/catalogue.ts';
import en from '../dictionaries/en.ts';

const show = (f, unit = '') => (f.status === 'missing' ? '**missing**' : `${Array.isArray(f.value) ? f.value.join(', ') : f.value}${unit} (${f.status})`);
const fit = { yes: 'fits', no: 'does not fit', unknown: '**not confirmed**' };
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const sys = c.SYSTEMS;
const codes = c.PLANTS.flatMap((plant) => c.CASINGS.flatMap((casing) => c.FINISHES.map((finish) => ({ plant, casing, finish }))));
const ok = codes.filter(c.comboOk);

const all = [
  ...Object.entries(c.finishesFor).map(([k, f]) => [`finishes, ${k} casing`, f]),
  ...Object.entries(c.tabletop).map(([k, f]) => [`tabletop, ${k}`, f]),
  ...c.GARDENS.flatMap((g) => Object.entries(c.gardens[g]).filter(([, f]) => f?.status).map(([k, f]) => [`${g}, ${k}`, f])),
  ...c.supplies.flatMap((s) => [['pack', s.pack], ['contains plant food', s.hasFood], ['stock', s.stock]].map(([k, f]) => [`${s.sku}, ${k}`, f])),
];
const n = (st) => all.filter(([, f]) => f.status === st).length;

const md = `# 3. Compatibility and data table

Generated from [lib/catalogue.ts](../lib/catalogue.ts) by \`npm run compat\`. Change the catalogue, never this file. The product pages, the comparison, the supplies shelf, the list, the reorder check and the server all read the same source.

**Status words.** *confirmed*: stated in the brief. *provisional*: our working assumption, visible only while \`NEXT_PUBLIC_CATALOGUE=preview\`. *missing*: nobody has supplied it, and the site says "Not confirmed yet".

Today: ${n('confirmed')} confirmed, ${n('provisional')} provisional, ${n('missing')} missing facts below. Prices and delivery areas are missing for every item.

## Tabletop plants

${table(['Casing', 'Finishes'], c.CASINGS.map((k) => [en.cat.casings[k], show({ ...c.finishesFor[k], value: c.finishesFor[k].value.map((f) => en.cat.finishes[f].name) })]))}

${ok.length} of ${codes.length} combinations can be chosen. The others show a message and keep the valid part of the choice.

${table(['Code', 'Plant', 'Casing', 'Finish', 'Picture'], ok.map((x) => [`\`${c.configCode(x)}\``, `${en.cat.plants[x.plant].name} (*${c.LATIN[x.plant]}*)`, en.cat.casings[x.casing], en.cat.finishes[x.finish].name, `\`selector/${c.configImage(x)}\``]))}

${table(['Fact', 'Value'], Object.entries(c.tabletop).map(([k, f]) => [k, show(f)]))}

## Home gardens

${table(['Fact', ...c.GARDENS.map((g) => en.cat.systems[g])], ['positions', 'allowance', 'place', 'footprint', 'height', 'water', 'tank', 'light', 'power', 'contents', 'extras', 'warranty'].map((k) => [k === 'allowance' ? 'included starters (allowance)' : k, ...c.GARDENS.map((g) => show(c.gardens[g][k]))]))}

Growing positions and included starters are two separate numbers. The site never derives one from the other.

### Crops

${table(['Crop', ...c.GARDENS.map((g) => en.cat.systems[g]), 'Sold in'], c.CROPS.map((k) => [en.cat.crops[k], ...c.GARDENS.map((g) => fit[c.cropFit[k][g]]), c.packsFor(k).map((s) => `\`${s.sku}\``).join(', ')]))}

## Supplies

${table(['Code', 'Item', 'Format', 'Pack', 'Seeds inside', 'Plant food inside', ...sys.map((s) => en.cat.systems[s]), 'Needs', 'Regions', 'Stock'], c.supplies.map((s) => [`\`${s.sku}\``, en.cat.supplies[s.sku], en.cat.formats[s.image], show(s.pack), s.hasSeeds ? 'yes' : 'no', show(s.hasFood), ...sys.map((x) => fit[s.fits[x]]), s.needs ? `\`${s.needs}\`` : '–', show(c.regionsOf(s.sku)), show(s.stock)]))}

## What the rules do

1. \`fits: 'unknown'\` never counts as a yes. The item shows "Not confirmed for this system", and it cannot be added for that system.
2. Moving from one garden to the other keeps every valid starter and lists the rest with a reason (\`moveStarters\`).
3. An order that is repeated later is checked again against this table (\`check\`). Items that no longer fit are left out and named.
4. The server repeats the same check before it accepts a request (\`cleanItems\`).
5. With \`NEXT_PUBLIC_CATALOGUE=live\`, anything that is not *confirmed* disappears from the shop.
`;
fs.writeFileSync(new URL('../docs/03-compatibility.md', import.meta.url), md);
console.log(`docs/03-compatibility.md: ${ok.length} combinations, ${c.supplies.length} supplies, ${n('confirmed')}/${n('provisional')}/${n('missing')} confirmed/provisional/missing`);
