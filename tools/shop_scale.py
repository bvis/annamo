"""How large and how deep the rooms behind the shop windows are. Usage: python tools/shop_scale.py (needs numpy and pillow; takes a second)
Reads the packed shop and home depth sheets and prints ROOMS (0–47) and FLATS (48–63). Run it again when the pictures change, after measuring them anew by hand.
The depth map only says what is nearer than what. A level floor gives the rest: in a picture its nearness grows evenly from
nothing at the horizon, so the slope tells how near the back wall is and how many heights of the eye the picture is wide.
An object of known size, or else an eye at 1.4 m, turns that into metres. Where both are known, the mean of the two counts."""
import os,numpy as np
from PIL import Image
D=np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','shopDepth.webp')).convert('RGB'))[:,:,0]/255.
EYE=1.4
# Per picture, as shares of it from the left and from the top: the horizon; a stretch of bare floor (left, right, top, bottom);
# an object (left, right, top, bottom, its width in metres), or None.
HAND=[
 (.50,(.45,.65,.62,1),(.02,.18,.80,.95,.42)),   # restaurant: chair
 (.45,(.82,.95,.62,1),(.49,.655,.73,.78,.36)),  # bar: stool
 (.49,(.35,.60,.62,1),(.02,.21,.84,.88,.36)),   # cafe: stool
 (.45,(.52,.75,.75,1),(.02,.27,.75,.90,.42)),   # pizzeria: chair
 (.47,(.50,.70,.62,1),(.05,.30,.74,.86,.50)),   # bakery: basket
 (.49,(.12,.35,.70,1),None),                    # pastry shop
 (.44,(.34,.43,.72,1),(.45,.68,.60,.85,.62)),   # wine shop: barrel
 (.43,(.10,.40,.72,1),None),                    # take-away
 (.43,(.55,.80,.62,1),None),                    # greengrocer
 (.45,(.50,.75,.62,1),(.175,.275,.84,.96,.28)), # florist: bucket
 (.42,(.12,.40,.70,1),None),                    # bookshop
 (.45,(.40,.68,.60,1),None),                    # supermarket
 (.48,(.10,.45,.72,1),(.60,.76,.63,.69,.32)),   # clothes: handbag
 (.44,(.62,.80,.68,1),(.35,.61,.72,.80,.60)),   # shoes: bench
 (.37,(.10,.40,.65,1),(.50,.83,.68,.76,.68)),   # barber: chair
 (.39,(.42,.95,.90,1),(.445,.735,.68,.71,.85)), # furniture: coffee table
 (.51,(.33,.75,.77,1),(.35,.65,.60,.72,1.5)),   # pharmacy: counter
 (.49,(.50,.75,.68,1),(.21,.37,.67,.77,.48)),   # office: chair
 (.50,(.60,.85,.75,1),(.32,.56,.72,.85,.52)),   # agency: chair
 (.50,(.22,.45,.70,1),(.74,.92,.55,.61,.52)),   # clinic: screen
 (.46,(.38,.62,.70,1),None),                    # jeweller
 (.38,(.60,.78,.65,1),(.0,.155,.40,.64,.38)),   # souvenirs: bag
 (.46,(.45,.75,.70,1),(.47,.625,.30,.45,.70)),  # laundry: dryer
 (.37,(.30,.42,.65,1),(.28,.47,.30,.58,.90)),   # butcher: door
 (.51,(.38,.72,.75,1),(.40,.775,.22,.34,1.83)), # garage: car
 None,                                          # tobacconist
 (.43,(.45,.70,.55,1),(.77,1,.65,.70,.85)),     # gym: treadmill
 (.44,(.42,.62,.75,1),(.18,.70,.61,.64,1.6)),   # phones: table
 (.52,(.55,.85,.86,1),(.72,.92,.42,.60,.68)),   # bicycles: wheel
 (.44,(.50,.75,.70,.77),(.065,.32,.68,.80,.315)), # records: sleeve
 (.45,(.45,.70,.70,1),None),                    # hardware
 (.45,(.40,.55,.82,.95),(.27,.46,.64,.76,.48))] # optician: chair
