# Turns full-detail Poly Haven plants (CC0) into light game plants: the real trunk and branches, thinned, and the real leaves
# gathered into small sprays that are photographed from the model itself and put back where they grew.
import bpy,json,glob,sys,os,base64,numpy as np
from mathutils import Matrix,Vector
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SRC='src/plants/';W='src/plants/work/';os.makedirs(W,exist_ok=True);CT={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def gltf(m):
    f=glob.glob(f'{SRC}{m}/*.gltf')[0];d=os.path.dirname(f)+'/';j=json.load(open(f));B=[np.fromfile(d+b['uri'],'u1') for b in j['buffers']]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride');sz=np.dtype(t).itemsize*n
        b=B[v['buffer']]
        if s and s!=sz:return np.lib.stride_tricks.as_strided(b[o:],(a['count'],s))[:,:sz].copy().view(t).reshape(-1,n)
        return b[o:o+sz*a['count']].copy().view(t).reshape(-1,n)
    out=[]
    for nd in j['nodes']:
        if 'mesh' not in nd:continue
        T=np.array(nd.get('translation',[0,0,0]));S=np.array(nd.get('scale',[1,1,1]));q=nd.get('rotation');R=np.eye(3)
        if q:R=np.array(Matrix.Rotation(0,3,'X'));from mathutils import Quaternion;R=np.array(Quaternion((q[3],q[0],q[1],q[2])).to_matrix())
        for p in j['meshes'][nd['mesh']]['primitives']:
            mt=j['materials'][p['material']];pb=mt['pbrMetallicRoughness'].get('baseColorTexture');img=d+j['images'][j['textures'][pb['index']]['source']]['uri'] if pb else None
            out.append(dict(node=nd.get('name'),mat=mt['name'],img=img,P=acc(p['attributes']['POSITION'])*S@R.T+T,uv=acc(p['attributes']['TEXCOORD_0']).astype('f8'),I=acc(p['indices']).reshape(-1,3).astype(int)))
    return out
def comps(I,n):
    e=np.concatenate([I[:,:2],I[:,1:]]);g=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n));return connected_components(g,False)
def kmeans(X,k,it=18,seed=1):
    r=np.random.default_rng(seed);C=X[r.choice(len(X),k,False)]
    from scipy.spatial import cKDTree
    for _ in range(it):
        l=cKDTree(C).query(X)[1];s=np.zeros((k,3));np.add.at(s,l,X);c=np.bincount(l,minlength=k);C=np.where(c[:,None]>0,s/np.maximum(c,1)[:,None],X[r.choice(len(X),k)])
    return C,cKDTree(C).query(X)[1]
def mesh(P,uv,I,img,name='m',emit=True,ao=.12):
    me=bpy.data.meshes.new(name);u,inv=np.unique(I,return_inverse=True);P2=P[u];I2=inv.reshape(-1,3);me.from_pydata([],[],[]);me.vertices.add(len(P2));me.vertices.foreach_set('co',P2.astype('f4').ravel());me.loops.add(I2.size);me.loops.foreach_set('vertex_index',I2.ravel().astype('i4'));me.polygons.add(len(I2));me.polygons.foreach_set('loop_start',np.arange(0,I2.size,3,dtype='i4'));me.polygons.foreach_set('loop_total',np.full(len(I2),3,'i4'))
    l=me.uv_layers.new(name='u');U=uv[I.ravel()].copy();U[:,1]=1-U[:,1];l.data.foreach_set('uv',U.astype('f4').ravel());me.update();me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    mt=bpy.data.materials.new(name);mt.use_nodes=True;N=mt.node_tree.nodes;L=mt.node_tree.links;N.clear();O=N.new('ShaderNodeOutputMaterial');tx=N.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(img,check_existing=True);em=N.new('ShaderNodeEmission');A=N.new('ShaderNodeAmbientOcclusion');A.inputs['Distance'].default_value=ao;A.samples=8;mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(0,0,0,1)
    L.new(A.outputs['AO'],mx.inputs[0]);L.new(tx.outputs['Color'],mx.inputs[7]);L.new(mx.outputs[2],em.inputs['Color']);tr=N.new('ShaderNodeBsdfTransparent');ms=N.new('ShaderNodeMixShader');bw=N.new('ShaderNodeRGBToBW');L.new(tx.outputs['Color'],bw.inputs[0]);b2=N.new('ShaderNodeMath');b2.operation='GREATER_THAN';b2.inputs[1].default_value=.012;L.new(bw.outputs[0],b2.inputs[0]);al0=N.new('ShaderNodeMath');al0.operation='GREATER_THAN';al0.inputs[1].default_value=.5;L.new(tx.outputs['Alpha'],al0.inputs[0]);al=N.new('ShaderNodeMath');al.operation='MULTIPLY';L.new(al0.outputs[0],al.inputs[0]);L.new(b2.outputs[0],al.inputs[1]);L.new(al.outputs[0],ms.inputs[0]);L.new(tr.outputs[0],ms.inputs[1]);L.new(em.outputs[0],ms.inputs[2]);L.new(ms.outputs[0],O.inputs['Surface']);me.materials.append(mt);o['x']=name;return o
