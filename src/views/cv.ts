import { $ } from '../util/dom';

/** The sheet for printing. The style sheet does the rest: whatever is open, this is what prints. */
export function setUpCv(): void {
  $('cv-actions').hidden = false;
  $('print').addEventListener('click', () => print());

  // the browser names the file after the title of the page
  const name = document.querySelector<HTMLElement>('.cv')!.dataset.name;
  let title = document.title;
  addEventListener('beforeprint', () => {
    title = document.title;
    document.title = `CV ${name}`.trim();
  });
  addEventListener('afterprint', () => (document.title = title));
}
