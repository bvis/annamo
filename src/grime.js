import { canvas, hash } from './util.js';
import { tex } from './textures.js';
import { GRIT } from '#city/facts';
/* Dirt, decay and rubbish. How worn a place is, from 0 to 1, comes from the city's
   GRIT: a level for everywhere and circles (x, z, radius, level) that differ. All
   the tags, posters and packaging are drawn here. */
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function gritAt(x, z) {
  return GRIT.places.reduce((g, [X, Z, r, l]) => g + (l - g) * (1 - step(r * .7, r * 1.3, Math.hypot(x - X, z - Z))), GRIT.base);
}
const f = v => v.toFixed(3);
export const gritGLSL = `float grit(vec2 w){ float g=${f(GRIT.base)}; ${GRIT.places.map(([x, z, r, l]) =>
  `g=mix(g,${f(l)},1.-smoothstep(${f(r * .7)},${f(r * 1.3)},distance(w,vec2(${f(x)},${f(z)}))));`).join(' ')} return g; }\n`;

// Eight scrawls in two rows, and under them four walls' worth of torn posters.
let sheet;
export function wallSheet() {
  if (sheet) return sheet;
  const c = canvas(1024, 768), g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const inks = ['#141416', '#141416', '#e8e6df', '#1d3f8f', '#8d1f22', '#141416', '#c9c9c9', '#14563c'];
  for (let k = 0; k < 8; k++) {
    // invented letters: each a few strokes of its own, leaning together, some underlined or crowned
    const letters = 3 + Math.floor(hash(k, 41) * 3), w = 200 / letters, r = (i, n) => hash(k * 17 + i, n, 43);
    g.save(); g.translate((k % 4) * 256 + 28, (k >> 2) * 256 + 165); g.rotate(-.04 - .14 * hash(k, 3)); g.transform(1, 0, -.15 - .3 * hash(k, 44), 1, 0, 0);
    const draw = (width, ink) => {
      g.strokeStyle = ink; g.lineWidth = width;
      for (let i = 0; i < letters; i++) {
        const x = i * w, h = 62 + 55 * r(i, 0);
        g.beginPath(); g.moveTo(x + w * .5 * r(i, 1), -h * r(i, 2) * .3);
        for (let n = 0; n < 3; n++) {
          const X = x + w * (1.15 * r(i, 3 + n * 4) - .05), Y = -h * ((n + i) % 2 ? .05 + .25 * r(i, 4 + n * 4) : .65 + .35 * r(i, 4 + n * 4));
          if (r(i, 5 + n * 4) < .5) g.lineTo(X, Y); else g.quadraticCurveTo(x + w * 1.3 * r(i, 6 + n * 4), -h * 1.2 * r(i, 7 + n * 4), X, Y);
        }
        g.stroke();
      }
    };
    if (k === 2 || k === 5) draw(17, '#141416');
    draw(6 + 4 * hash(k, 1), inks[k]);
    g.lineWidth = 4; g.beginPath();
    if (hash(k, 45) < .6) { g.moveTo(-6, 26); g.quadraticCurveTo(90, 8 + 14 * hash(k, 46), 205, 18); }
    else { g.moveTo(60, -125); for (let n = 1; n < 6; n++) g.lineTo(60 + n * 16, -125 - (n % 2) * 16); }
    g.stroke(); g.restore();
  }
  const words = ['FESTA', 'CIRC', 'ES LLOGA', 'BALL', 'VEÏNS', 'CONCERT', 'MERCAT', 'TEATRE'], papers = ['#d8d0b8', '#b9483a', '#d9d7d0', '#d6b23c', '#3f6d84'];
  for (let k = 0; k < 4; k++) for (let n = 0; n < 3; n++) {
    if (n === 2 && hash(k, 31) < .5) continue;
    const w = 66 + hash(k, n, 1) * 16, h = 110 + hash(k, n, 2) * 50, x = k * 256 + 8 + n * 82, y = 512 + 20 + hash(k, n, 3) * 60, paper = papers[Math.floor(hash(k, n, 4) * papers.length)];
    g.save(); g.beginPath();
    for (let i = 0; i <= 10; i++) g.lineTo(x + w * i / 10, y + hash(k, n * 40 + i) * 9);
    for (let i = 10; i >= 0; i--) g.lineTo(x + w * i / 10, y + h - hash(k, n * 40 + i, 7) * (i % 5 < 2 ? 42 : 12));
    g.closePath(); g.clip(); g.fillStyle = paper; g.fillRect(x, y, w, h);
    g.fillStyle = paper === '#d8d0b8' || paper === '#d9d7d0' || paper === '#d6b23c' ? '#27232a' : '#f0e9d8';
    g.textAlign = 'center'; g.font = 'bold 19px sans-serif'; g.fillText(words[(k * 3 + n) % words.length], x + w / 2, y + 30, w - 8);
    g.globalAlpha = .7; g.beginPath(); g.arc(x + w / 2, y + 62, 14 + 10 * hash(k, n, 8), 0, 7); g.fill();
    for (let i = 0; i < 4; i++) g.fillRect(x + 8, y + 90 + i * 9, (w - 16) * (.5 + .5 * hash(k, n, i + 9)), 3);
    g.restore();
  }
  sheet = tex(c, { rep: false }); return sheet;
}

