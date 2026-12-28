import { expect, test } from 'vitest';
import { check, safeCell, showCents, toCents } from '../../src/jobs/ticket/money';
import { TICKET } from '../../src/jobs/ticket/ticket';

test.each([
  ['1.234,56', 123456],
  ['1,234.56', 123456],
  ['1.234', 123400],
  ['12.5', 1250],
  ['9,20', 920],
  ['9,2', 920],
  ['-3,50', -350],
  ['−3,50', -350],
  ['9,20-', -920],
  ['59,90 €', 5990],
  ['', 0],
  ['abc', 0],
  ['-', 0],
  [',', 0],
  ['0,1', 10],
])('«%s» is %i cents', (text, cents) => expect(toCents(text)).toBe(cents));

test('cents are written the Spanish way', () => {
  expect(showCents(123456)).toBe('1.234,56');
  expect(showCents(-350)).toBe('-3,50');
  expect(showCents(0)).toBe('0,00');
});

test('writing and reading give the same amount', () => {
  for (const cents of [0, 5, 99, 100, 123456, -1, 99999999])
    expect(toCents(showCents(cents))).toBe(cents);
});

test('the sample is wrong by exactly one misread amount', () => {
  const read = TICKET.lines.map((l) => l.read);
  expect(check(read, TICKET.total)).toEqual({ sum: 7260, difference: 500 });
  expect(TICKET.lines.filter((l) => l.read !== l.printed)).toHaveLength(1);
  expect(
    check(
      TICKET.lines.map((l) => l.printed),
      TICKET.total,
    ).difference,
  ).toBe(0);
});

test('a cell never becomes a formula in the spreadsheet', () => {
  expect(safeCell('=SUMA(A1)')).toBe("'=SUMA(A1)");
  expect(safeCell('+34 600')).toBe("'+34 600");
  expect(safeCell('@a')).toBe("'@a");
  expect(safeCell('-3,50')).toBe('-3,50');
  expect(safeCell('a\tb\nc')).toBe('a b c');
});
