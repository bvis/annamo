# stage E: the Rondas on the sheets of the big map
from paths import *
import json,pickle,numpy as np,cv2,sys
S=WORK; B=pickle.load(open(S+'b.pkl','rb')); X=B['X']
import pieces
im=pieces.read_map(WORLD.rstrip('/')); X0,Z0=json.load(open(WORLD+'city.json'))['rect'][:2]
P=lambda q:np.round((np.asarray(q)-(X0,Z0))/pieces.PX*16).astype(np.int32)
def draw(L,col,grow):
    m=np.zeros(im.shape[:2],np.uint8)
    for w in L:
        for i in range(len(w['L'])-1): c=np.array([w['Lf'][i],w['R'][i],w['R'][i+1],w['Lf'][i+1]]); cv2.fillConvexPoly(m,P(c),255,cv2.LINE_AA,4); cv2.polylines(m,[P(c)],True,255,grow,cv2.LINE_AA,4)
    a=m[...,None]/255.; im[:]=np.round(im*(1-a)+np.array(col)[None,None]*a).astype(np.uint8)
UND=lambda w:w['t'].get('tunnel') in('yes','covered'); own=[w for w in X if w['k']=='way']; big=[w for w in own if w['t']['highway'] in('trunk','motorway','trunk_link','motorway_link') or UND(w)]
draw([w for w in big if UND(w)],(168,222,246),1); draw([w for w in big if not UND(w)],(69,150,196),3); draw([w for w in big if not UND(w)],(92,193,241),1)
print('map pieces',pieces.save_map(WORLD.rstrip('/'),im))
