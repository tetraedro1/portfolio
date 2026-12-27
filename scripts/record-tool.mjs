/**
 * Records an AI writing a small tool and changing it twice, with its real timing.
 *
 *   node scripts/record-tool.mjs [model]
 *
 * It needs Claude Code installed and signed in. The result goes to
 * src/content/recordings/tool.json and the page replays it: visitors see what
 * happened that day, not a live answer, and the page says so.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const OUT = 'src/content/recordings/tool.json';
const MODEL = process.argv[2] ?? 'sonnet';

// These are examples. To make them yours, write your own and record it again.
const REQUESTS = [
  'Una herramienta para repartir los gastos de un viaje entre amigos: quién pagó qué y quién debe dinero a quién.',
  'Que se pueda dejar fuera de un gasto a quien no participó.',
  'Que salde las deudas con el menor número de pagos posible y se pueda copiar el resultado como texto.',
];

const RULES = `Eres un programador excelente. Escribe una herramienta pequeña que funcione de verdad, en un solo documento HTML completo con su CSS y su JavaScript dentro.
Reglas: en español de España, con datos de ejemplo ya puestos para que se entienda al verla; 140 líneas como mucho; código legible, con nombres claros en inglés; nada de recursos externos, imágenes, fetch, localStorage, alert, confirm, prompt ni window.open; se verá en un recuadro de unos 900 por 460 píxeles y también en un móvil de 320, así que nada de anchos ni alturas fijas; aspecto sobrio: fondo blanco, letra #161a26 de 16px, un solo color de acento #17339e, sin emojis ni degradados; cada campo con su etiqueta y botones de 44px de alto. El dinero se calcula en céntimos enteros y los repartos que no son exactos no pierden ni inventan céntimos. Lo que escribe el usuario nunca se inserta como HTML. Comprueba que cada botón hace algo. Devuelve solo el código, sin explicaciones ni comillas.`;

function ask(prompt) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', MODEL, '--output-format', 'stream-json', '--verbose'];
    args.push('--include-partial-messages', '--no-session-persistence');
    args.push('--tools', '', '--setting-sources', '', '--system-prompt', RULES);
    const child = spawn('claude', args, { stdio: ['pipe', 'pipe', 'inherit'] });
    let start = 0;
    let model = MODEL;
    let pending = '';
    const chunks = [];
    child.stdout.setEncoding('utf8').on('data', (data) => {
      const lines = (pending + data).split('\n');
      pending = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const message = JSON.parse(line);
        if (message.type === 'assistant') model = message.message.model;
        const text = message.event?.delta?.text;
        if (!text) continue;
        start ||= performance.now();
        const at = Math.round(performance.now() - start);
        // several pieces within a twentieth of a second are one for the eye
        const last = chunks.at(-1);
        if (last && at - last[0] < 50) last[1] += text;
        else chunks.push([at, text]);
      }
    });
    child.on('error', reject);
    child.on('close', (exit) =>
      exit ? reject(new Error(`claude: ${exit}`)) : resolve({ model, chunks }),
    );
    child.stdin.end(prompt);
  });
}

const steps = [];
let model = MODEL;
for (const request of REQUESTS) {
  const previous = steps
    .at(-1)
    ?.chunks.map(([, text]) => text)
    .join('');
  const prompt = previous
    ? `Este programa funciona. Haz este cambio, conserva lo demás y devuelve el documento entero: ${request}\n\n${previous}`
    : request;
  console.log(request);
  const answer = await ask(prompt);
  model = answer.model;
  const html = answer.chunks.map(([, text]) => text).join('');
  if (!/^<!doctype html>/i.test(html.trim()) || !/<\/html>\s*$/i.test(html))
    throw new Error(`That is not a whole document:\n${html.slice(0, 200)}`);
  console.log(`  ${html.split('\n').length} lines in ${answer.chunks.at(-1)[0] / 1000} s`);
  steps.push({ request, chunks: answer.chunks });
}

writeFileSync(
  OUT,
  `${JSON.stringify({ recordedAt: new Date().toISOString().slice(0, 10), model, steps }, null, 0)}\n`,
);
