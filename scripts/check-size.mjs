// Fails if what the page needs to open weighs more than it should. Run it after a build.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT = 200_000;
const html = readFileSync('dist/index.html', 'utf8');
const files = [
  ...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="\.\/([^"]+\.(?:js|css))"/g),
];
if (files.length < 2) throw new Error('The scripts and styles of the page were not found');

const weights = ['index.html', ...files.map(([, file]) => file)].map((file) => ({
  file,
  gzip: gzipSync(readFileSync(`dist/${file}`)).length,
}));
const total = weights.reduce((sum, { gzip }) => sum + gzip, 0);
console.table(weights);
console.log(`${total} bytes of ${LIMIT}`);
if (total > LIMIT) process.exit(1);
