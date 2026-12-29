import {hash} from '../shared/hash.js';
const MIX = {
  taxi:[['taxi',1]],
  hatch:[['alto',.30],['quatre',.03],['estate',.25],['coupe',.11],['fiat5',.25],['deux',.06]],
  suv:[['q3',.48],['tesla',.34],['touring',.18]],
  van:[['van',.18],['highVan',.12],['shuttle',.1],['chiller',.08],['kombi',.18],['service',.23],['camper',.11]],
  moto: [['parked',.32],['roadsterParked',.16],['vrxParked',.23],['courierParked',.16],['adventureParked',.13]] };
export const model = (k, r) => { for (const [n, p] of MIX[k] ?? [[k, 1]]) if ((r -= p) < 0) return n; return MIX[k]?.[0][0] ?? k; };

// Local grade over four terrain cells. A level road on a hillside counts too.
export function hilly(height,x,z) {
  return Math.hypot(height(x+32,z)-height(x-32,z),height(x,z+32)-height(x,z-32)) >= 64*.06;
}

// Only some of the larger bays and traffic slots get an SUV.
function carKind(k,roll,hill) {
  return k==='suv' && roll >= (hill ? .65 : .05) ? 'hatch' : k;
}
export function parkedModel(k,r,x,z,height) {
  const kind=carKind(k,hash(x*10,z*10,6),k==='suv' && hilly(height,x,z));
  return model(kind,r);
}

const riders={roadsterParked:'roadster',parked:'moto',vrxParked:'vrx',courierParked:'courier',adventureParked:'adventure'};
export function movingModel(i,hill=false) {
  // Fixed places in the traffic pool, so that some are always about: a patrol in every 40 cars, an ambulance in every 60.
  if(i%40===6) return ['hatch','guardia'];
  if(i%60===21) return ['van','ambulance'];
  const r=hash(i,1);
  const k=carKind(r<.17?'taxi':r<.52?'hatch':r<.66?'suv':r<.77?'van':'moto',hash(i,14),hill);
  const n=model(k,hash(i,136));
  return [k,k==='moto'?riders[n]:n];
}
