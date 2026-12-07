import type { PDFPageProxy } from 'pdfjs-dist';
import { findClasses } from './findClasses';
import type { FoundEvent } from './types';

/** A run of words, with where it sits on the page. */
export type TextChunk = { left: number; right: number; text: string };
export type TextLine = { top: number; chunks: TextChunk[]; text: string };

const MAX_PAGES = 12;
const SAME_LINE = 3;
const SAME_CHUNK = 9;
const SAME_WORD = 0.8;

export async function readPdf(data: ArrayBuffer): Promise<FoundEvent[]> {
  const pages = await readPages(data);
  if (!pages.some(lines => lines.length)) {
    throw new Error(
      'That PDF is a picture, so there’s no text to read. Export it from your school portal, or use an .ics file.',
    );
  }
  const classes = findClasses(pages);
  if (!classes.length) {
    throw new Error('No class times found in that PDF. An .ics file will work better.');
  }
  return classes;
}

async function readPages(data: ArrayBuffer): Promise<TextLine[][]> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const loading = pdfjs.getDocument({ data });
  try {
    const pdf = await loading.promise;
    const pages: TextLine[][] = [];
    for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES); number++) {
      pages.push(await readLines(await pdf.getPage(number)));
    }
    return pages;
  } catch {
    throw new Error('That PDF couldn’t be opened. If it has a password, save a copy without one.');
  } finally {
    void loading.destroy();
  }
}

/** A PDF is loose bits of text with positions. This puts them back into lines. */
async function readLines(page: PDFPageProxy): Promise<TextLine[]> {
  const pageHeight = page.getViewport({ scale: 1 }).height;
  const { items } = await page.getTextContent();
  const pieces = items
    .flatMap(item => {
      if (!('str' in item) || !item.str.trim()) return [];
      const left = item.transform[4];
      const top = pageHeight - item.transform[5];
      return [{ left, right: left + item.width, top, text: item.str }];
    })
    .sort((a, b) => a.top - b.top || a.left - b.left);

  const lines: { top: number; pieces: TextChunk[] }[] = [];
  for (const { top, ...piece } of pieces) {
    const line = lines.at(-1);
    if (line && Math.abs(line.top - top) < SAME_LINE) line.pieces.push(piece);
    else lines.push({ top, pieces: [piece] });
  }

  return lines.map(line => {
    const chunks = joinNeighbors(line.pieces);
    return { top: line.top, chunks, text: chunks.map(chunk => chunk.text.trim()).join('  ') };
  });
}

/** Joins pieces that nearly touch. Wide gaps, like table columns, stay separate. */
function joinNeighbors(pieces: TextChunk[]) {
  const chunks: TextChunk[] = [];
  for (const piece of pieces.sort((a, b) => a.left - b.left)) {
    const previous = chunks.at(-1);
    const gap = previous ? piece.left - previous.right : Infinity;
    if (previous && gap < SAME_CHUNK) {
      previous.text += (gap > SAME_WORD ? ' ' : '') + piece.text;
      previous.right = piece.right;
    } else {
      chunks.push({ ...piece });
    }
  }
  return chunks;
}
