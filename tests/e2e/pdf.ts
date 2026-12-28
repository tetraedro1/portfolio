import type { Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** Prints the page as the browser would and reads the result back. */
export async function printed(page: Page) {
  const data = new Uint8Array(await page.pdf({ preferCSSPageSize: true, printBackground: false }));
  const reading = getDocument({ data, verbosity: 0 });
  const pdf = await reading.promise;
  const first = await pdf.getPage(1);
  const [, , width, height] = first.view;
  const { items } = await first.getTextContent();
  const texts = items.filter((item) => 'str' in item).filter((item) => item.str.trim());
  const result = {
    pages: pdf.numPages,
    size: [Math.round(width), Math.round(height)],
    text: texts.map((t) => t.str).join(' '),
    /** Points between the last line and the bottom edge of the paper. */
    free: Math.min(...texts.map((t) => t.transform[5] as number)),
  };
  await reading.destroy();
  return result;
}
