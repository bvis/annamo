/* Barcelona in numbers and words: all the game has to know about the city that is no drawing (those are in scenery.js) and no
   survey (public/world). Nothing here touches the page, so tests and the build can read it too. Metres count from Sepúlveda with
   Villarroel, x east, z south. Another city has a file like this one with the same names in it: see "More than one city" in the README. */
export { STATIONS as RADIO } from './radio.js';

export const CITY = 'Barcelona', GAME = 'SimBarna';
/** What the browser keeps for the player is filed under this. A change would lose everybody's settings and finds. */
export const STORE = 'bcn.';

/** The woods, made by tools/forest.py and planted by src/nature/forest.js. A city without this file has none. */
export const FOREST = './world/forest.json';
/** The port's stacks, cranes, ships and tanks (tools/port.py), drawn by src/street/port.js, and the houses that are factories (tools/industry.py),
    drawn by src/buildings/factories.js. A city without these files has neither. */
export const PORT = './world/port.json', INDUSTRY = './world/industry.json';
/** Degrees north, for the sun and the moon. */
export const LATITUDE = 41.4;
/** The clock of the timetables. Public holidays, month-day, run the Sunday service. */
export const CLOCK = { timeZone: 'Europe/Madrid', holidays: '1-1 1-6 5-1 6-24 8-15 9-11 9-24 10-12 11-1 12-6 12-8 12-25 12-26'.split(' ') };
/** What is written in the streets and said in the game. */
export const WORDS = {
  towards: 'Direcció', next: 'Pròxima estació', nextStop: 'Pròxima parada', last: 'Final de línia', exit: 'Sortida', bikes: 'Bicing', edge: 'Beyond the Rondas nothing is built yet',
  stopCode: 'CODI PARADA', stopFoot: 'Bus Barcelona', buses: 'TMB', police: ['GUÀRDIA URBANA', 'BARCELONA'], ambulance: ['AMBULÀNCIA', 'SEM   112'],
  swinger: 'Aranya', tram: 'TRAM',
  press: 'PREMSA', flowers: 'FLORS',
  short: [['Carrer', 'C.'], ['Avinguda', 'Av.'], ['Passeig', 'Pg.'], ['Plaça', 'Pl.']],
};
/** Where a ride begins: the middle of Plaça de Catalunya, looking at El Corte Inglés. */
export const START = { x: 735, z: -551, yaw: 1.57 };
/** The speed test: a minute straight ahead. */
export const BENCH = { x: -205.1, z: -17.4, yaw: -.785, speed: 9, seconds: 60, street: 'Comte d’Urgell' };
/** The middle of the Sagrada Família. */
export const SAGRADA = [1122.23, -2395.75];
/** Walkers go round this place and up and down the avenue before it. */
export const PROMENADE = SAGRADA;
/** Where the photographed shopfronts of src/buildings/parts.json count from. */
export const SHOPFRONTS = SAGRADA;
export const BELLS = [[-281, -196], SAGRADA];
/** What stands tallest gets hit by lightning: the mast and the church on the ridge, the Sagrada Família, the tower at Glòries.
    x, z, metres over the ground there, or `top`: over the sea. */
export const SPIRES = [{ x: -3898, z: -3916, h: 288 }, { x: -3514.5, z: -4457, h: 70 }, { x: SAGRADA[0], z: SAGRADA[1], h: 172 }, { x: 2385.5, z: -2386, h: 144 }];
/** Landmarks that are no houses, for the opening flight to go round: x, z, radius, height. */
export const PEAKS = [[...SAGRADA, 62, 176], [2385.5, -2386, 22, 146], [1402, 696, 9, 60]];
/** Metres that world/shore.png covers, and from where on east an empty square on the map is sea. */
export const SHORE = [0, -5600, 7168, 4640], SEA_EAST = 2600;

// Barcelona Mediterranean coastline from Montjuïc/Port to Fòrum (metres in city coords).
export const COAST = [
  [-1000, 3200], [900, 2200], [1450, 950], [2250, 1150],
  [2700, 320], [3220, -560], [3920, -1620], [4520, -2520],
  [5220, -3260], [5800, -3900],
];

