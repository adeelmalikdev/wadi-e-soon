# Small solid-modelling kit: smooth bodies as rounded boxes bent by a function, cut with manifold3d, normals kept through the cuts.
import numpy as np, manifold3d as m3, base64, json
import os;K=float(os.environ.get('LOD','1'));kk=lambda n,m:n if K==1 else max(m,int(round(n*K)))
M=m3.Manifold; CS=m3.CrossSection
def axis(h,r,n,extra=()):
    n=(kk(n[0],1),kk(n[1],1))
    if K<1:extra=()
    a=[r*np.tan(t) for t in np.linspace(0,np.pi/4,n[1]+1)]
    inner=np.linspace(-(h-r),h-r,n[0]+1)
    L=np.concatenate([[-(h-r)-q for q in a[::-1]],inner[1:-1],[(h-r)+q for q in a]])
    L=np.concatenate([L,[e for e in extra if abs(e)<h-r]]);L=np.unique(np.round(L,6))
    k=[0]
    for i in range(1,len(L)):
        if L[i]-L[k[-1]]>1e-4:k.append(i)
    return L[k]
def rbox(h,r,n=(8,8,8),c=4,extra=((),(),())):
    """rounded box centred on 0: half sizes h, radius r -> verts, tris"""
    A=[axis(h[i],r,(n[i],c),extra[i]) for i in range(3)];V=[];F=[]
    for ax in range(3):
        u,v=(ax+1)%3,(ax+2)%3
        for s in(-1,1):
            U,W=np.meshgrid(A[u],A[v],indexing='ij');P=np.zeros(U.shape+(3,));P[...,u]=U;P[...,v]=W;P[...,ax]=s*h[ax]
            b=sum(len(x) for x in V);V.append(P.reshape(-1,3));a,d=U.shape;I=np.arange(a*d).reshape(a,d)+b
            q=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
            t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);F.append(t if s>0 else t[:,::-1])
    V=np.concatenate(V);F=np.concatenate(F);inn=np.clip(V,-(np.array(h)-r),np.array(h)-r);d=V-inn;V=inn+d/np.linalg.norm(d,axis=1,keepdims=True)*r
    _,i,j=np.unique(np.round(V*1e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);j=j.ravel();F=j[F];V=V[i]
    return V,F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
def vnorm(V,F):
    n=np.zeros_like(V);c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3):
        a=V[F[:,(k+1)%3]]-V[F[:,k]];b=V[F[:,(k+2)%3]]-V[F[:,k]];w=np.arccos(np.clip((a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-12),-1,1))
        np.add.at(n,F[:,k],c/(np.linalg.norm(c,axis=1,keepdims=True)+1e-15)*w[:,None])
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def solid(V,F,tag=1,smooth=True):
    n=vnorm(V,F) if smooth else np.zeros_like(V)
    m=M(m3.Mesh(np.concatenate([V,n,np.full((len(V),1),float(tag if smooth else 0))],1).astype(np.float32),F.astype(np.uint32)))
    assert m.status()==m3.Error.NoError,m.status();return m
def poly(P,r=0,seg=24):
    seg=kk(seg,8)
    P=np.array(P,float);x,y=P.T
    if (x*np.roll(y,-1)-np.roll(x,-1)*y).sum()<0:P=P[::-1]
    c=CS([P])
    if r:c=c.offset(-r,m3.JoinType.Miter,4).offset(r,m3.JoinType.Round,2,seg)
    return c
J=m3.JoinType
AX={'x':[[0,0,1],[0,1,0],[1,0,0]],'y':[[1,0,0],[0,0,1],[0,1,0]],'z':[[1,0,0],[0,1,0],[0,0,1]]}   # columns: polygon a, polygon b, height
def prism(c,ax,lo,hi):
    """x: polygon is (z,y); y: polygon is (x,z); z: polygon is (x,y)"""
    m=c.extrude(hi-lo).translate((0,0,lo));A=np.zeros((3,4));A[:,:3]=np.array(AX[ax],float);return m.transform(A)
