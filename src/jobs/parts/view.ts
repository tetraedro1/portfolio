import type { Point } from '../../ink/points';
import type { Route } from '../../ink/route';
import { $, box, el } from '../../util/dom';
import { mix, TAU } from '../../util/math';
import { count, plural } from '../../util/text';
import type { Router } from '../../views/router';
import { Brain, HIDDEN, INPUTS } from './brain';
import { type Kind, newWasher, outline, portrait, seen, type Washer } from './washer';

type Label = 0 | 1;
interface Part {
  washer: Washer;
  picture: Float32Array;
  /** What the visitor said: 0 good, 1 bad. */
  mark: Label | null;
}
interface Lesson {
  part: Part;
  label: Label;
  /** The same part in many positions: a washer is the same whichever way it lies. */
  views: Float32Array[];
}

const TURNS = 72;
const LESSONS_PER_MARK = 12000;
/** Milliseconds of each frame spent learning, so the page never freezes. */
const STUDY = 9;
const SIGNS = ['M14 54 40 80 88 18', 'M20 20 80 80M80 20 20 80'];
const NAMES = ['buena', 'defectuosa'];

export function setUpParts(router: Router): void {
  let brain = new Brain();
  let tray: Part[] = [];
  let lessons: Lesson[] = [];
  let goal = 0;
  let looking = 0;
  let studying = false;
  let shownAt = 0;
  const noisy = new Float32Array(INPUTS);
  const opinion = (part: Part) => brain.think(part.picture);
  const canStudy = () => [0, 1].every((label) => lessons.some((l) => l.label === label));

  function newTray(): void {
    const kinds = Array.from({ length: 12 }, (_, i): Kind =>
      i < 3 ? 'crack' : i < 6 ? 'hole' : 'ok',
    );
    tray = kinds
      .map((kind) => ({ kind, order: Math.random() }))
      .sort((a, b) => a.order - b.order)
      .map(({ kind }) => {
        const washer = newWasher(kind);
        return { washer, picture: seen(washer), mark: null };
      });
    looking = 0;
    $('tray').replaceChildren(...tray.map(button));
    show();
  }

  function button(part: Part, i: number): HTMLButtonElement {
    const b = el('button', '', { type: 'button' });
    b.append(portrait(part.washer));
    b.insertAdjacentHTML(
      'beforeend',
      '<svg viewBox="0 0 100 100" aria-hidden="true"><path/></svg>',
    );
    const look = () => {
      if (looking === i) return;
      looking = i;
      show();
    };
    b.addEventListener('click', () => {
      looking = i;
      mark(part, part.mark === null ? 0 : part.mark === 0 ? 1 : null);
      show();
    });
    b.addEventListener('pointerenter', look);
    b.addEventListener('focus', look);
    return b;
  }

  function mark(part: Part, label: Label | null): void {
    part.mark = label;
    lessons = lessons.filter((l) => l.part !== part);
    if (label !== null) {
      const views = Array.from({ length: TURNS }, (_, k) =>
        seen(part.washer, (k / TURNS) * TAU * 3, mix(0.9, 1.1, Math.random())),
      );
      lessons.push({ part, label, views });
    }
    goal = brain.steps + LESSONS_PER_MARK;
    study();
  }

  function study(): void {
    if (studying) return;
    studying = true;
    const turn = () => {
      if (!canStudy() || brain.steps >= goal || router.current !== 'piezas') {
        studying = false;
        return show();
      }
      const start = performance.now();
      while (performance.now() - start < STUDY && brain.steps < goal) lesson();
      if (performance.now() - shownAt > 130) show();
      requestAnimationFrame(turn);
    };
    turn();
  }

  /** Good and bad take turns, or it would learn to always give the commonest answer. */
  function lesson(): void {
    const label = (brain.steps % 2) as Label;
    const same = lessons.filter((l) => l.label === label);
    const { views } = same[Math.floor(Math.random() * same.length)];
    const view = views[Math.floor(Math.random() * TURNS)];
    for (let i = 0; i < INPUTS; i++) noisy[i] = view[i] + (Math.random() - 0.5) * 0.3;
    brain.learn(noisy, label);
  }

  function show(): void {
    shownAt = performance.now();
    const knows = canStudy() && brain.steps > 0;
    let right = 0;
    let free = 0;
    tray.forEach((part, i) => {
      const b = $('tray').children[i];
      const guess = knows ? Number(opinion(part).bad > 0.5) : null;
      const verdict = part.mark ?? guess;
      const wrong =
        part.mark === null && guess !== null && Boolean(guess) !== (part.washer.kind !== 'ok');
      if (part.mark === null && guess !== null) {
        free++;
        if (!wrong) right++;
      }
      b.classList.toggle('mine', part.mark !== null);
      b.classList.toggle('miss', wrong);
      b.querySelector('path')!.setAttribute('d', verdict === null ? '' : SIGNS[verdict]);
      const says =
        part.mark !== null
          ? `la has marcado como ${NAMES[part.mark]}`
          : guess !== null
            ? `la red dice que es ${NAMES[guess]}`
            : 'sin marcar';
      b.setAttribute('aria-label', `Pieza ${i + 1}: ${says}`);
    });
    $('score').textContent = score(knows, free, right);
    $('wires-note').textContent = brain.steps
      ? `La red mira la pieza ${looking + 1}. Ha repasado tus marcas ${count(brain.steps)} veces.`
      : 'Esta red es de verdad y aún no sabe nada.';
    if (router.current === 'piezas') router.redraw(true);
  }

  function score(knows: boolean, free: number, right: number): string {
    if (!lessons.length) return 'Marca al menos una buena y una mala.';
    if (!knows) return `Ahora marca una ${lessons[0].label === 0 ? 'mala' : 'buena'}.`;
    const marks = plural(lessons.length, 'marca tuya', 'marcas tuyas');
    if (!free) return `Has marcado todas tú. Pide otra bandeja y mira qué ha aprendido.`;
    const help = right < free ? ' Las que falla llevan un recuadro rojo: márcalas tú.' : '';
    return `Con ${marks} ha separado las otras ${free} y acierta en ${right}.${help}`;
  }

  function markSix(): void {
    if (tray.every((p) => p.mark !== null)) newTray();
    const wanted: [Kind, number][] = [
      ['crack', 2],
      ['hole', 1],
      ['ok', 3],
    ];
    for (const [kind, howMany] of wanted)
      tray
        .filter((p) => p.washer.kind === kind && p.mark === null)
        .slice(0, howMany)
        .forEach((p) => mark(p, kind === 'ok' ? 0 : 1));
    show();
  }

  $('tray-new').addEventListener('click', newTray);
  $('tray-six').addEventListener('click', markSix);
  $('tray-forget').addEventListener('click', () => {
    lessons = [];
    brain = new Brain();
    newTray();
  });

  router.on('piezas', {
    enter: () => (tray.length ? study() : newTray()),
    blue: (route) => {
      const part = tray[looking];
      if (part) drawNetwork(route, brain, part.washer, opinion(part));
    },
  });
}

