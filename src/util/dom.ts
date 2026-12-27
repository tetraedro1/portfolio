import type { Box } from '../ink/route';

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`There is no #${id} in the page`);
  return found as T;
};

/** Creates an element. Text always goes in as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = '',
  props: Partial<HTMLElementTagNameMap[K]> = {},
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return Object.assign(node, props);
}

/** Where an element is on the page, not on the window. */
export function box(element: Element): Box {
  const r = element.getBoundingClientRect();
  return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
}

export const isWide = () => document.documentElement.clientWidth >= 900;
