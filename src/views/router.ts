import { SHEETS } from '../content/site';
import type { ViewId } from '../content/types';
import type { Pen } from '../ink/pen';
import { BLUE, RED, Route } from '../ink/route';
import { $ } from '../util/dom';
import { layOut, write } from './handwriting';
import { drawTop } from './sheet';

export interface Hooks {
  enter?(): void;
  leave?(): void;
  /** Extra ink on the sheet, in the colour of the AI. */
  blue?(route: Route): void;
  /** Extra ink on the sheet, in the colour of a person. */
  red?(route: Route): void;
}

const TITLE = document.title;
const isView = (id: string): id is ViewId => id === 'inicio' || Object.hasOwn(SHEETS, id);

/** Which sheet is open. The address bar decides, so links and the back button just work. */
export class Router {
  current: ViewId = 'inicio';
  private readonly hooks = new Map<ViewId, Hooks>();
  private pending = 0;
  private onlyMoved = true;

  constructor(readonly pen: Pen) {}

  on(id: ViewId, hooks: Hooks): void {
    this.hooks.set(id, { ...this.hooks.get(id), ...hooks });
  }

  go(id: ViewId): void {
    location.hash = id;
  }

  start(): void {
    history.scrollRestoration = 'manual';
    this.open(this.requested());
    this.pen.fit();
    this.pen.redrawAll(this.draw());
    addEventListener('hashchange', () => this.change(this.requested()));
    addEventListener('resize', () => this.redraw(true));
    new ResizeObserver(() => this.redraw(true)).observe(document.querySelector('main')!);
    // letters change width when the font arrives
    document.fonts.addEventListener('loadingdone', () => this.redraw(true));
    addEventListener('keydown', (e) => {
      const typing = e.target instanceof Element && e.target.closest('input, textarea, dialog');
      if (e.key === 'Escape' && !typing && this.current !== 'inicio') this.go('inicio');
    });
  }

  /**
   * Draws the sheet again on the next frame. `snap`: nothing is new, things have
   * only changed place.
   */
  redraw(snap = false): void {
    this.onlyMoved &&= snap;
    if (this.pending) return;
    this.pending = requestAnimationFrame(() => {
      const onlyMoved = this.onlyMoved;
      this.pending = 0;
      this.onlyMoved = true;
      this.pen.fit();
      this.pen.amend(this.draw(), onlyMoved);
    });
  }

  /** The whole sheet as one route: first the blue ink, then the red corrections. */
  draw(): Route {
    const view = $(this.current);
    const hooks = this.hooks.get(this.current);
    const notes = layOut(view);
    const isBlue = (e: HTMLElement) => e.classList.contains('blue');
    const route = new Route(7, document.documentElement.clientWidth);
    if (this.current !== 'inicio') drawTop(route, view, this.current);
    hooks?.blue?.(route);
    route.pen(1.7, BLUE);
    for (const note of notes.filter((n) => isBlue(n.element))) write(route, note);
    route.marks = route.x.length;
    route.pen(1.7, RED);
    for (const note of notes.filter((n) => !isBlue(n.element))) write(route, note);
    hooks?.red?.(route);
    return route;
  }

  private requested(): ViewId {
    const id = location.hash.slice(1);
    return isView(id) ? id : 'inicio';
  }

  private change(id: ViewId): void {
    if (id === this.current) return;
    const scrolled = scrollY;
    this.hooks.get(this.current)?.leave?.();
    this.open(id);
    scrollTo({ top: 0, behavior: 'instant' });
    this.pen.fit();
    this.pen.travel(this.draw(), scrolled);
    if (!this.pen.still) this.fadeIn($(id));
    $(id).querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }

  private open(id: ViewId): void {
    for (const view of document.querySelectorAll<HTMLElement>('.view'))
      view.toggleAttribute('data-open', view.id === id);
    this.current = id;
    document.body.dataset.view = id;
    document.title = id === 'inicio' ? TITLE : `${SHEETS[id].title} · Álvaro`;
    this.pen.pulse = id === 'inicio' ? 1.5 : 0;
    this.pen.highlight(null);
    this.hooks.get(id)?.enter?.();
  }

  private fadeIn(view: HTMLElement): void {
    view.querySelectorAll('.sheet > *').forEach((block, i) =>
      block.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 380,
        delay: 140 + Math.min(i, 4) * 70,
        easing: 'ease-out',
        fill: 'backwards',
      }),
    );
  }
}
