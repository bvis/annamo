"""The metro below ground: every line from end to end, track by track, with its stations and platforms.

    python tools/transit/metro_lines.py CACHE      # needs pyarrow and shapely; CACHE keeps what was fetched

Tracks, station points and platform outlines are OpenStreetMap's, through Overture Maps (release below, ODbL). The order of the
stations is written out here, since a third of the tracks carry no line's name. A track is drawn in the direction its trains run,
so each direction finds its own way along the rails; running against the drawing costs extra.
Writes public/world/subway.json. Its lines leave the city's squares: the underground needs no streets above it.
"""
import collections, heapq, json, math, pickle, sys, unicodedata
from pathlib import Path
import numpy as np
from shapely import wkb
from shapely.geometry import LineString, Point, Polygon
import frame

RELEASE = '2026-12-16.0'
BOX = (1.95, 41.26, 2.32, 41.52)
AGAINST = 3.          # a metre against the running direction counts as three
S = lambda text: [n.strip() for n in text.split(',')]
LINES = {
 'L1': ('#cf1026', S('Hospital de Bellvitge,Bellvitge Rambla Marina,Avinguda Carrilet,Rambla Just Oliveras,Can Serra,Florida,Torrassa,Santa Eulàlia,Mercat Nou,Plaça de Sants,Hostafrancs,Espanya,Rocafort,Urgell,Universitat,Catalunya,Urquinaona,Arc de Triomf,Marina,Glòries,El Clot,Navas,La Sagrera,Fabra i Puig,Sant Andreu,Torras i Bages,Trinitat Vella,Baró de Viver,Santa Coloma,Fondo')),
 'L2': ('#93258d', S('Paral·lel,Sant Antoni,Universitat,Passeig de Gràcia,Tetuan,Monumental,Sagrada Família,Encants,El Clot,Bac de Roda,Sant Martí,La Pau,Verneda,Artigues | Sant Adrià,Sant Roc,Gorg,Pep Ventura,Badalona Pompeu Fabra')),
 'L3': ('#187c36', S('Zona Universitària,Palau Reial,Maria Cristina,les Corts,Plaça del Centre,Sants Estació,Tarragona,Espanya,El Poble-sec,Paral·lel,Drassanes,Liceu,Catalunya,Passeig de Gràcia,Diagonal,Fontana,Lesseps,Vallcarca,Penitents,Vall d’Hebron | Sant Genís,Montbau,Mundet,Valldaura,Canyelles,Roquetes,Trinitat Nova')),
 'L4': ('#e8ab00', S('Trinitat Nova,Via Júlia,Llucmajor,Maragall,Guinardó | Hospital de Sant Pau,Alfons X,Joanic,Verdaguer,Girona,Passeig de Gràcia,Urquinaona,Jaume I,Barceloneta,Ciutadella | Vila Olímpica,Bogatell,Llacuna,Poblenou,Selva de Mar,El Maresme | Fòrum,Besòs Mar,Besòs,La Pau')),
 'L5': ('#0268b2', S('Cornellà Centre,Gavarra,Sant Ildefons,Can Boixeres,Can Vidalet,Pubilla Cases,Ernest Lluch,Collblanc,Badal,Plaça de Sants,Sants Estació,Entença,Hospital Clínic,Diagonal,Verdaguer,Sagrada Família,Sant Pau | Dos de Maig,Camp de l\'Arpa,La Sagrera,Congrés | Indians,Maragall,Virrei Amat,Vilapicina,Horta,el Carmel,El Coll | La Teixonera,Vall d’Hebron | Sant Genís')),
 'L6': ('#797fb1', S('Barcelona-Plaça Catalunya,Provença,Gràcia,Sant Gervasi,Muntaner,La Bonanova,Les Tres Torres,Sarrià')),
 'L7': ('#ad5889', S('Barcelona-Plaça Catalunya,Provença,Gràcia,Plaça Molina,Pàdua,El Putxet,Avinguda Tibidabo')),
 'L8': ('#d94689', S('Barcelona-Plaça Espanya,Magòria-La Campana,Ildefons Cerdà,Europa | Fira,Gornal,Sant Josep,Avinguda Carrilet,Almeda,Cornellà-Riera,Sant Boi,Molí Nou | Ciutat Cooperativa')),
 'L9S': ('#e37d00', S('Aeroport T1,Aeroport T2,Mas Blau,Parc Nou,Cèntric,el Prat Estació,Les Moreres,Mercabarna,Parc Logístic,Fira,Europa | Fira,Can Tries - Gornal,Torrassa,Collblanc,Zona Universitària')),
 'L9N': ('#e37d00', S('La Sagrera,Onze de Setembre,Bon Pastor,Can Peixauet,Santa Rosa,Fondo,Església Major,Singuerlín,Can Zam')),
 'L10S': ('#2095c3', S('ZAL | Riu Vell,Ecoparc,Port Comercial | la Factoria,Zona Franca,Foc,Foneria,Ciutat de la Justícia,Provençana,Can Tries - Gornal,Torrassa,Collblanc')),
 'L10N': ('#2095c3', S('La Sagrera,Onze de Setembre,Bon Pastor,Llefià,la Salut,Gorg')),
 'L11': ('#88b438', S('Trinitat Nova,Casa de l\'Aigua,Torre Baró | Vallbona,Ciutat Meridiana,Can Cuiàs')),
 'L12': ('#9399cb', S('Sarrià,Reina Elisenda')),
}
# What the map calls a station where the game's entrances (metro.json) use another name.
STREET = {'El Clot': 'Clot', 'les Corts': 'Les Corts', 'El Poble-sec': 'Poble Sec', 'Vall d’Hebron | Sant Genís': "Vall d'Hebron", 'Congrés | Indians': 'Congrés', 'el Carmel': 'El Carmel',
          'Barcelona-Plaça Catalunya': 'Plaça Catalunya', 'Plaça Molina': 'Pl. Molina', 'Avinguda Tibidabo': 'Av. Tibidabo', 'Barcelona-Plaça Espanya': 'Plaça Espanya', 'Magòria-La Campana': 'Magòria La Campana'}

