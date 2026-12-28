# a small software camera: which triangle, and where in it, each pixel sees
import numpy as np
def view(P,cam,look,f,W,H,yaw=0,roll=0):
    cam=np.array(cam,float);look=np.array(look,float);z=cam-look;z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x)
    c,s=np.cos(roll),np.sin(roll);x,y=c*x+s*y,-s*x+c*y
    q=P-cam;d=-(q@z);return np.stack([W/2+f*(q@x)/d,H/2-f*(q@y)/d,d],-1)
def raster(S,W,H):
    # S: n,3,3 screen x,y,depth
    zb=np.full((H,W),1e9);T=np.full((H,W),-1,int);B=np.zeros((H,W,3))
    a,b,c=S[:,0],S[:,1],S[:,2];ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
    for i in np.where(np.abs(ar)>1e-9)[0]:
        p=S[i];x0,y0=np.maximum(np.floor(p[:,:2].min(0)-.5),0).astype(int);x1,y1=np.ceil(p[:,:2].max(0)+.5).astype(int);x1=min(x1,W);y1=min(y1,H)
        if x0>=x1 or y0>=y1:continue
        yy,xx=np.mgrid[y0:y1,x0:x1]+.5
        w1=((xx-p[0,0])*(p[2,1]-p[0,1])-(yy-p[0,1])*(p[2,0]-p[0,0]))/ar[i];w2=((p[1,0]-p[0,0])*(yy-p[0,1])-(p[1,1]-p[0,1])*(xx-p[0,0]))/ar[i];w0=1-w1-w2
        e=-1e-6;d=w0*p[0,2]+w1*p[1,2]+w2*p[2,2];s=(slice(y0,y1),slice(x0,x1));k=(w0>=e)&(w1>=e)&(w2>=e)&(d<zb[s])
        zb[s][k]=d[k];T[s][k]=i;B[s][k]=np.stack([w0,w1,w2],-1)[k]
    return T,B,zb
def samp(im,uv):
    H,W=im.shape[:2];x=np.clip(uv[...,0]*W-.5,0,W-1.001);y=np.clip(uv[...,1]*H-.5,0,H-1.001);i=x.astype(int);j=y.astype(int);a=(x-i)[...,None];b=(y-j)[...,None]
    return (im[j,i]*(1-a)+im[j,i+1]*a)*(1-b)+(im[j+1,i]*(1-a)+im[j+1,i+1]*a)*b
