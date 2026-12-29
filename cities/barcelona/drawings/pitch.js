/** The lines of a football pitch on a sheet of 68 by 105 metres. */
export function chalk(s) {
  const L = '#eef2ea', b = .14;
  s.r(0, 0, 68, b, L).r(0, 105 - b, 68, b, L).r(0, 0, b, 105, L).r(68 - b, 0, b, 105, L).r(0, 52.5, 68, b, L).ring(34, 52.5, 9.15, b, L);
  for (const y of [0, 1]) {
    const Y = (a, h) => y ? 105 - a - h : a;
    s.r(13.8, Y(0, 16.5), b, 16.5, L).r(54.2, Y(0, 16.5), b, 16.5, L).r(13.8, Y(16.5, b), 40.5, b, L);
    s.r(24.8, Y(0, 5.5), b, 5.5, L).r(43.1, Y(0, 5.5), b, 5.5, L).r(24.8, Y(5.5, b), 18.4, b, L);
  }
}
