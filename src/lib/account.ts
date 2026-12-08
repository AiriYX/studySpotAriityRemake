// Email accounts. Guests don't use any of this except `checkProfile`.

import { isAvatar } from './avatars';
import { supabase } from './supabase';

export const MAX_NAME = 20;
export const MAX_BIO = 300;
export const MIN_PASSWORD = 8;

export type Profile = { name: string; avatar: number; bio: string };

export type Credentials = {
  name: string;
  email: string;
  password: string;
  /** True makes a new account. False signs in to an existing one. */
  isNew: boolean;
};

/** False means the account still has to be confirmed by email. */
export async function signInWithEmail({ name, email, password, isNew }: Credentials) {
  if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
  const { data, error } = isNew
    ? await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: `${location.origin}${location.pathname}` },
      })
    : await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return !!data.session;
}

/** Checks the current password first by signing in with it again. */
export async function changePassword(email: string | undefined, current: string, next: string) {
  if (!supabase || !email) throw new Error('Sign in to change your password.');
  if (next.length < MIN_PASSWORD) {
    throw new Error('Use at least eight characters for your new password.');
  }
  if (current === next) throw new Error('Choose a different new password.');

  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) throw check.error;
  const update = await supabase.auth.updateUser({ password: next });
  if (update.error) throw update.error;
}

/** Trims the text, and throws a friendly message if something is missing or too long. */
export function checkProfile(profile: Profile): Profile {
  const name = profile.name.trim();
  const bio = profile.bio.trim();
  if (!name || name.length > MAX_NAME || !isAvatar(profile.avatar)) {
    throw new Error('Choose an orange and enter a name between 1 and 20 characters.');
  }
  if (bio.length > MAX_BIO) throw new Error('Keep your bio to 300 characters or fewer.');
  return { name, bio, avatar: profile.avatar };
}
