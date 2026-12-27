import { CASES } from '../content/cases';
import { INSIDE } from '../content/inside';
import { CLAIM, INTRO, SHEETS } from '../content/site';
import recording from '../content/recordings/tool.json';
import type { CaseId, JobId, Profile, ViewId } from '../content/types';
import { NAME } from '../ink/drawings';
import { svgPath } from '../ink/smooth';
import type { Recording } from '../jobs/workshop/recording';
import { LAYERS, NODES } from '../net/network';
import { renderCase } from './case';
import { renderCv } from './cv';
import { esc } from './html';
import { renderInside } from './inside';
import { renderParts, renderTicket, renderWorkshop } from './jobs';

type SheetId = Exclude<ViewId, 'inicio'>;

const signature = `<svg viewBox="-30 -330 800 345" aria-hidden="true"><path d="${svgPath(NAME)}"/></svg>`;

function header(profile: Profile): string {
  return `<header>
  <a id="logo" href="#inicio" aria-label="Álvaro, volver al inicio">${signature}</a>
  <nav aria-label="Principal"><a href="#inicio">Inicio</a><a href="#hoja">Mi CV</a>${contact(profile)}</nav>
</header>`;
}

/** Without JavaScript it opens the mail program; with it, the contact dialog. */
function contact(profile: Profile, className = ''): string {
  const href = profile.email ? `mailto:${esc(profile.email)}` : '#hoja';
  return `<a data-contact class="${className}" href="${href}">Escribirme</a>`;
}

function home(profile: Profile): string {
  const net = LAYERS.map((title, layer) => {
    const links = NODES.filter((n) => n.layer === layer).map(
      (n) =>
        `<li><a class="node" href="#${n.id}"><span>${esc(n.name)}</span> <small>${esc(n.note)}</small></a></li>`,
    );
    return `<div class="layer" data-layer="${layer}"><h3>${title}</h3><ul>${links.join('')}</ul></div>`;
  });
  return `<section class="view" id="inicio" data-open>
  <div class="side">
    <p class="hand blue">azul: lo hace la IA</p>
    <p class="hand">rojo: lo decide una persona</p>
    <button id="motion-switch" class="link" type="button" hidden>Quitar animaciones</button>
  </div>
  <div class="sheet cover">
    <div class="say">
      <h1 id="name"><span>Álvaro</span></h1>
      <h2 tabindex="-1">${esc(CLAIM.before)} <span id="fix"><s id="wrong">${esc(CLAIM.wrong)}</s> <ins class="hand">${esc(CLAIM.right)}</ins></span></h2>
      <p>${esc(INTRO)}</p>
      <div class="act"><a class="btn" href="#hoja">Mi CV en una hoja</a>${contact(profile, 'btn line')}</div>
    </div>
    <nav id="net" aria-label="Lo que he hecho">${net.join('')}</nav>
    <a id="drawer" class="link" href="#cajon">Cajón de inventos</a>
  </div>
</section>`;
}

function sheet(id: SheetId, body: string): string {
  const { title, lead, margin } = SHEETS[id];
  return `<section class="view" id="${id}">
  <div class="side"><p class="hand">${esc(margin)}</p></div>
  <div class="sheet">
    <div class="top"><i class="art"></i><h2 tabindex="-1">${esc(title)}</h2><p>${esc(lead)}</p></div>
    ${body}
  </div>
</section>`;
}

const caseBody = (id: CaseId) => renderCase(CASES.find((c) => c.id === id)!);

/** Everything inside <body>: the whole site can be read before any script runs. */
export function renderPage(profile: Profile): string {
  const inside = (id: JobId) => renderInside(INSIDE[id], profile.github);
  const bodies: Record<SheetId, string> = {
    piezas: renderParts() + inside('piezas'),
    tique: renderTicket() + inside('tique'),
    taller: renderWorkshop(recording as unknown as Recording) + inside('taller'),
    pantalla: caseBody('pantalla'),
    bot: caseBody('bot'),
    equipo: caseBody('equipo'),
    hoja: renderCv(profile),
    cajon: '',
  };
  const sheets = (Object.keys(bodies) as SheetId[]).map((id) => sheet(id, bodies[id]));
  return `<canvas id="ink" aria-hidden="true"></canvas>
${header(profile)}
<main>
${home(profile)}
${sheets.join('\n')}
</main>`;
}
