import type { ViewId } from '../content/types';
import type { Route } from '../ink/route';
import { $, box, isWide } from '../util/dom';
import { mix } from '../util/math';

/**
 * The top of any sheet: the line comes in from the signature in the margin,
 * draws the subject and ends as the rule under the title.
 */
export function drawTop(route: Route, view: HTMLElement, id: ViewId): void {
  const wide = isWide();
  const art = box(view.querySelector('.art')!);
  const top = box(view.querySelector('.top')!);
  const title = box(view.querySelector('h2')!);
  const right = top.x + top.w;
  const rule = wide ? top.y + top.h - 5 : Math.max(art.y + art.h, title.y + title.h) + 9;

  route.pen(1.4);
  if (wide) {
    const signature = box($('logo'));
    const start = signature.x + signature.w - 6;
    route.add(start, 30).stroke([
      [mix(start, art.x - 34, 0.55), 58],
      [art.x - 34, 100],
      [art.x - 13, art.y + art.h * 0.55],
    ]);
  } else {
    route.add(-12, art.y + art.h * 0.7).stroke([
      [art.x * 0.3, art.y + art.h * 0.62],
      [art.x - 9, art.y + art.h * 0.56],
    ]);
  }
  route.pen(2.4).artOf(id, art.x + art.w / 2, art.y + art.h / 2, art.w);
  const bend = art.x + art.w * 1.55;
  route.pen(1.4).stroke([
    [art.x + art.w + (wide ? 12 : 7), art.y + art.h * 0.8],
    [bend, rule - 1],
    [mix(bend, right, 0.5), rule + 1],
    [right, rule],
  ]);
}
