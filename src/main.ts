import { motion } from './ink/motion';
import { Pen } from './ink/pen';
import { setUpParts } from './jobs/parts/view';
import { setUpTicket } from './jobs/ticket/view';
import { $ } from './util/dom';
import { setUpCases } from './views/case';
import { setUpHome } from './views/home';
import { Router } from './views/router';

const pen = new Pen($<HTMLCanvasElement>('ink'), document.querySelector('main')!);
pen.setStill(!motion.get());

const router = new Router(pen);
setUpHome(router);
setUpCases(router);
setUpParts(router);
setUpTicket(router);
router.start();
document.documentElement.classList.add('ready');
