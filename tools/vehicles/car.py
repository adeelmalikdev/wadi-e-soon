# A small square-cut 800 cc hatchback of the kind seen everywhere in Punjab. Own design, no badge. +z forward, +x its left, +y up.
import sys;from cs import *
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
FA,RA,R=1.12,-1.08,.262
topz=[-1.62,-1.3,.0,.70,.80,1.35,1.50,1.60];topy=[.862,.882,.888,.880,.866,.800,.774,.742]
def lower(P):
    x,y,z=P.T.copy();t=(y-.22)/.66;T=np.interp(z,topz,topy);B=.22+.05*ss(1.25,1.6,z)+.06*ss(-1.25,-1.6,z)
    Y=B+t*(T-B);ax=np.abs(x)/.7
    Y+=ss(.8,1,t)*(.014*(1-ax**2)+.007*(1-ss(.40,.45,np.abs(x)))*ss(.76,.95,z))      # crowned bonnet with a raised middle
    w=1-.055*ss(.9,1.6,z)**1.5-.05*ss(-1.0,-1.6,z)**1.5-.030*ss(.64,.9,Y)-.03*ss(.45,.22,Y)+.0
    X=x*w;X+=np.sign(x)*ax**4*(.006*ss(.700,.708,Y)*0-.007*ss(.672,.684,Y)+.0035*ss(.505,.497,Y))
    Z=z.copy();f=ss(1.2,1.6,z);Z-=f*(.045*ax**2+.05*ss(.55,.9,t)+.02*ss(.5,.0,t));r=ss(-1.2,-1.6,z);Z+=r*(.03*ax**2+.02*ss(.6,1,t)+.03*ss(.5,.0,t));return np.stack([X,Y,Z],1)
def upper(P):
    x,y,z=P.T.copy();t=np.clip((y-.80)/.61,0,1.02);h=(y-.86)/.55
    zf=.765-.700*h-.02*h*h;zr=-1.535+.165*h+.03*h**3;c=(z+1.5)/2.2;ax=np.abs(x)/.66
    Z=zr+c*(zf-zr);Z-=ss(.6,1,c)*.055*ax**2;Z+=ss(.35,0,c)*.04*ax**2
    w=.668-.078*h-.016*h*h-.02*ss(.35,0,c)-.012*ss(.75,1,c);X=x/.66*w
    Y=y+ss(.85,1,t)*(.020*(1-ax**2)-.020*(2*c-1)**2*1.0-.012*ss(.55,1,c));return np.stack([X,Y,Z],1)
_c={}
def L(o):
    k=('L',o)
    if k not in _c:
        V,F=rbox((.70-o,.33-o,1.60-o),.055-o*.6,(10,10,26),3,((.40,-.40,.425,-.425,.45,-.45),(.11,.122,.134,.15,.162,-.055,-.05,-.043,-.06),(.76,.80,.84)));V[:,1]+=.55;_c[k]=(lower(V),F)
    V,F=_c[k];return solid(V,F,1 if o<=.016 else 2)
def U(o):
    k=('U',o)
    if k not in _c:
        V,F=rbox((.66-o,.305-o,1.10-o),.055-o*.6,(10,7,16),3);V[:,1]+=1.105;V[:,2]-=.4;_c[k]=(upper(V),F)
    V,F=_c[k];return solid(V,F,1 if o<=.016 else 2)
