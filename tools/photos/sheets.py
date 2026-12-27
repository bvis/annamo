import json,cv2,numpy as np,os
F=json.load(open('fac.json')); R={r[0]:r for r in json.load(open('best.json'))}; by={}
for j,r in R.items():
    f=F[j]; s=r[1]+.02*min(20,f['L'])
    if f['L']<5: continue
    if f['b'] not in by or s>by[f['b']][0]: by[f['b']]=(s,j)
L=[(b,j,s) for b,(s,j) in by.items() if s>.05]; L.sort(key=lambda t:(-(t[2]>.45),t[1])); print(len(by),len(L),sum(t[2]>.45 for t in L))
S=.72; Hr=238; rows=[];row=[];w=0;idx=[]; sheets=[]
def flush():
    global rows
    if rows: k=len(sheets); cv2.imwrite(f'S{k:02d}.jpg',np.vstack(rows),[1,86]); sheets.append(1); rows=[]
for b,j,s in L:
    o=cv2.imread(f'fc/{j}.jpg'); o=o[14*1:]; sc=min(S,(Hr-2)/o.shape[0]); y0=int(14*3*sc); m=int(21*sc); o=cv2.resize(o,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
    if o.shape[1]>330: o=o[:,:330]
    cv2.line(o,(m,y0),(m+8,y0),(0,0,255),1); cv2.line(o,(o.shape[1]-m-8,y0),(o.shape[1]-m,y0),(0,0,255),1); 
    for x in (m,o.shape[1]-m): cv2.line(o,(x,o.shape[0]-14),(x,o.shape[0]),(0,0,255),1)
    cv2.rectangle(o,(0,0),(34,12),(0,0,0),-1); cv2.putText(o,str(j),(1,10),0,.38,(0,255,255),1,cv2.LINE_AA)
    o=cv2.copyMakeBorder(o,Hr-o.shape[0],0,0,3,cv2.BORDER_CONSTANT)
    if w+o.shape[1]>1880: rows.append(cv2.copyMakeBorder(np.hstack(row),0,0,0,1880-w,cv2.BORDER_CONSTANT)); row=[];w=0
    if len(rows)==4: flush()
    row.append(o); w+=o.shape[1]
rows.append(cv2.copyMakeBorder(np.hstack(row),0,0,0,1880-w,cv2.BORDER_CONSTANT)); flush(); print('sheets',len(sheets))
