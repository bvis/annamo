"""Switch player modes through pause controls and keyboard, then render each."""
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
    page.goto(args.url+'?still&zombies&cam=0&q=low&t=15')
    page.wait_for_function('!!window.__game',timeout=900000)
    result=page.evaluate('''() => {
      const g=window.__game, selector=document.querySelector('#travel');
      const rows=[];
      g.mode='ride';
      if(g.me.travel!=='scooter') throw Error('default');
      let time=performance.now();
      for(const [i,name] of ['foot','bike','car','scooter'].entries()){
        if(i===0){
          g.act.menu();
          selector.value=name;
          selector.dispatchEvent(new Event('change'));
          g.act.menu();
        }else window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+[2,3,4,1][i]}));
        if(g.me.travel!==name || g.me.v!==0) throw Error('switch '+name);
        g.cam3=1;
        g.snapCam();
        g.key.KeyW=g.key.ShiftLeft=1;
        if(name==='car') g.act.hop();
        g.frame(time+=80);
        const glError=g.renderer.getContext().getError();
        rows.push([name,g.me.v,g.me.h,glError,g.renderer.info.render.calls]);
      }
      return rows;
    }''')
    print(result,errors)
    if any(v<=0 or h>0 or gl for _,v,h,gl,_ in result) or errors: raise RuntimeError(errors)
    browser.close()
