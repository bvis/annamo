/* The metro's trains. Those of lines A and B (CAF S/300) were read from a photograph of one at Spagna; PHOTOS.md says which. White with one
   dark red stripe below the windows, which are framed in black. Orange seats on line A, blue ones on line B. By eye or guessed: the front,
   which the photograph does not show, the cars' numbers and all measures. No photograph of a line C train was at hand: it wears the same coat for now, without a driver. */
const COAT = {
  side: '#e3e0d6', top: '#e3e0d6', low: '#d5d2c8', door: '#e3e0d6', nose: '#e3e0d6', edge: '#a9a69d', seam: '#141618', rail: '#c9c6bc', outline: '#1a1b1c', stripe: { y0: .53, y1: .72, color: '#6f1520' },
  window: { half: .86, y0: .78, y1: 1.86, r: .04, rim: .06, sill: .13 }, ends: true, lamp: true, pane: { y0: .84, y1: 1.82, r: .03 },
  front: 'screen', driver: true, number: .2, word: 'metro', twin: true,
};
const A = { ...COAT, sign: 'A', numbers: ['MA 301', 'MA 302', 'MA 306'], seat: '#dd5a22', kept: '#dd5a22', header: '#d9541f' };
const B = { ...COAT, sign: 'B', numbers: ['MB 401', 'MB 402', 'MB 406'], seat: '#2458a6', kept: '#2458a6' };
const C = { ...COAT, sign: 'C', numbers: ['MC 01', 'MC 02', 'MC 06'], seat: '#2458a6', kept: '#2458a6', driver: false, word: null };
/** The coat of a line's trains. */
export const trains = line => line === 'A' ? A : line === 'C' ? C : B;
