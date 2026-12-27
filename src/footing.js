/* Where a house stands on a slope. The map gives a house one floor for all its walls, but the pavement climbs along them. Shops, doors
   and windows of the ground floor therefore start at the pavement before them, bay by bay, and end under the same line; a wall that
   stands a whole floor higher or lower than the house takes a floor less or gets one more. All heights count from the floor of the house. */
export const GROUND_FLOOR = 4.6;
/** How a wall divides: `base`, where the floors over the ground floor begin, and `floors`, how many there are.
    `at` is the height of the pavement along the wall, `top` that of the house. */
export function storeys(top, at, storey) {
  const base = Math.min(top, GROUND_FLOOR), above = top - base < 1 ? 0 : Math.max(1, Math.round((top - base) / storey)), high = above ? (top - base) / above : storey;
  const off = Math.min(above, Math.max(Math.round(at / high), Math.ceil((at + 2.7 - base) / high))); // floors that are under the street here, or missing below
  return off ? { base: above === off ? top : base + off * high, floors: above - off } : { base, floors: above };
}
/** Where one bay of the ground floor begins and ends, or null if too little of it is over the pavement to hold a door. */
export function bayOf(base, at) { const h = base - at; return h < Math.min(2.2, base * .7) ? null : { y: at, top: h > 5.4 ? at + 4.9 : base }; }
