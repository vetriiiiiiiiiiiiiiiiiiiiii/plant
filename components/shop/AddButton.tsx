'use client';

import { useState } from 'react';
import Link from 'next/link';
import { href, type Locale } from '@/lib/i18n';
import { addItem } from '@/lib/shop';
import type { System } from '@/lib/catalogue';

/** Add one supply for a named system. */
export default function AddSupply({ lang, sku, system, t }: { lang: Locale; sku: string; system: System; t: { add: string; added: string; view: string; name: string } }) {
  const [n, setN] = useState(0);
  return (
    <div className="add">
      <button
        type="button"
        className="btn btn-2"
        aria-label={`${t.add}: ${t.name}`}
        onClick={() => {
          addItem({ kind: 'supply', sku, system, qty: 1 });
          setN(n + 1);
        }}
      >
        {t.add}
      </button>
      <p role="status" className="done-line" key={n}>
        {n > 0 && (
          <>
            {t.added} <Link className="link" href={href(lang, 'list')}>{t.view}</Link>
          </>
        )}
      </p>
    </div>
  );
}
