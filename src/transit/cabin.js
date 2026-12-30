import { reflects, through, VEHICLE_SHINE, VEHICLE_TINT } from '../render/glass.js';
// One virtual cabin shared by every pane. All coordinates are bus-local metres.
const cabinGLSL = `
varying vec3 vCabRay;
varying float vLoad;
// Intersect a camera-facing cutout at each occupant's fixed cabin location.
// Test against the closest cabin furnishing so seat backs hide torsos.
void riders(vec3 p, vec3 d, inout float nearest, inout vec3 col) {
  vec2 forward = normalize(d.xz+vec2(.00001));
  vec2 across = vec2(forward.y,-forward.x);
  float horizontal = max(.001,length(d.xz));
  for(int i=0;i<14;i++){
    bool driver=i==0, standing=i>10;
    float k=float(i);
    float seed=fract(vLoad+k*.618);
    if(i>2 && i!=11 && seed<.26) continue;
    vec2 center=vec2(mod(k,2.)<.5 ? .87 : -.87, (floor((k-1.)*.5)-2.)*1.68-.24);
    if(standing) center=vec2(i==12 ? -.23 : .23,(k-12.)*1.68+.17);
    #ifdef TRAM
      if(driver && section!=0.) continue;
      if(driver) center=vec2(0.,-2.37);
      else if(center.y>ends.y-.35 || center.y<.35-ends.x || ((section==0. || section==4.) && center.y< -1.6)) continue;
    #else
      #ifdef ARTICULATED
        if(driver && vP.z>3.535) continue;
      #endif
      if(driver) center=vec2(-.76,-5.22);
    #endif
    vec2 offset=center-p.xz;
    float t=dot(offset,forward)/horizontal;
    float u=-dot(offset,across);
    if(t<=0. || t>=nearest || abs(u)>.27) continue;
    float y=p.y+d.y*t-(driver ? 1.80 : (standing ? 2.035 : 1.62)+seed*.13);
    if(y>.19 || y<-.79) continue;
    vec3 skin=mix(vec3(.18,.085,.045),vec3(.69,.41,.26),fract(seed*3.6));
    vec3 coat=driver ? vec3(.047,.105,.18) : mix(vec3(.027,.047,.067),
      seed>.6 ? vec3(.37,.105,.052) : vec3(.09,.24,.31),fract(seed*4.3));
    vec2 head=vec2(u/.112,y/.146);
    float profile=dot(head,head);
    if(profile<1.) {
      float face=driver ? forward.y : forward.y*.7+.25;
      col=(y>.068+u*.16 || face<-.24 || abs(u)>.096) ?
        mix(vec3(.03,.022,.017),vec3(.23,.144,.069),seed*seed) : skin*(.76+u*1.6);
      if(face>.65 && abs(y-.012)<.012 && abs(abs(u)-.042)<.019) col*=.32;
    } else if(abs(u)<.063 && y<0. && y>-.19) col=skin*.65;
    else if(y<-.155 && abs(u)<.234*smoothstep(.155,.246,-y)+.06*(1.-smoothstep(.155,.246,-y))) {
      col=coat*(.68+.32*smoothstep(.18,.32,-y))*(1.-abs(u)*1.8);
      if(driver && abs(u)<.063 && y>-.28) col=vec3(.48,.57,.65);
    } else continue;
    nearest=t;
  }
}
vec3 cabin(vec3 p, vec3 d) {
  #ifdef TRAM
    vec2 depth=ends; // toward the front, toward the back
  #else
    #ifdef ARTICULATED
      bool trailer=vP.z>3.535;
      vec2 depth=trailer?vec2(4.26):vec2(6.32,3.54);
      if(trailer) p.z-=7.76;
    #else
      vec2 depth=vec2(6.32);
    #endif
  #endif
  vec3 invD = mix(vec3(-1.),vec3(1.),step(vec3(0.),d))/max(abs(d),vec3(.0001));
  vec3 bounds = mix(vec3(-1.35,.42,-depth.x),vec3(1.35,2.89,depth.y),step(vec3(0.),d));
  vec3 t = (bounds-p)*invD;
  float endT = min(t.x,min(t.y,t.z));
  vec3 h = p+d*endT;
  vec3 col = vec3(.12,.15,.16);
  if(endT == t.y) {
    if(d.y > 0.) {
      col = vec3(.22,.235,.22);
      if(abs(abs(h.x)-.72)<.066 && abs(fract(h.z*.5)-.5)<.46) col=vec3(.95,.91,.74);
    } else col = vec3(.055,.067,.071);
  } else if(h.y>1.41 && h.y<2.66 && (endT==t.z || abs(fract(h.z/1.405)-.5)<.46)) {
    col = mix(vec3(.13,.21,.23),vec3(.43,.56,.63),h.y-1.41);
  }
  // Closest seat back in the repeated rows, with a clear aisle and door wells.
  float z = (floor(p.z/.84)+step(0.,d.z))*.84;
  float seatT = (z-p.z)*invD.z;
  vec3 seat = p+seatT*d;
  float edge = abs(abs(seat.x)-.83);
  if(seatT>0. && seatT<endT && abs(z)<5.2 && edge<.39 && seat.y>.71 &&
     seat.y<1.68-.14*smoothstep(.30,.39,edge) && !(seat.x>0. && (abs(z)<.7 || abs(z)>4.4))) {
    col = seat.y>1.59 || edge>.35 ? vec3(.27,.29,.26) : vec3(.023,.084,.145);
    endT=seatT;
  }
  // Side profiles, bright grab rails and vertical stanchions on two aisle planes.
  for(int i=0;i<2;i++) {
    float x=(i==0 ? -.48 : .48);
    float hit=(x-p.x)*invD.x;
    if(hit<=0. || hit>=endT) continue;
    vec3 a=p+hit*d;
    float row=abs(fract(a.z/.84+.5)-.5)*.84;
    if(abs(a.y-2.27)<.024 || abs(fract(a.z/1.68+.5)-.5)<.015) {
      col=vec3(.62,.385,.038); endT=hit;
    } else if(abs(a.z)<5.2 && (x<0. || (abs(a.z)>.7 && abs(a.z)<4.4)) &&
        ((row<.065 && a.y>.76 && a.y<1.66) || (row<.34 && abs(a.y-.84)<.067))) {
      col=a.y>1.57 ? vec3(.25,.28,.29) : vec3(.021,.069,.136); endT=hit;
    }
  }
  if(length(vCabRay)<36.) {
    vec3 emptyCab=col;
    riders(p,d,endT,col);
    #ifdef TRAM
    if(section==0. || section==4.) {
      float desk=(-2.82-p.z)*invD.z;
      vec3 panel=p+desk*d;
      if(desk>0. && desk<endT && abs(panel.x)<.94 && panel.y<1.46) col=vec3(.034,.042,.049);
    }
    #else
    // Inclined steering wheel and the instrument binnacle.
    float wheelT=(-5.68-p.z)*invD.z;
    #ifdef ARTICULATED
      if(trailer) wheelT=-1.;
    #endif
    vec2 wheel=(p+wheelT*d).xy-vec2(-.76,1.43);
    if(wheelT>0. && wheelT<endT && (abs(length(wheel*vec2(1.,1.6))-.226)<.024 ||
       (wheel.y<-.12 && abs(wheel.x)<.45))) col=vec3(.024,.031,.034);
    #endif
    col=mix(col,emptyCab,smoothstep(26.,36.,length(vCabRay)));
  }
  return col;
}
`;

