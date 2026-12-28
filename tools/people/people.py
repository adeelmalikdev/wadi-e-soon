# Packs Microsoft Rocketbox avatars (MIT) into a small binary for the game.
import bpy,glob,json,numpy as np,sys
from mathutils import Matrix
R='src/microsoft-rocketbox/Assets/'
OUT='game/data/people/'
B=['Pelvis','Spine','Spine1','Spine2','Neck','Head']+[s+b for s in('L ','R ')for b in('Clavicle','UpperArm','Forearm','Hand','Finger1','Thigh','Calf','Foot','Toe0')]
PAR=[-1,0,1,2,3,4]+[x for o in(6,15) for x in(3,o,o+1,o+2,o+3,0,o+5,o+6,o+7)]
IX={b:i for i,b in enumerate(B)}
C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]])
def load(p):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=p)
    return next(o for o in bpy.data.objects if o.type=='ARMATURE')
def rigid(M):
    M=C@np.array(M);A=M[:3,:3];A=A/np.linalg.norm(A,axis=0);M=M.copy();M[:3,:3]=A;return M
def keep(b):
    while b:
        n=b.name.split(' ',1)[-1]
        if n in IX:return IX[n]
        if 'Finger' in n and n[8:9] in'1234':return IX[n[:2]+'Finger1']
        if 'Finger0' in n:return IX[n[:2]+'Hand']
        b=b.parent
    return 0
def quat(M):
    q=Matrix(M[:3,:3].tolist()).to_quaternion();return [q.x,q.y,q.z,q.w]
def pre(arm):return next(b.name for b in arm.data.bones if b.name.endswith(' Pelvis'))[:-6]
def rest(arm):return [rigid(arm.matrix_world@arm.data.bones[pre(arm)+b].matrix_local) for b in B]
def avatar(path,ratio=1):
    arm=load(path);ms=next(o for o in bpy.data.objects if o.type=='MESH');r=rest(arm)
    bone=[keep(arm.data.bones.get(g.name)) for g in ms.vertex_groups]
    for m in list(ms.modifiers):ms.modifiers.remove(m)
    if ratio<1:
        bpy.context.view_layer.objects.active=ms;d=ms.modifiers.new('d','DECIMATE');d.ratio=ratio
    ev=ms.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();me.calc_loop_triangles()
    W=C@np.array(ms.matrix_world);N3=np.linalg.inv(W[:3,:3]).T
    V=np.array([v.co for v in me.vertices]);V=V@W[:3,:3].T+W[:3,3]
    G=np.zeros((len(V),len(B)))
    for i,v in enumerate(me.vertices):
        for g in v.groups:G[i,bone[g.group]]+=g.weight
    top=np.argsort(-G,1)[:,:4];w=np.take_along_axis(G,top,1);w/=w.sum(1,keepdims=True)+1e-9
    uv=me.uv_layers[0].data;nr=me.corner_normals;names=[m.name for m in ms.data.materials];parts={}
    for t in me.loop_triangles:
        k=names[t.material_index].split('_')[-1];P=parts.setdefault(k,[])
        P.append([(me.loops[l].vertex_index,tuple(round(x,4) for x in uv[l].uv),tuple(round(x,2) for x in nr[l].vector)) for l in t.loops])
    return dict(rest=r,V=V,top=top,w=w,parts=parts,N3=N3)
def part(a,k,test=None,shift=0,scale=1,s0=None):
    D={};idx=[];out=[]
    for tri in a['parts'][k]:
        if test and not test(a['V'][[c[0] for c in tri]]):continue
        for c in tri:
            if c not in D:D[c]=len(out);out.append(c)
            idx.append(D[c])
    vi=[c[0] for c in out];P=a['V'][vi];P=(P-s0)*scale+s0+shift if s0 is not None else P*scale+shift
    n=np.array([c[2] for c in out])@a['N3'].T;n/=np.linalg.norm(n,axis=1,keepdims=True)
    uv=np.array([c[1] for c in out]);return dict(p=P,n=n,uv=uv,j=a['top'][vi],w=a['w'][vi],i=np.array(idx))
