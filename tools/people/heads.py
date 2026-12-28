# New faces for the crowd, matched to one skin tone range. Beards are painted on from noise.
from PIL import Image,ImageFilter
import numpy as np,glob
R='src/microsoft-rocketbox/Assets/Avatars/';OUT='game/data/people/'
op=lambda a:np.asarray(Image.open(glob.glob(R+a+'/Textures/*head_color.tga')[0]).convert('RGB')).astype(float)/255
def save(a,n,s=1024):Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((s,s),Image.LANCZOS).save(OUT+n+'.jpg',quality=86)
face=lambda a:np.median(a[int(2048*.36):int(2048*.42),int(2048*.42):int(2048*.58)].reshape(-1,3),0)
y,x=np.mgrid[0:2048,0:2048]/2048;ref=face(op('Adults/Male_Adult_15'));W=[]
for n,p,k in[('man_head_f','Professions/Business_Male_06',.8),('man_head_g','Professions/Business_Male_05',.35),('man_head_h','Professions/Business_Male_03',.72),('woman_head_b','Adults/Female_Adult_07',.72),('woman_head_c','Adults/Female_Adult_02',.62)]:
    a=op(p);f=face(a);print(n,f,ref);g=1+(ref/f-1)*k;e=(y>.6+.36*x)&(x<.36)&(a.max(2)<2);b=a*g;b[e]=a[e]
    if n.startswith('woman'):   # dark hair
        l=a@[.3,.59,.11];d=np.abs(a/(l[...,None]+.02)-f/(f@[.3,.59,.11])).sum(2);h=np.clip((d-.12)*6,0,1)[...,None]*np.clip((.45-l)*6,0,1)[...,None];b=b*(1-h)+b.mean(2,keepdims=True)*[.62,.5,.42]*h
    if n in('man_head_f','man_head_h'):
        N=np.random.default_rng(3).random((2048,1024));N=np.asarray(Image.fromarray((N*255).astype('u1')).resize((2048,2048),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.1))).astype(float)/255;N=np.clip((N-.32)*3.2,0,1)
        G=lambda v,c,w,s:np.clip((w-np.abs(v-c))/s,0,1);ax=np.abs(x-.5)
        mo=np.clip((.052-ax)/.012,0,1)*G(y,.3795+.25*ax,.011,.006)*(1-.55*np.clip(1-ax/.006,0,1))
        t=np.clip((ax-.05)/.11,0,1);t=t*t*(3-2*t);top=.418-t*.1;jaw=np.clip((y-top)/.022,0,1)*np.clip((.482-.05*t-y)/.03,0,1)*np.clip((.196-ax)/.018,0,1);side=np.clip((.013-np.abs(ax-.058))/.008,0,1)*np.clip((y-.375)/.01,0,1)*np.clip((.43-y)/.01,0,1)
        lip=np.clip((.045-ax)/.01,0,1)*G(y,.402,.014,.004);m=np.clip(mo*.95+(np.maximum(jaw,side)*(1-lip))*(.22 if n.endswith('f') else .92),0,1)*(.45+.55*N);b=b*(1-m[...,None])+np.array([.075,.055,.045])*m[...,None]
    W.append(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((420,420)));W.append(Image.fromarray((np.clip(b,0,1)*255).astype('u1')).resize((420,420)));save(b,n)
o=Image.new('RGB',(2100,840))
for i,w in enumerate(W):o.paste(w,((i//2)*420,(i%2)*420))
o.save('shots/heads.jpg')
