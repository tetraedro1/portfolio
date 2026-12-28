import { check, showCents, verdict } from '../jobs/ticket/money';
import { TICKET } from '../jobs/ticket/ticket';
import { modelName, type Recording } from '../jobs/workshop/recording';
import { esc } from './html';

/** Not a <noscript>: it also has to be seen when the script fails. */
const NEEDS_SCRIPT = '<p class="me no-script">Este trabajo necesita JavaScript.</p>';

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
  const { sum, difference } = check(
    lines.map((l) => l.read),
    total,
  );
  const printed = lines.map(
    (l) => `<div><dt>${esc(l.what)}</dt><dd>${showCents(l.printed)}</dd></div>`,
  );
  const read = lines.map(
    (l) => `<tr><th scope="row">${esc(l.what)}</th><td><input inputmode="decimal" maxlength="14"
      autocomplete="off" aria-label="Importe de ${esc(l.what)}" value="${showCents(l.read)}" /></td></tr>`,
  );
  return `${NEEDS_SCRIPT}<div class="cols receipt-and-table">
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
      <span>Las líneas suman <b id="sum">${showCents(sum)} €</b></span>
      <span>El tique dice ${showCents(total)} €</span>
      <span class="hand">${verdict(difference)}</span>
    </div>
    <div class="act"><button class="btn line" id="to-excel" type="button">Copiar para Excel</button></div>
    <p class="soft">El tique y la lectura son inventados, con un error puesto a propósito.</p>
  </div>
</div>`;
}

export function renderWorkshop({ recordedAt, model, steps }: Recording): string {
  const day = new Date(recordedAt).toLocaleDateString('es-ES', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  const requests = steps.map((step, i) => {
    const current = i === steps.length - 1 ? 'aria-current="true"' : '';
    return `<li><button type="button" ${current}><b>${i ? `Cambio ${i}` : 'Petición'}</b> ${esc(step.request)}</button></li>`;
  });
  return `${NEEDS_SCRIPT}<ol id="requests">${requests.join('')}</ol>
<div class="act">
  <button class="btn" id="replay" type="button">Ver cómo se hizo</button>
  <button class="btn line" id="flip" type="button">Ver el código</button>
  <button class="link" id="copy-tool" type="button">Copiar el código</button>
</div>
<p id="recording-note" class="soft">Grabado el ${day} con ${esc(modelName(model))}. No es en directo: se reproduce cuatro veces más rápido de como pasó. Las tres peticiones son de ejemplo.</p>
<div id="bench">
  <pre id="code" tabindex="0" aria-label="Código de la herramienta" hidden></pre>
  <iframe id="tool" title="Herramienta para repartir gastos" src="tool/${steps.length}.html" loading="lazy" sandbox="allow-scripts allow-forms" allow="clipboard-write"></iframe>
</div>`;
}