/** For the house fronts. Needs h2, n2, fW, vP, vN, vL, vV and fM; the unit's grit is in vColor.a.
    Darkens the wall in place and leaves in `mark` what is painted or pasted on it. */
export const wallGLSL = `
  mark=vec4(0.);
  if(abs(vN.y)<.2){ vec2 m=fW*2.6; float g=vColor.a, near=1.-smoothstep(55.,90.,length(vV)); bool glassy=fM.b<.17; float wallish=smoothstep(.3,.6,fM.a);
    if(!glassy){
      float top=.3+g*(.45+.7*n2(vec2(m.x*.8,3.))+.25*n2(m*4.));
      float damp=1.-smoothstep(top-.14,top+.06,vP.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.64,.56),damp*g);
      diffuseColor.rgb*=1.-.35*g*damp*(1.-smoothstep(0.,.45,vP.y))*n2(m*7.);
      float run=smoothstep(.55,.85,n2(vec2(m.x*7.,m.y*.35)))*smoothstep(.35,.7,n2(m*.45+9.));
      diffuseColor.rgb*=1.-.34*g*run*mix(1.,.4,smoothstep(4.,8.,vP.y));
      // plaster fallen away, low down and only where it is rough
      float p=n2(m*.55+31.)+.22*n2(m*3.)+.1*n2(m*11.), edge=1.06-.16*g;
      float bare=wallish*smoothstep(.55,.75,g)*(1.-smoothstep(4.,7.,vP.y))*(vS>.5&&vS<1.5?0.:1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.27,.21)*(.75+.5*n2(m*14.)),smoothstep(edge,edge+.02,p)*bare);
      diffuseColor.rgb*=1.-.4*smoothstep(edge-.015,edge,p)*(1.-smoothstep(edge,edge+.02,p))*bare;
    }
    if(vP.y>.25 && vP.y<2.45 && near>0.){
      vec2 cell=vec2(m.x/1.9,(vP.y-.25)/2.2); vec2 id=vec2(floor(cell.x),vL.z); float h=h2(id+.37);
      vec2 u=(fract(cell)-vec2(.05+.1*h2(id+2.),.1+.2*h2(id+4.)))/vec2(.85,.55);
      if(h<.75*g*g && u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float k=floor(h2(id+8.)*8.);
        vec4 t=texture2D(uMarks,(vec2(mod(k,4.),2.-floor(k/4.))+u)*vec2(.25,1./3.));
        mark=vec4(t.rgb,t.a*.92*near);
      }
      // posters go on bare wall only, never across a door or a frame
      vec2 q=vec2(m.x/1.5,(vP.y-.75)/1.5); vec2 pid=vec2(floor(q.x),vL.z+.5);
      if(!glassy && fM.a>.7 && q.y>0.&&q.y<1. && h2(pid+19.)<.22*g*g){ float k=floor(h2(pid+23.)*4.);
        vec4 t=texture2D(uMarks,vec2((k+fract(q.x))*.25,q.y/3.));
        mark=mix(mark,vec4(t.rgb*(.62+.2*n2(m*9.)),1.),t.a*near);
      }
      if(!glassy) diffuseColor.rgb=mix(diffuseColor.rgb,mark.rgb,mark.a);
    }
  }`;

