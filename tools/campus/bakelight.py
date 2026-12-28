# How much sky and how much sunlit ground each spot of the campus sees, in six directions, with light handed on from wall to wall.
# bakelight.py geo.json out.png ; run with bpy on the path (only its ray caster is used)
import sys,json,base64,numpy as np,os,time
from multiprocessing import Pool
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
G=json.load(open(sys.argv[1]));O=np.array([-39.6,-1.05,-13.9]);C=np.array([.45,.525,.45]);N=(118,18,157)
V=[];T=[];AL=[];n0=0
for k,m in enumerate(G['m']):
    p=np.frombuffer(base64.b64decode(m['p']),'<f4').reshape(-1,3).astype(float);i=np.frombuffer(base64.b64decode(m['i']),'<u4').reshape(-1,3).astype(int);c=np.frombuffer(base64.b64decode(m['c']),'<f4').reshape(-1,3)
    a=p[i];ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)/2;ok=ar>(1e-6 if k==0 else .06)
    keep=ok&(a[:,:,0].max(1)>-60)
    V+=[tuple(q) for q in p];T+=[tuple(q+n0) for q in i[keep]];AL+=list(c[i[keep][:,0]].mean(1));n0+=len(p)
for ax,s,t,y in G['doors']:
    q=[(s-.5,y,-(t-.1)),(s+.5,y,-(t-.1)),(s+.5,y+2.1,-(t-.1)),(s-.5,y+2.1,-(t-.1))] if ax=='u' else [(t-.1,y,-(s-.5)),(t-.1,y,-(s+.5)),(t-.1,y+2.1,-(s+.5)),(t-.1,y+2.1,-(s-.5))]
    V+=q;T+=[(n0,n0+1,n0+2),(n0,n0+2,n0+3)];AL+=[-.3]*2;n0+=4      # doors: two-sided
AL=np.array(AL);B=BVHTree.FromPolygons(V,T,all_triangles=True,epsilon=0)
R=300;k=np.arange(R)+.5;ph=np.arccos(1-2*k/R);th=np.pi*(1+5**.5)*k;D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
# inside the rooms (and the stairs and washrooms) or not: the two are kept apart so daylight never leaks through a wall
def region(x,y,z):
    v=-z;return (y>.3)&(y<7.2)&(x<11.39)&(v<9.98)&(((x>2.515)&(v>-53.98))|((x>-37.09)&(v>2.515)))
