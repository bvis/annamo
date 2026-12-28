import {hash} from '../shared/hash.js';
const MIX = {
  taxi:[['taxi',1]],
  hatch:[['alto',.22],['quatre',.03],['estate',.17],['coupe',.11],['fiat5',.17],['q3',.12],['tesla',.12],['deux',.06]],
  suv:[['q3',.48],['tesla',.34],['touring',.18]],
  van:[['van',.18],['highVan',.12],['shuttle',.1],['chiller',.08],['kombi',.18],['service',.23],['camper',.11]],
  moto: [['parked',.32],['roadsterParked',.16],['vrxParked',.23],['courierParked',.16],['adventureParked',.13]] };
export const model = (k, r) => { for (const [n, p] of MIX[k] ?? [[k, 1]]) if ((r -= p) < 0) return n; return MIX[k]?.[0][0] ?? k; };

const riders={roadsterParked:'roadster',parked:'moto',vrxParked:'vrx',courierParked:'courier',adventureParked:'adventure'};
export function movingModel(i) {
  // Fixed places in the traffic pool, so that some are always about: a patrol in every 40 cars, an ambulance in every 60.
  if(i%40===6) return ['hatch','guardia'];
  if(i%60===21) return ['van','ambulance'];
  const r=hash(i,1);
  const k=r<.17?'taxi':r<.52?'hatch':r<.66?'suv':r<.77?'van':'moto';
  const n=model(k,hash(i,136));
  return [k,k==='moto'?riders[n]:n];
}