/** One zigzag through the network: the part, the neurons that react and the two answers. */
function drawNetwork(
  route: Route,
  brain: Brain,
  washer: Washer,
  { good, bad, hidden }: ReturnType<Brain['think']>,
): void {
  const area = box($('wires'));
  const size = Math.min(130, area.w * 0.28);
  const middle = area.y + area.h / 2;
  const left = area.x + 4;
  const neuronX = area.x + area.w * 0.55;
  const answerX = area.x + area.w - 54;
  const neuronY = (j: number) => area.y + 14 + (j * (area.h - 28)) / (HIDDEN - 1);
  const answers = [
    { y: middle - 58, chance: good, name: 'bien' },
    { y: middle + 58, chance: bad, name: 'mal' },
  ];

  route.pen(2.4);
  for (const stroke of outline(washer))
    route.stroke(
      stroke.map(([x, y]): Point => [left + x * size, middle - size / 2 + y * size]),
      { lift: true },
    );

  for (let j = 0; j < HIDDEN; j++) {
    const strength = Math.abs(hidden[j]);
    const answer = answers[brain.toOutput[j] > brain.toOutput[HIDDEN + j] ? 0 : 1];
    const spread = j / (HIDDEN - 1) - 0.5;
    const y = neuronY(j);
    const start: Point = [left + size * 0.98, middle + spread * size * 0.7];
    const end: Point = [answerX - 9, answer.y + spread * 22];
    const into: Point[] = [
      start,
      [mix(start[0], neuronX, 0.55), mix(start[1], y, 0.75)],
      [neuronX, y],
    ];
    const outOf: Point[] = [[neuronX, y], [mix(neuronX, answerX, 0.5), mix(y, end[1], 0.35)], end];
    const thin = 0.5 + Math.max(0.2, strength) * 1.4;
    const thick = 0.4 + strength * answer.chance * 2.2;
    // there and back, so the pen does not have to cross the drawing
    if (j % 2) {
      route.pen(thick).stroke([...outOf].reverse(), { lift: true });
      route.pen(thin).stroke([...into].reverse());
    } else {
      route.pen(thin).stroke(into, { lift: j === 0 });
      route.pen(thick).stroke(outOf);
    }
  }
  for (const { y, chance, name } of answers)
    route.pen(brain.steps && chance > 0.5 ? 2.4 : 1.3).text([name], answerX, y + 5, 11);
}
