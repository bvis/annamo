/* The metro's trains, read from the photographs that PHOTOS.md names. Measures and the cars' numbers are by eye or guessed, and so are
   the blue seats of line B, which only a written description mentions. */
/** Lines A and B (CAF S/300): white, one dark red stripe below windows framed in black, a dark front with the lamps in its corners. */
const CAF = {
  side: '#e3e0d6', top: '#e3e0d6', low: '#d5d2c8', door: '#e3e0d6', nose: '#e3e0d6', edge: '#a9a69d', seam: '#141618', rail: '#c9c6bc', outline: '#1a1b1c', stripe: { y0: .53, y1: .72, color: '#6f1520' },
  window: { half: .86, y0: .78, y1: 1.86, r: .04, rim: .06, sill: .13 }, ends: true, vents: true, lamp: true, pane: { y0: .84, y1: 1.82, r: .03 },
  front: 'screen', mask: { y0: .06, y1: 2.58 }, windscreen: [.86, 2.14], lamps: [[.98, .24, .075], [1.16, .27, .05]], driver: true, number: .2, word: 'metro', pole: 'loop', floor: { tone: '#8b959a', dark: '#737d8250', light: '#a5aeb260' },
};
const A = { ...CAF, sign: 'LINEA A', numbers: ['MA 301', 'MA 302', 'MA 306'], seat: '#dd4a22', kept: '#dd4a22', header: '#d9481f' };
const B = { ...CAF, low: '#6f7478', sign: 'LINEA B', numbers: ['MB 401', 'MB 402', 'MB 406'], seat: '#2458a6', kept: '#2458a6' };
/** Line C (Hitachi, without a driver): white with one dark band around all windows, the city's arms on front and side; cream walls and gray seats. */
const C = {
  side: '#eceae5', top: '#eceae5', low: '#dddbd5', door: '#eceae5', nose: '#eceae5', edge: '#b3b2ad', seam: '#3a3d3f', rail: '#dddbd5', outline: '#7d8082', stripe: { y0: .82, y1: 1.9, color: '#22272b' },
  window: { half: .92, y0: .86, y1: 1.86, r: .03, rim: .02, sill: .03 }, ends: true, pane: { y0: .88, y1: 1.85, r: .03 },
  front: 'screen', mask: { y0: .34, y1: 3.1, line: '#a3222b' }, windscreen: [.86, 2.2], lamps: [[.72, .56, .07], [1.06, .56, .06]], arms: true, number: .1, numbers: ['MC 01', 'MC 02', 'MC 06'], pole: 'fork',
  seat: '#8a8c8f', kept: '#8a8c8f', room: '#f3dfb8', ceiling: '#77787a', floor: { tone: '#d8b98c', across: '#a9724f', dark: '#9a704a30', light: '#ecd2a840' },
};
/** The coat of a line's trains. */
export const trains = line => line === 'A' ? A : line === 'C' ? C : B;
