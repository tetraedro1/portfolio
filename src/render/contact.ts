import { gapName } from '../content/missing';
import type { Profile } from '../content/types';
import { esc, fill } from './html';

/** Without JavaScript it opens the mail program; with it, the dialog. */
export function contactLink({ email }: Profile, className = ''): string {
  const href = email ? `mailto:${esc(email)}` : '#hoja';
  return `<a data-contact class="${className}" href="${href}">Escribirme</a>`;
}

export function renderContact({ email, linkedin }: Profile): string {
  const address = email
    ? `<p class="address"><a href="mailto:${esc(email)}">${esc(email)}</a></p>
  <div class="act"><button class="btn" id="contact-copy" type="button" data-address="${esc(email)}">Copiar la dirección</button></div>`
    : `<p class="address">${fill(email, gapName('email'))}</p>`;
  const profile = linkedin
    ? `<p>También estoy en <a href="${esc(linkedin)}">LinkedIn</a>.</p>`
    : '';
  return `<dialog id="contact" aria-labelledby="contact-title">
  <div class="pile">
    <h2 id="contact-title">Escribirme</h2>
    ${address}
    ${profile}
    <button class="link" id="contact-close" type="button">Cerrar</button>
  </div>
</dialog>`;
}
