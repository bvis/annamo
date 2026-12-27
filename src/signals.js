/* What a driver tells those behind: brake lights and turn signals. */
export const BRAKE=1, LEFT=2, RIGHT=4;
/** Shared by every vehicle: indicators flash about 85 times a minute. */
export const flash={value:0};
export const beat=time=>{ flash.value=(time*1.42)%1<.55 ? 1 : 0; };

/** -1 left, 1 right, 0 straight on. x is east, z south. */
export function side(dx,dz,ex,ez,least=.35) {
  const right=-ex*dz+ez*dx;
  return Math.abs(right)<least ? 0 : Math.sign(right);
}

/** Brake lights come on when slowing or standing, and stay a moment so that they never flicker. */
export function signals(c,was,dt,turn=0) {
  const slowing=dt>0 && (c.v-was)/dt<-.8;
  c.hold=slowing || c.v<.35 ? .3 : Math.max(0,(c.hold??0)-dt);
  c.flags=(c.hold>0?BRAKE:0)|(turn<0?LEFT:turn>0?RIGHT:0);
  return c.flags;
}
