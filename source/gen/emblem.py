from PIL import Image
import numpy as np
im=Image.open('brand/logo.jpg').convert('RGB')
a=np.asarray(im).astype(np.float32)
r,g,b=a[...,0],a[...,1],a[...,2]
mn=a.min(-1); mean=a.mean(-1)
warm=(r-b)>25
alpha=np.where(warm,np.clip((255-b)/206,0,1),np.clip((255-mean)/186,0,1)); alpha[mn>247]=0
cols=np.where((alpha>0.3).sum(0)>0)[0]; gaps=np.where(np.diff(cols)>60)[0]
x0,ex=cols[0],cols[gaps[0]]+1
rows=np.where((alpha[:,x0:ex]>0.3).sum(1)>0)[0]; y0,y1=rows[0],rows[-1]+1
A=alpha[y0:y1,x0:ex]; Wm=warm[y0:y1,x0:ex].astype(np.float32)
H0,W0=A.shape
GW=118; GH=round(GW*H0/W0)
Ai=np.asarray(Image.fromarray((A*255).astype(np.uint8)).resize((GW,GH),Image.BOX))/255
Wi=np.asarray(Image.fromarray((Wm*255).astype(np.uint8)).resize((GW,GH),Image.BOX))/255
pts=[]
for y in range(GH):
  for x in range(GW):
    if Ai[y,x]>0.5:
      pts.append((y*GW+x)*2+(1 if Wi[y,x]>0.5 else 0))
open('src/emblemdata.js','w').write(f'export const EMB={{w:{GW},h:{GH},p:"{",".join(map(str,pts))}"}};\n')
print(GW,GH,len(pts), sum(p%2 for p in pts))
