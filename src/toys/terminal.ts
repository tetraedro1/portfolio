import { SHEETS } from '../content/site';
import type { ViewId } from '../content/types';

/** What an order can do to the page. */
export interface World {
  go(sheet: ViewId): void;
  write(text: string): void;
  /** False if the visitor has turned the animations off. */
  drop(): boolean;
  /** True if now only the points are seen. */
  togglePoints(): boolean;
  clear(): void;
}

interface Command {
  help?: string;
  run(rest: string, world: World): string;
}

const LONGEST = 80;
const VIEWS = ['inicio', ...Object.keys(SHEETS)] as ViewId[];

const say = (help: string, text: string): Command => ({ help, run: () => text });

const COMMANDS: Map<string, Command> = new Map([
  ['ayuda', { help: 'lo que ves ahora', run: () => help() }],
  [
    'escribe',
    {
      help: 'lo que quieras, a mano: escribe hola',
      run(text, world) {
        if (!text) return '¿Y qué escribo?';
        world.write(text.slice(0, LONGEST));
        return 'Mira la hoja.';
      },
    },
  ],
  [
    'ir',
    {
      help: 'a una hoja: ir bot',
      run(name, world) {
        const sheet = VIEWS.find((v) => v === name.toLowerCase());
        if (!sheet) return `Esa hoja no existe. Hay: ${VIEWS.join(', ')}.`;
        world.go(sheet);
        return 'Voy.';
      },
    },
  ],
  [
    'gravedad',
    {
      help: 'la tinta se cae',
      run: (_, world) => (world.drop() ? 'Newton 1, tinta 0.' : 'Tienes las animaciones quitadas.'),
    },
  ],
  [
    'puntos',
    {
      help: 'quita o pone la tinta',
      run: (_, world) =>
        world.togglePoints() ? 'Esto es todo lo que hay.' : 'Con tinta otra vez.',
    },
  ],
  ['contratar', say('la más útil', 'Buena idea. Escribe «ir hoja» y tienes mi CV.')],
  [
    'limpiar',
    {
      help: 'vacía la pantalla',
      run(_, world) {
        world.clear();
        return '';
      },
    },
  ],
  ['hola', { run: () => 'Hola. Prueba con «escribe hola».' }],
  ['sudo', { run: () => 'Aquí manda Álvaro. Pero buen intento.' }],
  [
    'salir',
    {
      run(_, world) {
        world.go('inicio');
        return 'Hasta luego.';
      },
    },
  ],
]);

function help(): string {
  return [...COMMANDS]
    .filter(([, command]) => command.help)
    .map(([name, command]) => `${name.padEnd(11)}${command.help}`)
    .join('\n');
}

/** Obeys one line and returns the answer. */
export function run(line: string, world: World): string {
  const [name, ...rest] = line.trim().split(/\s+/);
  if (!name) return '';
  const command = COMMANDS.get(name.toLowerCase());
  return command ? command.run(rest.join(' '), world) : `No conozco «${name}». Escribe «ayuda».`;
}
