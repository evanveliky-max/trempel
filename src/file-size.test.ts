import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

// AGENTS.md, working rule 8: one job per file, under 300 lines. The number of lines is all a test can see.
const LIMIT = 300;
const SRC = import.meta.dirname;

/** Files that only hold data, as paths in src. None is long enough to need it yet. */
const DATA: string[] = [];

const code = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => /\.(ts|tsx|css)$/.test(path) && !/\.test\.tsx?$/.test(path) && !DATA.includes(path));

const linesOf = (path: string) => readFileSync(join(SRC, path), 'utf8').replace(/\n$/, '').split('\n').length;

test('finds the code', () => {
  expect(code).toEqual(expect.arrayContaining(['index.css', 'storage/db.ts', 'pages/result/index.tsx']));
});

test(`every file is under ${LIMIT} lines`, () => {
  const tooLong = code.filter((path) => linesOf(path) >= LIMIT).map((path) => `${path}: ${linesOf(path)} lines, split it first`);
  expect(tooLong).toEqual([]);
});
