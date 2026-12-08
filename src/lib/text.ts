export const newId = () => Math.random().toString(36).slice(2, 9);

/** "Kim" -> "Kim’s", and guests without a name get "Your". */
export const possessive = (name: string) => (name === 'You' ? 'Your' : `${name}’s`);

/** ["Kim", "Jun", "Ari"] -> "Kim, Jun and Ari" */
export function listNames(people: { name: string }[]) {
  const names = people.map(person => person.name);
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
