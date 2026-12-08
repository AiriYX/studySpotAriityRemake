import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { everyoneIsFree } from '../lib/bestTimes';
import { isAvatar } from '../lib/avatars';
import { hourText, parseSlot, weekdayText } from '../lib/dates';
import { newPlan } from '../lib/newPlan';
import { isSamePlace, type Place } from '../lib/places';
import * as changes from '../lib/planChanges';
import {
  clearGroupInvite,
  isInviteLink,
  loadPlan,
  makeGroupInviteLink,
  makeInviteLink,
  planFromInviteLink,
  readGroupInvite,
  readPastedInvite,
  rememberGroupInvite,
  savePlan,
} from '../lib/planStorage';
import {
  deleteSchedule,
  freeSlotsAround,
  loadSchedule,
  saveSchedule,
} from '../lib/schedule/schedule';
import type { Schedule } from '../lib/schedule/types';
import { readJson, removeKey, writeJson } from '../lib/storage';
import { backendConfigured, errorText, supabase } from '../lib/supabase';
import { newId, possessive } from '../lib/text';
import type { Decided, Person, Plan, Spot, StartTime } from '../lib/types';
import { useDueItems } from './useDueItems';
import { useForecast } from './useForecast';
import { useCloudPlanner, type PlanAction } from './useCloudPlanner';
import { goTo, parseRoute } from './useRoute';
import { useToast } from './useToast';
import { useStudyPartners } from './useStudyPartners';

const USER_KEY = 'studyspot-user';
const CHOICE_KEY = 'studyspot-choice';

/** What this visitor is looking at. It isn't shared with the group. */
type Choice = {
  /** Null means "use the best time". */
  time: StartTime | null;
  /** A spot id. Null means "use the spot with the most votes". */
  spot: string | null;
  len: number;
  /** 0 for the next 7 days, 1 for the week after. */
  week: number;
};
const FIRST_CHOICE: Choice = { time: null, spot: null, len: 2, week: 0 };

type Planner = ReturnType<typeof usePlannerState>;
const PlannerContext = createContext<Planner | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  return <PlannerContext value={usePlannerState()}>{children}</PlannerContext>;
}

/** The shared plan, and everything a page can do with it. */
export function usePlanner() {
  const planner = useContext(PlannerContext);
  if (!planner) throw new Error('usePlanner needs a PlannerProvider above it');
  return planner;
}

