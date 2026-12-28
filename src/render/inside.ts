import { readFileSync } from 'node:fs';
import type { Inside } from '../content/inside';
import { esc, list } from './html';

/** The lines between `// #region name` and `// #endregion name`, without their indentation. */
export function region(source: string, name: string): string {
  const lines = source.split(/\r?\n/);
  const from = lines.findIndex((l) => l.trim() === `// #region ${name}`);
  const to = lines.findIndex((l) => l.trim() === `// #endregion ${name}`);
  if (from < 0 || to < from) throw new Error(`There is no region called «${name}»`);
  const inside = lines.slice(from + 1, to);
  const indents = inside.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length);
  const common = Math.min(...indents);
  return inside.map((l) => l.slice(common)).join('\n');
}

export function renderInside(
  { what, file, region: name, canFail }: Inside,
  repository: string | null,
) {
  const code = region(readFileSync(file, 'utf8'), name);
  const link = repository
    ? `<p><a href="${esc(repository)}/blob/main/${esc(file)}">Ver el archivo entero</a></p>`
    : '';
  return `<details class="inside">
  <summary>Ver por dentro</summary>
  <p>${esc(what)}</p>
  <h3>El código que está funcionando ahora mismo</h3>
  <pre tabindex="0" aria-label="Código de ${esc(file)}"><code>${esc(code)}</code></pre>
  ${link}
  <h3>Qué puede fallar</h3>
  <ul>${list(canFail)}</ul>
</details>`;
}
