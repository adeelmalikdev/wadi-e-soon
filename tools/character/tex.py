# The main character's pictures, from Microsoft Rocketbox photographs (MIT): skin and hair re-toned, short stubble added, cloth evened out so it can be dyed
import numpy as np,os
from PIL import Image,ImageDraw,ImageFilter
T='src/microsoft-rocketbox/Assets/Avatars/';H=T+'Professions/Business_Male_06/Textures/m025_head_';B=T+'Adults/Male_Adult_15/Textures/m204_body_'
OUT='game/data/people/'
ld=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
blur=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
S=2048;k=S/900;yy,xx=np.mgrid[0:S,0:S]/k
def poly(p,r):
    im=Image.new('L',(S,S));ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in p],fill=255);return np.asarray(im.filter(ImageFilter.GaussianBlur(r*k))).astype(np.float32)/255
c=lin(ld(H+'color.tga'));mx=c.max(2);mn=c.min(2);sat=(mx-mn)/(mx+1e-3);lum=c@[.3,.6,.1]
skin=np.clip((sat-.3)/.2,0,1)*np.clip((mx-.12)/.1,0,1);skin=blur(skin,3)
face=yy<560/1.0;eye=(((xx-237)/62)**2+((yy-838)/62)**2<1)
low=(yy>509+xx*.42)&(xx<330)
skin=np.where(low,0,skin)
ref=np.array([.262,.128,.066])         # a warm brown, a little lighter than the hands' palms
cheek=c[int(300*k):int(330*k),int(300*k):int(340*k)].reshape(-1,3).mean(0);g=ref/cheek;print('cheek',cheek.round(3),'gain',g.round(2))
lw=np.array([.3,.6,.1]);ct=cheek/(cheek@lw);rt=ref/(ref@lw);tone=c/(lum[...,None]+1e-4);tone=np.clip(tone*(rt/ct),.2,2.4);dk=np.clip((.09-lum)/.07,0,1)[...,None]
tone=tone*(1-dk)+np.array([1.12,.98,.84])*dk;tone=tone*.75+rt*.25*(1-dk)+np.array([1.12,.98,.84])*.25*dk;tone/=(tone@lw)[...,None]
gl=(ref@lw)/(cheek@lw);nk=np.clip((yy-430)/60,0,1)[...,None];tone=tone*(1-.6*nk)+rt*.6*nk
hair=blur(((lum<.13)&(yy<520)&~low).astype(np.float32),2)*np.clip((.2-lum)/.1,0,1);L=lum*(gl*(1-hair)+.55*hair)
c=c*(1-.38*eye)[...,None];d=np.where(low[...,None],c,L[...,None]*tone)
# moustache and a few days' beard
rng=np.random.default_rng(4);n=rng.random((S,S)).astype(np.float32);ns=blur(n,.62);ns=(ns-ns.mean())/ns.std();st=np.zeros_like(ns)
for s in range(1,8):st=np.maximum(st,np.roll(ns,(s,s//3),(0,1))-s*.16)      # little strokes, growing downwards
st=np.clip((st-.75)/.9,0,1)
mo=poly([(392,362),(398,342),(416,328),(436,322),(449,326),(462,322),(482,328),(500,342),(506,362),(496,353),(476,344),(449,342),(422,344),(402,353)],2.4)
be=poly([(262,268),(282,290),(290,330),(312,370),(356,392),(404,372),(449,384),(494,372),(542,392),(586,370),(608,330),(616,290),(636,268),(640,330),(622,392),(560,432),(449,452),(338,432),(276,392),(258,330)],7)
go=poly([(436,376),(449,372),(462,376),(464,392),(434,392)],3)
lip=poly([(405,354),(449,346),(494,354),(449,378)],2);be*=1-lip
dens=np.clip(mo*.98+go*.7+be*.62,0,1)*(1-hair);dark=np.array([.020,.014,.011]);a=np.clip(dens*(.26+.7*st)+np.clip(mo*1.35+go*.5-.3,0,1)*.80,0,.95)[...,None];d=d*(1-a)+dark*a
# tone variation: red round the nose, cheeks and ears, a shade cooler on the jaw
red=np.exp(-(((xx-449)/40)**2+((yy-305)/28)**2))+.6*np.exp(-(((xx-350)/42)**2+((yy-318)/34)**2))+.6*np.exp(-(((xx-548)/42)**2+((yy-318)/34)**2));d*=1+(red*skin)[...,None]*np.array([.10,-.03,-.03])
Image.fromarray((np.clip(srgb(d),0,1)*255+.5).astype('u1')).save(OUT+'hero_head.jpg',quality=90,subsampling=0)
# normal x, normal y, roughness in one picture; pores added on the skin
def pack(nf,rough,name,q=90):
    im=np.dstack([nf[...,0],nf[...,1],rough]);Image.fromarray((np.clip(im,0,1)*255+.5).astype('u1')).save(OUT+name,quality=q,subsampling=0)
nh=ld(H+'normal.tga');sp=ld(H+'specular.tga')[...,1];po=blur(rng.random((S,S)).astype(np.float32),1.0);po=(po-po.mean())/po.std();gx=(np.roll(po,1,1)-np.roll(po,-1,1));gy=(np.roll(po,1,0)-np.roll(po,-1,0));sk2=(skin*(1-dens))[...,None]
nh[...,:2]+=np.dstack([gx,gy])*.012*sk2
ro=.62-2.2*sp*skin;ro=ro*(1-hair)+(.52-1.2*sp)*hair;ro=np.where(lip>.3,.40,ro);ro=np.where(eye,.09,ro);ro+=.10*dens;pack(nh,np.clip(ro,.08,.95),'hero_head_n.jpg')
# ---- body
c=lin(ld(B+'color.tga'));mx=c.max(2);mn=c.min(2);sat=(mx-mn)/(mx+1e-3);lum=c@[.3,.6,.1]
hand=(yy>742)&((xx<224)|(xx>676));foot=(yy>740)&(((xx>196)&(xx<366))|((xx>534)&(xx<704)));sole=(yy>636)&(yy<775)&(((xx>212)&(xx<276))|((xx>622)&(xx<690)));cloth=~(hand|foot|sole)|((yy>700)&(yy<860)&(xx>300)&(xx<600)&(lum>.4)&(sat<.4))
base=lum.copy();v=blur(np.where(cloth,np.clip(lum,.02,1),.6),46);v=np.maximum(v,.08);flat=np.clip(lum/v,.45,1.45)
f=flat*.62;f=np.where(cloth,f,0)
al=cloth.astype(np.float32);sk=np.clip((sat-.35)/.2,0,1)*np.clip((mx-.10)/.1,0,1)*(~cloth);hm=c[(hand)&(sk>.9)].mean(0);print('hand',hm.round(3));gh=ref*1.04/hm
o=c*(1-sk[...,None])+np.clip(c*gh,0,1)*sk[...,None];o=np.where(cloth[...,None],f[...,None]*np.array([1.,.995,.985]),o)
Image.fromarray((np.clip(srgb(o),0,1)*255+.5).astype('u1')).save(OUT+'hero_body.jpg',quality=88,subsampling=0)
nb=ld(B+'normal.tga')
# the photograph's own fine creases give the cloth extra relief
hp=np.log(np.clip(flat,.3,2));hp=hp-blur(np.clip(hp*.5+.5,0,1),9)*2+1;gx=(np.roll(hp,1,1)-np.roll(hp,-1,1));gy=(np.roll(hp,1,0)-np.roll(hp,-1,0));nb[...,0]+=np.clip(gx,-.25,.25)*.55*al;nb[...,1]-=np.clip(gy,-.25,.25)*.55*al
rb=np.where(cloth,.86,np.where(sk>.5,.6,.55));pack(nb,rb,'hero_body_n.jpg',88)
Image.fromarray(((al)*255).astype('u1')).resize((512,512)).save('shots/al.png')
for f in('hero_head','hero_head_n','hero_body','hero_body_n'):print(f,os.path.getsize(OUT+f+'.jpg'))
W=Image.new('RGB',(1800,900));W.paste(Image.open(OUT+'hero_head.jpg').resize((900,900)),(0,0));W.paste(Image.open(OUT+'hero_body.jpg').resize((900,900)),(900,0));W.save('shots/t.jpg')
Image.open(OUT+'hero_head.jpg').crop((500,350,1550,1100)).save('shots/f.jpg')
