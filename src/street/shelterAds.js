import { hash } from '../shared/hash.js';

// Same order as the two 5 × 3 sheets in shelterAds.webp, top to bottom.
// The slight inset keeps adjacent campaigns out of the filtered edges.
export function shelterFaces(stops, ox, oz) {
  const faces = [];
  for (const [x,y,z,yaw] of stops) {
    const a = Math.round((ox+x)*10), b = Math.round((oz+z)*10);
    const first = Math.floor(hash(a,b,183)*30);
    const second = (first+1+Math.floor(hash(a,b,184)*29))%30;
    for (const side of [-1,1]) {
      const id = side < 0 ? first : second;
      const u = id%5, v = 5-Math.floor(id/5);
      const offset = -1.83 + side*.062;
      faces.push([x+offset*Math.cos(yaw),y+1.26,z-offset*Math.sin(yaw),
        yaw+side*Math.PI/2,1.14,1.92,
        (u+.015)/5,(v+.01)/6,(u+.985)/5,(v+.99)/6]);
    }
  }
  return faces;
}
