import { checkPlan } from './checkPlan';
import { hasOldExampleFriends, newPlan } from './newPlan';
import { readJson, removeKey, writeJson } from './storage';
import type { Plan } from './types';

const PLAN_KEY = 'studyspot-plan-v2';
const LINK_START = '#plan=';
const GROUP_LINK_START = '#join=';
const PENDING_INVITE = 'studyspot-pending-invite';

export function loadPlan(): Plan {
  const saved = checkPlan(readJson(localStorage, PLAN_KEY));
  if (!saved) return newPlan();
  // Clear out the old made-up group, but keep any places that were added.
  if (hasOldExampleFriends(saved)) return { ...newPlan(), spots: saved.spots };
  return saved;
}

export const savePlan = (plan: Plan) => writeJson(localStorage, PLAN_KEY, plan);

// Invite links carry the whole plan, packed into the part of the address after "#plan=".

export const isInviteLink = () =>
  location.hash.startsWith(LINK_START) || location.hash.startsWith(GROUP_LINK_START);

export function readGroupInvite(): string | null {
  const token = location.hash.startsWith(GROUP_LINK_START)
    ? location.hash.slice(GROUP_LINK_START.length)
    : readJson<string>(sessionStorage, PENDING_INVITE);
  if (typeof token !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token))
    return null;
  writeJson(sessionStorage, PENDING_INVITE, token);
  return token;
}

export const clearGroupInvite = () => removeKey(sessionStorage, PENDING_INVITE);

export const makeGroupInviteLink = (token: string) =>
  `${location.origin}${location.pathname}${GROUP_LINK_START}${token}`;

export function makeInviteLink(plan: Plan) {
  const packed = toUrlSafeBase64(JSON.stringify(plan));
  return `${location.origin}${location.pathname}${LINK_START}${packed}`;
}

export function planFromInviteLink(): Plan | null {
  if (!location.hash.startsWith(LINK_START)) return null;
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
