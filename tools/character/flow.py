# a short side part: about 5 cm on top, combed over to his right from a parting above his left eye, clipped short at the sides and back. Runs inside student.py
hd=np.asarray(Image.open(OUT+'hero_head.jpg').convert('L')).astype(float)/255;C0=np.array([0,1.700,.005])
HT=BVHTree.FromPolygons([tuple(p) for p in vt(head)],[tuple(t) for t in np.arange(len(vt(head))).reshape(-1,3)])
nt,np_=96,192;th=(np.arange(nt)+.5)/nt*np.pi;ph=(np.arange(np_)+.5)/np_*2*np.pi
RR=np.zeros((nt,np_))
def dirs(t,p):return np.stack([np.sin(t)*np.sin(p),np.cos(t),np.sin(t)*np.cos(p)],-1)
for i in range(nt):
    for j in range(np_):
        d=dirs(th[i],ph[j]);h_=HT.ray_cast(tuple(C0+d*.4),tuple(-d));RR[i,j]=np.linalg.norm(np.array(h_[0])-C0) if h_[0] is not None else .1
def blr(A,k):
    for it in range(k):
        B_=np.vstack([A[:1],A,A[-1:]]);A=.25*(B_[:-2]+B_[2:])+.5*A;A=.25*(np.roll(A,1,1)+np.roll(A,-1,1))+.5*A
    return A
RS=np.maximum(blr(RR,8),blr(np.maximum(RR,blr(RR,3)),2))
def look_(A,u):
    t=np.arccos(np.clip(u[:,1],-1,1))/np.pi*nt-.5;p=(np.arctan2(u[:,0],u[:,2])%(2*np.pi))/(2*np.pi)*np_-.5;i=np.clip(np.floor(t).astype(int),0,nt-2);f=np.clip(t-i,0,1);j=np.floor(p).astype(int);g=p-j;j0=j%np_;j1=(j+1)%np_
    return (A[i,j0]*(1-g)+A[i,j1]*g)*(1-f)+(A[i+1,j0]*(1-g)+A[i+1,j1]*g)*f
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
PART=.40   # the parting: above his left eye, running straight back to the crown
pw=lambda u:PART-.10*ss(.2,-.7,u[:,2])                      # where the parting lies at this point of the head
def top_(u):x,y,z=u.T;return ss(.50,.74,y+.12*ss(.45,.9,z)+.34*ss(.50,.74,z)*ss(.62,.42,abs(x))-.05*ss(.1,-.6,z))   # 1 on the long top, 0 on the short sides and back
def pl(u):return np.exp(-((u[:,0]-pw(u))/.030)**2)*ss(-.45,-.1,u[:,2])*top_(u) # 1 on the parting itself
def field(u):
    x,y,z=u.T;t=top_(u);over=ss(.02,-.03,x-pw(u));cr=ss(.05,-.55,z)
    # combed across to his right and a little back; on the other side of the parting straight down
    ax=-(1.0-.35*cr);ay=.10*ss(.2,.8,z)+.75*ss(.62,.85,z)*ss(-.55,-.1,x)-.35*cr;az=-.34-.75*cr
    fx=t*(over*ax+(1-over)*.75)+(1-t)*.10*x;fy=t*(over*ay+(1-over)*(-.45+1.1*ss(.6,.8,z)))-(1-t)*1.0;fz=t*(over*az+(1-over)*-.45)-(1-t)*(.30*ss(-.5,.3,z));return np.stack([fx,fy,fz],1)
def vol(u):  # how far the hair stands off the head
    x,y,z=u.T;t=top_(u);over=ss(.02,-.06,x-pw(u));far=ss(.45,-.75,x)
    H=.0085+.0070*ss(-.2,.75,z)+.0028*ss(PART,.0,x);H*=1-.45*far*ss(.80,.55,y);H=H*over+.0065*(1-over);H*=1-.72*pl(u);H*=1-.35*ss(.70,.52,y)*ss(.4,.75,z)
    S=.0024+.0036*ss(-.15,.55,y);S+=.0015*ss(-.2,-.7,z)*ss(-.3,.2,y);return H*t+S*(1-t)