S=lambda o:L(o)+U(o)
B=Bag();T=.024
shell=S(0)-S(T)
# --- outlines, as (z,y) from the side ---
fd=[(.625,.300),(.655,.60),(.625,.872),(.075,1.328),(.02,1.345),(-.360,1.352),(-.360,.300)]
rd=[(-.370,.300),(-.370,1.352),(-.98,1.343),(-1.055,1.30),(-1.105,.90),(-1.075,.72),(-.965,.655),(-.835,.545),(-.745,.42),(-.715,.300)]
fw=[(.505,.915),(.045,1.292),(-.312,1.303),(-.312,.915)];rw=[(-.418,.915),(-.418,1.303),(-.985,1.292),(-1.035,.915)]
G=.0022
def side(c,s,lo=.25):return prism(c,'x',-1,-lo) if s<0 else prism(c,'x',lo,1)
arch=lambda z,r:solid(*lathe([(-1,.001),(1,.001),(1,r),(-1,r)],48),smooth=False).translate((0,R+.012,z))
body=shell
for z in(FA,RA):   # turned lip round each arch
    lip=(S(-.007)-S(.012))^(arch(z,.340)-arch(z,.316))^box((-1,.26,-2),(1,1,2));body=body+lip
for z in(FA,RA):body=body-(arch(z,.316)-box((-.40,-1,-3),(.40,2,3)))
SIMP=1
floor=box((-.6,.22,-1.5),(.6,.245,1.45))
doors={}
for s in(-1,1):
    for n,d,w in(('f',fd,fw),('r',rd,rw)):
        c=poly(d,.035);p=side(c.offset(-G,J.Round),s);D=(shell^p)
        q=poly(w,.03);wp=side(q,s);D=D-wp
        doors[n+str(s)]=D;body=body-side(c.offset(G,J.Round),s)
        # rubber round the glass, then the pane itself
        rub=(S(-.0035)-S(.016))^side(q.offset(.007,J.Round)-q.offset(-.013,J.Round),s);pane=(S(.010)-S(.0135))^side(q.offset(-.004,J.Round),s)
        key='door' if (n=='f' and s<0) else ''
        B.man(key+'trim',rub,'#0b0c0d');B.man(key+'glass',pane,'#ffffff')
        if n=='r':  # upright bar of the rear window
            B.man('trim',(S(-.002)-S(.02))^side(poly([(-.862,.91),(-.862,1.31),(-.845,1.31),(-.845,.91)]),s),'#0b0c0d')
# --- bonnet, hatch, screens ---
bon=poly([(-.60,.800),(.60,.800),(.585,1.30),(.560,1.536),(-.560,1.536),(-.585,1.30)],.02)
gr=lambda c,g=G:c.offset(g,J.Round)-c.offset(-g,J.Round)
body=body-(prism(gr(bon),'y',.70,1.0)-U(-.03))
hat=poly([(-.535,.545),(.535,.545),(.560,.85),(.500,1.352),(-.500,1.352),(-.560,.85)],.04)
body=body-prism(gr(hat),'z',-1.75,-1.2)
ws=poly([(-.600,.905),(.600,.905),(.520,1.335),(-.520,1.335)],.05);hg=poly([(-.500,.935),(.500,.935),(.445,1.292),(-.445,1.292)],.05)
for c,lo,hi in((ws,0,.9),(hg,-1.8,-1.0)):
    P=lambda q:prism(q,'z',lo,hi)
    body=body-P(c);B.man('trim',(S(-.004)-S(.016))^P(c.offset(.009,J.Round)-c.offset(-.016,J.Round))^box((-1,.89,-2),(1,2,2)),'#0b0c0d');B.man('glass',(S(.009)-S(.0135))^P(c.offset(-.004,J.Round)),'#ffffff')
# front: dark recess with lamps and grille; rear: lamps
fr=poly([(-.70,.500),(.70,.500),(.70,.690),(-.70,.690)],.012);rec=prism(fr,'z',1.452,1.8)
body=body-(rec^(S(-.05)-S(.05)))
hs=CS()
for s in(-1,1):hs=hs+poly([(min(s*.355,s*.585),.516),(max(s*.355,s*.585),.516),(max(s*.355,s*.585),.676),(min(s*.355,s*.585),.676)],.016)
B.man('trim',(S(.050)-S(.054))^prism(fr.offset(.004)-hs,'z',1.440,1.8),'#0c0d0e')
for i in range(6):   # grille bars
    y=.522+i*.0292;B.man('trim',(L(.004)-L(.032))^prism(poly([(-.330,y),(.330,y),(.330,y+.0135),(-.330,y+.0135)]),'z',1.3,1.8),'#17191b')
