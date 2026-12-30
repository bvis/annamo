"""Cuts real windows, doors, shutters and shopfronts out of street photographs -> src/tex/parts.webp, src/buildings/parts.json, PHOTOS.md
Corners are pixels at 72 per metre on the straightened wall, starting `off` metres along. Run where fac.json, near.json, meta.json and orig/ are."""
import json,cv2,sys,numpy as np
from rect import rect
OUT=sys.argv[1]; F=json.load(open('fac.json'));M=json.load(open('meta.json'));N={r[1]:r[2] for r in json.load(open('near.json'))}
# name: wall, off, corners TL TR BR BL, metres wide and high, options: arch rise, keep (share of the height that is clear of railings), mirror, glass (x0 y0 x1 y1), depth
P=dict(
 lou1=(185,0,[72,212,216,212,217,385,72,385],1.25,2.5,dict(arch=.2,keep=.62,depth=.3)),
 bro1=(15,0,[602,138,682,140,672,238,597,236],1.75,2.3,dict(glass=[.27,.06,.72,.92],depth=.06)),
 bro2=(15,0,[606,303,660,305,660,403,604,402],1.2,2.3,dict(depth=.12)),
 lou2=(142,0,[203,153,277,151,272,226,203,226],1.25,2.5,dict(keep=.78,depth=.25)),
 gre1=(867,0,[170,208,300,222,308,428,168,428],1.7,2.55,dict(glass=[.3,.1,.74,.6],depth=.08)),
 gre2=(1663,0,[732,150,782,150,782,212,732,212],1.2,2.5,dict(keep=.6,depth=.2)),
 gre3=(867,0,[468,248,545,255,545,378,470,372],1.6,2.4,dict(glass=[.2,.08,.72,.95],depth=.06)),
 whi1=(1663,0,[736,310,792,310,790,387,736,387],1.5,1.75,dict(glass=[.3,.05,.78,.95],depth=.08)),
 rol1=(3126,0,[374,82,480,82,478,280,364,282],1.25,2.1,dict(depth=.12)),
 rol2=(1308,0,[380,205,540,203,540,310,380,310],1.6,1.25,dict(depth=.22)),
 cur1=(1307,0,[280,187,450,187,450,293,280,293],1.7,1.3,dict(glass=[.05,.1,.97,.95],depth=.2)),
 alu1=(1307,0,[572,107,826,107,826,296,574,296],2.6,2.0,dict(glass=[.05,.18,.8,.82],depth=.05)),
 arc1=(2370,0,[74,208,187,208,187,312,74,312],1.7,1.7,dict(arch=.3,glass=[.05,.38,.95,.95],depth=.3)),
 arc2=(106,0,[242,262,303,262,302,358,243,357],1.15,1.9,dict(arch=.24,depth=.25)),
 woo1=(1836,0,[822,628,890,628,904,702,834,702],1.2,1.7,dict(glass=[.08,.08,.92,.95],depth=.2)),
 bay1=(2543,2,[688,172,842,177,838,360,682,358],3,3,dict(glass=[.05,.05,.95,.7])),
 doo1=(867,0,[435,345,722,345,722,714,435,714],3.2,4.1,dict(gable=1)),
 doo2=(10,0,[90,533,160,533,160,665,90,665],1.9,3.4,dict(arch=.2,depth=.35)),
 doo3=(1980,0,[150,62,428,62,428,719,150,719],3,4,dict(arch=.42,mirror='r')),
 doo4=(16,2,[680,456,822,456,822,628,680,628],3.1,3.9,dict(arch=.42)),
 doo5=(2370,0,[385,378,492,378,492,650,385,650],3,3.8,dict(arch=.42,mirror='l')),
 doo6=(3125,0,[392,410,590,410,596,719,393,719],2.4,3.6,{}),
 shu1=(966,0,[150,440,890,440,875,719,150,719],3.3,3.2,dict(depth=.2)),
 shu2=(1663,0,[718,485,822,483,826,640,726,640],2.8,3.3,dict(depth=.15)),
 shu3=(1995,0,[278,562,355,562,354,692,276,692],2.6,3.1,dict(depth=.2)),
 shu4=(2896,0,[235,337,622,327,622,719,235,719],3.5,3.7,dict(blot=[.38,.55,.62,.665])),
 shu5=(692,0,[396,380,612,380,612,719,396,719],2.8,3.4,dict(depth=.2)),
 shu6=(972,0,[3,370,464,370,440,719,3,719],3.2,3.1,dict(depth=.25)),
 shu7=(3093,2,[612,392,836,386,844,719,620,719],3,3.3,dict(depth=.15)),
 shu8=(16,2,[264,525,362,520,362,622,264,622],2.9,3,dict(depth=.15)),
 sho1=(3169,0,[160,222,650,196,618,719,180,719],3.4,3.9,dict(sign=0.37,glass=[.06,.42,.92,.97])),
 sho2=(3126,6,[437,468,875,460,872,719,440,719],4,3.4,dict(sign=0.33,glass=[.02,.34,.8,1])),
 sho3=(937,0,[45,285,580,285,580,719,45,719],3.7,3.5,dict(sign=.3,glass=[.12,.32,1,1])),
 sho4=(1185,3,[336,240,968,240,966,719,340,719],3.7,3.6,dict(sign=0.35,glass=[.16,.42,.9,1])),
 sho5=(119,0,[4,318,692,312,692,719,4,719],3.9,3.6,dict(sign=.42,glass=[.03,.46,1,1])),
 sho6=(2007,0,[358,372,615,458,612,719,332,719],3.4,3.5,dict(sign=0.4,glass=[.02,.42,1,1])),
 sho7=(16,2,[480,480,645,472,645,628,480,628],3.6,3.5,dict(sign=0.37,glass=[.02,.4,.96,.93])),
 sho8=(867,0,[130,512,350,512,350,714,130,714],3.4,3.5,dict(sign=.31,glass=[.03,.32,.97,1])),
 sho9=(106,0,[405,470,513,470,513,706,403,706],2.7,3.9,dict(sign=0.3,glass=[.03,.5,.9,.96],arch=.25)),
 gar1=(1308,0,[382,512,776,512,752,719,382,719],3.8,3,{}),
)
def cut(n):
    j,off,q,w,h,o=P[n]; i=N[j]; k=2.6; im=cv2.imread(f'orig/{i}.jpg'); r=rect(dict(F[j],h=10.),i,M[i],im,ppm=72*k,side=1.,up=0)[0]; q=np.float32(q).reshape(4,2); q[:,0]+=off*72
    big=n[:3] in('sho','shu','doo','bay','gar'); W=512 if big else 256; H=round(W*h/w/8)*8; H=min(H,640); keep=o.get('keep',1); hh=int(H*keep); ww=W//2 if 'mirror' in o else W
    a=cv2.warpPerspective(r,cv2.getPerspectiveTransform(q*k,np.float32([[0,0],[ww,0],[ww,hh],[0,hh]])),(ww,hh),flags=cv2.INTER_AREA)
    # stitching seams of the panoramas come through as black dots
    m=((a.max(2)<4)*255).astype(np.uint8); m[:, :]=cv2.dilate(m,np.ones((3,3),np.uint8)); a=cv2.inpaint(a,m,3,cv2.INPAINT_TELEA) if 0<m.mean()<20 else a
    if 'mirror' in o: b=a[:,::-1]; a=np.hstack([b,a] if o['mirror']=='r' else [a,b])
    if keep<1:
        s=int(hh*.42); t=a[hh-s:]; l=[a]; n2=hh
        while n2<H: t=t[::-1]; l.append(t); n2+=s
        a=np.vstack(l)[:H]
    if 'blot' in o: b=o['blot']; x0,y0,x1,y1=int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H); l,r_=a[y0:y1,x0-6:x0].mean(1),a[y0:y1,x1:x1+6].mean(1); t=np.linspace(0,1,x1-x0)[None,:,None]; a[y0:y1,x0:x1]=(l[:,None]*(1-t)+r_[:,None]*t).astype(np.uint8)
    f=a.astype(np.float32)/255; lum=f.mean(2); hi=np.percentile(lum,96); lo=np.percentile(lum,2); f=np.clip((f-lo*.6)/(max(.25,hi)-lo*.6)*.86,0,1); g=f.reshape(-1,3).mean(0); f*=1+(g.mean()/g-1)*(.35 if big else .2)
    f=np.clip(f,0,1); bl=cv2.GaussianBlur(f,(0,0),1.2); f=np.clip(f+.45*(f-bl),0,1); return (f*255).astype(np.uint8)
