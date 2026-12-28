export type JobId = 'piezas' | 'tique' | 'taller';
export type CaseId = 'pantalla' | 'bot' | 'equipo';
export type ViewId = 'inicio' | JobId | CaseId | 'hoja' | 'cajon';

/** What only Álvaro knows. `null` means nobody has filled it in yet. */
export interface Profile {
  fullName: string | null;
  /** When he finishes, as it should be read: «junio de 2027». */
  graduation: string | null;
  lookingFor: string | null;
  place: string | null;
  email: string | null;
  languages: string | null;
  /** The repository of this page, not the profile: «https://github.com/user/portfolio». */
  repository: string | null;
  linkedin: string | null;
}

export interface Case {
  id: CaseId;
  problem: string;
  decisions: string[];
  failure: string;
  result: string;
  /** The part of the result that the red pen circles. */
  proof: string;
  madeWith: string[];
  tests: string | null;
  ai: string[];
  me: string[];
  links: { text: string; url: string }[];
  whyPrivate?: string;
}
