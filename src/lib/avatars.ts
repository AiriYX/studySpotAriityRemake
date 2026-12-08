export const AVATARS = ['Leaf', 'Headphones', 'Winter hat', 'Glasses'] as const;

export const isAvatar = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < AVATARS.length;
