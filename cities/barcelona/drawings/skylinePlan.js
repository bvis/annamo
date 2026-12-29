/* Where the landmarks of the skyline stand, in metres from the start. They are drawn once for the whole city (skyline.js),
   so the map's own blocks in their place are left out, near and far. */
import { unseen } from './ridgePlan.js';
/** The chimneys of the old power station in Sant Adrià, from Barcelona's side. */
export const XEMENEIES = [[6138, -4943], [6184.5, -4985.5], [6224, -5022]];
/** The turbine hall beside them. */
export const TURBINES = [[6166.1, -4889.9], [6144.2, -4914.7], [6271, -5032.4], [6293.5, -5008]];
/** The towers of L'Hospitalet (hospitalet.js). */
export const PORTA = [-2971.8, 3009.2];
export const REALIA = { at: [-3000, 2930], slab: [[-2992.5, 2954], [-2982.5, 2915.3], [-3003.8, 2909.8], [-3013.8, 2948.5]], core: [[-3008, 2912], [-3014, 2920], [-3019, 2929], [-3018, 2940], [-3012, 2944], [-3007, 2935], [-3005, 2922]] };
export const RENAISSANCE = { at: [-3161.7, 2852.2], ring: [[-3174, 2864], [-3149, 2864], [-3149, 2839], [-3174, 2839]] };
export const HYATT = { mid: [-4382.5, 3995.3], ring: [[-4403, 3984.5], [-4371.5, 4016.5], [-4361, 4006], [-4392.5, 3974]] };
/** [x, z, within, taller than, number on the city's map] */
export const GONE = [
  [2386, -2388, 14, 100, 2001865], [2424, -2403, 9, 100, 2001865], // Torre Glòries, and a lift that the map makes as tall
  [2430, 1475, 75, 30, 2970438], // Hotel W
  [2944.7, -527, 38, 100, 4600178], [3028, -634, 26, 100, 3172621], [3007, -448, 14, 15, 20001620], // Hotel Arts, Torre Mapfre, the fish
  [-701, 2072, 30, 0, 8172099], // Palau Sant Jordi
  [-611, 1515, 100, 5, 5115153], // Palau Nacional
  [...PORTA, 25, 20, 2904082], [...REALIA.at, 28, 20, 3217928], [...RENAISSANCE.at, 24, 20, 7646036], [...HYATT.mid, 30, 20, 5524880], // L'Hospitalet
  [2243, 986.5, 12, 60, 4493784], // Torre de Sant Sebastià
  ...[7105820, 7182473, 2294729].map((id, i) => [...XEMENEIES[i], 14, 10, id]), [6222, -4964, 14, 10, 5583304], [6277, -5016, 6, 10, 5583850],
];
export const gone = (x, z, h) => unseen(x, z) || GONE.some(([a, b, r, low]) => h > low && Math.hypot(x - a, z - b) < r);
export const GLORIES = [2385.5, -2386], ARTS = [2944.7, -539.1], MAPFRE = [3039.1, -637.9], FISH = [3007, -447];
export const VELA = { north: [[2391.5, 1479.2], [2466, 1499]], south: [[2386, 1519], [2468.6, 1519.3]], high: 99, podium: [[2363.8, 1426.8], [2495.7, 1445.8], [2491.9, 1460.4], [2472.9, 1498.7], [2466, 1499], [2391.5, 1479.2], [2375.9, 1449.6]] };
export const JORDI = [-701.5, 2067.5], NEEDLE = [-865, 1986];
/** Outline of the hall's roof, from the city's map. */
export const HALL = [[-695.2,2133.6],[-686.4,2133.2],[-675.7,2132],[-670.4,2131.2],[-660,2128.9],[-654.7,2124],[-651.4,2111.6],[-650.1,2105.4],[-648.4,2095.6],[-647.6,2088.8],[-647,2081.9],[-646.7,2075],[-646.8,2068.1],[-647.3,2057.4],[-648,2050.3],[-649,2043.3],[-651.5,2031],[-653.6,2022.9],[-656,2014.9],[-657.4,2010.8],[-662.3,2006.4],[-676.7,2003.5],[-687.6,2002.2],[-695.5,2001.6],[-703.9,2001.5],[-713.5,2001.9],[-725.1,2003],[-737.7,2004.8],[-743.5,2009.5],[-748,2022.5],[-749.7,2028.2],[-752,2038],[-754.1,2048.8],[-755.2,2058.4],[-755.9,2068.4],[-756,2077],[-755.8,2084.8],[-755.2,2092.9],[-754.2,2101.1],[-752,2113.6],[-749.8,2122.4],[-744.8,2127.5],[-739.2,2128.9],[-730.7,2130.7],[-723.5,2131.8],[-711.9,2133.1],[-707.3,2133.5]];
/** The port cable car: the tower on the beach, the tower on the quay, the station on Montjuïc, and the house at the foot of the second. */
export const SEBASTIA = [2242.8, 986.6], JAUME = [1598.2, 1107.8], MIRAMAR = [967.5, 1226.3];
export const JAUME_FOOT = [[1584.1, 1111.2], [1589.7, 1114.6], [1591.7, 1117.3], [1595.5, 1118], [1601, 1121.2], [1604.4, 1115.8], [1607.4, 1113.6], [1607.9, 1110.3], [1611.5, 1104.5], [1605.4, 1100.7], [1603.5, 1098.3], [1600.7, 1097.9], [1594.4, 1094], [1590.8, 1100.1], [1588.3, 1102.1], [1587.8, 1105]];
