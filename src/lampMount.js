// Match only walls emitted by the tile that owns the lantern. A neighbouring
// building can stream out independently, so it cannot support this bracket.
export function mountLanterns(tile) {
  return tile.W.lamps.filter(l => l[3] && l[3] !== 3).map(([x,z,a]) => ({
    pose: [x,tile.height(x,z),z,a,1], gap: .16
  }));
}

export function attachToWall(mounts,x,z,dx,dz,len,bottom,top) {
  for (const mount of mounts) {
    const [px,y,pz,a] = mount.pose;
    if (bottom > y+4.6 || top < y+5.3) continue;
    const along = (px-x)*dx + (pz-z)*dz;
    if (along < .06 || along > len-.06) continue;
    const gap = (px-x)*dz - (pz-z)*dx;
    if (Math.abs(gap) >= mount.gap || Math.sin(a)*dz - Math.cos(a)*dx < .7) continue;
    mount.gap = Math.abs(gap);
    // Embed the back half of the 6 cm mounting plate in the facade.
    mount.wall = [px-(gap+.03)*dz,y,pz+(gap+.03)*dx,Math.atan2(dz,-dx),1];
  }
}
