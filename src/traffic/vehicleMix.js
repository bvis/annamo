import {hash} from '../shared/hash.js';
const MIX = {
  taxi:[['taxi',1]],
  // Mostly the everyday shapes; the old timers are a treat.
  hatch:[['coupe',.05],['city',.2],['saloon',.18],['wagon',.14],['estate',.14],['mpv',.1],['alto',.09],['fiat5',.07],['deux',.02],['quatre',.01]],
  // Defender, Jimny and the Defender with a roof rack, whatever their slots are called
  offroad:[['q3',.48],['tesla',.34],['touring',.18]],
  van:[['van',.18],['highVan',.12],['shuttle',.1],['chiller',.08],['kombi',.18],['service',.23],['camper',.11]],
  moto: [['parked',.32],['roadsterParked',.16],['vrxParked',.23],['courierParked',.16],['adventureParked',.13]] };
const pickFrom = (k, r) => { for (const [n, p] of MIX[k] ?? [[k, 1]]) if ((r -= p) < 0) return n; return MIX[k]?.[0][0] ?? k; };

/** How hilly the streets about a place are, 0 to 1: the mean slope from it to eight points 150 m away, from 2.5% to 8%. */
export function hilliness(H, x, z) {
  let sum = 0; const y = H(x, z);
  for (let i = 0; i < 8; i++) sum += Math.abs(H(x + 150 * Math.cos(i * Math.PI / 4), z + 150 * Math.sin(i * Math.PI / 4)) - y);
  return Math.min(1, Math.max(0, (sum / 8 / 150 - .025) / .055));
}
/** A car's model. 4WDs are rare on the flat (3 in 100) and common up in the hills (3 in 10). */
export function model(k, r, hilly = 0) {
  if (k !== 'hatch' && k !== 'suv') return pickFrom(k, r);
  const share = .03 + .27 * hilly;
  return r < share ? pickFrom('offroad', r / share) : pickFrom('hatch', (r - share) / (1 - share));
}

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