S=3600; A=np.zeros((4096,S,3),np.uint8); x=y=rh=0; meta={}
C={n:cut(n) for n in P}
for n,a in sorted(C.items(),key=lambda t:-t[1].shape[0]):
    h,w=a.shape[:2]
    if x+w>S: x=0;y+=rh+4;rh=0
    A[y:y+h,x:x+w]=a; j,off,q,mw,mh,o=P[n]; meta[n]=dict(at=[x,y,w,h],w=mw,h=mh,**{k:v for k,v in o.items() if k not in('keep','mirror','blot')},b=F[j]['b'],x=round((F[j]['a'][0]+F[j]['z'][0])/2),z=round((F[j]['a'][1]+F[j]['z'][1])/2)); x+=w+4; rh=max(rh,h)
A=A[:y+rh]; cv2.imwrite(OUT+'/src/tex/parts.webp',A,[cv2.IMWRITE_WEBP_QUALITY,84]); json.dump(meta,open(OUT+'/src/buildings/parts.json','w'),separators=(',',':')); print(A.shape); cv2.imwrite('parts.jpg',A)
with open(OUT+'/PHOTOS.md','w') as f:
    f.write('# Photographs inside the game\n`src/tex/parts.webp` holds windows, doors, shutters and shopfronts cut from these Mapillary photographs, straightened, color-balanced and in places mirrored or extended.\nThey are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so is that file.\n\n')
    for i in sorted({N[P[n][0]] for n in P}): f.write(f"- [{i}](https://www.mapillary.com/app/?pKey={i}) by {M[i]['creator']['username']}: {', '.join(n for n in P if N[P[n][0]]==i)}\n")
