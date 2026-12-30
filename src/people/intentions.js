import { hash } from '../shared/hash.js';
import { clamp } from '../shared/numbers.js';

const INTENTIONS = {
  commute: { pace: 1.18, browse: .14, rest: 1.8 },
  errands: { pace: 1.02, browse: .95, rest: .72 },
  stroll: { pace: .85, browse: .48, rest: .8 },
  dog: { pace: .86, browse: 0, rest: 1 },
};

/** Commuters keep going. Errand walkers look into more shopfronts. */
export function intention(rhythm, seed, dog, group) {
  if (!rhythm) return undefined;
  if (dog) return INTENTIONS.dog;
  const { hour, day } = rhythm;
  const rush = day === 'weekday' && (hour >= 7 && hour < 9.5 || hour >= 16.5 && hour < 19);
  return rush && !group && seed < .66 ? INTENTIONS.commute :
    hour >= 9 && hour < 20.5 && seed < .52 ? INTENTIONS.errands : INTENTIONS.stroll;
}

/** A group shares a turn every four seconds, with a pause between speakers. */
export function speaking(time, offset, member, size) {
  const turn = time / 4 + offset * size;
  return Math.floor(turn) % size === member && turn % 1 < .8;
}

/** A short line along an open pavement. Stop at the first obstacle. */
export function queue(x, z, yaw, dx, dz, count, seed, free) {
  const people = [];
  for (let i = 0; i < count; i++) {
    const a = x + dx * i, b = z + dz * i;
    if (!free(a, b) || i && !free(a - dx * .5, b - dz * .5)) break;
    people.push({ x: a, z: b, yaw: yaw + (hash(seed, i, 8) - .5) * .38, seed: hash(seed, i, 16) });
  }
  return people;
}

/** Children and adults arrive along the frontage in pairs. Check the full lane
    before using it, since mapped entrances may sit beside parked cars or rails. */
export function schoolPair([x, z, yaw, width], seed, time, free) {
  const side = seed % 2 ? 1 : -1;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = fz * side, dz = -fx * side;
  const edge = Math.min(7.5, width * .44), range = Math.min(5, edge - 1.7);
  if (range < 2) return [];
  const age = (time + hash(seed, 36) * 55) % 18;
  if (age > 15.5) return [];
  const arriving = age < 4.8, leaving = age >= 10.1;
  const progress = arriving ? 1 - age / 4.8 : leaving ? (age - 10.1) / 5.4 : 0;
  const s = 1.4 + range * clamp(progress);
  const moving = arriving || leaving;
  const place = (across, out) => [x + dx * across + fx * out, z + dz * across + fz * out];
  const open = Array.from({ length: 5 }, (_, i) => 1.4 + range * i / 4).every(a =>
    free(...place(a, 2.4)) && free(...place(a, 3.17)));
  if (!open) return [];
  const way = moving ? Math.atan2(dx, dz) + (arriving ? 0 : Math.PI) : yaw;
  return [2.4, 3.17].map((out, i) => {
    const [x, z] = place(s, out);
    return { x, z, yaw: moving ? way : yaw - i * .38, size: i ? .73 : 1, moving, phase: s * (i ? .98 : .69), seed: hash(seed, i, 45) };
  });
}
