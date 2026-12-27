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