function usePlannerState() {
  const cloud = useCloudPlanner();
  const [localPlan, setPlan] = useState(loadPlan);
  const [demoUser, setUser] = useState(() => readJson<Person>(localStorage, USER_KEY));
  const [choice, setChoice] = useState(
    () => readJson<Choice>(sessionStorage, CHOICE_KEY) ?? FIRST_CHOICE,
  );
  const [storedSchedule, setStoredSchedule] = useState<{
    userId?: string;
    value: Schedule | null;
  }>(() => ({ value: loadSchedule() }));
  const [invitation, setInvitation] = useState(planFromInviteLink);
  const [groupInvite, setGroupInvite] = useState(readGroupInvite);
  const [actingId, setActingId] = useState('');
  const [tieBreakerId, setTieBreakerId] = useState('');
  const weather = useForecast();
  const due = useDueItems(cloud.user?.id, demoUser?.id, cloud.authReady);
  const toast = useToast();
  const { say } = toast;
  const isShared = !!cloud.user;
  const plan = cloud.snapshot?.plan ?? localPlan;
  const user: Person | null = cloud.user
    ? { id: cloud.user.id, name: String(cloud.user.user_metadata.name || 'You') }
    : demoUser;
  const schedule = storedSchedule.userId === cloud.user?.id ? storedSchedule.value : null;

  function setSchedule(value: Schedule | null) {
    setStoredSchedule({ userId: cloud.user?.id, value });
  }

  const you = plan.people.find(person => person.id === user?.id) ?? plan.people[0];
  const studyPartners = useStudyPartners(plan, you.id, isShared);
  /** Whose hours and votes are being filled in. Usually you. */
  const actor = (!isShared && plan.people.find(person => person.id === actingId)) || you;

  useEffect(() => {
    setStoredSchedule({ userId: cloud.user?.id, value: loadSchedule(cloud.user?.id) });
  }, [cloud.user?.id]);

  useEffect(() => {
    setChoice(FIRST_CHOICE);
    setActingId('');
    setTieBreakerId('');
  }, [cloud.groupId]);

  useEffect(() => {
    const checkForInvite = () => {
      const plan = planFromInviteLink();
      if (plan) setInvitation(plan);
      setGroupInvite(readGroupInvite());
    };
    addEventListener('hashchange', checkForInvite);
    return () => removeEventListener('hashchange', checkForInvite);
  }, []);

  async function changeShared(action: PlanAction, data: Record<string, unknown> = {}) {
    try {
      await cloud.change(action, data);
      return true;
    } catch (error) {
      say(errorText(error));
      return false;
    }
  }

  function updatePlan(change: (plan: Plan) => Plan) {
    setPlan(current => {
      const next = change(current);
      savePlan(next);
      return next;
    });
  }

  function choose(change: Partial<Choice>) {
    setChoice(current => {
      const next = { ...current, ...change };
      writeJson(sessionStorage, CHOICE_KEY, next);
      return next;
    });
  }

  function rememberUser(person: Person) {
    writeJson(localStorage, USER_KEY, person);
    setUser(person);
  }

  // Signing in

  function continueAfterSignIn() {
    if (parseRoute(location.hash).page !== 'profile')
      goTo(groupInvite || invitation ? 'when' : 'home');
  }

  /** A blank name keeps the name already in the plan, which is "You" at first. */
  function signIn(name: string) {
    if (isShared) {
      continueAfterSignIn();
      return;
    }
    const first = plan.people[0];
    if (name) {
      updatePlan(plan =>
        changes.renamePeople(plan, person => (person.id === first.id ? name : person.name)),
      );
    }
    rememberUser({ id: first.id, name: name || first.name });
    continueAfterSignIn();
  }

  async function authenticate(name: string, email: string, password: string, create: boolean) {
    if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
    const result = create
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: `${location.origin}${location.pathname}` },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (!result.data.session) return false;
    removeKey(localStorage, USER_KEY);
    setUser(null);
    continueAfterSignIn();
    return true;
  }

  async function signOut() {
    if (supabase && isShared) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        say(errorText(error));
        return;
      }
    }
    due.clearGuest();
    removeKey(localStorage, USER_KEY);
    setUser(null);
    goTo('');
  }

  async function saveProfile(name: string, avatar: number, bio: string) {
    name = name.trim();
    bio = bio.trim();
    if (!name || name.length > 20 || !isAvatar(avatar)) {
      throw new Error('Choose an orange and enter a name between 1 and 20 characters.');
    }
    if (bio.length > 300) throw new Error('Keep your bio to 300 characters or fewer.');
    if (isShared) {
      await cloud.saveProfile(name, avatar, bio);
    } else {
      const person = { ...you, name, avatar, bio };
      updatePlan(plan => ({
        ...plan,
        people: plan.people.map(other => (other.id === you.id ? person : other)),
      }));
      rememberUser(person);
    }
    say('Profile saved. Looking good!');
  }

  async function changePassword(currentPassword: string, password: string) {
    if (!supabase || !cloud.user?.email) throw new Error('Sign in to change your password.');
    if (password.length < 8)
      throw new Error('Use at least eight characters for your new password.');
    if (currentPassword === password) throw new Error('Choose a different new password.');
    const verified = await supabase.auth.signInWithPassword({
      email: cloud.user.email,
      password: currentPassword,
    });
    if (verified.error) throw verified.error;
    const result = await supabase.auth.updateUser({ password });
    if (result.error) throw result.error;
  }

  // Free hours

  function markSlots(slots: string[], isFree: boolean) {
    if (isShared) {
      void changeShared('mark-slots', { slots, isFree });
      return;
    }
    const next = changes.markSlots(plan, actor.id, slots, isFree);
    updatePlan(plan => changes.setFreeSlots(plan, actor.id, next.free[actor.id]));

    const isNewMatch = (slot: string) =>
      everyoneIsFree(next, parseSlot(slot)) && !everyoneIsFree(plan, parseSlot(slot));
    const match = isFree && plan.people.length > 1 ? slots.find(isNewMatch) : undefined;
    if (match) {
      const { day, hour } = parseSlot(match);
      say(`It’s a match! Everyone’s free ${weekdayText(day)} at ${hourText(hour)}.`);
    }
  }

  async function importSchedule(schedule: Schedule) {
    if (isShared && !(await changeShared('set-free', { slots: freeSlotsAround(schedule) })))
      return false;
    saveSchedule(schedule, cloud.user?.id);
    setSchedule(schedule);
    setActingId('');
    if (!isShared)
      updatePlan(plan => changes.setFreeSlots(plan, you.id, freeSlotsAround(schedule)));
    say('Schedule added. Your free hours are filled in.');
    return true;
  }

  function forgetSchedule() {
    deleteSchedule(cloud.user?.id);
    setSchedule(null);
    say('Schedule removed. Your marked hours stay.');
  }

  // Places and votes

  function toggleVote(spot: Spot) {
    if (isShared) void changeShared('toggle-vote', { spotId: spot.id });
    else updatePlan(plan => changes.toggleVote(plan, spot.id, actor.id));
  }

  async function addSpot(details: Omit<Spot, 'id' | 'custom'>) {
    const spot: Spot = { ...details, id: newId(), custom: true };
    if (isShared) {
      if (!(await changeShared('add-spot', spot))) return false;
    } else updatePlan(plan => changes.addSpot(plan, spot, actor.id));
    choose({ spot: spot.id });
    say(`${spot.name} added with ${possessive(actor.name).replace('Your', 'your')} vote.`);
    return true;
  }

  /** Adds a search result, or votes for it if it's already on the list. */
  async function suggestPlace(place: Place) {
    const existing = plan.spots.find(spot => isSamePlace(spot, place));
    if (!existing) {
      const { name, kind, lat, lng } = place;
      return addSpot({ name, kind, lat, lng });
    }
    choose({ spot: existing.id });
    if (plan.votes[existing.id]?.includes(actor.id)) {
      say(`${existing.name} is already on the list.`);
      return true;
    }
    if (isShared) return changeShared('toggle-vote', { spotId: existing.id });
    toggleVote(existing);
    return true;
  }

  function removeSpot(spot: Spot) {
    if (isShared) void changeShared('remove-spot', { spotId: spot.id });
    else updatePlan(plan => changes.removeSpot(plan, spot.id));
    choose({ spot: null });
  }

  // The final decision

  function confirmSession(decided: Decided) {
    if (isShared) {
      void changeShared('confirm', {
        day: decided.day,
        hour: decided.hour,
        len: decided.len,
        spotId: decided.spot.id,
      });
    } else updatePlan(plan => changes.setDecided(plan, decided));
    scrollTo(0, 0);
  }

  function reopenVote() {
    setTieBreakerId('');
    if (isShared) void changeShared('reopen');
    else updatePlan(plan => changes.setDecided(plan, undefined));
  }

  // The group

  async function saveGroup(nameFor: (person: Person) => string, newPersonName: string) {
    if (isShared) return changeShared('rename-self', { name: nameFor(you) || you.name });
    updatePlan(plan => changes.addPerson(changes.renamePeople(plan, nameFor), newPersonName));
    return true;
  }

  function removePerson(person: Person) {
    if (isShared) void changeShared('remove-member', { userId: person.id });
    else updatePlan(plan => changes.removePerson(plan, person.id));
  }

  async function startOver() {
    if (isShared) {
      try {
        await cloud.createGroup();
        say('New group ready. Invite your friends from Group.');
      } catch (error) {
        say(errorText(error));
      }
      return;
    }
    updatePlan(() => newPlan(you));
    choose({ time: null });
  }

  // Invitations

  function closeInvitation() {
    if (isInviteLink()) history.replaceState(null, '', '#/when');
    setInvitation(null);
    setGroupInvite(null);
    clearGroupInvite();
  }

  async function joinSharedInvitation() {
    if (!groupInvite) return;
    try {
      await cloud.joinGroup(groupInvite);
      closeInvitation();
      say('You joined the group. Changes are shared live.');
    } catch (error) {
      say(errorText(error));
    }
  }

  const inviteLink = cloud.snapshot
    ? makeGroupInviteLink(cloud.snapshot.inviteToken)
    : makeInviteLink(plan);
  const copyInvitation = () => toast.copyText(inviteLink, 'Invite link copied.');

  /** Opens the same window as clicking a friend's link. False if the text isn't an invite. */
  function openInvitation(text: string) {
    const invite = readPastedInvite(text);
    if (!invite) return false;
    if ('code' in invite) {
      rememberGroupInvite(invite.code);
      setGroupInvite(invite.code);
    } else setInvitation(invite.plan);
    return true;
  }

  /** Join as someone already in the plan, or as a new person. */
  function joinInvitation(existing: Person | null) {
    if (isShared) {
      say('This is an old demo link. Ask your friend for a live group invitation.');
      return;
    }
    if (!invitation || !user) return;
    const person = existing ?? { id: newId(), name: user.name };
    let joined = invitation;
    if (!existing) joined = { ...joined, people: [...joined.people, person] };
    if (schedule && !joined.free[person.id]?.length) {
      joined = changes.setFreeSlots(joined, person.id, freeSlotsAround(schedule));
    }
    savePlan(joined);
    setPlan(joined);
    rememberUser(person);
    choose({ time: null, spot: null });
    setActingId('');
    closeInvitation();
  }

  return {
    plan,
    due,
    user,
    isShared,
    backendConfigured,
    backendLoading: cloud.loading,
    backendError: cloud.error,
    retryBackend: cloud.retry,
    groups: cloud.groups,
    groupId: cloud.groupId,
    switchGroup: cloud.switchGroup,
    isGroupOwner: cloud.snapshot?.ownerId === user?.id,
    groupInvite,
    joinSharedInvitation,
    inviteLink,
    copyInvitation,
    openInvitation,
    resetInvitation: () => changeShared('rotate-invite'),
    renameGroup: (name: string) => changeShared('rename-group', { name }),
    you,
    actor,
    actAs: setActingId,
    choice,
    choose,
    schedule,
    invitation,
    tieBreakerId,
    breakTieWith: setTieBreakerId,
    forecast: weather.forecast,
    forecastFailed: weather.failed,
    reloadForecast: weather.reload,
    sunTimes: weather.sunTimes,
    toastMessage: toast.message,
    say,
    copyText: toast.copyText,
    /** Each person's place in the group decides which buddy they are. */
    buddyNumber: (person: Person) =>
      isAvatar(person.avatar)
        ? person.avatar
        : Math.max(
            0,
            plan.people.findIndex(other => other.id === person.id),
          ),
    saveProfile,
    changePassword,
    studyPartners,
    signIn,
    authenticate,
    signOut,
    markSlots,
    importSchedule,
    forgetSchedule,
    toggleVote,
    addSpot,
    suggestPlace,
    removeSpot,
    confirmSession,
    reopenVote,
    saveGroup,
    removePerson,
    startOver,
    closeInvitation,
    joinInvitation,
  };
}