def tonormal(objs):
    # same picture again, but showing which way each leaf faces (towards the camera)
    for o in objs:
        N=o.data.materials[0].node_tree.nodes;L=o.data.materials[0].node_tree.links;em=[n for n in N if n.type=='EMISSION'][0];g=N.new('ShaderNodeNewGeometry');sc=N.new('ShaderNodeVectorMath');sc.operation='MULTIPLY_ADD';sc.inputs[1].default_value=(.5,.5,.5);sc.inputs[2].default_value=(.5,.5,.5);L.new(g.outputs['Normal'],sc.inputs[0]);L.new(sc.outputs[0],em.inputs['Color'])
    bpy.context.scene.view_settings.view_transform='Raw'
def shoot(objs,c,ax,ay,hw,hh,path,w=512,h=512,raw=False):
    # orthographic picture: ax is right, ay is up in the picture
    s=bpy.context.scene;az=np.cross(ax,ay);cam=bpy.data.objects.get('cam')
    if not cam:cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(cam);s.camera=cam
    cam.data.type='ORTHO';cam.data.ortho_scale=2*max(hw,hh*w/h) if w>=h else 2*max(hh,hw*h/w);M=np.eye(4);M[:3,0]=ax;M[:3,1]=ay;M[:3,2]=az;M[:3,3]=c+az*20;cam.matrix_world=Matrix(M.tolist());cam.data.clip_end=60
    s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=32;s.cycles.max_bounces=33;s.render.film_transparent=True;s.view_settings.view_transform='Raw' if raw else 'Standard';s.render.resolution_x=w;s.render.resolution_y=h;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=path;bpy.ops.render.render(write_still=True)
