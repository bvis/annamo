"""One minute on Comte d'Urgell. Run against a production preview with Playwright."""
import argparse
import json
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url',default='http://127.0.0.1:4173/')
parser.add_argument('--chromium')
parser.add_argument('--screenshot',help='Save the initial view before timing')
parser.add_argument('--software',action='store_true')
parser.add_argument('--quality',choices=['low','high'],default='low')
args=parser.parse_args()
with sync_playwright() as pw:
    flags=['--enable-precise-memory-info']
    if args.software:flags+=['--use-angle=swiftshader','--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(executable_path=args.chromium,args=flags)
    page=browser.new_page(viewport={'width':768,'height':432})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:800]) if m.type=='error' and 'Shader' in m.text else None)
    page.add_init_script('''let seed=126;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const start=performance.now();
      Date.now=()=>1798016622000+Math.floor(performance.now()-start);''')
    page.goto(args.url+'?still&fix&cam=0&t=16.8&at=-205.1,-17.4,-0.785&q='+args.quality)
    page.wait_for_function('!!window.__game',timeout=900000)
    if args.screenshot:
        page.screenshot(path=args.screenshot,timeout=180000)
    report=page.evaluate('''async ()=>{
      const g=window.__game, m=g.me, tiles=g.tiles;
      const raf=()=>new Promise(r=>requestAnimationFrame(r));
      const heap=()=>performance.memory?.usedJSHeapSize??null;
      g.mode='ride';
      const draw=(time,t)=>{
        const distance=t*.009;
        m.yaw=-.785;
        m.x=-205.1+distance*Math.sin(m.yaw);
        m.z=-17.4-distance*Math.cos(m.yaw);
        m.y=tiles.height(m.x,m.z);m.v=9;
        g.snapCam();g.frame(time);
      };
      draw(await raf(),0);
      g.renderer.getContext().finish();
      const step=tiles.step.bind(tiles);
      let cost=0,work=false;
      tiles.step=(...args)=>{
        const now=performance.now();
        work=step(...args);
        cost=performance.now()-now;
        return work;
      };
      const frames=[],steps=[],startHeap=heap();
      let peakHeap=startHeap,slow=0,busySlow=0,missing=0;
      const start=await raf();
      let now=start;
      while(now-start<60000){
        draw(now,now-start);
        if(!tiles.tile(m.x,m.z)?.ready) missing++;
        if(work) steps.push(cost);
        const next=await raf(), dt=next-now;
        frames.push(dt);
        if(dt>50){slow++;if(work)busySlow++}
        now=next;
        if(startHeap) peakHeap=Math.max(peakHeap,heap());
      }
      frames.sort((a,b)=>a-b);
      const duration=now-start;
      return {worker:!!tiles.worker,duration,frames:frames.length,fps:frames.length*1000/duration,
        p95ms:frames[Math.ceil(frames.length*.95)-1],worstMs:frames.at(-1),slowFrames:slow,
        slowDuringBuild:busySlow,buildFrames:steps.length,worstBuildMs:Math.max(0,...steps),
        missingFrames:missing,startHeap,peakHeap,endHeap:heap(),lost:g.renderer.getContext().isContextLost()};
    }''')
    print(json.dumps(dict(report,quality=args.quality,software=args.software,errors=errors)))
    browser.close()
    if errors or report['lost']: raise RuntimeError(errors or 'Lost WebGL context')
