// backend/src/class/classroom-live/activities/percents.ts

/** Largest-remainder rounding so percentages always add up to 100. */
export function toPercents(ids: string[], counts: Record<string, number>): Record<string, number> {
  const total = ids.reduce((s, id) => s + (counts[id] ?? 0), 0);
  const out: Record<string, number> = {};
  if (!total) {
    ids.forEach((id) => (out[id] = 0));
    return out;
  }
  const raw = ids.map((id) => {
    const exact = ((counts[id] ?? 0) * 100) / total;
    return { id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let left = 100 - raw.reduce((s, r) => s + r.floor, 0);
  raw.forEach((r) => (out[r.id] = r.floor));
  [...raw]
    .sort((a, b) => b.rem - a.rem)
    .forEach((r) => {
      if (left > 0) {
        out[r.id] += 1;
        left -= 1;
      }
    });
  return out;
}
