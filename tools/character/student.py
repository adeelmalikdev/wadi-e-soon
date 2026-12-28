# The main character as a college student. Body, hands and base head: Microsoft Rocketbox Business_Male_06 (MIT), smoothed; the face shape comes
# from a file of moved points made from Adeel's own photo; tie, pocket and flow haircut are built here. Writes game/data/people/hero.json
SB=open('tools/character/build.py').read();exec(SB[:SB.index("A=R+'Avatars/';r15")])
exec(SB[SB.index('def pack2('):SB.index('# shirt that is well under')]);exec(SB[SB.index('def vn(X,T3)'):SB.index('nn=vn(X,T3)')].split('if (nn')[0])
import pickle,math
from PIL import Image
from mathutils.bvhtree import BVHTree
TB=['tie1','tie2','tie3'];BN=B+FN+TB+['blink L','blink R'];BI={b:i for i,b in enumerate(BN)};N=len(BN);rng=np.random.default_rng(11)
r06,m06=get(R+'Avatars/Professions/Business_Male_06/Export/Business_Male_06.fbx');Qf=pickle.load(open('tools/character/face/shape.pkl','rb'))[0]
head=m06['head'];P0=head['P'];head['P']=Qf;body=m06['body']
def refresh(m,Po):  # normals follow the moved points
    key=np.round(Po.reshape(-1,3)*20000).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();out=[]
    for X in(Po,m['P']):
        fn=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]);fn*=np.sign((np.cross(Po[:,1]-Po[:,0],Po[:,2]-Po[:,0])*m['N'].mean(1)).sum(1,keepdims=True)+1e-15);n=np.zeros((inv.max()+1,3))
        for i in range(3):np.add.at(n,inv.reshape(-1,3)[:,i],fn)
        out.append(norm(n)[inv].reshape(-1,3,3))
    m['N']=norm(m['N']+out[1]-out[0])
refresh(head,P0)
for m in(body,head):
    n=smoothN(m);m['N']=np.where((n*m['N']).sum(-1,keepdims=True)>.6,n,m['N'])
# the trousers sit a touch slimmer from the knee down, the shoes stay
body=pn(body);head=pn(head)
vt=lambda m:m['P'].reshape(-1,3)
tree=BVHTree.FromPolygons([tuple(p) for p in vt(body)],[tuple(t) for t in np.arange(len(vt(body))).reshape(-1,3)])
def front(x,y):
    h=tree.ray_cast((x,y,.6),(0,0,-1));return None if h[0] is None else (h[0].z,np.array(h[1]),h[2])
def weights(x,y):
    h=front(x,y);t=h[2];w=body['G'][t].mean(0);return w
# ---- tie: the blade lies on the shirt front, narrow at the knot, widest near the tip
kt=[]
yk,yb=1.450,.985
def rest(y,w):
    z=[front(x,y)[0] for x in np.linspace(-w,w,7)];return max(z)
ys=np.linspace(yk+.004,yb,26);zz=np.array([rest(y,.026) for y in ys]);
for it in range(3):zz=np.maximum(zz,np.convolve(np.pad(zz,2,'edge'),np.ones(5)/5,'valid'))
zz+=.0035;hw=np.interp(ys,[yb,yb+.05,yb+.12,1.30,1.40,yk],[.041,.043,.042,.033,.022,.0155]);U_=np.linspace(-1,1,9)
arc_=np.r_[0,np.cumsum(np.hypot(np.diff(ys),np.diff(zz)))]
def tieG(y,x):
    g=np.zeros(N);t=[(1.36,1.42),(1.22,1.30),(1.08,1.16)]
    s=np.clip((1.44-y)/(1.44-1.335),0,1);s=s*s*(3-2*s);w0=weights(0,min(y,1.445));k1=np.clip((1.325-y)/.13,0,1);k2=np.clip((1.18-y)/.12,0,1)
    g+=w0*(1-s);g[BI['tie1']]+=s*(1-k1);g[BI['tie2']]+=s*k1*(1-k2);g[BI['tie3']]+=s*k1*k2;return g
