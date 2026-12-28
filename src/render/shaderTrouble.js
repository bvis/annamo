/* A phone may refuse a shader that others take. What it would paint is then missing, and of the houses only the bare shape is left
   that shroud.js puts into the depth buffer: black blocks. So the houses, whose shader is by far the largest, have two simpler
   paints to fall back on: without the pictures behind the windows, and with the color of the wall alone. */
export const PAINTS = 3;
export const paint = { level: 0 };
/** What the graphics card refused, in its own words. */
export const refused = [];
const MARK = /\/\/ house paint (\d)/;
/** Goes into the shader of the houses, so that a refusal can be told from others. */
export const mark = level => `// house paint ${level}\n`;

/** Listens for shaders that the graphics card refuses. The houses get the next simpler paint from the next picture on. */
export function watchShaders(renderer, scene) {
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].map(s => s?.replaceAll('\0', '').trim()).filter(Boolean).join('\n');
    const level = MARK.exec(gl.getShaderSource(fragment) ?? '')?.[1];
    refused.push((level ? `houses, paint ${level}: ` : '') + (log || 'no reason given'));
    console.error('The graphics card refused a shader. ' + refused.at(-1));
    if (level === undefined) return;
    // Streets that were still waiting may bring the old paint once more. That is no reason to go down another step.
    if (+level === paint.level && paint.level < PAINTS - 1) paint.level++;
    scene.traverse(o => { if (o.material?.fronts) o.material.needsUpdate = true; });
  };
}
