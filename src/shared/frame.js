/** Turns degrees into a city's metres, x east and z south. `lat` and `lon` are those of its frame.json; tools/lib/frame.py counts alike. */
export function metres({ lat, lon }) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 111130;
  return (x, z) => [(x - lon) * kx, (lat - z) * ky];
}
