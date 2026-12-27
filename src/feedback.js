// Feedback goes by email: the page only prepares a message, and the player
// reads it and sends it. Nothing leaves the browser on its own.
import {FEEDBACK,GAME} from '#city/facts';
export const ADDRESS=FEEDBACK;

/** A link that opens the game at this spot, looking the same way. */
export function spotLink(page,{x,z,yaw,hour}) {
  const u=new URL(page), n=(v,d)=>String(+v.toFixed(d));
  u.search=''; u.hash='';
  return `${u}?at=${n(x,1)},${n(z,1)},${n(yaw,2)}&t=${n(hour,1)}`;
}

export function mailLink({version,place,link}) {
  const body=['','','',"The lines below help me find the spot. Delete them if you'd rather not share them.",
    `Place: ${place}`,`Link: ${link}`,`Game version: ${version}`].join('\r\n');
  return `mailto:${ADDRESS}?subject=${encodeURIComponent(GAME+' feedback')}&body=${encodeURIComponent(body)}`;
}

/** Keeps the pause menu's link pointing at the current spot. Call it when the menu opens. */
export function makeFeedback(now) {
  const link=document.querySelector('#mail'), copy=document.querySelector('#mailCopy'), text=document.querySelector('#mailText');
  copy.addEventListener('click',async()=>{
    try { await navigator.clipboard.writeText(ADDRESS); copy.textContent='Copied'; }
    catch { getSelection().selectAllChildren(text); copy.textContent='Press copy on your keyboard'; }
  });
  const aim=()=>{ link.href=mailLink(now()); };
  link.addEventListener('click',aim); // the time of day may have changed in the menu
  return ()=>{ aim(); copy.textContent='Copy address'; };
}
