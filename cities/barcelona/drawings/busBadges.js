import { ovalBadge } from '../../../src/landmarks/busBadge.js';
import { BUSES, WORDS } from '../facts.js';
/* What the buses wear on their sides, by their paint: the oval of TMB, the plane of the airport bus over a wave of light blue, and AMB with a dark skirt. */
const { tmb, amb } = BUSES.operators;
const airport = {
  width: 1.5,
  draw(ctx) {
    ctx.fillStyle = 'white';
    ctx.font = 'italic bold 86px sans-serif';
    ctx.fillText('Aerobús', 111, 93, 389);
    ctx.fill(new Path2D('M8 64 L42 58 L27 19 L40 19 L70 57 L94 57 Q113 64 94 71 L70 71 L40 109 L27 109 L42 70 Z'));
  },
  coat: `float wave=.48+.08*sin(vP.z*1.35);
    if(vP.y<wave) diffuseColor.rgb=mix(vec3(.008,.045,.18),vec3(.11,.76,.98),smoothstep(wave-.05,wave,vP.y));`,
};
const metropolitan = {
  width: 1.32,
  draw(ctx) {
    ctx.fillStyle = '#19273b';
    ctx.font = 'bold 102px sans-serif';
    ctx.fillText('AMB', 12, 101, 267);
    ctx.font = 'bold 35px sans-serif';
    ctx.fillText('Bus', 300, 61);
    ctx.fillText('Metropolità', 300, 100, 202);
  },
  coat: 'if(vP.y<.51) diffuseColor.rgb=vP.y>.465?vec3(.92):vec3(.036,.054,.083);',
};
export const BUS_BADGES = { [tmb.color]: ovalBadge(WORDS.buses), [amb.lines.A1]: airport, [amb.color]: metropolitan };
