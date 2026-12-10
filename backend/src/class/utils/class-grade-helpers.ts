// backend/src/class/utils/class-grade-helpers.ts
//
// Letter grades from a percentage (the usual Bangladesh scale, GPA out of 5).

export interface GradeBand {
  min: number;
  letter: string;
  point: number;
}

export const GRADE_SCALE: GradeBand[] = [
  { min: 80, letter: 'A+', point: 5 },
  { min: 70, letter: 'A', point: 4 },
  { min: 60, letter: 'A-', point: 3.5 },
  { min: 50, letter: 'B', point: 3 },
  { min: 40, letter: 'C', point: 2 },
  { min: 33, letter: 'D', point: 1 },
  { min: 0, letter: 'F', point: 0 },
];

// Below this percentage the grade is F (fail).
export const PASS_PERCENT = 33;

export interface Grade {
  letter: string;
  point: number;
  passed: boolean;
}

// null when there is no percentage yet (nothing graded).
export function gradeOf(percent: number | null | undefined): Grade | null {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return null;

  const value = Math.max(0, percent);
  const band = GRADE_SCALE.find((b) => value >= b.min) ?? GRADE_SCALE[GRADE_SCALE.length - 1];

  return { letter: band.letter, point: band.point, passed: value >= PASS_PERCENT };
}