// Major Barcelona parks & green hillside zones: [x, z, radius].
export const PARKS = [
  [2091, -695, 340],   // Parc de la Ciutadella
  [50, 1850, 780],     // Montjuïc
  [-690, -3608, 420],  // Park Güell
  [62, -4130, 520],    // Bunkers del Carmel / Guinardó
  [2173, -5274, 240],  // Parc de la Pegaso
  [4550, -2850, 260],  // Diagonal Mar park
  [-3900, -1600, 650], // Pedralbes / Collserola foothills
];

/** What visitors take pictures of: x, z, how far it reaches, how far off people stand. */
const at = (lon, lat) => [(lon - 2.16096) * 83531, (41.38204 - lat) * 111130];
export const SIGHTS = [
  ['Sagrada Família', 1122, -2396, 62, 34], ['Casa Batlló', ...at(2.1649, 41.3917), 16, 14], ['La Pedrera', ...at(2.16185, 41.39535), 26, 16], ['Cathedral', 1262, -245, 38, 26],
  ['Arc de Triomf', ...at(2.18063, 41.39105), 14, 24], ['Columbus Monument', ...at(2.17774, 41.37580), 9, 22], ['Palau de la Música', ...at(2.1752, 41.3876), 30, 9], ['Casa de les Punxes', ...at(2.16350, 41.39800), 30, 15],
  ['Santa Maria del Mar', ...at(2.1820, 41.3839), 32, 12], ['MACBA', ...at(2.1668, 41.3832), 36, 18], ['Casa Vicens', ...at(2.1507, 41.4035), 14, 8], ['Palau Nacional', ...at(2.1532, 41.3685), 85, 45],
  ['Magic Fountain', ...at(2.1517, 41.3712), 26, 10], ['Torre Glòries', ...at(2.1894, 41.4034), 24, 36], ['Camp Nou', ...at(2.1228, 41.3809), 125, 30], ['Las Arenas', ...at(2.1493, 41.3762), 58, 18], ['Hospital de Sant Pau', ...at(2.1744, 41.4116), 60, 40],
];
/** Living statues of the lower Rambla, on a box, each in a pose of its own that never moves. x, z, the way they look, pose phase. Spots by eye. */
export const STATUES = [[1257, 479], [1268, 498], [1279, 519], [1290, 541]];

const has = (h, ...l) => l.some(s => h.includes(s));
/** What a quarter was mostly built as, by height: up to 3 floors, up to 8, above. */
export const quarter = h =>
  has(h,'Barceloneta') ? ['beach','beach','mid'] :
  has(h,'Gràcia') ? ['village','old','mid'] :
  has(h,'Poblenou') && !has(h,'Diagonal Mar','Vila Olímpica','Parc i la Llacuna','Provençals') ? ['mills','mixed','now'] :
  has(h, 'Eixample', 'Sagrada', 'Sant Antoni', 'Fort Pienc') ? ['low', 'grid', 'up'] : has(h, 'Gòtic', 'Raval', 'Ribera') ? ['old', 'old', 'mid'] : has(h, 'Poble-sec', 'Hostafrancs', 'Camp d') ? ['old', 'old', 'mid'] : has(h, 'Diagonal Mar', 'Vila Olímpica', 'Parc i la Llacuna', 'Provençals', 'Prat Vermell', 'Superilla') ? ['shed', 'now', 'now'] : has(h, 'Pedralbes', 'Tres Torres', 'Bonanova', 'Galvany', 'Putxet', 'les Corts', 'Maternitat', 'Sarrià') ? ['low', 'up', 'up'] : has(h, 'Sants', 'Clot', 'Sant Andreu', 'Horta', 'Bordeta', 'Navas', 'Baix Guinardó') ? ['low', 'mixed', 'mid'] : ['low', 'mid', 'mid'];

/** The Cascada in the Ciutadella: a pool between two arms of steps that climb to the terrace round the arch. Heights over the ground. */
export const FALLS = { x: 2136.5, z: -882, yaw: 0, terrace: 6.8, ring: [[2109.4, -872], [2109.6, -876], [2122.6, -889.6], [2150.4, -889.5], [2163.6, -876.5], [2163.6, -872], [2150, -872], [2142.9, -879.9], [2128.4, -879.9], [2122.3, -872]],
  pool: [[2103.4, -834], [2110, -828], [2123, -816.4], [2132, -813.7], [2142, -813.6], [2154, -818], [2161, -825.5], [2169.6, -834], [2169.6, -844], [2149.7, -844], [2149.7, -872], [2142.8, -879.7], [2128.5, -879.7], [2122.4, -871], [2122.4, -844.6], [2103.4, -844.6]] };
