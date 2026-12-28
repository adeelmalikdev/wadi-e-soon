# packs the campus's surface photographs (Poly Haven, CC0) into two strips: colour with its own shading, and normal (r,g) with roughness (b)
import sys,numpy as np
from PIL import Image
L=['white_stucco_02','painted_plaster_wall','concrete_floor_worn_001','concrete_floor_02','teak_veneer','scuffed_cement'];S=1024
a=Image.new('RGB',(S,S*len(L)));b=Image.new('RGB',(S,S*len(L)))
for k,n in enumerate(L):
    g=lambda m:np.asarray(Image.open(f'src/surfaces/{n}_{m}.jpg').convert('RGB').resize((S,S),Image.LANCZOS)).astype(float)/255
    d=g('diff')**2.2*(.35+.65*g('ao'));m=d.mean((0,1));q=(d/m*.25).clip(0,1)**.5          # relative to its own average: paint decides the colour
    nr=g('nor_gl');r=g('rough')[...,0];print(n,m.round(3),'rough',r.mean().round(2),r.std().round(3),'normal',nr[...,:2].std().round(3))
    a.paste(Image.fromarray((q*255).astype('uint8')),(0,k*S));b.paste(Image.fromarray((np.stack([nr[...,0],nr[...,1],r],2)*255).astype('uint8')),(0,k*S))
a.save(sys.argv[1]+'camp.jpg',quality=82,subsampling=2);b.save(sys.argv[1]+'campn.jpg',quality=84,subsampling=0)