def length(u):
    x,y,z=u.T;t=top_(u);over=ss(.02,-.06,x-pw(u));L=(.050+.012*ss(.2,.8,z))*over+.026*(1-over);S=.0095+.008*ss(-.1,.5,y);burn=ss(.10,.32,z)*ss(.15,-.12,y);S=S*(1-burn)+.007*burn;nape=ss(-.15,-.62,y)*ss(-.1,-.4,z);S=S*(1-nape)+.007*nape;return L*t+S*(1-t)
# roots
Ut=head['U'].mean(1);vx=Ut[:,0]*900;vy=(1-Ut[:,1])*900;px_=np.clip((head['U'][...,0]*2048).astype(int),0,2047);py_=np.clip(((1-head['U'][...,1])*2048).astype(int),0,2047);dk=hd[py_,px_]
ear=np.minimum(((vx-213)/43)**2+((vy-322)/66)**2,((vx-688)/43)**2+((vy-322)/66)**2)<1
sc=(vy<395)&~ear&((dk<.27).all(1))&((vx<330)|(vx>570)|(vy<185));print('scalp',sc.sum());S_=sel(head,sc)
ar=np.linalg.norm(np.cross(S_['P'][:,1]-S_['P'][:,0],S_['P'][:,2]-S_['P'][:,0]),axis=1)
def grow(n,lam,wid,seed,edge=False,Lk=1.,only=False):
    g=np.random.default_rng(seed);tw=top_(norm(S_['P'].mean(1)-C0));pr=ar*(.55+tw*1.1 if not only else 1.02-tw);t=g.choice(len(ar),n,p=pr/pr.sum());a=g.random((n,2));f=a.sum(1)>1;a[f]=1-a[f];w=np.c_[1-a.sum(1),a];p=(S_['P'][t]*w[...,None]).sum(1)
    if edge:
        q=p-C0;u=q/np.linalg.norm(q,axis=1,keepdims=True);k=(u[:,2]>.30)&(u[:,1]<.84);p=p[k];n=len(p)
    q=p-C0;r=np.linalg.norm(q,axis=1);u=q/r[:,None];L=length(u)*Lk*g.uniform(.8,1.12,n);SG=13;K=[p-(q/r[:,None])*.002];r0=look_(RS,u);cl=np.sin(p[:,0]*42+p[:,1]*25)*1.5+np.sin(p[:,2]*38+p[:,1]*30+1.7)*1.5+g.normal(0,.22,n);lm=lam*g.uniform(.82,1.12,n);tp=top_(u);fan=g.normal(0,.05,n)+(1-tp)*g.normal(0,.22,n);uu=u.copy();h0=np.maximum(r-r0,-.004);trk=[uu.copy()];ft=[]
    lift=ss(.45,.8,u[:,2])*tp*.5*ss(.02,-.1,u[:,0]-pw(u))
    for s in range(1,SG+1):
        tt=s/SG;ds=L/SG;F_=field(uu);F_=F_-(F_*uu).sum(1,keepdims=True)*uu;F_=norm(F_);ft.append(F_.copy());side=np.cross(uu,F_);wave=(.13*tp*np.sin(2*np.pi*(tt*L/.062)+cl)*ss(.05,.4,np.full(n,tt)))+fan;F_=norm(F_+side*wave[:,None])
        # the first part goes into standing up, the rest runs along
        up=np.clip(1-tt*2.6,0,1)*(.25+.60*lift);uu=norm(uu+F_*(ds*(1-up)/(look_(RS,uu)+.02))[:,None]);Hh=vol(uu)*lm;rise=ss(0,.42-.10*tp,np.full(n,tt));droop=.22*ss(.7,1.,np.full(n,tt))*ss(.0,-.4,uu[:,1])*-1
        wob=.0005*tp*np.sin(2*np.pi*(tt*L/.055)+cl*1.3+1)*ss(.2,.6,np.full(n,tt));hh=h0*(1-rise)+Hh*rise+wob;hh=np.maximum(hh,.0012+.0008*lam*4);tipin=ss(.72,1.,np.full(n,tt))*Hh*.28;K.append(C0+uu*(look_(RS,uu)+hh-tipin)[:,None]);trk.append(uu.copy())
    K=np.stack(K,1);Ud=np.stack(trk,1)
    T_=np.gradient(K,axis=1);T_=norm(T_);W=norm(np.cross(Ud,T_));roll=g.normal(0,.17,n)[:,None,None];Nn=norm(np.cross(T_,W));W=W*np.cos(roll)+Nn*np.sin(roll);prof=np.interp(np.linspace(0,1,SG+1),[0,.07,.22,.6,1],[.22,.6,1,.92,.2])[None,:,None];wd=(wid*(.42+.58*tp)*g.uniform(.75,1.2,n))[:,None,None]*prof
    nr=norm(.75*Ud+.35*np.cross(T_,W)*np.sign((np.cross(T_,W)*Ud).sum(-1,keepdims=True)));cur=.18*wd*0
    st=g.integers(0,6,n);rd=g.random(n);P_=np.stack([K-W*wd/2,K+Ud*wd*.16,K+W*wd/2],2);N_=np.stack([norm(nr-W*.55),nr,norm(nr+W*.55)],2);v=np.linspace(0,1,SG+1);uvv=np.zeros(P_.shape[:3]+(2,));uvv[...,1]=v[None,:,None]
    for c in range(3):uvv[:,:,c,0]=((st+.03+.47*c)/6)[:,None]
    ft=np.stack([ft[0]]+ft,1);T3=np.repeat(norm(T_*.55+ft*.6)[:,:,None],3,2);ix=[]
    for s in range(SG):
        for c in range(2):a_=s*3+c;ix+=[(a_,a_+3,a_+1),(a_+1,a_+3,a_+4)]
    ix=np.array(ix);m=(SG+1)*3;I=(np.arange(n)[:,None,None]*m+ix[None]).reshape(n,-1)
    return dict(p=P_.reshape(n,m,3),n=N_.reshape(n,m,3),t=T3.reshape(n,m,3),uv=uvv.reshape(n,m,2),r=np.repeat(rd[:,None],m,1),v=np.repeat(np.tile(v[:,None],(1,3)).reshape(1,-1),n,0),lam=np.full((n,m),lam),ix=ix,m=m)