/** Looks of houses beside those in src/buildings/quarters.js, for `quarter` to name, and how high a floor is. */
export const LOOKS = {}, STOREY = 3.2;
/** Languages heard in the street, with how many recordings there are of each in public/audio. */
export const VOICES = [['ca', 40], ['es', 16], ['en', 4]];
/** What the pavements are laid with (src/buildings/textures.js), and the color of a river's water (src/nature/water.js); none by the sea. */
export const PAVING = 'flowers', WATER = null;
/** The colors of the metro's lines. */
export const LINES = {L1:'#cf1026',L2:'#93258d',L3:'#187c36',L4:'#e8ab00',L5:'#0268b2',
  L6:'#797fb1',L7:'#ad5889',L8:'#d94689',L9N:'#e37d00',L9S:'#e37d00',
  L10N:'#2095c3',L10S:'#2095c3',L11:'#88b438',L12:'#9399cb'};
/** The metro: whether its square sign stands on a corner, that sign's red, whether public/metro has a voice, what tells two exits
    of one hall apart (x, z: the way it lies), and what is written on trains, platforms and halls. */
/** The series 8000 of line 1: white, red under the roof and on the doors. How to read it: "A city's metro trains" in the README. */
const TRAIN = {
  side: '#dcdcd8', top: '#c9151d', low: '#3a4047', door: '#c9151d', nose: '#c9151d', edge: '#8c1016', seam: '#2a0c0e', rail: '#a51218', front: 'mask', number: 1.77, numbers: ['8021', '8028', '8035'], seat: '#1f55ad', kept: '#c22a20', floor: { tone: '#7d8b96', dark: '#68757f50', light: '#97a4ae60' },
  window: { half: .74, y0: .93, y1: 1.8, r: .1, rim: .035, sill: .035, split: 1.53 }, pane: { y0: .62, y1: 1.72, r: .08 },
};
export const METRO = {
  cars: 5, trains: () => TRAIN,
  turned: true, red: '#ed192b', voice: true, side: (x, z) => x + z > 0 ? 'mar' : 'muntanya',
  words: {
    direction: 'Direcció', next: 'Pròxima estació', end: 'Final de línia', side: 'Sortida per la dreta', changes: 'Correspondències', change: 'Correspondència',
    now: 'Entra', track: 'VIA', lift: 'ascensor', net: 'Xarxa de metro', near: ' i rodalia', info: 'Informació', alarm: 'Alarma', care: 'Atenció!', thanks: 'Gràcies',
    tickets: 'Bitllets', buy: 'Compra de bitllets', machines: 'Tiquets', control: 'Centre de control', snacks: 'Begudes i snacks',
  },
};
/** Trams: the name on their side, the colors of roof edge and body (linear), and their mark and writing on the map, their seats. */
export const TRAM = { name: 'Tram', band: [.004, .262, .187], body: [.70, .72, .71], mark: '#007b79', ink: '#005854', seat: '#1f6f55' };
const LONG = { tmb: new Set(['D20', 'D40', 'H6', 'H8', 'H12', 'H16', 'V15', 'V21', 'V27', '7', '33', '34']), amb: new Set(['M12', 'M19']) };
/** Buses by operator (as in world/buses.json) and line: their color, which are long ones with a joint and which can be boarded; behind the line's number and on the seats. */
export const BUSES = {
  color: (op, line) => op === 'tmb' ? '#df292c' : /^A[12]$/.test(line) ? '#3399c3' : '#ecb82c',
  long: (op, line) => !!LONG[op]?.has(line),
  // The other operator's yellow lines and blue airport buses leave the city: nobody boards them.
  boardable: op => op !== 'amb', mark: () => '#c81f27', seat: '#b3262c',
};
/** One place, two names. */
export const HUBS = { 'Plaça Catalunya': 'Catalunya', 'Plaça Espanya': 'Espanya', Provença: 'Diagonal' };
/** Stations whose name the voice in the train says otherwise than it is written: numbers and short forms in full. */
export const SPOKEN = { 'Aeroport T1': 'Aeroport, terminal u', 'Aeroport T2': 'Aeroport, terminal dos', 'Alfons X': 'Alfons desè', 'Jaume I': 'Jaume primer', 'Pl. Molina': 'Plaça Molina', 'Av. Tibidabo': 'Avinguda Tibidabo', 'ZAL | Riu Vell': 'Zal, Riu Vell' };
/** Short forms in the names of stops, and what the voice says for them. */
export const SHORT = [['Av\\.?', 'Avinguda'], ['Pg\\.?', 'Passeig'], ['Pl\\.?', 'Plaça'], ['Ctra\\.', 'Carretera'], ['Rda\\.', 'Ronda'], ['Rbla\\.', 'Rambla'], ['Trav\\.', 'Travessera'], ['Sta\\.', 'Santa'], ['Sant\\.', 'Sant'], ['Gral\\.', 'General'], ['Dr\\.', 'Doctor'], ['Km\\.?', 'quilòmetre'], ['C\\/', 'Carrer '], [/Z\.(?=Univ)/, 'Zona ']];
/** Metro stations read from photographs of the real ones. PHOTOS.md says which. What no photograph shows is marked as a guess. */
export const PLATFORMS = {
  // Two photographs of the platforms (October 2011, March 2014). 88 m platforms 9.5 m below the street, halls at both ends of the
  // platforms (trenscat.com). The floor is of 1989, by Escofet (Barcelona's catalog of mosaics). Halls, benches, bins and displays after
  // photographs of 2024 to 2026 on trenscat.com, looked at and not copied; how the halls are laid out is a guess.
  Urgell: {
    name: 'Urgell', line: 'L1', depth: 9.5, bay: 4.9, lift: .76, boards: [-22, 8, 36],
    band: '#c9202b', wall: '#cfccba', joints: [.42, .95, 1.48, 1.98], pillar: '#c3c0ae',
    vault: { spring: 2.95, crown: 5.7, tones: ['#5d5c57', '#7f7e78', '#a5a49c', '#85847d', '#55544f', '#484742', '#5d5c57'], pitch: .24 },
    duct: { r: .42, color: '#5f4b30' }, floor: ['#ddd5bd', '#a04a41', '#a3a499'], cube: .3, bench: '#4b86b8',
    room: { wall: 'mosaic', floor: 'rubber', roof: 'black', trim: '#17181a', column: '#77797a' },
    halls: { '1': 'C. de Villarroel', '-1': 'C. del Comte d’Urgell' }, mat: { way: 1, from: -20, to: -3 }
  },
  // Photographs of 2005 to 2026 on trenscat.com, looked at and not copied. Platforms, tracks and entrances are those of the map. Tiles of
  // 30 cm, bays of 3.7 m, the pipes and the vault are judged by eye; how the halls are laid out is a guess.
  Rocafort: {
    name: 'Rocafort', line: 'L1', bay: 3.7, lift: .9, maps: .3, boards: [-26, 2, 30],
    band: '#dc4024', wall: '#eceeec', seams: 4, joints: [], names: [.22], beam: '#5d1f36', shaft: '#e2d9c3',
    vault: { spring: 2.95, crown: 5.7, concrete: '#8f8e89', pitch: 6 }, ducts: { r: .42, y: 4.12, off: 2.75 },
    floor: { tone: '#2f3132', grout: '#77766f', pale: '#e3d8bf', size: .3 },
    room: { wall: 'mosaic', floor: 'rubber', roof: 'black', trim: '#17181a', column: '#3f4244', pier: true, lid: '#2b2c2e' },
    halls: { '1': 'C. de Calàbria', '-1': 'C. de Rocafort' }
  }
};

