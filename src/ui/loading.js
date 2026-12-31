const $ = s => document.querySelector(s);

/** How far the city is, from 0 to 1, and what is being done. */
export function progress(p, label) {
  $('#bar i').style.transform = `translateX(${(p - 1) * 100}%)`;
  if (label) $('#what').textContent = label;
}
/** The next stage. The browser gets to show it before the work begins. */
export async function step(p, label) {
  progress(p, label);
  // What goes on inside rAF still runs before the page is painted. Starting in a fresh task shows the label even on slow GPUs.
  if (!document.hidden) await new Promise(ok => requestAnimationFrame(ok));
  await new Promise(ok => setTimeout(ok, 0));
}
/** Why there will be no city. */
export function failed(why) { $('#what').textContent = why; }