for x in(-.17,.0,.17):B.man('trim',(L(.012)-L(.036))^box((x-.004,.505,1.3),(x+.004,.69,1.8)),'#17191b')
B.man('trim',(L(-.004)-L(.03))^prism(fr-poly([(-.692,.508),(.692,.508),(.692,.682),(-.692,.682)],.01),'z',1.452,1.8),'#141618')
def flute(m,k,ax,amp):  # moulded ribs in a lens, as bent normals
    return (k,ax,amp)
for s in(-1,1):
    a,b=sorted((s*.350,s*.590));hl=poly([(a,.512),(b,.512),(b,.680),(a,.680)],.016);H=prism(hl,'z',1.2,1.8)
    B.man('trim',(L(.000)-L(.07))^prism(hl-hl.offset(-.007,J.Round),'z',1.3,1.8),'#17191b')
    B.man('lens',(L(.004)-L(.007))^prism(hl.offset(-.007,J.Round),'z',1.3,1.8),'#ffffff')
    # reflector bowl and bulb
    cx=s*.470;prof=[(1.476+5.2*r*r,r) for r in np.linspace(.004,.088,9)];V,F=lathe([(p[0],p[1]) for p in prof],40,False);V=np.stack([V[:,1]*1.40+cx,V[:,2]*.98+.596,V[:,0]],1);B.tri('bowl',(V,F[:,::-1]),'#f4f6f7',60);B.tri('mirror',(V-np.array([0,0,.002]),F),'#606468',60)
    V,F=rbox((.012,.012,.02),.008,(1,1,1),3);B.tri('bulb',(V+[cx,.596,1.492],F),'#fff6e0')
    a,b=sorted((s*.600,s*.72));ic=poly([(a,.512),(b,.512),(b,.680),(a,.680)],.01);I=prism(ic,'z',1.456,1.8)
    B.man('amber',(L(-.001)-L(.02))^I,'#f08a1c')
    a,b=sorted((s*.548,s*.72));tl=poly([(a,.560),(b,.560),(b,.838),(a,.838)],.014);Z=prism(tl,'z',-1.8,-1.455);body=body-Z
    B.man('trim',(S(-.003)-S(.03))^(Z-prism(tl.offset(-.005,J.Round),'z',-1.9,-1.3)),'#101112')
    for y0,y1,k,c in((.565,.685,'red','#c0120c'),(.689,.752,'amber','#ee7d18'),(.756,.833,'red','#c0120c')):
        a,b=sorted((s*.553,s*.72));q=prism(poly([(a,y0),(b,y0),(b,y1),(a,y1)]),'z',-1.8,-1.455);
        if y0<.6:
            m=s*.60;w1=box((min(s*.553,m),y0,-1.8),(max(s*.553,m),y0+.05,-1.4));B.man('white',(S(-.002)-S(.02))^w1^q,'#e8e8e4');q=q-w1
        B.man(k,(S(-.002)-S(.02))^q,c)
    B.man('trim',(S(.03)-S(.035))^prism(tl.offset(.003),'z',-1.8,-1.40),'#0d0d0e')
# bumpers: the body itself, a little larger, in black plastic
bz=lambda y0,y1:box((-1,y0,-2.2),(1,y1,2.2))
def band(o,y0,y1,z0,z1,i=.004):return (L(o)-L(i))^box((-1,y0,z0),(1,y1,z1))
for z0,z1 in((1.432,2),(-2,-1.392)):
    b=band(-.046,.300,.452,z0,z1)-band(-.06,.366,.384,z0,z1,-.036)+band(-.030,.262,.300,z0,z1);B.man('trim',b,'#1b1d1f',cut=('trim','#1b1d1f'))
