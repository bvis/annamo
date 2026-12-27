/* Puts the other cities that have no Worker of their own into a preview, each in a folder of its own: <preview>/<city>/. Runs at the end of `npm run build`.
   Only on Cloudflare and only for branches: what is published from main never holds another city. Nothing links to the folder.
     npm run check:others    builds the other cities and starts each in a browser, as GitHub does for pull requests */
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chosen,cities,load,outDir} from './city.mjs';

const others=env=>cities().filter(c=>c!==chosen(env));
/** The cities that go along with a build, if any. Those with a Worker have previews of their own: .github/workflows/cities.yml. */
export async function guests(env=process.env,ids=others(env)) {
  if(!env.WORKERS_CI || !env.WORKERS_CI_BRANCH || env.WORKERS_CI_BRANCH==='main') return [];
  const all=await Promise.all(ids.map(load)); return all.filter(c=>!c.site.worker).map(c=>c.id);
}

const node=(args,CITY)=>spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,CITY}}).status===0;
const build=id=>node(['node_modules/vite/bin/vite.js','build'],id) && existsSync(outDir(id));

export async function addPreviews(env=process.env) {
  const home=outDir(chosen(env));
  for(const id of await guests(env)) {
    // A city that fails must not take the preview of this one with it.
    if(!build(id)) { console.error(`No preview of ${id}: see above.`); continue; }
    const to=join(home,id);
    rmSync(to,{recursive:true,force:true}); mkdirSync(home,{recursive:true}); renameSync(outDir(id),to); console.log(`Preview of ${id}: /${id}/`);
  }
}
function checkOthers() {
  const failed=others(process.env).filter(id=>{ console.log(`\n${id}`); return !(build(id) && node(['tools/start_check.mjs','--part=full'],id)); });
  if(failed.length) { console.error(`Failed: ${failed.join(', ')}`); process.exitCode=1; }
}
if(process.argv[1]===fileURLToPath(import.meta.url)) process.argv.includes('--check') ? checkOthers() : await addPreviews();
