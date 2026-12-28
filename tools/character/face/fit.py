# shape the head to Adeel's own photo: marks read off by eye on the photo and on the model, one smooth warp between them
import sys;sys.path.insert(0,'tools/character/face')
from lm import *
DY=28
L=[ # model (left side), photo left, photo right
((255,515),(250,486),(733,486)),((408,516),(409,491),(584,489)),((327,487),(326,457),(666,455)),((327,538),(326,504),(668,504)),
((208,468),(205,430),(798,434)),((300,425),(300,386),(700,374)),((300,450),(300,428),(700,420)),((425,425),(422,394),(567,390)),((430,455),(432,427),(558,425)),
((399,718),(392,665),(592,662)),((448,750),(433,697),(547,697)),((410,765),(414,712),(578,712)),
((363,892),(338,815),(656,813)),((460,870),(452,763),(550,765)),((400,880),(392,792),(608,793)),((430,940),(430,850),(562,850)),
((440,897),(432,819),(562,818)),((400,895),(388,817),(606,816)),((155,700),(177,650),(841,650)),((172,800),(187,750),(832,750)),((198,893),(202,815),(820,815)),((230,945),(220,862),(796,862)),((253,1000),(247,911),(768,911)),((297,1052),(288,958),(727,958)),((340,1095),(332,996),(680,996)),((385,1140),(390,1037),(616,1037)),
((152,500),(168,472),(848,472))]
M=[((500,705),(500,645)),((500,768),(494,728)),((500,878),(499,771)),((500,897),(499,821)),((500,955),(496,862)),((500,1168),(502,1062)),((500,480),(500,455))]
mo=[];ph=[];sy=[]
for m0,a,b in L:
    x=((a[0]-500)-(b[0]-500))/2;y=(a[1]+b[1])/2+DY;mo+=[m0,(1000-m0[0],m0[1])];ph+=[a,b];sy+=[(500+x,y),(500-x,y)]
for m0,a in M:mo.append(m0);ph.append(a);sy.append((500,a[1]+DY))
mo,ph,sy=[np.array(q,float) for q in(mo,ph,sy)]
def tps(A,Bv,lam=0.):
    def U(r2):return r2*np.log(r2+1e-9)*.5
    n=len(A);s=300.;a=A/s;K=U(((a[:,None]-a[None])**2).sum(-1))+lam*np.eye(n);Pm=np.c_[np.ones(n),a];Mx=np.block([[K,Pm],[Pm.T,np.zeros((3,3))]]);w=np.linalg.solve(Mx,np.r_[Bv,np.zeros((3,2))])
    def f(q):
        o=[]
        for i in range(0,len(q),40000):
            z=q[i:i+40000]/s;o.append(U(((z[:,None]-a[None])**2).sum(-1))@w[:n]+np.c_[np.ones(len(z)),z]@w[n:])
        return np.concatenate(o)
    return f
# far points stay put
an=np.array([(x,y) for x in(-60,60,940,1060) for y in range(-250,1500,150)]+[(x,-250) for x in range(100,1000,130)]+[(x,-60) for x in range(200,900,150)]+[(x,1420) for x in range(150,900,130)],float)
A2=np.r_[mo,an];D2=np.r_[sy-mo,np.zeros_like(an)];mesh=tps(A2,D2,.004)
g=np.array([(x,y) for x in(-200,1200) for y in range(-300,1500,300)],float);look=tps(np.r_[sy,g+[0,DY]],np.r_[ph,g],.0005)   # place in the picture -> place in the photo
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def deform(X,eye):
    S=cam(X);d=mesh(S[:,:2]);wz=ss(-.03,.05,X[:,2]);wy=ss(1.475,1.52,X[:,1]);k=(wz*wy)[:,None]
    o=X.copy();mv=d*k*S[:,2:3]/FOC;o[:,0]+=mv[:,0];o[:,1]-=mv[:,1]
    g2=lambda y,b:np.exp(-((S[:,0]-500)/110)**2-((S[:,1]-y)/b)**2)*(X[:,2]>.06);o[:,2]+=.0012*g2(870,26)+.0048*g2(925,32)   # fuller lips
    # eyeballs keep their shape and only follow
    for s in(-1,1):
        q=eye&(np.sign(X[:,0])==s)
        if q.any():
            c=X[q].mean(0);S0=cam(c[None]);m=mesh(S0[:,:2])[0]*S0[0,2]/FOC;o[q]=X[q]+[m[0]*.8,-m[1],0]
    return o
if __name__=='__main__':
    U=h['U'].copy();U[...,1]=1-U[...,1];eye=((((U[...,0]*900-237)/64)**2+((U[...,1]*900-838)/64)**2)<1).all(1);print('eye tris',eye.sum())
    X=P.reshape(-1,3);Q=deform(X,np.repeat(eye,3));print('move',np.abs(Q-X).max(0));pickle.dump((Q.reshape(-1,3,3),eye),open(F+'shape.pkl','wb'))
    tex=np.asarray(Image.open('src/microsoft-rocketbox/Assets/Avatars/Professions/Business_Male_06/Textures/m025_head_color.tga').convert('RGB')).astype(float)
    T,B,z=raster(cam(Q).reshape(-1,3,3),W,H);uv=(U[T]*B[...,None]).sum(2);im=samp(tex,uv);im[T<0]=120;a=Image.fromarray(im.astype('u1'))
    pi=np.asarray(Image.open(F+'ph.png').convert('RGB')).astype(float);yy,xx=np.mgrid[0:H,0:W]+.5;q=look(np.c_[xx.ravel(),yy.ravel()]);w=samp(pi,np.stack([q[:,0]/W,q[:,1]/H],-1)).reshape(H,W,3);b=w.copy();b[T<0]=120
    c=Image.new('RGB',(1500,650));c.paste(a.resize((500,650)),(0,0));c.paste(Image.fromarray(b.astype('u1')).resize((500,650)),(500,0));c.paste(Image.fromarray(((im+w)/2).astype('u1')).resize((500,650)),(1000,0));c.save('shots/h.jpg',quality=92)
