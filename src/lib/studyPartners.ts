import type { Decided, Person, Session, StudyPartner } from './types';

export type StudyHistoryEntry = Session & { people: Person[] };

export function sessionHasEnded(session: Session, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find(part => part.type === type)!.value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  return (
    session.day < today || (session.day === today && session.hour + session.len <= +part('hour'))
  );
}

export function rememberSession(
  history: StudyHistoryEntry[],
  decided: Decided | undefined,
  people: Person[],
  now = new Date(),
) {
  const past = history.filter(session => sessionHasEnded(session, now));
  if (
    !decided ||
    past.some(session => session.day === decided.day && session.hour === decided.hour)
  )
    return past;
  return [
    ...past,
    {
      day: decided.day,
      hour: decided.hour,
      len: decided.len,
      people: people.filter(person => decided.who.includes(person.id)),
    },
  ];
}

export function rankStudyPartners(
  history: StudyHistoryEntry[],
  userId: string,
  people: Person[],
  now = new Date(),
): StudyPartner[] {
  const partners = new Map<string, StudyPartner>();
  for (const session of history) {
    if (!sessionHasEnded(session, now) || !session.people.some(person => person.id === userId))
      continue;
    for (const person of session.people) {
      if (person.id === userId) continue;
      const current = people.find(other => other.id === person.id) ?? person;
      partners.set(person.id, {
        ...current,
        sessions: (partners.get(person.id)?.sessions ?? 0) + 1,
      });
    }
  }
  return [...partners.values()]
    .sort(
      (a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
    )
    .slice(0, 10);
}
