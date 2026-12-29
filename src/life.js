import { listed, LABEL, HOSPITAL } from './places.js';
import { hospitalRoute } from './neighbours.js';
import {MOBILE} from './detail.js';
import {bays,kerbStop,filterLane,stopSignals} from './kerb.js';
import {coachMeshes} from './busKit.js';
import {model,movingModel,hilliness} from './vehicleMix.js';
import {livery} from './livery.js';
import {DODGE,WAIT,TALK,PHONE,variants as BODIES} from './poses.js';
import {astray,beside as nextTo,company,facing,fade,follow,meeting,opposite,pause,reason,round} from './company.js';
import {wet} from './weather.js';
import {travel} from './travel.js';
import {scooterWheel,radius,frontZ,rearZ} from './scooterWheel.js';
import {advance,wheelGrade,rollingGeometry,radiusOf} from './rolling.js';
import { beat, side as turning, signals } from './signals.js';
import {streetLife} from './streetLife.js';
import { chase } from './chase.js';
import { approach, beside, ownSide, sight, mind, heed, SHY, BESIDE } from './courtesy.js';
import { trams } from './tram.js';
import { Bodies, clearway, insist, meets, tramDanger } from './solid.js';
import { laid, onRails, walksRails } from './stands.js';
import { busGap, dodge, walkingPace } from './spacing.js';
import { buses } from './buses.js';
import { flow, busiest, draw, present } from './flow.js';
import { contacts } from './contact.js';
import { sharing } from './warm.js';
import { THREE, hash, lerp, clamp, pick, box, rod, merge, tint } from './util.js';
import { H, TILE } from './land.js';
import { PROMENADE } from '#city/facts';
import { GLASS, MODELS, Fleet, carPaint, dress, join, oneOfEach } from './fleet.js';
import { CROWD, Walkers, sitting } from './crowd.js';
import { dusk, plates, seat } from './carSeats.js';
import { farCar } from './farCar.js';
import { strolls } from './flocks.js';
import { dogs, leftHand, ownerBody, waits } from './dogs.js';
import { spot as atKiosk } from './kioskPlaces.js';
import { pigeons } from './pigeons.js';
/* ---- vehicles: a silhouette from the side, drawn out to its width */
const side = (pts, w, col, b = .07) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * .8, bevelSegments: 2, curveSegments: 5 }); return tint(g.translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2), col); };
const wheel = (x, z, r = .32, w = .2, vents = false) => [tint(new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2).translate(x, r, z), '#17181a'), tint(new THREE.CylinderGeometry(r * .62, r * .62, w + .02, 10).rotateZ(Math.PI / 2).translate(x, r, z), '#a7abae'),
  // Asymmetric highlights and dark vents make the turn visible on plain hubs.
  ...Array.from({length:vents?5:0},(_,i)=>{
    const a=2*Math.PI*i/5;
    return tint(new THREE.CylinderGeometry(.075*r,.075*r,w+.026,6).rotateZ(Math.PI/2)
      .translate(x,r+.45*r*Math.sin(a),z+.45*r*Math.cos(a)),i?'#303339':'#ece9e1');
  })];
// the front looks to -z; a silhouette is drawn front first, from -x
const moto = (man) => { const f = [...wheel(0, -.62, .27, .12), ...wheel(0, .58, .27, .14), side([[-.42, .45], [-.2, .32], [.25, .3], [.78, .5], [.86, .74], [.2, .78], [.05, .5], [-.3, .52], [-.4, .95], [-.5, .95], [-.62, .55]], .34, '#fff', .05)], g = [rod([0, .55, -.6], [0, 1.02, -.36], .05, '#222'), rod([-.32, .97, -.26], [.32, .97, -.26], .025, '#222'), box(.24, .08, .62, 0, .78, .34, '#1c1c1e'), box(.2, .1, .05, 0, .6, .84, '#a3161a')]; return { paint: f[4], fix: merge([...f.slice(0, 4), ...g, ...(man ? [rod([0, .84, .28], [0, 1.4, .16], .18, '#2f3a4a'), tint(new THREE.SphereGeometry(.14, 8, 6).translate(0, 1.6, .1), '#33363a')] : [])]) }; };
/** A roof box as one buys them: a smooth shell, low and pointed ahead, full behind. */
function roofBox(y){
  const g=new THREE.SphereGeometry(1,28,14), p=g.attributes.position, soft=(v,k)=>Math.sign(v)*Math.abs(v)**k;
  for(let i=0;i<p.count;i++){
    const x=soft(p.getX(i),.45), up=soft(p.getY(i),.5), z=soft(p.getZ(i),.6), nose=clamp((.35-z)/1.35);
    p.setXYZ(i,x*.44*(1-.28*nose*nose),y+.15+up*(up>0?.2*(1-.55*nose**1.6):.05),.1+z*.97);
  }
  g.computeVertexNormals();
  return tint(g,'#23272b');
}
// Distinct silhouettes on the same chassis keep wheelbases and collision sizes.
function variants(K,hi){
  const bars=(h,span)=>[-.43,.67].flatMap(z=>[
    box(span,.066,.08,0,h+.091,z,'#24292d'),
    ...[-1,1].map(s=>box(.085,.225,.1,s*span*.39,h-.03,z,'#3b4143'))]);
  function add(name,base,parts){
    const kit=dress(merge(parts),{metal:.25,rough:.4});
    K[name]={...K[base],base,geos:K[base].geos.map((g,i)=>i===3?g:join([g,kit]))};
  }
  const h=MODELS.q3.h;
  add('touring','q3',[...[-.43,.67].flatMap(z=>[box(1.14,.03,.07,0,h+.055,z,'#24292d'),
      ...[-1,1].map(s=>box(.07,.15,.09,s*.535,h-.02,z,'#24292d'))]),
    roofBox(h-.034)]);
  add('service','van',[...bars(1.95,1.57),
    ...[-1,1].map(s=>box(.06,.09,3.54,s*.29,2.1,.38,'#b3b8b9')),
    ...Array.from({length:11},(_,i)=>box(.54,.048,.045,0,2.1,-1.16+i*.31,'#80898d')),
    ...[-1,1].map(s=>box(.64,.032,.09,0,2.157,.38+s*.97,'#d67535'))]);
  add('camper','kombi',[box(1.42,.16,2.35,0,MODELS.kombi.h+.036,.26,'#ede7d6'),
    box(.75,.07,.63,0,MODELS.kombi.h+.15,.54,'#526368')]);
  // Light bars stay dark on routine patrols. The bodies share the regular
  // wheel rig and collision dimensions of their donor vehicles.
  const lightBar=(y,z)=>[
    box(1.09,.075,.22,0,y+.024,z,'#242932'),
    box(1.16,.09,.2,0,y+.103,z,'#105ac7'),
    box(.41,.094,.21,0,y+.103,z,'#dae5ed')];
  add('guardia','alto',lightBar(MODELS.alto.h-.03,.15));
  add('ambulance','highVan',[...lightBar(2.59,-.76),
    box(.88,.16,.84,0,2.64,.67,'#ebeedc'),
    ...[-1,1].flatMap(s=>[box(.33,.1,.15,s*.63,2.6,2.6,'#1458bd'),
      box(.09,.46,.12,s*.903,1.66,2.74,'#9b171c')])]);
  K.guardia.go=livery(carPaint({hi,rolling:true}),false);
  K.ambulance.go=livery(carPaint({hi,rolling:true}),true);
  add('chiller','highVan',[
    side([[-.95,2.55],[-.95,2.78],[-.83,2.9],[-.18,2.9],[-.1,2.57]],1.37,'#ecebe7',.036),
    ...[-1,1].flatMap(s=>Array.from({length:7},(_,i)=>box(.018,.16,.03,s*.685,2.72,-.74+.078*i,'#303a3e'))),
    ...[0,1,2,3].map(i=>box(.97,.035,.04,0,2.61+i*.047,-.99,'#32383c'))]);
  // The passenger model follows the taper of the cargo door recesses.
  add('shuttle','van',[-1,1].flatMap(s=>[.5,1.54].map(z=>
    box(.045,.55,.99,0,0,0,'#1c3038').rotateZ(.125*s).translate(s*.918,1.51,z))));
  for (const parked of [true,false]) {
    const suffix=parked?'Parked':'';
    const scooter=parked?'parked':'moto', bike=parked?'vrxParked':'vrx';
    add('courier'+suffix,scooter,[
      box(.22,.17,.13,0,.746,.65,'#303134'),
      box(.39,.06,.41,0,.81,.76,'#24282c'),
      box(.56,.45,.5,0,1.06,.78,'#dd822a'),
      box(.58,.06,.52,0,1.29,.78,'#25272a'),
      box(.57,.04,.51,0,1.15,.78,'#fef4d4')]);
    add('adventure'+suffix,bike,[
      ...[-1,1].flatMap(s=>[box(.2,.34,.47,s*.27,.73,.68,'#454e55'),
        box(.21,.08,.48,s*.27,.88,.68,'#b4b6b5'),
        box(.12,.05,.024,s*.27,.8,.92,'#ad2821')]),
      side([[-.65,.91],[-.51,1.39],[-.48,1.39],[-.59,.91]],.34,'#425361',.01)]);
  }
  const taxi=carPaint({hi,taxi:true,rolling:true});
  K.taxi.go=taxi;
  return taxi;
}