body=body-box((-.24,.205,1.40),(.24,.300,1.9))
for s in(-1,1):
    a,b=sorted((s*.40,s*.56));B.man('amber',band(-.050,.322,.360,1.4,2,-.03)^box((a,0,0),(b,1,3)),'#e87f1a')
# rub strips on the sides, split at the shut lines
st=(L(-.013)-L(.004))^bz(.470,.514);cuts=[side(gr(poly(d,.035)),s) for s in(-1,1) for d in(fd,rd)]
for c in cuts:st=st-c
st=st-arch(FA,.341)-arch(RA,.341)-box((-1,.2,1.30),(1,1,3))-box((-1,.2,-3),(1,1,-1.27))-box((-.6,0,-3),(.6,2,3))
dp=side(poly(fd,.035),-1);B.man('doortrim',st^dp,'#1c1e20');B.man('trim',st-dp,'#1c1e20')
# rain gutters along the roof
B.man('paint',(U(-.0085)-U(.002))^box((-1,1.353,-1.36),(1,1.363,.02))^(box((-1,1,-2),(-.45,2,1))+box((.45,1,-2),(1,2,1))),'#ffffff')
B.man('paint',body,'#ffffff',inner=('itrim','#8d8676'))
for k,D in doors.items():
    q='door' if k=='f-1' else '';B.man(q+'paint',D,'#ffffff',inner=(q+'trim','#7c7466'))
# cowl, wipers, washer jets
B.man('trim',(L(-.003)-L(.02))^prism(poly([(-.60,.752),(.60,.752),(.60,.797),(-.60,.797)],.004),'y',.7,1.1),'#121314')
for i in range(26):B.man('trim',box((-.55+i*.0425,.868,.756),(-.525+i*.0425,.893,.793)),'#060607') if 0 else None
for x0,x1,z in((-.12,-.50,0),(.40,.02,0)):
    t=lambda x,h:(x,.86+h*.55+.012,.765-.70*h-.02*h*h+.02-.055*(x/.66)**2)
    p=[np.array(t(x0+(x1-x0)*q,.055+.02*q)) for q in(0,.35,.7,1)];V,F=tube(p,.0055,6,4);B.tri('trim',(V,F),'#0c0c0d');V,F=tube([np.array([x0+.03,.885,.775]),(p[0]+p[1])/2+[0,.012,.012],p[1]+[0,.006,.006]],[.007,.005,.004],6,4);B.tri('trim',(V,F),'#161718')
def rb(h,r,at,rot=(0,0,0),n=(1,1,1),c=2,f=None):
    V,F=rbox(h,min(r,*h),n,c)
    if f:V=f(V)
    for ax,a in enumerate(rot):
        if a:
            i,j=(ax+1)%3,(ax+2)%3;V=V.copy();p,q=V[:,i].copy(),V[:,j].copy();V[:,i]=p*np.cos(a)-q*np.sin(a);V[:,j]=p*np.sin(a)+q*np.cos(a)
    return V+np.array(at),F
# door handles: a dark cup with a flap; mirrors
xw=lambda y,z,s:s*np.abs(L(0).slice(0).bounds()[0]) if 0 else s*.683
for s in(-1,1):
    for z,q in((-.262,'door' if s<0 else ''),(-.985,'')):
        cup=(L(-.004)-L(.003))^side(poly([(z-.062,.768),(z+.062,.768),(z+.062,.806),(z-.062,.806)],.008),s);B.man(q+'trim',cup,'#101112')
        flap=(L(-.013)-L(-.004))^side(poly([(z-.050,.783),(z+.050,.783),(z+.050,.802),(z-.050,.802)],.004),s);B.man(q+'trim',flap,'#26282b')
    q='door' if s<0 else ''
    B.tri(q+'trim',rb((.078,.052,.034),.022,(s*.765,.965,.515),(0,-s*.12,0),(2,2,2),4,lambda V:V*np.array([1,1,1])*(1-.10*ss(0,.034,V[:,2])[:,None])),'#141517')
    V,F=rb((.066,.041,.001),.001,(s*.763,.965,.4795),(0,-s*.12,0));B.tri(q+'mirror',(V,F),'#dfe5e8');V,F=tube([(s*.63,.925,.505),(s*.675,.930,.515),(s*.71,.950,.518)],[.022,.016,.018],8,3);B.tri(q+'trim',(V,F),'#141517')
