import { createElement, Fragment, type CSSProperties } from 'react';

/**
 * Split-text reveal. Latin text can split by character; Arabic and Urdu always
 * split by word so letter joining and shaping are never broken.
 * The readable text is kept intact for assistive technology and search.
 */
export function Split({
  text,
  as = 'span',
  className = '',
  chars = false,
  lang,
  delay = 0,
  id,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  className?: string;
  chars?: boolean;
  lang?: string;
  delay?: number;
  id?: string;
}) {
  const byChar = chars && (!lang || lang === 'en');
  const words = text.split(' ');
  let i = 0;
  const visual = words.map((w, wi) => {
    const content = byChar
      ? w.split('').map((ch, ci) => (
          <span className="w" key={ci}>
            <span style={{ ['--i' as string]: i++ } as CSSProperties}>{ch}</span>
          </span>
        ))
      : (
          <span className="w">
            <span style={{ ['--i' as string]: i++ } as CSSProperties}>{w}</span>
          </span>
        );
    return (
      <Fragment key={wi}>
        <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{content}</span>
        {wi < words.length - 1 ? ' ' : null}
      </Fragment>
    );
  });
  return createElement(
    as,
    { className: `split ${className}`, style: { ['--d' as string]: `${delay}s` } as CSSProperties, id },
    <span className="sr-only">{text}</span>,
    <span aria-hidden="true">{visual}</span>,
  );
}
