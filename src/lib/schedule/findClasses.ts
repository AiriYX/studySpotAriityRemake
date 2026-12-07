import { newId } from '../text';
import {
  findDaysBeside,
  findTimeRanges,
  isDayHeading,
  toDayNumber,
  uniqueSorted,
} from './classTimes';
import type { TextChunk, TextLine } from './readPdf';
import type { FoundEvent, WeeklyTime } from './types';

const MAX_CLASSES = 30;
const COURSE_CODE = /\b[A-Z]{2,5}[\s-]?\d{3,5}[A-Z]?\b/; // "CSC 220", "BIO-101L"
const LINES_TO_SEARCH = 8;
const GRID_CELL_HEIGHT = 60;

type ClassTime = WeeklyTime & { title: string };
type DayColumn = { center: number; day: number };

/**
 * Finds classes in the two layouts schools use: lists ("MoWe 2:00PM - 3:15PM")
 * and week grids with the days across the top.
 */
export function findClasses(pages: TextLine[][]): FoundEvent[] {
  const classes = pages.flatMap(lines => {
    let columns: DayColumn[] = [];
    return lines.flatMap((line, lineNumber) => {
      const headings = line.chunks.filter(chunk => isDayHeading(chunk.text));
      if (headings.length >= 3) {
        columns = headings.map(toDayColumn);
        return [];
      }
      const fromList = findInList(lines, lineNumber);
      if (fromList.length || !columns.length) return fromList;
      return findInGrid(lines, lineNumber, columns);
    });
  });
  return mergeDays(classes).slice(0, MAX_CLASSES);
}

/** List layout: the days are written next to the time. */
function findInList(lines: TextLine[], lineNumber: number): ClassTime[] {
  return findTimeRanges(lines[lineNumber].text).flatMap(range => {
    const beside = findDaysBeside(range);
    if (!beside) return [];
    const linesAbove = lines.slice(Math.max(0, lineNumber - LINES_TO_SEARCH), lineNumber).reverse();
    const title =
      firstCourseName([beside.lead, ...linesAbove.map(line => line.text)]) ||
      tidy(beside.lead) ||
      'Class';
    return [{ title, days: beside.days, from: range.from, to: range.to }];
  });
}

/** Grid layout: the column a time sits in tells us its day. */
function findInGrid(lines: TextLine[], lineNumber: number, columns: DayColumn[]): ClassTime[] {
  const line = lines[lineNumber];
  const linesAbove = lines
    .slice(0, lineNumber)
    .reverse()
    .filter(other => line.top - other.top < GRID_CELL_HEIGHT);

  return line.chunks.flatMap(chunk => {
    const day = dayOfColumn(chunk, columns);
    if (day === null) return [];
    const textAbove = linesAbove
      .flatMap(other => other.chunks)
      .filter(other => dayOfColumn(other, columns) === day)
      .map(other => other.text);

    return findTimeRanges(chunk.text).map(({ from, to, before }) => {
      const nearby = [before, ...textAbove];
      const anyName = nearby.find(text => tidy(text) && !isDayHeading(text)) ?? '';
      return { title: firstCourseName(nearby) || tidy(anyName) || 'Class', days: [day], from, to };
    });
  });
}

const centerOf = (chunk: TextChunk) => (chunk.left + chunk.right) / 2;

const toDayColumn = (heading: TextChunk): DayColumn => ({
  center: centerOf(heading),
  day: toDayNumber(heading.text.trim().slice(0, 3)),
});

/** The day of the nearest column, or null if the text sits too far from any. */
function dayOfColumn(chunk: TextChunk, columns: DayColumn[]) {
  const columnWidth = Math.min(
    ...columns.slice(1).map((column, i) => column.center - columns[i].center),
  );
  const distance = (column: DayColumn) => Math.abs(column.center - centerOf(chunk));
  const nearest = columns.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  return distance(nearest) < columnWidth * 0.6 ? nearest.day : null;
}

const firstCourseName = (texts: string[]) => texts.map(courseName).find(Boolean) ?? '';

/** "Fall  CSC 220 Algorithms  Room 4" -> "CSC 220 Algorithms" */
function courseName(text: string) {
  const code = text.match(COURSE_CODE);
  if (!code) return '';
  const [name] = text.slice(code.index).split(/ {2,}/);
  return tidy(name);
}

/** Collapses spaces and trims stray punctuation from both ends. */
const tidy = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–:|,]+|[\s\-–:|,(]+$/g, '')
    .slice(0, 44);

/** The same class on different days becomes one entry. */
function mergeDays(classes: ClassTime[]): FoundEvent[] {
  const merged = new Map<string, ClassTime>();
  for (const found of classes) {
    const key = `${found.title}|${found.from}|${found.to}`;
    const days = uniqueSorted([...(merged.get(key)?.days ?? []), ...found.days]);
    merged.set(key, { ...found, days });
  }
  return [...merged.values()].map(({ title, ...weekly }) => ({
    id: newId(),
    included: true,
    title,
    weekly,
  }));
}
