# The main character: Rocketbox body (Male_Adult_15) at full detail with fingers, another Rocketbox head, smoothed, with a real waistcoat,
# a loose kameez skirt on its own hanging bones and layered hair. Writes game/data/people/hero.json
import sys;sys.argv=['x']
src=open('tools/people/people.py').read();exec(src.split("A=R+'Avatars/'")[0])
import base64
FN=[s+'Finger'+f+j for s in('L ','R ')for f in'01234'for j in('','1','2')]
NC=8;LINK=2
BN=B+FN+[f'sk{c}{l}'for c in range(NC)for l in range(LINK)]+['blink L','blink R'];BI={b:i for i,b in enumerate(BN)};N=len(BN)
def name(b):return b.name.split(' ',1)[-1]
def idx(b):
    n=name(b)
    if n in('LEyeBlinkTop','REyeBlinkTop'):return BI['blink '+n[0]]
    while b:
        n=name(b)
        if n in FN:return BI[n]
        if n in IX:return IX[n]
        b=b.parent
    return 0
def get(path):
    arm=load(path);ms=next(o for o in bpy.data.objects if o.type=='MESH');P=pre(arm)
    r={b:rigid(arm.matrix_world@arm.data.bones[P+b].matrix_local) for b in B+FN}
    for s in'LR':r['blink '+s]=rigid(arm.matrix_world@arm.data.bones[P+s+'EyeBlinkTop'].matrix_local)
    bone=[idx(arm.data.bones.get(g.name)) for g in ms.vertex_groups];me=ms.data;me.calc_loop_triangles();W=C@np.array(ms.matrix_world);NM=np.linalg.inv(W[:3,:3]).T
    V=np.array([v.co for v in me.vertices])@W[:3,:3].T+W[:3,3];G=np.zeros((len(V),N))
    for i,v in enumerate(me.vertices):
        for g in v.groups:G[i,bone[g.group]]+=g.weight
    G/=G.sum(1,keepdims=True)+1e-9
    uv=np.array([l.uv for l in me.uv_layers[0].data]);nr=np.array([n.vector for n in me.corner_normals])@NM.T;nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
    names=[m.name.split('_')[-1] for m in ms.data.materials];T={'body':[],'head':[]}
    for t in me.loop_triangles:T[names[t.material_index]].append(list(t.loops))
    lv=np.array([l.vertex_index for l in me.loops]);out={}
    for k,ts in T.items():ts=np.array(ts);out[k]=dict(P=V[lv[ts]],N=nr[ts],U=uv[ts],G=G[lv[ts]])
    return r,out
def cat(*m):return{k:np.concatenate([a[k] for a in m]) for k in m[0]}
def sel(m,k):return{a:m[a][k] for a in m}
def smoothN(m,crease=.45):
    # corner normals averaged over everything at the same spot, unless it is a real edge
    key=np.round(m['P'].reshape(-1,3)*20000).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();n=m['N'].reshape(-1,3);s=np.zeros((inv.max()+1,3));np.add.at(s,inv,n);s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9;return s[inv].reshape(-1,3,3)
def pn(m,k=1.):
    # one round of curved subdivision (PN triangles): the outline becomes round, the pictures stay where they were
    P,Nn=m['P'],smoothN(m);E=[]
    for a,b in((0,1),(1,2),(2,0)):
        p,q,n0,n1=P[:,a],P[:,b],Nn[:,a],Nn[:,b];d=q-p;w0=(d*n0).sum(1,keepdims=True);w1=(-d*n1).sum(1,keepdims=True)
        ok=((n0*n1).sum(1,keepdims=True)>.2)
        E.append((p+q)/2-k*ok*(w0*n0+w1*n1)/8)
    def mid(X,nrm=False):
        e=[(X[:,a]+X[:,b])/2 for a,b in((0,1),(1,2),(2,0))]
        if nrm:e=[x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9) for x in e]
        return e
    r={}
    for key in m:
        X=m[key];e=E if key=='P' else mid(X,key=='N');r[key]=np.concatenate([np.stack(t,1) for t in((X[:,0],e[0],e[2]),(e[0],X[:,1],e[1]),(e[2],e[1],X[:,2]),(e[0],e[1],e[2]))])
    return r
