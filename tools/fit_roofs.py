"""Fit roof planes from ICGC building returns. See roof_points.py for inputs.
With --plan (plan.json of tools/town.sh) only its squares are measured, and the rest of the catalogue stays."""
import argparse
import csv
from collections import Counter
import json
from pathlib import Path
import math
import numpy as np
import shapely as sh
import frame
from roof_points import maps

# Keep one return per half-metre cell, so overlapping flight lines get no extra weight.
S = 2000

def raster(folder, key):
    dst = folder / (key+'.grid.npy')
    if dst.exists():
        return
    points = np.load(folder / (key+'.npy'),mmap_mode='r')
    grid = np.zeros((S,S,3),dtype='uint16')
    grid[np.minimum(points[:,1]//25,S-1),np.minimum(points[:,0]//25,S-1)] = points
    tmp = folder / (key+'.building.npy')
    np.save(tmp,grid)
    tmp.replace(dst)

def cells(bounds):
    a,b,c,d = np.floor(np.array(bounds)/1000).astype(int)
    for x in range(a,c+1):
        for y in range(b,d+1):
            yield f'{x}{y-4000}',np.array([x*1000,y*1000])

def samples(p, grids):
    # Work in UTM until all intersecting scans have been joined.
    parts = []
    for key,origin in cells(p.bounds):
        if key not in grids:
            continue
        a,b,c,d = np.clip(np.floor((np.array(p.bounds)-np.tile(origin,2))*2).astype(int),0,S)
        g = grids[key][b:d+1,a:c+1]
        q = g[g[:,:,2]>0]/[50,50,100]
        q[:,:2] += origin
        parts.append(q)
    if not parts:
        return np.empty((0,3))
    q = np.concatenate(parts)
    return q[sh.contains_xy(p,q[:,0],q[:,1])]

def solve(x,z):
    # Iteratively downweight chimneys, dormers and returns from walls.
    A = np.column_stack((np.ones(len(z)),x))
    w = np.ones(len(z))
    for _ in range(4):
        t = A.T*w
        beta = np.linalg.solve(t@A,t@z)
        residual = np.abs(A@beta-z)
        w = np.minimum(1,.09/np.maximum(residual,.001))
    return beta,float(np.partition(residual,int(.8*len(z)))[int(.8*len(z))])

def gable(q,z,lo,hi):
    # Search for an off-centre ridge. Both slopes must be represented.
    width = hi-lo
    offsets = np.linspace(lo+.2*width,hi-.2*width,19)
    def search(offsets):
        v = -np.abs(q[:,None]-offsets)
        v -= v.mean(axis=0)
        slope = (z-z.mean())@v/(np.sum(v*v,axis=0)+1e-8)
        error = np.mean(np.minimum(abs(v*slope-(z-z.mean())[:,None]),.45),axis=0)
        return offsets[np.argmin(np.where(slope>.05,error,100))]
    best = search(offsets)
    best = search(best+np.linspace(-width/30,width/30,11))
    if min(np.mean(q<best),np.mean(q>best)) < .16:
        return
    beta,err = solve(-abs(q-best),z)
    if beta[1] > .05:
        return best,beta,err

def estimate(points,r,convex,details):
    xy,z = points[:,:2],points[:,2]
    base = np.median(z)
    flat = np.abs(z-base)
    flat80 = float(np.partition(flat,int(.8*len(z)))[int(.8*len(z))])
    if flat80 <= .13:
        details.update(eave=base, peak=base)
        return 'flat',flat80,None

    # Limit the cost on large halls. Evaluate the winning model on all samples below.
    take = np.linspace(0,len(z)-1,min(320,len(z)),dtype=int)
    q,h = xy[take],z[take]
    beta,err = solve(q,h)
    choices = [(err,'shed',beta[1:],beta[0])]
    edges = np.roll(r,-1,axis=0)-r
    lengths = np.linalg.norm(edges,axis=1)
    if lengths.min()<.05:
        return 'degenerate',flat80,None
    axes = edges/lengths[:,None]
    if err>.065:
        axis = axes[np.argmax(lengths)]
        for direction in (axis,np.array([-axis[1],axis[0]])):
            span = r@direction
            fit = gable(q@direction,h,span.min(),span.max())
            if fit:
                offset,coef,error = fit
                choices.append((error,'gable',(direction,offset,coef[1]),coef[0]))
            # Parallel gables on long halls. A fixed whole number of spans
            # is accepted only if it explains the returns across the footprint.
            for count in range(2,min(5,int(np.ptp(span)/4)+1)):
                width = np.ptp(span)/count
                profile = width/2 - abs((q@direction-span.min())%width-width/2)
                coef,error = solve(profile,h)
                if coef[1]>.08:
                    choices.append((error,'multiple',(direction,count,coef[1]),coef[0]))
        if convex:
            normals = np.column_stack((-axes[:,1],axes[:,0]))
            constants = (normals*r).sum(axis=1)
            normals *= -np.sign(constants[:,None])
            distances = q@normals.T+abs(constants)
            coef,error = solve(distances.min(axis=1),h)
            if coef[1]>.05:
                choices.append((error,'hip',coef[1],coef[0]))

    error,kind,params,intercept = min(choices,key=lambda c:c[0])
    if kind=='shed':
        slope = np.linalg.norm(params)
        if slope < .045:
            return 'low',flat80,None
        direction = params/slope
        offset = 0
    elif kind in ('gable','multiple'):
        direction,offset,slope = params
    else:
        slope = params
    if not .045 <= slope <= 1:
        return 'pitch',flat80,None
    grade = round(slope*1000)
    if kind=='hip':
        record = [0,grade]
        predicted = (xy@normals.T+abs(constants)).min(axis=1)*grade/1000
        rise = sh.maximum_inscribed_circle(sh.Polygon(r),tolerance=.025).length*grade/1000
        eave = intercept
    else:
        angle = round(math.atan2(direction[1],direction[0])*1800/math.pi)
        a = angle*math.pi/1800
        direction = np.array([math.cos(a),math.sin(a)])
        proj = xy@direction
        corners = r@direction
        if kind=='multiple':
            record = [3,grade,angle,offset]
            width = np.ptp(corners)/offset
            predicted = (width/2-abs((proj-corners.min())%width-width/2))*grade/1000
            rise = width*grade/2000
            eave = intercept
        elif kind=='gable':
            record = [2,grade,angle,round(offset*100)]
            predicted = -abs(proj-record[3]/100)*grade/1000
            rise = np.max(abs(corners-record[3]/100))*grade/1000
            eave = intercept-rise
        else:
            record = [1,grade,angle]
            predicted = proj*grade/1000
            rise = np.ptp(corners)*grade/1000
            eave = intercept+corners.min()*grade/1000
    residual = np.abs(predicted+intercept-z)
    error = float(np.partition(residual,int(.8*len(z)))[int(.8*len(z))])
    if error > .18 or error > flat80*.55 or flat80-error < .10:
        return 'uncertain',error,None
    if rise < .35 or rise > 9 or np.ptp(predicted) < .3:
        return 'rise',error,None
    if np.ptp(predicted) < rise*.45:
        return 'partial',error,None
    details.update(eave=eave, peak=eave+rise)
    return kind,error,record

def measure(unit,offset,grids,details,unclassified=()):
    def ring(r):
        return np.array(r).reshape(-1,2).cumsum(axis=0)*.1+offset
    rings = [ring(r) for r in unit[6]]
    if not rings or len(rings[0])<3:
        return 'degenerate',0,None,0
    r = rings[0]
    poly = sh.Polygon(r,rings[1:])
    if not poly.is_valid or poly.area<12:
        return 'small_or_invalid',0,None,0
    core = poly.buffer(-.55,join_style='mitre')
    if core.area<7:
        return 'narrow',0,None,0
    # Column by column: a matrix product may round the first and the last corner of a ring differently.
    p = sh.transform(core,lambda a:np.column_stack([a[:,0]*f[0]+a[:,1]*f[1]+o for f,o in zip(frame.F,(frame.e0,frame.n0))]))
    fallback = any(k in unclassified for k,_ in cells(p.bounds)) if unclassified else False
    details['source'] = 'unclassified_overlap' if fallback else 'building'
    points = samples(p,grids)
    n = len(points)
    details['coverage'] = min(1,n/(4*core.area))
    if fallback and (n < 60 or details['coverage'] < .72):
        return 'sparse',0,None,n
    if n < max(30,core.area*2):
        return 'sparse',0,None,n
    centre = r.mean(axis=0)
    points[:,:2] = frame.loc(points[:,:2])-centre
    # Even-sized samples can have a median halfway between two centimetres.
    # Compare in millimetres to include points exactly at either cutoff.
    height_mm = round(np.median(points[:,2])*1000) - unit[4]*100
    if (fallback and height_mm < 2800) or abs(height_mm-unit[0]*100) > (3500 if fallback else 6000):
        return 'height_mismatch',0,None,n
    try:
        kind,error,record = estimate(points,r-centre,poly.equals(poly.convex_hull),details)
    except np.linalg.LinAlgError:
        return 'degenerate',0,None,n
    if fallback and (record or kind=='flat') and error>.10:
        details.pop('eave',None)
        details.pop('peak',None)
        return 'uncertain',round(error,3),None,n
    return kind,round(error,3),record,n

def required(tiles):
    # Include any unit extending across an 800 m file boundary.
    for key,t in tiles.items():
        offset = np.array(list(map(int,key.split('_'))))*400
        if not t.get('units'):
            continue
        coords = np.concatenate([np.array(u[6][0]).reshape(-1,2).cumsum(axis=0) for u in t['units']])
        a = (coords*.1+offset) @ frame.F.T + (frame.e0,frame.n0)
        yield from (k for k,_ in cells([*a.min(axis=0),*a.max(axis=0)]))

def survey(tiles,grids,writer,unclassified):
    results = {}
    counts = Counter()
    for key,t in tiles.items():
        offset = np.array(list(map(int,key.split('_'))))*400
        for i,u in enumerate(t.get('units',[])):
            details = {}
            kind,error,record,n = measure(u,offset,grids,details,unclassified)
            item = record or []
            def field(k):
                return round(float(details[k]),3) if k in details else ''
            pitch = round(math.degrees(math.atan(item[1]/1000)),2) if item else (0 if kind=='flat' else '')
            angle = item[2]/10 if len(item)>2 else ''
            writer.writerow([key,i,u[2],kind,n,field('coverage'),field('eave'),field('peak'),pitch,angle,
                             item[3]/100 if kind=='gable' else '',item[3] if kind=='multiple' else '',
                             error if kind=='flat' or item else '',details.get('source','')])
            counts[kind] += 1
            if record is None:
                continue
            if str(i) in t.get('setbacks',{}):
                counts['special'] += 1
                continue
            # A change in the world numbering must not move a roof to another plot.
            check = u[2]
            for v in u[6][0]:
                check = (31*check+v) & 0xffffffff
            results.setdefault(key,{})[i] = [check,*record]
    return results,counts

def write(results,only=()):
    rows = {}
    counts = Counter()
    for roofs,stats in results:
        rows.update(roofs)
        counts.update(stats)
    dest = Path('cities/barcelona/roofs.json')
    if only:
        rows = {k:v for k,v in json.loads(dest.read_text()).items() if k not in only} | rows
    dest.write_text(json.dumps(rows,sort_keys=True,separators=(',',':'))+'\n')
    print(counts,'catalogue',sum(map(len,rows.values())))

FIELDS = ['tile','unit_index','building_id','fit','cells','coverage','eave_m','peak_m','pitch_deg',
          'slope_axis_deg','ridge_offset_m','spans','p80_error_m','source']

def process(folder,tiles,keys,writer):
    grids = {}
    for k in sorted(keys):
        raster(folder,k)
        grids[k] = np.load(folder/(k+'.grid.npy'),mmap_mode='r')
    unclassified = {k for k in grids if (folder/(k+'.unclassified')).exists()}
    return survey(tiles,grids,writer,unclassified)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    parser.add_argument('--plan',type=Path)
    args = parser.parse_args()
    folder = args.cache
    only = {f'{i}_{j}' for i,j in json.loads(args.plan.read_text())['tiles']} if args.plan else ()
    urls = json.loads((folder/'urls.json').read_text())
    if not urls or any(not (folder/(k+'.npy')).exists() for k in urls):
        raise SystemExit('Finish roof_points.py first')
    def run(writer):
        for path in maps():
            tiles = json.loads(path.read_text())
            if only:
                tiles = {k:t for k,t in tiles.items() if k in only}
            yield process(folder,tiles,set(required(tiles)) & urls.keys(),writer)
    with (folder/'survey.csv').open('w',newline='') as f:
        writer = csv.writer(f)
        writer.writerow(FIELDS)
        write(run(writer),only)
