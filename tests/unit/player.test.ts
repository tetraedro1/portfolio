import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  documentOf,
  duration,
  modelName,
  type Recording,
  sealed,
  textAt,
} from '../../src/jobs/workshop/recording';

const recording = JSON.parse(readFileSync('src/content/recordings/tool.json', 'utf8')) as Recording;

test('there is one request and two changes', () => expect(recording.steps).toHaveLength(3));

test('the recording replays in order and ends complete', () => {
  for (const step of recording.steps) {
    const half = textAt(step, duration(step) / 2);
    expect(half.length).toBeGreaterThan(0);
    expect(half.length).toBeLessThan(documentOf(step).length);
    expect(documentOf(step).startsWith(half)).toBe(true);
    expect(textAt(step, duration(step))).toBe(documentOf(step));
    expect(documentOf(step)).toMatch(/^<!doctype html>[\s\S]*<\/html>\s*$/i);
  }
});

test('every version is different from the one before', () => {
  const versions = recording.steps.map(documentOf);
  expect(new Set(versions).size).toBe(3);
});

test('the tool cannot reach the network', () => {
  const html = sealed('<!doctype html><html><head><title>x</title></head></html>');
  expect(html).toContain("default-src 'none'");
  expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<title>'));
});

test('a document without a head cannot be sealed, so it is refused', () => {
  expect(() => sealed('<p>x</p>')).toThrow();
  expect(() => sealed('<html><header>x</header></html>')).toThrow();
});

test('the model has the name people use', () => {
  expect(modelName('claude-sonnet-5-6')).toBe('Claude Sonnet 5.6');
  expect(modelName('something-else')).toBe('something-else');
});
