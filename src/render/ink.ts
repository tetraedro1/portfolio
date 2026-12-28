import { NAME } from '../ink/drawings';
import { inkWidth, Route } from '../ink/route';
import { svgPath } from '../ink/smooth';

/** The signature as a drawing, for the places where the canvas does not reach. */
export const signature = `<svg class="ink-svg sign" viewBox="-30 -330 800 345" aria-hidden="true"><path d="${svgPath(NAME)}"/></svg>`;

/** A handwritten word that can be printed. The word itself stays as text for screen readers. */
export function handwritten(word: string): string {
  const size = 20;
  const { x, y, w } = new Route(3).pen(3).text([word], 4, size * 2, size);
  let path = '';
  let down = false;
  for (let i = 0; i < x.length; i++) {
    if (w[i]) path += `${down ? 'L' : 'M'}${x[i].toFixed(1)} ${y[i].toFixed(1)}`;
    down = w[i] > 0;
  }
  const width = Math.ceil(inkWidth(word, size)) + 8;
  return `<span class="written"><span>${word}</span><svg class="ink-svg" viewBox="0 0 ${width} ${size * 2.6}" aria-hidden="true"><path d="${path}"/></svg></span>`;
}

/** The icon of the tab: the first letter of the signature, which is its first 18 points. */
export const renderIcon = (): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-92 -338 360 360"><path d="${svgPath([NAME[0].slice(0, 18)])}" fill="none" stroke="#17339e" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
