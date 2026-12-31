/* How fast the line is. Only some browsers tell (Safari does not), so it is taken from the game's own code, the first large file that
   comes: how long it took from its first byte to its last. */
const SLOW = 4, ENOUGH = 200000; // megabits a second; bytes from which on the time says something

/** Megabits a second, from what the browser noted about a download, or nothing: a file it still had says nothing about the line. */
export function speedOf(file) {
  const ms = file ? file.responseEnd - file.responseStart : 0;
  return file?.transferSize > ENOUGH && ms > 0 ? file.transferSize * 8 / 1000 / ms : null;
}
/** Is the line slow, or did somebody ask their browser to save data? */
export function slowLine(files, connection) {
  if (connection?.saveData) return true;
  const speed = speedOf(files.find(f => /\/game\.js(\?|$)/.test(f.name)));
  if (speed !== null) return speed < SLOW;
  return /2g|3g/.test(connection?.effectiveType ?? '');
}