def box(a,b):return M.cube([b[i]-a[i] for i in range(3)]).translate(a)
def lathe(P,seg=48,closed=True,ang=2*np.pi):
    seg=kk(seg,6)
    """profile (x along the axle, radius) turned about x"""
    P=np.array(P,float);n=len(P);t=np.linspace(0,ang,seg,endpoint=False);V=np.stack([np.repeat(P[:,0][None],seg,0),P[:,1][None]*np.cos(t)[:,None],P[:,1][None]*np.sin(t)[:,None]],-1).reshape(-1,3);F=[]
    for i in range(seg):
        a,b=i*n,((i+1)%seg)*n
        for k in range(n if closed else n-1):
            l=(k+1)%n;F+=[[a+k,a+l,b+l],[a+k,b+l,b+k]]
    F=np.array(F);
    vol=(V[F[:,0]]*np.cross(V[F[:,1]],V[F[:,2]])).sum()
    return V,F if vol>0 or not closed else F[:,::-1]
def tube(P,r,seg=10,sub=6,cap=True):
    """round tube through points (Catmull-Rom); r a number or one per point"""
    seg=kk(seg,4);sub=1 if sub<2 else kk(sub,2)
    P=np.array(P,float);R=np.full(len(P),r) if np.isscalar(r) else np.array(r,float)
    if sub>1 and len(P)>2:
        Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);out=[];rr=[]
        for i in range(1,len(Q)-2):
            for t in np.arange(sub)/sub:out.append(.5*((2*Q[i])+(Q[i+1]-Q[i-1])*t+(2*Q[i-1]-5*Q[i]+4*Q[i+1]-Q[i+2])*t*t+(3*Q[i]-Q[i-1]-3*Q[i+1]+Q[i+2])*t**3));rr.append(R[i-1]*(1-t)+R[i]*t)
        P=np.array(out+[P[-1]]);R=np.array(rr+[R[-1]])
    T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;u=np.cross(T[0],[0,1,0] if abs(T[0][1])<.9 else [1,0,0]);u/=np.linalg.norm(u);V=[]
    a=np.linspace(0,2*np.pi,seg,endpoint=False)
    for i in range(len(P)):
        u=u-T[i]*u.dot(T[i]);u/=np.linalg.norm(u);w=np.cross(T[i],u);V.append(P[i]+R[i]*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w))
    V=np.concatenate(V);F=[]
    for i in range(len(P)-1):
        for k in range(seg):l=(k+1)%seg;A,B=i*seg,(i+1)*seg;F+=[[A+k,A+l,B+l],[A+k,B+l,B+k]]
    if cap:
        b=len(V);V=np.vstack([V,P[0],P[-1]]);e=(len(P)-1)*seg
        for k in range(seg):l=(k+1)%seg;F+=[[b,l,k],[b+1,e+k,e+l]]
    return V,np.array(F)
