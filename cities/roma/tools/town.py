"""What the game wants of Rome besides the squares: the picture from above, shop names, what buildings are for, and empty lists for what nobody has surveyed.
usage: CITY=roma python cities/roma/tools/town.py picture DBT_DIR WORK        before tools/world/build_far.py: WORK/ortho.webp, drawn from the regional map
       CITY=roma python cities/roma/tools/town.py lists overture_dir WORK OUT  after it: trades.json, places.json, uses.json ... beside the squares
       CITY=roma python cities/roma/tools/town.py places overture_dir OUT      only the first three of these, on finished squares
       CITY=roma python cities/roma/tools/town.py special special.json OUT     after either: churches, schools and more where the city's own map has them.
The last takes the layer DIPPU:CartaPerLaQualita_Edifici_Edilizia_Speciale of https://geoportale.comune.roma.it/geoserver/ows (WFS GetFeature, outputFormat=application/json,
srsName=EPSG:4326). `places` and `lists` run it too if that file lies in overture_dir as special.json."""
import pickle,sys,os,json,glob,math,re,collections as C,shutil,numpy as np,shapely
from shapely.geometry import Polygon,Point,LineString
HERE=os.path.dirname(os.path.abspath(__file__))
import frame as G
T=G.TILE; polys=lambda g:[g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def picture(D,W):   # there is no aerial photograph with a clear licence: roofs, streets and lawns in their usual colors, for what is seen from afar
    import pyogrio,cv2
    tl=json.load(open(W+'/plan.json'))['tiles']; m=2.4; x0,x1=min(t[0] for t in tl)*T-1600,(max(t[0] for t in tl)+1)*T+1600; z0,z1=min(t[1] for t in tl)*T-1600,(max(t[1] for t in tl)+1)*T+1600
    c=np.array([G.utm(x,z) for x in(x0,x1) for z in(z0,z1)]); bb=(*c.min(0),*c.max(0)); H,Wd=round((z1-z0)/m),round((x1-x0)/m); im=np.full((H,Wd,3),(142,160,172),np.uint8)
    def layer(n): _,_,g,_=pyogrio.raw.read(f'{D}/{n}.shp',bbox=bb); return shapely.transform(shapely.force_2d(shapely.from_wkb(g)),G.loc)
    px=lambda r:np.round((np.asarray(r)-(x0,z0))/m*16).astype(np.int32); rng=np.random.default_rng(5)
    def fill(n,cols):
        for g in layer(n):
            c=cols[rng.integers(len(cols))]
            for p in polys(g): cv2.fillPoly(im,[px(r.coords) for r in(p.exterior,*p.interiors)],c,lineType=cv2.LINE_AA,shift=4)
    fill('CL_AGR_CL_AGR_SUP',[(66,102,90),(72,108,102),(80,116,116),(62,96,86)]); fill('PS_INC',[(70,106,98)]); fill('BOSCO',[(54,86,72)]); fill('ASTA_F_ASTA_F_ASU',[(74,92,84)]); fill('INVASO',[(74,92,84)]);
    for p in pickle.load(open(W+'/survey.pkl','rb'))['green']: cv2.fillPoly(im,[px(r.coords) for r in(p.exterior,*p.interiors)],(66,102,90),lineType=cv2.LINE_AA,shift=4)   # with the fields survey.py adds
    fill('AR_VRD_AR_VRD_SUP',[(62,98,84),(56,90,80),(70,104,96)]); fill('AC_VEI',[(112,114,116)]); fill('AC_PED',[(150,160,168)]); fill('PONTE',[(140,150,158)])
    fill('UN_VOL',[(92,122,168),(100,132,178),(112,140,182),(128,150,180),(150,164,180),(86,112,152),(160,172,184)])
    for x,z in shapely.get_coordinates(layer('ALBERO')): cv2.circle(im,(int((x-x0)/m),int((z-z0)/m)),2,(44,74+int(rng.integers(20)),58),-1,cv2.LINE_AA)
    n=cv2.resize(rng.normal(0,7,(H//3,Wd//3,1)).astype(np.float32),(Wd,H))[...,None]; im=np.clip(im+n,0,255).astype(np.uint8)
    cv2.imwrite(W+'/ortho.webp',im,[cv2.IMWRITE_WEBP_QUALITY,70]); json.dump([x0,z0,x1,z1],open(W+'/ortho.webp.json','w')); print('picture',im.shape,os.path.getsize(W+'/ortho.webp')//1000,'kB')
# rows of KINDS in src/buildings/trades.js, by the categories of Overture Maps' places; the first that fits decides
SHOP=[(27,'post_office'),(1,'baker|patisserie|pastry'),(23,'fast_food|pizza_by|takeaway|food_delivery'),(0,'restaurant|bar$|cafe|casual_eatery|coffee|smoothie|lounge|pub|gelat|ice_cream|dessert|beverage_venue|winery'),(5,'pharmac'),(2,'book|office_supply'),(7,'shoe|footwear'),(3,'fashion|apparel|clothing|second_hand|department_store'),(9,'grocery|supermarket|convenience'),(17,'butcher|meat|fish'),(20,'tobacco'),(4,'food_and_beverage_store|fruit'),(18,'flower'),(8,'beauty_service|hair|barber|nail'),(14,'jewel|optic|eyewear|beauty_store|art_gallery|cosmetic'),(10,'bank'),(11,'real_estate|travel_service|travel_agen'),(12,'clinic|dental|health|medicine|surgery|hospital|vision|animal_or_pet_service|diagnostic'),(16,'laundry|tailor'),(19,'automotive|vehicle|gas_station|repair'),(21,'school|gym|fitness|education|studio|college'),(22,'furniture|hardware|home_and_garden|home_goods'),(24,'electronic|printing|telecom|computer'),(15,'toy|gift|sporting|hobby|specialty_store|souvenir|pet_store|shopping|music'),]
SKIP=re.compile('lodging|hotel|bed_and|attorney|legal|professional|corporate|media|social|design|building|construction|plaza|monument|historic|bridge|fountain|church|worship|library|event|b2b|government|embassy|museum|park|political|financial|home_service|apartment|condominium')
# What the map marks only as a point, or as a building with a name but no kind: kind as in src/buildings/places.js, category, how the name has to begin or what it holds, how sure the point must be.
POINTS=[(9,'^police_station$',r'carabinieri|polizia|questura|commissariato|guardia di finanza',.6),(10,'^fire_station$',r'^(comando provinciale )?vigili del fuoco',.7),(7,'theat(er|re)',r'^(nuovo )?(teatro|cinema|multisala|auditorium)\b|\b(cinema|theat(er|re))$',.75),(8,'museum',r'\b(museo|museum|musei|galleria nazionale|pinacoteca)\b',.9),
 (0,'^(school|elementary_school|middle_school|high_school|public_school)$',r'^(scuola (primaria|elementare|media|secondaria|statale)|liceo|istituto (comprensivo|tecnico|magistrale|professionale|d.istruzione)|i\.? ?c\.? |i\.?t\.?i\.?s|convitto)',.75),(11,'town_hall|courthouse',r'^(municipio|tribunale|corte)\b',.75)]
NOT=re.compile(r'\b(srls?|s\.r\.l|associazione|sindacat\w*|sindac|cisal|uil|cgil|compagnia|accademia|scuola di (teatro|cinema|recitazione)|production|produzion\w*|festival|hotel|bistrot|b&b|shop|ex|marcello|marittimo|online|recupero|tour|virtual|milano|luvre|vatikan|condominiale|rai|uffici|consulta|barbiere|bar|ristorante|caff.)\b',re.I)
NAMED=[(3,r'^(nuovo )?mercato\b'),(7,r'^(teatro|cinema)\b'),(8,r"^(museo|musei|galleria nazionale|macro\b)"),(9,r'^(commissariato|carabinieri|stazione carabinieri|questura)\b'),(18,r'^(ufficio postale|poste|posta centrale|palazzo delle poste)\b|^roma belsito$'),(6,r'^biblioteca\b')]
GROUNDS={'school':0,'kindergarten':0,'college':4,'university':4,'hospital':1,'clinic':2}
def ring(r,o): a=np.cumsum(np.array(r,float).reshape(-1,2),0)/10+o; return a
def survey(OUT):   # the houses of the finished squares, their street fronts, which square each is in, and the streets
    units=[]; walls=C.defaultdict(list); where={}; edges=[]
    for f in glob.glob(OUT+'/[-0-9]*_*.json'):
        for k,t in json.load(open(f)).items():
            i,j=map(int,k.split('_')); o=np.array([i*T,j*T])
            for u in t.get('units',[]):
                r=ring(u[6][0],o)
                if len(r)<3: continue
                units.append((u[2],u[0]/10,shapely.make_valid(Polygon(r)))); where[u[2]]=k; c=u[7]; a=0; fresh=True
                while a<len(c):
                    if fresh: x,z=c[a],c[a+1]; a+=2; fresh=False; continue
                    if c[a]==9999: a+=1; fresh=True; continue
                    dx,dz,lo,kd=c[a:a+4]; a+=4
                    if kd==0 and lo<5 and math.hypot(dx,dz)>25: walls[u[2]].append((x/10+o[0],z/10+o[1],(x+dx)/10+o[0],(z+dz)/10+o[1]))
                    x+=dx; z+=dz
            for e in t.get('edges',[]): edges.append((tuple(e[0]),tuple(e[1]),e[2],[tuple(p) for p in ring(e[5],o)]))
    return units,walls,where,edges
def places(OV,OUT):
    rows=lambda n:json.load(open(f'{OV}/{n}.json'))['rows']; name=lambda r:' '.join(((r.get('names') or {}).get('primary') or '').split())
    units,walls,where,edges=survey(OUT)
    size=C.Counter()
    for b,_,g in units: size[b]+=g.area
    tree=shapely.STRtree([g for *_,g in units]); front=[(b,w) for b,l in walls.items() for w in l]; FT=shapely.STRtree([LineString([w[:2],w[2:]]) for _,w in front]); L0=np.array([list(map(int,k.split('_'))) for f in glob.glob(OUT+'/[-0-9]*_*.json') for k in json.load(open(f))]); X0,Z0=L0.min(0)*T; X1,Z1=(L0.max(0)+1)*T; box=lambda p:X0<p.x<X1 and Z0<p.y<Z1
    # shops: a name goes to the nearest street front, and only where it is likely still there
    out=[]; seen=set(); busy=C.Counter(); post=[]
    for r in rows('place'):
        n=name(r); c=r.get('basic_category') or (r.get('taxonomy') or {}).get('primary') or ''; h=' '.join((r.get('taxonomy') or {}).get('hierarchy') or []); p=G.geom(r)
        if not n or not box(p) or (r.get('confidence') or 0)<.6 or r.get('operating_status') in('permanently_closed','temporarily_closed') or SKIP.search(c): continue
        full=c+' '+((r.get('taxonomy') or {}).get('primary') or ''); k=next((k for k,e in SHOP if any(re.search(e,q) for q in full.split())),None)
        if k is None: continue
        i=FT.query_nearest(p,max_distance=14)
        if not len(i): continue
        l=FT.geometries[i[0]]; q=l.interpolate(l.project(p)); key=(n.lower(),round(q.x/12),round(q.y/12))
        if key in seen or k==27 and any(q.distance(o)<40 for _,_,o in post): continue   # a post office is often on the map twice
        if k==27: post.append((n,i[0],q))
        seen.add(key); busy[front[i[0]][0]]+=1; out.append([round(q.x*10),round(q.y*10),k]+([n] if 2<=len(n)<=40 else []))
    json.dump(sorted(out,key=lambda r:r[:3]),open(OUT+'/trades.json','w'),ensure_ascii=False,separators=(',',':')); print('shops',len(out),C.Counter(r[2] for r in out).most_common(8))
    # public buildings, by their kind and name on the map
    KIND={'school':0,'kindergarten':0,'hospital':1,'clinic':2,'market':3,'university':4,'college':4,'church':5,'cathedral':5,'chapel':5,'basilica':5,'library':6,'theatre':7,'museum':8,'police':9,'fire_station':10,'government':11,'civic':11,'public':11,'courthouse':11,'train_station':12,'barracks':11,'palace':11,'castle':8,'post_office':18}; USE={'office':14,'hotel':15,'industrial':16,'retail':17}
    kind={}; use={}; signs={}
    def sign(n,b,w,at,k,own,key=None): L=math.dist(w[:2],w[2:]); signs[key or n.lower()]=[round(at[0],1),round(at[1],1),round(math.atan2((w[3]-w[1])/L,-(w[2]-w[0])/L),3),round(L,1),k,n,b,own]
    for r in rows('building'):
        c=r.get('class') or ''; 
        if c not in KIND and c not in USE: continue
        s=G.geom(r).buffer(0); hit=C.Counter()
        if s.area<60 or not box(s.centroid): continue
        for i in tree.query(s): hit[units[i][0]]+=units[i][2].intersection(s).area
        for b,a in hit.items():
            if a>.5*size[b] and size[b]>40: (kind if c in KIND else use)[b]=KIND.get(c,USE.get(c))
        n=name(r); main=max((b for b in hit if walls.get(b) and hit[b]>.3*size[b]),key=lambda b:hit[b],default=None)
        if c in KIND and n and len(n)<=52 and main is not None:
            w=max(walls[main],key=lambda w:math.dist(w[:2],w[2:])-.25*LineString([w[:2],w[2:]]).distance(s.centroid)); L=math.dist(w[:2],w[2:])
            if L>6: signs[n.lower()]=[round((w[0]+w[2])/2,1),round((w[1]+w[3])/2,1),round(math.atan2((w[3]-w[1])/L,-(w[2]-w[0])/L),3),round(L,1),KIND[c],n,main,int(main in kind)]
    # a house with a telling name is what the name says, unless its class says so already or something more special
    for r in rows('building'):
        n=name(r); k=next((k for k,e in NAMED if re.search(e,n,re.I)),None)
        if k is None or NOT.search(n): continue
        s=G.geom(r).buffer(0)
        if s.area<60 or not box(s.centroid): continue
        hit=C.Counter()
        for i in tree.query(s): hit[units[i][0]]+=units[i][2].intersection(s).area
        mine=[b for b,a in hit.items() if a>.5*size[b] and size[b]>40]
        for b in mine:
            if kind.get(b) in(None,11): kind[b]=k
        main=max((b for b in hit if walls.get(b) and hit[b]>.3*size[b]),key=lambda b:hit[b],default=None)
        if main is None or len(n)>52: continue
        if n.lower() in signs: signs[n.lower()][4]=k; continue
        w=max(walls[main],key=lambda w:math.dist(w[:2],w[2:])); sign(n,main,w,((w[0]+w[2])/2,(w[1]+w[3])/2),k,int(main in kind))
    # schools and hospitals often have their grounds on the map, and the houses in them no kind
    for r in rows('land_use'):
        k=GROUNDS.get(r.get('class')); s=G.geom(r).buffer(0) if k is not None and 'olygon' in r['geometry']['type'] else None
        if s is None or not box(s.centroid): continue
        hit=C.Counter()
        for i in tree.query(s): hit[units[i][0]]+=units[i][2].intersection(s).area
        mine=[b for b,a in hit.items() if a>.7*size[b] and size[b]>80 and b not in kind]
        for b in mine: kind[b]=k
        n=name(r); main=max((b for b in hit if walls.get(b) and kind.get(b)==k),key=lambda b:hit[b],default=None)
        if n and len(n)<=52 and main is not None and n.lower() not in signs: w=max(walls[main],key=lambda w:math.dist(w[:2],w[2:])); sign(n,main,w,((w[0]+w[2])/2,(w[1]+w[3])/2),k,1)
    # the rest is known by a point. The house goes with it if it is big enough and not full of shops; otherwise the place is a guest there.
    told=[(s[0],s[1],s[4]) for s in signs.values()]
    for r in sorted(rows('place'),key=lambda r:-(r.get('confidence') or 0)):
        n=name(r); c=(r.get('taxonomy') or {}).get('primary') or r.get('basic_category') or ''; p=G.geom(r)
        k=next((k for k,q,e,least in POINTS if re.search(q,c) and re.search(e,n,re.I) and (r.get('confidence') or 0)>=least),None)
        if k is None or NOT.search(n) or (k in(7,8) and ' ' not in n) or len(n)>52 or not box(p) or r.get('operating_status') in('permanently_closed','temporarily_closed') or n.lower() in signs: continue
        if any(q==k and math.dist((x,z),(p.x,p.y))<45 for x,z,q in told): continue   # the same one again under another name
        i=FT.query_nearest(p,max_distance=14)
        if not len(i): continue
        b,w=front[i[0]]; l=FT.geometries[i[0]]
        if l.length<4: continue
        own=kind.get(b)==k
        if b not in kind and b not in use and size[b]>=(200 if k==9 else 350) and size[b]<9000 and busy[b]<3: kind[b]=k; own=True
        at=l.interpolate(min(max(l.project(p),2),l.length-2)); told.append((p.x,p.y,k)); sign(n,b,w,(at.x,at.y),k,int(own))
    # houses with a use of their own have no shop windows: a post office in one shows by its sign
    for n,i,q in post:
        b,w=front[i]
        if (b in kind and kind[b]!=18 or use.get(b,17)!=17) and FT.geometries[i].length>4 and len(n)<=52: sign(n,b,w,(q.x,q.y),18,0,f'{n} {q}')
    P=C.defaultdict(lambda:[[],[],[],[]]); U=C.defaultdict(list)
    for b,k in sorted(kind.items()): P[where[b]][0].append([b,k])
    for s in signs.values(): P[where[s[6]]][1].append(s)
    # a market stands under one roof: its middle, the way it faces, length, width, how much of that it fills, whether a street is there; as in tools/world/build_places.py
    for b in sorted(b for b,k in kind.items() if k==3 and size[b]>150):
        g=shapely.union_all([g for c,_,g in units if c==b]); m=g.minimum_rotated_rectangle; q=list(m.exterior.coords); e=sorted(((math.dist(q[i],q[i+1]),i) for i in(0,1))); wd,ln=e[0][0],e[1][0]; i=e[1][1]; d=((q[i+1][0]-q[i][0])/ln,(q[i+1][1]-q[i][1])/ln); o=m.centroid
        room=lambda s:min((h.distance(Point(o.x+d[0]*s*(ln/2+3),o.y+d[1]*s*(ln/2+3))) for h in (units[j][2] for j in tree.query(m.buffer(20))) if h.distance(g)>.5),default=20); sg=1 if room(1)>=room(-1) else -1
        P[where[b]][2].append([b,3,round(o.x,1),round(o.y,1),round(d[0]*sg,4),round(d[1]*sg,4),round(ln,1),round(wd,1),round(g.area/m.area,2),int(room(sg)>4)])
    for b,k in sorted(use.items()): b in kind or U[where[b]].append([b,k])
    dump=lambda n,d:json.dump(d,open(f'{OUT}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    dump('places',P); dump('uses',U); print('public buildings',len(kind),C.Counter(kind.values()),'names',len(signs),'others',len(use))
    if os.path.exists(f'{OV}/special.json'): special(f'{OV}/special.json',OUT)
    return units,walls,where,edges
# What the city's own map of special buildings calls a footprint, to the kinds of src/buildings/places.js. Farmhouses, villas and palazzi are lived in, and stay houses.
DOS=str.maketrans('…—Š‚•ø','àùèéò°')   # accents in its names were read with the wrong code page
SPECIAL={'EC':5,'SC':0,'OS':1,'TE':7,'EM':8,'SF':12,'CA':11,'AP':11}
GENERIC=re.compile(r'^(chiesa|scuola|caserma|ospedale|teatro|museo)$|^(convent[io]|chiesa ?,|chiese|istitut[io] religios)',re.I)   # a name that names nothing
def hall(g,others):   # one roof over a church: its middle, the way it faces, length, width, how much of that it fills, whether there is room before it
    m=g.minimum_rotated_rectangle; q=list(m.exterior.coords); e=sorted(((math.dist(q[i],q[i+1]),i) for i in(0,1))); wd,ln=e[0][0],e[1][0]; i=e[1][1]; d=((q[i+1][0]-q[i][0])/ln,(q[i+1][1]-q[i][1])/ln); o=m.centroid
    room=lambda s:min((h.distance(Point(o.x+d[0]*s*(ln/2+3),o.y+d[1]*s*(ln/2+3))) for h in others if h.distance(g)>.5),default=20); sg=1 if room(1)>=room(-1) else -1
    return [round(o.x,1),round(o.y,1),round(d[0]*sg,4),round(d[1]*sg,4),round(ln,1),round(wd,1),round(g.area/m.area,2),int(room(sg)>4)]
def special(FILE,OUT):
    units,walls,where,_=survey(OUT); parts=C.defaultdict(list)
    for b,_,g in units: parts[b].append(g)
    whole={b:shapely.union_all(l) for b,l in parts.items()}; tree=shapely.STRtree([g for *_,g in units]); found={}; named={}
    for f in json.load(open(FILE))['features']:
        p=f['properties']; k=SPECIAL.get((p.get('TIPOLOGIA') or '')[:2])
        if k is None or 'ertinenza' in (p.get('CLASSE') or '') or not f.get('geometry'): continue   # outbuildings
        s=G.geom(f).buffer(0); n=' '.join((p.get('DENOMINAZIONE') or '').translate(DOS).split()).strip(' ,;.'); n=n.title() if n.isupper() else n
        if k==5 and re.search(r'\b(sinagoga|moschea)\b',n,re.I): k=13   # no belfry and no cross
        for b in sorted({units[i][0] for i in tree.query(s)}):
            if whole[b].area<60 or whole[b].intersection(s).area<=.5*whole[b].area: continue
            if found.get(b)!=5: found[b]=k; named[b]=n   # a church in a school is a church
    read=lambda n:json.load(open(f'{OUT}/{n}.json')); P=read('places'); U=read('uses')
    used={b for l in U.values() for b,_ in l}; have={b:k for t in P.values() for b,k in t[0]}; signed={s[6] for t in P.values() for s in t[1]}; told={s[5].lower() for t in P.values() for s in t[1]}
    new=C.Counter(); halls=0
    for b,k in sorted(found.items()):
        t=P.setdefault(where[b],[[],[],[],[]]); had=have.get(b)
        if had is None and (b not in used or k==5) or had==11 and k!=11: t[0]=sorted([r for r in t[0] if r[0]!=b]+[[b,k]]); have[b]=k; new[k]+=1
        if have.get(b)!=k: continue
        g=whole[b]
        if k==5 and 150<g.area<4000 and g.geom_type=='Polygon' and not any(h[0]==b for h in t[2]):
            h=hall(g,[units[j][2] for j in tree.query(g.buffer(40)) if units[j][0]!=b])
            if h[7]: t[2].append([b,k]+h); halls+=1
        n=named[b]; front=[w for w in walls.get(b,[]) if math.dist(w[:2],w[2:])>6]
        if front and b not in signed and 6<len(n)<=52 and n.lower() not in told and not GENERIC.search(n):
            w=max(front,key=lambda w:math.dist(w[:2],w[2:])); L=math.dist(w[:2],w[2:]); told.add(n.lower()); signed.add(b)
            t[1].append([round((w[0]+w[2])/2,1),round((w[1]+w[3])/2,1),round(math.atan2((w[3]-w[1])/L,-(w[2]-w[0])/L),3),round(L,1),k,n,b,1])
    for l in U.values(): l[:]=[r for r in l if r[0] not in have]
    dump=lambda n,d:json.dump(d,open(f'{OUT}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    dump('places',P); dump('uses',{k:l for k,l in U.items() if l}); print('from the city map: buildings',len(found),'newly',dict(new),'church roofs',halls)
def lists(OV,W,OUT):
    places(OV,OUT); dump=lambda n,d:json.dump(d,open(f'{OUT}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    for n,d in dict(facades={},skins={'at':[],'tiles':{}},ages={},botany={},water={}).items(): dump(n,d)
    for n,d in dict(metro=[],subway=[],platforms=[],buses=dict(paths=[],patterns=[],times=[],trips=[]),tram=dict(paths=[],patterns=[],times=[],trips=[])).items():   # transit.py fills these; what it wrote stays
        if not os.path.exists(f'{OUT}/{n}.json'): dump(n,d)
    shutil.copy(W+'/seafront.json',OUT); shutil.copy(W+'/river.json',os.path.join(HERE,'..','river.json'))
if __name__=='__main__': globals()[sys.argv[1]](*sys.argv[2:])