c=(L(-.0025)-L(.002))^side(poly([(-1.30,.70),(-1.30,.80),(-1.42,.80),(-1.42,.70)],.02),1);B.man('paint',c,'#e9e9e9')
v=(U(-.004)-U(.004))
for s in(-1,1):
    for i in range(5):B.man('trim',v^side(poly([(-1.20+i*.026,.945),(-1.187+i*.026,.945),(-1.196+i*.022,1.09),(-1.209+i*.022,1.09)]),s),'#101112')
# number plates
B.tri('trim',rb((.22,.055,.004),.003,(0,.376,1.655-.012)),'#111214')
B.tri('trim',rb((.10,.012,.018),.006,(0,.735,-1.615)),'#101112');B.tri('trim',rb((.045,.014,.010),.006,(0,.79,-1.606)),'#101112')
V,F=tube([(-.36,.215,-1.2),(-.38,.21,-1.45),(-.385,.205,-1.63)],.019,14,4);B.tri('steel',(V,F),'#6b6660')
V,F=tube([(.42,1.392,-.02),(.44,1.50,-.10),(.47,1.80,-.36)],[.006,.0028,.0018],6,3);B.tri('trim',(V,F),'#161616')
# --- inside ---
B.man('itrim',floor,'#1a1a1b');B.man('itrim',box((-.60,.245,.60),(.60,.80,.62)),'#151515');B.tri('itrim',rb((.60,.02,.28),.015,(0,.62,-1.26)),'#26241f')
fab='#5d564b';fab2='#6f675a'
def seat(x,z,w,back=.31,y=.33):
    B.tri('cloth',rb((w,.075,.24),.045,(x,y+.09,z),(-.10,0,0),(5,2,5),3,lambda V:V+np.stack([0*V[:,0],-.022*ss(.075,0,V[:,1]-0)*0+.018*np.exp(-((np.abs(V[:,0])-w*.82)/.03)**2)*(V[:,1]>0)-.006*np.cos(V[:,2]*52)**8*(V[:,1]>.03)*(np.abs(V[:,0])<w*.7),0*V[:,0]],1)),fab)
    B.tri('cloth',rb((w*.96,back,.065),.045,(x,y+.15+back*.93,z-.285),(-.20,0,0),(5,6,2),3,lambda V:V*np.stack([1-.12*ss(0,back,V[:,1]),1+0*V[:,0],1+0*V[:,0]],1)+np.stack([0*V[:,0],0*V[:,0],.02*np.exp(-((np.abs(V[:,0])-w*.8)/.03)**2)*(V[:,2]>0)],1)),fab)
    B.tri('itrim',rb((w*.9,.045,.20),.02,(x,y-.02,z)),'#141414')
for x in(-.325,.325):
    seat(x,-.21,.235);B.tri('cloth',rb((.125,.075,.04),.035,(x,1.075,-.625),(-.16,0,0),(3,2,1),4),fab2)
    for d in(-.05,.05):V,F=tube([(x+d,.94,-.588),(x+d,1.03,-.612)],.006,6,1);B.tri('steel',(V,F),'#9a9a98')