/** For pavements: gum, old stains and cigarette ends. Needs n2, vW, pvFade and c. */
export const paveGLSL = `
  { float g=grit(vW); vec2 a=vW*6.5, ai=floor(a); float h=h2(ai+.71);
    vec2 o=fract(a)-.5-(vec2(h2(ai+3.),h2(ai+5.))-.5)*.5;
    float gum=h<.07*g*(.3+2.*n2(vW*.23))?1.-smoothstep(.1,.19+.1*h2(ai+9.),length(o)):0.;
    c=mix(c,c*vec3(.5,.49,.47),gum*pvFade);
    float st=n2(vW*.6+3.)*.65+n2(vW*2.4)*.35; c*=mix(vec3(1.),vec3(.66,.61,.53),smoothstep(.57,.8,st)*g);
    c*=1.-.2*g*smoothstep(.4,.8,n2(vW*.17+17.));
    vec2 b=vW*11., bi=floor(b); float k=h2(bi+41.);
    if(k<.004*g){ vec2 p=fract(b)-.5; float t=h2(bi)*6.28; p=mat2(cos(t),-sin(t),sin(t),cos(t))*p;
      c=mix(c,p.x>.18?vec3(.42,.24,.1):vec3(.55,.53,.48),step(abs(p.x),.4)*step(abs(p.y),.085)*pvFade); }
  }`;

/** Grime on street furniture: splashed at the foot, rust in spots, stickers on poles. */
export function scuff(material) {
  const was = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (q, r) => {
    was.call(material, q, r);
    q.vertexShader = 'varying vec3 gO; varying vec2 gW;\n' + q.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 p=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gW=(modelMatrix*p).xz; gO=position; }`);
    q.fragmentShader = `varying vec3 gO; varying vec2 gW;
      float gH(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float gN(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(gH(i),gH(i+vec3(1,0,0)),f.x),mix(gH(i+vec3(0,1,0)),gH(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(gH(i+vec3(0,0,1)),gH(i+vec3(1,0,1)),f.x),mix(gH(i+vec3(0,1,1)),gH(i+vec3(1,1,1)),f.x),f.y),f.z); }
      ${gritGLSL}` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float g=grit(gW); vec3 at=gO+vec3(gW.x,0.,gW.y)*.37;
        diffuseColor.rgb*=1.-.45*g*(1.-smoothstep(.05,.55,gO.y))*(.4+.6*gN(gO*13.));
        diffuseColor.rgb*=1.-.22*g*smoothstep(.45,.8,gN(at*vec3(9.,2.,9.)));
        float rust=smoothstep(.77-.08*g,.86-.08*g,gN(at*17.)*.65+gN(at*49.)*.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.065,.025),rust*g);
        if(length(gO.xz)<.13 && gO.y>.45 && gO.y<1.75){
          vec3 id=vec3(floor(atan(gO.x,gO.z)*1.9),floor(gO.y*9.),floor(dot(gW,vec2(.7,1.3))));
          float h=gH(id); if(h<.16*g){ vec2 u=vec2(fract(atan(gO.x,gO.z)*1.9),fract(gO.y*9.));
            float in_=step(.1,u.x)*step(u.x,.85)*step(.15,u.y)*step(u.y,.8);
            vec3 paper=h<.05*g?vec3(.75):h<.09*g?vec3(.6,.08,.05):h<.12*g?vec3(.8,.6,.05):vec3(.05,.2,.5);
            diffuseColor.rgb=mix(diffuseColor.rgb,paper*(.6+.4*gN(gO*90.)),in_); } }
      }`);
  };
  material.customProgramCacheKey = () => key() + '-scuffed';
  return material;
}
