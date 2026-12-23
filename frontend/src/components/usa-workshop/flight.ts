// frontend/src/components/usa-workshop/flight.ts
//
// Curve maths for the flight animations: where the plane is on a cubic
// Bezier at t (0 to 1), which way it points, and the part already flown.

export type Point = [number, number];
export type Curve = [Point, Point, Point, Point];

/** Plane icon in a 24 x 24 box, nose up. */
export const PLANE_PATH =
  'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z';

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const round = (n: number) => Math.round(n * 100) / 100;
const text = (p: Point) => `${round(p[0])} ${round(p[1])}`;

function split([p0, p1, p2, p3]: Curve, t: number) {
  const a = mix(p0, p1, t);
  const b = mix(p1, p2, t);
  const c = mix(p2, p3, t);
  const d = mix(a, b, t);
  const e = mix(b, c, t);
  return { a, d, e, at: mix(d, e, t) };
}

export function pointAt(curve: Curve, t: number): Point {
  const [x, y] = split(curve, t).at;
  return [round(x), round(y)];
}

/** The curve from its start to t, as an SVG path. */
export function flownPath(curve: Curve, t: number) {
  const { a, d, at } = split(curve, t);
  return `M${text(curve[0])} C${text(a)} ${text(d)} ${text(at)}`;
}

/** SVG transform that puts the plane at t, nose along the curve. */
export function planeTransform(curve: Curve, t: number, scale = 1) {
  const { d, e, at } = split(curve, t);
  const angle = (Math.atan2(e[1] - d[1], e[0] - d[0]) * 180) / Math.PI + 90;
  return `translate(${text(at)}) rotate(${round(angle)}) scale(${scale}) translate(-11.5 -12)`;
}
