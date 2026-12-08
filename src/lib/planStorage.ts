import { checkPlan } from './checkPlan';
import { isOldExample, newPlan } from './newPlan';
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
  if (isOldExample(saved)) return { ...newPlan(), spots: saved.spots };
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
  if (!isGroupCode(token)) return null;
  rememberGroupInvite(token);
  return token;
}

const isGroupCode = (code: unknown): code is string =>
  typeof code === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(code);

/** Kept while you sign in, then used to join. */
export const rememberGroupInvite = (code: string) =>
  writeJson(sessionStorage, PENDING_INVITE, code);

/** Understands a pasted group link, a bare group code or a guest's plan link. */
export function readPastedInvite(text: string): { code: string } | { plan: Plan } | null {
  const hash = text.includes('#') ? text.slice(text.indexOf('#')) : text;
  const code = hash.replace(GROUP_LINK_START, '');
  if (isGroupCode(code)) return { code };
  const plan = planFromInviteLink(hash);
  return plan && { plan };
}

export const clearGroupInvite = () => removeKey(sessionStorage, PENDING_INVITE);

export const makeGroupInviteLink = (token: string) =>
  `${location.origin}${location.pathname}${GROUP_LINK_START}${token}`;

export function makeInviteLink(plan: Plan) {
  const packed = toUrlSafeBase64(JSON.stringify(plan));
  return `${location.origin}${location.pathname}${LINK_START}${packed}`;
}

export function planFromInviteLink(hash = location.hash): Plan | null {
  if (!hash.startsWith(LINK_START)) return null;
  try {
    return checkPlan(JSON.parse(fromUrlSafeBase64(hash.slice(LINK_START.length))));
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