def clip(m,f):
    # keep the part of a surface where f>0, cutting triangles cleanly
    F=f(m['P'].reshape(-1,3)).reshape(-1,3);s=(F>0).sum(1);out=[sel(m,s==3)];edge=[]
    for cnt in(1,2):
        k=np.where(s==cnt)[0]
        if not len(k):continue
        one=(F[k]>0) if cnt==1 else (F[k]<=0);i=one.argmax(1);ix=np.stack([i,(i+1)%3,(i+2)%3],1);q={a:np.take_along_axis(m[a][k],ix.reshape(ix.shape+(1,)),1) for a in m};g=np.take_along_axis(F[k],ix,1)
        t1=(g[:,0]/(g[:,0]-g[:,1]))[:,None];t2=(g[:,0]/(g[:,0]-g[:,2]))[:,None];A={a:q[a][:,0]*(1-t1)+q[a][:,1]*t1 for a in m};D={a:q[a][:,0]*(1-t2)+q[a][:,2]*t2 for a in m}
        if cnt==1:out.append({a:np.stack([q[a][:,0],A[a],D[a]],1) for a in m});edge.append({a:np.stack([A[a],D[a]],1) for a in m})
        else:out.append({a:np.stack([A[a],q[a][:,1],q[a][:,2]],1) for a in m});out.append({a:np.stack([A[a],q[a][:,2],D[a]],1) for a in m});edge.append({a:np.stack([D[a],A[a]],1) for a in m})
    return cat(*out),(cat(*edge) if edge else None)
def norm(n):return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-9)
A=R+'Avatars/';r15,m15=get(A+'Adults/Male_Adult_15/Export/Male_Adult_15.fbx');r06,m06=get(A+'Professions/Business_Male_06/Export/Business_Male_06.fbx')
nk=r15['Neck'][:3,3];sh=nk-r06['Neck'][:3,3]
head=dict(m06['head']);head['P']=head['P']+sh;head=sel(head,head['P'][:,:,1].max(1)>nk[1]-.02);body=m15['body']
for s in'LR':r15['blink '+s]=r06['blink '+s].copy();r15['blink '+s][:3,3]+=sh
print('tris',len(body['P']),len(head['P']),'neck',nk.round(3))
for m in(body,head):
    n=smoothN(m);m['N']=np.where((n*m['N']).sum(-1,keepdims=True)>.6,n,m['N'])
body=pn(body);head=pn(head)
# ---- waistcoat: the torso cloth, moved out, cut along smooth curves, with a turned edge
V=body['P'].reshape(-1,3);uvc=body['U'].mean(1);tor=(uvc[:,0]>.24)&(uvc[:,0]<.76)&(body['P'][:,:,1].min(1)>.80)&(body['P'][:,:,1].max(1)<1.62)
arm=body['G'][:,:,[BI[x] for x in('L UpperArm','R UpperArm','L Forearm','R Forearm')]].sum(2).max(1);vest=sel(body,tor);print('vest from',tor.sum())
sx=abs(r15['L UpperArm'][0,3]);sy=r15['L UpperArm'][1,3];sz=r15['L UpperArm'][2,3];print('shoulder',sx,sy,sz)
def armhole(p):
    x,y,z=abs(p[:,0]),p[:,1],p[:,2];d=np.where(y>sy-.045,sx-.012-x+.0*y,(sx-.012-x)+.0);e=np.hypot((x-(sx+.035))/.062,np.minimum(y-(sy-.055),0)/.13);low=(e-1)*.06;return np.where(y>sy-.055,sx-.027-x,np.maximum(low,sx-.027-x))
def neckline(p):
    x,y,z=abs(p[:,0]),p[:,1],p[:,2];front=np.clip((z-nk[2]+.03)/.05,0,1);yt=nk[1]+.005;v=x-(.006+np.clip((y-1.21)/(yt-1.21),0,1)**1.15*.088);col=np.hypot(x,(z-nk[2])*.92)-.094;return np.where(front>.5,np.minimum(np.where(y>1.21,v,x-.006),np.maximum(col,.02-(y-yt+.09))),np.maximum(col,.03-(y-yt+.02)))
def hem(p):
    x,y,z=p.T;f=(z>0);return y-(.905-.030*np.clip(1-abs(x)/.10,0,1)*f+.012*np.clip(abs(x)/.17,0,1))
