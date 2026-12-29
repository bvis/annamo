// Feedback goes to the repository on GitHub: the page only prepares a new issue,
// and the player reads it and sends it. Nothing is posted on its own.
import {GAME} from '#city/facts';
import {REPO} from '../shared/repo.js';

/** A link that opens the game at this spot, looking the same way. */
export function spotLink(page,{x,z,yaw,hour}) {
  const u=new URL(page), n=(v,d)=>String(+v.toFixed(d));
  u.search=''; u.hash='';
  return `${u}?at=${n(x,1)},${n(z,1)},${n(yaw,2)}&t=${n(hour,1)}`;
}

export function issueLink({version,place,link}) {
  const body=['','','',"The lines below help find the spot. An issue is public, so delete them if you'd rather not share them.",
    `Place: ${place}`,`Link: ${link}`,`Game version: ${version}`].join('\n');
  return `${REPO}/issues/new?title=${encodeURIComponent(GAME+' feedback')}&body=${encodeURIComponent(body)}`;
}

/** Keeps the pause menu's link pointing at the current spot. Call it when the menu opens. */
export function makeFeedback(now) {
  const link=document.querySelector('#report');
  const aim=()=>{ link.href=issueLink(now()); };
  link.addEventListener('click',aim); // the time of day may have changed in the menu
  return aim;
}