seat(0,-.93,.56,.27,.32)
dash=lambda V:V+np.stack([0*V[:,0],-.03*ss(0,.16,V[:,2]),-.03*(V[:,0]/.6)**2],1)
B.tri('itrim',rb((.585,.085,.17),.035,(0,.80,.50),(0,0,0),(8,3,5),4,dash),'#232426');B.tri('itrim',rb((.56,.09,.10),.03,(0,.66,.47),(0,0,0),(4,2,2),3),'#1c1d1f')
B.tri('itrim',rb((.165,.055,.085),.03,(-.325,.885,.42),(0,0,0),(3,2,3),4),'#1a1b1d')
for x,r in((-.375,.043),(-.275,.043)):
    V,F=lathe([(0,.001),(.003,.001),(.003,r),(0,r)],28);V=V[:,[1,2,0]]*[1,1,-1]+[x,.890,.337];B.tri('itrim',(V,F[:,::-1]),'#050505')
    V,F=lathe([(0,r*.9),(.004,r*.9),(.004,r),(0,r)],28);V=V[:,[1,2,0]]*[1,1,-1]+[x,.890,.334];B.tri('itrim',(V,F[:,::-1]),'#8a8d90')
    V,F=tube([(x,.89,.331),(x+.02,.89+r*.62,.331)],.0014,4,1);B.tri('itrim',(V,F),'#e8e4da')
for x in(-.5,-.12,.0,.5):B.tri('itrim',rb((.045,.026,.004),.004,(x,.80,.332)),'#070707')
B.tri('itrim',rb((.09,.028,.006),.004,(-.03,.70,.366)),'#0a0a0b');B.tri('itrim',rb((.16,.002,.005),.002,(.31,.74,.366)),'#050505')
V,F=tube([(-.0,.30,.12),(-.0,.42,.10),(.0,.53,.06)],.007,8,3);B.tri('steel',(V,F),'#77797c');B.tri('itrim',rb((.022,.026,.022),.018,(0,.545,.055),(0,0,0),(1,1,1),4),'#0c0c0d');B.tri('itrim',rb((.05,.05,.09),.03,(0,.28,.12)),'#151515');V,F=tube([(0,.30,-.32),(0,.39,-.12)],.011,8,1);B.tri('itrim',(V,F),'#17181a')
V,F=tube([(-.325,.70,.44),(-.325,.80,.24)],.022,10,1);B.tri('itrim',(V,F),'#17181a')
for x in(-.44,-.34,-.23):B.tri('itrim',rb((.022,.03,.006),.005,(x,.40,.46),(-.4,0,0)),'#1a1a1a')
B.tri('itrim',rb((.115,.030,.012),.010,(0,1.275,.055),(.2,0,0),(2,1,1),3),'#101112');B.tri('mirror',rb((.108,.025,.001),.001,(0,1.273,.0425),(.2,0,0)),'#d5dcdf')
for x in(-.31,.31):B.tri('itrim',rb((.19,.058,.006),.006,(x,1.306,.018),(.30,0,0)),'#a39c8c')
for s,z,q in((-1,.12,'door'),(1,.12,''),(-1,-.68,''),(1,-.68,'')):
    B.tri(q+'trim',rb((.014,.23,.31 if z>0 else .25),.012,(s*.652,.60,z)),'#4c463c');B.tri(q+'trim',rb((.035,.018,.12),.014,(s*.625,.70,z-.08)),'#1b1c1e');V,F=tube([(s*.63,.60,z+.16),(s*.60,.605,z+.16),(s*.597,.63,z+.12)],.007,6,2);B.tri(q+'trim',(V,F),'#202224')
# wheel houses and the dark underside
for z in(FA,RA):
    for s in(-1,1):
        w=(arch(z,.330)-arch(z,.3175))^(box((.40,.24,-3),(.675,1,3)) if s>0 else box((-.675,.24,-3),(-.40,1,3)))^box((-1,0,-1.56),(1,.80,1.54));B.man('trim',w,'#0b0b0c')
        B.man('trim',arch(z,.33)^box((.40,.24,-1.56),(.405,.80,1.54)) if s>0 else arch(z,.33)^box((-.405,.24,-1.56),(-.40,.80,1.54)),'#0b0b0c')