f=lambda p:np.minimum(np.minimum(armhole(p),neckline(p)),hem(p))
vest['N']=smoothN(vest);vest,_=clip(vest,f);vest=pn(vest,.6)
# let it hang straighter than the shirt: smooth the shape a little, then push out
def weld(m):
    key=np.round(m['P'].reshape(-1,3)*15000).astype(int);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);return first,inv.ravel()
first,inv=weld(vest);X=vest['P'].reshape(-1,3)[first].copy();T3=inv.reshape(-1,3);e=np.concatenate([T3[:,[0,1]],T3[:,[1,2]],T3[:,[2,0]]]);from collections import Counter
ec=Counter(map(tuple,np.sort(e,1)));bd=np.zeros(len(X),bool);rim=[a for a in map(tuple,e) if ec[tuple(sorted(a))]==1]
for a in rim:bd[list(a)]=True
print('vest tris',len(T3),'rim',len(rim));orig=X.copy()
for it in range(14):
    s=np.zeros_like(X);c=np.zeros(len(X));np.add.at(s,e[:,0],X[e[:,1]]);np.add.at(s,e[:,1],X[e[:,0]]);np.add.at(c,e[:,0],1);np.add.at(c,e[:,1],1);L=s/c[:,None];X[~bd]+=.5*(L-X)[~bd]
# smooth along the cut line itself
nb={}
for a,b in rim:nb.setdefault(a,[]).append(b);nb.setdefault(b,[]).append(a)
for it in range(6):
    Y=X.copy()
    for a,q in nb.items():
        if len(q)==2:Y[a]=X[a]*.5+(X[q[0]]+X[q[1]])*.25
    X=Y
def vn(X,T3):
    fn=np.cross(X[T3[:,1]]-X[T3[:,0]],X[T3[:,2]]-X[T3[:,0]]);n=np.zeros_like(X)
    for i in range(3):np.add.at(n,T3[:,i],fn)
    return norm(n)
nn=vn(X,T3);on=smoothN(vest).reshape(-1,3)[first]
if (nn*on).sum(1).mean()<0:nn=-nn;T3=T3[:,::-1];rim=[(b,a) for a,b in rim]
out_=np.maximum(((orig-X)*nn).sum(1),0);off=.0145+out_*.95;off=off+.006*np.clip((1.05-X[:,1])/.14,0,1);Xo=X+nn*off[:,None];Gv=vest['G'].reshape(-1,N)[first]
# cloth picture co-ordinates in metres round the body, for the weave, seams and buttons
th=np.arctan2(Xo[:,0],Xo[:,2]);uvv=np.stack([th*.19,Xo[:,1]],1)
def mk(X,Nn,U,G,T):return dict(P=X[T],N=Nn[T],U=U[T],G=G[T])
sheet=mk(Xo,nn,uvv,Gv,T3);
# seam behind where the angle wraps
w=(sheet['U'][:,:,0].max(1)-sheet['U'][:,:,0].min(1))>.5;sheet['U'][w,:,0]+=np.where(sheet['U'][w,:,0]<0,2*np.pi*.19,0)
rm=np.array(rim);Xi=Xo-nn*.011;hol=[];
cen=norm(np.cross(Xo[rm[:,1]]-Xo[rm[:,0]],nn[rm[:,0]]))
a,b=rm[:,0],rm[:,1];edge=dict(P=np.concatenate([np.stack([Xo[a],Xi[a],Xo[b]],1),np.stack([Xo[b],Xi[a],Xi[b]],1)]),N=np.repeat(np.concatenate([cen,cen])[:,None],3,1),U=np.concatenate([np.stack([uvv[a],uvv[a],uvv[b]],1),np.stack([uvv[b],uvv[a],uvv[b]],1)]),G=np.concatenate([np.stack([Gv[a],Gv[a],Gv[b]],1),np.stack([Gv[b],Gv[a],Gv[b]],1)]))
fn=np.cross(edge['P'][:,1]-edge['P'][:,0],edge['P'][:,2]-edge['P'][:,0]);
vest=cat(sheet,edge)
# buttons and holes sit on the left front
bt=[]
for i,y in enumerate(np.linspace(1.185,.955,5)):
    j=np.argmin((Xo[:,0]-.020)**2+(Xo[:,1]-y)**2+(Xo[:,2]<0)*9);p=Xo[j]+nn[j]*.001;z=nn[j];x=norm(np.cross([0,1,0],z));yv=np.cross(z,x);K=14;an=np.linspace(0,2*np.pi,K,endpoint=False)
    rings=[(.0072,0.),(.0072,.0022),(.0058,.0032),(.0045,.0024),(0,.0024)];pts=np.array([[p+x*np.cos(t)*r+yv*np.sin(t)*r+z*h for t in an] for r,h in rings])
    for q in range(4):
        for t in range(K):
            u=(t+1)%K;A0,B0,C0,D0=pts[q,t],pts[q,u],pts[q+1,u],pts[q+1,t]
            for tr in((A0,B0,C0),(A0,C0,D0)):bt.append((np.array(tr),Gv[j]))