sets=[grow(420,.45,.016,1),grow(520,.70,.014,2),grow(700,.92,.012,3),grow(260,1.04,.007,4),grow(420,.72,.008,5,True,.95),grow(420,.98,.006,6,True),grow(1700,.95,.0095,8,False,1.,True),grow(800,.6,.0095,9,False,1.,True)]
allp={k:np.concatenate([s[k] for s in sets]) for k in('p','n','t','uv','r','v','lam')};n=len(allp['p']);od=rng.permutation(n);m=sets[0]['m'];I=(np.arange(n)[:,None,None]*m+sets[0]['ix'][None]).reshape(-1)
allp={k:v[od] for k,v in allp.items()};fl=lambda k,d:allp[k].reshape(-1,d);print('locks',n,'tris',len(I)//3)
i8=lambda a:put(np.round(np.clip(a,-1,1)*127).astype('i1'))
PM=allp['p'].reshape(-1,3);b0,b1=PM.min(0),PM.max(0);q16=lambda a:put(np.c_[np.round(a*65535),np.zeros(len(a))].astype('<u2'))
hairpart=dict(p=q16((PM-b0)/(b1-b0)),b0=b0.round(6).tolist(),b1=(b1-b0).round(6).tolist(),n=i8(np.c_[fl('n',3),fl('r',1)]),t=i8(np.c_[fl('t',3),fl('lam',1)/1.2]),uv=put(np.round(np.clip(fl('uv',2),0,1)*65535).astype('<u2')),m=int(m),ix=[int(v) for v in sets[0]['ix'].ravel()],per=int(sets[0]['ix'].size),n_=n)
# an inner dark mass so no scalp shows between locks
cap={k:v.copy() for k,v in S_.items()};X_=cap['P'].reshape(-1,3);ec=Counter() if 'Counter' in globals() else __import__('collections').Counter();_,iv=np.unique(np.round(X_*15000).astype(int),axis=0,return_inverse=True);iv=iv.ravel().reshape(-1,3)
for t in iv:
    for a_,b_ in((0,1),(1,2),(2,0)):ec[tuple(sorted((t[a_],t[b_])))]+=1
ed_=np.zeros(iv.max()+1)
for (a_,b_),c in ec.items():
    if c==1:ed_[a_]=ed_[b_]=1
dist=np.where(ed_>0,0,9.);  # rings in from the edge
for it in range(4):
    for (a_,b_) in ec:dist[a_]=min(dist[a_],dist[b_]+1);dist[b_]=min(dist[b_],dist[a_]+1)
k_=np.clip(dist/3.,0,1)[iv].reshape(-1);q=X_-C0;u=norm(q);cap['P']=(X_+u*(vol(u)*.52*k_)[:,None]).reshape(-1,3,3);cap['N']=smoothN(dict(P=cap['P'],N=u.reshape(-1,3,3)));cap['U']=np.stack([cap['U'][...,0],1-cap['U'][...,1]],-1)
# strands: six locks side by side, fine hairs that end at different places. red: how solid, green: light and dark hairs, blue: depth
Wt,Ht=1536,1024;g=np.random.default_rng(3);A=np.zeros((Ht,Wt));Gc=np.zeros((Ht,Wt));V_,X__=np.mgrid[0:Ht,0:256].astype(float);V_/=Ht;e0=(X__-128)/122
def n1(n,seed):  # smooth noise across the lock, n lumps wide, drifting slowly along it
    r=np.random.default_rng(seed);k=r.random((5,n+2));q=np.clip((X__/256+.035*np.sin(V_*5+seed))*n,0,n-.001);i=q.astype(int);f=q-i;f=f*f*(3-2*f);w=V_*3.999;j=w.astype(int);h=w-j;return (k[j,i]*(1-f)+k[j,i+1]*f)*(1-h)+(k[j+1,i]*(1-f)+k[j+1,i+1]*f)*h
for s in range(6):
    a1,a2,a3,a4=n1(6,s*9+1),n1(24,s*9+2),n1(64,s*9+3),n1(125,s*9+4);g_=.20*a1+.34*a2+.28*a3+.20*a4;g_=(g_-g_.mean())/g_.std()*.22+.5
    ends=.60+.62*(.45*n1(9,s*9+5)[:1]+.35*n1(30,s*9+6)[:1]+.20*n1(110,s*9+7)[:1]);ends=ends*(1-.40*np.abs(e0[:1])**2.2);al=np.clip((ends-V_)/.035+.5,0,1);gap=np.clip((.55*n1(26,s*9+8)+.45*n1(90,s*9+3))-.0,0,1);thin=np.clip((V_-.35)/.65,0,1)*.42+.34*np.clip((np.abs(e0)-.6)/.4,0,1);al*=np.clip((gap-thin)/.06+.5,0,1);al*=(np.abs(e0)<.985)
    A[:,s*256:s*256+256]=al;Gc[:,s*256:s*256+256]=np.clip(g_,0,1)
Image.fromarray((np.clip(np.dstack([A,Gc,A*0]),0,1)*255).astype('u1')).save(OUT+'hero_hair.webp',quality=92,method=6)
