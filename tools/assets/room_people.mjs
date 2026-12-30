// Renders the game's own people for the rooms behind the windows, into public/roomPeople.webp. Run it against `npx vite`:
//   node tools/assets/room_people.mjs http://localhost:5173
import {writeFileSync} from 'node:fs';
import {openBrowser} from '../checks/browser.mjs';

const url=process.argv[2];
if(!url) throw Error('usage: node tools/assets/room_people.mjs URL_OF_VITE');
const browser=await openBrowser();
try {
  const page=await browser.newPage();
  page.on('pageerror',e=>console.log(String(e)));
  await page.route('**/studio.html',r=>r.fulfill({body:'<body></body>',contentType:'text/html'}));
  await page.goto(url+'/studio.html');
  const data=await page.evaluate(async()=>{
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
  });
  if(!data.startsWith('data:image/webp')) throw Error('No picture came back');
  writeFileSync(new URL('../../public/roomPeople.webp',import.meta.url),Buffer.from(data.split(',')[1],'base64'));
} finally { await browser.close(); }
