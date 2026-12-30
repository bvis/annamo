"""Fit GTFS entrances on the pavement, keeping the operator point for maps."""
import math
import json
from collections import defaultdict, Counter
import numpy as np
from shapely import contains_xy, prepare
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union

def ring(r): return np.array(r).reshape(-1,2).cumsum(axis=0)/10
def polygon(p): return Polygon(ring(p[0]),[ring(r) for r in p[1:]]).buffer(0)

def fit(world,locations,reach=6):
    """reach: how far a stairwell may stand from its point, in metres."""
    groups=defaultdict(list)
    for row in locations:
        groups[math.floor(row[0]/400),math.floor(row[1]/400)].append(row)
    result=Counter()
    for (i,j),rows in groups.items():
        tile=json.loads((world/f'{i//2}_{j//2}.json').read_text())[f'{i}_{j}']
        pavement=unary_union([polygon(p) for p in tile.get('raised',[])])
        blocks=[polygon(u[6]) for u in tile.get('units',[])]
        for kind,stuff in tile.get('things',{}).items():
            if kind=='metro': continue
            r={'bus':2,'rack':1.8,'table':1.45,'bins':1.25,'dock':3}.get(kind,.65)
            blocks.extend(Point(x/10,z/10).buffer(r,quad_segs=3) for x,z,*_ in stuff)
        for group in ('trees','lamps'):
            blocks.extend(Point(x/10,z/10).buffer(.6,quad_segs=3) for x,z,*_ in tile.get(group,[]))
        free=pavement.difference(unary_union(blocks))
        edges=[LineString(ring(e[5])) for e in tile.get('edges',[]) if len(e[5])>=4]
        for row in rows:
            x,z=row[0]-400*i,row[1]-400*j
            origin=Point(x,z)
            angle=0
            if edges:
                road=min(edges,key=origin.distance)
                s=road.project(origin)
                a,b=road.interpolate(max(s-2,0)),road.interpolate(s+2)
                angle=math.atan2(b.y-a.y,b.x-a.x)
            prepare(free)
            # If no safe stairwell fits, place only the wayfinding post.
            for kind in ([row[4],'post'] if row[4]!='station' else ['post']):
                w,h={'stairs':(2.4,1.34),'lift':(1.05,1.05),'post':(.18,.18)}[kind]
                limit=16 if kind=='post' else reach
                offsets=np.arange(-limit,limit+.1,.5)
                dx,dz=np.meshgrid(offsets,offsets)
                valid=contains_xy(free,x+dx,z+dz)&(dx**2+dz**2<=limit**2)
                options=sorted(zip(dx[valid],dz[valid]),key=lambda v:v[0]**2+v[1]**2)
                chosen=None
                for u,v in options:
                    c,d=math.cos(angle),math.sin(angle)
                    p=Polygon([(x+u+c*l-d*r,z+v+d*l+c*r) for l,r in [(w,h),(w,-h),(-w,-h),(-w,h)]])
                    if free.contains(p):
                        chosen=p
                        break
                if chosen is None: continue
                row.extend([round(x+u,2),round(z+v,2),round(-angle,4),kind])
                free=free.difference(chosen.buffer(.5))
                result[kind]+=1
                break
            else: result['map only']+=1
    print('Metro placements',result)
