/** An invented receipt. One amount is misread on purpose, so there is something to find. */
export const TICKET = {
  shop: 'Ferretería',
  date: '12/12/2026',
  total: 6760,
  lines: [
    { what: 'Taladro', printed: 5990, read: 5990 },
    { what: 'Tornillos', printed: 420, read: 920 },
    { what: 'Cinta aislante', printed: 350, read: 350 },
  ],
};