btn=dict(P=np.array([b[0] for b in bt]),U=np.full((len(bt),3,2),-5.),G=np.array([[b[1]]*3 for b in bt]));nz=np.cross(btn['P'][:,1]-btn['P'][:,0],btn['P'][:,2]-btn['P'][:,0]);btn['N']=np.repeat(norm(nz)[:,None],3,1);vest=cat(vest,btn)
# ---- hanging skirt of the kameez
P=body['P'].reshape(-1,3);U=body['U'].reshape(-1,2);uu=np.repeat(uvc,3,0);isk=(uu[:,0]>.27)&(uu[:,0]<.73)&(P[:,1]<1.02)&(np.repeat(body['P'][:,:,1].min(1),3)>.53)
# decide by triangle: legs and sandals have their own places on the picture
pel=r15['Pelvis'][:3,3];cz=pel[2]+.01;hemy=P[isk][:,1].min();print('skirt',isk.sum()//3,'hem',hemy,P[isk].min(0).round(3),P[isk].max(0).round(3))
top=.93;m1=(top+hemy)/2-.01;chain=[]
S=P[isk];ths=np.arctan2(S[:,0],S[:,2]-cz)
for c in range(NC):
    t=-np.pi+2*np.pi*(c+.5)/NC;pt=[]
    for y in(top,m1,hemy):
        k=(abs(S[:,1]-y)<.035)&(abs((ths-t+np.pi)%(2*np.pi)-np.pi)<.3);rr=np.hypot(S[k,0],S[k,2]-cz);rr=rr[rr>rr.max()*.8].mean();pt.append([np.sin(t)*rr,y,cz+np.cos(t)*rr])
    chain.append(pt)
    for l in range(LINK):
        M=np.eye(4);M[:3,3]=pt[l];r15[f'sk{c}{l}']=M
def skirtw(p):
    g=np.zeros((len(p),N));t=np.arctan2(p[:,0],p[:,2]-cz);x=((t+np.pi)/(2*np.pi)*NC-.5)%NC;a=np.floor(x).astype(int);f=x-a;f=f*f*(3-2*f);y=p[:,1]
    on=np.clip((top+.02-y)/.10,0,1);l2=np.clip((m1+.06-y)/.12,0,1);l2=l2*l2*(3-2*l2);i=np.arange(len(p));o=B.__len__()+len(FN)
    for q,w in((a%NC,1-f),((a+1)%NC,f)):
        g[i,o+q*2]+=on*w*(1-l2);g[i,o+q*2+1]+=on*w*l2
    return g,on
g,on=skirtw(P);G2=body['G'].reshape(-1,N).copy();hip=np.clip((1.04-P[:,1])/.12,0,1)[:,None]*isk[:,None]
legs=[BI[x] for x in('L Thigh','R Thigh','L Calf','R Calf')];lw=G2[:,legs].sum(1,keepdims=True);K2=G2.copy();K2[:,legs]=0;K2[:,0:1]+=lw
G2=G2*(1-hip)+K2*hip;o=(on*isk)[:,None];G2=G2*(1-o)+g*isk[:,None];body['G']=G2.reshape(-1,3,N)
# the waistcoat's own lower edge follows the hips, not the legs
q=vest['G'].reshape(-1,N);q[:,0]+=q[:,legs].sum(1);q[:,legs]=0;vest['G']=q.reshape(-1,3,N)
# ---- hair layers: the scalp and sides again, marked by how dark the picture is there
from PIL import Image
im=np.asarray(Image.open(OUT+'hero_head.jpg').convert('L')).astype(float)/255
def dark(uv):
    x=np.clip((uv[...,0]*2048).astype(int),0,2047);y=np.clip(((1-uv[...,1])*2048).astype(int),0,2047);return im[y,x]
hu=head['U'];hv=(1-hu[...,1])*900;hx=hu[...,0]*900;pts=head['P'];K=(hv.max(1)<395)&(dark(hu).mean(1)<.30)&((hx.min(1)<300)|(hx.max(1)>600)|(hv.max(1)<150))&(pts[:,:,1].min(1)>nk[1]+.03);hair=sel(head,K);print('hair tris',K.sum())
ec=Counter();k3=np.round(hair['P'].reshape(-1,3)*15000).astype(int);_,iv=np.unique(k3,axis=0,return_inverse=True);iv=iv.ravel().reshape(-1,3)
for t in iv:
    for a,b in((0,1),(1,2),(2,0)):ec[tuple(sorted((t[a],t[b])))]+=1
ed=np.zeros(iv.max()+1,bool)
for (a,b),n in ec.items():
    if n==1:ed[a]=ed[b]=True
fall=np.where(ed[iv],0.,1.);hair['F']=fall[...,None]
def pack2(m,extra=None):
    n=len(m['P'])*3;F=np.c_[m['P'].reshape(n,3),m['N'].reshape(n,3),m['U'].reshape(n,2)]
    if extra is not None:F=np.c_[F,extra.reshape(n,1)]
    G=m['G'].reshape(n,N);top4=np.argsort(-G,1)[:,:4];w=np.take_along_axis(G,top4,1);w=w/(w.sum(1,keepdims=True)+1e-9)
    key=np.c_[np.round(F[:,:3]*20000),np.round(F[:,3:6]*40),np.round(F[:,6:8]*8000)].astype(int);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();ordr=np.argsort(first);rk=np.empty_like(ordr);rk[ordr]=np.arange(len(ordr));idxs=rk[inv];first=first[ordr]
    t=idxs.reshape(-1,3);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    fn=np.cross(F[first][t[:,1],:3]-F[first][t[:,0],:3],F[first][t[:,2],:3]-F[first][t[:,0],:3]);bad=(fn*F[first][t].mean(1)[:,3:6]).sum(1)<0;t[bad]=t[bad][:,::-1]
    f=F[first];W=np.round(w[first]*255).astype(int);W[:,0]+=255-W.sum(1);print('  verts',len(f),'tris',len(t),'flipped',bad.sum())
    e=dict(p=put(f[:,:3].astype('<f4')),n=put(np.round(np.c_[norm(f[:,3:6]),f[:,8] if extra is not None else np.zeros(len(f))]*127).astype('i1')),uv=put(np.c_[f[:,6],f[:,7]].astype('<f4')),j=put(top4[first].astype('u1')),w=put(W.astype('u1')),i=put(t.astype('<u4').ravel()));return e
# shirt that is well under the waistcoat is never seen: leave it out
hid=np.minimum.reduce([f(body['P'][:,i]) for i in range(3)])>.022
hid&=tor;print('hidden shirt',hid.sum());body=sel(body,~hid);tr_=tor[~hid];under=np.stack([np.clip(f(body['P'][:,i])/.02,0,1)*tr_ for i in range(3)],1)[...,None]
man={}
for k,m in(('body',body),('head',head),('vest',vest)):
    if k!='vest':m['U']=np.stack([m['U'][...,0],1-m['U'][...,1]],-1)
    man[k]=pack2(m,under if k=='body' else None)
F=hair.pop('F');hair['U']=np.stack([hair['U'][...,0],1-hair['U'][...,1]],-1);man['hair']=pack2(hair,F)
PR=PAR+[p for s in(0,1) for f in range(5) for p in(BI[('L ','R ')[s]+'Hand'],24+s*15+f*3,24+s*15+f*3+1)]+[p for c in range(NC) for p in(0,54+c*2)]+[5,5]
W_=[r15[b] for b in BN];sk=[]
for i,M in enumerate(W_):
    L=M if PR[i]<0 else np.linalg.inv(W_[PR[i]])@M;sk.append([round(float(x),5) for x in[*L[:3,3],*quat(L)]])
man['skel']=sk;man['par']=PR;man['bones']=BN;man['chain']=np.round(chain,4).tolist();man['top']=float(head['P'][:,:,1].max())
man['bin']=base64.b64encode(bytes(blob)).decode();json.dump(man,open(OUT+'hero.json','w'));import os;print(len(blob),os.path.getsize(OUT+'hero.json'))