def reset():bpy.ops.wm.read_factory_settings(use_empty=True)
def tree(m,k,leafmat,reps=6,keepnode=None,tw=1400,bw=2200,tb=110,seed=1,extra=None):
    parts=[p for p in gltf(m) if keepnode is None or p['node']==keepnode]
    lv=[p for p in parts if leafmat in p['mat'] or (extra and extra in p['mat'])];wd=[p for p in parts if p not in lv];n=0;Ps=[];Is=[];Us=[];Im=[]
    for i,p in enumerate(lv):Ps.append(p['P']);Is.append(p['I']+n);Us.append(p['uv']);Im+=[i]*len(p['I']);n+=len(p['P'])
    P=np.concatenate(Ps);I=np.concatenate(Is);U=np.concatenate(Us);Im=np.array(Im);nc,lab=comps(I,n);cen=np.stack([np.bincount(lab,P[:,a],nc) for a in range(3)],1)/np.bincount(lab,minlength=nc)[:,None];used=np.unique(lab[I[:,0]]);print(m,'leaves',len(used),'tris',len(I),flush=True)
    C,l=kmeans(cen[used],k,seed=seed);cl=np.full(nc,-1);cl[used]=l;tc=cl[lab[I[:,0]]];mid=P[np.unique(I)].mean(0);top=P[:,1].max();cards=[];info=[]
    for q in range(k):
        t=I[tc==q]
        if len(t)<12:info.append(None);continue
        V=P[np.unique(t)];c=V.mean(0);X=V-c;w,E=np.linalg.eigh(X.T@X/len(X));E=E[:,::-1].T.copy()
        o=c-np.array([mid[0],min(mid[1],c[1])-.4,mid[2]]);o/=np.linalg.norm(o)+1e-9
        # stem end inward and down, tip outward
        a=E[0] if abs(E[0]@o)>.35 else (E[0]+o*np.sign(E[0]@o+1e-9)*.6);a=a/np.linalg.norm(a);a=a*np.sign(a@o+1e-9);b=E[1]-a*(E[1]@a);b/=np.linalg.norm(b);d=np.cross(a,b);S=np.stack([a,b,d]);Y=X@S.T;lo=np.percentile(Y,.6,0);hi=np.percentile(Y,99.4,0);info.append(dict(c=c+((lo+hi)/2)@S,S=S,h=(hi-lo)/2,n=len(t)))
    ok=[i for i,x in enumerate(info) if x];med=np.median([info[i]['n'] for i in ok]);rk=sorted(ok,key=lambda i:abs(info[i]['n']-med*1.15)+med*.8*abs(info[i]['h'][1]/info[i]['h'][0]-.8))[:reps];reset()
    for r,i in enumerate(rk):
        reset();x=info[i];t=np.where(tc==i)[0];ob=[mesh(P,U,I[t[Im[t]==j]],lv[j]['img'],'l%d'%j) for j in np.unique(Im[t])];S=x['S'];shoot(ob,x['c'],S[1],S[0],x['h'][1]*1.04,x['h'][0]*1.04,f'{W}{m}_{seed}_{r}.png') if False else None
        # stretch so that the spray fills its square
        s=bpy.context.scene;h=max(x['h'][0],x['h'][1])*1.04
        Q=np.eye(4)
        for o in ob:
            me=o.data;co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=(co.reshape(-1,3)-x['c'])@S.T;co=np.stack([co[:,1]/x['h'][1],co[:,0]/x['h'][0],np.cross([0,1,0],[1,0,0])[2]*-co[:,2]/h],1);me.vertices.foreach_set('co',(co*1.0).astype('f4').ravel());me.update()
        shoot(ob,np.zeros(3),np.array([1.,0,0]),np.array([0,1.,0]),1.04,1.04,f'{W}{m}_{seed}_{r}.png');tonormal(ob);shoot(ob,np.zeros(3),np.array([1.,0,0]),np.array([0,1.,0]),1.04,1.04,f'{W}{m}_{seed}_{r}_n.png',raw=True)
    rng=np.random.default_rng(seed)
    for i in ok:
        x=info[i];S=x['S'];h=x['h']*1.04
        for a2,h2 in((1,h[1]),(2,max(h[2],h[1]*.55))):cards.append(dict(c=x['c'],a=S[0]*h[0],b=S[a2]*h2,r=int(rng.integers(reps))))
    # wood
    reset();wood=[]
    for p,tg in zip(wd,[None]*len(wd)):
        I0=p['I']
        if 'branch' in p['mat'] or 'twig' in p['mat'] or m=='searsia_lucida':   # thousands of separate twigs: keep the ones long enough to notice
            key=np.unique(np.round(p['P'],4),axis=0,return_inverse=True)[1].ravel();nc,lb=comps(key[I0],key.max()+1);tl=lb[key[I0[:,0]]];lo=np.full((nc,3),1e9);hi=-lo;cc=p['P'][I0].mean(1);np.minimum.at(lo,tl,cc);np.maximum.at(hi,tl,cc);L=np.linalg.norm(np.maximum(hi-lo,0),axis=1);keep=np.argsort(-L)[:tb];I0=I0[np.isin(tl,keep)];print('  pieces',nc,'kept',len(keep),'shortest',round(float(L[keep[-1]]),2))
        o=mesh(p['P'],p['uv'],I0,p['img'],p['mat']);n0=len(I0);tg=bw if 'branch' in p['mat'] or 'twig' in p['mat'] else tw
        bpy.context.view_layer.objects.active=o;o.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004);bpy.ops.object.mode_set(mode='OBJECT')
        d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tg/n0);ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();me.calc_loop_triangles();lt=me.loop_triangles;Ix=np.empty(len(lt)*3,'i4');lt.foreach_get('loops',Ix);Vx=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',Vx);co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);nr=np.array([x.vector[:] for x in me.corner_normals]);uv=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',uv)
        wood.append(dict(P=co.reshape(-1,3)[Vx[Ix]],N=nr[Ix],U=uv.reshape(-1,2)[Ix],img=p['img'],mat=p['mat']));print('  wood',p['mat'],n0,'->',len(lt),flush=True);bpy.data.objects.remove(o)
    np.save(f'{W}{m}_{seed}.npy',dict(cards=cards,wood=wood,top=top,mid=mid,reps=reps),allow_pickle=True);print(m,'cards',len(cards),'height',round(float(top),2),flush=True)
