import { LATITUDE } from '#city/facts';

const LAT = LATITUDE * Math.PI / 180;
const MOON_DEC = -12 * Math.PI / 180;

/**
 * Unit vector toward the moon over the city at local solar hour `h` (0..24).
 * Arches across the southern sky at night (rising ESE at dusk,
 * culminating S around midnight, setting WSW toward dawn).
 */
export function moonDirection(hour) {
  const H = ((hour + 12) % 24 - 13.9) * Math.PI / 12;
  const sa = Math.sin(LAT) * Math.sin(MOON_DEC) + Math.cos(LAT) * Math.cos(MOON_DEC) * Math.cos(H);
  const e = -Math.cos(MOON_DEC) * Math.sin(H);
  const n = Math.cos(LAT) * Math.sin(MOON_DEC) - Math.sin(LAT) * Math.cos(MOON_DEC) * Math.cos(H);
  // Lift slightly so the full moon clears the rooftops during evening/night hours.
  const y = sa + .36;
  const len = Math.hypot(e, y, -n) || 1;
  return [e / len, y / len, -n / len];
}

/** For whoever flies: from 0 just off the ground to 1 at 150 m above it. */
const aloft = up => Math.min(1, Math.max(0, (up - 10) / 140));
/** How thick the haze is `up` metres above the ground: from up there one looks out over the town. With the end of the world only `edge`
    metres away it stays thick enough to hide it. */
export const haze = (up, edge = Infinity) => Math.max(.00096 - .00065 * aloft(up), Math.min(.00096, 1.4 / Math.max(1, edge)));
/** How far out the houses of the far town stand: `street` metres seen from the street, `high` from up where the haze is thin. */
export const outlook = (street, high, up) => street + (high - street) * aloft(up);
