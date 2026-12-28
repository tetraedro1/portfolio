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

/** What each address has to look like. A wrong one would break a link without anybody noticing. */
const SHAPES: [keyof Profile, RegExp, string][] = [
  ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'nombre@dominio.es'],
  [
    'repository',
    /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/,
    'https://github.com/usuario/portfolio',
  ],
  [
    'linkedin',
    /^https:\/\/([\w-]+\.)?linkedin\.com\/in\/[^\s/]+\/?$/,
    'https://www.linkedin.com/in/usuario',
  ],
];

/** The data that are filled in but cannot be right, and how they should look. */
export const wrong = (profile: Profile): string[] =>
  SHAPES.filter(([key, shape]) => profile[key] && !shape.test(profile[key])).map(
    ([key, , example]) => `${key} («${example}»)`,
  );

/** The name of a gap, for the places of the page where it shows. */
export const gapName = (key: keyof Profile): string =>
  REQUIRED.find(([k]) => k === key)?.[1] ?? key;
