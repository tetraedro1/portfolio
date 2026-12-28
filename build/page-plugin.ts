import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { missing, wrong } from '../src/content/missing';
import recording from '../src/content/recordings/tool.json';
import type { Profile } from '../src/content/types';
import { documentOf, type Recording, sealed } from '../src/jobs/workshop/recording';
import { renderIcon } from '../src/render/ink';
import { renderPage } from '../src/render/page';

/** The only script inside the page. The policy lets it run because it knows its hash. */
const EARLY = readFileSync('build/early.js', 'utf8');

const POLICY = [
  "default-src 'none'",
  `script-src 'self' 'sha256-${createHash('sha256').update(EARLY).digest('base64')}'`,
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "frame-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/** Files that are written by the code: the icon and every version of the recorded tool. */
const files = new Map([
  ['favicon.svg', renderIcon()],
  ...(recording as unknown as Recording).steps.map((step, i): [string, string] => [
    `tool/${i + 1}.html`,
    sealed(documentOf(step)),
  ]),
]);

/** The picture for when the link is shared. It needs the whole address, known only when publishing. */
const sharing = (site = process.env.SITE_URL) =>
  site
    ? `<meta property="og:url" content="${site}" /><meta property="og:image" content="${new URL('og.png', site)}" /><meta name="twitter:card" content="summary_large_image" />`
    : '';

/** Turns the typed content into the HTML that is served. */
export function pagePlugin(): Plugin {
  const file = process.env.PORTFOLIO_PROFILE ?? 'src/content/profile.json';
  const readProfile = () => JSON.parse(readFileSync(file, 'utf8')) as Profile;
  return {
    name: 'portfolio-page',
    buildStart() {
      const mistakes = wrong(readProfile());
      if (mistakes.length) this.error(`Check ${file}. It should be like: ${mistakes.join(', ')}`);
      const gaps = missing(readProfile());
      if (process.env.PUBLISH && gaps.length)
        this.error(`Not ready to publish. Fill in ${file}: ${gaps.join(', ')}`);
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = request.url?.slice(1) ?? '';
        const file = files.get(name);
        if (!file) return next();
        const type = name.endsWith('.svg') ? 'image/svg+xml' : 'text/html; charset=utf-8';
        response.setHeader('Content-Type', type).end(file);
      });
    },
    generateBundle() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, { server }) {
        // Vite's development server adds its own inline styles and scripts
        const policy = server
          ? ''
          : `<meta http-equiv="Content-Security-Policy" content="${POLICY}" />`;
        return html
          .replace('<!-- head -->', () => `${policy}<script>${EARLY}</script>${sharing()}`)
          .replace('<!-- page -->', () => renderPage(readProfile(), process.env.SITE_URL));
      },
    },
  };
}
