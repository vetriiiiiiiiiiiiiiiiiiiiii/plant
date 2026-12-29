'use client';

import { useState } from 'react';
import Link from 'next/link';
import { countStarters, cropFit, CROPS, gardens, presets, type Garden } from '@/lib/catalogue';
import { fill, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useShop } from '@/lib/shop';
import type { Dictionary } from '@/dictionaries';
import Tray from '../shop/Tray';

/** Positions and included starters are two different numbers. This shows both, for both gardens. */
type Props = { lang: Locale; d: Dictionary['garden']; systems: Dictionary['cat']['systems']; crops: Dictionary['cat']['crops']; cropsTitle: string };
export default function StartTray({ lang, d, systems, crops, cropsTitle }: Props) {
  const [g, setG] = useState<Garden>('g12');
  const own = useShop().starters[g];
  const s = countStarters(own) ? own : presets[g].mixed;
  const n = countStarters(s);
  const all = gardens[g].positions.value!;
  return (
    <div className="stray">
      <div className="seg" role="group" aria-label={d.switch}>
        {(['g12', 'g30'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={g === k} onClick={() => setG(k)}>{systems[k]}</button>
        ))}
      </div>
      <Tray garden={g} starters={s} label={`${systems[g]}. ${d.positions}: ${all}. ${fill(d.count, { n, max: gardens[g].allowance.value ?? 0 })}`} />
      <p className="tray-key">
        <span className="st st-yes">{d.legendPlanted}: <b className="num">{n}</b></span>
        <span className="st">{d.legendOpen}: <b className="num">{all - n}</b></span>
      </p>
      <dl className="tray-crops">
        <dt className="h4">{cropsTitle}</dt>
        <dd>{listed(CROPS.filter((c) => cropFit[c][g] === 'yes').map((c) => crops[c]), lang)}</dd>
      </dl>
      <Link className="btn btn-2" href={`${href(lang, `gardens/${g.slice(1)}`)}#starters`}>{d.startersTitle}</Link>
    </div>
  );
}