blob=bytearray();man={'bones':B,'par':PAR,'chars':{},'anims':{}}
def put(a):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return[o,a.size]
def pack(m):
    uv=m['uv'].copy();uv[:,1]=1-uv[:,1];uv=uv-np.floor(uv.min(0)+1e-3)
    w=np.round(m['w']*255).astype(int);w[:,0]+=255-w.sum(1)
    return dict(p=put(m['p'].astype('<f4')),n=put(np.round(np.c_[m['n'],np.zeros(len(uv))]*127).astype('i1')),uv=put(np.round(np.clip(uv,0,1)*65535).astype('<u2')),j=put(m['j'].astype('u1')),w=put(w.astype('u1')),i=put(m['i'].astype('<u2')))
def skel(r,s=1):
    out=[]
    for i,M in enumerate(r):
        L=M if PAR[i]<0 else np.linalg.inv(r[PAR[i]])@M;out.append([round(float(x),5) for x in [*(L[:3,3]*s),*quat(L)]])
    return out
A=R+'Avatars/';g=lambda s:glob.glob(A+s+'/Export/'+s.split('/')[1]+'.fbx')[0]
keepP={}
def char(name,body,heads,bs=1):
    e={}
    for lod,rt in(('0',.8),('1',.2),('2',.06)):
        b=avatar(g(body),rt)
        if lod=='0':e['skel']=skel(b['rest'],bs);e['top']=float(b['V'][:,1].max()*bs)
        bp=part(b,'body',scale=bs);e['body'+lod]=pack(bp);keepP[name+'body'+lod]=bp;nk=b['rest'][4][:3,3]*bs
        for hn,hp in heads.items():
            h=b if hp==body else avatar(g(hp),rt);hk=h['rest'][4][:3,3]
            low=nk[1]-.03
            sh=nk-hk
            if hp!=body:
                t=lambda V,sh=sh:(V[:,1]+sh[1]).max()>low+.01
                m=part(h,'head',t,shift=sh)
            else:m=part(h,'head',scale=bs)
            e['head_'+hn+lod]=pack(m);keepP[name+hn+lod]=m
            if lod=='0':print(name,hn,'head y',m['p'][:,1].min().round(3),m['p'][:,1].max().round(3),'neck',nk.round(3),len(m['i'])//3)
        print(name,lod,'body tris',e['body'+lod]['i'][1]//3)
    man['chars'][name]=e
char('man','Adults/Male_Adult_15',{'a':'Adults/Male_Adult_15','b':'Adults/Male_Adult_07','c':'Adults/Male_Adult_05','d':'Adults/Male_Adult_17','e':'Adults/Male_Adult_13','f':'Professions/Business_Male_06','g':'Professions/Business_Male_05','h':'Professions/Business_Male_03'})
char('woman','Adults/Female_Adult_06',{'a':'Adults/Female_Adult_06','b':'Adults/Female_Adult_07','c':'Adults/Female_Adult_02'})
char('abaya','Adults/Female_Adult_10',{'a':'Adults/Female_Adult_10'})
char('girl','Children/Female_Child_02',{'a':'Children/Female_Child_02'})
char('boy','Adults/Male_Adult_15',{'a':'Children/Male_Child_01'},.8)

# ---- loose cloth: a shawl for men, a dupatta over the hair for women. Hung from the body's own outline.
def drape(name,parts,neck,kind,rows=26,cols=44):
    V=np.concatenate([p['p'] for p in parts]);J=np.concatenate([p['j'] for p in parts]);Wt=np.concatenate([p['w'] for p in parts]);xl=.235 if kind=='shawl' else .2
    m=abs(V[:,0])<xl;V,J,Wt=V[m],J[m],Wt[m];zc=neck[2]-.01;top=V[:,1].max();th=np.arctan2(V[:,0],V[:,2]-zc);r=np.hypot(V[:,0],V[:,2]-zc)
    if kind=='shawl':ys=np.linspace(neck[1]+.035,.93,rows);off=.02
    else:ys=np.r_[np.linspace(top-.012,top-.1,7),np.linspace(top-.12,neck[1]-.31,rows-7)];off=.014
    T=np.linspace(-np.pi,np.pi,72,endpoint=False);R=np.zeros((len(ys),72));prev=np.zeros(72)
    for a,y in enumerate(ys):
        s=abs(V[:,1]-y)<.03;q=np.zeros(72)
        for b,t in enumerate(T):
            d=abs((th-t+np.pi)%(2*np.pi)-np.pi)<.16;k=s&d
            if k.any():q[b]=r[k].max()
        if kind=='shawl':
            f=np.clip((neck[1]-.07-y)/.16,0,1);e=1/np.hypot(np.sin(T)/.275,np.cos(T)/.205);q=np.maximum(q,e*f*f*(3-2*f)*(1+.05*np.clip(1.3-y,0,1)))
        q=np.maximum(q,prev-(.012 if kind=='shawl' else .004))
        for _ in range(3):q=np.maximum(q*.0+ (np.roll(q,1)+2*q+np.roll(q,-1))/4,q*.985)
        if a:q=np.maximum(q,.0)
        prev=q;R[a]=q+off
    for _ in range(2):R[1:-1]=(R[:-2]+2*R[1:-1]+R[2:])/4
    chin=neck[1]+.045;P=[];U=[]
    for a,y in enumerate(ys):
        if kind=='shawl':o=.0
        else:o=np.radians(74)*np.clip((y-chin+.05)/.09,0,1);o=o+np.radians(16)*np.clip((y-top+.06)/.06,0,1)*(o>0)
        u=np.linspace(o,2*np.pi-o,cols);v=a/(len(ys)-1)
        for c,t in enumerate(u):
            rr=np.interp((t+np.pi)%(2*np.pi)-np.pi,np.r_[T,np.pi],np.r_[R[a],R[a][0]]);w=np.clip((neck[1]-y)/.25,0,1)
            rr+=w*(.007*np.sin(t*9+y*14)+.005*np.sin(t*17-y*23+1));rr+=.012*np.clip(1-min(c,cols-1-c)/3,0,1)*(1 if kind!='shawl' else 1.4)*(1 if c<cols/2 else -.2)
            yy=y-(.05*np.sin(t*1.0+.6)*w if kind!='shawl' else .035*np.cos(t)*w)
            P.append([np.sin(t)*rr,yy,zc+np.cos(t)*rr]);U.append([c/(cols-1),v])
    P=np.array(P)
    if kind!='shawl':P[:cols]=P[:cols]*.0+np.c_[P[:cols,0]*.55,np.full(cols,top+.012),zc+(P[:cols,2]-zc)*.55];crown=len(P);P=np.vstack([P,[[0,top+.016,zc]]]);U.append([.5,0])
    I=[]
    n=len(ys)
    for a in range(n-1):
        for c in range(cols-1):k=a*cols+c;I+=[k,k+cols,k+1,k+1,k+cols,k+cols+1]
    if kind!='shawl':
        for c in range(cols-1):I+=[crown,c,c+1]
    I=np.array(I);N=np.zeros_like(P)
    for t in I.reshape(-1,3):
        q=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]);N[t]+=q
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    out=((P-[0,0,zc])*N*[1,0,1]).sum(1)
    if np.median(out)<0:N=-N;I=I.reshape(-1,3)[:,::-1].ravel()
    jj=[];ww=[]
    for p in P:
        d=((V-p)**2).sum(1);k=np.argsort(d)[:10];G=np.zeros(24)
        for a in k:
            for x,y in zip(J[a],Wt[a]):G[x]+=y/(d[a]+1e-3)
        if kind=='shawl':
            for x in(7,8,9,16,17,18,10,19):G[3]+=G[x]*.6;G[x]*=.4 if x in(7,16) else 0
            f=np.clip((neck[1]-.12-p[1])/.1,0,1);G[3]+=(G[6]+G[15])*f*.5;G[6]*=1-f*.5;G[15]*=1-f*.5
        a=np.argsort(-G)[:4];w=G[a]/G[a].sum();jj.append(a);ww.append(w)
    return dict(p=P,n=N,uv=np.array(U),j=np.array(jj),w=np.array(ww),i=I)