X=[];Uv=[];Gt=[]
for j,y in enumerate(ys):
    for u in U_:
        tip=max(0,(j-(len(ys)-1)))*0;yy=y;xx=u*hw[j];zc=zz[j]-.006*(abs(u)**2.2)*min(1,hw[j]/.03)+.0012*(1-abs(u));X.append([xx,yy,zc]);Uv.append([(.5+xx/.10)*320/1024,(.02+arc_[j])/.56]);Gt.append(tieG(y,xx))
base=len(ys)*len(U_);
for u in U_:   # pointed tip
    d=.046*(1-abs(u));X.append([u*hw[-1]*.985,yb-d,zz[-1]-.004*abs(u)]);Uv.append([(.5+u*hw[-1]/.10)*320/1024,(.02+arc_[-1]+d)/.56]);Gt.append(tieG(yb-d,0))
X=np.array(X);Uv=np.array(Uv);Gt=np.array(Gt);nu=len(U_);F=[]
for j in range(len(ys)):
    for i in range(nu-1):
        a_,b_,c_,d_=j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i;F+=[(a_,d_,b_),(b_,d_,c_)]
F=np.array(F);nn=vn(X,F);
if nn[:,2].mean()<0:nn=-nn
mkm=lambda X,Nn,U,G,T:dict(P=X[T],N=Nn[T],U=U[T],G=G[T])
tie=[mkm(X,nn,Uv,Gt,F)]
# its thickness: a rim turned back to the shirt
per=[j*nu for j in range(len(ys)+1)]+[len(ys)*nu+i for i in range(1,nu)]+[j*nu+nu-1 for j in range(len(ys)-1,-1,-1)];per=np.array(per);Xb=X[per]-[0,0,.004];cn=np.c_[X[per][:,0]*8,np.where(np.arange(len(per))>len(ys),-1,0)*.5,np.zeros(len(per))];cn=norm(cn)
q=[];
for i in range(len(per)-1):q+=[(i,i+len(per),i+1),(i+1,i+len(per),i+1+len(per))]
q=np.array(q);tie.append(mkm(np.r_[X[per],Xb],np.r_[cn,cn],np.r_[Uv[per],Uv[per]],np.r_[Gt[per],Gt[per]],q))
# the knot: a soft four-sided wedge, wider at the top, with a dimple in the blade under it
KX=[];KU=[];KF=[];nk=20;rows=[(1.488,.0205,.008,.074),(1.486,.0225,.0125,.0775),(1.478,.0218,.0145,.0815),(1.466,.0192,.0145,.0875),(1.454,.0160,.0125,.0925),(1.447,.0135,.0095,.0945),(1.4445,.0105,.0055,.0945)]
for r_,(y,wx,wz,zc) in enumerate(rows):
    for i in range(nk):
        t=2*np.pi*i/nk;c_,s_=np.sin(t),np.cos(t);p=.62;x=np.sign(c_)*abs(c_)**p*wx;z=np.sign(s_)*abs(s_)**.8*wz;KX.append([x+.0012*np.sin(y*300),y-.0035*max(0,s_)*(1-abs(c_)),z+zc]);KU.append([(500+x/.10*320)/1024,(740+(1.49-y)/.56*1024)/1024])
for r_ in range(len(rows)-1):
    for i in range(nk):
        a_,b_=r_*nk+i,r_*nk+(i+1)%nk;c_,d_=b_+nk,a_+nk;KF+=[(a_,d_,b_),(b_,d_,c_)]
KX=np.array(KX);KU=np.array(KU);KF=np.array(KF);kn=vn(KX,KF);
if (kn*(KX-[0,1.466,.085])).sum(1).mean()<0:kn=-kn
w0=weights(0,1.44);tie.append(mkm(KX,kn,KU,np.repeat(w0[None],len(KX),0),KF))
# the band round the neck, seen only between the collar and the knot
# ---- pocket on the wearer's left chest: the shirt's own surface, lifted
cx,cy,pw,ph=.092,1.292,.110,.125
def fr(p):
    x=p[:,0]-cx+.0*(p[:,1]-cy);y=p[:,1]-cy;f=np.minimum(pw/2-abs(x),ph/2-abs(y));pt=(y+ph/2+.0)-.016*abs(x)/(pw/2);  # bottom drops to a point
    return np.where(p[:,2]>0,np.minimum(f,pt),-1.)
