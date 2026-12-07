import { useRef, useState } from 'react';

const VISIBLE_MS = 3500;

/** A short message at the bottom of the screen that goes away by itself. */
export function useToast() {
  const [message, setMessage] = useState('');
  const timer = useRef(0);

  const say = (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), VISIBLE_MS);
  };

  const copyText = async (text: string, doneMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(doneMessage);
    } catch {
      say('Your browser blocked copying. Allow clipboard access and try again.');
    }
  };

  return { message, say, copyText };
}
