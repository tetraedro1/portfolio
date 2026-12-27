import type { ViewId } from '../content/types';

export interface NetNode {
  id: ViewId;
  layer: 0 | 1 | 2;
  name: string;
  note: string;
}

export const LAYERS = ['Pruébalo', 'Casos reales', 'En una hoja'] as const;

export const NODES: NetNode[] = [
  { id: 'piezas', layer: 0, name: 'Separar piezas malas', note: 'una red que aprende' },
  { id: 'tique', layer: 0, name: 'Revisar un tique', note: 'encuentra el error' },
  { id: 'taller', layer: 0, name: 'Hacer una herramienta', note: 'mira cómo se hizo' },
  { id: 'pantalla', layer: 1, name: 'Una app que lee la pantalla', note: 'uso propio' },
  { id: 'bot', layer: 1, name: 'Un bot que no puede pararse', note: 'en marcha 24 horas' },
  { id: 'equipo', layer: 1, name: 'Seis personas y un hospital', note: 'proyecto de clase' },
  { id: 'hoja', layer: 2, name: 'Mi CV', note: 'para imprimir' },
];

export const EDGES: [ViewId, ViewId][] = [
  ['piezas', 'pantalla'],
  ['piezas', 'bot'],
  ['piezas', 'equipo'],
  ['tique', 'pantalla'],
  ['tique', 'bot'],
  ['taller', 'pantalla'],
  ['taller', 'bot'],
  ['pantalla', 'hoja'],
  ['bot', 'hoja'],
  ['equipo', 'hoja'],
];

/**
 * The order in which the pen visits the nodes: every connection exactly once,
 * without lifting it. It exists because only two nodes, `piezas` and `hoja`,
 * have an odd number of connections (Euler, 1736): the line starts at one and
 * ends at the other.
 */
export const WALK: ViewId[] = [
  'piezas',
  'pantalla',
  'tique',
  'bot',
  'taller',
  'pantalla',
  'hoja',
  'bot',
  'piezas',
  'equipo',
  'hoja',
];
