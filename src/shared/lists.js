/* Things sorted into lists by a key, such as the square of the map they stand in. */
/** The list a map keeps under a key; a new one where there is none yet. */
export const listAt = (map, key) => {
  let list = map.get(key);
  if (!list) map.set(key, list = []);
  return list;
};
/** Rows by the square of the map they stand in, `size` metres wide. `at` says in which columns their x and z are. */
export function bySquare(rows, size, [x, z] = [0, 2]) {
  const squares = new Map();
  for (const r of rows) listAt(squares, Math.floor(r[x] / size) + ',' + Math.floor(r[z] / size)).push(r);
  return squares;
}
