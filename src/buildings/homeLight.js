import {hoursGLSL} from './business.js';
export const homeLightGLSL = `
${hoursGLSL}
uniform float uMoment,uBusy,uHomeActivity;
uniform sampler2D uPeople;
// Upright cutouts, rendered from the game's own posed pedestrians.
// uv is in metres relative to the feet, on a plane inside the room.
vec3 occupant(vec3 room,vec2 uv,float pose,float seed,float strength){
  uv.x+=.027*sin(1.7*uMoment+seed*79.)*smoothstep(.72,1.66,uv.y);
  if(abs(uv.x)>.49 || uv.y<.01 || uv.y>1.99) return room;
  vec2 cell=vec2(floor(fract(seed)*8.),pose);
  vec4 actor=textureLod(uPeople,(cell+vec2(.5+uv.x,uv.y*.5))/vec2(8.,4.),.6);
  return mix(room,actor.rgb*vec3(.62,.54,.49),actor.a*strength);
}

// Independent channels for occupancy, bulb colour, decor and curtains.
vec4 household(float seed) {
  vec4 p=fract((seed+.17)*vec4(31.73,59.29,17.41,89.83));
  return fract(p*(p.wxyz+3.71));
}
vec3 homeLight(float seed) {
  vec4 h=household(seed);
  // Close to one another, so that a house at night does not look like a patchwork.
  vec3 bulb=h.y<.35 ? vec3(1.,.67,.41) : h.y<.75 ? vec3(1.,.75,.51)
            : h.y<.96 ? vec3(1.,.84,.66) : vec3(.70,.80,1.);
  float evening=smoothstep(16.,21.,uCityHour)*(1.-smoothstep(22.,24.,uCityHour));
  float morning=smoothstep(5.,8.,uCityHour)*(1.-smoothstep(8.,11.,uCityHour));
  float awake=uHomeActivity>=0. ? uHomeActivity : .09+.59*evening+.32*morning;
  return h.x<awake ? bulb*(.5+1.35*h.z) : vec3(.014,.019,.031);
}
`;
