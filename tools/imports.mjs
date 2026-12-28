/* Which imports in src/ go the wrong way. Dependencies go main.js -> features -> render -> shared
   (docs/adr/0001-folders-and-typescript.md): each may use what is to its right, never what is to its left.
   The features are all the folders except render and shared, and may use one another.

     npm run check:imports

   lists them, and fails if there are any. So does tests/imports.test.mjs. */
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAYERS = ['shared', 'render'];
/** How far left a file of src/ is, from its path there. */
export function layer(file) {
  if (!file.includes('/')) return 3; // main.js
  const known = LAYERS.indexOf(file.split('/')[0]);
  return known < 0 ? 2 : known;
}

/** The relative imports in a source, static and dynamic, each with its line. Those in comments do not count. */
export function importsOf(source) {
  const blank = text => text.replace(/[^\n]/g, ' ');
  const code = source.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/^\s*\/\/.*$/gm, blank);
  return [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.[^'"\n]*)\1/g)]
    .map(m => ({ path: m[2], line: code.slice(0, m.index).split('\n').length }));
}

/** All imports from one file of src/ to another, given as { path: source }. */
export function edges(files) {
  return Object.entries(files).flatMap(([from, source]) => importsOf(source)
    .map(({ path, line }) => ({ from, to: posix.join(posix.dirname(from), path.split('?')[0]), line }))
    .filter(({ to }) => to in files));
}
export const wrongWay = all => all.filter(({ from, to }) => layer(from) < layer(to));

export function read(root) {
  const src = join(root, 'src');
  return Object.fromEntries(readdirSync(src, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.[jt]s$/.test(f)).sort()
    .map(f => [f, readFileSync(join(src, f), 'utf8')]));
}

export const describe = wrong => wrong.map(({ from, to, line }) => `src/${from}:${line} uses ${to}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = edges(read(fileURLToPath(new URL('..', import.meta.url)))), wrong = describe(wrongWay(all));
  console.log([...wrong, `${wrong.length} of ${all.length} imports in src/ go the wrong way.`].join('\n'));
  if (wrong.length) process.exitCode = 1;
}
