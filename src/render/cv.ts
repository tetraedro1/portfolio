import { gapName } from '../content/missing';
import { CLAIM, SHEETS, WAY_OF_WORKING } from '../content/site';
import type { Case, CaseId, Profile, ViewId } from '../content/types';
import { esc, fill } from './html';
import { crossedOut, handwritten, signature } from './ink';

export interface Skill {
  name: string;
  usedIn: ViewId[];
}

/** How each case is called when there is only room for a word or two. */
const SHORT: Record<CaseId, string> = {
  pantalla: 'la app',
  bot: 'el bot',
  equipo: 'el hospital',
};

/** Every technology with the cases where it was used. There is no way to add one without a case. */
export function skills(cases: Case[]): Skill[] {
  const found = new Map<string, ViewId[]>();
  for (const { id, madeWith } of cases)
    for (const name of madeWith) found.set(name, [...(found.get(name) ?? []), id]);
  return [...found].map(([name, usedIn]) => ({ name, usedIn }));
}

const data = (profile: Profile, key: keyof Profile) => fill(profile[key], gapName(key));

function link(url: string | null | undefined, name: string, className = ''): string {
  if (!url) return '';
  const shown = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  return `<li class="${className}">${name}: <a href="${esc(url)}">${esc(shown)}</a></li>`;
}

function contact(profile: Profile, site?: string): string {
  const { email } = profile;
  const address = email
    ? `<a href="mailto:${esc(email)}">${esc(email)}</a>`
    : data(profile, 'email');
  return `<ul class="reach">
    <li>${address}</li><li>${data(profile, 'place')}</li>
    ${link(site, 'Portfolio', 'on-paper')}${link(profile.linkedin, 'LinkedIn')}${link(profile.repository, 'Código de esta web')}
  </ul>`;
}

const project = ({ id, result }: Case) => {
  const { title, lead } = SHEETS[id];
  return `<li><h5><a href="#${id}">${esc(title)}</a></h5><p>${esc(lead)} ${esc(result)}</p></li>`;
};

function skill({ name, usedIn }: Skill): string {
  const where = usedIn.map((id) => `<a href="#${id}">${SHORT[id as CaseId]}</a>`);
  return `<div><dt>${esc(name)}</dt><dd>${where.join(', ')}</dd></div>`;
}

/** `site`: where the page is published. Only the printed CV needs to say it. */
export function renderCv(profile: Profile, cases: Case[], site?: string): string {
  return `<div class="act" id="cv-actions" hidden><button class="btn" id="print" type="button">Imprimir o guardar en PDF</button></div>
<article class="cv" data-name="${esc(profile.fullName ?? '')}">
  <div class="cv-head">
    ${signature}
    <h3>${data(profile, 'fullName')}</h3>
    <p class="big">${data(profile, 'lookingFor')}</p>
    ${contact(profile, site)}
  </div>
  <section class="cv-way">
    <p class="claim">${esc(CLAIM.before)} ${crossedOut(CLAIM.wrong)} ${handwritten(CLAIM.right)}</p>
    <p>${esc(WAY_OF_WORKING)}</p>
  </section>
  <section class="cv-projects"><h4>Lo que he hecho</h4><ul>${cases.map(project).join('')}</ul></section>
  <div class="cv-side">
    <section><h4>Estudios</h4><p>Ingeniería Informática, UCLM.<br />Acabo en ${data(profile, 'graduation')}.</p></section>
    <section><h4>Tecnologías, y dónde las usé</h4><dl>${skills(cases).map(skill).join('')}</dl></section>
    <section><h4>Idiomas</h4><p>${data(profile, 'languages')}</p></section>
  </div>
</article>`;
}
