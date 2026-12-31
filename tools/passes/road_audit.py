"""Repair short raised-pavement intrusions across mapped traffic lanes.
Run from the repo root, with --write to apply. Coordinates in decimetres.
"""
import json,sys
from pathlib import Path
import numpy as np
from repo import world
from shapely import LineString,Polygon,STRtree,union_all,box,set_precision,get_parts

def ring(r,offset):
    return np.reshape(r,(-1,2)).cumsum(axis=0)+offset

def polygon(p,offset):
    return Polygon(ring(p[0],offset),[ring(r,offset) for r in p[1:]])

def encode(p,offset):
    for r in [p.exterior,*p.interiors]:
        points=np.asarray(r.coords,dtype=int)[:-1]-offset
        yield np.diff(points,axis=0,prepend=[[0,0]]).flatten().tolist()

def origin(name):
    return np.array([int(n)*4000 for n in name.split('_')])

def main(write):
    files=list(Path(world()).glob('*_*.json'))
    files=[f for f in files if f.stem.replace('-','').replace('_','').isdigit()]
    lanes=[]
    for f in files:
        for name,t in json.loads(f.read_text()).items():
            for e in t.get('edges',[]):
                if len(e)>8 and e[8]: continue   # the Rondas and tunnels run on another level
                street,path,offsets=e[4:7]
                if not street or len(path)<4: continue
                line=LineString(ring(path,origin(name)))
                if line.length<80: continue
                for shift in offsets:
                    lane=line.offset_curve(shift)
                    if lane.length>70: lanes.append(lane)
    index=STRtree(lanes)
    total=0
    for f in files:
        data=json.loads(f.read_text())
        changed=0
        for name,t in data.items():
            offset=origin(name)
            if not t.get('raised'): continue
            bounds=box(*offset,*(offset+4000))
            pavement=[polygon(p,offset) for p in t['raised']]
            mask=union_all([p if p.is_valid else p.buffer(0) for p in pavement])
            cuts=[]
            for i in index.query(bounds):
                lane=lanes[i]
                overlap=lane.intersection(mask).length
                # Preserve plazas, shared streets and paths dominated by paving.
                if overlap<18 or overlap>.32*lane.length: continue
                cuts.append(lane.buffer(14,quad_segs=3))
            if not cuts: continue
            cut=union_all(cuts).intersection(bounds)
            # Never trim through building footprints or their entrance margin.
            for u in t.get('units',[]):
                p=polygon(u[6],offset)
                if cut.intersects(p): cut=cut.difference(p.buffer(6))
            out=[]
            for raw,p in zip(t['raised'],pavement):
                if not p.is_valid or not cut.intersects(p) or p.intersection(cut).area<80:
                    out.append(raw); continue
                result=set_precision(p.difference(cut),1)
                parts=[g for g in get_parts(result) if g.geom_type=='Polygon' and g.area>=4]
                if not parts or p.area-result.area>24000:
                    out.append(raw); continue
                changed+=1
                out.extend(list(encode(g,offset)) for g in parts)
            t['raised']=out
        total+=changed
        if changed and write: f.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    print(len(lanes),'lane paths checked,',total,'pavement polygons corrected')

if __name__=='__main__': main('--write' in sys.argv)