// Both fleets use the same local-space ray, depth tests and glass response.
export function applyCabin(q,section=null,ends=[3.36,3.36]) {
  const tram=section!==null;
  const shared=tram ? '#define TRAM 1\nuniform float section; uniform vec2 ends; varying vec3 vP; varying float vPane;\n' : '';
  const vertex=shared+(tram ? 'attribute float pane;\n' : '');
  const fragment=shared;
  if(tram) { q.uniforms.section={value:section}; q.uniforms.ends={value:ends}; }

  q.vertexShader = vertex + 'varying vec3 vCabRay; varying float vLoad;\n' + q.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        mat3 basis = mat3(modelViewMatrix);
        #ifdef USE_INSTANCING
          basis *= mat3(instanceMatrix);
        #endif
        #ifdef TRAM
          vLoad=fract(section*.381+.13);
          vP=position;
          vPane=pane;
        #else
          vLoad=0.;
        #ifdef USE_INSTANCING_COLOR
          vLoad=fract(instanceColor.r*57.);
        #endif
        #endif
        vCabRay = mvPosition.xyz * basis;
        #ifdef ARTICULATED
          vCabRay.xz=transpose(joint())*vCabRay.xz;
        #endif
        `);
  q.fragmentShader = fragment + (tram ? '' : 'varying vec3 vP;') + through + cabinGLSL + (tram ? q.fragmentShader : q.fragmentShader.replace('varying vec3 vP;', '')).replace('#include <opaque_fragment>', `
        if(${tram ? 'vPane>.5 && vPane<1.5' : 'glazed>.5'} && length(vCabRay)<60.) {
          vec3 ray=normalize(vCabRay);
          float clear=letThrough(normal,normalize(vViewPosition));
          float fade=smoothstep(.06,.5,clear)*(1.-smoothstep(36.,60.,length(vCabRay)));
          // Tinted glass: the cabin adds to what the pane throws back.
          vec3 seen=cabin(vP,ray)*clear*${tram ? '.045' : 'mix(.05,.09,clamp(uOn.y,0.,1.))'};
          outgoingLight+=seen*fade;
        }
        #include <opaque_fragment>`);
  if(tram) q.fragmentShader=q.fragmentShader
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.05,step(.5,vPane)*step(vPane,1.5));')
    .replace('#include <lights_physical_fragment>','diffuseColor.rgb*=mix(1.,'+VEHICLE_TINT+',step(.5,vPane)*step(vPane,1.5));\n'+reflects('step(.5,vPane)*step(vPane,1.5)',VEHICLE_SHINE));
}
