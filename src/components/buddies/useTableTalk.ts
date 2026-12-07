import { useEffect, useState } from 'react';

const FIRST_LINE_MS = 2500;
const NEXT_LINE_MS = 3000;

/** `seat` is who is talking. `line` is how far the conversation has got. */
type Talk = { seat: number; text: string; line: number };

/** The buddies take turns talking. `interrupt` lets one butt in, then the chat carries on. */
export function useTableTalk(lines: string[], seats: number) {
  const [talk, setTalk] = useState<Talk | null>(null);
  const topic = lines.join();

  // A new topic starts straight away instead of waiting for the old line to finish.
  useEffect(() => {
    setTalk(current => (current && lines.length ? { seat: 0, text: lines[0], line: 0 } : current));
  }, [topic]);

  useEffect(() => {
    if (!seats || !lines.length) return;
    const sayNextLine = () =>
      setTalk(current => {
        const line = ((current?.line ?? -1) + 1) % lines.length;
        return { seat: line % seats, text: lines[line], line };
      });
    const timer = setTimeout(sayNextLine, talk ? NEXT_LINE_MS : FIRST_LINE_MS);
    return () => clearTimeout(timer);
  }, [talk, seats, topic]);

  const interrupt = (seat: number, text: string) =>
    setTalk(current => ({ seat, text, line: current?.line ?? -1 }));

  return { talk, interrupt };
}
