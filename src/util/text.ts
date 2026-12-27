export const count = (n: number): string => n.toLocaleString('es-ES', { useGrouping: 'always' });

export const plural = (n: number, one: string, many: string): string =>
  `${count(n)} ${n === 1 ? one : many}`;
