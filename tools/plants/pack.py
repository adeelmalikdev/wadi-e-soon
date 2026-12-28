# Packs the sprays, bark and grass into pictures and the plant shapes into one small file for the game.
import numpy as np,json,base64,sys
from PIL import Image,ImageFilter
from scipy import ndimage
W='src/plants/work/';O='game/data/plants/';import os;os.makedirs(O,exist_ok=True)
CELL=['tree_small_02_1_1','tree_small_02_1_3','tree_small_02_1_4','tree_small_02_1_5','island_tree_02_1_0','island_tree_02_1_3','island_tree_02_1_5',None,None,None,'searsia_lucida_1_1','searsia_lucida_1_3','searsia_lucida_2_0','pw1','pw4','tree_small_02_1_0']
GR=['gm0','gm1','gm3','gm4']
def bleed(rgb,a):
    # spread the leaf colour into the empty part, so that small versions of the picture have no dark rims
    m=a>.5;ix=ndimage.distance_transform_edt(~m,return_distances=False,return_indices=True);return rgb[tuple(ix)]
def load(n,sz):
    c=np.asarray(Image.open(W+n+'.png').convert('RGBA').resize((sz,sz),3)).astype('f4')/255;k=np.asarray(Image.open(W+n+'_n.png').convert('RGBA').resize((sz,sz),3)).astype('f4')/255;a=c[...,3];rgb=c[...,:3]/np.maximum(a,.02)[...,None];return np.clip(bleed(rgb,a),0,1),a,bleed(k[...,:3]/np.maximum(k[...,3],.02)[...,None],k[...,3])
