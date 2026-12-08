import { CAMPUS } from './config';
import { walkText, type Place } from './places';
import { nearbyStudyPlaces } from './placeSearch';
import type { LatLng } from './types';

export type GeminiPick = { place: Place; reason: string; walk: string };

const PROBLEMS: Record<string, string> = {
  'no-key': 'Gemini isn’t set up yet. Add GEMINI_API_KEY to .env.local.',
  'bad-key': 'Google didn’t accept the Gemini key. Check it in .env.local.',
  busy: 'Gemini is busy. Try again in a minute.',
  nowhere: 'No new cafés or libraries found nearby.',
};

export const problemText = (error: unknown) =>
  (error instanceof Error && PROBLEMS[error.message]) || 'Gemini couldn’t answer. Try again.';

/** Finds real places nearby, then has Gemini choose one, so it can't make a place up. */
export async function askGemini(
  me: LatLng | null,
  session: string,
  isTaken: (place: Place) => boolean,
): Promise<GeminiPick> {
  const places = (await nearbyStudyPlaces(me ?? CAMPUS)).filter(place => !isTaken(place));
  if (!places.length) throw new Error('nowhere');

  const response = await fetch('/api/gemini-pick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session,
      places: places.map(place => `${place.name} (${place.kind}, ${walkText(place, me)})`),
    }),
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  const place = places[answer.index];
  return { place, reason: answer.reason, walk: walkText(place, me) };
}
