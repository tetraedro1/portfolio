import { inkLines, type Route } from '../ink/route';
import { box } from '../util/dom';

const LEADING = 1.32;

/** Real text in the page, invisible, with ink written on top. */
export interface Handwritten {
  element: HTMLElement;
  size: number;
  lines: string[];
}

/** Splits every handwritten text of a sheet into lines and makes room for them. */
export function layOut(view: HTMLElement): Handwritten[] {
  const visible = [...view.querySelectorAll<HTMLElement>('.hand')].filter(
    (e) => e.offsetParent && e.textContent.trim(),
  );
  const written = visible.map((element) => {
    const size = Number(getComputedStyle(element).getPropertyValue('--size')) || 11;
    const room = element.clientWidth - tickRoom(element, size);
    return { element, size, lines: inkLines(element.textContent, size, Math.max(room, 60)) };
  });
  for (const { element, size, lines } of written)
    element.style.height = `${size * (2.65 + (lines.length - 1) * LEADING * 1.9)}px`;
  return written;
}

export function write(route: Route, { element, size, lines }: Handwritten): void {
  const { x, y } = box(element);
  if (element.hasAttribute('data-tick')) route.tick(x + 2, y + size * 1.75, size * 1.5);
  route.text(lines, x + 1 + tickRoom(element, size), y + size * 1.85, size, LEADING);
}

const tickRoom = (element: HTMLElement, size: number) =>
  element.hasAttribute('data-tick') ? size * 2.3 : 0;
