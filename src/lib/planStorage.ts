import { checkPlan } from './checkPlan';
import { samplePlan } from './samplePlan';
import { readJson, writeJson } from './storage';
import type { Plan } from './types';

const PLAN_KEY = 'studyspot-plan-v2';
const LINK_START = '#plan=';

export function loadPlan(): Plan {
  const saved = checkPlan(readJson(localStorage, PLAN_KEY));
  return saved && !saved.sample ? saved : samplePlan();
}

export const savePlan = (plan: Plan) => writeJson(localStorage, PLAN_KEY, plan);

// Invite links carry the whole plan, packed into the part of the address after "#plan=".

export const isInviteLink = () => location.hash.startsWith(LINK_START);

export function makeInviteLink(plan: Plan) {
  const packed = toUrlSafeBase64(JSON.stringify({ ...plan, sample: false }));
  return `${location.origin}${location.pathname}${LINK_START}${packed}`;
}

export function planFromInviteLink(): Plan | null {
  if (!isInviteLink()) return null;
  try {
    return checkPlan(JSON.parse(fromUrlSafeBase64(location.hash.slice(LINK_START.length))));
  } catch {
    return null;
  }
}

function toUrlSafeBase64(text: string) {
  const bytes = new TextEncoder().encode(text);
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromUrlSafeBase64(packed: string) {
  const binary = atob(packed.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}