def packd(m):   # drapes keep their plain 0..1 layout
    m=dict(m);m['uv']=m['uv'].copy();m['uv'][:,1]=1-m['uv'][:,1];return pack(m)
for nm,kind,hs in(('man','shawl',['a']),('woman','dupatta',['b','c'])):
    nk=None
    r=man['chars'][nm]['skel'];M=[];
    from mathutils import Quaternion
    for i,b in enumerate(r):
        L=Matrix.Translation(b[:3])@Quaternion((b[6],b[3],b[4],b[5])).to_matrix().to_4x4();M.append(L if PAR[i]<0 else M[PAR[i]]@L)
    nk=np.array(M[4].translation)
    for h in hs:
        for lod,(ro,co) in(('0',(26,48)),('1',(14,24)),('2',(8,12))):
            src=[keepP[nm+'body0']]+([keepP[nm+h+'0']] if kind!='shawl' else [])
            man['chars'][nm][('shawl' if kind=='shawl' else 'dupatta_'+h)+lod]=packd(drape(nm,src,nk,kind,ro if kind=='shawl' else max(ro,11),co))
# waistcoat: a real second layer over the kurta
for lod in'01':
    b=keepP['manbody'+lod];P=b['p'];t=b['i'].reshape(-1,3);arm=sum(np.where(np.isin(b['j'],[7,8,9,10,16,17,18,19]),b['w'],0).T)
    k=((P[t][:,:,1]>.86).any(1))&((P[t][:,:,1]>.1).all(1))&((P[t][:,:,1]<1.6).all(1))&((abs(P[t][:,:,0])<.32).all(1));t=t[k];u,inv=np.unique(t,return_inverse=True)
    key={};N=b['n'].copy();q=np.round(P*2000).astype(int)
    for i in u:key.setdefault(tuple(q[i]),[]).append(i)
    for g in key.values():
        n=N[g].sum(0);n/=np.linalg.norm(n)+1e-9;N[g]=n
    man['chars']['man']['vest'+lod]=pack(dict(p=P[u]+N[u]*.013,n=N[u],uv=b['uv'][u],j=b['j'][u],w=b['w'][u],i=inv.reshape(-1)))
