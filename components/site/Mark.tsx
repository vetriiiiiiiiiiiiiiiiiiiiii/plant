import { CHANNELS, COLOURS, COPPER, LEAVES, MARK_BOX, NODES, SAND, WORD, WORD_BOX } from '@/lib/logo';

/**
 * The MazraRobo mark: sprout, two pages of land in sand and copper, channels with sensor nodes.
 * Greens follow --leaf, so the mark stays clear on dark ground. `id` keeps the gradients of several marks apart.
 */
export default function Mark({ id, className = 'mark' }: { id: string; className?: string }) {
  return (
    <svg className={className} viewBox={MARK_BOX} aria-hidden="true">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="1049" y1="0" x2="1764" y2="0">
        {[0, 0.38, 0.72, 1].map((o, i) => (
          <stop key={o} offset={o} stopColor={COLOURS.copper[i]} />
        ))}
      </linearGradient>
      <linearGradient id={`${id}n`} x2="1" y2="1">
        <stop stopColor={COLOURS.node[0]} />
        <stop offset="1" stopColor={COLOURS.node[1]} />
      </linearGradient>
      <path className="mark-sand" fill={COLOURS.sand} d={SAND.join('')} />
      <path className="mark-copper" fill={`url(#${id})`} d={COPPER.join('')} />
      <path className="mark-lines mark-leaf" d={CHANNELS.join('')} />
      <path className="mark-sprout mark-leaf" d={LEAVES.join('')} />
      {NODES.map(([x, y, o, i]) => (
        <g key={x} className="mark-node">
          <circle cx={x} cy={y} r={o} fill={`url(#${id}n)`} />
          <circle className="mark-leaf" cx={x} cy={y} r={i} />
        </g>
      ))}
    </svg>
  );
}

/** MAZRAROBO in the letters of the logo. The same in every language. */
export function Word() {
  return (
    <svg className="word" viewBox={WORD_BOX} aria-hidden="true">
      <path fill="currentColor" stroke="currentColor" strokeWidth="12" strokeLinejoin="round" fillRule="evenodd" d={WORD} />
    </svg>
  );
}
