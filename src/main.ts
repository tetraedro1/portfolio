import { NAME } from './ink/drawings';
import { motion } from './ink/motion';
import { Pen } from './ink/pen';
import { Route } from './ink/route';

const pen = new Pen(document.querySelector('#ink')!, document.querySelector('main')!);
pen.setStill(!motion.get());
pen.fit();
const box = document.querySelector('#name')!.getBoundingClientRect();
const scale = box.width / 790;
pen.redrawAll(
  new Route().pen(3).stroke(NAME[0], { x: box.x + 24 * scale, y: box.bottom - 24 * scale, scale }),
);
