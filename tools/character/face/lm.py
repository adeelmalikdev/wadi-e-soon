import sys;sys.path.insert(0,'tools/character')
import pickle,numpy as np
from ras import *
from PIL import Image,ImageDraw
F='tools/character/face/'
r,m=pickle.load(open(F+'bm06.pkl','rb'));h=m['head'];P=h['P']
e=(r['blink L'][:3,3]+r['blink R'][:3,3])/2
W,H=1000,1300;CAM=[0,e[1]-.0,e[2]+.55];LOOK=[0,e[1],e[2]];FOC=340*.55/.0667
def cam(X):
    S=view(X,CAM,LOOK,FOC,W,H);S[:,1]+=480-H/2;return S
def photo():
    U='src/face-photo.png';p=Image.open(U).convert('RGB')
    a,b=np.array([336.3,621.8]),np.array([519.3,603.8]);d=(b-a)/340;c=(a+b)/2;n=np.array([-d[1],d[0]]);o=c-500*d-480*n
    # rotated and scaled so the eyes are level
    return p.transform((W,H),Image.AFFINE,(d[0],n[0],o[0],d[1],n[1],o[1]),Image.BICUBIC)
def grid(im,box,k):
    im=im.crop(box).resize(((box[2]-box[0])*k,(box[3]-box[1])*k),3);D=ImageDraw.Draw(im)
    for x in range((box[0]+24)//25*25,box[2],25):
        X=(x-box[0])*k;D.line([(X,0),(X,im.height)],fill=(255,255,0) if x%100==0 else (120,200,255) if x%50==0 else (90,110,120),width=1)
        if x%50==0:D.text((X+2,1),str(x),fill=(255,0,0))
    for y in range((box[1]+24)//25*25,box[3],25):
        Y=(y-box[1])*k;D.line([(0,Y),(im.width,Y)],fill=(255,255,0) if y%100==0 else (120,200,255) if y%50==0 else (90,110,120),width=1)
        if y%50==0:D.text((2,Y+1),str(y),fill=(255,0,0))
    return im
if __name__=='__main__':
    ph=photo();ph.save(F+'ph.png')
    tex=np.asarray(Image.open('src/microsoft-rocketbox/Assets/Avatars/Professions/Business_Male_06/Textures/m025_head_color.tga').convert('RGB')).astype(float)
    T,B,z=raster(cam(P.reshape(-1,3)).reshape(-1,3,3),W,H);uv=(h['U'][T]*B[...,None]).sum(2);uv[...,1]=1-uv[...,1];im=samp(tex,uv%1)*1.3;im[T<0]=120;mo=Image.fromarray(np.clip(im,0,255).astype('u1'));mo.save(F+'mo.png')
    for n,i in(('ph',ph),('mo',mo)):
        grid(i,(150,300,850,680),2).save(f'shots/{n}1.jpg',quality=90);grid(i,(150,620,850,1160),2).save(f'shots/{n}2.jpg',quality=90)