# ---- motion
def store(name,Q,P,fps,loop,dist=0,extra=None):
    man['anims'][name]=dict(n=len(Q),fps=fps,loop=loop,q=put(np.round(Q*32767).astype('<i2')),p=put(P.astype('<f4')),hip=float(P[:,1].mean()),dist=float(dist),**(extra or{}))
def cont(Q):
    for k in range(1,len(Q)):Q[k]*=np.where((Q[k]*Q[k-1]).sum(1,keepdims=True)<0,-1,1)
    return Q
def anim(name,f,step,n=None,loop=True,gait=False,start=0):
    arm=load(glob.glob(R+'Animations/*/'+f+'.max.fbx')[0]);sc=bpy.context.scene;act=[a for a in bpy.data.actions if a.name.startswith('Bip01|')][0]
    a,z=map(int,act.frame_range);fr=list(range(a+start,z+1,step));bl=0
    if n and n<len(fr)-8:fr=fr[:n+8];bl=8
    pb=[arm.pose.bones[pre(arm)+b] for b in B];Q=[];P=[];F=[]
    for t in fr:
        sc.frame_set(t);M=[rigid(arm.matrix_world@p.matrix) for p in pb];P.append(M[0][:3,3]);F.append([M[13][:3,3],M[22][:3,3],M[14][:3,3],M[23][:3,3]])
        Q.append([quat(M[i] if PAR[i]<0 else np.linalg.inv(M[PAR[i]])@M[i]) for i in range(len(B))])
    Q=cont(np.array(Q));P=np.array(P);F=np.array(F)
    if bl:
        for k in range(bl):
            u=k/bl;q=Q[n+k];s=np.where((q*Q[k]).sum(1,keepdims=True)<0,-1,1);Q[k]=q*(1-u)+Q[k]*s*u;Q[k]/=np.linalg.norm(Q[k],axis=1,keepdims=True);P[k]=P[n+k]*(1-u)+P[k]*u
        Q=Q[:n];P=P[:n];F=F[:n]
    d=P[-1]-P[0];ex={}
    if gait: # one stride, first and last frame are the same pose; begin at the left heel strike
        h=np.hypot(d[0],d[2]);assert abs(d[2])>abs(d[0]),d;rel=F-P[:,None];m=len(Q)-1;lf=rel[:m,0,2]*np.sign(d[2]);k=int(lf.argmax());tr=np.linspace(0,1,m+1)[:,None]*np.array([d[0],0,d[2]]);P=P-tr;P=np.roll(P[:m],-k,0);Q=cont(np.roll(Q[:m],-k,0).copy());F=np.roll(rel[:m],-k,0)
        rf=F[:,1,2]*np.sign(d[2]);fy=(F+P[:,None])[:,:,1];lo=fy.min(0);v=h/m
        def stance(j):   # frames where the ball or heel of that foot stays put on the ground
            a=F[:,j,2]+P[:,2];b=F[:,j+2,2]+P[:,2];sp=lambda q:np.abs((np.roll(q,-1)-np.roll(q,1))/2+v*np.sign(d[2]));return ((sp(b)<v*.35)&(fy[:,j+2]<lo[j+2]+.03))|((sp(a)<v*.35)&(fy[:,j]<lo[j]+.03))
        L,Rr=stance(0),stance(1);ex=dict(sl=''.join('01'[int(x)] for x in L),sr=''.join('01'[int(x)] for x in Rr));print('  right strike at',round(int(rf.argmax())/m,2),'stance',ex)
        Q=cont(np.concatenate([Q,Q[:1]]));P=np.concatenate([P,P[:1]]);d=[0,0,h]
    P[:,[0,2]]-=P[:,[0,2]].mean(0) if loop else P[0,[0,2]]
    print(name,len(Q),'fps',30/step,'dist',np.round(d,2),'hip',P[:,1].mean().round(3),flush=True);store(name,Q,P,30/step,loop,d[2] if gait else 0,ex)
