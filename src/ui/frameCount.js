/** Pictures per second, counted by the browser's own intervals once a second while one rides. */
export function makeFrameCount(label, unit) {
  let since = null, frames = 0;
  const pause = () => { since = null; };
  document.addEventListener('visibilitychange', pause);
  return function count(now, riding) {
    if (!riding || document.hidden) return pause();
    if (since === null) {
      since = now;
      frames = 0;
      label.textContent = '';
      return;
    }
    frames++;
    if (now - since < 1000) return;
    label.textContent = Math.round(frames * 1000 / (now - since)) + unit;
    since = now;
    frames = 0;
  };
}
