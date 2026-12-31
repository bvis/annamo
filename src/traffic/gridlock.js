/* Vehicles that wait for each other in a ring would wait for ever. Each one that stands notes whom it waits for in `by`;
   where those notes lead back to the start, one of the ring is let go. No graphics here, so tests can read it. */

export const RING=1.5, GO=3; // seconds a ring has to last, and seconds the one let go may pass through

/** The ring that waiting from `c` leads into, or null where it ends with someone who is not waiting for a vehicle. */
export function ring(c,seen=new Set()) {
  const path=[];
  for(let a=c; a; a=a.by) {
    const i=path.indexOf(a);
    if(i>=0) return path.slice(i);
    if(seen.has(a)) return null;
    seen.add(a); path.push(a);
  }
  return null;
}

/** Lets one go in every ring that has lasted. `touching` marks a vehicle that another's body holds rather than the one in
    front in its lane: it is the one to move, so that nobody drives through the queue ahead. */
export function unlock(vehicles,dt) {
  const seen=new Set();
  for(const c of vehicles) if(c.unlock>0) c.unlock-=dt;
  for(const c of vehicles) {
    const r=ring(c,seen);
    if(!r || r.some(o=>o.unlock>0)) continue;
    const first=r.find(o=>o.touching) ?? r[0];
    first.locked=(first.locked??0)+dt;
    if(first.locked>=RING) { first.unlock=GO; first.locked=0; }
  }
}