for g,o in(('m',''),('f','f')):
    anim(o+'idle',g+'_idle_neutral_01',3,90);anim(o+'talk',g+('_gestic_talk_neutral_02' if g=='m' else '_gestic_talk_neutral_01'),3,90);anim(o+'talk2',g+'_gestic_talk_relaxed_01',3,80);anim(o+'listen',g+'_gestic_listen_neutral_01',3,80)
    anim(o+'walk',g+'_walk_neutral',1,gait=True);anim(o+'stroll',g+'_walk_stroll_01',1,gait=True);anim(o+'run',g+'_run_neutral',1,gait=True);anim(o+'sit',g+'_sit_chair_idle_neutral_01',4,40);anim(o+'fast',g+'_walk_fast_01',1,gait=True)
anim('jog','m_run_slow_01',1,gait=True);anim('sprint','m_run_fast_01',1,gait=True)
anim('idle2','m_idle_breathe_02',3,60);anim('sit2','m_sit_chair_idle_relaxed_01',4,50);anim('phone','m_cell_phone_talk_01',3,80);anim('drink','m_drink_drinking',2,loop=False);anim('hold','m_drink_idle',4,40);anim('give','m_documents_take',2,loop=False);anim('wave','m_wave_01',2,loop=False);anim('door','m_try_door_outwards',2,loop=False);anim('accept','m_gestic_listen_accept_01',3,loop=False)
anim('sitdown','m_sit_down_chair_01',2,loop=False);anim('standup','m_sit_stand_up_chair_01',2,loop=False)
# ---- jumps, captured at Carnegie Mellon (mocap.cs.cmu.edu), moved onto the same skeleton
exec(open('tools/people/cmu.py').read())
import base64
open(OUT+'mesh.json','w').write(json.dumps(base64.b64encode(bytes(blob)).decode()));json.dump(man,open(OUT+'people.json','w'),separators=(',',':'));print(len(blob))
