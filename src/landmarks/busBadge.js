/** The oval with the operator's name that many buses wear, for BUS_BADGES in a city's scenery.js. */
export const ovalBadge = name => ({
  width: 1.04,
  draw(ctx) {
    ctx.scale(2, 1);
    ctx.translate(0, 8);
    ctx.strokeStyle = ctx.fillStyle = 'white';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(128, 56, 123, 51, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.font = 'italic bold 75px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, 124, 82, 186);
  },
});
