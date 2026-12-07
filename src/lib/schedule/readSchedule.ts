import { readCalendarFile } from './readCalendarFile';
import { readPdf } from './readPdf';
import type { FoundEvent } from './types';

const MAX_BYTES = 15e6;

/**
 * Finds classes and events in a file. It is read here in the browser and never uploaded.
 * Errors are written for the student to read.
 */
export async function readSchedule(file: File): Promise<FoundEvent[]> {
  if (file.size > MAX_BYTES) {
    throw new Error('That file is over 15 MB. Try exporting just your schedule.');
  }
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    return readPdf(await file.arrayBuffer());
  }
  if (/\.(ics|ical)$/i.test(file.name) || file.type === 'text/calendar') {
    return readCalendarFile(await file.text());
  }
  throw new Error('Use an .ics calendar file or a PDF of your schedule.');
}
