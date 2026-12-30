// The survey stays in one editable file. Serve it in the same 2x2 groups as the streets.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function roofGroups(catalogue) {
  const groups=new Map();
  for(const [key,rows] of Object.entries(catalogue)) {
    if(!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid roof tile '+key);
    const file=key.split('_').map(n=>Math.floor(Number(n)/2)).join('_')+'.json';
    if(!groups.has(file)) groups.set(file,{});
    groups.get(file)[key]=rows;
  }
  return groups;
}

export function withRoofs(file,group) {
  const tiles=JSON.parse(readFileSync(file,'utf8'));
  for(const [key,rows] of Object.entries(group)) {
    if(!tiles[key]) throw Error('No street tile '+key+' in '+file);
    tiles[key].roofs=rows;
  }
  // Preserve signed zero in the original street geometry.
  return JSON.stringify(tiles,(_,v)=>Object.is(v,-0) ? JSON.rawJSON("-0") : v);
}

export function packRoofs(world,groups) {
  for(const [name,group] of groups) {
    const file=join(world,name);
    writeFileSync(file,withRoofs(file,group));
  }
}
