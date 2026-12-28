import { DRAWINGS } from '../ink/drawings';
import { svgPath } from '../ink/smooth';
import { list } from './html';

const TOYS = [
  ['mano', 'La mano'],
  ['dentro', 'Por dentro'],
  ['terminal', 'Terminal'],
  ['memoria', 'Memoria'],
];
const KEYS = [
  ['Pan', DRAWINGS.pan],
  ['Muela', DRAWINGS.muela],
  ['Coche', DRAWINGS.coche],
  ['Flor', DRAWINGS.flor],
] as const;

const AI = [
  'Escribió el código, incluida esta tinta.',
  'Dibujó punto por punto las letras y las figuras.',
  'Propuso los textos.',
  'La probó en un navegador y corrigió sus fallos.',
];
const ME = [
  'Para quién es: empresas que buscan a alguien que empieza.',
  'Que la propia web fuera la prueba.',
  'Que fuera compleja por dentro y tuviera personalidad.',
  'Que fuera más sutil, más profesional y más práctica que la primera versión.',
];

const panel = (id: string, body: string) =>
  `<div class="pile" data-toy="${id}" id="toy-${id}" role="tabpanel" aria-labelledby="tab-${id}">${body}</div>`;

const hand = `<p>Enciende la cámara y agita la mano: la línea se aparta. Solo miro qué se mueve; la imagen no se guarda ni sale de tu navegador.</p>
<div class="act"><button class="btn" id="camera" type="button">Encender la cámara</button></div>
<canvas id="seen" width="64" height="48" hidden></canvas>
<p id="hand-note" class="soft" role="status">También funciona con el ratón o con el dedo.</p>`;

const under = `<p>Debajo de la tinta solo hay una ristra de puntos.</p>
<div class="act">
  <button class="btn" id="points" type="button">Ver los puntos</button>
  <button class="btn line" data-sound type="button">Oír el bolígrafo</button>
</div>
<dl id="stats"></dl>
<div class="cols">
  <section class="ai"><h3>Lo hizo la IA</h3><ul>${list(AI)}</ul></section>
  <section class="me"><h3>Lo decidí yo</h3><ul>${list(ME)}</ul></section>
</div>`;

const terminal = `<div class="terminal">
  <pre id="terminal-log" role="log" tabindex="0" aria-label="Respuestas">escribe «ayuda» y pulsa Intro</pre>
  <form id="terminal" autocomplete="off">
    <span aria-hidden="true">&gt;</span>
    <input id="terminal-line" aria-label="Orden" maxlength="90" autocapitalize="off" spellcheck="false" enterkeyhint="send" />
  </form>
</div>`;

const keys = KEYS.map(
  ([name, art]) =>
    `<button type="button" aria-label="${name}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${svgPath(art)}"/></svg></button>`,
);
const memory = `<p>Repite la secuencia. Cada ronda tiene un paso más.</p>
<div id="keys">${keys.join('')}</div>
<div class="act">
  <button class="btn" id="song-start" type="button">Jugar</button>
  <button class="btn line" data-sound type="button">Poner sonido</button>
</div>
<p id="song-note" class="soft" role="status"></p>`;

export function renderDrawer(): string {
  const tabs = TOYS.map(
    ([id, name]) =>
      `<button type="button" role="tab" id="tab-${id}" data-opens="${id}" aria-controls="toy-${id}">${name}</button>`,
  );
  return `<noscript><p class="me">Estos inventos necesitan JavaScript.</p></noscript>
<div id="tabs" role="tablist" aria-label="Inventos">${tabs.join('')}</div>
<div class="cols">
  <div>${panel('mano', hand)}${panel('dentro', under)}${panel('terminal', terminal)}${panel('memoria', memory)}</div>
  <div id="toy-art" aria-hidden="true"></div>
</div>`;
}
