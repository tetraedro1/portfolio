import { motion } from './ink/motion';
import { Pen } from './ink/pen';
import { $ } from './util/dom';
import { setUpHome } from './views/home';
import { Router } from './views/router';

const pen = new Pen($<HTMLCanvasElement>('ink'), document.querySelector('main')!);
pen.setStill(!motion.get());

const router = new Router(pen);
setUpHome(router);
router.start();
document.documentElement.classList.add('ready');
