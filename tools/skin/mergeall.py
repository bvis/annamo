from merge import *
from multiprocessing import Pool
def one(q):
    try:
        o,i=merge(q); cv2.imwrite(f'{D}o/{q}.png',o,[cv2.IMWRITE_PNG_COMPRESSION,2]); np.savez_compressed(f'{D}o/{q}.npz',bad=i['bad'],conf=i['conf'],qual=i['qual'],blown=i['blown'],lab=i['lab'],fit=i['fit'],K=i['K'],su=i['su'],ids=i['ids'],dl=i['dl'],gain=i['gain']); return q,None
    except Exception as e: return q,repr(e)[:120]
if __name__=='__main__':
    os.makedirs(D+'o',exist_ok=True); t0=time.time(); J=sorted(INFO,key=lambda q:(F[q]['L']>30,hash(q*7919)%1000)); J=[q for q in J if not os.path.exists(f'{D}o/{q}.npz')]; bad=[]
    with Pool(4) as p:
        for k,(q,e) in enumerate(p.imap_unordered(one,J)):
            if e: bad.append((q,e))
            if k%20==0: print(k,'of',len(J),round(time.time()-t0),'s',len(bad),flush=True)
    print('done',len(J),round(time.time()-t0),'s bad',bad[:5],flush=True)
