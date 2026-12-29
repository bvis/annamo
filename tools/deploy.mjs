/* Publishes the chosen city from Cloudflare's own build, after `npm run build`:
     node tools/deploy.mjs              from main
     node tools/deploy.mjs previews     from other branches
   A city of files alone is published from its folder. One with code on its Worker (`reports` in its site.js) cannot be: there
   `cf` builds the page and the code itself. Anything else on the line goes to `cf`, such as --dry-run. */
import {spawnSync} from 'node:child_process';
import {chosen,load,outDir} from './city.mjs';

export function command({id,site},args=[]) {
  const preview=args[0]==='previews';
  return ['cf',...(preview ? ['previews','deploy'] : ['deploy']),...(site.reports ? [] : ['./'+outDir(id)]),...args.slice(preview ? 1 : 0)];
}
if(import.meta.main) process.exitCode=spawnSync('npx',command(await load(chosen()),process.argv.slice(2)),{stdio:'inherit'}).status ?? 1;