HAND += [
 (.48,(.43,.57,.64,.98),(.17,.34,.82,.86,.44)), # restaurant chair
 (.48,(.57,.69,.70,.99),(.16,.36,.88,.92,.37)), # bar stool
 (.49,(.48,.65,.71,.99),None), # roastery
 (.49,(.42,.58,.67,.99),(.10,.26,.84,.88,.43)), # pizza chair
 (.50,(.48,.61,.66,.99),None), # bakery
 (.49,(.49,.71,.69,.99),None), # cakes
 (.46,(.46,.60,.65,.99),None), # greengrocer
 (.47,(.51,.67,.62,.99),(.10,.24,.87,.94,.33)), # florist bucket
 (.48,(.55,.65,.66,.98),None), # books
 (.45,(.44,.55,.60,.99),None), # supermarket
 (.48,(.20,.32,.78,.99),(.36,.63,.675,.70,1.05)), # clothes table
 (.45,(.38,.54,.60,.99),None), # salon
 (.46,(.36,.63,.68,.99),(.42,.65,.54,.64,.95)), # pharmacy
 (.46,(.43,.60,.61,.99),(.065,.30,.71,.78,.53)), # agency
 (.47,(.52,.62,.70,.99),None), # furniture
 (.46,(.40,.55,.62,.99),None), # dentist
]
# Floor samples of the additional flats. Where a table or bed blocks the
# floor use its size to estimate the camera directly (see FLAT below).
HOME=[
 (.47,(.43,.50,.69,.99),None),(.47,(.38,.62,.85,.99),None),
 (.46,(.32,.42,.76,.99),None),(.47,(.35,.61,.85,.99),None),
 (.49,(.45,.60,.75,.99),None),None,None,(.47,(.43,.58,.62,.99),None),
 None,(.49,(.53,.70,.77,.99),None),(.48,(.35,.50,.86,.99),None),None,
 (.48,(.53,.63,.72,.99),None),(.47,(.46,.59,.65,.99),None),
 (.46,(.40,.54,.74,.99),None),None
]
FLAT={25:(2.3,.6,.42,1.27)} # its counter hides the floor: taken from the counter, 1 m high at the glass, and shelves 1.5 m behind it
H=np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','homeDepth.webp')).convert('RGB'))[:,:,0]/255.
FLAT.update({53:(2.65,.32,.51,1.35),54:(2.45,.26,.53,1.42),56:(2.48,.36,.52,1.30),
             59:(2.70,.30,.51,1.30),63:(2.30,.28,.53,1.42)})
for i,h in enumerate(HAND+HOME):
    if i in FLAT: wide,far,hor,eye=FLAT[i]; note=''
    else:
        if i<32: r,c=divmod(i,4)
        elif i<48: r,c=(i-32)%8,4+(i-32)//8
        else: r,c=divmod(i-48+12,4)
        data,n=(D,256) if i<48 else (H,160)
        d=data[r*n:(r+1)*n,c*n:(c+1)*n]
        hor,(x0,x1,y0,y1),o=h; at=lambda v:int(v*n)
        y=np.arange(at(y0),at(y1)-1); v=np.median(d[at(y0):at(y1)-1,at(x0):at(x1)],axis=1); k=v<.98
        a,b=np.polyfit((y[k]+.5)/n-hor,v[k],1); far=float(np.clip(-b/(1-b),.05,.4)); slope=(1-far)*a; wide=EYE*slope
        if o: x0,x1,y0,y1,w=o; wide=(wide*w*(far+(1-far)*np.median(d[at(y0):at(y1),at(x0)+4:at(x1)-4]))/(x1-x0))**.5
        eye=wide/slope; note=f' floor off by {np.std(v[k]-a*((y[k]+.5)/n-hor)-b):.3f}'
    print(f'[{wide:.2f},{far:.2f},{1-hor:.2f},{eye:.2f}],'.replace('0.','.'),f'// {i}{note}')
