import { useEffect, useRef } from 'react';

/** Shows a title in the browser tab, and puts the old one back afterwards. */
export function useTabTitle(title: string | null) {
  const usualTitle = useRef(document.title);
  useEffect(() => {
    document.title = title ?? usualTitle.current;
  }, [title]);
  useEffect(
    () => () => {
      document.title = usualTitle.current;
    },
    [],
  );
}
