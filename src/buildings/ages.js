// When a house was built. world/ages.json comes from cities/barcelona/tools/uses.py: a string for each tile, a character for each house in the
// order in which its units first name them, and under "seen" one for the houses of facades.json. A character is a step of three years.
const STEPS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
let AGES={};
export const setAges=d=>{AGES=d;};
/** The middle of the three years, or 0 if nobody knows. */
export const yearOf=c=>{ const i=STEPS.indexOf(c||'0'); return i>0 ? 1838+i*3 : 0; };
const read=(line,houses)=>{ const o=new Map(); if(line?.length===houses.length) houses.forEach((b,i)=>{ const y=yearOf(line[i]); if(y) o.set(b,y); }); return o; };
/** The houses of a tile and their years. A list that does not fit the tile is left alone. */
export const agesAt=(i,j,units=[])=>read(AGES[i+'_'+j],[...new Set(units.map(u=>u.b))]);
export const agesSeen=seen=>read(AGES.seen,Object.keys(seen).map(Number).sort((a,b)=>a-b));
