/* A picture the game made itself is read by nobody once the graphics card has it. A phone is short of memory, so there the
   page's own copy goes then. It cannot be sent up a second time: this is only for what stays on the card. */
export const PHONE = { spare: false }; // set by renderer.js
export function spent(texture) {
  if (PHONE.spare) texture.onUpdate = () => {
    texture.onUpdate = null;
    const image = texture.image;
    if (image.data) image.data = null; else image.width = image.height = 1;
  };
  return texture;
}
/** Square sheets of `s` dots a side, four channels each and one after the other, at half the size. */
export function halved(d, s) {
  const h = s / 2, row = s * 4, n = d.length / (s * row), o = new Uint8Array(d.length / 4);
  for (let k = 0, j = 0; k < n; k++) for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) {
    const i = ((k * s + y * 2) * s + x * 2) * 4 + c;
    o[j++] = (d[i] + d[i + 4] + d[i + row] + d[i + row + 4] + 2) >> 2;
  }
  return o;
}
