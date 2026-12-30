"""python tools/transit/build_tram.py 1003.zip 1004.zip (TRAM GTFS from Mobility Database); then run tools/transit/tram_tracks.py"""
import csv,io,json,sys,zipfile
from collections import defaultdict
from pathlib import Path
import numpy as np
import frame
from freeze_timetable import freeze


def seconds(t):
    h,m,s=map(int,t.split(':'))
    return h*3600+m*60+s


def intern(table,item):
    if item not in table:
        table.append(item)
    return table.index(item)


def read(source,op,data):
    archive=zipfile.ZipFile(source)
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(archive.open(name+'.txt'),encoding='utf-8-sig'))
    stops={r['stop_id']:r['stop_name'] for r in rows('stops')}
    routes={r['route_id']:r['route_short_name'] for r in rows('routes')}
    days=defaultdict(list)
    for r in rows('calendar_dates'):
        if r['exception_type']=='1':
            days[r['service_id']].append(r['date'])
    dates=sum(days.values(),[])
    data['dates'][op]=[min(dates),max(dates)]
    services={k:intern(data['services'],v) for k,v in days.items()}
    coords=defaultdict(list)
    for r in rows('shapes'):
        coords[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon']),float(r['shape_pt_lat']),float(r['shape_dist_traveled'])))
    paths={}
    for key,points in coords.items():
        _,lon,lat,d=np.array(sorted(points)).T
        p=np.rint(frame.many(lon,lat)*10).astype(int)
        delta=np.diff(p,axis=0,prepend=[[0,0]])
        length=np.cumsum(np.linalg.norm(delta,axis=1)/10)
        length-=length[0]
        paths[key]=(len(data['paths']),d,length)
        data['paths'].append(delta.ravel().tolist())
    times=defaultdict(list)
    for r in rows('stop_times'):
        times[r['trip_id']].append((int(r['stop_sequence']),float(r['shape_dist_traveled']),seconds(r['arrival_time']),stops[r['stop_id']]))
    for r in rows('trips'):
        if r['service_id'] not in services: continue
        index,d,length=paths[r['shape_id']]
        seq=sorted(times[r['trip_id']])
        offsets=np.interp([s for _,s,_,_ in seq],d,length).round(1).tolist()
        assert len(seq)>1 and all(b>a for a,b in zip(offsets,offsets[1:]))
        line=routes[r['route_id']]
        pat=intern(data['patterns'],[op,line,index,offsets,[n for _,_,_,n in seq]])
        start=seq[0][2]
        timing=intern(data['times'],[t-start for _,_,t,_ in seq])
        data['trips'].append([services[r['service_id']],start,pat,timing])


data=dict(paths=[],patterns=[],trips=[],times=[],dates={},services=[])
for source,op in zip(sys.argv[1:],['baix','besos'],strict=True):
    read(source,op,data)
print({k:len(v) for k,v in data.items()})
Path('public/world/tram.json').write_text(json.dumps(freeze(data),ensure_ascii=False,separators=(',',':')))
