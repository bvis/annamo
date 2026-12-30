// The browser that the launch check and the speed check open the game in. It draws in software, so no graphics card is needed.
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

/** The browser that comes with the project, or CHROMIUM=/path/to/another. */
export async function openBrowser(more=[]) {
  const {chromium}=await import('playwright-core');
  const flags=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...more];
  const own=process.env.CHROMIUM;
  if(own) return chromium.launch({executablePath:own,args:flags});
  const {default:pack,inflate}=await import('@sparticuz/chromium');
  const executablePath=await pack.executablePath(), options={executablePath,args:[...flags,'--no-sandbox','--no-zygote']};
  try { return await chromium.launch(options); }
  catch(first) {
    // Build machines may lack the few system libraries it needs. The package brings them.
    const libs=join(tmpdir(),'al2023','lib');
    if(!existsSync(libs)) await inflate(new URL('../../node_modules/@sparticuz/chromium/bin/al2023.tar.br',import.meta.url).pathname);
    try { return await chromium.launch({...options,env:{...process.env,LD_LIBRARY_PATH:[libs,process.env.LD_LIBRARY_PATH].filter(Boolean).join(':')}}); }
    catch { throw first; }
  }
}
