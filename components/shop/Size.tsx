/** The C03 from the front with the measurements of the product drawing, in millimetres. */
export default function Size({ label }: { label: string }) {
  const L = 'var(--ink)';
  const dim = { stroke: 'var(--water)', strokeWidth: 1.4, fill: 'none' } as const;
  const word = { fontSize: 17, fill: 'var(--ink)', fontFamily: 'var(--font-plexsans), sans-serif' } as const;
  return (
    <svg className="size" viewBox="-104 -34 306 520" role="img" aria-label={label} direction="ltr">
      <g fill="var(--paper)" stroke={L} strokeWidth="1.8" strokeLinejoin="round">
        {/* pole in four steps, seen behind the base */}
        <path d="M-9 122V338h18V122z" /><path d="M-7.500 62v60h15V62z" /><path d="M-6 28v34H6V28z" />
        {/* lamp */}
        <path d="M-60 24c0-3 2-5 5-6 9-3 9-12 14-14C-30 1-15 0 0 0s30 1 41 4c5 2 5 11 14 14 3 1 5 3 5 6 0 1-1 2-3 2H-57c-2 0-3-1-3-2z" />
        {/* base, lid and feet */}
        <path d="M-44 440l3 11h9l3-10zM44 440l-3 11h-9l-3-10z" />
        <path d="M-60 351c0 40 2 60 8 76 5 12 14 15 26 15h52c12 0 21-3 26-15 6-16 8-36 8-76z" />
        <path d="M-60 351c0-5 3-7 8-7H52c5 0 8 2 8 7z" fill="var(--paper-3)" />
        <path d="M-30 351l5 15c1 3 3 4 6 4h38c3 0 5-1 6-4l5-15z" fill="var(--paper-3)" />
        {/* three domes and the red mark */}
        <path d="M-46 344l5-17c1-4 3-5 6-5h8c3 0 5 1 6 5l5 17zM16 344l5-17c1-4 3-5 6-5h8c3 0 5 1 6 5l5 17zM-15 345l5-20c1-4 3-5 6-5h8c3 0 5 1 6 5l5 20z" fill="none" strokeWidth="1.300" />
      </g>
      <g {...dim}>
        <path d="M-60-16V-6M60-16V-6M-60-11H60" />
        <path d="M70 26h34M70 345h34M96 26v319" />
        <path d="M70 451h34M96 345v106" />
        <path d="M-60 462v12M60 462v12M-60 468H60" />
      </g>
      <g {...word} textAnchor="middle"><text x="0" y="-19">120</text><text x="0" y="486">120</text></g>
      <g {...word}><text x="106" y="191">319.3</text><text x="106" y="404">106</text></g>
    </svg>
  );
}
