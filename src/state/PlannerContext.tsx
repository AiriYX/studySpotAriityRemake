import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { everyoneIsFree } from '../lib/bestTimes';
import { hourText, parseSlot, weekdayText } from '../lib/dates';
import { isSamePlace, type Place } from '../lib/places';
import * as changes from '../lib/planChanges';
import { isInviteLink, loadPlan, planFromInviteLink, savePlan } from '../lib/planStorage';
import {
  deleteSchedule,
  freeSlotsAround,
  loadSchedule,
  saveSchedule,
} from '../lib/schedule/schedule';
import type { Schedule } from '../lib/schedule/types';
import { readJson, removeKey, writeJson } from '../lib/storage';
import { newId } from '../lib/text';
import type { Decided, Person, Plan, Spot, StartTime } from '../lib/types';
import { useForecast } from './useForecast';
import { goTo } from './useRoute';
import { useToast } from './useToast';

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
  const [plan, setPlan] = useState(loadPlan);
  const [user, setUser] = useState(() => readJson<Person>(localStorage, USER_KEY));
  const [choice, setChoice] = useState(
    () => readJson<Choice>(sessionStorage, CHOICE_KEY) ?? FIRST_CHOICE,
  );
  const [schedule, setSchedule] = useState(loadSchedule);
  const [invitation, setInvitation] = useState(planFromInviteLink);
  const [actingId, setActingId] = useState('');
  const [tieBreakerId, setTieBreakerId] = useState('');
  const weather = useForecast();
  const toast = useToast();
  const { say } = toast;

  const you = plan.people.find(person => person.id === user?.id) ?? plan.people[0];
  /** Whose hours and votes are being filled in. Usually you. */
  const actor = plan.people.find(person => person.id === actingId) ?? you;

  useEffect(() => {
    const checkForInvite = () => {
      const plan = planFromInviteLink();
      if (plan) setInvitation(plan);
    };
    addEventListener('hashchange', checkForInvite);
    return () => removeEventListener('hashchange', checkForInvite);
  }, []);

  function updatePlan(change: (plan: Plan) => Plan) {
    setPlan(current => {
      const next = { ...change(current), sample: false };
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

  /** A blank name keeps the example name. */
  function signIn(name: string) {
    const first = plan.people[0];
    if (name) {
      updatePlan(plan =>
        changes.renamePeople(plan, person => (person.id === first.id ? name : person.name)),
      );
    }
    rememberUser({ id: first.id, name: name || first.name });
    goTo('when');
  }

  function signOut() {
    removeKey(localStorage, USER_KEY);
    setUser(null);
    goTo('');
  }

  // Free hours

  function markSlots(slots: string[], isFree: boolean) {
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

  function importSchedule(schedule: Schedule) {
    saveSchedule(schedule);
    setSchedule(schedule);
    setActingId('');
    updatePlan(plan => changes.setFreeSlots(plan, you.id, freeSlotsAround(schedule)));
    say('Schedule added. Your free hours are filled in.');
  }

  function forgetSchedule() {
    deleteSchedule();
    setSchedule(null);
    say('Schedule removed. Your marked hours stay.');
  }

  // Places and votes

  const toggleVote = (spot: Spot) =>
    updatePlan(plan => changes.toggleVote(plan, spot.id, actor.id));

  function addSpot(details: Omit<Spot, 'id' | 'custom'>) {
    const spot: Spot = { ...details, id: newId(), custom: true };
    updatePlan(plan => changes.addSpot(plan, spot, actor.id));
    choose({ spot: spot.id });
    say(`${spot.name} added with ${actor.name}’s vote.`);
  }

  /** Adds a search result, or votes for it if it's already on the list. */
  function suggestPlace(place: Place) {
    const existing = plan.spots.find(spot => isSamePlace(spot, place));
    if (!existing) {
      const { name, kind, lat, lng } = place;
      addSpot({ name, kind, lat, lng });
      return;
    }
    choose({ spot: existing.id });
    if (plan.votes[existing.id]?.includes(actor.id))
      say(`${existing.name} is already on the list.`);
    else toggleVote(existing);
  }

  function removeSpot(spot: Spot) {
    updatePlan(plan => changes.removeSpot(plan, spot.id));
    choose({ spot: null });
  }

  // The final decision

  function confirmSession(decided: Decided) {
    updatePlan(plan => changes.setDecided(plan, decided));
    scrollTo(0, 0);
  }

  function reopenVote() {
    setTieBreakerId('');
    updatePlan(plan => changes.setDecided(plan, undefined));
  }

  // The group

  function saveGroup(nameFor: (person: Person) => string, newPersonName: string) {
    updatePlan(plan => changes.addPerson(changes.renamePeople(plan, nameFor), newPersonName));
  }

  const removePerson = (person: Person) =>
    updatePlan(plan => changes.removePerson(plan, person.id));

  function startOver() {
    updatePlan(() => changes.startOver(you));
    choose({ time: null });
  }

  // Invitations

  function closeInvitation() {
    if (isInviteLink()) history.replaceState(null, '', '#/when');
    setInvitation(null);
  }

  /** Join as someone already in the plan, or as a new person. */
  function joinInvitation(existing: Person | null) {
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
    user,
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
    sunTimes: weather.sunTimes,
    toastMessage: toast.message,
    say,
    copyText: toast.copyText,
    /** Each person's place in the group decides which buddy they are. */
    buddyNumber: (person: Person) => plan.people.findIndex(other => other.id === person.id),
    signIn,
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
