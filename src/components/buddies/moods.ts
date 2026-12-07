/** Each click moves a buddy to the next mood, then back to normal. */
export const MOODS = ['shake', 'sleep', 'rush', 'dance', 'idea'] as const;
export type Mood = (typeof MOODS)[number];

export const nextMood = (mood?: Mood): Mood | undefined =>
  mood ? MOODS[MOODS.indexOf(mood) + 1] : MOODS[0];

/** What the buddy says when you click it into this mood. */
export const MOOD_LINES: Record<Mood, string> = {
  shake: 'Too much coffee!',
  sleep: 'Five more minutes',
  rush: 'I’m so late!',
  dance: 'Finals are over!',
  idea: 'Library. Now.',
};

/** How screen readers describe it. */
export const MOOD_LABELS: Record<Mood, string> = {
  shake: 'shaking',
  sleep: 'sleeping',
  rush: 'rushing',
  dance: 'dancing',
  idea: 'having an idea',
};
