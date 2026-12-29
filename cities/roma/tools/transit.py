"""Rome's metro, trams and buses. Runs on the finished squares and may run again.
usage: CITY=roma python cities/roma/tools/transit.py metro OVERTURE_DIR             subway.json, metro.json
       CITY=roma python cities/roma/tools/transit.py lines OVERTURE_DIR GTFS.zip    tram.json, platforms.json, buses.json
then   CITY=roma node tools/snap_stops.mjs --write && CITY=roma node tools/bus_names.mjs OVERTURE_DIR/stops.json --write    buses halt at their shelters; bus_names.json
OVERTURE_DIR comes from tools/fetch_overture.py with the layers `segment` and `infrastructure` (12.36 41.80 12.76 41.97: the lines run far out of the map).
GTFS.zip is the timetable of Roma Servizi per la Mobilità, https://romamobilita.it/wp-content/uploads/shared/rome_static_gtfs.zip.

Metro     tracks, stations and platforms of OpenStreetMap (ODbL). Their entrances are not in Overture: SPOTS places them by hand, at the ends of
          mapped underpasses and at the corners by the station, and tools/metro_access.py finds each the nearest room on a pavement.
Trams     whole lines, laid on the rails of OpenStreetMap. Platforms where OpenStreetMap has one and neither houses nor lanes are in the way.
Buses     only the stretch of each trip that crosses the map, from the stop before it to the stop after."""
import bisect,collections as C,csv,datetime as dt,glob,io,json,math,os,re,sys,zipfile
import numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon,shape
from shapely.ops import substring,unary_union
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..','..','..'); sys.path.insert(0,os.path.join(ROOT,'tools'))
import frame as G, metro_lines as M
from freeze_timetable import freeze
from metro_access import fit
from pathlib import Path
from rails import follower,refit
W=os.path.join(ROOT,'cities','roma','public','world'); S=M.S
rows=lambda d,n:json.load(open(f'{d}/{n}.json'))['rows']
def dump(n,d): p=f'{W}/{n}.json'; json.dump(d,open(p,'w'),ensure_ascii=False,separators=(',',':')); print(n,os.path.getsize(p)//1000,'kB')

LINES={'A':('#e27a1f',S('Battistini,Cornelia,Baldo degli Ubaldi,Valle Aurelia,Cipro,Ottaviano,Lepanto,Flaminio,Spagna,Barberini,Repubblica,Termini,Vittorio Emanuele,Manzoni,San Giovanni,Re di Roma,Ponte Lungo,Furio Camillo,Colli Albani,Arco di Travertino,Porta Furba/Quadraro,Numidio Quadrato,Lucio Sestio,Giulio Agricola,Subaugusta,Cinecittà,Anagnina')),
 'B':('#0a6cb0',S("Laurentina,EUR Fermi,EUR Palasport,EUR Magliana,Marconi,Basilica San Paolo,Garbatella,Piramide,Circo Massimo,Colosseo,Cavour,Termini,Castro Pretorio,Policlinico,Bologna,Tiburtina FS,Quintiliani,Monti Tiburtini,Pietralata,Santa Maria del Soccorso,Ponte Mammolo,Rebibbia")),
 'B1':('#0a6cb0',S("Bologna,Sant'Agnese/Annibaliano,Libia,Conca d'Oro,Jonio")),
 'C':('#0b8a4a',S('Colosseo,Porta Metronia,San Giovanni,Lodi,Pigneto,Malatesta,Teano,Gardenie,Mirti,Parco di Centocelle,Alessandrino,Torre Spaccata,Torre Maura,Giardinetti,Torrenova,Torre Angela,Torre Gaia,Grotte Celoni,Due Leoni - Fontana Candida,Borghesiana,Bolognetta,Finocchio,Graniti,Monte Compatri - Pantano'))}
STREET={'Porta Furba/Quadraro':'Porta Furba | Quadraro',"Sant'Agnese/Annibaliano":"Sant'Agnese | Annibaliano",'Due Leoni - Fontana Candida':'Due Leoni | Fontana Candida','Monte Compatri - Pantano':'Monte Compatri | Pantano'}
# Where people go down, x and z in the game's metres. The first of Flaminio, Spagna, Repubblica and Termini are ends of mapped underpasses; the rest lie by the crossing nearest the station: estimates.
SPOTS={'Ottaviano':('A',[(-652,-118),(-628,-140)]),'Lepanto':('A',[(8,-326),(36,-350)]),'Flaminio':('A',[(837,-412),(804,-345),(796,-400)]),'Spagna':('A',[(1422,214)]),'Barberini':('A',[(1889,469),(1850,540)]),
 'Repubblica':('A',[(2435,550),(2464,585),(2551,691)]),'Termini':('AB',[(2786,859),(2728,811)]),'Cavour':('B',[(2290,1493),(2256,1530)]),'Colosseo':('BC',[(2080,1915),(2140,1880)]),
 'Circo Massimo':('B',[(1822,2752),(1852,2806)]),'Piramide':('B',[(1352,3640),(1384,3668)]),'Porta Metronia':('C',[(3040,2862),(3076,2826)]),
 'Vittorio Emanuele':('A',[(3223,1462),(3212,1499),(3170,1560)]),'Manzoni':('A',[(3400,2012),(3375,2040)]),'San Giovanni':('AC',[(3650,2540),(3632,2590),(3690,2600)]),'Re di Roma':('A',[(3975,2925),(4012,2968)]),
 'Ponte Lungo':('A',[(4431,3395),(4378,3372)]),'Furio Camillo':('A',[(4696,3750),(4746,3705)]),'Lodi':('C',[(4322,2392),(4360,2402)]),
 'Castro Pretorio':('B',[(3300,215),(3325,250)]),'Policlinico':('B',[(3815,-20),(3848,8)]),'Bologna':('B',[(4530,-600),(4568,-565)]),
 'Garbatella':('B',[(1470,4650),(1395,4690)]),'Basilica San Paolo':('B',[(1035,5890),(985,5830)]),'Colli Albani':('A',[(5285,4300),(5325,4345)]),
 'Sant\'Agnese | Annibaliano':('B1',[(4120,-1735),(4170,-1700)]),'Libia':('B1',[(4395,-2585),(4450,-2615)]),
 'Tiburtina FS':('B',[(5290,-245),(5325,-215)]),'Quintiliani':('B',[(6010,-770)]),'Arco di Travertino':('A',[(5765,4720),(5815,4680)]),'Porta Furba | Quadraro':('A',[(6795,4935),(6845,4980)]),'Numidio Quadrato':('A',[(7165,5120),(7180,5160)]),
 'Pigneto':('C',[(5140,2195),(5190,2220)]),'Malatesta':('C',[(6140,2320),(6185,2350)]),'Teano':('C',[(7050,2110),(7100,2140)]),'Gardenie':('C',[(7940,2450),(7985,2485)]),'Mirti':('C',[(8325,3010),(8360,3060)]),'Parco di Centocelle':('C',[(8450,3715),(8490,3755)]),
 'Lucio Sestio':('A',[(7515,5350),(7560,5385)]),'Giulio Agricola':('A',[(8000,5735),(8050,5790)]),'Subaugusta':('A',[(8385,6040),(8440,6085)]),'Cinecittà':('A',[(8840,6395),(8905,6470)]),'Anagnina':('A',[(9935,7270),(10010,7300)]),
 'Alessandrino':('C',[(9310,4100),(9370,4085)]),'Torre Spaccata':('C',[(10020,4385),(10085,4420)]),'Torre Maura':('C',[(10690,4600),(10740,4625)]),
 'Marconi':('B',[(790,6520),(845,6580)]),'EUR Magliana':('B',[(-240,7640),(-160,7655)]),'EUR Palasport':('B',[(75,8740),(40,8700)]),'EUR Fermi':('B',[(395,8865),(440,8850)]),'Laurentina':('B',[(1225,9045),(1290,9060)]),
 'Cipro':('A',[(-1530,110),(-1485,116)]),'Valle Aurelia':('A',[(-2055,605),(-2008,615)]),'Baldo degli Ubaldi':('A',[(-2698,1035),(-2652,1045)]),'Cornelia':('A',[(-3295,870),(-3248,874)]),'Battistini':('A',[(-4228,248),(-4180,252)])}
def other(line,name):
    """Tracks that belong to somebody else: another line, or the railway to the sea that runs beside line B."""
    return bool(name) and (name.startswith('Metro ') and name!='Metro '+line[0] and name!='Metro '+line or any(w in name for w in('Lido','Metromare','リド')))
def metro(OV):
    wkb=lambda r:{**r,'geometry':shapely.to_wkb(shape(r['geometry']))}
    rails=[wkb(r) for r in rows(OV,'segment') if r.get('subtype')=='rail' and r.get('class') in('subway','unknown')]; spots=[wkb(r) for r in rows(OV,'infrastructure') if r.get('class') in('platform','subway_station')]
    M.build(rails,spots,LINES,W+'/subway.json',STREET,other)
    found=[[x,z,n,re.findall('[A-Z]1?',l),'stairs'] for n,(l,at) in SPOTS.items() for x,z in at]; fit(Path(W),found,30); dump('metro',found)
    for r in found: print(r[2],r[:2],'->',(r[8],round(math.hypot(r[5]+400*math.floor(r[0]/400)-r[0],r[6]+400*math.floor(r[1]/400)-r[1]),1)) if len(r)>8 else 'map only')

# ---- timetable
SHORT={'P.ZA':'Piazza','PZA':'Piazza','P.LE':'Piazzale','V.LE':'Viale','L.GO':'Largo','C.SO':'Corso','C.NE':'Circonvallazione','STAZ.NE':'Stazione','LGT':'Lungotevere','PSG':'Passeggiata','MIN.':'Ministero','S.':'San'}
SAINTE={'MARIA','CROCE','BIBIANA','PRISCA','SUSANNA','CHIARA','CECILIA'}; LOW=set('di del della dei degli delle e a al alla in dello'.split())
def readable(name):
    """A stop as people write it: "P.ZA CAVOUR (H)" is Piazza Cavour. Two streets stay apart by a slash."""
    def word(m):
        w=m[0]
        if w in SHORT: return 'Santa' if w=='S.' and re.match(r'\s*(\w+)',name[m.end():]) and re.match(r'\s*(\w+)',name[m.end():])[1] in SAINTE else SHORT[w]
        if re.fullmatch(r'X{0,3}(IX|IV|V?I{0,3})',w): return w
        low=re.sub(r"([aeiou])'$",lambda v:'àèìòù'['aeiou'.index(v[1])],w.lower()) if len(w)>3 else w.lower()
        return low if low in LOW and m.start() and name[m.start()-1]!='/' else re.sub(r"(^|[.'])(\w)",lambda v:v[1]+v[2].upper(),low)
    name=re.sub(r'\s*\((M[ABC]|H|FS|FL)[^)]*\)?|\s*-\s*TEMPORANEAMENTE SOPPRESSA','',name); name=re.sub(r'\s+',' ',name).strip()
    return name if name!=name.upper() else re.sub(r"[^\s/]+",word,name).replace('/',' / ').replace('San O',"Sant'O").replace('San Apostoli','Santi Apostoli').replace("D'I","d'I")
TILES={tuple(t) for t in json.load(open(W+'/city.json'))['tiles']}; X0,Z0=(v*G.TILE for v in map(min,zip(*TILES))); X1,Z1=((v+1)*G.TILE for v in map(max,zip(*TILES))); MAP=unary_union([shapely.box(i*G.TILE,j*G.TILE,(i+1)*G.TILE,(j+1)*G.TILE) for i,j in TILES]); NEAR=MAP.buffer(150); shapely.prepare(NEAR)
def seconds(t):
    if not t.strip(): return None
    h,m,s=map(int,t.split(':')); return h*3600+m*60+s
def pack(a): a=np.rint(np.asarray(a)*10).astype(int); a[1:]-=a[:-1].copy(); return a.ravel().tolist()
def intern(table,index,item):
    k=json.dumps(item)
    if k not in index: index[k]=len(table); table.append(item)
    return index[k]
def along(line,points):
    """How far along a line each stop lies, every one after the last: a stop near both ends of a loop belongs to its later pass."""
    o=[]
    for p in points:
        a=min(line.length,o[-1]+1) if o else 0; near=substring(line,a,line.length if not o else min(line.length,a+max(1500,3*Point(p).distance(line.interpolate(o[-1])))))
        o.append(a+(near.project(Point(p)) if near.geom_type=='LineString' else 0))
    return o
def gaps(times,dist):
    """Times at the stops between two that have one, by the way between them."""
    t=list(times); known=[i for i,v in enumerate(t) if v is not None]
    for a,b in zip(known,known[1:]):
        for i in range(a+1,b): t[i]=round(t[a]+(t[b]-t[a])*(dist[i]-dist[a])/max(.1,dist[b]-dist[a]))
    return t
def feed(path):
    z=zipfile.ZipFile(path); where={os.path.basename(n):n for n in z.namelist()}
    def read(name):
        if name+'.txt' not in where: return
        with z.open(where[name+'.txt']) as f: yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig'))
    ops={a.get('agency_id',''):'atac' if 'atac' in a['agency_name'].lower() else 'tpl' for a in read('agency')}; print('operators',{a['agency_name']:a.get('agency_id') for a in read('agency')})
    routes={r['route_id']:(ops.get(r.get('agency_id',''),'atac'),r['route_short_name'] or r['route_long_name'],int(r['route_type'])) for r in read('routes')}; print('routes by kind',C.Counter(r[2] for r in routes.values()))
    ids=list(read('stops')); pos=dict(zip((s['stop_id'] for s in ids),G.many(np.array([float(s['stop_lon']) for s in ids]),np.array([float(s['stop_lat']) for s in ids])))); names={s['stop_id']:readable(s['stop_name']) for s in ids}
    dates=C.defaultdict(set)
    for r in read('calendar'):
        day,end=(dt.datetime.strptime(r[k],'%Y%m%d').date() for k in('start_date','end_date'))
        while day<=end:
            if r[day.strftime('%A').lower()]=='1': dates[r['service_id']].add(day.strftime('%Y%m%d'))
            day+=dt.timedelta(1)
    for r in read('calendar_dates'): (dates[r['service_id']].add if r['exception_type']=='1' else dates[r['service_id']].discard)(r['date'])
    pts=C.defaultdict(list)
    for r in read('shapes'): pts[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon']),float(r['shape_pt_lat'])))
    shapes={}
    for k,p in pts.items():
        q=np.array(sorted(p)); q=G.many(q[:,1],q[:,2])
        if len(q)>1 and MAP.intersects(l:=LineString(q)) and l.length: shapes[k]=l.simplify(.4)
    trips={}
    for r in read('trips'):
        op,line,kind=routes[r['route_id']]; kind='tram' if kind==0 or 900<=kind<1000 else 'bus' if kind in(3,11) or 700<=kind<900 else None
        if kind and r.get('shape_id') in shapes and dates.get(r['service_id']): trips[r['trip_id']]=(kind,op,line,r['service_id'],r['shape_id'])
    calls=C.defaultdict(list)
    for r in read('stop_times'):
        if r['trip_id'] in trips: calls[r['trip_id']].append((int(r['stop_sequence']),r['stop_id'],seconds(r['arrival_time'] or r['departure_time'])))
    every=sorted(set().union(*dates.values())); print('from',every[0],'to',every[-1],len(shapes),'shapes on the map',C.Counter(t[0] for t in trips.values()),'trips')
    return trips,calls,shapes,pos,names,dates,[every[0],every[-1]]
def table(kind,F,on_rails=None):
    trips,calls,shapes,pos,names,dates,span=F; data=dict(paths=[],patterns=[],times=[],services=[],trips=[],dates={}); I=C.defaultdict(dict); known={}; bad=C.Counter()
    for t,(k,op,line,svc,sh) in trips.items():
        if k!=kind: continue
        st=sorted(calls[t]); stops=tuple(s for _,s,_ in st); key=(op,line,sh,stops)
        if len(st)<2 or st[0][2] is None or st[-1][2] is None or st[-1][2]<=st[0][2]: bad['no times']+=1; continue
        if key not in known:
            l=shapes[sh]; d=along(l,[pos[s] for s in stops]); off=max(Point(pos[s]).distance(l.interpolate(v)) for s,v in zip(stops,d)); bad['stops over 60 m off their line']+=off>60; a,b=0,len(d)-1
            if kind=='bus':
                q=np.array(l.segmentize(5).coords); far=np.r_[0,np.hypot(*np.diff(q,axis=0).T).cumsum()]; c=far[shapely.contains_xy(NEAR,q)]; known[key]=None   # measured along the line: one that comes back the same way passes a point twice
                if not len(c): continue
                a=max(0,bisect.bisect_right(d,min(c))-1); b=min(len(d)-1,bisect.bisect_left(d,max(c)))
                if b<=a: continue
                l=substring(l,d[a],d[b])
                if l.length<30: continue
            path=np.array(l.coords); dist=[v-d[a] if kind=='bus' else v for v in d[a:b+1]]; more=[]
            if on_rails: q,o,n,on=on_rails(path); print(line,names[stops[0]],'-',names[stops[-1]],'on rails',round(float(on),2),'moved',round(float(np.median(np.hypot(*(o-q).T))),1)); dist=refit(dist,path,n); path=n; more=[[names[s] for s in stops]]
            p=intern(data['patterns'],I['p'],[op,line,intern(data['paths'],I['l'],pack(path)),[round(v,1) for v in dist],*more]); known[key]=(p,a,b,d)
        if not known[key]: continue
        p,a,b,d=known[key]; T=gaps([v for *_,v in st],d)[a:b+1]
        if T[-1]<=T[0]: bad['no times']+=1; continue
        data['trips'].append([intern(data['services'],I['s'],sorted(dates[svc])),T[0],p,intern(data['times'],I['t'],[v-T[0] for v in T])]); data['dates'][op]=span
    print(kind,'left out or odd',dict(bad)); return freeze(data)
def raster(line): return [(a,b,False) for a,b in zip(*(lambda q:(q,q[1:]))(np.array(line.coords))) if np.hypot(*(b-a))>.05]
def lines(OV,GTFS):
    F=feed(GTFS); json.dump([[round(x,1),round(z,1),F[4][s]] for s,(x,z) in F[3].items() if MAP.contains(Point(x,z))],open(OV+'/stops.json','w'),ensure_ascii=False); T=[G.geom(r) for r in rows(OV,'segment') if r.get('class')=='tram']; tram=table('tram',F,follower([s for g in T for s in raster(g)])); dump('tram',tram); dump('buses',table('bus',F)); dump('platforms',platforms(OV,tram))
def platforms(OV,tram):
    track=unary_union([LineString(np.array(p,float).reshape(-1,2).cumsum(0)/10) for p in tram['paths']]).intersection(MAP.buffer(100)) if tram['paths'] else None; out=[]; why=C.Counter()
    if track is None: return out
    room=track.buffer(1.3); shapely.prepare(track); solid=[]; raised=[]
    for f in glob.glob(W+'/[-0-9]*_*.json'):
        for k,t in json.load(open(f)).items():
            o=np.array([int(v)*400 for v in k.split('_')],float); run=lambda r:np.array(r,float).reshape(-1,2).cumsum(0)/10+o
            if track.distance(shapely.box(*o,*(o+400)))>10: continue
            solid+=[shapely.make_valid(Polygon(run(u[6][0]))) for u in t.get('units',[]) if len(u[6][0])>5]; raised+=[Polygon(run(p[0]),[run(h) for h in p[1:] if len(h)>5]).buffer(0) for p in t.get('raised',[]) if len(p[0])>5]
            for e in t.get('edges',[]):
                l=LineString(run(e[5])) if len(e[5])>3 else None
                if l and l.length>.5: own=[v/10 for v in e[6]]; solid+=[(l.offset_curve(v) if v else l).buffer(1.05,cap_style='flat') for v in own+([] if e[2] else [-v for v in own])]
    solid=shapely.STRtree(solid); kerb=shapely.STRtree(raised)
    for r in rows(OV,'infrastructure'):
        tags=dict(r.get('source_tags') or [])
        if r['class']!='platform' or tags.get('tram')!='yes' and tags.get('railway')!='platform' or tags.get('subway')=='yes' or tags.get('train')=='yes' or r['geometry']['type']!='LineString': continue
        if not MAP.contains(Point(G.ll(*r['geometry']['coordinates'][0]))): continue
        g=G.geom(r); m=g.interpolate(.5,normalized=True)
        if not MAP.contains(m) or g.distance(track)>4: why['by no line that runs']+=1; continue
        p,q=np.array(g.coords[0]),np.array(g.coords[-1]); u=q-p; L=np.hypot(*u); u/=L or 1
        if L<12: why['short']+=1; continue
        n=track.interpolate(track.project(m)); z=np.array([-u[1],u[0]]); z=-z if z@np.array([n.x-m.x,n.y-m.y])<0 else z; c=(p+q)/2; h=min(L/2,16); edge=np.array([n.x,n.y])-z*1.4; c=c+z*((edge-c)@z)   # its edge lies by the doors
        R=Polygon([c+u*a+z*b for a,b in((-h,-2.2),(h,-2.2),(h,0),(-h,0))])
        if R.intersection(room).area>.8: why['in the way of the trams']+=1; continue
        if sum(raised[i].intersection(R).area for i in kerb.query(R))>.5*R.area: why['pavement already']+=1; continue
        if len(solid.query(R,predicate='intersects')): why['houses or lanes there']+=1; continue
        ring=np.round(np.array(R.exterior.coords)[:-1]*10).astype(int); out.append([(r.get('names') or {}).get('primary') or '',np.diff(ring,axis=0,prepend=0).ravel().tolist(),[]]); why['built']+=1
    print('platforms',dict(why)); return out
if __name__=='__main__': globals()[sys.argv[1]](*sys.argv[2:])
