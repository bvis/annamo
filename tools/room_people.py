"""Render existing game models for window interiors. Run against Vite with Playwright and Chromium."""
import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.on('pageerror', lambda e: print(e))
    page.route('**/studio.html', lambda r: r.fulfill(body='<body></body>', content_type='text/html'))
    page.goto(sys.argv[1] + '/studio.html')
    data = page.evaluate("""async()=>{
      const {THREE:T}=await import('/src/shared/util.js');
      const {loadPeople,Walkers}=await import('/src/people/crowd.js');
      const {TALK,CHAT,WAIT}=await import('/src/people/poses.js');
      await loadPeople();
      const r=new T.WebGLRenderer({alpha:true,antialias:true}), s=new T.Scene();
      r.setSize(1024,1024);
      const c=new T.OrthographicCamera(0,8,8,0,.1,20);
      c.position.z=8;
      const key=new T.DirectionalLight(0xffebce,2.1);
      key.position.set(-4,7,3);
      s.add(key,new T.HemisphereLight(0xfff7f0,0xffdac2,1.52));
      const people=new Walkers(s,true);
      people.begin(0,0);
      for(let i=0;i<8;i++) for(let j=0;j<4;j++){
        const m=new T.Matrix4().makeRotationY([.65,2.6,1.5,1.12][j]);
        m.setPosition(i+.5,2*j+.04,0);
        people.put(i,2,m.elements,i*.21,1,[WAIT,TALK,CHAT,WAIT][j]);
      }
      people.end();
      r.render(s,c);
      return r.domElement.toDataURL('image/webp',.94);
    }""")
    assert data.startswith('data:image/webp')
    (Path(__file__).resolve().parents[1]/'public/roomPeople.webp').write_bytes(base64.b64decode(data.split(',')[1]))
