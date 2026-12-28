import {BUSES} from '#city/facts';
import { clamp, wrap } from '../shared/numbers.js';
// Service snapshot provides the route but no vehicle assignment. Use long
// buses on selected cross-city corridors as a visual approximation.
export const isLongBus=r=>BUSES.long(r.op,r.number);

export const hinge=3.535;
export const rearAxle=8.58-hinge;
export const tailHalf=(12-hinge)/2;

// The front section tows the rear axle at a fixed distance from the hitch.
// No route history is needed, even after a timetable reset.
export function followHitch(c,reset){
  const x=c.x+hinge*Math.sin(c.yaw), z=c.z+hinge*Math.cos(c.yaw);
  const t=c.trailer??={k:'bus',m:'bus',half:tailHalf,w:2.55};
  const angle=reset||t.yaw==null?0:Math.atan2(t.ax-x,t.az-z)-c.yaw;
  c.bend=clamp(wrap(angle),-.82,.82);
  t.yaw=c.yaw+c.bend;
  const s=Math.sin(t.yaw),q=Math.cos(t.yaw);
  t.ax=x+s*rearAxle; t.az=z+q*rearAxle;
  t.x=x+s*tailHalf; t.z=z+q*tailHalf;
  t.v=c.v;
}
