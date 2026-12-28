import { beforeEach, expect, test, vi } from 'vitest';
import { run } from '../../src/toys/terminal';

const world = {
  go: vi.fn(),
  write: vi.fn(),
  drop: vi.fn(() => true),
  togglePoints: vi.fn(() => true),
  clear: vi.fn(),
};
beforeEach(() => vi.clearAllMocks());

test('it opens a sheet', () => {
  expect(run('ir bot', world)).toBe('Voy.');
  expect(world.go).toHaveBeenCalledWith('bot');
});

test('it does not open a sheet that does not exist', () => {
  for (const line of ['ir', 'ir marte', 'ir constructor'])
    expect(run(line, world)).toMatch(/^Esa hoja no existe/);
  expect(world.go).not.toHaveBeenCalled();
});

test('it writes what it is told, keeping capitals and without running over the paper', () => {
  run('ESCRIBE  Hola, Lucía', world);
  expect(world.write).toHaveBeenLastCalledWith('Hola, Lucía');
  run(`escribe ${'a'.repeat(500)}`, world);
  expect(world.write.mock.lastCall?.[0]).toHaveLength(80);
  expect(run('escribe', world)).toBe('¿Y qué escribo?');
});

test('it knows how to say no', () => {
  expect(run('constructor', world)).toBe('No conozco «constructor». Escribe «ayuda».');
  expect(run('  ', world)).toBe('');
});

test('help lists only what it can do', () => {
  const commands = run('ayuda', world)
    .split('\n')
    .map((line) => line.split(' ')[0]);
  expect(commands).toContain('escribe');
  for (const command of commands) expect(run(command, world)).not.toMatch(/^No conozco/);
});

test('without animations nothing falls, and it says so', () => {
  world.drop.mockReturnValueOnce(false);
  expect(run('gravedad', world)).toBe('Tienes las animaciones quitadas.');
});
