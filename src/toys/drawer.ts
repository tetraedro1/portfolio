import type { ViewId } from '../content/types';
import { measure } from '../ink/measure';
import { inkLines, inkWidth, type Route } from '../ink/route';
import { Brain } from '../jobs/parts/brain';
import { $, box, el, isWide } from '../util/dom';
import { clamp } from '../util/math';
import { count } from '../util/text';
import type { Router } from '../views/router';
import { Hand } from './hand';
import { Memory } from './memory';
import { Sound } from './sound';
import { run, type World } from './terminal';

type Toy = 'mano' | 'dentro' | 'terminal' | 'memoria';

const ART: Record<Toy, string> = {
  mano: 'mano',
  dentro: 'lupa',
  terminal: 'pantalla',
  memoria: 'cajon',
};
const KEY_ART = ['pan', 'muela', 'coche', 'flor'];
/** Pixels in a metre, as style sheets count them. */
const METRE = 3780;

/** The drawer of inventions. It is downloaded the first time somebody opens it. */
export class Drawer {
  private toy: Toy = 'mano';
  /** What the terminal has been told to write. */
  private written = '';
  private readonly tabs = [...$('tabs').querySelectorAll('button')];
  private readonly sound = new Sound();
  private readonly hand: Hand;
  private readonly memory: Memory;

  constructor(private readonly router: Router) {
    const { pen } = router;
    pen.onWrite = this.sound.write;
    this.hand = new Hand(pen);
    this.memory = new Memory(
      this.sound,
      () => router.redraw(),
      () => !pen.still && pen.drop(),
    );
    this.setUpTabs();
    this.setUpUnder();
    this.setUpTerminal();
    router.on('cajon', { leave: () => this.leave(), blue: (route) => this.draw(route) });
    this.open('mano');
  }

  private leave(): void {
    this.hand.stop();
    this.memory.stop();
    this.setBare(false);
  }

  private open(toy: Toy): void {
    this.leave();
    this.toy = toy;
    for (const panel of document.querySelectorAll<HTMLElement>('[data-toy]'))
      panel.toggleAttribute('data-open', panel.dataset.toy === toy);
    for (const tab of this.tabs) {
      const chosen = tab.dataset.opens === toy;
      tab.setAttribute('aria-selected', String(chosen));
      tab.tabIndex = chosen ? 0 : -1;
    }
    if (toy === 'dentro') this.showStats();
    if (this.router.current === 'cajon') this.router.redraw();
  }

  private setUpTabs(): void {
    const toyOf = (tab: HTMLElement) => tab.dataset.opens as Toy;
    this.tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => this.open(toyOf(tab)));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const next = this.tabs.at((i + step) % this.tabs.length)!;
        this.open(toyOf(next));
        next.focus();
      });
    });
  }

  private setUpUnder(): void {
    $('points').addEventListener('click', () => this.setBare(!this.router.pen.bare));
    const buttons = [...document.querySelectorAll<HTMLElement>('[data-sound]')];
    const labels = buttons.map((button) => button.textContent);
    for (const button of buttons)
      button.addEventListener('click', () => {
        const on = this.sound.toggle();
        buttons.forEach((b, i) => (b.textContent = on ? 'Quitar el sonido' : labels[i]));
        // something to listen to
        if (on && this.toy === 'dentro') this.router.pen.redrawAll(this.router.draw());
      });
  }

  private setBare(bare: boolean): void {
    this.router.pen.bare = bare;
    $('points').textContent = bare ? 'Ver la tinta' : 'Ver los puntos';
    this.router.pen.wake();
  }

  private showStats(): void {
    const { pen } = this.router;
    const metres = measure(this.router.draw()).length / METRE;
    const stats = [
      ['Puntos que se mueven', count(pen.pointCount)],
      ['Largo de esta línea', `${metres.toLocaleString('es-ES', { maximumFractionDigits: 1 })} m`],
      ['Números que ajusta la red de las piezas', count(new Brain().size)],
      ['Librerías en la página', 'Ninguna'],
    ];
    $('stats').replaceChildren(
      ...stats.map(([name, value]) => {
        const row = el('div');
        row.append(el('dt', name), el('dd', value));
        return row;
      }),
    );
  }

  private setUpTerminal(): void {
    const { router } = this;
    const log = $('terminal-log');
    const input = $<HTMLInputElement>('terminal-line');
    const past: string[] = [];
    let back = 0;
    const print = (text: string) => {
      log.textContent += `${log.textContent ? '\n' : ''}${text}`;
      log.scrollTop = log.scrollHeight;
    };
    const world: World = {
      go(sheet: ViewId) {
        // time to read the answer, unless the visitor has already gone somewhere else
        setTimeout(() => router.current === 'cajon' && router.go(sheet), 500);
      },
      write: (text) => {
        this.written = text;
        router.redraw();
      },
      drop: () => {
        if (!router.pen.still) router.pen.drop();
        return !router.pen.still;
      },
      togglePoints: () => {
        this.setBare(!router.pen.bare);
        return router.pen.bare;
      },
      clear: () => {
        log.textContent = '';
        this.written = '';
        router.redraw();
      },
    };

    $('terminal').addEventListener('submit', (e) => {
      e.preventDefault();
      const line = input.value.trim();
      input.value = '';
      if (!line) return;
      back = past.push(line);
      print(`> ${line}`);
      const answer = run(line, world);
      if (answer) print(answer);
    });
    input.addEventListener('keydown', (e) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!step) return;
      e.preventDefault();
      back = clamp(back + step, 0, past.length);
      input.value = past[back] ?? '';
    });
  }

  private draw(route: Route): void {
    const area = box($('toy-art'));
    if (this.toy === 'terminal' && this.written) return writeBig(route, this.written, area);
    const size = Math.min(area.w * 0.86, area.h * 0.92, 360);
    const y = area.y + area.h / 2;
    if (!isWide()) route.pen(1.4).edge(y - size * 0.42);
    const { last } = this.memory;
    const art = this.toy === 'memoria' && last !== null ? KEY_ART[last] : ART[this.toy];
    route.pen(3).artOf(art, area.x + area.w / 2, y, size, true);
  }
}

/** Writes a text as big as the space allows. */
function writeBig(route: Route, text: string, area: ReturnType<typeof box>): void {
  const width = area.w - 10;
  let size = 34;
  let lines = inkLines(text, size, width);
  const fits = () =>
    lines.length * size * 2.6 <= area.h && lines.every((line) => inkWidth(line, size) <= width);
  while (size > 12 && !fits()) lines = inkLines(text, (size -= 2), width);
  route.pen(clamp(size * 0.13, 1.8, 3.4));
  route.text(lines, area.x + 6, area.y + size * 2.1, size, 1.32);
}