def both(x,z):return (abs(x-2.5)<.95)&(-z>-1.42)&(-z<2.4)
def work(ix):
    n=N[1]*N[2];room=np.zeros((n,R),bool);hit=np.full((n,R),-1,np.int32);nor=np.zeros((n,R),np.int8);tri=np.zeros((n,R),np.int32);bad=np.zeros(n);DV=[Vector(d) for d in D];j=0
    for iy in range(N[1]):
        for iz in range(N[2]):
            p=Vector((O[0]+C[0]*(ix+.5),O[1]+C[1]*(iy+.5),O[2]+C[2]*(iz+.5)))
            b=0
            for r in range(R):
                l,no,ti,d=B.ray_cast(p,DV[r],90)
                if l is None:continue
                bk=no.dot(DV[r])>0
                if bk:
                    if AL[ti]<0:no=-no
                    elif d<1.2:b+=1;no=-no
                    else:no=-no
                q=l+no*.3;c=[int((q[a]-O[a])//C[a]) for a in range(3)]
                nor[j,r]=max(range(3),key=lambda a:abs(no[a]))*2+(1 if no[max(range(3),key=lambda a:abs(no[a]))]<0 else 0)
                hit[j,r]=-2 if any(c[a]<0 or c[a]>=N[a] for a in range(3)) else c[0]*N[1]*N[2]+c[1]*N[2]+c[2]
                tri[j,r]=ti;room[j,r]=region(*q)
            bad[j]=b/R;j+=1
    return hit,nor,tri,bad,room
if __name__=='__main__':
    t=time.time()
    with Pool(os.cpu_count()) as P:o=P.map(work,range(N[0]),chunksize=1)
    hit,nor,tri=[np.concatenate([q[i] for q in o]) for i in range(3)];bad=np.concatenate([q[3] for q in o])>.22;room=np.concatenate([q[4] for q in o])
    I=np.stack(np.meshgrid(*[O[a]+C[a]*(np.arange(N[a])+.5) for a in range(3)],indexing='ij'),0).reshape(3,-1);rg=region(*I);bo=both(I[0],I[2])&rg;badI=bad|~rg;badO=bad|(rg&~bo)
    bo2=both(I[0],I[2])&~rg;badI&=~(bo2&~bad)
    print('rays',hit.size,round(time.time()-t),'s, inside walls',bad.mean().round(3),flush=True)
    AX=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]);W=np.maximum(0,D@AX.T);W/=W.sum(0)      # cosine weights for the six directions
    up=D[:,1]>0;n=len(hit);al=np.abs(AL)[tri].clip(.05,.85).astype(np.float32);Z=lambda:np.zeros((n,6),np.float32);A,S,Ai,Si=Z(),Z(),Z(),Z();miss=hit<0
    def fill(X,bd):
        X=X.reshape(N+(6,)).copy();m=(~bd).reshape(N).astype(np.float32);X*=m[...,None]
        for _ in range(3):
            s=np.zeros_like(X);w=np.zeros_like(m)
            for a in range(3):
                for d in(1,-1):
                    r=np.roll(X*m[...,None],d,a);q=np.roll(m,d,a);s+=r;w+=q
            g=(m==0)&(w>0);X[g]=s[g]/w[g][:,None];m=np.where(g,1,m)
        return X.reshape(-1,6)
    for it in range(6):
        h=np.where(miss,0,hit);sa=np.where(room,Ai[h,nor],A[h,nor]);ss=np.where(room,Si[h,nor],S[h,nor]);sky=np.where(room,Ai[h,2],A[h,2])                       # what each struck surface receives
        la=np.where(miss,np.where(up,1,0),sa*al*.95);floor=nor==2
        ls=np.where(miss,np.where(up,0,1),ss*al*.95+np.where(floor,(sky>.55)*sky*.95,np.where(sky>.35,sa*al*.55,0)))   # lit yard floors, and a share of sun on open walls
        a=(la@W).astype(np.float32);q=(ls@W).astype(np.float32);A=fill(a,badO);S=fill(q,badO);Ai=fill(a,badI);Si=fill(q,badI);g=rg&~bad;print(it,A.mean().round(3),S.mean().round(3),'rooms',Ai[g].mean().round(3),Si[g].mean().round(3),flush=True)
    # few rays reach a small window, so even out the grain between neighbours that can see each other (never through the shell of the building)
    def soft(X,bd,n):
        X=X.reshape(N+(6,)).copy();m=(~bd).reshape(N).astype(np.float32)[...,None]
        for _ in range(n):
            for a in(0,1,2):
                s=2*X*m;w=2*m
                for d in(1,-1):r=np.roll(X*m,d,a);q=np.roll(m,d,a);s=s+r;w=w+q
                X=np.where(m>0,s/np.maximum(w,1e-6),X)
        return X.reshape(-1,6)
    A=fill(soft(a,badO,1),badO);S=fill(soft(q,badO,1),badO);Ai=fill(soft(a,badI,3),badI);Si=fill(soft(q,badI,3),badI)
    # the picture: 9 rows of two heights; each height four colour triples, first outside then inside
    im=np.zeros((N[1]*N[2],N[0]*2*4,3),np.uint8)
    for k,(a,b) in enumerate([(A,S),(Ai,Si)]):
        X=np.concatenate([a,b],1).reshape(N+(12,));q=(np.sqrt(X.clip(0,1))*255+.5).astype(np.uint8)
        for y in range(N[1]):
            for c in range(4):im[y*N[2]:(y+1)*N[2],(k*4+c)*N[0]:(k*4+c+1)*N[0]]=q[:,y,:,c*3:c*3+3].transpose(1,0,2)
    Image.fromarray(im).save(sys.argv[2],optimize=True);print(im.shape,os.path.getsize(sys.argv[2]))
