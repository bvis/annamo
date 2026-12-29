"""Kinds of the trees on two squares of Sant Adrià de Besòs, read off the aerial photograph of the ICGC: jacarandas along one side of
Plaça de la Vila, red-leaved plums on Plaça de l'Església. Overture Maps gives only their places. Run it after tools/town.sh."""
import json,os,sys
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','world')
B=json.load(open(f'{W}/botany.json'))
def jacaranda(x,z): a,b=x-4740.6,z+5381.8; return -3<a*.59-b*.81<72 and abs(a*.81+b*.59)<3.5
def plum(x,z): return (x-4452)**2+(z+5746)**2<17**2
for f,k,code,rule in(('5_-7','11_-14','j',jacaranda),('5_-8','11_-15','r',plum)):
    i,j=map(int,k.split('_')); t=json.load(open(f'{W}/{f}.json'))[k]['trees']; old=B.get(k,''); old=old if len(old)==len(t) else ''.join('padn'[r[2]] for r in t)
    B[k]=''.join(code if rule(i*400+r[0]/10,j*400+r[1]/10) else c for c,r in zip(old,t)); print(k,B[k].count(code)); assert B[k].count(code)>5
if '--write' in sys.argv: open(f'{W}/botany.json','w').write(json.dumps(B,separators=(',',':'),ensure_ascii=False)+'\n')