def sprig(m,node,name):
    ps=[p for p in gltf(m) if p['node']==node];reset();V=np.concatenate([p['P'] for p in ps]);lo,hi=V.min(0),V.max(0);c=(lo+hi)/2;h=(hi-lo)/2*1.03;ob=[]
    ax=0 if h[0]>h[2] else 2
    for p in ps:
        q=(p['P']-c)/np.array([h[ax],h[1],h[ax]]);q=q if ax==0 else np.stack([-q[:,2],q[:,1],q[:,0]],1);ob.append(mesh(q,p['uv'],p['I'],p['img'],'s',ao=.2))
    X=np.array([1.,0,0]);Y=np.array([0,1.,0]);shoot(ob,np.zeros(3),X,Y,1,1,f'{W}{name}.png');tonormal(ob);shoot(ob,np.zeros(3),X,Y,1,1,f'{W}{name}_n.png',raw=True);print(name,'size',h*2,sum(len(p['I']) for p in ps),flush=True)
J={'a':lambda:tree('tree_small_02',300,'leaves',6),'b':lambda:tree('island_tree_02',240,'leaves',6),'j':lambda:tree('jacaranda_tree',420,'leaves',6),
 'c':lambda:[tree('searsia_lucida',44,'leaves',4 if n=='a' else 1,keepnode=f'searsia_lucida_{n}_LOD0',tw=600,tb=24,seed=i+1,extra='twigs') for i,n in enumerate('ac')],'s':lambda:[sprig('shrub_04','shrub_04','spr0'),sprig('shrub_03','shrub_03_a','spr1'),sprig('shrub_03','shrub_03_c','spr2'),sprig('shrub_02','shrub_02_a','spr3'),sprig('shrub_02','shrub_02_c','spr4')]+[sprig('grass_bermuda_01','grass_bermuda_01_'+n,'gb'+str(i)) for i,n in enumerate(['medium_a','medium_c','medium_e','dead_a','small_a','single_a'])]+[sprig('grass_medium_01','grass_medium_01_'+n+'_LOD0','gm'+str(i)) for i,n in enumerate(['mid_a','mid_b','tall_a','large_a','small_a'])]+[sprig('periwinkle_plant','periwinkle_plant_0%d_LOD0'%n,'pw%d'%n) for n in(1,4)]}
if __name__=='__main__':J[sys.argv[1]]()
