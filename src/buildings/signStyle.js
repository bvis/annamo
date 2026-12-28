import {hash} from '../shared/hash.js';
import {DINING} from '#city/facts';
import {KINDS,POST} from './trades.js';
import {displayRoom} from './shopRooms.js';

const fonts=['pacifico','oswald','playfair-display'];
let ready;
export function loadSignFonts(){
  return ready??=Promise.allSettled(fonts.map(async family=>{
    const face=new FontFace(family,'url(./fonts/'+family+'.woff2)');
    document.fonts.add(await face.load());
  }));
}
const dining=[
  ['#50342c','#ffe1b3'],
  ['#1a3731','#edcb89'],
  ['#e7d6ba','#403026'],
  ['#842e24','#fff1d2']
].map((colors,i)=>[...colors,DINING[i]]);
// A shop keeps its fittings through tile reloads and changes of time.
export function fittings(type,seed) {
  const shape=Math.floor(hash(seed,type,42)*5);
  return {
    depth:[.055,.15,.08,.105,.065][shape],
    framed:shape===2, cabinet:shape===1, rails:shape===3,
    blade:type!==5 && shape===4,
    lit:hash(seed,type,73)<.66
  };
}
const enamel=[
  ['#172f3d','#ecbf79'],['#7c2933','#ffe8d0'],['#eee1c9','#273b31'],
  ['#203e36','#f6efdb'],['#272228','#ffc5ae'],['#dadfd8','#264d66']
];
export function lettering(g,name,type,seed){
  const room=displayRoom(type,name,seed);
  const k=KINDS[type];
  let [face,ink,title]=(type===0 && dining[room])||[k.face,k.ink,k.title];
  const kit=fittings(type,seed);
  if(type!==5 && type!==POST && hash(seed,type,38)<.48) [face,ink]=enamel[Math.floor(hash(seed,type,48)*enamel.length)];
  const text=name||title;
  const mixed=text.toLowerCase().replace(/(^|[ ’-])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
  const style=Math.floor(hash(seed,type,94)*8);
  g.textBaseline='middle';
  g.textAlign='center';
  g.font=['25px pacifico,cursive','30px oswald,sans-serif','26px playfair-display,serif',
    'bold 24px system-ui','italic bold 27px Georgia,serif','bold 23px monospace',
    'italic 31px playfair-display,serif','bold 28px oswald,sans-serif'][style];
  g.letterSpacing=['0px','2px','1.8px','.4px','.3px','1px','0px','3px'][style];
  const label=style===0||style===4||style===6?mixed:text.toUpperCase();
  g.fillText(label,160,style===0?30:32,style===2?234:284);
  if(style===2) for(const x of [25,295]){
    g.save();g.translate(x,32);g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6);g.restore();
  }
  if(style===7) g.fillRect(88,51,144,1.8);
  return {face,ink,...kit};
}
