import detected from './panes.json';

// Manual outlines for the repeated upper floors near Sepúlveda. Stored
// separately so rerunning tools/assets/skin/panes.py preserves the annotations.
const panes={...detected,36:[...detected[36]],37:[...detected[37]]};
for(const y of [23,108,193,278,363]){
  for(const [x,w] of [[4,17],[56,25],[128,15]])
    panes[36].push([1415+x,14+y,w,42,0]);
}
for(const x of [18,77,117]) panes[36].push([1415+x,456,20,45,0]);
for(const y of [53,139,220,303,382]){
  panes[36].push([1667+37,980+y,34,40,0],[1667+99,980+y,27,34,0]);
}
for(const y of [300,397]) panes[37].push([865+275,1047+y,37,42,0]);
export default panes;
