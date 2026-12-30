import {TRADES} from '#city/facts';
// Every kind of business the census tells apart, by row number. The same
// numbers are written into trades.json by tools/world/build_trades.py, or by a city's own
// tools/trades.py where it has one, as Barcelona does.
//   title   for a recorded business without a name of its own: TRADES in the city's facts.js, in this order
//   trim    the woodwork or aluminium; face: the board over it; ink: its letters
//   room    what stands behind the glass (a row in interiors.js)
//   awning  how often one hangs over the window
const row=(trim,face,ink,room,awning=.12)=>({trim,face,ink,room,awning});
export const KINDS=[
  row('#463531','#bdad94','#463531',0,.57),
  row('#684330','#d6c6a9','#684330',1,.32),
  row('#29484a','#afb7ad','#29484a',2,.2),
  row('#4a4641','#c5bdb1','#4a4641',3),
  row('#42513c','#c4bc9a','#42513c',4,.6),
  row('#255544','#c9d2c3','#255544',5,.08),
  row('#373d41','#8a8983','#373d41',6,.18),
  row('#4b3930','#b7ab96','#4b3930',7),
  row('#23262a','#2b2d30','#efe6d6',10,.08),
  row('#5b625f','#2f6b3c','#f4f1e2',12,.03),
  row('#4d565e','#24405f','#eef2f4',11,0),
  row('#6d7274','#e6e4dd','#27506e',11,.05),
  row('#9aa3a3','#e9ecea','#1f6a70',22,0),
  row('#575c5e','#a8a79f','#30363a',11,.04),
  row('#3b3229','#26292d','#d9bf86',13,.1),
  row('#6f6a60','#a8352b','#fbf3dc',14,.14),
  row('#7f8c92','#3b7fa3','#f5fafb',15,.05),
  row('#a9aaa5','#8e2b2a','#f8f1e4',16,.42),
  row('#3d5a41','#dcd9c4','#3d5a41',17,.4),
  row('#4b4d4e','#59676f','#f0efe9',18,0),
  row('#5a3a22','#5a3320','#eebf45',2,.1),
  row('#69757c','#d9d5c9','#4b4356',23,0),
  row('#2d2f31','#3a3c3e','#eee9de',19,.05),
  row('#39302b','#b9502a','#fff3d2',20,.22),
  row('#4a5158','#1f5f8a','#f2f7fa',21,.03),
  row('#2a2b2d','#35363a','#cfcabd',6,0),
  row('#7c776d','#b4aea1','#4a463f',6,0),
  row('#4d565e','#f3c613','#12356f',11,0),
].map((k,i)=>({title:TRADES[i],...k}));
export const VACANT=26, POST=27;
// Where the census has nothing, a window that names no trade. Plain displays,
// offices and covered glass are what most of the unrecorded doors turn out to be.
const quiet=[6,6,13,13,13,25,6,14,21,6,25,14];
export const unknown=seed=>quiet[Math.floor(seed/7)%quiet.length];
