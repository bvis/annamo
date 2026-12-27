// Pick a small cast per ride. Keep children last so solo walkers and dog
// owners can sample the adult prefix without changing the pose indices.
export function cast(names, random = Math.random) {
  const take = (pattern, n) => {
    const pool = names.filter(name => pattern.test(name));
    return Array.from({length: Math.min(n, pool.length)}, () =>
      pool.splice(Math.floor(random() * pool.length), 1)[0]);
  };
  return [...take(/_Adult_|_Party_|^Sports_/, 4),
    ...take(/^(Business|Chef|Construction|Delivery|Fire|Gardener|Pilot)_/, 1),
    ...take(/^Medical_/, 1),
    ...take(/_Child_/, 4)];
}

export async function neighbours(get) {
  const read = async name => (await get('neighbours/' + name + '.json')).json();
  const names = cast(await read('index'));
  return Promise.all(names.map(async name => {
    const {image, ...body} = await read(name);
    const data = Uint8Array.from(atob(image), ch => ch.charCodeAt(0));
    const tile = await createImageBitmap(new Blob([data], {type:'image/webp'}));
    return {body, tile};
  }));
}

export function extendCast(d, walk, im, extras) {
  if (!extras.length) return {walk, im};
  const canvas = document.createElement('canvas');
  canvas.width = im.width;
  canvas.height = im.height * 9/8;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(im, 0, 0);
  const size = d.frames * 22 * 12, rider = d.people.pop();
  const table = new Float32Array(walk.length + extras.length * size);
  table.set(walk.subarray(0, -size));
  table.set(walk.subarray(-size), table.length - size);
  extras.forEach(({body, tile}, slot) => {
    ctx.drawImage(tile, slot * im.width/10, im.height, im.width/10, im.height/8);
    tile.close();
    // Rocketbox shares a bind pose. Scale the gait translations and
    // distance per cycle by leg length, keeping joint rotations intact.
    const source = (body.name.includes('Female') ? 0 : 8) + slot % 8;
    const template = d.people[source], scale = body.joints[0][1]/template.joints[0][1];
    const start = d.people.length * size;
    for (let i=0; i<size; i++) table[start+i] = walk[source*size+i] * (i%4===3 ? scale : 1);
    d.people.push({...body, slot, child:body.name.includes('_Child_'), stride:template.stride*scale});
  });
  d.people.push(rider);
  im.close();
  return {walk:table, im:canvas};
}

export function atlasUV(uv, slot) {
  for (let i=0; i<uv.length; i+=2) {
    if (slot === undefined) uv[i+1] = Math.round(uv[i+1]*8/9);
    else {
      uv[i] = Math.round((slot*65535+uv[i])/10);
      uv[i+1] = Math.round((8*65535+uv[i+1])/9);
    }
  }
  return uv;
}

// A disk is convex, so checking every corner also covers every segment.
// Leave room for walkers to step aside without crossing the 125 m boundary.
export function hospitalRoute(route, hospitals) {
  return hospitals.some(([,x,z]) => route.length > 0 &&
    route.every(([a,b]) => (x-a)**2 + (z-b)**2 <= 120**2));
}
