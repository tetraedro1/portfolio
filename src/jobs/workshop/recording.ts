/** An AI writing a program, piece by piece, as it happened. */
export interface Step {
  request: string;
  /** [milliseconds since it began to write, text] */
  chunks: [number, string][];
}

export interface Recording {
  recordedAt: string;
  model: string;
  steps: Step[];
}

export const documentOf = (step: Step): string => step.chunks.map(([, text]) => text).join('');

export const duration = (step: Step): number => step.chunks.at(-1)?.[0] ?? 0;

/** What was written after so many milliseconds. */
export const textAt = (step: Step, milliseconds: number): string =>
  step.chunks
    .filter(([at]) => at <= milliseconds)
    .map(([, text]) => text)
    .join('');

/** «claude-sonnet-5-6» → «Claude Sonnet 5.6» */
export function modelName(id: string): string {
  const parts = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(id);
  if (!parts) return id;
  const [, name, major, minor] = parts;
  return `Claude ${name[0].toUpperCase()}${name.slice(1)} ${major}.${minor}`;
}

// #region sealed
/**
 * The program was written by an AI, so it is not trusted: it runs in a frame
 * without access to this page, and this rule keeps it away from the network.
 */
export function sealed(html: string): string {
  const rule = [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    "script-src 'unsafe-inline'",
    "form-action 'none'",
  ].join('; ');
  const head = /<head(\s[^>]*)?>/i;
  if (!head.test(html)) throw new Error('A document without <head> cannot be sealed');
  return html.replace(
    head,
    (tag) => `${tag}<meta http-equiv="Content-Security-Policy" content="${rule}">`,
  );
}
// #endregion sealed
