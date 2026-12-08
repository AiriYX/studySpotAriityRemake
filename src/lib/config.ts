import type { LatLng } from './types';

/** City College of New York. Used for the weather and the map when we don't know where you are. */
export const CAMPUS: LatLng = { lat: 40.8196, lng: -73.95 };
export const CAMPUS_TIME_ZONE = 'America/New_York';

/** The calendar runs from 9 AM to 10 PM. */
export const FIRST_HOUR = 9;
export const LAST_HOUR = 22;
export const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => FIRST_HOUR + i);

export const SESSION_LENGTHS = [1, 2, 3];
export const MAX_PEOPLE = 8;
