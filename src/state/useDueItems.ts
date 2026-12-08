import { useEffect, useMemo, useRef, useState } from 'react';
import { clearDue, isDueItem, loadDue, saveDue, upcomingDue, type DueItem } from '../lib/due';
import { errorText, supabase } from '../lib/supabase';

type Owner = { userId?: string; guestId?: string; ready: boolean };
type DueState = {
  owner: Owner | null;
  items: DueItem[];
  loading: boolean;
  pending: boolean;
  error: string;
};

/** Account countdowns never fall back to another account's browser data. */
export function useDueItems(
  userId: string | undefined,
  guestId: string | undefined,
  ready: boolean,
) {
  const owner = useMemo(() => ({ userId, guestId, ready }), [userId, guestId, ready]);
  const activeOwner = useRef(owner);
  activeOwner.current = owner;
  const request = useRef(0);
  const working = useRef<Owner | null>(null);
  const [state, setState] = useState<DueState>({
    owner: null,
    items: [],
    loading: false,
    pending: false,
    error: '',
  });
  const [retry, setRetry] = useState(0);
  const enabled = ready && !!(userId || guestId);
  const guestKey = `studyspot-due-guest-${guestId}`;
  const current: DueState =
    state.owner === owner
      ? state
      : {
          owner,
          items: [],
          loading: enabled,
          pending: false,
          error: '',
        };

  useEffect(() => {
    let active = true;
    const client = supabase;
    async function load() {
      if (working.current === owner) return;
      const currentRequest = ++request.current;
      if (!enabled || !userId) {
        setState({
          owner,
          items: enabled ? loadDue(guestKey) : [],
          loading: false,
          pending: false,
          error: '',
        });
        return;
      }
      if (!client) return;
      const { data, error } = await client
        .from('study_due_items')
        .select('id,title,kind,day')
        .eq('user_id', userId)
        .order('day')
        .order('title');
      if (!active || activeOwner.current !== owner || currentRequest !== request.current) return;
      setState(previous => ({
        owner,
        items: error
          ? previous.owner === owner
            ? previous.items
            : []
          : (data ?? []).filter(isDueItem),
        loading: false,
        pending: false,
        error: error ? errorText(error) : '',
      }));
    }
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    addEventListener('focus', load);
    addEventListener('online', load);
    return () => {
      active = false;
      clearInterval(timer);
      removeEventListener('focus', load);
      removeEventListener('online', load);
    };
  }, [owner, enabled, userId, guestKey, retry]);

  async function change(
    transform: (items: DueItem[]) => DueItem[],
    persist: (userId: string) => PromiseLike<{ error: unknown }>,
  ) {
    if (!enabled || activeOwner.current !== owner || current.loading || working.current === owner)
      return false;
    working.current = owner;
    ++request.current;
    setState(previous => ({ ...previous, owner, pending: true, error: '' }));
    try {
      if (userId) {
        if (!supabase) throw new Error('Sign in to save your countdowns.');
        const { error } = await persist(userId);
        if (error) throw error;
      }
      if (activeOwner.current !== owner) return false;
      setState(previous => {
        const items = transform(previous.owner === owner ? previous.items : []);
        if (!userId) saveDue(items, guestKey);
        return { owner, items, loading: false, pending: false, error: '' };
      });
      return true;
    } catch (error) {
      if (activeOwner.current === owner) {
        setState(previous => ({ ...previous, owner, pending: false, error: errorText(error) }));
      }
      return false;
    } finally {
      if (working.current === owner) working.current = null;
    }
  }

  async function add(details: Omit<DueItem, 'id'>) {
    const item = { ...details, title: details.title.trim(), id: crypto.randomUUID() };
    if (!isDueItem(item)) return false;
    return change(
      items => [...items, item],
      userId => supabase!.from('study_due_items').insert({ ...item, user_id: userId }),
    );
  }

  return {
    upcoming: upcomingDue(current.items),
    loading: current.loading,
    pending: current.pending,
    error: current.error,
    retry: () => setRetry(value => value + 1),
    clearGuest: () => {
      if (!userId && guestId) clearDue(guestKey);
    },
    add,
    remove: (id: string) =>
      change(
        items => items.filter(item => item.id !== id),
        userId => supabase!.from('study_due_items').delete().eq('user_id', userId).eq('id', id),
      ),
  };
}
