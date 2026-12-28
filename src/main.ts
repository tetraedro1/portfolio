import { motion } from './ink/motion';
import { Pen } from './ink/pen';
import { setUpParts } from './jobs/parts/view';
import { setUpTicket } from './jobs/ticket/view';
import { setUpWorkshop } from './jobs/workshop/view';
import { $ } from './util/dom';
import { setUpCases } from './views/case';
import { setUpContact } from './views/contact';
import { setUpCv } from './views/cv';
import { setUpHome } from './views/home';
import { Router } from './views/router';

// again, in case the page had given up waiting
document.documentElement.classList.add('js');

const pen = new Pen($<HTMLCanvasElement>('ink'), document.querySelector('main')!);
pen.setStill(!motion.get());

const router = new Router(pen);
setUpHome(router);
setUpCases(router);
setUpCv();
setUpContact();
setUpParts(router);
setUpTicket(router);
setUpWorkshop(router);

let drawer: Promise<unknown> | null = null;
router.on('cajon', {
  enter() {
    drawer ??= import('./toys/drawer')
      .then(({ Drawer }) => new Drawer(router))
      // without a connection it can be tried again
      .catch(() => (drawer = null));
  },
});
router.start();
document.documentElement.classList.add('ready');
