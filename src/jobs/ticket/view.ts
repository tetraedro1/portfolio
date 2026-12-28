import { RED } from '../../ink/route';
import { copyFrom } from '../../util/clipboard';
import { $, box } from '../../util/dom';
import type { Router } from '../../views/router';
import { check, safeCell, showCents, toCents, verdict } from './money';
import { TICKET } from './ticket';

/** The AI read, the page adds up, the visitor corrects. */
export function setUpTicket(router: Router): void {
  const fields = [...$('amounts').querySelectorAll('input')];
  const note = $('sum-check').querySelector<HTMLElement>('.hand')!;

  function review(): void {
    const { sum, difference } = check(
      fields.map((f) => toCents(f.value)),
      TICKET.total,
    );
    $('sum').textContent = `${showCents(sum)} €`;
    const says = verdict(difference);
    if (says === note.textContent) return;
    note.textContent = says;
    note.toggleAttribute('data-tick', !difference);
    if (router.current === 'tique') router.redraw();
  }

  fields.forEach((field, i) => {
    const read = TICKET.lines[i].read;
    const paint = () => field.classList.toggle('mine', toCents(field.value) !== read);
    field.addEventListener('input', () => {
      paint();
      review();
    });
    field.addEventListener('blur', () => (field.value = showCents(toCents(field.value))));
  });

  $('to-excel').addEventListener('click', () => {
    const rows = TICKET.lines.map((l, i) => [l.what, showCents(toCents(fields[i].value))]);
    const text = [['Concepto', 'Importe'], ...rows].map((r) => r.map(safeCell).join('\t'));
    void copyFrom($('to-excel'), text.join('\n'));
  });

  router.on('tique', {
    red: (route) => {
      if (!note.hasAttribute('data-tick')) route.pen(1.8, RED).ring(box($('sum')), 5);
    },
  });
  review();
}