/** What can be found: name, longitude, latitude, how near counts. */
export const FINDS = [
  ['Sepúlveda with Villarroel', 2.16096, 41.38204, 25], ['Mercat de Sant Antoni', 2.16205, 41.37862, 80], ['Plaça de la Universitat', 2.1637, 41.3857, 70], ['Plaça de Catalunya', 2.1701, 41.3870, 110], ['La Rambla', 2.1734, 41.3813, 60], ['MACBA', 2.1668, 41.3832, 60],
  ['Cathedral of Barcelona', 2.1761, 41.3843, 70], ['Santa Maria del Mar', 2.1820, 41.3839, 55], ['Palau de la Música', 2.1752, 41.3876, 45], ['Columbus Monument', 2.1777, 41.3758, 70], ['Arc de Triomf', 2.1806, 41.3911, 60], ['Parc de la Ciutadella', 2.1860, 41.3883, 160], ['Barceloneta beach', 2.1925, 41.3790, 160], ['Port Olímpic', 2.1985, 41.3870, 170],
  ['Casa Batlló', 2.1649, 41.3917, 45], ['La Pedrera', 2.1620, 41.3953, 45], ['Casa de les Punxes', 2.1640, 41.3980, 55], ['Sagrada Família', 2.1744, 41.4036, 110], ['Sant Pau hospital', 2.1744, 41.4116, 110], ['Plaça Monumental', 2.1811, 41.4001, 80], ['Torre Glòries', 2.1894, 41.4034, 100], ['Park Güell', 2.1527, 41.4145, 220], ['Plaça de Lesseps', 2.1500, 41.4065, 80], ['Casa Vicens', 2.1507, 41.4035, 40],
  ['Plaça d’Espanya', 2.1489, 41.3751, 90], ['Magic Fountain', 2.1517, 41.3712, 80], ['Olympic Stadium', 2.1557, 41.3648, 170], ['Montjuïc Castle', 2.1661, 41.3634, 190], ['Palau Nacional', 2.1532, 41.3690, 90], ['Camp Nou', 2.1228, 41.3809, 200], ['Sants station', 2.1400, 41.3790, 110], ['Plaça de Francesc Macià', 2.1440, 41.3925, 70], ['Pedralbes Monastery', 2.1122, 41.3956, 110], ['Sarrià', 2.1213, 41.3990, 90],
  ['Bunkers del Carmel', 2.1617, 41.4192, 150], ['Diagonal Mar', 2.2170, 41.4090, 170], ['Fòrum', 2.2215, 41.4110, 190], ['Rambla del Poblenou', 2.2030, 41.4010, 70], ['Parc de la Pegaso', 2.1870, 41.4295, 130], ['Sant Andreu', 2.1897, 41.4354, 90], ['Plaça Virrei Amat', 2.1746, 41.4298, 70], ['Horta', 2.1604, 41.4300, 90],
];
/** Signs over shops without a name of their own, in the order of KINDS in src/buildings/trades.js, and over places to eat: restaurant, bar, café, pizzeria. */
export const TRADES = [
  'CAFÈ', 'FORN  DE  PA', 'LLIBRERIA', 'MODA', 'FRUITA  I  VERDURA', 'FARMÀCIA', '', 'CALÇATS', 'PERRUQUERIA',
  'SUPERMERCAT', '', 'IMMOBILIÀRIA', 'CENTRE  MÈDIC', '', '', 'BASAR', 'BUGADERIA', 'CARNISSERIA',
  'FLORISTERIA', 'TALLER', 'ESTANC', '', 'MOBLES', 'MENJAR  PER  EMPORTAR', 'INFORMÀTICA', '', '',
  'CORREUS',
], DINING = ['RESTAURANT', 'BAR', 'CAFÈ', 'PIZZERIA'];
/** Colors of a taxi, as light: body, then doors and boot. `shield` would be the two halves of a badge on the front doors. */
export const TAXI = { body: [.008, .008, .008], doors: [.87, .47, .004], shield: null };
/** Where the water of a drinking fountain comes out, in metres, how fast, and whether it always runs. */
export const TAP = { reach: .26, high: .68, speed: .28, runs: false };
/** Squares known for their pigeons: x, z, how many, how far they spread. */
export const PIGEONS = [[763, -551, 130, 11], [1231, -207, 60, 7], [1206, 227, 50, 6], [1640, -1009, 45, 6]];
/** Street names on the corners of houses (src/buildings/plaques.js), and a gun that marks noon: this city has neither. */
export const PLAQUES = null, NOON = null;
/** Number plates: `0` a figure, `A` one of the letters; on how many ends they are blue. And the windows of houses with an `o` in LOOKS or src/buildings/quarters.js. */
export const PLATE = { pattern: '0000 AAA', letters: 'BCDFGHJKLMNPRSTVWXYZ', bands: 1 };
/** Doors of the courier mode, by their name in world/places.json, and what is sent from there. None by a highway: tools/courier.mjs checks, and has to run again after a change here. */
export const COURIER = [
  ['Teatre Goya', 'a box of costumes'], ['Mercat del Ninot', 'a bag of almonds'], ['Museu de la Xocolata', 'a chocolate dragon'], ['Biblioteca Barceloneta', 'an old sea chart'],
  ['CaixaForum Barcelona', 'a rolled-up poster'], ['Sants Teatre del Centre', 'a papier-mâché mask'], ['Biblioteca Montserrat Abelló', 'a crate of comics'], ['Mercat de Sarrià', 'a cake with candles'],
  ['Mercat de Galvany', 'a wheel of cheese'], ['Mercat de l\'Estrella', 'a tray of eggs'], ['Mercat de la Sagrada Família', 'a bunch of roses'], ['L\'Auditori', 'a violin'],
  ['Casino l\'Aliança del Poblenou', 'a stack of vinyl'], ['Mercat de Sant Martí', 'a sack of coffee'], ['Sant Andreu Teatre', 'a pair of dancing shoes'], ['Cosmocaixa', 'a fossil'],
  ['Mercat de la Guineueta', 'a box of tangerines'],
];
/** Pictures that another city shows instead: rooms behind shop windows (src/buildings/shopRooms.js) by the ones to choose from, street photographs (src/buildings/parts.json) by one. */
export const INSIDE = {};
/** Windows and front doors drawn instead of the photographed ones: windows by the letters of OPEN in src/buildings/textures.js, a function of the drawing kit and which of three; doors by their names there, a function of the sheet. */
export const WINDOWS = {}, DOORS = {};
/** How the fronts of older houses are put together where that is not as in src/buildings/fronts.js, which says what each name means. */
export const FRONTS = null;
/** Public buildings look as in src/buildings/places.js. */
export const CIVIC = null;
/** The flag on some balconies: its stripes from top to bottom, or `upright` from the pole. */
export const FLAG = { stripes: ['#f1bc32', '#b32321', '#f1bc32', '#b32321', '#f1bc32', '#b32321', '#f1bc32', '#b32321', '#f1bc32'] };
/** The flags in front of public buildings, in the order they are put up: some buildings have only the first. */
export const POLES = [
  { stripes: ['#e8b91a', '#c61a26', '#e8b91a', '#c61a26', '#e8b91a', '#c61a26', '#e8b91a', '#c61a26', '#e8b91a'] },
  { stripes: ['#c61a26', '#f0c020', '#f0c020', '#c61a26'] }, { stripes: ['#1c3f94'] },
];
/** What is written on the glass of shops. */
export const GLASS = {
  menu: ['MENÚ', 'del dia', 'Amanida', 'Arròs', 'Postres'], bread: 'pa de pagès · coques', season: 'nova temporada', hours: 'HORARI', bank: 'hipoteques · compte jove',
  wash: 'self-service · 8–22 h', meat: 'vedella · xai · pollastre', phones: 'reparació mòbils', toLet: 'ES LLOGA',
};

