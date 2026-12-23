// src/components/usa-undergrad/UsaFlag.tsx
//
// The flag of the United States with a gentle wave, drawn in the official
// proportions: 13 stripes, a 7-stripe canton and 50 stars.

const W = 190;
const H = 100;
const STRIPE = H / 13;
const CANTON_W = 76;
const CANTON_H = STRIPE * 7;

const lift = (x: number) => 4.5 * Math.sin((x / W) * Math.PI * 2);
const n = (v: number) => Math.round(v * 100) / 100;

/** A band between two heights that follows the wave. */
function band(top: number, bottom: number, width: number) {
  const xs = Array.from({ length: 17 }, (_, i) => (width * i) / 16);
  const edge = (points: number[], y: number) => points.map((x) => `${n(x)} ${n(y + lift(x))}`).join('L');
  return `M${edge(xs, top)}L${edge([...xs].reverse(), bottom)}Z`;
}

function star(cx: number, cy: number, r: number) {
  return `M${Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const radius = i % 2 ? r * 0.382 : r;
    return `${n(cx + radius * Math.cos(a))} ${n(cy + radius * Math.sin(a))}`;
  }).join('L')}Z`;
}

const RED = [0, 2, 4, 6, 8, 10, 12].map((i) => band(i * STRIPE, (i + 1) * STRIPE, W)).join('');
const STARS = Array.from({ length: 9 }, (_, row) =>
  Array.from({ length: row % 2 ? 5 : 6 }, (_, col) => {
    const x = (CANTON_W / 12) * (row % 2 ? 2 * col + 2 : 2 * col + 1);
    return star(x, (CANTON_H / 10) * (row + 1) + lift(x), 3.08);
  }).join(''),
).join('');

export default function UsaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox={`-1 -6 ${W + 2} ${H + 12}`} className={className} role="img" aria-label="Flag of the United States">
      <defs>
        <linearGradient id="usa-flag-fold">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.24" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#0b1626" stopOpacity="0.16" />
          <stop offset="0.76" stopColor="#0b1626" stopOpacity="0.02" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <path d={band(0, H, W)} fill="#fff" />
      <path d={RED} fill="#b22234" />
      <path d={band(0, CANTON_H, CANTON_W)} fill="#3c3b6e" />
      <path d={STARS} fill="#fff" />
      <path d={band(0, H, W)} fill="url(#usa-flag-fold)" />
    </svg>
  );
}
