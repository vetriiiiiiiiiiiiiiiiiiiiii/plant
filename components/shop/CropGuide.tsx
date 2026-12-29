'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CROPS, cropFit, cropGroup, packsFor, type Crop, type Fit } from '@/lib/catalogue';
import { comma } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { CropIcon } from './Crop';

/** Pick a crop, see which garden it is planned for and which pack it comes in. */
export default function CropGuide({ lang, d, cat }: { lang: Locale; d: Dictionary['gardens']; cat: Pick<Dictionary['cat'], 'crops' | 'groups' | 'systems' | 'supplies' | 'formats'> }) {
  const [c, setC] = useState<Crop>('basil');
  const word = (f: Fit) => ({ yes: d.fitYes, no: d.fitNo, unknown: d.fitUnknown })[f];
  const cls = (f: Fit) => ({ yes: 'st st-plan', no: 'st st-no', unknown: 'st' })[f];
  return (
    <div className="cropg grid">
      <div className="cropg-all" role="group" aria-label={d.cropsTitle}>
        {CROPS.map((k) => (
          <button key={k} type="button" aria-pressed={c === k} onClick={() => setC(k)}>
            <CropIcon crop={k} size={72} />
            <span>{cat.crops[k]}</span>
          </button>
        ))}
      </div>
      <div className="cropg-one" aria-live="polite">
        <h3 className="h3">{cat.crops[c]}</h3>
        <p className="muted">{cat.groups[cropGroup[c]]}</p>
        <dl className="facts">
          {(['g12', 'g30'] as const).map((g) => (
            <div key={g}>
              <dt>{cat.systems[g]}</dt>
              <dd><span className={cls(cropFit[c][g])}>{word(cropFit[c][g])}</span></dd>
            </div>
          ))}
          <div>
            <dt>{d.inPacks}</dt>
            <dd>
              {packsFor(c).map((p) => (
                <Link key={p.sku} className="link" href={href(lang, `supplies/${p.category}#${p.sku}`)}>
                  {cat.supplies[p.sku]}{comma(lang)}{cat.formats[p.image]}
                </Link>
              ))}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
