/* Builds the cities other than the chosen one and starts each in a browser: npm run check:others. GitHub runs it for pull requests. */
import {spawnSync} from 'node:child_process';
import {chosen,cities} from '../city.mjs';

const run=(args,CITY)=>spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,CITY}}).status===0;
const failed=cities().filter(c=>c!==chosen()).filter(id=>{
  console.log(`\n${id}`);
  return !(run(['node_modules/vite/bin/vite.js','build'],id) && run(['tools/checks/start_check.mjs','--part=full'],id));
});
if(failed.length) { console.error(`Failed: ${failed.join(', ')}`); process.exitCode=1; }
