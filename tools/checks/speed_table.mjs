// The table of tools/checks/speed_check.mjs. Each run is an object with a number for every line below.
const n=(v,d)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
/** `enough`: from which share on a difference counts. Times waver from run to run, counts hardly. */
export const LINES=[
  {key:'frame',name:'Script per frame, typical',show:v=>n(v,1)+' ms',enough:.15},
  {key:'slow',name:'Script per frame, slowest 5%',show:v=>n(v,1)+' ms',enough:.2},
  {key:'streets',name:'Building streets on the way',show:v=>n(v,1)+' s',enough:.25},
  {key:'ready',name:'Start, without the drawing',show:v=>n(v,1)+' s',enough:.15},
  {key:'draws',name:'Draw calls per frame',show:v=>n(v,0),enough:.02},
  {key:'triangles',name:'Triangles per frame',show:v=>n(v,0)+'k',enough:.02},
  {key:'peak',name:'Triangles, heaviest 5% of frames',show:v=>n(v,0)+'k',enough:.02},
  {key:'shaders',name:'Shaders at the start',show:v=>n(v,0),enough:.02},
  {key:'late',name:'Shaders built while riding',show:v=>n(v,0),enough:.02},
  {key:'loaded',name:'Download',show:v=>n(v,1)+' MB',enough:.02}];

const median=l=>{ const s=[...l].sort((a,b)=>a-b), m=s.length>>1; return s.length%2 ? s[m] : (s[m-1]+s[m])/2; };

/** -1: clearly less than before, 1: clearly more, 0: no telling. Clear means far enough apart, and no run of one side among those of the other. */
export function compare(now,before,enough) {
  const a=median(now), b=median(before);
  if(Math.abs(a-b)<=enough*Math.abs(b)) return 0;
  return Math.min(...now)>Math.max(...before) ? 1 : Math.max(...now)<Math.min(...before) ? -1 : 0;
}

export function table(city,now,before) {
  const of=(runs,k)=>runs.map(r=>r[k]);
  if(!before) return [`### ${city}`,'','| | This build |','|---|---:|',...LINES.map(l=>`| ${l.name} | ${l.show(median(of(now,l.key)))} |`)].join('\n');
  const rows=LINES.map(l=>{
    const a=of(now,l.key), b=of(before,l.key), way=compare(a,b,l.enough), from=median(b), to=median(a);
    const change=way ? `${way>0 ? '🔺 +' : '🟢 −'}${from ? n(Math.abs(to/from-1)*100,0)+'%' : l.show(Math.abs(to-from))}` : 'same';
    return {way,text:`| ${l.name} | ${l.show(from)} | ${l.show(to)} | ${change} |`};
  });
  const more=rows.filter(r=>r.way>0).length, less=rows.filter(r=>r.way<0).length;
  const sum=more || less ? [more && `${more} heavier`,less && `${less} lighter`].filter(Boolean).join(', ') : 'no clear difference';
  return [`### ${city}: ${sum}`,'','| | Before | After | Change |','|---|---:|---:|---:|',...rows.map(r=>r.text)].join('\n');
}