// Street approach (x,z), initial heading in radians and, for lifts, the
// centre, rise above the landmark's base, and radius of the viewing deck.
export const LAUNCHES = [
  { name: 'Torre Mapfre', x: 3010, z: -641, yaw: 3.40, roof: [3039.1, -637.9, 154.4, 16] },
  { name: 'Hotel Arts', x: 2914, z: -539, yaw: 3.43, roof: [2944.7, -539.1, 154.7, 18.5] },
  { name: 'Torre Glòries', x: 2358, z: -2386, yaw: 1.1, roof: [2385.5, -2386, 144.8, 8] },
  { name: 'Hotel W', x: 2358, z: 1482, yaw: -.12, roof: [2398, 1502, 100, 8], base: [2430, 1500] },
  { name: 'Montjuïc', x: 548, z: 2074, yaw: 1.95 }
];

/* How worn each part of town is, for src/buildings/grime.js: a level for everywhere, and circles of x, z, radius and level.
   The Eixample first, so that the old quarters at its edges win. */
export const GRIT = { base: .42, places: [
  [250, -1055, 1100, .2], // the Eixample, Passeig de Gracia in it
  [620, 260, 550, 1], // el Raval
  [1340, -50, 450, 1], // el Gotic
  [1715, -330, 450, .95], // Sant Pere and la Ribera
  [2380, 280, 450, .85], // la Barceloneta
  [250, 1000, 550, .75], // el Poble-sec
  [3500, -2100, 1100, .7], // el Poblenou
  [-370, -2390, 650, .65], // Gracia
  [-2170, 730, 650, .65], // Sants
  [90, 390, 330, .7], // Sant Antoni
] };