def fetch(cache):
    f = cache/f'metro-{RELEASE}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    import os, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    F, (a, b, c, d) = pc.field, BOX
    inside = (F('bbox', 'xmin') < c) & (F('bbox', 'xmax') > a) & (F('bbox', 'ymin') < d) & (F('bbox', 'ymax') > b)
    get = lambda where, what, cols: ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/{where}', filesystem=s3, format='parquet').to_table(filter=inside & what, columns=cols).to_pylist()
    rails = get('theme=transportation/type=segment', F('subtype') == 'rail', ['id', 'class', 'names', 'geometry', 'level_rules', 'connectors'])
    spots = get('theme=base/type=infrastructure', (F('subtype') == 'transit') & F('class').isin(['platform', 'subway_station']), ['class', 'names', 'geometry', 'level', 'source_tags'])
    cache.mkdir(parents=True, exist_ok=True); f.write_bytes(pickle.dumps((rails, spots))); return rails, spots

local = lambda g: np.array(frame.many([c[0] for c in g.coords], [c[1] for c in g.coords]))
name = lambda x: (x.get('names') or {}).get('primary')

class Rails:
    """The tracks as a net: knots where they join, stretches of rail between them."""
    def __init__(self, rows):
        self.seg, self.out, self.back = [], collections.defaultdict(list), collections.defaultdict(list)
        for x in rows:
            line = LineString(local(wkb.loads(x['geometry']))); L = line.length
            level = lambda t, r=x.get('level_rules') or []: next((q['value'] for q in r if not q.get('between') or q['between'][0] <= t <= q['between'][1]), 0)
            knots = sorted((c['at'], c['connector_id']) for c in x.get('connectors') or []); k = len(self.seg); self.seg.append((line, name(x), knots, level))
            for (a, p), (b, q) in zip(knots, knots[1:]):
                self.out[p].append((q, k, a*L, b*L)); self.back[q].append((p, k, a*L, b*L))
    def spots(self, point, reach):
        r = []
        for k, (line, *_ ) in enumerate(self.seg):
            d = line.distance(point)
            if d < reach: r.append((k, line.project(point), d))
        return r
    def ways(self, k, s, goals, limit):
        """From a place on a track to other places: {goal: (cost, [(track, from, to)])}."""
        line, _, knots, _ = self.seg[k]; L = line.length; found = {}; heap = []; n = 0; came = {}; best = {}
        def meet(node_cost, k2, a, b, trail):
            for g, (kg, sg) in goals.items():
                if kg == k2 and min(a, b)-1e-6 <= sg <= max(a, b)+1e-6:
                    c = node_cost + abs(sg-a)*(1 if b >= a else AGAINST)
                    if c < found.get(g, (1e18,))[0]: found[g] = (c, trail+[(k2, a, sg)])
        ahead = min(((a*L, q) for a, q in knots if a*L >= s), default=None); behind = max(((a*L, q) for a, q in knots if a*L <= s), default=None)
        for hop, w in ((ahead, 1), (behind, AGAINST)):
            if hop: meet(0, k, s, hop[0], []); c = abs(hop[0]-s)*w; heapq.heappush(heap, (c, n, hop[1], [(k, s, hop[0])])); n += 1
        while heap:
            c, _, p, trail = heapq.heappop(heap)
            if p in best or c > limit: continue
            best[p] = c
            for q, k2, a, b in self.out[p]:
                meet(c, k2, a, b, trail)
                if q not in best: heapq.heappush(heap, (c+b-a, n, q, trail+[(k2, a, b)])); n += 1
            for q, k2, a, b in self.back[p]:
                meet(c, k2, b, a, trail)
                if q not in best: heapq.heappush(heap, (c+(b-a)*AGAINST, n, q, trail+[(k2, b, a)])); n += 1
        return found
    def points(self, trail):
        P, levels, D = [], [], 0.
        for k, a, b in trail:
            line, _, _, level = self.seg[k]; L = line.length; inner = [line.project(Point(c)) for c in line.coords]
            stops = [a]+[t for t in (inner if b >= a else inner[::-1]) if min(a, b)+1e-6 < t < max(a, b)-1e-6]+[b]
            for t in stops:
                p = line.interpolate(t)
                if P and math.dist(P[-1], (p.x, p.y)) < 1e-3: continue
                if P: D += math.dist(P[-1], (p.x, p.y))
                P.append((p.x, p.y)); v = level(t/L if L else 0)
                if not levels or levels[-1][1] != v: levels.append([round(D), v])
        return P, levels

