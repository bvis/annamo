/** Four plastered walls and a flat lid with a lip. Each quad's corners go round anticlockwise seen from outside: the other side is not drawn. */
export function shed(shell, ring, lo, hi, color, plain, white) {
  const turn = (ring[2] - ring[0]) * (ring[5] - ring[1]) - (ring[3] - ring[1]) * (ring[4] - ring[0]) > 0 ? 1 : -1;
  for (let i = 0; i < 8; i += 2) {
    const j = (i + 2) % 8, a = ring[i], b = ring[i + 1], c = ring[j], d = ring[j + 1], len = Math.hypot(c - a, d - b), n = [(d - b) / len * turn, 0, (a - c) / len * turn];
    shell.quad([c, lo, d], [a, lo, b], [a, hi, b], [c, hi, d], n, 0, 0, len / 3, (hi - lo) / 3, plain, 1, 0, color);
    shell.quad([c + n[0] * .12, hi - .06, d + n[2] * .12], [a + n[0] * .12, hi - .06, b + n[2] * .12], [a + n[0] * .12, hi + .12, b + n[2] * .12], [c + n[0] * .12, hi + .12, d + n[2] * .12], n, 0, 0, len / 3, .1, plain, 1, 0, white);
  }
  shell.poly([ring], hi + .1, .625, plain, color);
}
