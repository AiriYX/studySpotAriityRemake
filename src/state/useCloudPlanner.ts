import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import { checkPlan } from '../lib/checkPlan';
import { readJson, writeJson } from '../lib/storage';
import { errorText, supabase } from '../lib/supabase';
import type { Plan } from '../lib/types';

type Group = { id: string; name: string; owner_id: string };
type SharedPlan = { id: string; ownerId: string; inviteToken: string; plan: Plan; userId: string };
export type PlanAction =
  | 'mark-slots'
  | 'set-free'
  | 'toggle-vote'
  | 'add-spot'
  | 'remove-spot'
  | 'confirm'
  | 'reopen'
  | 'rename-self'
  | 'remove-member'
  | 'rename-group'
  | 'rotate-invite';

/** What Supabase answers when a migration hasn't been run. */
const MISSING_FUNCTION = 'PGRST202';

export function useCloudPlanner() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState('');
  const [shared, setShared] = useState<SharedPlan | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const refresh = useRef<() => Promise<void>>(async () => {});
  const userId = user?.id;
  const activeUser = useRef(userId);
  activeUser.current = userId;

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let receivedEvent = false;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedEvent = true;
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active || receivedEvent) return;
      if (error) setError(errorText(error));
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setShared(null);
    setGroups([]);
    setGroupId('');
    setError('');
    if (!supabase || !userId) return;
    const client = supabase;
    let active = true;
    async function initialize() {
      try {
        const { data, error } = await client.rpc('list_study_groups');
        if (error) throw error;
        const available = data as Group[];
        if (!available.length) {
          const created = await client.rpc('create_study_group', { p_name: 'Study group' });
          if (created.error) throw created.error;
          available.push({ id: created.data, name: 'Study group', owner_id: userId! });
        }
        if (!active) return;
        setGroups(available);
        const saved = readJson<string>(localStorage, `studyspot-group-${userId}`);
        setGroupId(available.find(group => group.id === saved)?.id ?? available[0].id);
      } catch (error) {
        if (active) setError(errorText(error));
      }
    }
    void initialize();
    return () => {
      active = false;
    };
  }, [userId, retry]);

  useEffect(() => {
    if (!supabase || !userId || !groupId) return;
    const client = supabase;
    const currentUser = userId;
    let active = true;
    let request = 0;
    writeJson(localStorage, `studyspot-group-${userId}`, groupId);
    async function load() {
      const currentRequest = ++request;
      const { data, error } = await client.rpc('get_study_plan', { p_group: groupId });
      if (!active || currentRequest !== request) return;
      if (error) {
        if (error.code === '42501') setShared(null);
        throw error;
      }
      const plan = checkPlan(data?.plan);
      if (!plan || !plan.people.some(person => person.id === currentUser)) {
        throw new Error('The server returned an invalid group.');
      }
      setShared({ ...data, plan, userId: currentUser });
      setGroups(groups =>
        groups.map(group => (group.id === groupId ? { ...group, name: plan.group } : group)),
      );
      setError('');
    }
    const reload = async () => {
      try {
        await load();
      } catch (error) {
        if (active) setError(errorText(error));
      }
    };
    refresh.current = load;
    const channel = client
      .channel(`study-group-${groupId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'study_groups', filter: `id=eq.${groupId}` },
        () => void reload(),
      )
      .subscribe(status => {
        if (status === 'SUBSCRIBED') void reload();
      });
    void reload();
    // Recover missed events after sleep, network changes, or membership removal.
    const timer = window.setInterval(() => void reload(), 15000);
    addEventListener('focus', reload);
    addEventListener('online', reload);
    return () => {
      active = false;
      clearInterval(timer);
      removeEventListener('focus', reload);
      removeEventListener('online', reload);
      void client.removeChannel(channel);
    };
  }, [userId, groupId, retry]);

  async function change(action: PlanAction, data: Record<string, unknown> = {}) {
    if (!supabase || !userId || !groupId) throw new Error('Sign in and select a group first.');
    const reload = refresh.current;
    const result = await supabase.rpc('change_study_plan', {
      p_group: groupId,
      p_action: action,
      p_data: data,
    });
    if (result.error) throw result.error;
    await reload();
  }

  async function createGroup(name = 'Study group') {
    if (!supabase || !userId) throw new Error('Sign in first.');
    const { data, error } = await supabase.rpc('create_study_group', { p_name: name });
    if (error) throw error;
    if (activeUser.current !== userId) return;
    setGroups(groups => [...groups, { id: data, name, owner_id: userId }]);
    setGroupId(data);
  }

  /** Then loads your groups again, which opens another one or makes a new one. */
  async function deleteGroup() {
    if (!supabase || !userId || !groupId) throw new Error('Sign in and select a group first.');
    const { error } = await supabase.rpc('delete_study_group', { p_group: groupId });
    if (error?.code === MISSING_FUNCTION)
      throw new Error('Deleting groups isn’t set up in the database yet.');
    if (error) throw error;
    if (activeUser.current === userId) setRetry(value => value + 1);
  }

  async function joinGroup(token: string) {
    if (!supabase || !userId) throw new Error('Sign in first.');
    const joined = await supabase.rpc('join_study_group', { p_token: token });
    if (joined.error) throw joined.error;
    if (activeUser.current !== userId) throw new Error('Your account changed. Please try again.');
    const listed = await supabase.rpc('list_study_groups');
    if (listed.error) throw listed.error;
    if (activeUser.current !== userId) throw new Error('Your account changed. Please try again.');
    setGroups(listed.data);
    setGroupId(joined.data);
  }

  async function saveProfile(name: string, avatar: number, bio: string) {
    if (!supabase || !userId) throw new Error('Sign in first.');
    const { error } = await supabase.rpc('save_study_profile', {
      p_name: name,
      p_avatar: avatar,
      p_bio: bio,
    });
    if (error) throw error;
    await refresh.current();
    const result = await supabase.auth.getUser();
    if (!result.error && activeUser.current === userId) setUser(result.data.user);
  }

  const snapshot = shared && shared.userId === userId && shared.id === groupId ? shared : null;
  return {
    user,
    authReady,
    groups,
    groupId,
    snapshot,
    error,
    loading: !authReady || (!!user && !snapshot),
    retry: () => setRetry(value => value + 1),
    switchGroup: setGroupId,
    change,
    createGroup,
    deleteGroup,
    joinGroup,
    saveProfile,
  };
}
