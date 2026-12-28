import sys;sys.path.insert(0,'tools/character/face')
from skin import *
im=np.nan_to_num(im);R_='src/microsoft-rocketbox/Assets/Avatars/Professions/Business_Male_06/Textures/m025_head_';OUT='game/data/people/'
ld=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
bl=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
SZ=2048;k=SZ/900;vy,vx=np.mgrid[0:SZ,0:SZ]/k
c0=lin(ld(R_+'color.tga'));mx=c0.max(2);mn=c0.min(2);sat=(mx-mn)/(mx+1e-3);lu=c0@lw
low_=(vy>509+vx*.42)&(vx<330)
earz=np.minimum(((vx-213)/43)**2+((vy-322)/66)**2,((vx-688)/43)**2+((vy-322)/66)**2)<1
hair=bl(((bl(lu,2.2)<.19)&(vy<400)&~earz&~low_&((vx<322)|(vx>578)|(vy<135))).astype(np.float32),3)*np.clip((.40-lu)/.12,0,1)
cheek=c0[int(300*k):int(330*k),int(300*k):int(340*k)].reshape(-1,3).mean(0);ct=cheek/(cheek@lw);wt2=WANT/(WANT@lw)
tn=c0/(lu[...,None]+1e-4);tn=np.clip(tn*(wt2/ct),.2,2.4)*.55+wt2*.45;tn/=(tn@lw)[...,None]
nk=np.clip((vy-400)/70,0,1);v=bl(np.where(low_|(hair>.3),cheek@lw,lu),40);Ls=lu*(1-.75*nk)+.75*nk*(cheek@lw)*np.clip(lu/(v+1e-3),.7,1.3)
base=Ls[...,None]*tn*((WANT@lw)/(cheek@lw))*.96
hc=(np.clip(lu,.004,.055)*.36)[...,None]*np.array([1.14,.98,.84]);base=base*(1-hair[...,None])+hc*hair[...,None]
mouth=low_&(vx<195);base=np.where(mouth[...,None],np.array([.030,.011,.009])*(.6+lu[...,None]),base)
# --- the photo, laid on by projection
uv=h['U'].copy();uv[...,1]=1-uv[...,1];Suv=np.dstack([uv[...,0]*SZ,uv[...,1]*SZ,np.zeros(uv.shape[:2])]);Tu,Bu,_=raster(Suv,SZ,SZ);ok=(Tu>=0)&~eye[Tu]&~low_
Pu=(Q[Tu]*Bu[...,None]).sum(2);Nu=(N3[Tu]*Bu[...,None]).sum(2);Nu/=np.linalg.norm(Nu,axis=-1,keepdims=True)+1e-9
s=cam(Pu.reshape(-1,3)).reshape(SZ,SZ,3);col=samp(im,np.stack([s[...,0]/W,s[...,1]/H],-1)).astype(np.float32)
sk0=WANT/(WANT@lw);cl_=(col@lw)[...,None]+1e-6;tt=col/cl_;dk=ss(.055,.02,cl_)*(s[...,1]<470)[...,None];tt=(tt*.68+sk0*.32)*(1-dk)+np.array([1.14,.98,.84])*dk;col=(cl_*tt).astype(np.float32)
zi=np.where(on,z,9)[np.clip(s[...,1].astype(int),0,H-1),np.clip(s[...,0].astype(int),0,W-1)];vis=(s[...,2]<zi+.006)
view_=np.array(CAM)-Pu;view_/=np.linalg.norm(view_,axis=-1,keepdims=True)+1e-9;fc=(Nu*view_).sum(-1)
a=ss(.34,.62,fc)*ok*vis*ss(20,60,s[...,1])
# not the picture's background, collar, or anything below the jaw
jaw=ss(-.55,-.2,Nu[...,1])+0;a*=np.where(Pu[...,1]<e[1]-.105,jaw,1)*ss(e[1]-.150,e[1]-.132,Pu[...,1]);a*=ss(118,190,s[...,0])*ss(882,812,s[...,0])
ear=(vx>170)&(vx<250)|(vx>650)&(vx<730);a*=np.where(Pu[...,1]<e[1]-.112,ss(.042,.018,np.abs(Pu[...,0])),1);a=np.where(ear&(vy>255)&(vy<400),0,a);a=np.clip(bl(a,2.5)/(bl(ok.astype(np.float32),2.5)+1e-3),0,1)*(a>0);a=np.where(ok,a,0)
# his own hairline, for the scalp under the new hair
HX=[100,167,200,247,333,467,600,720,787,833,843,900];HY=[560,440,320,227,180,160,167,200,267,400,507,560]
sc=ss(6,-10,s[...,1]-np.interp(s[...,0],HX,HY))*ok*(Pu[...,2]>.0)*(1-hair)*~earz*(np.abs(Pu[...,0])<.074);base=base*(1-sc[...,None])+np.array([.0165,.0128,.0105])*sc[...,None];hair=np.maximum(hair,sc)
# light stubble carried round the jaw where the photo ends
rng=np.random.default_rng(4);ns=bl(rng.random((SZ,SZ)).astype(np.float32),.62);ns=(ns-ns.mean())/ns.std();st=np.zeros_like(ns)
for q in range(1,5):st=np.maximum(st,np.roll(ns,(q,q//3),(0,1))-q*.2)
st=np.clip((st-.9)/.9,0,1);jw=np.exp(-((Pu[...,1]-(e[1]-.100))/.022)**2)*ss(.02,.07,Pu[...,2])*(1-hair)*(Tu>=0)*~low_*(1-a);base=base*(1-(jw*(.10+.45*st))[...,None])
d=base*(1-a[...,None])+col*a[...,None]
# carry the colours a little past the edge of every island
fl=(Tu>=0)&~low_;dd=d*fl[...,None];ww=fl.astype(float)
for q in range(14):
    n2=sum(np.roll(ww,z_,(0,1)) for z_ in((0,1),(0,-1),(1,0),(-1,0)));d2=sum(np.roll(dd,z_,(0,1)) for z_ in((0,1),(0,-1),(1,0),(-1,0)));new=(ww==0)&(n2>0);dd[new]=(d2/np.maximum(n2,1e-9)[...,None])[new];ww[new]=1
d=np.where((ww>0)[...,None]&~low_[...,None],dd,d)
# eyes: nearly black-brown, no light baked in
ex,ey,er=237.1,839.3,16.;rr=np.hypot(vx-ex,vy-ey);an_=np.arctan2(vy-ey,vx-ex);fib=.5+.5*np.sin(an_*61+np.sin(an_*17)*3);fib=fib*.5+.25+.25*np.sin(an_*23+1)
E=c0*np.array([.60,.62,.62]);E=np.where((rr<17.5)[...,None],np.array([.33,.30,.28]),E);iris=np.array([.021,.0125,.0085])*(.55+.9*fib)[...,None]*(1+.7*np.exp(-((rr-9)/3.)**2))[...,None]
t=ss(er+.9,er-1.2,rr)[...,None];E=E*(1-t)+iris*t;t=(ss(er-3.4,er,rr)*(rr<er+1)*.7)[...,None];E*=1-t;t=ss(6.6,5.6,rr)[...,None];E=E*(1-t)+.003*t
eyeR=low_&(vx>=195);d=np.where(eyeR[...,None],E,d);d=np.nan_to_num(d)
Image.fromarray((np.clip(srgb(d),0,1)*255+.5).astype('u1')).save(OUT+'hero_head.jpg',quality=91,subsampling=0)
nh=ld(R_+'normal.tga');sp=ld(R_+'specular.tga')[...,1]
# fine relief from the photo itself: brows, lips, pores
g=np.log(np.clip(d@lw,.01,1));g=g-bl(np.clip((g+5)/5,0,1),6)*5+5;g=np.clip(g,-.5,.5)*a;gx=np.roll(g,1,1)-np.roll(g,-1,1);gy=np.roll(g,1,0)-np.roll(g,-1,0);nh[...,:2]=.5+(nh[...,:2]-.5)*(1-.45*a[...,None]);nh[...,0]+=np.clip(gx,-.2,.2)*.35;nh[...,1]-=np.clip(gy,-.2,.2)*.35
lips=samp(gb((ell(500,842,160,46)<1).astype(float),6)[...,None],np.stack([s[...,0]/W,s[...,1]/H],-1))[...,0]*(a>.1)
sk_=(1-hair)*(1-low_);ro=.60-2.0*sp*sk_;ro=ro*(1-hair)+.62*hair;ro=np.where(d@lw<.03,.7,ro);ro=ro*(1-lips)+.42*lips;ro=np.where(eyeR,.09,np.where(mouth,.35,ro));tz=np.exp(-((s[...,0]-500)/60)**2)*(s[...,1]<700)*a;ro=np.where(eyeR|mouth|(lips>.3),ro,np.maximum(ro,.54));ro-=.05*tz
n_=np.dstack([nh[...,0],nh[...,1],np.clip(ro,.08,.95)]);Image.fromarray((np.clip(n_,0,1)*255+.5).astype('u1')).save(OUT+'hero_head_n.jpg',quality=90,subsampling=0)
o=np.asarray(Image.open(OUT+'hero_head.jpg'))
# look at it from a few sides
def shot(yaw,WW=560,HH=700):
    c_=np.array([0,1.66,.02]);t=np.radians(yaw);cm=c_+np.array([np.sin(t),0.02,np.cos(t)])*.75;S=view(Q.reshape(-1,3),cm,c_,1150,WW,HH).reshape(-1,3,3);T,B,z=raster(S,WW,HH);u=(uv[T]*B[...,None]).sum(2);x=lin(samp(o.astype(float)/255,u));n=(N3[T]*B[...,None]).sum(2);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;l=np.array([.45,.6,.65]);l/=np.linalg.norm(l);sh_=np.clip(n@l,0,1)*1.5+.55+.25*n[...,1];r=srgb(np.clip(x*sh_[...,None]*1.25,0,1));r[T<0]=.6;return Image.fromarray((r*255).astype('u1'))
c=Image.new('RGB',(1680,700+840));[c.paste(shot(y),(i*560,0)) for i,y in enumerate((0,40,90))];c.paste(Image.fromarray(o).crop((0,0,2048,1024)).resize((1680,840)),(0,700));c.save('shots/h.jpg',quality=90)
