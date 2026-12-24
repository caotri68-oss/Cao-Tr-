import sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
src,outdir=sys.argv[1],sys.argv[2]
A=np.asarray(Image.open(src).convert('RGB')).astype(np.int32)
H,W,_=A.shape
d=np.sqrt(((255-A)**2).sum(axis=2)); fg0=d>9
def split(proj,n,total,win=50):
    cuts=[0]
    for k in range(1,n):
        e=int(total*k/n); lo,hi=e-win,e+win
        cuts.append(lo+int(np.argmin(proj[lo:hi])))
    cuts.append(total); return cuts
rc=split(fg0.sum(axis=1),4,H)
CELL=256; atlas=Image.new('RGBA',(CELL*6,CELL*4),(0,0,0,0))
for r in range(4):
  band=fg0[rc[r]:rc[r+1]]
  cc=split(band.sum(axis=0),6,W)
  for c in range(6):
    y0,y1,x0,x1=rc[r],rc[r+1],cc[c],cc[c+1]
    f=fg0[y0:y1,x0:x1]
    f=ndi.binary_closing(f,structure=np.ones((3,3)),iterations=3,border_value=0)
    f=ndi.binary_fill_holes(f); f=ndi.binary_opening(f,iterations=1)
    lab,n=ndi.label(f); sizes=ndi.sum(f,lab,range(1,n+1)); big=sizes.max()
    keep=[]
    h,w=f.shape
    for i,sz in enumerate(sizes,1):
        sl=ndi.find_objects((lab==i).astype(int))[0]
        edge=sl[0].start==0 or sl[1].start==0 or sl[0].stop==h or sl[1].stop==w
        if sz==big or (sz>big*0.01 and not (edge and sz<big*0.2)): keep.append(i)
    m=np.isin(lab,keep)
    ys,xs=np.where(m); by0,by1,bx0,bx1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    m2=ndi.binary_erosion(m,iterations=2)
    soft=ndi.gaussian_filter(m2.astype(np.float32),0.9)
    al=(soft*255).clip(0,255).astype(np.uint8)[by0:by1,bx0:bx1]
    rgbf=A[y0:y1,x0:x1][by0:by1,bx0:bx1].astype(np.float32)
    af=np.maximum(al.astype(np.float32)/255,0.05)[...,None]
    rgbf=np.where(af<0.98,(rgbf-(1-af)*255)/af,rgbf)
    rgb=np.clip(rgbf,0,255).astype(np.uint8)
    t=Image.fromarray(np.dstack([rgb,al]),'RGBA'); s=max(t.size)
    sq=Image.new('RGBA',(s,s),(0,0,0,0)); sq.paste(t,((s-t.size[0])//2,(s-t.size[1])//2))
    sq=sq.resize((236,236),Image.LANCZOS); atlas.paste(sq,(c*CELL+10,r*CELL+10),sq)
atlas.save(outdir+'/animals.webp',quality=88,method=6)
prev=Image.new('RGBA',atlas.size,(30,60,50,255)); prev.alpha_composite(atlas); prev.convert('RGB').save(outdir+'/preview.jpg',quality=80)
print('ok')
