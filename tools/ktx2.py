"""Packs the largest pictures once more, as KTX2 (Basis Universal, ETC1S): a graphics card keeps those packed, in an eighth to a quarter of the memory.
Each .ktx2 lies next to its .webp, which stays: it is what the other tools read and write, and what the game falls back on (src/render/later.js).
Run this after a change to one of them; tools/ktx2.json says which picture each was made from, and a test compares.
Needs `basisu` 1.16 or later (https://github.com/BinomialLLC/basis_universal), on the PATH or named in BASISU.
usage: python tools/ktx2.py          packs what has changed
       python tools/ktx2.py --all    packs everything again"""
import sys,os,json,glob,hashlib,shutil,subprocess,tempfile,cv2
from concurrent.futures import ThreadPoolExecutor
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIST=f'{ROOT}/tools/ktx2.json'
QUALITY=200   # of 255. At 128 the colors of roofs and rooms run into blotches
def pictures():
    for public in [f'{ROOT}/public',*sorted(glob.glob(f'{ROOT}/cities/*/public'))]:
        for n in ('shopRooms','shopBehind','homeRooms','world/ortho-[0-9]*'): yield from sorted(glob.glob(f'{public}/{n}.webp'))
def mark(path): return hashlib.sha256(open(path,'rb').read()).hexdigest()[:16]
def pack(path):
    im=cv2.imread(path); h,w=im.shape[:2]; W,H=-(-w//4)*4,-(-h//4)*4   # packed in blocks of 4 x 4
    if (W,H)!=(w,h): im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
    with tempfile.TemporaryDirectory() as t:
        cv2.imwrite(f'{t}/a.png',im)   # upside down, as the graphics card reads it: it cannot turn a packed picture
        subprocess.run([os.environ.get('BASISU') or shutil.which('basisu') or sys.exit('basisu is missing'),'-ktx2','-mipmap','-y_flip','-no_multithreading','-q',str(QUALITY),'-comp_level','2',f'{t}/a.png','-output_file',f'{t}/a.ktx2'],check=True,stdout=subprocess.DEVNULL)
        shutil.move(f'{t}/a.ktx2',path[:-5]+'.ktx2')
    return path
if __name__=='__main__':
    was=json.load(open(LIST)) if os.path.exists(LIST) and '--all' not in sys.argv else {}; now={}; todo=[]
    for p in pictures():
        k=os.path.relpath(p,ROOT); now[k]=mark(p)
        if was.get(k)!=now[k] or not os.path.exists(p[:-5]+'.ktx2'): todo.append(p)
    for public in {k.split('public/')[0]+'public' for k in now}:   # of pictures that are gone
        for f in glob.glob(f'{ROOT}/{public}/**/*.ktx2',recursive=True):
            if os.path.relpath(f[:-5]+'.webp',ROOT) not in now: os.remove(f)
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        for p in pool.map(pack,todo): print(os.path.relpath(p,ROOT),os.path.getsize(p),'->',os.path.getsize(p[:-5]+'.ktx2'))
    json.dump(now,open(LIST,'w'),indent=1,sort_keys=True)
