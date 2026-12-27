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
  github: string | null;
  linkedin: string | null;
}
