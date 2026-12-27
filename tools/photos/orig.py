import json,os,sys,requests,cv2
from concurrent.futures import ThreadPoolExecutor
N={r[1]:r[2] for r in json.load(open('near.json'))}
J=[int(a) for a in sys.argv[1:]]; os.makedirs('orig',exist_ok=True)
def g(j):
    i=N[j]; p=f'orig/{i}.jpg'
    try:
        if not os.path.exists(p):
            u=requests.get(f'https://graph.mapillary.com/{i}?fields=thumb_original_url,creator',timeout=25).json(); b=requests.get(u['thumb_original_url'],timeout=40).content; open(p,'wb').write(b)
        return j,i,cv2.imread(p).shape
    except Exception as e: return j,i,repr(e)[:200]
with ThreadPoolExecutor(8) as ex:
    for r in ex.map(g,J): print(r)
