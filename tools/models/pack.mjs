// Packs a model for the download, with Meshopt and deflate. The JSON files stay as they are in public/models and
// cities/<name>/public/monuments; the build and the development server serve each as <name>.mesh instead (tools/city.mjs).
// Nothing is rounded: src/shared/packed.js gives back the same corners and triangles, only in another order.
import {deflateRawSync} from 'node:zlib';
import {MeshoptEncoder} from 'meshoptimizer';

/** Whether an object is one: triangles in `i`, places of three Int16 in `p`, and more lists with an entry for each corner. */
const isMesh=o=>typeof o?.i==='string' && typeof o.p==='string';
export const hasMesh=o=>o!==null && typeof o==='object' && (isMesh(o) || Object.values(o).some(hasMesh));
const raw=s=>new Uint8Array(Buffer.from(s,'base64'));

/** What does not change shape, such as the city's bicycle, only gets smaller for the way. */
export const deflate=data=>deflateRawSync(data,{level:9});

export async function pack(model) {
  await MeshoptEncoder.ready;
  const blobs=[]; let at=0;
  const put=(kind,data,...about)=>{ blobs.push(data); at+=data.length; return {$:[kind,at-data.length,data.length,...about]}; };
  function mesh(o) {
    const n=raw(o.p).length/6, wide=o.wide || n>65535, list=raw(o.i), out={...o}, counted=o.n===n;
    const ix=Uint32Array.from(wide ? new Uint32Array(list.buffer) : new Uint16Array(list.buffer));
    // Triangles that share corners follow each other, and corners come in the order they are used.
    const [to,used]=MeshoptEncoder.reorderMesh(ix,true,true);
    out.i=put('index',MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4),ix.length,(counted ? used>65535 : wide) ? 4 : 2);
    if(counted) out.n=used;
    for(const [k,v] of Object.entries(o)) if(k!=='i' && typeof v==='string') {
      const b=raw(v), own=b.length/n, step=Math.ceil(own/4)*4, all=new Uint8Array(used*step);
      if(!Number.isInteger(own)) throw Error(`"${k}" has ${b.length} bytes for ${n} corners`);
      for(let c=0;c<n;c++) if(to[c]<used) all.set(b.subarray(c*own,(c+1)*own),to[c]*step);
      out[k]=put('corners',MeshoptEncoder.encodeVertexBufferLevel(all,used,step,3,1),used,own);
    }
    return out;
  }
  /** Where each bone is at every moment, twelve floats, from walker to walker. Bone by bone instead, those who walk alike lie close enough for deflate to notice. */
  function moves(b,frames) {
    const ROW=48, bones=22, rows=b.length/ROW, walkers=rows/bones/frames, all=new Uint8Array(b.length);
    for(let w=0;w<walkers;w++) for(let f=0;f<frames;f++) for(let j=0;j<bones;j++) {
      const from=((w*frames+f)*bones+j)*ROW; all.set(b.subarray(from,from+ROW),((j*walkers+w)*frames+f)*ROW);
    }
    return put('moves',MeshoptEncoder.encodeVertexBufferLevel(all,rows,ROW,3,1),rows,ROW,frames,bones);
  }
  const walk=(v,k)=>{
    if(Array.isArray(v)) return v.map(x=>walk(x));
    if(isMesh(v)) return mesh(v);
    if(v && typeof v==='object') return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x,k)]));
    if(k==='image') return put('raw',raw(v));
    if(k==='table') return moves(raw(v),model.frames);
    return v;
  };
  const head=Buffer.from(JSON.stringify(walk(model))), size=Buffer.alloc(4); size.writeUInt32LE(head.length);
  return deflate(Buffer.concat([size,head,...blobs]));
}
