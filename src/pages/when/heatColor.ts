/** Pastel blue for one person free (or just you), up to green for almost everyone. Everyone free is orange. */
export function heatColor(freeCount: number, groupSize: number) {
  if (groupSize === 1) return '#C3E0F3';
  if (freeCount === groupSize) return 'var(--orange)';
  const greenness = Math.round((100 * (freeCount - 1)) / Math.max(1, groupSize - 2));
  return `color-mix(in oklab, #2F7A80 ${greenness}%, #C3E0F3)`;
}
