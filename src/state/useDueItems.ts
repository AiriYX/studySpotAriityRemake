import { useState } from 'react';
import { loadDue, saveDue, upcomingDue, type DueItem } from '../lib/due';
import { newId } from '../lib/text';

/** The countdown list, shared by the home page wall and the reminder banner. */
export function useDueItems() {
  const [items, setItems] = useState(loadDue);

  function update(change: (items: DueItem[]) => DueItem[]) {
    setItems(current => {
      const next = change(current);
      saveDue(next);
      return next;
    });
  }

  return {
    upcoming: upcomingDue(items),
    add: (item: Omit<DueItem, 'id'>) => update(items => [...items, { ...item, id: newId() }]),
    remove: (id: string) => update(items => items.filter(item => item.id !== id)),
  };
}
