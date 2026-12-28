from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description='Compare synchronous and worker street preparation against npm run dev.')
parser.add_argument('--url',default='http://127.0.0.1:5173/')
parser.add_argument('--chromium')
args=parser.parse_args()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium)
 page=b.new_page()
 page.goto(args.url.rstrip('/')+'/world/-1_-1.json')
 print(page.evaluate('''async ()=>{
 const {land}=await import('/src/shared/land.js'), {preparePavement}=await import('/src/street/pavement.js');
 const load=async file=>(await fetch('/world/'+file+'.json')).json();
 land.load(await load('heights'));
 const raw=await load('-1_-1');
 const worker=new Worker('/src/street/pavement.worker.js',{type:'module'});
 worker.postMessage({terrain:{h:land.h,nx:land.nx,nz:land.nz,x0:land.x0,z0:land.z0}});
 const direct=[],submit=[],turnaround=[];
 for(let i=0;i<6;i++)for(const [id,t] of Object.entries(raw)){
   const [ox,oz]=id.split('_').map(k=>Number(k)*400);
   const msg={ox,oz,raised:t.raised,edges:t.edges??[],lamps:t.lamps??[],border:[],high:false};
   const {drawTracks,drawLights}=await import('/src/street/roadFields.js');
   const canvas=size=>new OffscreenCanvas(size,size);
   const started=performance.now();
   const g=preparePavement(ox,oz,t.raised);
   const tracks=drawTracks(canvas,512,msg.edges.map(([a,b,one,w,n,points,lanes])=>{
     let x=0,z=0;
     return [a,b,one,w,n,points.map((v,i)=>(i%2 ? z+=v : x+=v)*.1),lanes.map(v=>v*.1)];
   }));
   const lights=drawLights(canvas,msg.lamps.map(([x,z,a,k])=>[x*.1,z*.1,a,k]));
   const before=performance.now();
   const p=new Promise((ok,fail)=>{worker.onmessage=e=>ok(e.data);worker.onerror=()=>fail(Error('worker failed'))});
   worker.postMessage(msg);
   const after=performance.now(), result=await p;
   if(tracks.some((v,i)=>v!==result.tracks[i]) || lights.some((v,i)=>v!==result.lights[i])) throw Error('field mismatch');
   if(g.positions?.length!==result.positions?.length) throw Error('mismatch');
   if(i){direct.push(before-started);submit.push(after-before);turnaround.push(performance.now()-before)}
 }
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 return {samples:direct.length,directMs:median(direct),submitMs:median(submit),turnaroundMs:median(turnaround)}
}'''))
 b.close()
