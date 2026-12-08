export type Person = { id: string; name: string; avatar?: number; bio?: string };

export type StudyPartner = Person & { sessions: number };

export type LatLng = { lat: number; lng: number };

export type PlaceKind = 'Library' | 'Café' | 'Outdoors' | 'Other';

/** A study spot on the group's list. `custom` means someone added it. */
export type Spot = LatLng & { id: string; name: string; kind: PlaceKind; custom?: boolean };

/** A start time: a day like "2026-12-10" and an hour from 0 to 23. */
export type StartTime = { day: string; hour: number };

/** A start time plus how many hours it lasts. */
export type Session = StartTime & { len: number };

/** The confirmed session. It is a snapshot, so later votes or edits don't move it. */
export type Decided = Session & { spot: Spot; who: string[] };

/**
 * Everything a group shares. This is what gets saved and packed into invite links,
 * so renaming a field here breaks links that people have already sent.
 */
export type Plan = {
  group: string;
  people: Person[];
  spots: Spot[];
  /** Person id -> the hours they are free, as slot keys like "2026-12-10@16". */
  free: Record<string, string[]>;
  /** Spot id -> ids of the people who voted for it. */
  votes: Record<string, string[]>;
  decided?: Decided;
};
