import { motion } from '../ink/motion';
import { RED } from '../ink/route';
import { drawHome } from '../net/draw-network';
import { $, box } from '../util/dom';
import type { Router } from './router';

export function setUpHome(router: Router): void {
  router.on('inicio', {
    blue: drawHome,
    red: (route) => route.pen(2.4, RED).strike(box($('wrong'))),
  });

  for (const node of document.querySelectorAll<HTMLAnchorElement>('#net a')) {
    const light = () => router.pen.highlight(node.hash.slice(1));
    const dim = () => router.pen.highlight(null);
    node.addEventListener('pointerenter', light);
    node.addEventListener('focus', light);
    node.addEventListener('pointerleave', dim);
    node.addEventListener('blur', dim);
  }

  const button = $<HTMLButtonElement>('motion-switch');
  const label = () => {
    button.textContent = router.pen.still ? 'Poner animaciones' : 'Quitar animaciones';
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    motion.set(router.pen.still);
    router.pen.setStill(!router.pen.still);
    router.pen.redrawAll(router.draw());
    label();
  });
  label();
}
