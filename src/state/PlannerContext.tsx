import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as account from '../lib/account';
import { everyoneIsFree } from '../lib/bestTimes';
import { isAvatar } from '../lib/avatars';
import { hourText, parseSlot, weekdayText } from '../lib/dates';
import { newPlan, withoutStarterSpots } from '../lib/newPlan';
import { isSamePlace, type Place } from '../lib/places';
import * as changes from '../lib/planChanges';
import { loadPlan, makeGroupInviteLink, makeInviteLink, savePlan } from '../lib/planStorage';
import { freeSlotsAround } from '../lib/schedule/schedule';
import type { Schedule } from '../lib/schedule/types';
import { readJson, removeKey, writeJson } from '../lib/storage';
import { backendConfigured, errorText, supabase } from '../lib/supabase';
import { newId, possessive } from '../lib/text';
import type { Decided, Person, Plan, Spot } from '../lib/types';
import { useChoice } from './useChoice';
import { useCloudPlanner, type PlanAction } from './useCloudPlanner';
import { useDueItems } from './useDueItems';
import { useForecast } from './useForecast';
import { useInvitations } from './useInvitations';
import { useMyLocation } from './useMyLocation';
import { goTo, parseRoute } from './useRoute';
import { useSavedSchedule } from './useSavedSchedule';
import { useStudyPartners } from './useStudyPartners';
import { useToast } from './useToast';

const USER_KEY = 'studyspot-user';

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
  const isShared = !!cloud.user;
  const [localPlan, setPlan] = useState(loadPlan);
  const savedPlan = cloud.snapshot?.plan ?? localPlan;
  const plan = useMemo(() => withoutStarterSpots(savedPlan), [savedPlan]);

  // Who is using the app
  const [guest, setGuest] = useState(() => readJson<Person>(localStorage, USER_KEY));
  const user: Person | null = cloud.user
    ? { id: cloud.user.id, name: String(cloud.user.user_metadata.name || 'You') }
    : guest;
  const you = plan.people.find(person => person.id === user?.id) ?? plan.people[0];
  const [actingId, setActingId] = useState('');
  /** Whose hours and votes are being filled in. Usually you. */
  const actor = (!isShared && plan.people.find(person => person.id === actingId)) || you;

  const { choice, choose } = useChoice(cloud.groupId);
  const [tieBreakerId, setTieBreakerId] = useState('');
  const { schedule, keepSchedule, dropSchedule } = useSavedSchedule(cloud.user?.id);
  const { invitation, groupInvite, openInvitation, closeInvitation } = useInvitations();
  const due = useDueItems(cloud.user?.id, guest?.id, cloud.authReady);
  const studyPartners = useStudyPartners(plan, you.id, isShared);
  const toast = useToast();
  const { say } = toast;
  const { me, findMe, followMe } = useMyLocation(!!user, say);
  const weather = useForecast(me);

  useEffect(() => {
    setActingId('');
    setTieBreakerId('');
  }, [cloud.groupId]);

  // Every change goes one of two ways: to the server for a shared group, or into this browser.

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

  function rememberGuest(person: Person) {
    writeJson(localStorage, USER_KEY, person);
    setGuest(person);
  }

  function forgetGuest() {
    removeKey(localStorage, USER_KEY);
    setGuest(null);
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
    rememberGuest({ id: first.id, name: name || first.name });
    continueAfterSignIn();
  }

  /** False means the new account still has to be confirmed by email. */
  async function authenticate(credentials: account.Credentials) {
    if (!(await account.signInWithEmail(credentials))) return false;
    forgetGuest();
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
    forgetGuest();
    goTo('');
  }

  async function saveProfile(profile: account.Profile) {
    const { name, avatar, bio } = account.checkProfile(profile);
    if (isShared) {
      await cloud.saveProfile(name, avatar, bio);
    } else {
      const person = { ...you, name, avatar, bio };
      updatePlan(plan => ({
        ...plan,
        people: plan.people.map(other => (other.id === you.id ? person : other)),
      }));
      rememberGuest(person);
    }
    say('Profile saved. Looking good!');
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
    keepSchedule(schedule);
    setActingId('');
    if (!isShared)
      updatePlan(plan => changes.setFreeSlots(plan, you.id, freeSlotsAround(schedule)));
    say('Schedule added. Your free hours are filled in.');
    return true;
  }

  function forgetSchedule() {
    dropSchedule();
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

  /** Which buddy someone is: the one they picked, or else their place in the group. */
  function buddyNumber(person: Person) {
    if (isAvatar(person.avatar)) return person.avatar;
    const place = plan.people.findIndex(other => other.id === person.id);
    return Math.max(0, place);
  }

  async function saveGroup(nameFor: (person: Person) => string, newPersonName: string) {
    if (isShared) return changeShared('rename-self', { name: nameFor(you) || you.name });
    updatePlan(plan => changes.addPerson(changes.renamePeople(plan, nameFor), newPersonName));
    return true;
  }

  function removePerson(person: Person) {
    if (isShared) void changeShared('remove-member', { userId: person.id });
    else updatePlan(plan => changes.removePerson(plan, person.id));
  }

  async function createGroup() {
    try {
      await cloud.createGroup();
      say('New group ready. Invite your friends from Group.');
    } catch (error) {
      say(errorText(error));
    }
  }

  /** Guests only have one group, so theirs is emptied. */
  async function deleteGroup() {
    if (isShared) {
      try {
        await cloud.deleteGroup();
      } catch (error) {
        say(errorText(error));
        return false;
      }
    } else {
      updatePlan(() => newPlan(you));
      setActingId('');
      choose({ time: null, spot: null });
    }
    say('Group deleted.');
    return true;
  }

  // Invitations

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
    rememberGuest(person);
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
    me,
    findMe,
    followMe,
    forecast: weather.forecast,
    forecastIsForMe: weather.isForMe,
    forecastFailed: weather.failed,
    reloadForecast: weather.reload,
    sunTimes: weather.sunTimes,
    toastMessage: toast.message,
    say,
    copyText: toast.copyText,
    buddyNumber,
    saveProfile,
    changePassword: (current: string, next: string) =>
      account.changePassword(cloud.user?.email, current, next),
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
    createGroup,
    deleteGroup,
    closeInvitation,
    joinInvitation,
  };
}
