# take the light out of the photo, then lay it on the head picture; the rest of the head keeps the Rocketbox skin, toned to match
import sys;sys.path.insert(0,'tools/character/face')
from fit import *
from PIL import ImageFilter
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def gb(a,r):
    k=np.arange(-int(3*r)-1,int(3*r)+2);g=np.exp(-k*k/(2*r*r));g/=g.sum()
    from numpy.fft import rfft2,irfft2
    p=len(k);sh=(a.shape[0]+p,a.shape[1]+p);G=rfft2(np.outer(g,g),sh);f=lambda z:irfft2(rfft2(z,sh)*G,sh)[p//2:p//2+a.shape[0],p//2:p//2+a.shape[1]]
    return f(a) if a.ndim==2 else np.dstack([f(a[...,i]) for i in range(a.shape[2])])
Q,eye=pickle.load(open(F+'shape.pkl','rb'))
def smooth(Q,Po):
    key=np.round(Po.reshape(-1,3)*20000).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();fn=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]);on=h['N'].mean(1);fn*=np.sign((fn*on).sum(1,keepdims=True)+1e-12)
    n=np.zeros((inv.max()+1,3))
    for i in range(3):np.add.at(n,inv.reshape(-1,3)[:,i],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return n[inv].reshape(-1,3,3)
N3=smooth(Q,P)
pi=lin(np.asarray(Image.open(F+'ph.png').convert('RGB')).astype(float)/255)
yy,xx=np.mgrid[0:H,0:W]+.5;q=look(np.c_[xx.ravel(),yy.ravel()]);w=samp(pi,np.stack([q[:,0]/W,q[:,1]/H],-1)).reshape(H,W,3)
S=cam(Q.reshape(-1,3)).reshape(-1,3,3);T,B,z=raster(S,W,H);n=(N3[T]*B[...,None]).sum(2);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;on=T>=0;e_=on&eye[T]
lw=np.array([.3,.6,.1]);lum=w@lw
def ell(cx,cy,a,b):return ((xx-cx)/a)**2+((yy-cy)/b)**2
feat=np.minimum.reduce([ell(328,508,105,45),ell(672,508,105,45),ell(315,435,130,48),ell(685,435,130,48),ell(500,842,190,58),ell(500,735,95,45)])<1
sk=on&~e_&~feat&(n[...,2]>.35)&(yy>185)&(yy<1085)&(lum>.035);sk&=~((yy<300)&(lum<.09))
def sh(n):x,y,z=n[...,0],n[...,1],n[...,2];return np.stack([np.ones_like(x),x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1],-1)
ll=np.log(lum+1e-4);Y=sh(n);A=Y[sk];b=ll[sk];wt=np.ones(len(b))
for it in range(12):
    c=np.linalg.lstsq(np.r_[A*wt[:,None],np.diag([0,.0,.0,.0,1,1,1,1,1.])*np.sqrt(len(b))*.15],np.r_[b*wt,np.zeros(9)],rcond=None)[0];rs=b-A@c;wt=1/np.sqrt(1+(rs/.18)**2)
fit=Y@c;mean=(A@c).mean();fit=np.clip(fit-mean,-.9,.6);print('sh',c.round(2),'left over',np.abs(rs).mean().round(3))
r=ll-np.where(on,fit,0)*1.0
# what the fit misses: broad patches, worked out over skin only
m=sk.astype(float);ms=mean;low=gb((r-ms)*m,34)/(gb(m,34)+.02);near=np.clip(gb(m,34)*1.6,0,1);r=r-np.where(on,low*.88,0)
# highlights and cast shadows between skin and features
d=r-ms;d=np.where(d>.10,.10+(d-.10)*.35,d);shade=(ell(500,745,125,55)<1)|(ell(328,540,120,55)<1)|(ell(672,540,120,55)<1)
soft=gb(shade.astype(float),14)*(1-gb((ell(500,725,85,28)<1).astype(float),6)*.75)*(1-np.clip(gb((np.minimum(ell(328,506,88,34),ell(672,506,88,34))<1).astype(float),6),0,1));dl=gb(d,12);d=d-soft*np.minimum(dl+.12,0)*.68
tone=w/(lum[...,None]+1e-5);tm=tone[sk].mean(0);print('tone',tm.round(3),'lum',np.exp(ms).round(3))
WANT=np.array([.435,.252,.158])   # brighter and less orange than the photo, which was taken in dim warm light
wt_=WANT/(WANT@lw);tone=np.clip(tone*(wt_/tm)**.8,0,3);tone/=(tone@lw)[...,None]+1e-6;lipm=np.clip(gb((ell(500,842,165,50)<1).astype(float),8),0,1)[...,None]
al=np.exp(d)[...,None]*(WANT@lw)*tone
im=np.clip(al,0,1);np.save(F+'albedo.npy',im.astype(np.float32))
if __name__=='__main__':
    v=srgb(im);v[~on]=.45;c=Image.new('RGB',(1500,975));c.paste(Image.fromarray((np.clip(srgb(w),0,1)*255).astype('u1')).resize((750,975)),(0,0));c.paste(Image.fromarray((np.clip(v,0,1)*255).astype('u1')).resize((750,975)),(750,0));c.save('shots/h.jpg',quality=92)
