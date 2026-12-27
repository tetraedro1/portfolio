import { NAME } from '../ink/drawings';
import type { Point } from '../ink/points';
import type { Route } from '../ink/route';
import { bezier } from '../ink/smooth';
import { $, box, isWide } from '../util/dom';
import { clamp, mix, TAU } from '../util/math';
import { type NetNode, NODES, WALK } from './network';

interface Placed {
  node: NetNode;
  x: number;
  y: number;
  radius: number;
  size: number;
  /** Bottom of the node's label: on phones the connections leave from there. */
  low: number;
}

/** Position of each layer along the network, and of its nodes across it. */
const ALONG = { wide: [0.15, 0.5, 0.86], narrow: [0.12, 0.49, 0.86] };
const ACROSS = [[0.17, 0.5, 0.83], [0.17, 0.5, 0.83], [0.5]];

/** Puts the labels in their places and returns where every node has to be drawn. */
function placeNodes(net: HTMLElement): Map<string, Placed> {
  const wide = isWide();
  const { clientWidth: width, clientHeight: height } = net;
  const size = wide ? clamp(width * 0.145, 72, 96) : 62;
  const radius = size * 0.68;
  const origin = box(net);
  const placed = new Map<string, Placed>();

  ACROSS.forEach((across, layer) => {
    const nodes = NODES.filter((n) => n.layer === layer);
    const along = (wide ? ALONG.wide : ALONG.narrow)[layer];
    const title = net.querySelector<HTMLElement>(`[data-layer="${layer}"] h3`)!;
    nodes.forEach((node, i) => {
      const x = (wide ? along : across[i]) * width;
      const y = (wide ? across[i] * 0.97 + 0.02 : along) * height;
      const label = net.querySelector<HTMLElement>(`a[href="#${node.id}"]`)!;
      Object.assign(label.style, {
        left: `${x}px`,
        top: `${y - radius}px`,
        paddingTop: `${radius * 2 + 7}px`,
      });
      const low = origin.y + y - radius + label.offsetHeight;
      placed.set(node.id, { node, x: origin.x + x, y: origin.y + y, radius, size, low });
      if (i === 0) {
        title.style.left = `${wide ? x : 0}px`;
        title.style.top = `${y - radius - (wide ? 38 : 30)}px`;
      }
    });
  });
  return placed;
}

/** A neuron: a circle closed by the same line, a little open so it looks drawn by hand. */
function circle(route: Route, node: Placed, from: number, to: number, grow = 1): void {
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 0.42));
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = mix(from, to, i / steps);
    const r = node.radius * grow * (1 + (i / steps - 0.5) * 0.035) + route.tremor() * 1.1;
    points.push([node.x + Math.cos(angle) * r, node.y + Math.sin(angle) * r]);
  }
  route.stroke(points);
}

/** Where a connection touches a node: right or left, or below or above on phones. */
function port(node: Placed, forwards: boolean): [number, number] {
  const side = forwards ? 1 : -1;
  return isWide() ? [node.x + side * node.radius, node.y] : [node.x, node.y + side * node.radius];
}

/** A connection that leaves and arrives square to the circles. */
function connect(route: Route, from: Placed, to: Placed, forwards: boolean): void {
  const wide = isWide();
  const [x0, circleY0] = port(from, forwards);
  const [x1, circleY1] = port(to, !forwards);
  const y0 = !wide && forwards ? from.low : circleY0;
  const y1 = !wide && !forwards ? to.low : circleY1;
  const middle = wide ? (x0 + x1) / 2 : (y0 + y1) / 2;
  const curve: Point[] = [];
  for (let k = 0; k <= 18; k++) {
    const t = k / 18;
    const x = wide ? bezier(x0, middle, middle, x1, t) : bezier(x0, x0, x1, x1, t);
    const y = wide ? bezier(y0, y0, y1, y1, t) : bezier(y0, middle, middle, y1, t);
    curve.push([x + route.tremor() * 0.8, y + route.tremor() * 0.8]);
  }
  if (y0 !== circleY0)
    route.stroke([
      [x0, circleY0],
      [x0, y0],
    ]);
  route.stroke(curve);
  if (y1 !== circleY1)
    route.stroke([
      [x1, y1],
      [x1, circleY1],
    ]);
}

/** From the last letter of the name to the first neuron. */
function leaveName(route: Route, first: Placed): void {
  const [x, y] = route.end!;
  if (isWide()) {
    const target = first.x - first.radius;
    const gap = target - x;
    const curve: Point[] = [];
    for (let k = 1; k <= 16; k++) {
      const t = k / 16;
      curve.push([
        bezier(x, x + gap * 0.5, target - gap * 0.45, target, t),
        bezier(y, y - gap * 0.12, first.y, first.y, t),
      ]);
    }
    route.stroke(curve);
    return;
  }
  route.edge(first.y - first.radius * 1.75);
  const [edgeX] = route.end!;
  route.stroke([
    [edgeX - 24, first.y - first.radius * 1.42],
    [mix(edgeX, first.x, 0.5), first.y - first.radius * 1.45],
    [first.x + first.radius * 0.5, first.y - first.radius * 1.3],
    [first.x, first.y - first.radius],
  ]);
}

/** The front page in a single line: the name, then the whole network. */
export function drawHome(route: Route): void {
  const name = box($('name'));
  const scale = name.w / 790;
  const nodes = placeNodes($('net'));
  const thin = isWide() ? 1.3 : 1.15;
  const [forwardsAngle, backwardsAngle] = isWide() ? [0, Math.PI] : [Math.PI / 2, -Math.PI / 2];

  route.pen(clamp(scale * 6.4, 2.8, 4.8)).mark('name', () => {
    route.stroke(NAME[0], { x: name.x + 24 * scale, y: name.y + name.h - 24 * scale, scale });
  });

  const seen = new Set<string>();
  WALK.forEach((id, i) => {
    const node = nodes.get(id)!;
    const previous = nodes.get(WALK[i - 1]);
    const next = nodes.get(WALK[i + 1]);
    const arrivesForwards = !previous || previous.node.layer < node.node.layer;
    const leavesForwards = Boolean(next && next.node.layer > node.node.layer);
    const entry = arrivesForwards ? backwardsAngle : forwardsAngle;

    route.pen(thin);
    if (previous) connect(route, previous, node, arrivesForwards);
    else leaveName(route, node);

    if (seen.has(id)) {
      // passing by for the second time: half a turn round to the other side
      if (next && leavesForwards === arrivesForwards)
        circle(route, node, entry, entry + Math.PI, 1.05);
      return;
    }
    seen.add(id);
    // go round until the pen is on the side where the drawing starts
    const mirrored = isWide() && !leavesForwards;
    let turn = mirrored ? 0 : Math.PI;
    while (turn < entry + TAU - 0.01) turn += TAU;
    circle(route, node, entry, turn);
    route.mark(id, () => {
      route.pen(2.1).artOf(id, node.x, node.y, node.size, mirrored);
    });
    route.pen(thin);
    if (next) route.move(...port(node, leavesForwards));
  });
}
