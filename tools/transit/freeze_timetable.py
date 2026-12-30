"""Freeze dated GTFS trips into one typical weekday, Saturday and Sunday.
usage: python tools/transit/freeze_timetable.py [public/world/buses.json ...]

Each trip becomes [days, start, pattern, timing], where days adds up 1 (weekday),
2 (Saturday) and 4 (Sunday). A snapshot has no dates, so it never expires.
tools/world/build_transit.py and cities/barcelona/tools/{buses,trams}.py call freeze() themselves.
"""
import collections
import datetime as dt
import json
import sys
from pathlib import Path


def typical(counts):
    """The first date that runs the most common number of trips."""
    best=collections.Counter(counts.values()).most_common()
    top=max(n for n,times in best if times==best[0][1])
    return min(d for d,n in counts.items() if n==top)


def freeze(data):
    if 'services' not in data:
        return data
    services=[set(s) for s in data['services']]
    ops=[p[0] for p in data['patterns']]
    masks=collections.defaultdict(lambda:[0]*len(services))
    for op,(start,end) in data['dates'].items():
        used=collections.Counter(t[0] for t in data['trips'] if ops[t[2]]==op)
        kinds={1:{},2:{},4:{}}
        for date in set().union(*(services[s] for s in used)):
            if not start<=date<=end:
                continue
            day=dt.datetime.strptime(date,'%Y%m%d').weekday()
            bit=1 if day<5 else 2 if day==5 else 4
            kinds[bit][date]=sum(n for s,n in used.items() if date in services[s])
        for bit,counts in kinds.items():
            date=typical(counts)
            print(op,{1:'weekday',2:'Saturday',4:'Sunday'}[bit],date,counts[date],'trips')
            for s in used:
                if date in services[s]:
                    masks[op][s]|=bit
    merged=collections.defaultdict(int)
    for service,start,pattern,timing,*_ in data['trips']:
        bits=masks[ops[pattern]][service]
        if bits:
            merged[start,pattern,timing]|=bits
    # Keep only the shapes, stop patterns and timings that still run.
    def keep(used):
        order=sorted(used)
        return order,{old:new for new,old in enumerate(order)}
    patterns,pat=keep({p for _,p,_ in merged})
    timings,tim=keep({t for _,_,t in merged})
    paths,pth=keep({data['patterns'][p][2] for p in patterns})
    rows=[]
    for p in patterns:
        op,line,path,dist,*names=data['patterns'][p]
        # Trams keep their stop names. Bus stop IDs only served the live feed.
        named=names and names[0] and isinstance(names[0][0],str)
        rows.append([op,line,pth[path],dist]+(names if named else []))
    return dict(paths=[data['paths'][i] for i in paths],patterns=rows,
        times=[data['times'][i] for i in timings],
        trips=[[bits,s,pat[p],tim[t]] for (s,p,t),bits in sorted(merged.items())])


if __name__=='__main__':
    for name in sys.argv[1:] or ['public/world/buses.json','public/world/tram.json']:
        path=Path(name)
        text=json.dumps(freeze(json.loads(path.read_text())),ensure_ascii=False,separators=(',',':'))+'\n'
        print(name,path.stat().st_size,'->',len(text.encode()))
        path.write_text(text)
