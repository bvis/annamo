import { THREE, canvas } from '../shared/util.js';
import { BUS_BADGES } from '#city/scenery';
import { paints } from '../transit/operators.js';
/* What buses wear on their sides. A city draws it by the paint of the bus, BUS_BADGES in its scenery.js; a paint it leaves out stays bare. */
const WIDE = 512, HIGH = 128, vec = c => `vec3(${c.map(v => v.toFixed(4)).join()})`;
/** The hue of a paint, however light or dark the spot is. */
const hue = color => { const c = new THREE.Color(color).toArray(), most = Math.max(...c, .001); return c.map(v => v / most); };

let atlas;
/** One row for each badge, with transparent gutters for mip filtering. */
export function badgeAtlas(badges = Object.values(BUS_BADGES)) {
  if (atlas) return atlas;
  const c = canvas(WIDE, HIGH * Math.max(1, badges.length)), ctx = c.getContext('2d');
  badges.forEach((b, row) => { ctx.save(); ctx.translate(0, row * HIGH); b.draw(ctx); ctx.restore(); });
  return atlas = new THREE.CanvasTexture(c);
}
/** For the fragment shader of buses, after the paint is in diffuseColor. The badge is that of the paint nearest in hue. Needs vP, vM and uOperator. */
export function badgeGLSL(badges = BUS_BADGES, all = paints()) {
  const rows = Object.keys(badges), known = [...new Set([...rows, ...all])];
  if (!rows.length) return '';
  return `
  if(abs(vP.x)>1.15 && vM.x>.5 && vP.y<1.22){
    vec3 hue=diffuseColor.rgb/max(.001,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
    float least=9., off, width=0.; int row=-1;
    ${known.map(p => `off=distance(hue,${vec(hue(p))}); if(off<least){ least=off; row=${rows.indexOf(p)}; }`).join('\n    ')}
    ${rows.map((p, i) => `if(row==${i}){ width=${badges[p].width.toFixed(2)}; ${badges[p].coat ?? ''} }`).join('\n    ')}
    if(row>=0){
      vec2 badge=vec2(.5-sign(vP.x)*(vP.z+1.79)/width,(vP.y-.56)/.455);
      if(all(lessThan(abs(badge-.5),vec2(.5)))){
        badge.y=(badge.y+${(rows.length - 1).toFixed(1)}-float(row))/${rows.length.toFixed(1)};
        vec4 mark=texture2D(uOperator,badge);
        diffuseColor.rgb=mix(diffuseColor.rgb,mark.rgb,mark.a);
      }
    }
  }`;
}
