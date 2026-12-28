import { copyFrom } from '../util/clipboard';
import { $ } from '../util/dom';

/** Not everybody has a mail program: the links open a dialog where the address can be copied. */
export function setUpContact(): void {
  const dialog = $<HTMLDialogElement>('contact');
  for (const link of document.querySelectorAll('[data-contact]'))
    link.addEventListener('click', (e) => {
      e.preventDefault();
      dialog.showModal();
    });
  $('contact-close').addEventListener('click', () => dialog.close());
  addEventListener('hashchange', () => dialog.close());
  // a click on the dark part is a click on the dialog itself
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());

  const copy = document.getElementById('contact-copy');
  copy?.addEventListener('click', () => void copyFrom(copy, copy.dataset.address!, 'Copiada'));
}
