"""The expressways and bridges of new ground (tools/extend.py), where neither the city's map nor an extract of OpenStreetMap is at hand: from Overture Maps (ODbL),
with the heights of their decks out of the laser survey of the ICGC (CC BY 4.0). Takes the place of ways.py and levels.py.
usage: RONDAS_WORK=dir python ways_overture.py overture_dir registry_dir plan.json base_world     then heights, ribbons, shapes and squares.py
       RONDAS_WORK=dir python ways_overture.py back plan.json base_world                                  puts the finished tiles into public/world
Only tiles of the plan are touched. Those at the old edge that hold finished roads get all of them anew, with the heights, lanes and signs they had."""
from paths import *
import json,glob,math,shutil,zlib,numpy as np,shapely
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,TOOLS); import frame as G, catastro as K, registry_survey as RS
T=400; load=lambda f:json.load(open(f)); squares=lambda W:sorted(f for f in glob.glob(W+'/[-0-9]*_*.json'))
def main(ov,reg,planned,base):
    old={k:t for f in squares(base) for k,t in load(f).items()}; mine={f'{i}_{j}' for i,j in load(planned)['tiles']}
    for d in(BEFORE,AFTER,WORK+'mtm'): shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    open(WORK+'ground_stays','w').close()
    for f in squares(WORLD):
        d={k:t for k,t in load(f).items() if k in mine}
        for t in d.values():
            t.pop('road',0); t.pop('cut',0); t['edges']=[e for e in t.get('edges',[]) if not(len(e)>8 and e[8])]
        if d: json.dump(d,open(BEFORE+os.path.basename(f),'w'),separators=(',',':'),ensure_ascii=False)
    for n in('heights','city','ages'): shutil.copy(f'{WORLD}{n}.json',BEFORE)
    ends=[]   # how high the finished roads run on past their own squares: the new ones begin there
    for k,t in old.items():
        o=np.array([int(v)*T for v in k.split('_')],float)
        for e in t.get('edges',[]):
            if len(e)>8 and e[8] and len(e[5])>3: ends.append((shapely.LineString(np.cumsum(np.array(e[5],float).reshape(-1,2),0)/10+o),[h/100 for h in e[8]],len(e[6])))
    area=shapely.union_all([shapely.box(i*T-150,j*T-150,i*T+T+150,j*T+T+150) for i,j in(map(int,k.split('_')) for k in mine)]); shapely.prepare(area); out=[]; ask=[]
    ET=shapely.STRtree([q[0] for q in ends])
    def lanes(l):
        m,a,b=(l.interpolate(q,normalized=True) for q in(.5,.45,.55)); i=ET.query_nearest(m,max_distance=5); u=(b.x-a.x,b.y-a.y)
        for k in i:
            g=ends[k][0]; d=g.project(m); p,q=g.interpolate(max(0,d-1)),g.interpolate(d+1); v=(q.x-p.x,q.y-p.y); c=(u[0]*v[0]+u[1]*v[1])/((math.hypot(*u)*math.hypot(*v)) or 1)
            if c>.9: return ends[k][2]
    PATH=('footway','cycleway','path','pedestrian'); rows=[(r,g) for r in load(ov+'/segment.json')['rows'] if r.get('subtype')=='road' or r.get('class')=='tram' for g in[G.geom(r)] if g.length>.5 and g.intersects(area)]
    slim=lambda r:r['subtype']=='rail' or r['class'] in PATH     # trams, walkers and bicycles: a deck without cars or paint
    long=lambda r,g:[(u,v) for u,v in RS.spans(r,'is_bridge') if (v-u)*g.length>25]; foot={k['connector_id'] for r,g in rows if slim(r) for u,v in long(r,g) for k in r.get('connectors') or [] if u-1e-6<=k['at']<=v+1e-6}
    cars=[g.buffer(6.5,cap_style=2) for r,g in rows if not slim(r) and long(r,g)]; CT=shapely.STRtree(cars)
    beside=lambda r,g:r['subtype']!='rail' and slim(r) and any(cars[i].intersection(g).length>.6*g.length for i in CT.query(g))   # the pavement of a bridge for cars is part of that bridge
    for r,g in rows:
        if beside(r,g): continue
        big=r['class'] in('motorway','trunk'); car=big or r['class'] in('primary','secondary','tertiary','residential','unclassified','living_street'); up=[(u,v) for u,v in RS.spans(r,'is_bridge') if (v-u)*g.length>25 or big]; tu=RS.spans(r,'is_tunnel')
        thin=slim(r); near=[k['at'] for k in r.get('connectors') or [] if k['connector_id'] in foot]
        if not(car or up or thin and near): continue
        lv=[(q.get('value'),*(q.get('between') or (0,1))) for q in r.get('level_rules') or []]; m=np.array(g.coords); s=np.r_[0,np.cumsum(np.hypot(*np.diff(m,axis=0).T))]; L=s[-1]
        if L<.5: continue
        name={round(k['at']*L,1):k['connector_id'] for k in r.get('connectors') or []}; cuts=sorted({0,1,*[round(q,6) for a in(up,tu) for b in a for q in b],*[k['at'] for k in r.get('connectors') or []]})
        for a,b in zip(cuts,cuts[1:]):
            if (b-a)*L<.3: continue
            mid=(a+b)/2; on=any(u<=mid<=v for u,v in up); under=any(u<=mid<=v for u,v in tu); q=[a*L,*[x for x in s if a*L+.05<x<b*L-.05],b*L]; P=[[round(float(np.interp(x,s,m[:,k])),2) for k in(0,1)] for x in q]
            if thin and not on and not any(a-1e-6<=v<=b+1e-6 for v in[*near,*[q for w in up for q in w]]): continue   # of paths only what leads onto a bridge
            t=dict(highway='residential' if thin else r['class']+('_link' if r.get('subclass')=='link' else ''),name=(r.get('names') or {}).get('primary') or '',oneway='yes' if RS.heading(r) else 'no',layer=str(next((v for v,u,w in lv if u<=mid<=w),1 if on else 0)))
            if thin: t.update(quiet=True,oneway='yes',name='',**({} if r['subtype']=='rail' else {'foot':True}))
            if on: t['bridge']='yes'
            if under: t['tunnel']='yes'
            n=lanes(shapely.LineString(P)) if car else None
            if n: t['lanes']=str(n)
            out.append(dict(id=len(out)+1,n=[name.get(round(x,1),f'{r["id"]}@{x:.1f}') for x in q],p=P,t=t,**({'over':True} if on and not big else {})))
            if (big or on) and not under:
                l=shapely.LineString(P); w=2.6 if r['class'] in('motorway','trunk') else .9   # heights.py believes only what lies well inside the road, and a street is narrow there
               
                for d in np.arange(min(3,l.length/2),l.length,9):
                    p,z=l.interpolate(d),l.interpolate(min(l.length,d+1)); y=l.interpolate(max(0,d-1)); h=math.hypot(z.x-y.x,z.y-y.y) or 1; ask+=[(*G.utm(p.x-(z.y-y.y)/h*o,p.y+(z.x-y.x)/h*o),on) for o in(-w,w)]
    print(len(out),'pieces of road,',len(ask),'heights to ask for',flush=True)
    seen=WORK+'laser.json'; have=load(seen) if os.path.exists(seen) else {}; key=lambda q:f'{q[0]:.1f},{q[1]:.1f}'; todo=[q for q in ask if key(q) not in have]
    with ThreadPoolExecutor(24) as ex:
        for q,a,b in zip(todo,ex.map(lambda q:K.ask(K.BARE,*q[:2]),todo),ex.map(lambda q:K.ask(K.TALL,*q[:2]),todo)): have[key(q)]=[a,b]
    json.dump(have,open(seen,'w'))
    deep=[shapely.LineString(w['p']).buffer(14) for w in out if w['t'].get('tunnel')]; DT=shapely.STRtree(deep)   # the ground over a tunnel says nothing of the road in it
    lev=[[x,y,str(v)] for x,y,v in load(reg+'/level.json') if not deep or not len(DT.query(shapely.Point(G.loc([x,y])[0]),predicate='within'))]
    TR=shapely.STRtree([l.buffer(13,cap_style=2) for l,*_ in ends]); held=0
    decks=[shapely.LineString(w['p']).buffer(9) for w in out if w['t'].get('bridge')]; KT=shapely.STRtree(decks)
    for q in ask:
        a,b=have[key(q)]
        if not q[2] and len(KT.query(shapely.Point(G.loc(q[:2])[0]),predicate='within')): continue   # under a bridge the survey guesses the ground from what lies beside it
        if len(TR.query(shapely.Point(G.loc(q[:2])[0]),predicate='within')): held+=1; continue
        if a is not None: lev.append([q[0],q[1],str(round(a+(b if q[2] and b and b<25 else 0),2))])   # on a bridge what stands above the bare ground is the bridge
    for l,h,_ in ends:   # where a finished road comes in, close enough together to outweigh the laser
        if not area.intersects(l): continue
        at=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(l.coords),axis=0).T))]
        for d in np.arange(0,l.length,3): p=l.interpolate(d); lev.append([*map(float,G.utm(p.x,p.y)),str(round(float(np.interp(d,at,h)),2))])
    print('beside finished roads',held)
    json.dump(dict(level=lev),open(WORK+'mtm/all.json','w')); json.dump(out,open(WORK+'ways.json','w'),ensure_ascii=False); print(len(mine),'tiles',len(lev),'levels')
def back(planned,base):
    n=0; old={k:t for f in squares(base) for k,t in load(f).items()}
    for f in squares(AFTER):
        new=load(f)
        for k,t in new.items():
            s=old.get(k,{}).get('road',{}).get('signs')
            if s and 'road' in t: t['road']['signs']=s
        g=WORLD+os.path.basename(f); d=load(g); d.update(new); n+=sum('road' in t for t in new.values()); json.dump(d,open(g,'w'),separators=(',',':'),ensure_ascii=False)
    h,w=load(AFTER+'heights.json'),load(WORLD+'heights.json'); w['dry']=[r for r in w.get('dry',[]) if r not in h['dry']]+h['dry']; json.dump(w,open(WORLD+'heights.json','w'),separators=(',',':')); print('tiles with roads of their own',n,'| below the sea',len(h['dry']))
if __name__=='__main__': back(*sys.argv[2:]) if sys.argv[1]=='back' else main(*sys.argv[1:])
