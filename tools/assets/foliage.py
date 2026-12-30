"""Twigs with leaves for the trees: python tools/assets/foliage.py unpacked_dir src/tex
unpacked_dir holds LeafSet021 and LeafSet014 of ambientCG (CC0, 1K-JPG), each in a folder of its own name.

foliage.webp, 1024 x 1024. Above, a twig of a plane tree and one with small pointed leaves; both grow from the middle of
their lower edge, 1.5 m in 480 pixels. Below, a mass of the same twigs for trees far off. The two strips at the foot
are bark for the branches: plane trees left, all others right. src/nature/crown.js reads the same places."""
import sys,random,math
from PIL import Image,ImageOps,ImageDraw,ImageChops
S,O=sys.argv[1:3]; random.seed(8); T=512; STRIP=32
def leaves(a,cols,rows):
    c=Image.open(f'{S}/{a}/{a}_1K-JPG_Color.jpg').convert('RGB'); m=Image.open(f'{S}/{a}/{a}_1K-JPG_Opacity.jpg').convert('L'); w,h=c.width//cols,c.height//rows; out=[]
    for i in range(cols*rows):
        b=(i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h); a=m.crop(b); on=a.point(lambda v:255 if v>40 else 0); tall=[y for y in range(h//4,3*h//4) if on.getpixel((w//2,y))]
        ImageDraw.floodfill(on,(w//2,tall[len(tall)//3]),128); a=ImageChops.multiply(a,on.point(lambda v:255 if v==128 else 0)); box=a.getbbox() # without scraps of its neighbors
        g=ImageOps.autocontrast(ImageOps.grayscale(c.crop(b)),cutoff=2,mask=a.point(lambda v:255 if v>128 else 0)); out.append((g.crop(box),a.crop(box)))
    return out
def leaf(card,L,x,y,angle,size,t):
    """One leaf whose stalk ends at x, y. angle: 0 points up, clockwise. t: 0 in the shade below, 1 on top."""
    g,a=random.choice(L); k=size/a.height; wide=max(4,int(a.width*k*random.uniform(.72,1)))
    dark=(28+int(28*t),44+int(34*t),16+int(8*t)); lite=(118+int(50*t),142+int(42*t),58+int(20*t))
    q=ImageOps.colorize(g,dark,lite).convert('RGBA'); q.putalpha(a); q=q.resize((wide,int(size)),3)
    pad=Image.new('RGBA',(2*int(size)+2,)*2,(70,92,40,0)); pad.paste(q,(pad.width//2-wide//2,pad.height//2-int(size))); pad=pad.rotate(-angle,3)
    card.alpha_composite(pad,(int(x)-pad.width//2+T//2,int(y)-pad.height//2+T//2))
def twig(L,size,gap):
    """A stem that bends a little, side twigs left and right, and leaves all along them."""
    M=2 # drawn at twice the size
    card=Image.new('RGBA',(T*2,T*2),(70,92,40,0)); wood=ImageDraw.Draw(card); todo=[]
    def grow(x,y,a,length,width,depth):
        n=int(length/gap); side=random.choice((-1,1))
        for i in range(n+1):
            r=math.radians(a); X,Y=x+math.sin(r)*gap,y-math.cos(r)*gap
            wood.line((x+T//2,y+T//2,X+T//2,Y+T//2),fill=(84,72,50,255),width=max(2,round(width*(1-i/(n+1)*.7)))); x,y=X,Y; a+=random.uniform(-5,5)-(a*.03 if depth else a*.12); side=-side; f=i/max(1,n)
            if depth==0 and .1<f<.86: grow(x,y,a+side*random.uniform(42,62),length*(.47-.27*abs(f-.38)),width*.55,1)
            if depth or f>.3: todo.append((x,y,a+side*random.uniform(38,80),size*random.uniform(.72,1.08)))
        todo.append((x,y,a+random.uniform(-12,12),size))
    grow(T/2,T-2,0,T*.77,6,0); random.shuffle(todo); todo=[p for p in todo if 12<p[0]<T-12 and 12<p[1]<T-14]
    for k,p in enumerate(todo): leaf(card,L,*p,(k+.5)/len(todo))
    card=card.crop((T//2,T//2,T//2+T,T//2+T)); print(len(todo),'leaves,',round(sum(v>107 for v in card.getchannel('A').tobytes())/T/T,2),'filled'); return card
def mass(t,h):
    card=Image.new('RGBA',(T,T),(70,92,40,0))
    for i in range(15):
        s=random.randint(230,300); q=t.resize((s,s),3); a=i*137.5; r=112*math.sqrt((15-i)/15); q=q.rotate(-a,3,expand=True)
        x,y=T/2+math.sin(math.radians(a))*r,T/2-math.cos(math.radians(a))*r; card.alpha_composite(q,(int(min(max(x-q.width/2,0),T-q.width)),int(min(max(y-q.height/2,0),T-q.height))))
    return card.resize((T,h),3)
def bark(n,k):
    im=Image.open(f'{O}/{n}.webp').convert('RGB'); s=im.resize((T,T),3).crop((0,100,T,100+STRIP)); return s.point(lambda v:min(255,int(v*k))).convert('RGBA')
lobed=twig(leaves('LeafSet021',4,2),92,25); small=twig(leaves('LeafSet014',3,2),54,17)
sheet=Image.new('RGBA',(2*T,2*T),(78,100,42,0))
for i,(t,b) in enumerate(((lobed,bark('bark',.82)),(small,bark('plane',1)))):
    sheet.paste(t,(i*T,0)); sheet.paste(mass(t,T-STRIP),(i*T,T)); sheet.paste(b,(i*T,2*T-STRIP))
# no dark rims: colour runs on under the clear parts
a=sheet.getchannel('A'); flat=Image.new('RGB',sheet.size,(78,100,42)); flat.paste(sheet.convert('RGB'),mask=a); flat.putalpha(a); flat.save(f'{O}/foliage.webp',quality=86,method=6,exact=True)
