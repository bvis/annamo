// Renders one repeatable view of the game, against `npm run preview`.
//   node tools/checks/check_view.mjs out.png [--url http://localhost:4173/] [--quality high|low] [--hour 16.8] [--at X Z YAW]
//        [--foot] [--rain] [--benchmark (768x432, counts one full frame)] [--chromium PATH] [--software]
import {writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {openBrowser} from './browser.mjs';

const argv=process.argv.slice(2), from=argv.indexOf('--at'), at=from<0 ? null : argv.splice(from,4).slice(1).map(Number);
const {values:o,positionals:[out]}=parseArgs({args:argv,allowPositionals:true,options:{
  url:{type:'string',default:'http://localhost:4173/'},quality:{type:'string',default:'high'},hour:{type:'string',default:'16.8'},
  chromium:{type:'string'},software:{type:'boolean'},foot:{type:'boolean'},rain:{type:'boolean'},benchmark:{type:'boolean'}}});
if(!out || !['high','low'].includes(o.quality) || at && (at.length!==3 || !at.every(Number.isFinite))) throw Error('usage: check_view.mjs out.png [--at X Z YAW] ...');

// With --chromium (or CHROMIUM) the browser draws with the graphics card unless --software says otherwise.
const own=o.chromium ?? process.env.CHROMIUM;
const browser=own ? await (await import('playwright-core')).chromium.launch({executablePath:own,args:o.software ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []}) : await openBrowser();
try {
  const [width,height]=o.benchmark ? [768,432] : [1280,720], page=await browser.newPage({viewport:{width,height}}), errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{ if(m.type()==='error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('response',r=>{ if(r.status()>=400 && r.url().startsWith(o.url) && r.request().resourceType()!=='other') errors.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(()=>{ let seed=126; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); });
  await page.goto(`${o.url}?${o.foot ? 'travel=foot&' : ''}still&fix&cam=0&q=${o.quality}&t=${o.hour}${at ? '&at='+at.join(',') : ''}${o.rain ? '&rain' : ''}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__game || /failed|WebGL 2/.test(document.querySelector('#what').textContent),null,{timeout:own && !o.software ? 300000 : 900000});
  if(!await page.evaluate(()=>!!window.__game)) throw Error(await page.locator('#what').innerText());
  const [url,report]=await page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const game=window.__game;
    game.mode='ride';
    game.me.y=game.tiles.height(game.me.x,game.me.z);
    game.snapCam();
    const now=performance.now();
    game.frame(now);
    game.renderer.info.autoReset=false;
    game.renderer.info.reset();
    game.renderer.domElement.toDataURL();   // flush the previous frame before timing; reading the PNG back is included
    const start=performance.now();
    game.frame(now+16);
    const gl=game.renderer.getContext(), png=game.renderer.domElement.toDataURL(), lights=game.scene.children.filter(l=>l.isDirectionalLight);
    return [png,{captureMs:performance.now()-start,...game.renderer.info.render,tiles:game.tiles.ready.length,fov:game.cam.fov,
      maps:lights.map(l=>l.shadow.map?.width),lost:gl.isContextLost(),error:gl.getError(),...game.renderer.info.memory}];
  });
  console.log(report);
  if(errors.length || report.lost || report.error || !report.tiles || url.length<50000) throw Error(errors.join('\n') || 'Render failed');
  writeFileSync(out,Buffer.from(url.split(',')[1],'base64'));
} finally { await browser.close(); }
