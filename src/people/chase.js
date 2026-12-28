// The regular walking path stays frozen while its walker is pursuing the rider.
export function chase(q, me, dt, walls, impact) {
  const x = me.x - q.x, z = me.z - q.z, d = Math.hypot(x,z);
  if (!q.hunt && d > 38) return false;
  if (d > 62) { q.hunt = false; q.recoil = 0; return false; }
  q.hunt = true;
  const nx = d ? x/d : -Math.sin(me.yaw), nz = d ? z/d : Math.cos(me.yaw);
  if (d < 1.24 && !(q.recoil > 0) && me.h < 1.25) {
    q.recoil = 1.35;
    q.kx = -nx;
    q.kz = -nz;
    impact();
  }
  q.recoil = Math.max(0,(q.recoil || 0)-dt);
  const kick = Math.max(0, q.recoil-.88)*27;
  const run = q.recoil ? 0 : 2.45 + q.tone*1.35;
  q.x += dt*(kick ? kick*q.kx : nx*run);
  q.z += dt*(kick ? kick*q.kz : nz*run);
  walls.out(q,.26);
  q.ph = (q.ph + run*dt*.51)%1;
  q.yaw = Math.atan2(-nx,-nz);
  q.lift = kick ? .45*Math.sin(Math.PI*(q.recoil-.88)/.47) : 0;
  return true;
}
