import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { missing } from '../src/content/missing';
import recording from '../src/content/recordings/tool.json';
import type { Profile } from '../src/content/types';
import { documentOf, type Recording, sealed } from '../src/jobs/workshop/recording';
import { renderPage } from '../src/render/page';

/** Runs before the first paint, so the sheets that are not open never flash. */
const EARLY = "document.documentElement.classList.add('js')";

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

/** Every version of the recorded tool, as a page of its own: tool/1.html, tool/2.html... */
const tools = new Map(
  (recording as unknown as Recording).steps.map((step, i) => [
    `tool/${i + 1}.html`,
    sealed(documentOf(step)),
  ]),
);

/** Turns the typed content into the HTML that is served. */
export function pagePlugin(): Plugin {
  const file = process.env.PORTFOLIO_PROFILE ?? 'src/content/profile.json';
  const readProfile = () => JSON.parse(readFileSync(file, 'utf8')) as Profile;
  return {
    name: 'portfolio-page',
    buildStart() {
      const gaps = missing(readProfile());
      if (process.env.PUBLISH && gaps.length)
        this.error(`Not ready to publish. Fill in ${file}: ${gaps.join(', ')}`);
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const tool = tools.get(request.url?.slice(1) ?? '');
        if (!tool) return next();
        response.setHeader('Content-Type', 'text/html; charset=utf-8').end(tool);
      });
    },
    generateBundle() {
      for (const [fileName, source] of tools) this.emitFile({ type: 'asset', fileName, source });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, { server }) {
        // Vite's development server adds its own inline styles and scripts
        const policy = server
          ? ''
          : `<meta http-equiv="Content-Security-Policy" content="${POLICY}" />`;
        return html
          .replace('<!-- head -->', () => `${policy}<script>${EARLY}</script>`)
          .replace('<!-- page -->', () => renderPage(readProfile()));
      },
    },
  };
}
