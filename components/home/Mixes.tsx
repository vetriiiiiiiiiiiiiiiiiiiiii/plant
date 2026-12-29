'use client';

import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { countCrops, presets, type Plan, type PresetKey } from '@/lib/catalogue';
import { comma, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { setShop } from '@/lib/shop';
import { track } from '@/lib/track';
import Pic from '../site/Pic';

/** Three ready-made C08. A tap takes the plants along to the product page. */
export default function Mixes({ lang, d }: { lang: Locale; d: { names: Dictionary['chooser']['presets']; crops: Dictionary['cat']['crops']; c08: string } }) {
  return (
    <ul className="mixes">
      {(Object.entries(presets.c08) as [PresetKey, Plan][]).map(([k, plan]) => (
        <li key={k}>
          <Link
            href={href(lang, 'c08')}
            onClick={() => {
              track('config_start', { model: 'c08' }, 'plan-c08');
              setShop((s) => ({ plans: { ...s.plans, c08: plan }, chosen: { ...s.chosen, c08: true }, moved: null }));
            }}
          >
            <Pic name={`mix/${k}`} alt={`${d.c08}${comma(lang)}${d.names[k]}`} sizes="(min-width: 43.75em) 31vw, 92vw" />
            <span className="h4">{d.names[k]}</span>
            <span className="muted">{listed(countCrops(plan).map(([c, n]) => `${d.crops[c]}\u00a0${n}`), lang)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
