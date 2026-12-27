import type { Case } from '../content/types';
import { esc, list } from './html';

const paragraph = (title: string, text: string) =>
  `<section><h3>${title}</h3><p>${text}</p></section>`;

function code(c: Case): string {
  if (c.whyPrivate) return `<p>El código es privado. ${esc(c.whyPrivate)}</p>`;
  const links = c.links.map((l) => `<li><a href="${esc(l.url)}">${esc(l.text)}</a></li>`);
  return `<ul>${links.join('')}</ul>`;
}

export function renderCase(c: Case): string {
  const result = esc(c.result).replace(esc(c.proof), (proof) => `<b data-ring>${proof}</b>`);
  const made = c.tests ? [...c.madeWith, c.tests] : c.madeWith;
  return `<div class="case">
  <div class="story">
    <p class="big">${esc(c.problem)}</p>
    <section><h3>Qué decidí</h3><ol>${list(c.decisions)}</ol></section>
    ${paragraph('Qué falló', esc(c.failure))}
    ${paragraph('Cómo acabó', result)}
  </div>
  <div class="facts">
    <section class="ai"><h3>Lo hizo la IA</h3><ul>${list(c.ai)}</ul></section>
    <section class="me"><h3>Lo decidí yo</h3><ul>${list(c.me)}</ul></section>
    ${paragraph('Hecho con', esc(made.join(', ')))}
    <section><h3>El código</h3>${code(c)}</section>
  </div>
</div>`;
}