def sheet(names,cols,rows,sz,out):
    C=np.zeros((rows*sz,cols*sz,3));A=np.zeros((rows*sz,cols*sz));N=np.full((rows*sz,cols*sz,3),.5);bw=[]
    for i,n in enumerate(names):
        if not n:bw.append(np.zeros(3));continue
        y,x=i//cols*sz,i%cols*sz;c,a,k=load(n,sz);e=3;a[:e]=0;a[-e:]=0 if 'g' not in out else a[-e:];a[:,:e]=0;a[:,-e:]=0
        C[y:y+sz,x:x+sz]=c;A[y:y+sz,x:x+sz]=a;N[y:y+sz,x:x+sz]=k;bw.append((c*a[...,None]).sum((0,1))/a.sum())
    im=lambda z:Image.fromarray((np.clip(z,0,1)*255+.5).astype('u1'))
    im(np.dstack([C,A])).save(O+out+'.webp',quality=86,alpha_quality=88,method=6);im(N).resize((cols*sz//2,rows*sz//2),2).save(O+out+'n.jpg',quality=86);print(out,os.path.getsize(O+out+'.webp')//1024,'KB',[np.round(b,2).tolist() for b in bw][:16],[round(float(a),2) for a in [A[i//cols*sz:(i//cols+1)*sz,i%cols*sz:(i%cols+1)*sz].mean() for i in range(len(names))]])
sheet(CELL,4,4,512,'leaf');sheet(GR,4,1,512,'grass')
B=[('tree_small_02','tree_small_02_diff_1k.jpg'),('tree_small_02','tree_small_02_branch_diff_1k.jpg'),('island_tree_02','island_tree_02_diff_1k.jpg'),('island_tree_02','island_tree_02_branches_diff_1k.jpg')]
S=Image.new('RGB',(2048,512));N=Image.new('RGB',(2048,512))
for i,(m,f) in enumerate(B):
    S.paste(Image.open(f'src/plants/{m}/textures/{f}').convert('RGB').resize((512,512),3),(i*512,0));N.paste(Image.open(f'src/plants/{m}/textures/'+f.replace('_diff_','_nor_gl_')).convert('RGB').resize((512,512),3),(i*512,0))
S.save(O+'bark.jpg',quality=84);N.save(O+'barkn.jpg',quality=82)
def tree(f,cells,barks,spread=.55,cardscale=1.0,name=''):
    d=np.load(W+f+'.npy',allow_pickle=True).item();H=d['top'];cards=d['cards'];C=np.array([c['c'] for c in cards]);cc=C.mean(0);R=(np.abs(C-cc)).max(0)+.3;P=[];Nn=[];U=[];S_=[];wn=0
    rng=np.random.default_rng(3)
    if barks is not None:
        for w,b in zip(sorted(d['wood'],key=lambda w:'branch' in w['mat']),barks):
            p,n,u=w['P'],w['N'],w['U'].copy();u=u%1.0 if u.max()>1.001 or u.min()<-.001 else u
            P.append(p);Nn.append(n);U.append(np.stack([(b+.01+u[:,0]*.98)/4,u[:,1]],1));y=np.clip(p[:,1]/H,0,1);rr=np.hypot(p[:,0]-cc[0],p[:,2]-cc[2])/max(R[0],R[2]);S_.append(np.stack([y,np.clip(rr*.6*(y>.25),0,1),np.zeros(len(p)),np.ones(len(p))*.9],1));wn+=len(p)
    LP=[];LN=[];LU=[];LS=[]
    for i,c in enumerate(cards):
        k=cells[c['r']%len(cells)];a=c['a']*cardscale;b=c['b']*cardscale;q=c['c'];nr=np.cross(a,b);nr/=np.linalg.norm(nr)+1e-9;o=(q-cc)/R;o[1]=o[1]*.8+.25;o/=np.linalg.norm(o)+1e-9;nr=nr if nr@o>0 else -nr
        if i%2==0:ph=rng.random()
        dep=np.linalg.norm((q-cc)/R)/1.15;ao=np.clip(.42+.62*dep**1.4,0,1)*np.clip(.72+.4*(q[1]-cc[1])/R[1]+.2,.6,1.08)
        for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)):
            p=q+b*sx+a*sy;n=nr*(1-spread)+o*spread+((p-q)/np.linalg.norm(a))*.18;n/=np.linalg.norm(n);LP.append(p);LN.append(n);LU.append(((k%4+(sx+1)/2)/4,1-(k//4+(1-sy)/2)/4));LS.append((np.clip(p[1]/H,0,1),ph,(sy+1)/2,min(1,ao)))
    P=np.concatenate(P) if P else np.zeros((0,3));q16=lambda a,s:base64.b64encode(np.clip(np.round(a*s),-32767,32767).astype('<i2').tobytes()).decode();q8=lambda a:base64.b64encode(np.clip(np.round(a*127),-127,127).astype('i1').tobytes()).decode();u8=lambda a:base64.b64encode(np.clip(np.round(a*255),0,255).astype('u1').tobytes()).decode();E=lambda l:np.array(l)
    r=dict(h=round(float(H),3),r=[round(float(x),3) for x in R],c=[round(float(x),3) for x in cc],lp=q16(E(LP),1500),ln=q8(E(LN)),lu=q16(E(LU),32767),ls=u8(E(LS)))
    if len(P):r.update(wp=q16(P,1500),wn=q8(np.concatenate(Nn)),wu=q16(np.concatenate(U),32767),ws=u8(np.concatenate(S_)))
    print(name,'H',H,'cards',len(cards),'wood tris',len(P)//3);return r
T={'leafy':tree('tree_small_02_1',[0,1,2,3],[0,1],name='leafy'),'round':tree('island_tree_02_1',[4,5,6],[2,3],cardscale=1.15,name='round'),'bushA':tree('searsia_lucida_1',[10,11,10,11],[1],name='bushA'),'bushB':tree('searsia_lucida_2',[12,11],[1],name='bushB')}
json.dump(T,open(O+'plants.json','w'),separators=(',',':'));print(os.path.getsize(O+'plants.json')//1024,'KB json');os.system('ls -la '+O)
