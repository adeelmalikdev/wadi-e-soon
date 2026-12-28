# the uniform's pictures: striped tie, chest pocket with the college badge (drawn here from scratch), white shirt, grey trousers
import numpy as np,math
from PIL import Image,ImageDraw,ImageFilter,ImageFont
T='src/microsoft-rocketbox/Assets/Avatars/Professions/Business_Male_06/Textures/m025_body_';OUT='game/data/people/'
import glob,sys
FN=next(f for f in ('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if glob.glob(f))
def badge(S=1200):
    k=S/1200;im=Image.new('RGBA',(S,S),(0,0,0,0));D=ImageDraw.Draw(im);c=600
    def circ(cx,cy,r,f,o=None,w=0):D.ellipse([(cx-r)*k,(cy-r)*k,(cx+r)*k,(cy+r)*k],fill=f,outline=o,width=int(w*k))
    gold=(207,168,92,255);ink=(45,42,102,255);white=(250,250,246,255)
    circ(c,c,590,white);circ(c,c,548,(36,33,84,255));circ(c,c,532,ink)
    def arc(txt,r,a0,a1,size,up=True,col=gold,cy=600):
        f=ImageFont.truetype(FN,int(size*k));w=[f.getlength(ch) for ch in txt];tot=sum(w);span=a1-a0;p=0
        for ch,cw in zip(txt,w):
            a=math.radians(a0+span*(p+cw/2)/tot);p+=cw;s=int(size*k*2);g=Image.new('RGBA',(s,s),(0,0,0,0));ImageDraw.Draw(g).text((s/2,s/2),ch,font=f,fill=col,anchor='mm');g=g.rotate(-math.degrees(a)+(0 if up else 180),resample=Image.BICUBIC)
            im.alpha_composite(g,(int((c+r*math.sin(a))*k-s/2),int((cy-r*math.cos(a))*k-s/2)))
    arc('FAUJI FOUNDATION COLLEGE',452,-112,112,92);arc('NAUSHERA',455,221,139,92,False)
    for a in(-124,124):
        t=math.radians(a);x,y=c+452*math.sin(t),c-452*math.cos(t);D.regular_polygon((x*k,y*k,17*k),4,rotation=45,fill=gold)
    circ(c,c,372,None,gold,8)
    # crescent, star
    m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);d.ellipse([(c-310)*k,(630-310)*k,(c+310)*k,(630+310)*k],fill=255);d.ellipse([(c-262)*k,(572-262)*k,(c+262)*k,(572+262)*k],fill=0);im.paste(white,(0,0),m);D=ImageDraw.Draw(im)
    st=[((c+(82 if i%2==0 else 33)*math.sin(math.pi*i/5))*k,(345-(82 if i%2==0 else 33)*math.cos(math.pi*i/5))*k) for i in range(10)];D.polygon(st,fill=white)
    pg=lambda p,f,o=None:D.polygon([(x*k,y*k) for x,y in p],fill=f,outline=o)
    blue=(127,182,222,255);dk=(62,104,160,255)
    def leaf(p,f):  # a feather through these points, rounded
        P=np.array(p,float);n=len(P);o=[]
        for i in range(n):
            p0,p1,p2,p3=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]
            for t in np.linspace(0,1,8,endpoint=False):o.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
        q=[(x*k,y*k) for x,y in o];D.polygon(q,fill=f);D.line(q+[q[0]],fill=dk,width=max(1,int(5*k)),joint='curve')
    for s in(-1,1):
        m=lambda *q:[(c+s*x,y) for x,y in q]
        leaf(m((34,545),(120,520),(210,540),(196,572),(110,576)),white);leaf(m((96,598),(150,560),(208,546),(170,592),(120,606)),blue)
        leaf(m((40,640),(76,642),(92,706),(60,684)),blue);leaf(m((60,612),(104,600),(136,632),(96,640)),blue);leaf(m((104,582),(150,568),(178,590),(134,604)),blue);leaf(m((134,540),(206,536),(208,556),(150,566)),blue);pg(m((36,540),(118,536),(112,566),(74,590),(48,622),(36,622)),white)
        leaf(m((36,524),(84,506),(140,502),(204,526),(140,542),(70,540)),blue)
    pg([(c-40,520),(c+40,520),(c+54,742),(c-54,742)],(176,38,40,255));pg([(c-27,574),(c+27,574),(c+27,628),(c-27,628)],white)
    pg([(c,412),(c+37,480),(c+27,520),(c-27,520),(c-37,480)],gold);pg([(c,446),(c+14,482),(c-14,482)],white)
    arc('LEARN TO RISE',186,236,124,46,False,cy=590);return im