def split(V,F,deg=38):
    """per-corner normals, smoothed across edges flatter than deg"""
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);ar=np.linalg.norm(fn,axis=1);k=ar>1e-13;F=F[k];fn=fn[k]/ar[k][:,None];w=np.sqrt(ar[k])
    _,key=np.unique(np.round(V*2e5).astype(np.int64),axis=0,return_inverse=True);key=key.ravel();c=key[F].ravel();o=np.argsort(c,kind='stable');co=np.cos(np.radians(deg));N=np.zeros((len(c),3));fi=np.repeat(np.arange(len(F)),3)
    b=np.flatnonzero(np.r_[True,np.diff(c[o])>0,True])
    for i in range(len(b)-1):
        s=o[b[i]:b[i+1]];f=fi[s];n=fn[f];g=n@n.T>co;N[s]=(g*w[f][None,:])@n
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;return V[F].reshape(-1,3),N
class Bag:
    tol=.0007 if K==1 else .004
    def __init__(s):s.g={}
    def raw(s,key,P,N,C):s.g.setdefault(key,[]).append((P,N,np.broadcast_to(np.array(C,float),P.shape).copy()))
    def tri(s,key,VF,col,deg=38):P,N=split(np.asarray(VF[0],float),np.asarray(VF[1]),deg);s.raw(key,P,N,hexc(col))
    def man(s,key,m,col,inner=None,cut=None,deg=38):
        """faces from the smooth body keep its normals. inner: (key,colour) for faces of the inside skin; cut: the same for the cut edges"""
        m=m.simplify(.00012*(1 if K==1 else 6) if 'paint' in key else s.tol);q=m.to_mesh();A=np.array(q.vert_properties,float);F=np.array(q.tri_verts);
        if not len(F):print('empty',key);return
        V=A[:,:3];t=np.round(A[F,6].mean(1)).astype(int) if A.shape[1]>6 else np.zeros(len(F),int)
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);ok=np.linalg.norm(fn,axis=1)>1e-13
        for tag in(0,1,2):
            f=F[(t==tag)&ok]
            if not len(f):continue
            if tag:
                N=A[f,3:6].reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;g=np.repeat(fn[(t==tag)&ok],3,0);N*=np.where((N*g).sum(1)<0,-1,1)[:,None];P=V[f].reshape(-1,3)
            else:P,N=split(V,f,deg)
            k,c=(inner if tag==2 and inner else cut if tag==0 and cut else (key,col));s.raw(k,P,N,hexc(c))
    def out(s,ao=None):
        R={}
        for k,L in s.g.items():
            P=np.concatenate([l[0] for l in L]);N=np.concatenate([l[1] for l in L]);C=np.concatenate([l[2] for l in L])
            R[k]=(P,N,C)
        return R
def hexc(h):
    if not isinstance(h,str):return h
    c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255;return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)   # linear
def pack(R,scale=2.0):
    """weld, quantise, base64: positions Int16 / 32767*scale, normals Int8, colours Uint8 (square root of linear)"""
    O={}
    for k,(P,N,C) in R.items():
        p=np.round(P/scale*32767).astype(np.int16);n=np.round(N*127).astype(np.int8);c=np.round(np.sqrt(np.clip(C,0,1))*255).astype(np.uint8)
        a=np.concatenate([p,n.astype(np.int16),c.astype(np.int16)],1);u,i,j=np.unique(a,axis=0,return_index=True,return_inverse=True);j=j.ravel().reshape(-1,3);j=j[(j[:,0]!=j[:,1])&(j[:,1]!=j[:,2])&(j[:,0]!=j[:,2])]
        b=lambda x:base64.b64encode(x.tobytes()).decode();O[k]={'p':b(p[i]),'n':b(n[i]),'c':b(c[i]),'i':b(j.astype(np.uint16 if len(i)<65536 else np.uint32).ravel()),'nv':len(i)}
        print(f'{k:14s} {len(i):6d} v {len(j):6d} t')
    return O
def occlude(groups,rays=40,dist=.6,floor=.25,see=()):
    """darkens colours in corners and inside; groups named in see do not block light"""
    import bpy;from mathutils.bvhtree import BVHTree;from mathutils import Vector
    V=[];F=[];b=0
    for k,(P,N,C) in groups.items():
        if any(x in k for x in see):continue
        V.append(P);F.append(np.arange(len(P)).reshape(-1,3)+b);b+=len(P)
    V=np.concatenate(V);F=np.concatenate(F);T=BVHTree.FromPolygons(V.tolist(),F.tolist());rs=np.random.RandomState(3);D=rs.normal(size=(rays,3));D/=np.linalg.norm(D,axis=1,keepdims=True)
    for k,(P,N,C) in groups.items():
        a=np.round(np.concatenate([P,N],1),3);u,i,j=np.unique(a,axis=0,return_index=True,return_inverse=True);j=j.ravel();o=np.zeros(len(u))
        for q,t in enumerate(i):
            n=N[t];d=D+n*1.02;d/=np.linalg.norm(d,axis=1,keepdims=True);s=Vector(P[t]+n*.004);h=0
            for v in d:
                r=T.ray_cast(s,Vector(v),dist)
                if r[0] is not None:h+=1-r[3]/dist*.7
            o[q]=max(floor,1-h/rays)
        groups[k]=(P,N,C*o[j][:,None])
    return groups
