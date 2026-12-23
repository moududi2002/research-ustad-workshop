// src/data/usa-undergrad/activities.ts
//
// Live activities of the workshop "Undergraduate Study in the USA".
// Questions and options are defined in the backend
// (classroom-live/activities/definitions/usa-undergrad.activities.ts).

export const USA_CLASSROOM_KEY = 'usa-undergrad-workshop';
export const USA_CLASSROOM_BASE = '/classroom/undergraduate-usa/workshop';
export const USA_CLASS_SLUG = 'class-01';
export const USA_DECK_PATH = `${USA_CLASSROOM_BASE}/${USA_CLASS_SLUG}`;

export interface UsaActivity {
  slug: string;
  joinPath: string;
  /** Short name on the phone and in Classroom Management */
  label: string;
}

const activity = (n: number, slug: string, label: string): UsaActivity => ({
  slug,
  joinPath: `${USA_DECK_PATH}/activity-${n}`,
  label,
});

export const USA_START = activity(1, 'usa-ug-start', 'Your starting point');
export const USA_PROFILE = activity(2, 'usa-ug-profile', 'Build your student profile');
export const USA_ACTIONS = activity(3, 'usa-ug-actions', 'Your next 3 actions');
export const USA_QUESTIONS = activity(4, 'usa-ug-questions', 'Ask your question');

export const USA_ACTIVITIES = [USA_START, USA_PROFILE, USA_ACTIONS, USA_QUESTIONS];