tor=body['P'][:,:,2].min(1)>.03;pk=sel(body,tor&(abs(body['P'][:,:,0]-cx).min(1)<.09)&(abs(body['P'][:,:,1]-cy).min(1)<.10)&(body['N'][:,:,2].min(1)>.05)&(body['U'][:,:,0].min(1)>.32)&(body['U'][:,:,0].max(1)<.68))
pk=pn(pk,.5);pk,ed=clip(pk,fr);
def pu(m):
    p=m['P'].reshape(-1,3);m['U']=np.stack([(372+((p[:,0]-cx)/pw+.5)*620)/1024,(.5-(p[:,1]-cy)/ph)*704/1024],1).reshape(m['P'].shape[:2]+(2,));return m
pu(pk);E={k:v.copy() for k,v in ed.items()};pk['N']=smoothN(pk);pk['P']=pk['P']+pk['N']*.0022;pu(E);q=E['P']+E['N']*.0022;b_=E['P']-E['N']*.001
c0=np.array([cx,cy,0]);en=norm((E['P']-c0)*[1,1,0]);rim=dict(P=np.concatenate([np.stack([q[:,0],b_[:,0],q[:,1]],1),np.stack([q[:,1],b_[:,0],b_[:,1]],1)]),N=np.concatenate([np.stack([en[:,0],en[:,0],en[:,1]],1),np.stack([en[:,1],en[:,0],en[:,1]],1)]),U=np.concatenate([np.stack([E['U'][:,0],E['U'][:,0],E['U'][:,1]],1),np.stack([E['U'][:,1],E['U'][:,0],E['U'][:,1]],1)]),G=np.concatenate([np.stack([E['G'][:,0],E['G'][:,0],E['G'][:,1]],1),np.stack([E['G'][:,1],E['G'][:,0],E['G'][:,1]],1)]))
print('pocket',len(pk['P']));kit=cat(*tie,pk,rim)
tz=[rest(y,.026)+.004 for y in(1.420,1.300,1.160,.985)];chain=[[0,y,z] for y,z in zip((1.420,1.300,1.160,.985),tz)]
for i in range(3):M=np.eye(4);M[:3,3]=chain[i];r06[TB[i]]=M
cw=[]
for i in range(4):
    g=weights(0,chain[i][1]);t=np.argsort(-g)[:4];cw.append([[int(a_) for a_ in t],[round(float(v),4) for v in g[t]/g[t].sum()]])
# ---- flow haircut
exec(open('tools/character/flow.py').read())
man={}
for k,m in(('body',body),('head',head),('kit',kit)):
    if k!='kit':m['U']=np.stack([m['U'][...,0],1-m['U'][...,1]],-1)
    man[k]=pack2(m)
man['cap']=pack2(cap);man['hair']=hairpart
PR=PAR+[p for s in(0,1) for f in range(5) for p in(BI[('L ','R ')[s]+'Hand'],24+s*15+f*3,24+s*15+f*3+1)]+[3,54,55]+[5,5]
W_=[r06[b] for b in BN];sk=[]
for i,M in enumerate(W_):
    L=M if PR[i]<0 else np.linalg.inv(W_[PR[i]])@M;sk.append([round(float(x),5) for x in[*L[:3,3],*quat(L)]])
man['skel']=sk;man['par']=PR;man['bones']=BN;man['tie']=np.round(chain,4).tolist();man['tiew']=cw;man['top']=float(head['P'][:,:,1].max())
man['bin']=base64.b64encode(bytes(blob)).decode();json.dump(man,open(OUT+'hero.json','w'));import os;print(len(blob),os.path.getsize(OUT+'hero.json'))
