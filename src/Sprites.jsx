// Original artwork, drawn as inline SVG. Each sprite uses a 100 × 80 canvas.
const INK = '#26211f';

export function Moth({ className = '' }) {
  return (
    <svg className={`sprite moth-art ${className}`} viewBox="0 0 100 80" aria-hidden="true">
      <g className="wing wing-left">
        <path d="M46 34C32 6 6 6 4 26c-2 16 16 24 42 18z" fill="#ffd9a0" />
        <path d="M46 42C26 40 14 54 22 66c8 10 22-2 25-16z" fill="#f2a65e" />
        <circle cx="22" cy="26" r="7" fill="#d9583b" />
        <circle cx="22" cy="26" r="3" fill="#fff4e0" />
      </g>
      <g className="wing wing-right">
        <path d="M54 34C68 6 94 6 96 26c2 16-16 24-42 18z" fill="#ffd9a0" />
        <path d="M54 42c20-2 32 12 24 24-8 10-22-2-25-16z" fill="#f2a65e" />
        <circle cx="78" cy="26" r="7" fill="#d9583b" />
        <circle cx="78" cy="26" r="3" fill="#fff4e0" />
      </g>
      <path d="M44 18C40 8 34 5 29 6M56 18c4-10 10-13 15-12" stroke="#fff4e0" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <ellipse cx="50" cy="52" rx="10" ry="22" fill="#f7e3c3" />
      <path d="M41 56h18M42 64h16" stroke="#d9a873" strokeWidth="3" />
      <ellipse cx="50" cy="30" rx="16" ry="14.5" fill="#fff4e0" />
      <circle cx="43.5" cy="28" r="4.6" fill={INK} />
      <circle cx="56.5" cy="28" r="4.6" fill={INK} />
      <circle cx="45" cy="26.4" r="1.6" fill="#fff" />
      <circle cx="58" cy="26.4" r="1.6" fill="#fff" />
      <ellipse className="mouth" cx="50" cy="37" rx="4" ry="2.4" fill="#a83a2a" />
    </svg>
  );
}

function Mothball() {
  return (
    <svg className="sprite" viewBox="0 0 100 80" aria-hidden="true">
      <g className="roll">
        <circle cx="50" cy="42" r="30" fill="#eef6ff" stroke="#8fb0d0" strokeWidth="4" />
        <path d="M30 34q8-14 22-14M66 60q8-6 9-16" stroke="#b9d0e6" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="36" cy="56" r="3" fill="#b9d0e6" />
      </g>
      <path d="M33 33l11 5M67 33l-11 5" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <circle cx="41" cy="42" r="4" fill={INK} />
      <circle cx="59" cy="42" r="4" fill={INK} />
      <path d="M42 56q8-6 16 0" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Needle() {
  return (
    <svg className="sprite" viewBox="0 0 100 80" aria-hidden="true">
      <path d="M72 18C96 26 92 52 72 50s-20 24-44 24" stroke="#ffcf4a" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M14 66 62 14q10-9 18-2t-2 17L20 71z" fill="#dfe7ee" stroke="#7d8fa0" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M69 17l5 5" stroke="#7d8fa0" strokeWidth="5" strokeLinecap="round" />
      <circle cx="50" cy="33" r="3.8" fill={INK} />
      <circle cx="59" cy="41" r="3.8" fill={INK} />
      <path d="M44 42q1 7 8 8" stroke={INK} strokeWidth="3.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Spider() {
  return (
    <svg className="sprite" viewBox="0 0 100 80" aria-hidden="true">
      <path
        d="M34 38 14 22 6 34M32 46 10 44 4 56M34 54 16 62l-2 12M66 38l20-16 8 12M68 46l22-2 6 12M66 54l18 8 2 12"
        stroke="#8a5bb0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none"
      />
      <circle cx="50" cy="46" r="23" fill="#6b3f8f" />
      <path d="M38 62l12-8 12 8" stroke="#c9a4e6" strokeWidth="4" strokeLinejoin="round" fill="none" />
      <circle cx="42" cy="40" r="7" fill="#fff" />
      <circle cx="58" cy="40" r="7" fill="#fff" />
      <circle cx="43" cy="42" r="3.4" fill={INK} />
      <circle cx="57" cy="42" r="3.4" fill={INK} />
      <circle cx="34" cy="30" r="3" fill="#fff" />
      <circle cx="66" cy="30" r="3" fill="#fff" />
    </svg>
  );
}

function Kitten() {
  return (
    <svg className="sprite" viewBox="0 0 100 80" aria-hidden="true">
      <path d="M22 36 20 6l22 14M78 36 80 6 58 20" fill="#4a4550" />
      <path d="M26 24V13l9 6M74 24V13l-9 6" fill="#f3a3b0" />
      <ellipse cx="50" cy="44" rx="32" ry="29" fill="#5d5766" />
      <path d="M50 16v12M41 18l2 8M59 18l-2 8" stroke="#38333e" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="50" cy="57" rx="15" ry="11" fill="#f4eee9" />
      <circle cx="37" cy="41" r="8" fill="#c8ec5a" />
      <circle cx="63" cy="41" r="8" fill="#c8ec5a" />
      <ellipse cx="37" cy="41" rx="3" ry="6.5" fill={INK} />
      <ellipse cx="63" cy="41" rx="3" ry="6.5" fill={INK} />
      <path d="M46 51h8l-4 5z" fill="#e5788a" />
      <path d="M50 56v3q-5 5-9 1M50 59q5 5 9 1" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M20 52 4 49M20 58 5 62M80 52l16-3M80 58l15 4" stroke="#f4eee9" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const PEST_ART = { mothball: Mothball, needle: Needle, spider: Spider, kitten: Kitten };
export function Pest({ kind }) {
  const Art = PEST_ART[kind];
  return <Art />;
}

/** The ragged hole left in an eaten patch. */
export function Hole() {
  return (
    <svg className="hole" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="hole-gap" d="M14 22l12-10 13 6 13-9 14 8 14-4 9 15-4 13 7 13-7 12 4 14-14 9-13-5-12 8-13-7-14 5-10-13 5-13-8-13 7-13z" />
      <path className="hole-thread" d="M26 12q6 12 16 9M80 13q-8 6-4 15M88 66q-14-2-14 8M37 85q0-12-10-13M11 41q12 4 12 13" />
    </svg>
  );
}
