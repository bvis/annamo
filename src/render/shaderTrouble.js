import { crash } from '../shared/crash.js';
/* A browser may allow fewer textures in a shader than others: 16 is usual, Brave on an Android phone allowed 13. A shader that wants more
   is refused, and what it would paint is missing. Of the houses only the bare shape is left then that shroud.js puts into the depth
   buffer: black blocks. So the houses, whose shader is by far the largest, have simpler paints to fall back on: without graffiti and
   the people in the rooms, without the pictures behind the windows, and with the color of the wall alone. */
/** How many textures each paint of the houses reads with one shadow map. The launch check holds the game to them. */
export const NEEDS = [15, 13, 9, 4], PAINTS = NEEDS.length;
/** The best paint for a browser that allows `units` textures in a shader. */
export const paintFor = (units, shadows = 1) => { const k = NEEDS.findIndex(n => n - 1 + shadows <= units); return k < 0 ? PAINTS - 1 : k; };
export const paint = { level: 0 };
/** What the graphics card refused, in its own words. */
export const refused = [];
const MARK = /\/\/ house paint (\d)/;
/** Goes into the shader of the houses, so that a refusal can be told from others. */
export const mark = level => `// house paint ${level}\n`;

/** Picks the paint this browser has room for, and listens for shaders that the graphics card refuses all the same. The houses get the next simpler paint from the next picture on. */
export function watchShaders(renderer, scene, shadows) {
  paint.level = paintFor(renderer.capabilities.maxTextures, shadows);
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].map(s => s?.replaceAll('\0', '').trim()).filter(Boolean).join('\n');
    const level = MARK.exec(gl.getShaderSource(fragment) ?? '')?.[1];
    refused.push((level ? `houses, paint ${level}: ` : '') + (log || 'no reason given'));
    console.error('The graphics card refused a shader. ' + refused.at(-1));
    crash.report('shader refused', refused.at(-1));
    if (level === undefined) return;
    // Streets that were still waiting may bring the old paint once more. That is no reason to go down another step.
    if (+level === paint.level && paint.level < PAINTS - 1) paint.level++;
    scene.traverse(o => { if (o.material?.fronts) o.material.needsUpdate = true; });
  };
}