const PAINT = ['#e9e9e6', '#e9e9e6', '#1b1c1f', '#8d9296', '#5b6066', '#27405e', '#7d1f22', '#c8c5ba', '#39443f', '#b7bcc0', '#884536', '#2f5965', '#ece7d9', '#213047', '#62755f', '#979594', '#481f32', '#b4925b'];
/* our own shapes stand in far off, and where no good model was to be had: the delivery van */
const plain = c => join([c.glass && dress(c.glass, { rough: GLASS }), c.paint && dress(c.paint, { paint: 1, rough: .3, metal: .1 }), dress(c.fix, { rough: .32 })].filter(Boolean));
export function kinds(hi) {
  const mat = carPaint({ hi }), go = carPaint({ hi, rolling:true }), cab = carPaint({ hi, taxi: true }), K = {}, sign = dress(merge([box(.34, .12, .15, 0, MODELS.sedan.h - .015, .05, '#38d66b')]), { rough: .4 });
  const real = (n, far) => { const m = MODELS[n], g = m.lods.map((l, i) => { const p = i < 2 && plates(n); return seat(p ? join([l[0], p]) : sharing(l[0]), ['kombi','deux','q3'].includes(n)); }); K[n] = { l: m.l, w: Math.min(m.w, 1.95), mat, go, geos: [g[0], g[1], g[2], plain(farCar({ l: m.l, w: Math.min(m.w, 1.85), h: m.h, ...far }))] }; };
  real('sedan',{hood:1.1,belt:.93,tail:.55});
  real('quatre',{hood:.7,tail:.45,belt:.89});
  real('alto', { hood: .7, tail: .1 }); real('fiat5', { hood: .6, tail: .15 }); real('deux', { hood: .9, tail: .3 }); real('q3', { belt: .95, tail: .2 }); real('tesla', { belt: 1, tail: .2 }); real('kombi', { hood: .3, belt: 1, tail: .05, van: 1 });
  real('van',{hood:.8,belt:1.05,tail:.1,van:1});
  real('highVan',{hood:.93,belt:1.28,tail:.12,van:1});
  real('coupe',{hood:1.25,belt:.87,tail:.58});
  real('estate',{hood:1.02,belt:.89,tail:.14});
  const glazing=carPaint({hi,bus:true,rolling:true});
  const articulated=carPaint({hi,bus:'bendy',rolling:true});
  for(const [key,file,material] of [['bus','cityBus',glazing],['bendy','bendy',articulated]]){
    K[key]={l:12,w:2.55,mat:material,go:material,geos:coachMeshes(MODELS[file],key==='bendy')};
  }
  K.taxi = { ...K.sedan, mat: cab, go: cab, geos: K.sedan.geos.map(g => join([g, sign])) };
  const v=MODELS.vespa,man=sitting(),counts=[];
  const scooters=[1,2].map(level=>{
    const [,,fork,stand,body]=v.lods[level];
    const front=scooterWheel(level),rear=front.clone();
    counts[level]=[front.attributes.position.count,rear.attributes.position.count];
    const base=join([front.translate(0,radius,frontZ),rear.translate(0,radius,rearZ),
      fork.clone().translate(0,-.008,0),body.clone().translate(0,-.008,0)]);
    return {parked:join([base,stand]),moving:join([base,man])};
  });
  const [near,mid]=scooters;
  K.parked={l:v.l,w:.7,mat,go,geos:[near.parked,near.parked,mid.parked,plain(moto(0))]};
  K.moto={...K.parked,geos:[near.moving,near.moving,mid.moving,plain(moto(1))]};
  const vrx=MODELS.vrx;
  const rider=sitting({hip:new THREE.Vector3(0,.86,.31),lean:.26,
    hands:[-1,1].map(s=>new THREE.Vector3(s*.295,1,-.36)),
    feet:[-1,1].map(s=>new THREE.Vector3(s*.17,.32,.11))});
  const bike=vrx.lods.map(parts=>join(parts));
  K.vrxParked={l:vrx.l,w:vrx.w,mat,go,geos:[...bike,K.parked.geos[3]]};
  K.vrx={...K.vrxParked,geos:[...bike.map(g=>join([g,rider])),K.moto.geos[3]]};
  const roadster=MODELS.roadster, commuter=sitting({
    hip:new THREE.Vector3(0,.79,.24),lean:.15,
    hands:[-1,1].map(s=>new THREE.Vector3(s*.31,1.01,-.36)),
    feet:[-1,1].map(s=>new THREE.Vector3(s*.16,.28,.05))});
  const naked=roadster.lods.map(parts=>join(parts));
  K.roadsterParked={l:roadster.l,w:roadster.w,mat,go,geos:[...naked,K.parked.geos[3]]};
  K.roadster={...K.roadsterParked,geos:[...naked.map(g=>join([g,commuter])),K.moto.geos[3]]};
  const taxi=variants(K,hi);
  for(const [name,k] of Object.entries(K)){
    if(name==='parked'||name.endsWith('Parked')) continue;
    const base=k.base??(name==='taxi'?'sedan':name);
    k.radius=radiusOf(base);
    // Keep distinct instance attributes even where LODs share a source mesh.
    k.moving={articulated:name==='bendy',roll:true,mat:k.go,geos:k.geos.map((g,i)=>
      rollingGeometry(g,base,i,k.l,base==='vrx'||base==='roadster' ? MODELS[base].lods[i]?.slice(0,2).map(p=>p.attributes.position.count) : counts[i===2?2:1]))};
  }
  return { K, lights(v) { dusk.value = clamp(v); for (const m of [go, cab, taxi, glazing, articulated, K.guardia.go, K.ambulance.go]) m.userData.uOn.value.set(v * 5, .12 + v * 1.6); } };
}
const AXLE_MODELS = { parked: 'moto', vrxParked: 'vrx', roadsterParked: 'roadster', taxi: 'sedan' };
const shade = (n, r) => new THREE.Color(pick(['service','van','highVan','chiller','shuttle'].includes(n) ? WORK : ['camper','kombi','fiat5','deux','quatre'].includes(n) ? RETRO : PAINT, r)).toArray(), RETRO=['#93bcc0','#bd4338','#e3b954','#9bb9a2','#f1e8d4','#517591'], WORK = ['#e9e9e6', '#dfe0dd', '#e9e9e6', '#a9adb0'];
/** Cars know only the streets that stand: a tile brings its own, and takes them away again. */
export function buildTraffic(scene, ground, solid, hi, registerStops) {
  const transit=buses(scene), updateTrams=trams(scene,ground,registerStops,solid);
  const staticShade = contacts(scene, 640), movingShade = contacts(scene, 256);
  const { K, lights } = kinds(hi), reach = hi ? [30, 75, 140, 330] : [10, 30, 80, 230], still = new Fleet(scene, reach), move = new Fleet(scene, hi ? [30, 75, 140, 520] : [10, 30, 80, 400]), parked = new Map(); let stale = true;
  let counts = null, spot = null; fetch('./world/traffic.json').then(r => r.json()).then(d => { counts = d; spot = null; recount = 0; for (const e of all) e.flow = flow(e, d); }).catch(() => {}); // a city without counts goes by the lanes
  let all = [], tiles = new Set(); const outs = new Map(), stops = new Map();
  const dress = e => { const l = e.p.at(-1), k = e.p.at(-2), d = Math.hypot(l[0] - k[0], l[1] - k[1]) || 1; e.dx = (l[0] - k[0]) / d; e.dz = (l[1] - k[1]) / d; e.ax = e.dx * e.dz > 0 ? 0 : 1; e.halt = 18; e.m = mitre(e.p); return e; };
  // where each street's stop line is, counted back from its end
  const halt = (e, x, z) => { if (Math.abs(x - e.cx) > e.r || Math.abs(z - e.cz) > e.r) return; for (let i = 1; i < e.p.length; i++) { const q = e.p[i], o = e.p[i - 1], dx = q[0] - o[0], dz = q[1] - o[1], l = dx * dx + dz * dz || 1, t = ((x - o[0]) * dx + (z - o[1]) * dz) / l; if (t < 0 || t > 1 || Math.hypot(x - o[0] - dx * t, z - o[1] - dz * t) > e.w / 2) continue; const rem = e.L - lerp(o[2], q[2], t); if (rem > 4 && rem < 60 && (!e.ys || Math.abs(e.ys[i] - H(x, z)) < 1)) { e.halt = rem; e.free = false; } } };
  function add(t) {
    const mine = []; for (const [a, b, ow, w, name, pts, lan, bus, ys, top] of t.W.edges) { const p = []; let L = 0; for (let i = 0; i < pts.length; i += 2) { const x = pts[i] + t.ox, z = pts[i + 1] + t.oz; if (p.length) L += Math.hypot(x - p.at(-1)[0], z - p.at(-1)[1]); p.push([x, z, L]); } if (L < .5) continue; const X = p.map(q => q[0]), Z = p.map(q => q[1]), e = { t, a: a.join(), b: b.join(), ow, w, name, p, L, bus, ys, pace: top ? Math.max(1, top / 50) : 1, free: !!ys, lan: ownSide(lan, !ow, w), cx: (Math.min(...X) + Math.max(...X)) / 2, cz: (Math.min(...Z) + Math.max(...Z)) / 2, r: Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)) / 2 + 12 }; e.id = e; mine.push(dress(e)); if (!ow) mine.push(dress({ ...e, a: e.b, b: e.a, p: p.slice().reverse().map(q => [q[0], q[1], L - q[2]]), ys: e.ys && [...e.ys].reverse(), id: e })); }
    const here = t.W.stop.map(([a, b, c, d]) => [(a + c) / 2 + t.ox, (b + d) / 2 + t.oz]); for (const e of all) for (const q of here) halt(e, ...q); stops.set(t, here); for (const l of stops.values()) for (const q of l) for (const e of mine) halt(e, ...q);
    for (const e of mine) { e.flow = flow(e, counts); all.push(e); (outs.get(e.a) ?? outs.set(e.a, []).get(e.a)).push(e); } tiles.add(t); spot = null;
    // what is parked, each in its own bay: the map has them all
    const fence = (x, z, yaw, l, w) => { const s = Math.sin(yaw), c = Math.cos(yaw), k = (a, b) => [x + s * a + c * b, z + c * a - s * b], q = [k(-l, -w), k(l, -w), k(l, w), k(-l, w)]; q.forEach((p, i) => t.solid.push([...p, ...q[(i + 1) % 4]])); };
    const reserved=bays(mine,t.W.park,t.ox,t.oz);
    const rows = [];
    for (const [k, list] of Object.entries(t.W.park)) for (const row of list) {
      if (reserved.has(row)) continue;
      const [x, z, yaw] = row, X = x + t.ox, Z = z + t.oz;
      const n = model(k, hash(x * 10, z * 10, 5), hilliness(H, X, Z)), car = K[n];
      fence(X, Z, yaw, car.l / 2, car.w / 2);
      const modelName = car.base ?? n;
      const base = AXLE_MODELS[modelName] ?? modelName;
      const { y, pitch, roll } = wheelGrade(H, X, Z, yaw, base, car.w);
      // Keep the bay's kerb height without treating a kerb lip as road camber.
      const surface = t.height(x, z), height = surface + y - H(X, Z);
      const m = M.compose(V.set(X, height, Z), Q.setFromEuler(E.set(pitch, yaw, roll)), one).toArray();
      const c = shade(n, hash(x * 10, z * 10, 2));
      c[0] += Math.floor(hash(x * 10, z * 10, 7) * 997) / 57000;
      rows.push({ n, x: X, z: Z, yaw, surface, m, c });
    }
    parked.set(t, rows);
    stale = true;
  }
  function drop(t) { spot = null; all = all.filter(e => e.t !== t); for (const [k, l] of outs) { const q = l.filter(e => e.t !== t); q.length ? outs.set(k, q) : outs.delete(k); } stops.delete(t); tiles.delete(t); parked.delete(t); stale = true; for (const c of cars) { if (c.e?.t === t) c.e = null; if (c.n?.t === t) c.n = null; if (c.prev?.t === t) c.prev = null; } }
  // a lane is the street's line moved sideways, mitred at every bend, so a car on it never skips
  function mitre(p) { return p.map((_, i) => { const d = k => { const a = p[k], b = p[k + 1]; if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, u = d(i - 1) ?? d(i), v = d(i) ?? u, x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z) || 1, c = Math.max(.6, (x * u[0] + z * u[1]) / l); return [-z / l / c, x / l / c]; }); }
  const on = (e, s, o) => { const p = e.p, m = e.m; let i = 1; while (i < p.length - 1 && p[i][2] < s) i++; const a = p[i - 1], b = p[i], u = m[i - 1], v = m[i], t = (s - a[2]) / (b[2] - a[2] || 1), ax = a[0] + u[0] * o, az = a[1] + u[1] * o, bx = b[0] + v[0] * o, bz = b[1] + v[1] * o, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [lerp(ax, bx, t), lerp(az, bz, t), dx / l, dz / l]; };
  // and those that drive: no car stands where the rider could see it appear
  const N = MOBILE?.cars ?? (hi ? 180 : 92), cars = [], FAR = MOBILE?.near ?? (hi ? 460 : 330); let fresh = true, coaches = [], room = Infinity, recount = 0;
  // a private car is chosen for where it appears: up in the hills more of them are 4WDs
  const dressFor = (c, x, z) => { if (c.k !== 'hatch' && c.k !== 'suv' || c.m === 'guardia') return; const m = model(c.k, hash(c.serial, 136), hilliness(H, x, z)); if (m === c.m) return; c.m = m; c.c = own(shade(m, hash(c.serial, 9)), c.serial); };
  const start = (c, me) => { const fast = me.deck && Math.random() < .75; for (let t = 0; t < 14; t++) { spot ??= draw(all, e => e.lan.length && e.L >= 30 ? e.L * e.flow / e.pace : 0); // a car stands where cars are: long, busy, slow streets
      const e = spot(Math.random()); if (!e || e.L < 30 || t < 9 && fast && !e.ys) continue; const s = 8 + Math.random() * (e.L - 16), q = on(e, s, off(e, c.lane)), d = Math.hypot(q[0] - me.x, q[1] - me.z); if (d > FAR - 40 || d < (fresh ? 24 : MOBILE ? 115 : 170) || cars.some(o => o !== c && o.e && Math.hypot(o.x - q[0], o.z - q[1]) < 11) || coaches.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 16) || updateTrams.bodies.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 10)) continue; dressFor(c, q[0], q[1]); Object.assign(c, { e, s, n: null, prev: null, yaw: null, v: 5, x: q[0], z: q[1], shift: 0, call:null, filter:0, from: -1, mind: null, honk: '' }); return true; } return false; };
  const own=(c,i)=>[c[0]+(i*37%997)/57000,c[1],c[2]]; // too little to see: its plate and who sits in it
  for (let i = 0; i < N; i++) {
    const [k,m]=movingModel(i);
    const color=m==='ambulance'?[.86,.87,.02]:m==='guardia'?[1,1,1]:shade(m,hash(i,9));
    const c = { k, m, serial:i, c: own(color, i), e: null, s: 0, v: 6, top: 9.5 + hash(i, 4) * 3, n: null, lane: hash(i, 5) * 12 | 0, x: 0, z: 0, yaw: null, tilt: 0 }; cars.push(c); }
  const next = c => { const o = (outs.get(c.e.b) ?? []).filter(e => e.a !== e.b && e.id !== c.e.id); if (!o.length) return null; const st = o.filter(e => e.p[0] && (() => { const q = e.p[1], p = e.p[0], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return ((q[0] - p[0]) * c.e.dx + (q[1] - p[1]) * c.e.dz) / l > .7; })()); return busiest(st.length && Math.random() < .72 ? st : o, e => e.flow, Math.random()); };
  // on a road of the Rondas a car asks for the height near its own level; on a street the ground is enough
  const along = (e, s) => { const p = e.p; let i = 1; while (i < p.length - 1 && p[i][2] < s) i++; return lerp(e.ys[i - 1], e.ys[i], clamp((s - p[i - 1][2]) / (p[i][2] - p[i - 1][2] || 1))); };
  const roadSurface = c => {
    const e = c.e;
    if (!c.board && !e?.ys && !c.prev?.ys && !c.n?.ys) return H;
    const y = c.board ? ground.height(c.x, c.z, c.y) : e.ys ? along(e, c.s) : H(c.x, c.z);
    return (x, z) => ground.height(x, z, y + .3);
  };
  const occupied = new Map();
  const solids = new Bodies(), close = [];
  const unseen = (c, me) => { const x = c.x - me.x, z = c.z - me.z, d = Math.hypot(x, z); return d > 120 || d > 30 && (x * Math.sin(me.yaw) - z * Math.cos(me.yaw)) / d < -.2; };
  const bodyOf = c => ({ owner: c, x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw, half: c.half, w: c.w });
  /** Metres a car may go on its way before its box would meet another vehicle. */
  const free = (c, L, w) => {
    const reach = 1.2 + c.v * c.v / 7, others = solids.near(c.x, c.z, c.y ?? 0, reach + 14, c, close);
    if (!others.length || c.yaw === null) return Infinity;
    const now = { x: c.x, z: c.z, yaw: c.yaw, half: L / 2, w };
    return clearway(now, d => { const p = later(c, d); return p && { x: p.x, z: p.z, yaw: Math.atan2(-p.dx, -p.dz), half: L / 2, w }; }, others, reach);
  };
  const nth = (e, lane) => lane % e.lan.length, off = (e, lane) => e.lan[nth(e, lane)];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(0, 0, 0, 'YXZ'), phase = [2, 0]; let T = 0;
  // Signal from 28 m before a turn until the car is through it.
  const bearing = (c, rem) => { const first = e => { const q = e.p[1], p = e.p[0], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    if (c.n && rem < 28) return turning(c.e.dx, c.e.dz, ...first(c.n)); return c.prev && c.s < bend(c.e) ? turning(c.prev.dx, c.prev.dz, ...first(c.e)) : 0; };
  const bend = e => Math.min(9, e.L / 2), corner = (a, b, lane, t) => { const p = on(a, a.L - bend(a), off(a, lane)), q = on(b, bend(b), off(b, lane)), k = Math.hypot(q[0] - p[0], q[1] - p[1]) * .4, u = 1 - t, X = [0, 1].map(i => [p[i], p[i] + p[i + 2] * k, q[i] - q[i + 2] * k, q[i]]); return [...X.map(v => u * u * u * v[0] + 3 * u * u * t * v[1] + 3 * u * t * t * v[2] + t * t * t * v[3]), ...X.map(v => u * u * (v[1] - v[0]) + 2 * u * t * (v[2] - v[1]) + t * t * (v[3] - v[2]))]; };
  /** Where a car will be d metres on, round the corner too. */
  const later = (c, d) => { let e = c.e, s = c.s + d, was = c.prev, n = c.n; if (s >= e.L) { if (!n) return null; s -= e.L; was = e; e = n; n = null; if (s >= e.L) return null; }
    const p = n && e.L - s < bend(e) ? corner(e, n, c.lane, .5 - .5 * (e.L - s) / bend(e)) : was && s < bend(e) ? corner(was, e, c.lane, .5 + .5 * s / bend(e)) : on(e, s, off(e, c.lane)), l = Math.hypot(p[2], p[3]) || 1, dx = p[2] / l, dz = p[3] / l, o = c.shift ?? 0; return { x: p[0] - dz * o, z: p[1] + dx * o, dx, dz, at: d }; };
  const near = [];   // people on the roadway and cyclists, close to one car
  /** The gap a car keeps to people on a crossing and to cyclists, wherever its lane leads next. */
  const yields = (c, L, w, folk, dt) => {
    near.length = 0; const far = 9 + L / 2 + c.v * c.v / 6;
    for (const f of folk) if (Math.abs(f.x - c.x) < far + 8 && Math.abs(f.z - c.z) < far + 8 && !(f.bike && c.held > 10 && f.vx * f.vx + f.vz * f.vz < .1)) near.push(f);
    if (!near.length || c.yaw === null) { c.held = 0; return Infinity; }
    const way = []; for (let d = L / 2; d < far; d += 1.5) { const p = later(c, d); if (!p) break; way.push(p); }
    const gap = heed(way, L / 2, w / 2, c.v, near); c.held = gap < 2 && c.v < .5 ? (c.held ?? 0) + dt : c.held > 10 && c.v < 2 ? c.held : 0; return gap;
  };
  // what is parked is sorted anew when the view has moved on; far off, only what lies ahead is drawn
  const F = new THREE.Vector3(), last = { x: 1e9, y: 0, z: 0, fx: 0, fz: 0 }; function park(cam, at) {
    if (cam) cam.getWorldDirection(F); else F.set(0, 0, 0); const fl = Math.hypot(F.x, F.z) || 1, fx = F.x / fl, fz = F.z / fl, ay = at.y ?? 0, steep = Math.abs(F.y) > .75; if (!stale && Math.hypot(at.x - last.x, at.z - last.z, ay - last.y) < 3 && fx * last.fx + fz * last.fz > .985) return; stale = false; Object.assign(last, { x: at.x, y: ay, z: at.z, fx, fz });
    staticShade.begin(); still.begin(at.x, at.z); for (const l of parked.values()) for (const p of l) { const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz); if (d > reach[3]) continue; if (d > 45 && !steep && cam && (dx * fx + dz * fz) / d < .3) continue; staticShade.put(p.x,p.surface,p.z,p.yaw,K[p.n].w,K[p.n].l,d); still.put(p.n, K[p.n], Math.hypot(d, ay - p.m[13]), p.m, p.c); }
    still.end();
    for(const t of tiles){
      const x=at.x-t.ox,z=at.z-t.oz;
      if(x< -58 || z< -58 || x>TILE+58 || z>TILE+58) continue;
      for(const [u,y,v,yaw,w,l] of t.bases??[]){
        staticShade.put(u+t.ox,y,v+t.oz,yaw,w,l,Math.hypot(u-x,v-z));
      }
    }
    staticShade.end();
  }
  return {
    quiet:false,
    setQuiet(enabled,me){
      if(this.quiet===enabled) return;
      this.quiet=enabled;
      this.again();
      this.cars=[];
      updateTrams(me,this.rail,enabled);
      move.begin(me.x,me.z);
      move.end();
      movingShade.begin();
      movingShade.end();
    },
    lights, /** The middle of the nearest lane that runs this way, or null off the carriageway. */ lane(x, z, dx, dz) {
      let best = 3.6, at = null;
      for (const e of all) {
        if (Math.abs(x - e.cx) > e.r || Math.abs(z - e.cz) > e.r || !e.lan?.length) continue;
        for (let i = 1; i < e.p.length; i++) {
          const q = e.p[i], o = e.p[i - 1], l = q[2] - o[2]; if (l < .1) continue; const ux = (q[0] - o[0]) / l, uz = (q[1] - o[1]) / l, t = (x - o[0]) * ux + (z - o[1]) * uz;
          if (t < 0 || t > l || ux * dx + uz * dz < .93) continue; const side = (z - o[1]) * ux - (x - o[0]) * uz;
          for (const w of e.lan) if (Math.abs(w - side) < best) { best = Math.abs(w - side); at = w - side; }
        }
      }
      return at;
    }, /** Metres to the line of a red light on the street that leads from here in this direction. */ light(x, z, dx, dz) {
      let best = Infinity;
      for (const e of all) {
        if (e.L <= 34 || e.free || phase[e.ax] === 2 || Math.abs(x - e.cx) > e.r || Math.abs(z - e.cz) > e.r) continue;
        for (let i = 1; i < e.p.length; i++) {
          const q = e.p[i], o = e.p[i - 1], l = q[2] - o[2]; if (l < .1) continue; const ux = (q[0] - o[0]) / l, uz = (q[1] - o[1]) / l, t = (x - o[0]) * ux + (z - o[1]) * uz;
          if (t < -.5 || t > l + .5 || ux * dx + uz * dz < .85 || Math.abs((x - o[0]) * uz - (z - o[1]) * ux) > e.w / 2 + 2) continue;
          const d = e.L - o[2] - t - e.halt; if (d > -1.5 && d < 45) best = Math.min(best, d);
        }
      }
      return best;
    }, rail:[], cars:[...cars], transit, trams: updateTrams, phase, kinds: K, cast: () => oneOfEach(K), add, drop, streets: () => all, again() { transit.reset(); coaches = []; fresh = true; for (const c of cars) c.e = null; }, update(dt, me, cam) {
      const player=travel[me.travel]??travel.scooter; T += dt; this.clock=T; beat(T); const t = T % 34; phase[0] = t < 14 ? 2 : t < 16 ? 1 : 0; phase[1] = t >= 17 && t < 31 ? 2 : t >= 31 && t < 33 ? 1 : 0;
      if(this.quiet){
        // Retain the kerbside fleet, tram tracks, stops and the rider shadow.
        updateTrams(me,this.rail,true);
        movingShade.begin();
        if(me.h<.3) movingShade.put(me.x,ground.height(me.x,me.z,me.gy),me.z,-me.yaw,player.width,player.length,me.h*190);
        movingShade.end();
        park(cam,cam?.position??me);
        return;
      }
      if (T > recount || fresh) { recount = T + 1; room = Math.max(4, present(all, counts, me.x, me.z, FAR)); } // quiet quarters have fewer cars than the game can drive
      if (all.length) { let out = 0; for (const c of cars) { if (c.e && Math.hypot(c.x - me.x, c.z - me.z) > FAR) c.e = null; if (c.e) out++; }
        for (const c of cars) if (!c.e) { if (out < room && start(c, me)) out++; else c.x = 1e6; } fresh = false; }
      for (const c of cars) { c.half = K[c.m].l / 2; c.w = K[c.m].w; }
      // Trams wait for what is on their track; cars and buses, moving after them, keep out of the trams.
      solids.clear();
      for (const c of cars) if (c.e && c.yaw !== null) solids.add(bodyOf(c));
      for (const c of coaches) for (let o = c; o; o = o.trailer) solids.add({ owner: c, x: o.x, y: c.y ?? 0, z: o.z, yaw: o.yaw, half: o.half, w: o.w });
      updateTrams(me,this.rail,false,solids,this.folk);
      for (const o of updateTrams.bodies) solids.add(o);
      const riding = this.cyclists?.map(c => ({ x: c.x, z: c.z, yaw: c.yaw, half: .9, w: .6 })) ?? [];
      coaches = transit.update(me,FAR,all,ground,phase,cars.filter(c => c.e).concat(riding,me.aboard ? [] : { x: me.x, y: me.gy, z: me.z, yaw: -me.yaw, half: player.length/2, w: me.yield ? Math.max(.1,player.width-1) : player.width }), this.folk, updateTrams.bodies); // one who gives way lets them squeeze past
      const folk = this.folk = [...(this.walkers ?? []), ...(this.cyclists ?? []).map(c => ({ x: c.x, z: c.z, vx: c.dx * c.v, vz: c.dz * c.v, bike: true, wide: .35 }))];
      // Only vehicles on this edge and its successor can lead this lane.
      occupied.clear();
      for (const c of cars) if (c.e) {
        const queue = occupied.get(c.e);
        if (queue) queue.push(c);
        else occupied.set(c.e,[c]);
      }
      for (const c of cars) {
        if (!c.e) continue; const L = K[c.m].l; c.n ??= next(c); let want = c.top * c.e.pace, gap = 99; const rem = c.e.L - c.s;
        if (c.e.L > 34 && !c.e.free && phase[c.e.ax] !== 2 && rem > c.e.halt - 1 && rem < c.e.halt + 42) { const line = rem - c.e.halt - L / 2; if (phase[c.e.ax] === 0 || c.v * c.v < 9 * Math.max(.3, line)) gap = Math.min(gap, line); } // at amber, whoever cannot stop calmly drives on
        const here=occupied.get(c.e)??[], stop=kerbStop(c,here,me,dt);
        c.responding=c.m==='ambulance' && T%95<32;
        if(c.responding) want*=1.24;
        if(stop){ want=Math.min(want,stop.limit); gap=Math.min(gap,stop.gap); }
        c.filter=filterLane(c,here,rem);
        if(c.filter) want=Math.min(3.2,want);
        for (const edge of [c.e,c.n]) {
          const queue = occupied.get(edge);
          if (!queue) continue;
          for (const o of queue) {
            if (o === c || o.e !== edge || nth(edge,o.lane) !== nth(edge,c.lane) && o.from !== nth(edge,c.lane)) continue;
            if(edge===c.e && (o.call?.time && !o.call.leaving || c.filter || o.filter)
              && Math.abs(o.shift-c.shift)>(c.w+o.w)/2+.13) continue;
            const distance = edge === c.e ? o.s-c.s : rem+o.s;
            if (distance > 0) gap = Math.min(gap,distance-(L+K[o.m].l)/2-1.6);
          }
        }
        for (const bus of coaches) {
          if (Math.abs((bus.y ?? c.y ?? 0) - (c.y ?? bus.y ?? 0)) > 3) continue; // on another level
          gap=Math.min(gap,busGap(c,bus,L,K[c.m].w));
          if(bus.trailer) gap=Math.min(gap,busGap(c,bus.trailer,L,K[c.m].w));
        }
        if (gap > .5 && folk.length) gap = Math.min(gap, yields(c, L, K[c.m].w, folk, dt)); // whoever stands at a red light need not look
        // A bus lane is for buses and taxis. Who came round the corner into one moves over as soon as there is room.
        if (c.e.bus >= 0 && c.k !== 'taxi' && nth(c.e, c.lane) === c.e.bus && !(c.from >= 0) && c.s > bend(c.e)) {
          const to = beside(c.e.bus, c.e.lan.length);
          if (!(occupied.get(c.e) ?? []).some(q => q !== c && q.e === c.e && (nth(c.e, q.lane) === to || q.from === to) && Math.abs(q.s - c.s) < (L + K[q.m].l) / 2 + 4)) { c.from = c.e.bus; c.shift = (c.shift ?? 0) + c.e.lan[c.e.bus] - c.e.lan[to]; c.lane += to - c.e.bus; }
        }
        // The player: see courtesy.js. Only who is close has to think about it.
        c.honk = ''; let aside = 0;
        if (Math.abs(me.x - c.x) + Math.abs(me.z - c.z) < 60 && Math.abs((c.y ?? me.y) - me.y) < 3 && c.yaw !== null && me.h < 1.3) {
          const o = off(c.e, c.lane), mine = nth(c.e, c.lane), w = K[c.m].w, them = sight(c, me, player.length, player.width);
          const bay = side => { // the nearest lane on that side, if nobody is in it or about to be
            let to = -1; c.e.lan.forEach((v, i) => { if ((v - o) * side > 1.5 && (to < 0 || (v - c.e.lan[to]) * side < 0)) to = i; });
            if (to < 0 || coaches.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 18)) return -1;
            for (const q of occupied.get(c.e) ?? []) if (q !== c && q.e === c.e && (nth(c.e, q.lane) === to || q.from === to)) {
              const d = q.s - c.s, room = (L + K[q.m].l) / 2; if (d < room + 5 && d > -room - 3 - Math.max(0, q.v - c.v) * 2.5) return -1; }
            return to;
          };
          const left = bay(-1), right = bay(1), theirs = to => to >= 0 && Math.abs(them.side - (c.e.lan[to] - o) + (c.shift ?? 0)) < w / 2 + them.wide + .3 && them.ahead > -7;
          const lights = c.e.L > 34 && !c.e.free && phase[c.e.ax] !== 2 && rem > c.e.halt - 1 && rem < c.e.halt + 30;
          const queue = (occupied.get(c.e) ?? []).some(q => q !== c && q.v < 2 && nth(c.e, q.lane) === mine && q.s - c.s > them.ahead && q.s - c.s < them.ahead + 12);
          const settled = Math.abs(c.shift ?? 0) < .8 && !(c.prev && c.s < bend(c.e)), go = mind(c, them, L, w, dt, { lights, queue, rem: rem - c.e.halt,
            room: [left < 0 ? SHY : BESIDE, right < 0 ? SHY : BESIDE], lanes: [settled && left >= 0 && !theirs(left), settled && right >= 0 && !theirs(right)] }, me.yield);
          gap = Math.min(gap, go.gap); want = Math.min(want, go.limit); c.honk = go.honk; aside = go.shift;
          if (go.turn && !stop && !c.filter) { const to = go.turn < 0 ? left : right; c.from = mine; c.shift = (c.shift ?? 0) + o - c.e.lan[to]; c.lane += to - mine; }
        }
        if (rem < 14 && c.n) { const q = c.n.p[1], p = c.n.p[0], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, al = ((q[0] - p[0]) * c.e.dx + (q[1] - p[1]) * c.e.dz) / l; if (al < .7) want = 4.2; }
        const clear = free(c, L, K[c.m].w), through = insist(c, clear < .4 && c.v < .3 && gap > 1, dt, me); // held by that alone, not by a light or a queue
        // Out of sight, a car that is stuck for good, or in the way of a tram, simply leaves. Nobody drives through anybody there.
        c.blocksTram = c.tramWaits && c.v < 1 ? (c.blocksTram ?? 0) + dt : 0; c.tramWaits = false;
        if ((through || c.blocksTram > 3) && unseen(c, me)) { c.through = c.blocksTram = 0; const q = occupied.get(c.e); q?.splice(q.indexOf(c), 1); c.e = null; c.x = 1e6; continue; }
        if (!through) gap = Math.min(gap, clear);
        want = Math.min(want, approach(gap)); const was = c.v; c.v += clamp(want - c.v, -8 * dt, 2.6 * dt);
        if (!through && clear <= Math.max(0, c.v) * dt + .02) c.v = 0; // never into another signals(c, was, dt, stop?.turn ?? (c.from >= 0 ? -Math.sign(c.shift) : bearing(c, rem)));
        stopSignals(c,stop); c.s += Math.max(0, c.v) * dt;
        if (c.s >= c.e.L) { c.call=null; c.filter=0; c.from = -1; if (c.n) { c.s -= c.e.L; c.prev = c.e; c.e = c.n; c.n = next(c); if (!occupied.has(c.e)) occupied.set(c.e,[]); occupied.get(c.e).push(c); } else { c.e = null; if (!start(c, me)) { c.x = 1e6; continue; } } }
        // a corner is one smooth curve from this street into the next, so nothing ever slides back or sideways
        let p; const rest = c.e.L - c.s, into = c.n && rest < bend(c.e), from = c.prev && c.s < bend(c.e);
        if (into) p = corner(c.e, c.n, c.lane, .5 - .5 * rest / bend(c.e)); else if (from) p = corner(c.prev, c.e, c.lane, .5 + .5 * c.s / bend(c.e)); else { const o = off(c.e, c.lane), q = [-3, -1, 1, 3].map(k => on(c.e, clamp(c.s + k, 0, c.e.L), o)); p = [0, 1, 2, 3].map(i => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4); }
        // Moving over: sideways no faster than the wheels allow, with the nose following.
        const before = c.shift ?? 0, aim = into || from ? 0 : stop?.shift ?? (c.filter || aside),
          pace = stop ? Math.min(1.7,c.v*.56) : Math.min(1.5, .25 + c.v * .22);
        c.shift = before + clamp((aim - before) * 2.2, -pace, pace) * dt;
        if (c.shift !== before && !through && c.yaw !== null) { // nor sideways into one
          const heading = Math.hypot(p[2], p[3]) || 1, at = s => ({ x: p[0] - p[3] / heading * s, z: p[1] + p[2] / heading * s, yaw: c.yaw, half: L / 2, w: K[c.m].w });
          const now = at(before), to = at(c.shift);
          if (solids.near(c.x, c.z, c.y ?? 0, 16, c, close).some(o => meets(now, to, o, .05))) c.shift = before;
        }
        if (c.from >= 0 && Math.abs(c.shift) < .7) c.from = -1;
        const run = Math.hypot(p[2], p[3]) || 1, nx = -p[3] / run, nz = p[2] / run, slip = dt > 0 && c.v > .5 ? (c.shift - before) / dt / Math.max(2, c.v) : 0;
        c.x = p[0] + nx * c.shift; c.z = p[1] + nz * c.shift; const y = Math.atan2(-(p[2] / run + nx * slip), -(p[3] / run + nz * slip)); if (c.yaw === null) c.yaw = y; const turnRate = Math.atan2(Math.sin(y-c.yaw),Math.cos(y-c.yaw))*14;
        c.yaw += turnRate*Math.min(dt,1/14);
        if (c.k !== 'moto') { // the front wheels point where the car goes, and the nose dips on the brakes
          const turnTo = c.v > .4 ? clamp(-Math.atan(L*.6*turnRate/Math.max(2,c.v)),-.6,.6) : c.steering ?? 0;
          c.steering = lerp(c.steering ?? 0,turnTo,Math.min(1,dt*7));
          c.nod = lerp(c.nod ?? 0,dt > 0 ? clamp((c.v-was)/dt*.0035,-.02,.01) : 0,Math.min(1,dt*5));
        }
        if (c.k === 'moto') {
          const bank = clamp(Math.atan(c.v*turnRate/9.81),-.37,.37);
          c.tilt = lerp(c.tilt,bank,Math.min(1,dt*6));
        }
      }
      const at = cam?.position ?? me;
      this.cars=cars.concat(coaches);
      movingShade.begin();
      move.begin(at.x, at.z);
      for (const c of this.cars) {
        if (!c.e && !c.board) continue;
        const k = K[c.m], sample = roadSurface(c);
        let y, pitch, roll = c.tilt ?? 0;
        if (c.board || c.k === 'moto') {
          const h = k.l / 2 - .5, s = Math.sin(c.yaw) * h, q = Math.cos(c.yaw) * h;
          const a = sample(c.x - s, c.z - q), b = sample(c.x + s, c.z + q);
          y = (a + b) / 2;
          pitch = Math.atan2(a - b, h * 2);
        } else {
          const modelName = k.base ?? c.m;
          ({ y, pitch, roll } = wheelGrade(sample, c.x, c.z, c.yaw, AXLE_MODELS[modelName] ?? modelName, k.w));
        }
        c.y = y;
        M.compose(V.set(c.x, y, c.z), Q.setFromEuler(E.set(pitch + (c.nod ?? 0), c.yaw, roll)), one);
        if(c.board) {
          c.board.matrix.copy(M);
          c.board.matrixWorldNeedsUpdate=true;
          c.board.visible=!c.inside && Math.hypot(c.x-at.x,c.z-at.z)<135;
        }
        if(c.trailer){
          const t=c.trailer;
          t.y=ground.height(t.x,t.z,c.y); movingShade.put(t.x,t.y,t.z,t.yaw,t.w,2*t.half,Math.hypot(t.x-at.x,t.z-at.z));
        }
        const angle=advance(c,c.rollStep??dt,k.radius);
        movingShade.put(c.x,V.y,c.z,c.yaw,k.w,k.l,Math.hypot(c.x-at.x,c.z-at.z)); if(!c.inside) move.put(c.m, k.moving, Math.hypot(c.x - at.x, c.z - at.z, (at.y ?? 0) - y), M.elements, c.c, c.flags,angle,c.bend??c.rearAngle,c.steering??0); } move.end();
      if (me.h < .3) movingShade.put(me.x,ground.height(me.x,me.z,me.gy),me.z,-me.yaw,player.width,player.length,me.h*190);
      movingShade.end(); park(cam, at);
    },
  };
}
/* ---- people, out for a walk */
export function buildPeople(scene, ground, tiles, hi) {
  const feet = contacts(scene, 1400, true), pack = dogs(scene,tiles,ground,hi), birds = pigeons(scene,tiles,ground,hi), extras=streetLife(scene,ground,tiles,hi);
  const DOGS = .26; // of all walkers, how many have one
  const PAIRS = .17; // of all walkers, how many have a friend beside them
  const N = MOBILE?.people ?? (hi ? 380 : 205), W = CROWD.list.length, crowd = new Walkers(scene, hi), [SX, SZ] = PROMENADE ?? [Infinity, Infinity]; // a city without such a place: nobody is ever near it
  const ring = (b, o) => { const n = b.length / 2, p = []; let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += b[i * 2] * b[j * 2 + 1] - b[j * 2] * b[i * 2 + 1]; } const L = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = b[j * 2] - b[i * 2], dz = b[j * 2 + 1] - b[i * 2 + 1], l = Math.hypot(dx, dz) || 1, s = Math.sign(ar), nx = dz / l * s, nz = -dx / l * s; L.push([nx, nz, nx * b[i * 2] + nz * b[i * 2 + 1] + o]); } for (let i = 0; i < n; i++) { const a = L[(i + n - 1) % n], c = L[i], d = a[0] * c[1] - a[1] * c[0]; if (Math.abs(d) > .05) p.push([(a[2] * c[1] - a[1] * c[2]) / d, (a[0] * c[2] - a[2] * c[0]) / d]); } let t = 0; const out = p.map((q, i) => { const r = [q[0], q[1], t]; const e = p[(i + 1) % p.length]; t += Math.hypot(e[0] - q[0], e[1] - q[1]); return r; }); out.L = t; return out; };
  const c = Math.SQRT1_2, w = (x, z) => [-4 + (x - z) * c + SX, 1 + (x + z) * c + SZ], site = [[-52, -40], [60, -40], [60, 52], [-52, 52]].flatMap(p => w(...p)), P = [], prom = [0, 1, 2, 3, 4].map(i => [-6, -75 - i * 95, 0, -75 - i * 95, 0, -160 - i * 95, -6, -160 - i * 95].map((v, k) => v + (k % 2 ? SZ : SX)));
  // nobody's walk leads along the roadway
  const dry = r => r.every((a, i) => { const e = r[(i + 1) % r.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]); for (let s = 0; s < l; s += 2.5) if (!ground.raised(lerp(a[0], e[0], s / l), lerp(a[1], e[1], s / l))) return false; return true; });
  // rounds over the plazas near the rider
  const acrossPlazas = me => { const l = []; for (const t of tiles.at.values()) if (t.ready && t.W.flocks?.length) for (const r of t.strolls ??= strolls(t)) if (Math.hypot(r[0] - me.x, r[1] - me.z) < 170) l.push(r); return l; };
  // up and down the ramblas near the rider
  const alongRamblas = me => { const l = []; for (const t of tiles.at.values()) if (t.ready) for (const w of t.rambles ??= t.W.walks.map(([half, r]) => Object.assign(r.map((v, i) => v + (i % 2 ? t.oz : t.ox)), { half }))) if (Math.hypot(w[0] - me.x, w[1] - me.z) < 210) l.push(w); return l; };
  const place = (q, me, far) => { q.r = null; q.jump = null; q.hunt=false; q.recoil=0; const B = tiles.blocks(me.x, me.z); if (!B.length) return; const X = me.x - SX, Z = me.z - SZ, walks = acrossPlazas(me), ramblas = alongRamblas(me); for (let t = 0; t < 12; t++) { const r = Math.random(), ramble = Math.random() < Math.min(.4, ramblas.length * .13), plaza = !ramble && Math.random() < Math.min(.3, walks.length * .06), b = ramble ? pick(ramblas, Math.random()) : plaza ? pick(walks, Math.random()) : r < .12 && Math.hypot(X, Z) < 260 ? site : r < .34 && Math.abs(X + 3) < 120 && Z < 60 && Z > -600 ? prom[(-Z / 95 | 0) + (Math.random() * 3 | 0) - 1] ?? prom[0] : pick(B, Math.random()); if (b !== site && !prom.includes(b)) { const d = Math.hypot(b[0] - me.x, b[1] - me.z); if (d > 210 || (far && d < 90)) continue; } if (ramble && P.filter(o => o !== q && o.r && o.block === b).length > 34) continue; if (plaza && P.filter(o => o !== q && o.r && o.block === b).length > 4) continue; const g = ring(b, b === site ? 1.5 + Math.random() * 5 : prom.includes(b) ? Math.random() * 3.4 : ramble ? -Math.random() * b.half * .7 : plaza ? Math.random() * 1.2 : 1 + Math.random() * 1.9); if (g.length < 3 || g.L < 5 || g.L > 900 || !dry(g) || walksRails(g)) continue; // Try several positions and prefer the largest gap along the same block.
    // Cast only solo walkers on short loops beside a hospital. Recheck
    // when a distant walker moves to a new block, never mid-stride.
    if (medic >= 0 && !q.mate && !q.dog) {
      if (q.w === medic) q.w = Math.floor(Math.random()*adults);
      if (Math.random() < .25 && hospitalRoute(g, hospitals)) q.w = medic;
    }
    q.r = g; q.block = b;
    let best = -1;
    const peers = P.filter(o=>o!==q && o.r && o.block===b);
    for(let i=0;i<5;i++){
      const u=Math.random();
      let gap=.5;
      for(const o of peers) {
        const delta=Math.abs(o.s/o.r.L-u);
        gap=Math.min(gap,delta,1-delta);
      }
      if(gap>best){ best=gap; q.s=u*g.L; }
    }
    q.hunt=false; q.yaw=null; q.v = CROWD.list[q.w].pace * (.88 + Math.random() * .24) * (Math.random() < .5 ? -1 : 1); return; } };
  // Only some bodies know how to stand and wait; the dogs of the others keep walking.
  const childrenStart = CROWD.list.filter(p => !p.child).length;
  const medic = CROWD.list.findIndex(p => p.name.startsWith('Medical_'));
  const adults = medic < 0 ? childrenStart : medic;
  const hospitals = [...listed()].filter(place => place[3] === LABEL[HOSPITAL]);
  const companion = r => childrenStart < W && r < .5 ? childrenStart + Math.floor(2*r*(W-childrenStart)) : Math.floor((r*2%1)*BODIES);
  const recast = q => CROWD.list[q.w].child ? childrenStart + Math.floor(Math.random()*(W-childrenStart)) : q.mate || q.lead ? Math.random() * BODIES | 0 : q.dog ? ownerBody(Math.random()) % adults : Math.random() * adults | 0;
  // The dog of a walker, on its leash. m is where the owner stands, pose and phase how.
  const hold = new THREE.Vector3(), find = (x, z) => pack.find(x, z), free = (x, z) => ground.raised(x, z);
  function heel(q, dt, d, at, m, pose, phase) {
    if (!q.dog || d > 90) return;
    q.dog.update(dt, q, waits(q.w) ? find : undefined, free);
    const on = pack.draw(q.dog, at, feet);
    if (on) pack.cord(q.dog, hold.copy(leftHand(q.w, pose, phase)).applyMatrix4(m), on);
  }
  const open = (x, z) => ground.raised(x, z) && !tiles.world.solid.out({ x, z }, .22);
  const restable = (x, z) => open(x, z) && !onRails(x, z, 1.8); // nobody stops to chat where a tram runs
  // Those who stand about near the rider: walkers go round them.
  // So do tables and kiosks, looked up again when the rider has moved on.
  let things = [], since = { x: 1e9, z: 0, changed: -1 };
  function furniture(me) {
    if (Math.hypot(me.x - since.x, me.z - since.z) < 8 && since.changed === tiles.world.changed) return things; since = { x: me.x, z: me.z, changed: tiles.world.changed }; things = [];
    for (const t of tiles.ready) {
      const put = (x, z, wide) => { if (Math.hypot(x + t.ox - me.x, z + t.oz - me.z) < 56) things.push({ x: x + t.ox, z: z + t.oz, wide }); };
      for (const q of t.tables) put(q[0], q[2], 1.25); for (const q of t.play) put(...q); for (const k of t.W.things.kiosk ?? []) for (const u of [-1.1, 0, 1.1]) put(...atKiosk(k, u, .2), 1.75);
    }
    return things;
  }
  const standing = [], walking = [], clear = (x, z) => open(x, z) && !standing.some(o => Math.abs(o.x - x) < .5 && Math.abs(o.z - z) < .5);
  const none = [], taken = q => (x, z) => P.some(o => o !== q && o !== q.mate && o.stop && Math.hypot(o.stop.x - x, o.stop.z - z) < .95);
  /** Now and then a walker finds a reason to stop. First a shop window is looked for, for a while. */
  function halt(q, dt, d) {
    if (q.dog || q.lead || (q.mate && !waits(q.mate.w)) || q.stop || d > 90 || q.yaw === null || !waits(q.w)) return;
    q.rest = (q.rest ?? 3 + Math.random() * 40) - dt; if (q.rest > 0 || wet.uRain.value > .25) return;
    q.hope ??= Math.random() < .75 ? 16 : 0; q.rest = .3; q.hope -= .3;
    const stop = reason(q, tiles.tile(q.x, q.z)?.panes ?? none, restable, taken(q)) ?? (q.hope <= 0 && restable(q.x, q.z) ? pause(q) : null);
    if (stop) { q.stop = stop; q.hope = undefined; }
  }
  /** One who has stopped: goes there, stays, and comes back to where the walk was left. Returns the pose. */
  function stay(q, dt, x, z, way) {
    const s = q.stop, long = CROWD.list[q.w].stride * q.h, m = q.mate;
    if (s.back) {
      if (follow(q, x, z, dt, { most: 1.2, long, slack: .14 })) { q.stop = null; q.pace = q.side = q.slip = 0; q.rest = 22 + Math.random() * 50; if (m) { m.hand = (m.x - q.x) * Math.cos(way) - (m.z - q.z) * Math.sin(way) < 0 ? -1 : 1; m.look = 1.5; m.file = false; } }
      return -1;
    }
    const talks = s.kind === 'chat' && m?.x != null, there = follow(q, s.x, s.z, dt, { most: 1.2, long, yaw: talks ? facing(m.x - q.x, m.z - q.z) : s.yaw });
    if (!there) return -1;
    if (!m || m.stands || s.kind === 'window') s.left -= dt; if (s.left < 0 || wet.uRain.value > .35) s.back = true;
    return s.kind === 'phone' ? PHONE : s.kind === 'chat' ? m?.stands ? TALK : WAIT : m?.stands && q.tone > .97 ? TALK : WAIT;
  }
  /** The friend of a walker keeps beside, or stops along. Returns the pose. */
  function along(q, dt, d) {
    const o = q.lead, s = o.stop, long = CROWD.list[q.w].stride * q.h; q.r = o.r; q.s = o.s; q.v = o.v; q.block = o.block;
    if (s) {
      if (astray(q, o.x, o.z)) Object.assign(q, { x: o.x, z: o.z, yaw: o.yaw, vx: 0, vz: 0 });
      const at = s.kind === 'chat' ? opposite(o, q, open) : (s.with ??= company(s, o, q.hand ?? 1, open) ?? opposite({ x: s.x, z: s.z }, q, open));
      q.stands = follow(q, at.x, at.z, dt, { most: 1.6, long, yaw: at.yaw });
      return q.stands ? s.kind === 'chat' && !s.back ? TALK : WAIT : -1;
    }
    q.stands = false; if (d > 60) q.look = Math.max(q.look ?? 0, .2); const at = nextTo(q, o, dt, clear); // far off, the side is not looked into
    if (astray(q, at.x, at.z)) Object.assign(q, { x: at.x, z: at.z, yaw: o.yaw, vx: o.vx ?? 0, vz: o.vz ?? 0 });
    follow(q, at.x, at.z, dt, { ux: o.vx ?? 0, uz: o.vz ?? 0, long, yaw: o.yaw }); if (d < 40) tiles.world.solid.out(q, .2);
    return -1;
  }
  // Whatever a pigeon has to look out for: the rider, walkers, dogs and cars near a flock.
  const movers = [], stir = { x: 0, z: 0, v: 0 };
  function stirring(me, zombies) {
    let n = 0; const flocks = [...birds.live.values()], put = (x, z, v) => {
      for (const f of flocks) if (Math.abs(x - f.x) < f.spread + 10 && Math.abs(z - f.z) < f.spread + 10) { const o = movers[n] ??= { ...stir }; n++; o.x = x; o.z = z; o.v = v; return; } };
    if (flocks.length) {
      if (me.h < 1.6) put(me.x, me.z, Math.abs(me.v));
      for (const q of P) if (q.r && q.x !== null) put(q.x, q.z, zombies ? 2.5 : q.stop ? 0 : Math.abs(q.v) * (q.pace ?? 1));
      for (const d of pack.all) put(d.x, d.z, d.v * 1.6);
      for (const c of tiles.world.traffic.cars) if (c.x < 1e5) put(c.x, c.z, c.v ?? 0);
      for (const c of tiles.world.cyclists?.list ?? []) put(c.x, c.z, c.v);
    }
    movers.length = n; return movers;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(); const tilt = new THREE.Matrix4(); let first = true, turn = 0, mixed = false, tracks = laid;
  return { P, pack, birds, cast: () => [crowd.one()], clearExtras(){ extras(null,null,null,true); }, T:0, zombies:false, impact(){}, again() { first = true; P.length = 0; pack.reset(); birds.reset(); }, update(dt, me, cam) { if (first) { if (!tiles.blocks(me.x, me.z).length) return; for (let i = 0; i < N; i++) { const lead = P[i - 1]?.mate === true ? P[i - 1] : null, dog = !lead && hash(i, 17) < DOGS ? pack.lead(i) : null, two = !lead && !dog && i < N - 1 && hash(i, 23) < PAIRS / (1 - DOGS), w = dog ? ownerBody(hash(i, 11)) % adults : lead ? companion(hash(i, 11)) : two ? hash(i, 11) * BODIES | 0 : hash(i, 11) * adults | 0, q = { dog, w, tone: .82 + hash(i, 12) * .3, yaw: null, ph: Math.random(), h: .95 + hash(i, 6) * .1, x: 0, z: 0, side: 0 }; if (lead) { q.lead = lead; lead.mate = q; q.x = null; q.r = null; if (q.w === lead.w) q.w = (q.w + 1) % BODIES; } else { if (two) q.mate = true; place(q, me); } P.push(q); } first = false; mixed = false; }
    // no two of the same face side by side
    const twin = q => P.some(o => o !== q && o.r && o.w === q.w && Math.abs(o.x - q.x) + Math.abs(o.z - q.z) < 16); if (!mixed && P[0].x) { mixed = true; for (const q of P) for (let k = 0; k < 6 && q.r && twin(q); k++) q.w = recast(q); }
    for (let k = 0; k < 3; k++) { turn = (turn + 1) % N; const q = P[turn]; if (q.lead) { if (q.x !== null && Math.hypot(q.x - me.x, q.z - me.z) > 45 && twin(q)) q.w = recast(q); continue; } if (!q.r || Math.hypot(q.x - me.x, q.z - me.z) > 215) { place(q, me, true); q.yaw = null; q.stop = null; q.vx = q.vz = 0; q.old = null; if (q.mate) { q.mate.x = null; q.mate.r = null; q.mate.jump = null; } } else if (Math.hypot(q.x - me.x, q.z - me.z) > 45 && twin(q)) q.w = recast(q); }
    // Rails that arrive after the walkers: whoever was sent along them gets another walk.
    if (tracks !== laid) { tracks = laid; for (const q of P) if (!q.lead && q.r && walksRails(q.r)) { q.r = null; q.stop = null; if (q.mate) { q.mate.x = null; q.mate.r = null; } } }
    const trains = tiles.world.traffic?.trams?.bodies ?? [];
    const X = Math.floor(me.x / TILE) * TILE, Z = Math.floor(me.z / TILE) * TILE; const at = cam?.position ?? me; feet.begin(); crowd.begin(X, Z); pack.begin(me);
    standing.length = walking.length = 0; if (!this.zombies) { for (const q of P) if (q.x !== null && q.yaw !== null) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 60 && (q.lead ?? q).stop) standing.push(q); else if (d < 45) walking.push(q); } standing.push(...furniture(me)); }
    P.forEach(q => { if (q.lead) q.r = q.lead.r; if (!q.r) return;
      if (this.zombies) q.jump = null;
      const hop = this.zombies || q.x === null ? undefined : dodge(q,me,dt,ground,tiles.world.solid,CROWD.list[q.w].stride*q.h);
      if (hop !== undefined) {
        const y = ground.height(q.x,q.z), d = Math.hypot(q.x-at.x,q.z-at.z);
        M.compose(V.set(q.x,y+hop,q.z),Q.setFromAxisAngle(Y,q.yaw),S.setScalar(q.h));
        const age=q.jump.age;
        const pose=age<.93 ? DODGE : -1;
        const phase=pose===DODGE ? Math.min(1,age/.65)*(CROWD.frames-1)/CROWD.frames : q.ph;
        feet.put(q.x,y,q.z,q.yaw,.5,.92,d);
        crowd.put(q.w,d,M.elements,phase,q.tone,pose,fade(q,pose,phase,dt));
        heel(q,dt,d,at,M,pose,phase);
        return;
      }
      if (this.zombies && q.w !== medic && q.yaw!==null && chase(q,me,dt,tiles.world.solid,this.impact)) {
        const y=ground.height(q.x,q.z), d=Math.hypot(q.x-at.x,q.z-at.z);
        Q.setFromAxisAngle(Y,q.yaw);
        M.compose(V.set(q.x,y+q.lift,q.z),Q,S.setScalar(q.h));
        M.multiply(tilt.makeRotationX(q.recoil ? .48 : -.24));
        feet.put(q.x,y,q.z,q.yaw,.5,.92,d);
        crowd.put(q.w,d,M.elements,q.ph,-q.tone);
        return;
      }
      if (this.zombies && q.x === null) { const o = q.lead; Object.assign(q, { x: o.x, z: o.z, yaw: o.yaw, s: (o.s + 1.2) % o.r.L, v: o.v, block: o.block }); }
      let pose = -1, still = false; const near = q.x === null ? 1e3 : Math.hypot(q.x-me.x,q.z-me.z);
      if (q.lead && !this.zombies) pose = along(q,dt,near);
      else {
        if (!this.zombies) halt(q,dt,near);
        const m = q.mate, behind = m && m.x !== null && !q.stop ? (q.x-m.x)*-Math.sin(q.yaw)+(q.z-m.z)*-Math.cos(q.yaw) : 0; // wait for the friend
        if (!q.stop || this.zombies) {
          q.pace = lerp(q.pace ?? 1,!this.zombies && q.dog?.holds ? 0 : walkingPace(q,me)*(behind > 1.5 ? .35 : 1),Math.min(1,dt*(q.mate ? 4 : 8)));
          let stride = q.v*dt*q.pace;
          // Whoever is about to cross waits at the edge for the tram.
          if (trains.length && !this.zombies && q.x !== null) {
            const f = Math.sign(q.v), ux = -Math.sin(q.yaw ?? 0), uz = -Math.cos(q.yaw ?? 0);
            if (f && tramDanger(trains, q.x + ux * 1.1, q.z + uz * 1.1) && !tramDanger(trains, q.x, q.z)) stride = 0;
          }
          q.s = (q.s + stride + q.r.L) % q.r.L; q.ph = (q.ph + Math.abs(stride) / (CROWD.list[q.w].stride * q.h)) % 1;
        }
        const r = q.r; let k = r.length - 1; while (k > 0 && r[k][2] > q.s) k--;
        const a = r[k], b = r[(k + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (q.s - a[2]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; let x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        if (q.stop && !this.zombies) pose = stay(q,dt,x,z,Math.atan2(-dx * Math.sign(q.v), -dz * Math.sign(q.v)));
        else {
          const ex = x - me.x, ez = z - me.z, d = Math.hypot(ex, ez); q.side = lerp(q.side, d < 2.6 ? (2.6 - d) : 0, Math.min(1, dt * 7));
          if (d > .01) { const sx = x+ex/d*q.side, sz = z+ez/d*q.side; if (q.side > .001 && ground.raised(sx,sz)) { x=sx; z=sz; } }
          const f = Math.sign(q.v), slip = d < 60 && standing.length ? round(x,z,dx*f,dz*f,standing,open) || (d < 45 && q.yaw !== null ? round(x,z,dx*f,dz*f,meeting(q,walking),open,.5) : 0) : 0; q.slip = (q.slip ?? 0) + (slip-(q.slip ?? 0))*Math.min(1,dt*3.2);
          if (Math.abs(q.slip) > .01) { x -= dz*f*q.slip; z += dx*f*q.slip; }
          const yaw = Math.atan2(-dx * f, -dz * f), go = q.v*q.pace;
          q.vx = dx*go; q.vz = dz*go; q.x = x; q.z = z;
          if (q.yaw === null) q.yaw = yaw; q.yaw += Math.atan2(Math.sin(yaw - q.yaw), Math.cos(yaw - q.yaw)) * Math.min(1, dt * 5);
          still = q.dog && !this.zombies && waits(q.w) && q.pace < .07; if (still) pose = WAIT;
        }
      }
      const {x,z} = q, y = ground.height(x, z), d = Math.hypot(x-me.x,z-me.z), away = Math.hypot(x - at.x, z - at.z, (at.y ?? y) - y);
      M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, q.yaw), S.setScalar(q.h)); feet.put(x,y,z,q.yaw,.5,.92,d);
      const o = q.lead ?? q, phase = pose < 0 ? q.ph : pose === TALK ? this.T * .13 + o.tone * 9 + (q.lead ? .5 : 0) : this.T * .13 + q.tone * 9;
      crowd.put(q.w, away, M.elements, phase, this.zombies ? -q.tone : q.tone, pose, fade(q,pose,phase,dt)); if (!this.zombies) heel(q, dt, away, at, M, pose, phase); });
    this.T += dt; extras(me,crowd,feet,this.zombies,person=>pack.parks(dt,me,at,feet,person)); pack.end(); birds.update(dt,me,stirring(me,this.zombies),feet,at); crowd.end(); feet.end(); } };
}
