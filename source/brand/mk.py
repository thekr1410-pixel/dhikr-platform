from PIL import Image
import numpy as np
im=Image.open('logo.jpg').convert('RGB')
a=np.asarray(im).astype(np.float32)
r,g,b=a[...,0],a[...,1],a[...,2]
mn=a.min(-1); mean=a.mean(-1)
warm=(r-b)>25
GOLD=np.array([184,141,49.]); GRAY=np.array([68,70,69.]); CREAM=np.array([240,234,221.])
alpha_g=np.clip((255-b)/(255-49),0,1)
alpha_k=np.clip((255-mean)/(255-69),0,1)
alpha=np.where(warm,alpha_g,alpha_k)
alpha[mn>247]=0
def build(dark):
    col=np.where(warm[...,None],GOLD,(CREAM if dark else GRAY))
    out=np.dstack([col,alpha*255]).astype(np.uint8)
    return Image.fromarray(out,'RGBA')
# columns with content
cols=np.where((alpha>0.3).sum(0)>0)[0]
gaps=np.where(np.diff(cols)>60)[0]
print('first gap at', cols[gaps[0]], cols[gaps[0]+1])
ex=cols[gaps[0]]+1
rows=np.where((alpha>0.3).sum(1)>0)[0]; y0,y1=rows[0],rows[-1]+1
x0,x1=cols[0],cols[-1]+1
for dark in (False,True):
    full=build(dark).crop((x0,y0,x1,y1))
    w=1000; full=full.resize((w,int(full.size[1]*w/full.size[0])),Image.LANCZOS)
    full.save(f'full-{"d" if dark else "l"}.webp',quality=90,method=6)
    em=build(dark).crop((x0,y0,ex,y1))
    em=em.resize((360,int(em.size[1]*360/em.size[0])),Image.LANCZOS)
    em.save(f'emb-{"d" if dark else "l"}.webp',quality=90,method=6)
    print(full.size, em.size)
fav=build(False).crop((x0,y0,ex,y1)); fav.thumbnail((96,96)); 
c=Image.new('RGBA',(96,96),(0,0,0,0)); c.paste(fav,((96-fav.size[0])//2,(96-fav.size[1])//2),fav); c.save('fav.png',optimize=True)