V,F=tube([(-.62,.255,RA),(.62,.255,RA)],.03,10,1);B.tri('trim',(V,F),'#141414');V,F=tube([(-.6,.24,FA),(.6,.24,FA)],.018,8,1);B.tri('trim',(V,F),'#141414')
# --- wheel, outer face towards +x ---
W=Bag();w=.145;h=w/2;rr=.178
ty=[(-h*.86,rr),(-h*.98,rr+.012),(-h*1.0,.222),(-h*.93,.243),(-h*.80,.2545),(-h*.62,.2592),(-h*.60,.2535),(-h*.52,.2535),(-h*.50,.2605),(-h*.10,.262),(-h*.08,.2555),(h*.08,.2555),(h*.10,.262),(h*.50,.2605),(h*.52,.2535),(h*.60,.2535),(h*.62,.2592),(h*.80,.2545),(h*.93,.243),(h*.985,.232),(h*1.012,.230),(h*1.012,.226),(h*1.0,.222),(h*.985,.204),(h*1.004,.202),(h*1.004,.199),(h*.98,.196),(h*.98,rr+.012),(h*.86,rr)]
tm=solid(*lathe(ty,44),smooth=False);sl=[]
for i in range(40 if K==1 else 1):   # sipes across the shoulders
    a=i/40*2*np.pi
    for s in(-1,1):sl.append(M.cube((h*.40,.0045,.011),True).translate((s*h*.80,0,.2585)).rotate((np.degrees(a)+(3 if s>0 else 0),0,0)))
W.man('trim',tm-M.batch_boolean(sl,m3.OpType.Add),'#1a1a1b',deg=32)
bar=[(-h*.86,rr+.006),(-h*.90,rr),(-h*.6,.165),(-h*.2,.160),(h*.5,.162),(h*.72,.168),(h*.90,rr+.001),(h*.93,rr+.007),(h*.86,rr+.007),(h*.70,.174),(h*.4,.168),(-h*.2,.166),(-h*.6,.170),(-h*.80,rr+.006)];W.tri('steel',lathe(bar,36),'#b4b7b8',50)
dish=[(h*.30,.161),(h*.36,.150),(h*.62,.132),(h*.66,.118),(h*.52,.098),(h*.40,.085),(h*.44,.062),(h*.60,.050),(h*.60,.001),(h*.52,.001),(h*.52,.047),(h*.36,.060),(h*.32,.086),(h*.44,.100),(h*.58,.118),(h*.54,.130),(h*.28,.148),(h*.22,.161)]
dm=solid(*lathe(dish,40),smooth=False);ho=[]
for i in range(10):ho.append(poly([(-.0125,-.011),(.0125,-.011),(.0145,.011),(-.0145,.011)],.007).extrude(.2).transform(np.array([[0,0,1,-.02],[1,0,0,0],[0,1,0,.124]],float)).rotate((i*36,0,0)))
W.man('steel',dm-M.batch_boolean(ho,m3.OpType.Add),'#b4b7b8',deg=40)
W.tri('steel',lathe([(h*.58,.001),(h*.98,.001),(h*1.0,.012),(h*.96,.026),(h*.80,.032),(h*.58,.033)],32),'#8f9294')
for i in range(4):
    a=i*np.pi/2+.4;W.tri('steel',rb((.009,.0085,.0085),.003,(h*.58,.047*np.cos(a),.047*np.sin(a))),'#8d8f90')
V,F=tube([(h*.5,.150*np.cos(1),.150*np.sin(1)),(h*.85,.150*np.cos(1),.150*np.sin(1))],.004,6,1);W.tri('trim',(V,F),'#0a0a0a')
W.tri('trim',lathe([(-h*.7,.03),(h*.1,.03),(h*.1,.10),(-h*.7,.10)],24),'#3a3532')
if __name__=='__main__':
    g=B.out();occlude(g,36,.55,.22,('glass','lens','bulb'));[g.__setitem__(k,(g[k][0],g[k][1],g[k][2]**.45)) for k in('paint','doorpaint')];wg=W.out();occlude(wg,30,.12,.35)
    json.dump({'body':pack(g),'wheel':pack(wg)},open('car.json' if K==1 else 'carl.json','w'));import os;print(0)
