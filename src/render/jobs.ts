import { showCents } from '../jobs/ticket/money';
import { TICKET } from '../jobs/ticket/ticket';
import { esc } from './html';

const NEEDS_SCRIPT = '<noscript><p class="me">Este trabajo necesita JavaScript.</p></noscript>';

export const renderParts = (): string => `${NEEDS_SCRIPT}<div class="cols">
  <div class="pile">
    <div id="tray" role="group" aria-label="Bandeja de piezas"></div>
    <div class="act">
      <button class="btn" id="tray-six" type="button">Marcar seis por mí</button>
      <button class="btn line" id="tray-new" type="button">Otra bandeja</button>
      <button class="link" id="tray-forget" type="button">Que lo olvide todo</button>
    </div>
  </div>
  <div class="pile">
    <p id="score" class="ai big" role="status"></p>
    <div id="wires" aria-hidden="true"></div>
    <p id="wires-note" class="soft"></p>
  </div>
</div>`;

export function renderTicket(): string {
  const { shop, date, total, lines } = TICKET;
  const printed = lines.map(
    (l) => `<div><dt>${esc(l.what)}</dt><dd>${showCents(l.printed)}</dd></div>`,
  );
  const read = lines.map(
    (l) => `<tr><th scope="row">${esc(l.what)}</th><td><input inputmode="decimal" maxlength="14"
      autocomplete="off" aria-label="Importe de ${esc(l.what)}" value="${showCents(l.read)}" /></td></tr>`,
  );
  return `<div class="cols receipt-and-table">
  <figure class="receipt">
    <figcaption><b>${esc(shop)}</b><br />Tique de ejemplo<br />${date}</figcaption>
    <dl>${printed.join('')}<div class="total"><dt>Total</dt><dd>${showCents(total)}</dd></div></dl>
  </figure>
  <div class="pile">
    <table id="amounts">
      <thead><tr><th scope="col">Concepto</th><th scope="col">Importe</th></tr></thead>
      <tbody>${read.join('')}</tbody>
    </table>
    <div id="sum-check" role="status">
      <span>Las líneas suman <b id="sum"></b></span>
      <span>El tique dice ${showCents(total)} €</span>
      <span class="hand"></span>
    </div>
    <div class="act"><button class="btn line" id="to-excel" type="button">Copiar para Excel</button></div>
    <p class="soft">El tique y la lectura son inventados, con un error puesto a propósito.</p>
  </div>
</div>`;
}
