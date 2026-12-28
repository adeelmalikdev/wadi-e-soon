from mathutils import Euler,Vector
S2T={'Hips':'Pelvis','LowerBack':'Spine','Spine':'Spine1','Spine1':'Spine2','Neck1':'Neck','Head':'Head'}
for s,l in(('L ','Left'),('R ','Right')):S2T.update({l+'Shoulder':s+'Clavicle',l+'Arm':s+'UpperArm',l+'ForeArm':s+'Forearm',l+'Hand':s+'Hand',l+'UpLeg':s+'Thigh',l+'Leg':s+'Calf',l+'Foot':s+'Foot',l+'ToeBase':s+'Toe0'})
def bvh(f):
    L=open(f).read().split('\n');J=[];st=[];i=0;ch=0
    while not L[i].startswith('MOTION'):
        w=L[i].split();i+=1
        if not w:continue
        if w[0] in('ROOT','JOINT'):J.append(dict(n=w[1],p=st[-1] if st else -1,off=None));cur=len(J)-1
        elif w[0]=='End':cur=None
        elif w[0]=='{':st.append(cur)
        elif w[0]=='}':st.pop()
        elif w[0]=='OFFSET' and st[-1] is not None:J[st[-1]]['off']=np.array(list(map(float,w[1:4])))
        elif w[0]=='OFFSET':J[st[-2]]['end']=np.array(list(map(float,w[1:4])))
        elif w[0]=='CHANNELS':J[st[-1]]['c']=(ch,int(w[1]));ch+=int(w[1])
    return J,np.array([list(map(float,l.split())) for l in L[i+3:] if l.strip()]),float(L[i+2].split()[-1])
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def mini(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
def bind(ch):
    M=[]
    for i,b in enumerate(man['chars'][ch]['skel']):
        L=np.eye(4);L[:3,:3]=np.array(Quaternion((b[6],b[3],b[4],b[5])).to_matrix());L[:3,3]=b[:3];M.append(L if PAR[i]<0 else M[PAR[i]]@L)
    return M
def cmu(name,f,t0,up,dn,t1,step,travel):   # frames: start, feet leave, feet land, end
    J,D,ft=bvh(f);nm={j['n']:i for i,j in enumerate(J)};D=D[t0:t1+1];BM=bind('man');kids={}
    for i,p in enumerate(PAR):kids.setdefault(p,i) if i not in(6,15) else None
    A={}
    for s,t in S2T.items():
        i=IX[t]
        if t[:2] in('L ','R ') and 'Toe' not in t and 'Clav' not in t:
            c=i+1;sd=[k for k,j in enumerate(J) if j['p']==nm[s]]
            if t.endswith('Hand'):A[i]=A[i-1];continue
            a=BM[c][:3,3]-BM[i][:3,3];b=J[sd[0]]['off']
            if np.linalg.norm(b)<1e-6:b=J[[k for k,j in enumerate(J) if j['p']==sd[0]][0]]['off']
            A[i]=mini(a,b)
        else:A[i]=np.eye(3)
    for s in('L ','R '):A[IX[s+'Toe0']]=A[IX[s+'Foot']]
    def world(fr):
        Rw=[];X=[]
        for j in J:
            c,k=j['c'];o=c+(3 if k==6 else 0);a=np.radians(fr[o:o+3]);r=rz(a[0])@ry(a[1])@rx(a[2]);p=j['p']
            if p is None or p<0:Rw.append(r);X.append(fr[c:c+3])
            else:Rw.append(Rw[p]@r);X.append(X[p]+Rw[p]@j['off'])
        return Rw,np.array(X)
    Rw0,X0=world(D[0]);RwE,XE=world(D[-1]);hd=XE[0]-X0[0] if travel else Rw0[0]@np.array([0,0,1]);yaw=np.arctan2(hd[0],hd[2]);U=ry(-yaw)
    leg=np.linalg.norm(BM[11][:3,3]-BM[12][:3,3])+np.linalg.norm(BM[12][:3,3]-BM[13][:3,3]);sl=np.linalg.norm(J[nm['LeftLeg']]['off'])+np.linalg.norm(J[nm['LeftFoot']]['off']);k=leg/sl;Q=[];P=[];fl=1e9
    WS=[world(d) for d in D];fl=min(min(x[nm['LeftToeBase']][1],x[nm['RightToeBase']][1]) for _,x in WS);bt=min(BM[14][1,3],BM[23][1,3])
    for n,(Rw,X) in enumerate(WS):
        M=[None]*24
        for s,t in S2T.items():i=IX[t];M[i]=U@Rw[nm[s]]@A[i]@BM[i][:3,:3]
        for i in(10,19):M[i]=M[i-1]@BM[i-1][:3,:3].T@BM[i][:3,:3]
        q=[]
        for i in range(24):m=np.eye(4);m[:3,:3]=M[i] if PAR[i]<0 else M[PAR[i]].T@M[i];q.append(quat(m))
        Q.append(q);p=U@(X[0]*[1,1,1]);y=(X[0][1]-fl)*k+bt;t=n;
        if up-t0<t<dn-t0:y-=9.81/2*(t-(up-t0))*ft*((dn-t0)-t)*ft
        P.append([0,y,0])
    Q=cont(np.array(Q))[::step];P=np.array(P)[::step];n=len(Q)
    print(name,n,'up',(up-t0)/(t1-t0),'dn',(dn-t0)/(t1-t0),'pelvis',P[:,1].min().round(2),P[:,1].max().round(2),'air s',(dn-up)*ft)
    store(name,Q,P,1/(ft*step),False,0,dict(up=(up-t0)/(t1-t0),dn=(dn-t0)/(t1-t0)))
Z='src/bvh/'
cmu('jump',Z+'16_01.bvh',92,122,184,236,4,False)
cmu('leap',Z+'127_27.bvh',42,66,130,170,3,True)
