import { NAME } from '../ink/drawings';
import { BLUE, inkWidth, RED, Route } from '../ink/route';
import { svgPath } from '../ink/smooth';

/** The signature as a drawing, for the places where the canvas does not reach. */
export const signature = `<svg class="ink-svg sign" viewBox="-30 -330 800 345" aria-hidden="true"><path d="${svgPath(NAME)}"/></svg>`;

/** The icon of the tab: the first letter of the signature, which is its first 18 points. */
export const renderIcon = (): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-92 -338 360 360"><path d="${svgPath([NAME[0].slice(0, 18)])}" fill="none" stroke="#17339e" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const SIZE = 20;

/** The strokes of one ink as an SVG path. */
function pathOf({ x, y, w, c }: Route, ink: number): string {
  let path = '';
  let down = false;
  for (let i = 0; i < x.length; i++) {
    const seen = w[i] > 0 && c[i] === ink;
    if (seen) path += `${down ? 'L' : 'M'}${x[i].toFixed(1)} ${y[i].toFixed(1)}`;
    down = seen;
  }
  return path;
}

function drawing(word: string, route: Route): string {
  const width = Math.ceil(inkWidth(word, SIZE)) + 8;
  return `<svg class="ink-svg" viewBox="0 0 ${width} ${SIZE * 2.6}" aria-hidden="true"><path d="${pathOf(route, BLUE)}"/><path class="red" d="${pathOf(route, RED)}"/></svg>`;
}

/** A word in red handwriting that can be printed. As text it is still there, without being seen. */
export function handwritten(word: string): string {
  const route = new Route(3).pen(3, RED).text([word], 4, SIZE * 2, SIZE);
  return `<span class="written"><span>${word}</span>${drawing(word, route)}</span>`;
}

/** A word that the AI wrote and a person crossed out. Only a drawing: it is not to be read. */
export function crossedOut(word: string): string {
  const route = new Route(5).pen(3, BLUE).text([word], 4, SIZE * 2, SIZE);
  const box = { x: 4, y: SIZE * 0.9, w: inkWidth(word, SIZE), h: SIZE * 1.1 };
  return `<span class="written struck">${drawing(word, route.pen(3, RED).strike(box))}</span>`;
}
