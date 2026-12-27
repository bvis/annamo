"""Exercise the actual traffic switch, a tile boundary and drawing-buffer resizes."""
import argparse
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url',default='http://127.0.0.1:4173/')
parser.add_argument('--chromium')
parser.add_argument('--software',action='store_true')
args=parser.parse_args()
with sync_playwright() as pw:
    flags=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if args.software else []
    browser=pw.chromium.launch(executable_path=args.chromium,args=flags)
    page=browser.new_page(viewport={'width':480,'height':270})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' and 'Shader' in m.text else None)
    page.add_init_script('Date.now=()=>1798016622000')
    page.goto(args.url+'?still&zombies&cam=0&q=low&t=15&at=539,-1818,1')
    page.wait_for_function('!!window.__game',timeout=900000)
    result=page.evaluate('''async ()=>{
      const g=window.__game, box=document.querySelector('#zombies');
      g.mode='ride';
      const traffic=()=>{
        g.traffic.update(.016,g.me,g.cam);
        return [g.traffic.cars.length,g.traffic.rail.length,g.traffic.cars.filter(c=>c.board).length];
      };
      const a=traffic();
      box.click();
      const b=traffic();
      box.click();
      const c=traffic();
      if(a.some(Boolean)||c.some(Boolean)||!b.every(Boolean)) throw Error(JSON.stringify({a,b,c}));
      const gl=g.renderer.getContext(), samples=[];
      let time=performance.now();
      for(const x of [402,400.5,399.5,398]){
        Object.assign(g.me,{x,z:-1734,yaw:-2.1,v:0,y:g.tiles.height(x,-1734)});
        g.snapCam();
        window.dispatchEvent(new Event('resize'));
        g.frame(time+=240);
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
        const pixels=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let mean=0,square=0;
        for(let i=0;i<pixels.length;i+=4){
          const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
          mean+=l; square+=l*l;
        }
        mean/=w*h;
        const sd=Math.sqrt(square/(w*h)-mean*mean);
        if(!g.tiles.tile(x,-1734)?.ready || !(sd>5) || mean>245 || gl.getError()) throw Error('blank frame '+x);
        samples.push([x,w,Math.round(mean),Math.round(sd)]);
        await new Promise(r=>requestAnimationFrame(r));
      }
      return {a,b,c,samples,worker:!!g.tiles.worker};
    }''')
    print(result,errors)
    if errors or not result['worker']:raise RuntimeError('stream check failed')
    browser.close()
