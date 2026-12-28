import numpy as np,json,gzip,base64,math,shapely,pyarrow.parquet as pq,sys
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
LO0,LO1,LA0,LA1=71.88,72.50,32.42,32.73
LAM=(LA0+LA1)/2
MX=111320*math.cos(math.radians(LAM))*1.00112;MZ=110900.
WX=(LO1-LO0)*MX;WZ=(LA1-LA0)*MZ
print('world m',WX,WZ)
px=lambda lo:(lo-LO0)*MX
pz=lambda la:(LA1-la)*MZ
# --- height
z=12;xs=range(2865,2874);ys=range(1653,1658)
M=np.zeros((len(ys)*256,len(xs)*256))
for i,x in enumerate(xs):
    for j,y in enumerate(ys):
        a=np.asarray(Image.open(f'raw/tiles/{x}_{y}.png').convert('RGB')).astype(float)
        M[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
NX,NZ=1937,1145
lon=np.linspace(LO0,LO1,NX);lat=np.linspace(LA1,LA0,NZ)
n=2**z*256
gx=(lon+180)/360*n-xs[0]*256-.5
gy=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-ys[0]*256-.5
H=map_coordinates(M,np.meshgrid(gy,gx,indexing='ij'),order=1)
H=gaussian_filter(H,.7)
print('h',H.min(),H.max(),'cell',WX/(NX-1),WZ/(NZ-1))
CX,CZ=WX/(NX-1),WZ/(NZ-1)
def hat(x,zz):return map_coordinates(H,[[zz/CZ],[x/CX]],order=1,mode='nearest')[0]
T=lambda g:shapely.transform(g,lambda p:np.c_[px(p[:,0]),pz(p[:,1])])
def L(n):
    t=pq.read_table(f'raw/{n}.parquet').to_pylist()
    for r in t:r['g']=T(shapely.from_wkb(r['geometry']))
    return t
box=shapely.box(0,0,WX,WZ)
# --- lakes
lakes=[]
for r in L('water'):
    if r['g'].geom_type in('Polygon','MultiPolygon') and r['class'] in('lake','pond','water','reservoir') and box.contains(r['g'].centroid):
        for g in getattr(r['g'],'geoms',[r['g']]):
            if g.area<300:continue
            nm=((r.get('names')or{}).get('primary'))
            g=g.simplify(4)
            m=Image.new('L',(NX,NZ));ImageDraw.Draw(m).polygon([(a/CX,b/CZ) for a,b in g.exterior.coords],fill=1,outline=1)
            m=np.asarray(m)>0
            lv=float(np.percentile(H[m],30 if g.area>1e5 else 50));d=distance_transform_edt(m)*30
            if g.area>1e5:
                H[m]=lv-np.minimum(.8+d[m]*.03,7)
                # shore: no land within 60m below water
                dd=distance_transform_edt(~m)*30;s=(dd>0)&(dd<120);H[s]=np.maximum(H[s],lv+.25+dd[s]*.006)
            lakes.append(dict(n=nm,l=round(lv,2),p=[[round(a,1),round(b,1)] for a,b in g.exterior.coords[:-1]]))
            print('lake',nm,round(g.area),lv,len(lakes[-1]['p']))
Hq=np.round((H-200)*20).astype(np.int32);print('hq',Hq.min(),Hq.max())
hd=np.diff(np.c_[np.zeros(NZ,int),Hq],axis=1);hd[:,0]=np.diff(np.r_[0,Hq[:,0]])
hd=hd.astype('<i2')
# --- land cover at ~30m : 0 shrub 1 tree 2 grass 3 crop 4 built 5 bare 6 water
wc=np.load('raw/wc.npy');lut=np.zeros(256,'u1')
for a,b in{10:1,20:0,30:2,40:3,50:4,60:5,80:6,90:2}.items():lut[a]=b
wc=lut[wc];lc=wc[::2,::2][:NZ-1,:NX-1];print('lc',lc.shape)
# --- roads
CL={'trunk':0,'primary':0,'secondary':1,'tertiary':1,'unclassified':2,'residential':2,'living_street':2,'service':2,'track':3,'path':3,'footway':3,'unknown':3}
roads=[];tot=0
for r in L('segment'):
    if r['subtype']!='road':continue
    g=r['g'].intersection(box)
    for l in getattr(g,'geoms',[g]):
        if l.geom_type!='LineString' or l.length<8:continue
        q=np.round(shapely.get_coordinates(l.simplify(1.5))*2).astype(int);tot+=len(q)
        nm=(r.get('names')or{}).get('primary') or ''
        roads.append([CL.get(r['class'],2),nm]+[q[0].tolist()+np.diff(q,axis=0).ravel().tolist()])
print('roads',len(roads),tot)
# --- buildings
t=pq.read_table('raw/building.parquet',columns=['geometry','class','names','height']);B=[];named=[]
G=T(shapely.from_wkb(np.array(t['geometry'].to_pylist(),dtype=object)))
c=shapely.centroid(G);cx,cz=shapely.get_x(c),shapely.get_y(c)
k=(cx>40)&(cz>40)&(cx<WX-40)&(cz<WZ-40)
print('bld in',k.sum())
cl=t['class'].to_pylist()
obb=shapely.minimum_rotated_rectangle(G)
ar=shapely.area(G)
rows=[]
for i in np.nonzero(k)[0]:
    p=shapely.get_coordinates(obb[i])
    if len(p)<4:continue
    a,b=p[1]-p[0],p[2]-p[1];w,d=np.hypot(*a),np.hypot(*b)
    f=min(1,math.sqrt(ar[i]/max(w*d,1)))
    if w<d:a,b,w,d=b,a,d,w
    w*=f;d*=f
    if w<2.2 or d<2:continue
    an=math.atan2(a[1],a[0])%math.pi
    fl=1 if cl[i]=='mosque' else 2 if cl[i] in('school','hospital','public') else 3 if cl[i] in('commercial','retail') else 0
    rows.append((cx[i],cz[i],min(w,127),min(d,127),an,fl))
R=np.array(rows)
import pickle;pickle.dump(dict(roads=roads,R=R,lakes=lakes,H=H,CX=CX,CZ=CZ,WX=WX,WZ=WZ),open('raw/st.pkl','wb'))
import streets
new=streets.make(roads,R,lakes,H,CX,CZ,WX,WZ)
xy=[(c,np.cumsum(np.array(q).reshape(-1,2),0)/2) for c,_,q in roads]
for c,p in new:
    q=np.round(p*2).astype(int);q=q[np.r_[True,(np.diff(q,axis=0)!=0).any(1)]]
    if len(q)>1:roads.append([c,'',q[0].tolist()+np.diff(q,axis=0).ravel().tolist()]);xy.append((c,q/2))
R=streets.clear(xy,R)
print('buildings still on a road:',streets.check(xy,R))
key=(R[:,1]//512)*1000+(R[:,0]//512);R=R[np.lexsort((R[:,0],key))]
fr=np.minimum((R[:,:2]%1*16).astype(int),15)
P=[R[:,0].astype('<u2'),R[:,1].astype('<u2'),np.round(R[:,2]*2).astype('u1'),np.round(R[:,3]*2).astype('u1'),(np.round(R[:,4]/math.pi*255)).astype('u1'),R[:,5].astype('u1'),(fr[:,0]+fr[:,1]*16).astype('u1')]
print('n bld',len(R),'med w,d',np.median(R[:,2]),np.median(R[:,3]),'big',(R[:,2]*R[:,3]>250).mean())
# --- towns
towns=[]
UR={}
for r in L('division'):
    x,y=r['g'].x,r['g'].y
    if not(100<x<WX-100 and 100<y<WZ-100) or r['class'] is None:continue
    nm=r['names'];p=nm['primary'];co=dict(nm.get('common')or{})
    en=co.get('en') or p;ur=co.get('ur') or (p if p!=en or ord(p[0])>1000 else '')
    if p=='اُچھالہ':en='Uchhala'
    if p=='اعوان آبا':en='Awanabad'
    if en=='Sakesar':ur='سکیسر'
    nb=int(((R[:,0]-x)**2+(R[:,1]-y)**2<450**2).sum())
    towns.append([en,ur,round(x),round(y),2 if r['class']=='town' else 1 if r['class']=='village' else 0,nb])
print(len(towns),towns)
# --- power
tow=[];lines=[]
for r in L('infra'):
    if r['class']=='power_tower' and box.contains(r['g']):tow.append([round(r['g'].x),round(r['g'].y)])
    if r['class']=='power_line':
        g=r['g'].intersection(box)
        for l in getattr(g,'geoms',[g]):
            if l.geom_type=='LineString':lines.append(np.round(shapely.get_coordinates(l)).astype(int).tolist())
print('tow',len(tow),'lines',[len(l) for l in lines])
# --- satellite
s=np.load('raw/s2.npy')[:3].astype(float).transpose(1,2,0)
rgb=np.clip((s-[180,220,150])/2600.,0,1)**(1/2.2)
m=rgb.mean(2,keepdims=True);rgb=np.clip(m+(rgb-m)*1.25,0,1)
Image.fromarray((rgb*255).astype('u1')).resize((4096,2420),Image.LANCZOS).save('game/data/sat.jpg',quality=80,optimize=True)
gz=lambda b:base64.b64encode(gzip.compress(b,9)).decode()
meta=dict(WX=round(WX,2),WZ=round(WZ,2),NX=NX,NZ=NZ,lcW=lc.shape[1],lcH=lc.shape[0],nb=len(R),lo0=LO0,la1=LA1,mx=MX,mz=MZ)
out=dict(meta=meta,hgt=gz(hd.tobytes()),lc=gz(lc.astype('u1').tobytes()),bld=gz(b''.join(p.tobytes() for p in P)),
 vec=gz(json.dumps(dict(lakes=lakes,roads=roads,towns=towns,towers=tow,lines=lines),ensure_ascii=False,separators=(',',':')).encode()))
open('game/data/valley.js','w').write('// Real Soon Valley data. (c) OpenStreetMap contributors, Overture Maps, Google & Microsoft open buildings, ESA WorldCover / Copernicus, Mapzen terrain tiles.\nexport default '+json.dumps(out)+'\n')
print({k:len(v)//1024 for k,v in out.items() if k!='meta'})
import pickle;pickle.dump(H,open('raw/H.pkl','wb'))
for n,(lo,la) in dict(amb=(71.936538,32.508402),sak=(71.931,32.5416),kan=(72.2495,32.6827),daep=(72.0762,32.5311),choha=(72.1388,32.5314),sakesri=(72.1281,32.53),tulaja=(72.262,32.488),naush=(72.157,32.572),khab=(72.2139,32.6219),kander=(72.2336,32.5503),cadet=(72.2374,32.5444),lawa=(71.936,32.697)).items():print(n,round(px(lo)),round(pz(la)),round(float(hat(px(lo),pz(la)))))
