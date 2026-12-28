import { copyFrom } from '../../util/clipboard';
import { $ } from '../../util/dom';
import type { Router } from '../../views/router';
import { documentOf, duration, type Recording, textAt } from './recording';

/** The page says this figure too. */
export const SPEED = 4;
/** Milliseconds to look at each version before the next change. */
const PAUSE = 2600;

const load = async () =>
  (await import('../../content/recordings/tool.json')).default as unknown as Recording;

export function setUpWorkshop(router: Router): void {
  const requests = [...$('requests').querySelectorAll('button')];
  const last = requests.length - 1;
  let shown = last;
  let replay: AbortController | null = null;

  function face(code: boolean): void {
    $('code').hidden = !code;
    $('tool').hidden = code;
    $('flip').textContent = code ? 'Usar la herramienta' : 'Ver el código';
  }

  function choose(version: number): void {
    for (const [i, request] of requests.entries())
      if (i === version) request.setAttribute('aria-current', 'true');
      else request.removeAttribute('aria-current');
    if (version === shown) return;
    shown = version;
    // a new frame: changing its address would fill the back button with versions
    const frame = $<HTMLIFrameElement>('tool').cloneNode() as HTMLIFrameElement;
    frame.src = `tool/${version + 1}.html`;
    $('tool').replaceWith(frame);
  }

  function stop(): void {
    replay?.abort();
    replay = null;
    $('replay').textContent = 'Ver cómo se hizo';
  }

  async function play(): Promise<void> {
    const mine = (replay = new AbortController());
    $('replay').textContent = 'Saltar al final';
    const recording = await load().catch(() => null);
    if (mine.signal.aborted) return;
    if (!recording) return apologize();
    const { steps } = recording;
    for (const [i, step] of steps.entries()) {
      if (mine.signal.aborted) return;
      choose(i);
      face(true);
      await write(step, mine.signal);
      if (mine.signal.aborted) return;
      face(false);
      if (i < last) await wait(PAUSE, mine.signal);
    }
    if (!mine.signal.aborted) stop();
  }

  function apologize(): void {
    stop();
    $('replay').textContent = 'No se ha podido descargar';
    setTimeout(() => replay ?? stop(), 1900);
  }

  const write = (step: Recording['steps'][number], signal: AbortSignal) =>
    new Promise<void>((done) => {
      const start = performance.now();
      const frame = () => {
        const at = (performance.now() - start) * SPEED;
        if (signal.aborted || at >= duration(step)) return done();
        $('code').textContent = textAt(step, at);
        $('code').scrollTop = $('code').scrollHeight;
        requestAnimationFrame(frame);
      };
      frame();
    });

  function finish(): void {
    stop();
    choose(last);
    face(false);
  }

  $('replay').addEventListener('click', () => (replay ? finish() : void play()));
  $('flip').addEventListener('click', async () => {
    stop();
    const showCode = Boolean($('code').hidden);
    if (showCode) {
      const recording = await load().catch(() => null);
      if (!recording) return apologize();
      $('code').textContent = documentOf(recording.steps[shown]);
    }
    face(showCode);
    $('code').scrollTop = 0;
  });
  $('copy-tool').addEventListener('click', async () => {
    const recording = await load().catch(() => null);
    if (!recording) return apologize();
    void copyFrom($('copy-tool'), documentOf(recording.steps[shown]));
  });
  requests.forEach((request, i) =>
    request.addEventListener('click', () => {
      stop();
      choose(i);
      face(false);
    }),
  );
  router.on('taller', { leave: finish });
}

const wait = (milliseconds: number, signal: AbortSignal) =>
  new Promise<void>((done) => {
    const timer = setTimeout(done, milliseconds);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      done();
    });
  });