def pack(points):
    a = np.rint(np.asarray(points)*10).astype(int); a[1:] -= a[:-1].copy(); return a.flatten().tolist()

def strange(line, other):
    """Whether a track carries the name of another line."""
    label = {'L9S': 'L9', 'L9N': 'L9', 'L10S': 'L10', 'L10N': 'L10'}.get(line, line)
    return other and other[:1] == 'L' and other[1:2].isdigit() and label not in other.replace(' ', '/').split('/')

def route(rails, stations, line, order, strange=strange):
    """The cheapest way past all stations in turn."""
    layers = []
    for n in order:
        c = {}
        for p in stations[n]:
            for k, s, d in rails.spots(p, 110):
                if strange(line, rails.seg[k][1]) or (d >= c[k][1] if k in c else False): continue
                c[k] = (s, d)
        layers.append(c)
    state = {k: (d*2, None) for k, (s, d) in layers[0].items()}; trace = []
    for A, B in zip(layers, layers[1:]):
        nxt = {}
        for k, (cost, _) in state.items():
            for g, (c, trail) in rails.ways(k, A[k][0], {g: (g, s) for g, (s, d) in B.items()}, 9000).items():
                t = cost+c+B[g][1]*2
                if t < nxt.get(g, (1e18,))[0]: nxt[g] = (t, (k, trail))
        assert nxt, f'{line}: no way on from {order[len(trace)]}'
        trace.append(nxt); state = nxt
    g = min(state, key=lambda k: state[k][0]); parts = []
    for layer in reversed(trace): k, trail = layer[g][1]; parts.append(trail); g = k
    return [x for part in reversed(parts) for x in part]

def build(rows, spots, lines, out_file, street={}, strange=strange):
    """The lines of a city: `lines` as LINES above, `street` as STREET, `strange` tells the tracks of other lines."""
    rails = Rails([x for x in rows if x['class'] in ('subway', 'narrow_gauge', 'standard_gauge', 'unknown')])
    stations = collections.defaultdict(list); decks = []
    for x in spots:
        g = wkb.loads(x['geometry']); tags = dict(x.get('source_tags') or [])
        if x['class'] == 'subway_station': c = g.centroid; stations[name(x)].append(Point(frame.ll(c.x, c.y)))
        elif g.geom_type == 'Polygon' and tags.get('tram') != 'yes' and tags.get('bus') != 'yes': decks.append((Polygon(local(g.exterior)).buffer(0), x.get('level') or 0))
    out = []
    for line, (color, order) in lines.items():
        ends = []
        for way in (order, order[::-1]):
            P, levels = rails.points(route(rails, stations, line, way, strange)); track = LineString(P); stops, last = [], -1e9
            for n in way:
                at = min((track.project(p) for p in stations[n]), key=lambda s: min(track.interpolate(s).distance(p) for p in stations[n])); sides = []
                for deck, level in decks:
                    if deck.distance(track) > 2.6 or deck.distance(track.interpolate(at)) > 90: continue
                    c = [(track.project(Point(q)), Point(q)) for q in deck.exterior.coords]; lo, hi = min(s for s, _ in c), max(s for s, _ in c)
                    if not 45 < hi-lo < 260: continue
                    m = track.interpolate((lo+hi)/2); f = track.interpolate((lo+hi)/2+2); q = deck.centroid; side = 1 if (f.x-m.x)*(q.y-m.y)-(f.y-m.y)*(q.x-m.x) > 0 else -1
                    slab = deck.area/(hi-lo); sides.append([side, round(lo, 1), round(hi, 1), round(deck.distance(track), 1), round(slab, 1)])
                sides.sort(key=lambda s: abs((s[1]+s[2])/2-at)); sides = [s for i, s in enumerate(sides) if all(s[0] != t[0] for t in sides[:i])]
                if sides: at = (sides[0][1]+sides[0][2])/2
                assert at > last, f'{line}: {n} lies before the station it follows ({at:.0f} {last:.0f})'; last = at
                stops.append([street.get(n, n), round(at, 1), *([sides] if sides else [])])
            ends.append({'track': pack(track.simplify(.15).coords), 'levels': levels, 'stops': stops})
        out.append({'line': line, 'color': color, 'ways': ends})
        s = ends[0]['stops']; print(line, len(s), 'stations', f"{s[-1][1]/1000:.1f} km", sum(len(x) > 2 for x in s), 'with platforms')
    Path(out_file).write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))

if __name__ == '__main__': build(*fetch(Path(sys.argv[1])), LINES, 'public/world/subway.json', STREET)
