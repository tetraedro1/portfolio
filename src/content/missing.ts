import type { Profile } from './types';

/** Data without which the page must not be published, and how the page names them. */
const REQUIRED: [keyof Profile, string][] = [
  ['fullName', 'nombre completo'],
  ['graduation', 'fecha en que acaba'],
  ['lookingFor', 'puesto que busca'],
  ['place', 'lugar'],
  ['email', 'correo'],
  ['languages', 'idiomas'],
];

export const missing = (profile: Profile): string[] =>
  REQUIRED.filter(([key]) => !profile[key]?.trim()).map(([, name]) => name);

/** The name of a gap, for the places of the page where it shows. */
export const gapName = (key: keyof Profile): string =>
  REQUIRED.find(([k]) => k === key)?.[1] ?? key;
