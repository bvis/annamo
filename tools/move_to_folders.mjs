/* Moves the files of src/ into the folders of docs/adr/0001-folders-and-typescript.md, and corrects every path that names them.
   For branches that began before the move, at the root of the branch, with nothing left to commit:
     move=$(git log -1 --format=%H --grep='sorted into folders' origin/main)
     git merge $move~1                    # main as it was just before the move, with this script; solve conflicts as usual
     node tools/move_to_folders.mjs && git add -A && git commit -m "Move to folders"
     git merge -s ours $move              # the same move is done, so nothing is taken from it
     git merge origin/main                # and what came after
   Files the branch added stay in src/ with their paths corrected; put them into a folder by hand. Delete this script once no
   branch needs it. */
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,relative,resolve,sep} from 'node:path';
import {execFileSync} from 'node:child_process';

const FOLDERS={
  shared:'util numbers ring hash land measures tileMask detail propGeometry creature packed ktx2 repo streets postPlaces posts',
  render:'gpu gpuAnimals gpuCabin gpuFleet gpuFoliage gpuPost gpuRelief gpuSea gpuWeather gpuWindows graphics retro post shroud visibility behind warm later glass lamps sun photoRelief pace spill contact edges bench benchWhy',
  sky:'sky skyMath weather storm season breeze',
  nature:'trees forest forestRules greenery greeneryRules blades crown nature water beach treeMeshes.json',
  buildings:'ages aerial balconies blocks business canopy city displays factories factory far footing fronts grime groundFloor homeLight homeRooms house interiors market patina pavilion photoFront photoPanes places plaques quarters recess shopRooms shops signPages signStyle skin textures trades wall balconies.json panes.json parts.json',
  landmarks:'plainScenery',
  street:'tiles stream ground groundMaterials gutters kerb kerbs kioskPlaces kiosks lampMount pavement pavement.worker playPlaces playgrounds plaza port roadFields roadPaint rondas decks rubbish shelterAds signPlaces signs streetFurniture streetPosts terrace wear metalBench.json signFaces.json terrace.json',
  traffic:'life fleet flow courtesy solid signals spacing vehicleMix farCar carSeats carCabin fiatMirrors rolling articulation cycling cityBike bike livery busKit busDrive busLane neighbours',
  transit:'buses busPosts cabin metro ride rideCabin rideLogic rideNetwork ridePanels stands stopPlaces tram tramNetwork tramStop transit transitClock',
  people:'crowd company chase dogs leash flocks pigeons phones poses reach sights streetLife terraceLife umbrella',
  player:'player walkingPlayer gait travel scooter scooterWheel cockpit helmet wing glide flight swing swinger aranya arrival autopilot courier parcel tours gamepad',
  ui:'ui menu modes bigMap mapMarks mapPainter mapSearch mapSheets mapView gamepadUI radio radioPanel feedback',
  sound:'sound soundCalls soundEngines synth ambience motorClips streetClips'
};
/* What is drawn for Barcelona alone. */
const DRAWINGS='icons monumental sagrada santantoni landmarks/arenas landmarks/auditori landmarks/blocks landmarks/brick landmarks/cable landmarks/campnou landmarks/cascada landmarks/castle landmarks/collserola landmarks/colom landmarks/corte landmarks/cortePlan landmarks/drassanes landmarks/eixample landmarks/fort landmarks/gaudi landmarks/glasstowers landmarks/glories landmarks/gloriesPark landmarks/gloriesPlan landmarks/gothic landmarks/halls landmarks/justice landmarks/miro landmarks/modern landmarks/monastery landmarks/oldtown landmarks/palace landmarks/parkguell landmarks/parlament landmarks/pavilion landmarks/pi landmarks/poblenou landmarks/punxes landmarks/punxesPlan landmarks/ridgePlan landmarks/sants landmarks/seafront landmarks/seafrontPlan landmarks/sepulveda landmarks/sepulvedaStreet landmarks/skyline landmarks/skylinePlan landmarks/stadium landmarks/steps landmarks/stone landmarks/teleferic landmarks/theatre landmarks/tibidabo landmarks/torrebaro landmarks/vicens';

const named=n=>n.endsWith('.json') ? n : n+'.js', to=new Map();
for(const [folder,names] of Object.entries(FOLDERS)) for(const n of names.split(' ')) to.set('src/'+named(n),`src/${folder}/${named(n)}`);
for(const n of DRAWINGS.split(' ')) to.set('src/'+named(n),`cities/barcelona/drawings/${named(n).split('/').pop()}`);

const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1e9});
const slashes=p=>p.split(sep).join('/');
/* Data, records and this list keep their words. */
const files=git('ls-files').split('\n').filter(f=>/\.(m?js|ts|py|md|sh|ya?ml|html)$/.test(f) && !/(^|\/)public\/|^docs\/adr\/|move_to_folders/.test(f) && existsSync(f));
let edited=0;
for(const f of files) {
  const was=readFileSync(f,'utf8'), now=to.get(f) ?? f;
  let text=was;
  // imports and the like, as seen from the file
  if(/\.m?js$/.test(f)) text=text.replace(/(['"`])(\.\.?\/[^'"`$\n]*?\.(?:js|json))\1/g,(all,q,p)=>{
    const old=slashes(relative('.',resolve(dirname(f),p))), at=to.get(old) ?? old;
    if(at===old && now===f || !existsSync(old) && !existsSync(at)) return all;
    const r=slashes(relative(dirname(now),at)); return q+(r.startsWith('.') ? r : './'+r)+q;
  });
  // paths from the root, in tools, comments and documents
  text=text.replace(/(?<![\w-])src\/(?:landmarks\/)?[\w.]+?\.(?:json|js)\b/g,p=>to.get(p) ?? p);
  if(f==='src/util.js') text=text.replace("'./tex/*.webp'","'../tex/*.webp'");
  if(text!==was) { writeFileSync(f,text); edited++; }
}
let moved=0;
for(const [a,b] of to) if(existsSync(a)) {
  if(existsSync(b)) { console.warn(`${a} is still there beside ${b}`); continue; }
  mkdirSync(dirname(b),{recursive:true}); git('mv',a,b); moved++;
}
const left=git('ls-files','src').split('\n').filter(f=>/^src\/[^/]+$/.test(f) && f!=='src/main.js');
console.log(`${moved} files moved, paths corrected in ${edited}.`+(left.length ? ` Still to be put into a folder: ${left.join(', ')}` : ''));
