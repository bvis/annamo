/* Metro stations read from photographs of the real ones; PHOTOS.md says which. Measures are judged by eye, and so is all that the
   photographs do not show: the halls, the far ends, how long the platforms are. A key like `B Colosseo` tells two platforms of one name apart. */
const HALLS = { wall: 'cream', floor: 'granite', roof: 'slats', trim: '#8a857a', column: '#a49c8b' }, NEW = { wall: 'slabs', floor: 'granite', roof: 'black', trim: '#2f6f55', column: '#8a8c8d' };
export const PLATFORMS = {
  // One vault over both tracks, curved walls of travertine, broken slabs on the floor. 1955.
  'B Colosseo': {
    name: 'Colosseo', line: 'B', style: 'stone', gap: 3.6, half: 54, wide: 4.4, lamp: 1.35, tubes: 3.0, bay: 3.2, maps: .5, band: '#d9d6cc', sign: .44, gloss: .8,
    wall: ['#c9bea6', '#c3b79c', '#cdc3ad', '#bfb296', '#c7bba1'], floor: ['#d8ccb0', '#cdbf9f', '#e0d6be', '#c6b795', '#d3c6a8'], joint: '#a58a52', edging: '#cfc6b2', feel: '#d8c77a',
    vault: { spring: 2.95, crown: 5.6, plain: '#cdc4b0', pitch: 5 }, board: { y: 2.75, off: 1.9 }, ends: '#55534e', room: HALLS,
  },
  // The museum station: ground plans of ancient buildings on dark stone, glass doors along the tracks. December 2025.
  'C Colosseo': {
    name: 'Colosseo', more: 'Fori Imperiali', line: 'C', style: 'glass', gap: 3.8, half: 55, wide: 4.6, lamp: 2.4, tubes: 3.3, power: 2.6, bay: 5.4, maps: .3, band: '#2f7a5c', sign: .46, gloss: .5, lights: 'along', lean: true,
    print: { tone: '#4b4a49', chalk: '#b5ada0' }, floor: '#8b8883', guide: '#3f4243', cladding: '#d9d6c6', vault: { flat: true, spring: 2.95, crown: 4.3, plain: '#1b1c21', pitch: 5 },
    doors: { high: 2.2, head: .1, frame: '#96948d', box: '#8d8b84', bar: '#e9e9e6' }, board: { y: 2.86, off: 2.3 }, ends: '#3b3c3e', room: NEW,
  },
  // The way down leads through the layers of the ground; on the platforms one stands among reeds, 25 m deep. 2018.
  'C San Giovanni': {
    name: 'San Giovanni', line: 'C', style: 'glass', gap: 3.8, half: 55, wide: 4.1, lamp: 2.1, tubes: 3.3, power: 2.6, bay: 5.4, maps: .3, band: '#1f7a52', sign: .46, gloss: .7,
    print: { tone: '#d3d8cb', deep: [25, 26], title: 'Età preistorica', when: 'boschi, canneti e praterie' }, floor: '#7d7478', cladding: '#bcc1b8', vault: { flat: true, spring: 2.95, crown: 4.3, plain: '#17181a', pitch: 5 },
    doors: { high: 2.25, head: .1, frame: '#8f8d86', box: '#84827b' }, board: { y: 2.8, off: 2.1 }, ends: '#3b3c3e', room: NEW,
  },
  // A tunnel for each track: dark ribs behind it with the name on a red stripe, orange panels over black studded rubber.
  Repubblica: {
    name: 'Repubblica', line: 'A', style: 'tube', gap: 5.4, half: 54, wide: 3.7, lamp: 1.7, tubes: 3.0, power: 1.5, bay: 4.4, maps: .4, band: '#7c211d', sign: .34, gloss: .7, bench: '#5a5f63',
    wall: '#cf5a26', floor: '#3b3c3d', edging: '#77776f', feel: '#e0b81c', vault: { pier: .45, spring: 1.1, crown: 4.7, plain: '#5b574f', pitch: 5 }, board: { y: 2.62, off: 2.0 }, ends: '#4a4743', room: { ...HALLS, wall: 'tiles', roof: 'black' },
  },
  // Also a tunnel for each track, black on its side; white panels with dark joints and arches to the passages.
  Spagna: {
    name: 'Spagna', line: 'A', style: 'tube', arches: true, gap: 5.4, half: 54, wide: 3.9, lamp: 1.95, tubes: 3.2, power: 1.9, bay: 4.2, maps: .4, band: '#e6e2da', sign: .36, gloss: .8,
    wall: '#e4e0d6', floor: '#454543', guide: '#8d8b84', edging: '#6d6961', feel: '#d9a62c', vault: { pier: .45, spring: 1.75, crown: 4.8, plain: '#1f1e1d', pitch: 5 }, board: { y: 2.8, off: 1.95 }, ends: '#a5a29b', room: { ...HALLS, wall: 'tiles' },
  },
};
