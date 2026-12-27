import { CASES } from '../content/cases';
import { RED } from '../ink/route';
import { $, box } from '../util/dom';
import type { Router } from './router';

/** In every case, the red pen circles the proof. */
export function setUpCases(router: Router): void {
  for (const { id } of CASES)
    router.on(id, {
      red(route) {
        const proof = $(id).querySelector('[data-ring]')!;
        const lines = [...proof.getClientRects()].filter((r) => r.width > 4);
        // a circle around text split in two lines would cross out the words between
        if (lines.length === 1) route.pen(1.9, RED).ring(box(proof), 6);
      },
    });
}
