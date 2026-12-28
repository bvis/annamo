/* Which imports in src/ go the wrong way. Dependencies go main.js -> features -> render -> shared
   (docs/adr/0001-folders-and-typescript.md): each may use what is to its right, never what is to its left.
   The features are all the folders except render and shared, and may use one another.

     npm run check:imports                      lists them
     npm run check:imports -- --base=<folder>   also says which ones another copy of the repository does not have

   It only reports: whatever it finds, it ends well. */
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAYERS = ['shared', 'render', 'a feature', 'main.js'];
/** How far left a file of src/ is, from its path there. */
export function layer(file) {
  if (!file.includes('/')) return 3;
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

/** The report in Markdown, and the wrong imports that `before` does not have. */
export function report(all, before) {
  const name = e => `${e.from} ${e.to}`, wrong = wrongWay(all), known = before && new Set(wrongWay(before).map(name));
  const fresh = known ? wrong.filter(e => !known.has(name(e))) : [];
  const count = `${wrong.length} of ${all.length} imports in \`src/\` go the wrong way${known ? `, ${fresh.length} of them new` : ''}.`;
  const rows = wrong.map(e => `| \`${e.from}:${e.line}\` | \`${e.to}\` |${known ? ` ${fresh.includes(e) ? 'new' : ''} |` : ''}`);
  const head = known ? ['| File | Uses | |', '| --- | --- | --- |'] : ['| File | Uses |', '| --- | --- |'];
  return { fresh, text: ['## Imports', '', count, ...(wrong.length ? ['', ...head, ...rows] : [])].join('\n') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv.find(a => a.startsWith('--base='))?.slice(7);
  const { fresh, text } = report(edges(read(fileURLToPath(new URL('..', import.meta.url)))), base && edges(read(base)));
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  if (process.env.GITHUB_ACTIONS) for (const e of fresh)
    console.log(`::warning file=src/${e.from},line=${e.line}::${LAYERS[layer(e.from)]} should not use ${e.to}. This does not hold anything up.`);
}
