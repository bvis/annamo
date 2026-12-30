"""Scans from ambientCG (CC0) -> small webp for the game: python prep_textures.py unpacked_dir src/tex"""
import sys,random,math
from PIL import Image,ImageOps,ImageEnhance,ImageChops
S,O=sys.argv[1:3]; o=lambda a,m:Image.open(f'{S}/{a}/{a}_1K-JPG_{m}.jpg')
def save(n,im,q=82): im.save(f'{O}/{n}.webp',quality=q,method=6)
for n,a in dict(asphalt='Asphalt015',plaster='Plaster003',bark='Bark009',grass='Grass004',sand='Ground054',concrete='Concrete034').items():
    c=o(a,'Color').convert('RGB'); s=(512,512) if n in('bark','grass','sand') else (1024,1024) if n!='concrete' else (1024,512); save(n,c.resize(s,3))
    if n in('asphalt','plaster','bark','sand'): save(n+'_n',o(a,'NormalGL').convert('RGB').resize((512,512) if n!='plaster' else (1024,1024),3),88)
# beach sand, trampled
save('beach',o('Ground080','Color').convert('RGB'),76); save('beach_n',o('Ground080','NormalGL').convert('RGB').resize((768,768),3),80)
save('brick',o('Bricks059','Color').convert('RGB').resize((512,512),3)); save('brick_h',o('Bricks059','Displacement').convert('L').resize((512,512),3))
# the twigs of the trees: foliage.py