def grain(shape,seed,r=.7):
    n=np.random.default_rng(seed).random(shape);n=np.asarray(Image.fromarray((n*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(float);return (n-n.mean())/n.std()
if __name__=='__main__':
    lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
    ld=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
    bl=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
    S=2048;y,x=np.mgrid[0:S,0:S]/S*1000;c=lin(ld(T+'color.tga'));mx=c.max(2);mn=c.min(2);sat=(mx-mn)/(mx+1e-3);l=c@[.3,.6,.1]
    leg=((x<303)|(x>697))&(y<470)&(y>27);belt=((x<303)|(x>697))&(y<=27);hand=(y>826)&((x<250)|(x>750))&(sat>.25)&(mx>.03);leg&=bl(l,4)<.09;shoe=(y>695)&(((x>230)&(x<424))|((x>578)&(x<770)))&~hand&(l<.12);shirt=~(leg|belt|hand|shoe)
    o=np.zeros_like(c)
    v=np.maximum(bl(np.where(shirt,l,.75),60),.3);f=np.clip(l/.80,0,1.1);o[:]=(f**1.12*.70)[...,None]*np.array([.985,.995,1.0])
    lb=np.maximum(bl(l*12,34)/12,.004);r=np.clip(l/lb,.4,1.7);t=.112*r**.8*(1+.05*grain((S,S),3,.6));t*=1+.05*np.sign(np.sin((x+y*.0)*9.0))*0;o=np.where(leg[...,None],t[...,None]*np.array([1.0,1.01,1.045]),o)
    o=np.where((belt|shoe)[...,None],np.clip(c*1.15,0,1)*np.array([1,.95,.9])+.004,o)
    hm=c[hand&(sat>.4)].mean(0);want=np.array([.435,.252,.158]);print('hand',hm.round(3));hs=l/(hm@[.3,.6,.1]);tn=c/(l[...,None]+1e-4);tn=tn/(hm/(hm@[.3,.6,.1]));o=np.where(hand[...,None],np.clip(hs[...,None]*want*(tn*.5+.5),0,1),o)
    inside=(y>826)&(y<866)&((x<250)|(x>750));o=np.where((inside&(l<.12))[...,None],o*.55,o)
    Image.fromarray((np.clip(srgb(o),0,1)*255+.5).astype('u1')).save(OUT+'hero_body.jpg',quality=89,subsampling=0)
    n=ld(T+'normal.tga');rough=np.where(shirt,.80,np.where(leg,.86,np.where(shoe,.34,np.where(belt,.42,.58))));h=np.log(np.clip(r,.4,1.7));gx=np.roll(h,1,1)-np.roll(h,-1,1);gy=np.roll(h,1,0)-np.roll(h,-1,0);n[...,0]+=np.clip(gx,-.2,.2)*.3*leg;n[...,1]-=np.clip(gy,-.2,.2)*.3*leg
    Image.fromarray((np.clip(np.dstack([n[...,0],n[...,1],rough]),0,1)*255+.5).astype('u1')).save(OUT+'hero_body_n.jpg',quality=88,subsampling=0)
    # ---- kit sheet 1024: tie on the left 320 px, pocket 620 x 704 on the right, knot under it
    K=1024;A=np.ones((K,K,3))*.62;Nn=np.zeros((K,K,2));R=np.full((K,K),.8);yy,xx=np.mgrid[0:K,0:K].astype(float)
    # stripes: metres down the tie; the sheet covers 0.56 m and 0.10 m across, rising to the wearer's left as in the photo
    def stripes(u,v):
        p=((v+u*.85)/.072)%1;navy=np.array([.0085,.010,.024]);mar=np.array([.100,.008,.014]);wh=np.array([.55,.54,.55]);w=.0011/.072
        q=np.where(p<.5,p,p-.5)*0;s=lambda e,a:np.clip((a-np.abs(((p-e+.5)%1)-.5))/w*1.0+.5,0,1)
        c=np.where((p<.55)[...,None],mar,navy);b=np.clip((p-.42)/.13,0,1)*(p<.55);c=c*(1-b[...,None])+navy*b[...,None];z=s(0,.0013/.072)[...,None];return c*(1-z)+wh*z
    t=xx<320;c_=stripes((xx/320-.5)*.10,yy/K*.56);rib=.5+.5*np.sin((xx*.9+yy*.55)*1.25);c_=c_*(.86+.28*rib)[...,None];A=np.where(t[...,None],c_,A);R=np.where(t,.46,R)
    t2=(xx>=340)&(yy>=740)&(xx<660);uu=(xx-500)/320*.10;vv=(yy-740)/K*.56;c_=stripes(-uu*.2+vv*.75+.012,uu*1.0+.02)*(.86+.28*rib)[...,None];A=np.where(t2[...,None],c_,A);R=np.where(t2,.46,R)
    # pocket: 11 x 12.5 cm
    px=(xx-372)/620;py=yy/704;ins=(xx>=340)&(yy<720);w=grain((K,K),5,.8);base=.70*.985*(1+.012*w);e=lambda d,a:np.exp(-(d/a)**2)
    ed=np.minimum.reduce([px*620,(1-px)*620,(py*704)*1.0,(1-py)*704-np.abs(px-.5)*0]);hemy=yy-132;st=e(ed-15,2.2)*(.55+.45*np.sign(np.sin((xx+yy)*.42)))+e(hemy,2.2)*(.55+.45*np.sign(np.sin(xx*.42)))+e(hemy+118,2.2)*0;fold=.05*e(hemy-3,7)+.05*e(ed-19,6);b=base*(1-.16*np.clip(st,0,1)-fold)
    A=np.where(ins[...,None],b[...,None]*np.array([.985,.995,1.0]),A);hh=-1.2*np.clip(st,0,1)+.5*w*.15;Nn[...,0]+=ins*(np.roll(hh,1,1)-np.roll(hh,-1,1))*.10;Nn[...,1]-=ins*(np.roll(hh,1,0)-np.roll(hh,-1,0))*.10
    B=badge(1360).resize((340,340),Image.LANCZOS);ba=np.asarray(B).astype(float)/255;bx,by=372+310-170,420-170;al=ba[...,3:];A[by:by+340,bx:bx+340]=A[by:by+340,bx:bx+340]*(1-al)+lin(ba[...,:3])*al*.95
    th=grain((340,340),7,.55);rr=np.hypot(*np.mgrid[-170:170,-170:170]);A[by:by+340,bx:bx+340]*=1+.07*(th*al[...,0])[...,None];lum=ba[...,:3].mean(2)*al[...,0]+.02*th*al[...,0]+.6*al[...,0]*(rr<166);sub=(slice(by,by+340),slice(bx,bx+340));Nn[sub+(0,)]+=(np.roll(lum,1,1)-np.roll(lum,-1,1))*.28;Nn[sub+(1,)]-=(np.roll(lum,1,0)-np.roll(lum,-1,0))*.28;R[sub]=np.where(al[...,0]>.5,.62,R[sub])
    sh=np.exp(-np.maximum(rr-168,0)/5)*(rr>=167);A[sub]*=(1-.30*sh)[...,None]
    Image.fromarray((np.clip(srgb(A),0,1)*255+.5).astype('u1')).save(OUT+'hero_kit.jpg',quality=92,subsampling=0)
    Image.fromarray((np.clip(np.dstack([.5+Nn[...,0]*.5,.5+Nn[...,1]*.5,R]),0,1)*255+.5).astype('u1')).save(OUT+'hero_kit_n.jpg',quality=90,subsampling=0)
    W=Image.new('RGB',(1700,900),(90,120,90));W.paste(Image.open(OUT+'hero_body.jpg').resize((800,800)),(0,0));W.paste(Image.open(OUT+'hero_kit.jpg').resize((900,900)),(800,0));W.save('shots/h.jpg');badge(1000).convert('RGB').save('shots/bd.jpg')
