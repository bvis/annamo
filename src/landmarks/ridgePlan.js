/* The landmarks up on the Collserola ridge, in metres from the start. No graphics here. Outlines from Overture Maps (release 2026-12-16;
   OpenStreetMap contributors, ODbL); where the amusement park's rides stand is an estimate. */
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** The church on Tibidabo: the middle of the upper church, the way its front looks, the square before it and the whole ground it takes. */
export const TEMPLE = [-3514.5, -4457], FACING = .37, PLAZA = [-3501, -4423];
export const GROUND = [[-3522.5, -4476], [-3525, -4472.7], [-3524.8, -4478.9], [-3540.7, -4481.3], [-3551.1, -4486.3], [-3557.2, -4473.8], [-3557, -4456.7], [-3538.6, -4457.6], [-3532.4, -4440.9], [-3524.5, -4437.5], [-3536.3, -4433.1], [-3523.9, -4424], [-3510.1, -4418.7], [-3495, -4424.4], [-3489.5, -4435.7], [-3489.6, -4456.8], [-3495.5, -4473.7], [-3510.9, -4475.8]];
/** The Torre de Collserola: the foot of its shaft. */
export const MAST = [-3898, -3916];
/** The Castell de Torre Baró. */
export const BARO = [1279.8, -7703.5];
export const CASTLE = [[1287.5, -7702.9], [1280.3, -7711.4], [1275.9, -7708.9], [1272.4, -7706.1], [1275, -7702.7], [1272.3, -7700.6], [1274.8, -7697.4], [1277.5, -7699.5], [1280.3, -7696.1], [1283.9, -7698.9]];
/** The rides: the Talaia's foot, the Avió's tower, the big wheel, and a spot among the tracks of the Muntanya Russa. */
export const TALAIA = [-3408, -4390], AVIO = [-3425, -4432], WHEEL = [-3385, -4447], COASTER = [-3420, -4540];
/** Its rails, as mapped. */
export const TRACKS = [
  [[-3425, -4519], [-3429, -4526], [-3435, -4530], [-3440, -4540], [-3439, -4546], [-3430, -4563], [-3430, -4571], [-3440, -4590], [-3439, -4599], [-3434, -4605], [-3423, -4608], [-3414, -4605], [-3409, -4597], [-3408, -4586], [-3414, -4577], [-3457, -4561], [-3459, -4554], [-3458, -4551], [-3423, -4507], [-3417, -4506], [-3415, -4508], [-3414, -4512], [-3423, -4548], [-3422, -4555], [-3417, -4559], [-3409, -4558], [-3406, -4550], [-3409, -4539], [-3418, -4537], [-3421, -4538], [-3426, -4545], [-3425, -4553], [-3412, -4589], [-3412, -4597], [-3418, -4603], [-3428, -4604], [-3436, -4597], [-3437, -4591], [-3425, -4575], [-3422, -4565], [-3412, -4522], [-3409, -4507], [-3408, -4495], [-3413, -4484], [-3422, -4481], [-3431, -4486], [-3432, -4495], [-3428, -4501], [-3421, -4503], [-3414, -4498], [-3414, -4492], [-3420, -4485], [-3427, -4486], [-3431, -4491], [-3431, -4501], [-3425, -4519]],
];
const spot = ([a, b], r) => (x, z) => Math.hypot(x - a, z - b) < r;
const mast = spot(MAST, 7), rides = [spot(TALAIA, 9), spot(AVIO, 7), spot(WHEEL, 9)];
/** Ground whose house on the map is drawn by hand: its walls stay solid, nothing else of it is drawn. */
export const covered = (x, z) => inside(GROUND, x, z) || inside(CASTLE, x, z) || mast(x, z);
/** The same for the plain blocks far off, where nothing else stands for the castle. */
export const unseen = (x, z) => inside(GROUND, x, z) || mast(x, z);
/** Where no tree or lamp of the map may stand. */
export const bare = (x, z) => covered(x, z) || rides.some(f => f(x, z));
const square = ([x, z], r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + a, z + b]);
/** What stops a wheel at the foot of the rides. */
export const RIDE_WALLS = [square(TALAIA, 6), square(AVIO, 3), square(WHEEL, 6)].flatMap(r => r.map((p, i) => [...p, ...r[(i + 1) % 4]]));
