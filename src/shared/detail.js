import { STORE } from '#city/facts';
// Pick once at startup. Rotation must not rebuild the city or change its population.
const kept = () => { try { return JSON.parse(localStorage.getItem(STORE + 'q')); } catch { return null; } };
export function pickDetail(asked,stored,touch=false){
  return [asked,stored].find(q=>['high','low','mobile'].includes(q)) ?? (touch?'mobile':'high');
}
export function budget(width,height,cores,memory){
  const small=Math.min(width,height)<=360 || cores<=4 || memory<=4;
  return small
    ? {share:.66,cars:16,people:35,shadow:768,near:215,reach:.54}
    : {share:.70,cars:30,people:70,shadow:896,near:260,reach:.62};
}
const touch=globalThis.matchMedia?.('(pointer: coarse)').matches;
export const DETAIL=pickDetail(new URLSearchParams(globalThis.location?.search).get('q'),kept(),touch);
export const MOBILE=DETAIL==='mobile' ? budget(innerWidth,innerHeight,navigator.hardwareConcurrency,navigator.deviceMemory) : null;

// On a computer the picture may soften only as far as one dot for each dot of
// the page, so that nothing turns blurry. A screen that has no dots to spare
// gives up 15% at most.
export const floorScale = dpr => Math.min(.85, 1/Math.min(dpr||1,1.5));

export function pictureSize(w,h,dpr,adaptive,profile,dots=1){
  const ratio=Math.min(dpr||1,1.5);
  if(!profile) return {ratio:ratio*Math.max(floorScale(dpr),adaptive)*dots,scale:1};
  return {ratio:Math.min(ratio,Math.sqrt(1300000/(w*h))),scale:profile.share*Math.max(.75,adaptive)*dots};
}

// A surface in the sun must be looked up a little more than one dot of the
// shadow map off itself. Any closer it shades itself in a fine weave, which
// crawls over whatever moves.
export const clearance = (radius, size) => 1.3 * 2 * radius / size;
