import {THREE,box,merge} from '../shared/util.js';
import {dress,join,GLASS} from './fleet.js';

const black='#191d20',white='#e8e8e2',glass='#182329';

// Barcelona trim and placards follow the actual window openings of each import.
export function coachMeshes(model,flex){
  const w=flex?1.245:1.291, rear=flex?12:5.94;
  const trim=[],panes=[],lights=[];
  const front=flex?-5.95:-5.925;
  const top=flex?2.77:3.08;
  trim.push(box(2.22,.38,.064,0,top-.25,front,black),
    box(.51,.113,.035,0,.49,-6.025,white),
    box(.52,.114,.046,0,.53,rear+.064,white));
  // The downloaded rigid model embeds its windshield behind its front fascia.
  if(!flex) panes.push(box(2.12,1.42,.022,0,1.92,front,glass));
  trim.push(box(.032,1.34,.04,.57,1.94,front-.022,black));
  for(const s of [-1,1]){
    const x=s*w;
    for(const [a,b] of flex?[[-5.55,2.77],[4.3,11.67]]:[[-5.42,5.51]]){
      const size=b-a,mid=(a+b)/2;
      trim.push(box(.026,.151,size,x,top-.12,mid,white),
        box(.03,.057,size,x,1.23,mid,black));
      if(flex) for(let j=1;j<6;j++)
        trim.push(box(.032,1.4,.066,x,1.94,a+j*size/6,black));
    }
    lights.push(box(.2,.064,.045,s*.934,top-.12,front,white));
    trim.push(box(.16,.42,.058,s*1.03,.86,rear,black));
  }
  for(const z of flex?[-4.88,.21,7.02,10.15]:[-5,-.38]){
    const h=flex?1.8:2.08;
    trim.push(box(.036,h+.12,1.25,w+.012,.38+h/2,z,black));
    for(const s of [-1,1]) panes.push(box(.02,h,.525,w+.04,.38+h/2,z+s*.294,glass));
  }
  for(let i=0;i<5;i++) trim.push(box(1.38,.043,.05,0,.76+i*.079,rear+.052,black));
  const detail=[dress(merge(trim),{rough:.38}),dress(merge(panes),{rough:GLASS}),dress(merge(lights),{lamp:1})];
  const geos=model.lods.map(([base],i)=>{
    const g=base.clone();
    if(flex) g.translate(0,0,3);
    return i===2?g:join([g,...detail]);
  });
  return [...geos,geos[2]];
}
