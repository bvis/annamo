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
