import { useEffect, useState } from 'react';
import { readJson, writeJson } from '../lib/storage';
import { errorText, supabase } from '../lib/supabase';
import { rankStudyPartners, rememberSession, type StudyHistoryEntry } from '../lib/studyPartners';
import type { Plan, StudyPartner } from '../lib/types';

const HISTORY_KEY = 'studyspot-session-history';

export function useStudyPartners(plan: Plan, userId: string, isShared: boolean) {
  const [history, setHistory] = useState(
    () => readJson<StudyHistoryEntry[]>(localStorage, HISTORY_KEY) ?? [],
  );
  const [now, setNow] = useState(() => new Date());
  const [result, setResult] = useState<{
    userId: string;
    partners: StudyPartner[];
    error: string;
    loading: boolean;
  }>({ userId: '', partners: [], error: '', loading: true });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (isShared) return;
    setHistory(history => {
      const next = rememberSession(history, plan.decided, plan.people);
      writeJson(localStorage, HISTORY_KEY, next);
      return next;
    });
  }, [isShared, plan.decided, plan.people]);

  useEffect(() => {
    let active = true;
    let request = 0;
    const client = supabase;
    async function load() {
      setNow(new Date());
      if (!isShared || !client) return;
      const current = ++request;
      const { data, error } = await client.rpc('list_my_study_partners');
      if (!active || current !== request) return;
      setResult({
        userId,
        partners: error ? [] : (data as StudyPartner[]),
        error: error ? errorText(error) : '',
        loading: false,
      });
    }
    if (isShared) setResult({ userId, partners: [], error: '', loading: true });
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
  }, [isShared, userId, plan.decided, retry]);

  return {
    partners: isShared
      ? result.userId === userId
        ? result.partners
        : []
      : rankStudyPartners(history, userId, plan.people, now),
    loading: isShared && (result.userId !== userId || result.loading),
    error: isShared && result.userId === userId ? result.error : '',
    retry: () => setRetry(value => value + 1),
  };
}
