# Streets: works out the lanes inside each settlement from the gaps between the real building footprints,
# then clears any building that still touches a road.
import numpy as np,math,heapq,time
from numba import njit
from scipy.ndimage import distance_transform_edt,label,binary_dilation,binary_erosion
from PIL import Image,ImageDraw
import shapely
HW=[3.7,3.1,2.3,1.3,2.2,1.5]      # half widths; 4 = village street, 5 = narrow gali
S=2.5
@njit(cache=True)
def dijk(cost,src):
    h,w=cost.shape;D=np.full(h*w,1e18);P=np.full(h*w,-1,np.int32);c=cost.ravel()
    q=[(0.0,0)];q.pop()
    for k in np.nonzero(src.ravel())[0]:
        D[k]=0;heapq.heappush(q,(0.0,k))
    order=np.empty(h*w,np.int32);n=0;done=np.zeros(h*w,np.uint8)
    while q:
        d,k=heapq.heappop(q)
        if done[k]:continue
        done[k]=1;order[n]=k;n+=1;y=k//w;x=k%w
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                if dx==0 and dy==0:continue
                a=y+dy;b=x+dx
                if a<0 or b<0 or a>=h or b>=w:continue
                m=a*w+b
                if done[m]:continue
                nd=d+.5*(c[k]+c[m])*(1.41421356 if dx and dy else 1.)
                if nd<D[m]:D[m]=nd;P[m]=k;heapq.heappush(q,(nd,m))
    return D,P,order[:n]
@njit(cache=True)
def flow(P,start,wall,own):
    F=np.zeros(P.size,np.int32)
    for i in range(start.size):
        k=start[i];ok=True;out=False
        while k>=0:
            if wall[k]==0:out=True
            elif out:ok=False;break
            k=P[k]
        if not ok:continue
        k=start[i];out=False
        while k>=0:
            if wall[k]==0:out=True
            if out:F[k]+=1
            k=P[k]
    return F
def quads(R):
    c,s=np.cos(R[:,4]),np.sin(R[:,4]);hw,hd=R[:,2]/2,R[:,3]/2
    return np.stack([np.c_[R[:,0]+a*hw*c-b*hd*s,R[:,1]+a*hw*s+b*hd*c] for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],1)
def make(roads,R,lakes,H,CX,CZ,WX,WZ):
    t0=time.time();g=40;gw,gh=int(WX/g)+2,int(WZ/g)+2;C=np.zeros((gh,gw),int);np.add.at(C,((R[:,1]/g).astype(int),(R[:,0]/g).astype(int)),1)
    lab,n=label(binary_dilation(C>=2,iterations=1),np.ones((3,3)));bl=lab[(R[:,1]/g).astype(int),(R[:,0]/g).astype(int)]
    lines=[];
    for c,nm,q in roads:
        p=np.cumsum(np.array(q).reshape(-1,2),0)/2;lines.append((c,p))
    bb=np.array([[p[:,0].min(),p[:,1].min(),p[:,0].max(),p[:,1].max()] for _,p in lines]);Q=quads(R);new=[];cnt=0
    tree=shapely.STRtree([shapely.LineString(p) for _,p in lines])
    for L in range(1,n+1):
        ids=np.nonzero(bl==L)[0]
        if len(ids)<14:continue
        x0,z0=R[ids,:2].min(0);x1,z1=R[ids,:2].max(0);m=50
        while m<700:
            hit=tree.query(shapely.box(x0-m+15,z0-m+15,x1+m-15,z1+m-15),predicate='intersects')
            if len(hit):break
            m*=1.8
        x0=max(x0-m,5);z0=max(z0-m,5);x1=min(x1+m,WX-5);z1=min(z1+m,WZ-5);w,h=int((x1-x0)/S)+1,int((z1-z0)/S)+1
        f=lambda p:[((a-x0)/S,(b-z0)/S) for a,b in p]
        im=Image.new('L',(w,h));d=ImageDraw.Draw(im);near=np.nonzero((R[:,0]>x0-30)&(R[:,0]<x1+30)&(R[:,1]>z0-30)&(R[:,1]<z1+30))[0]
        for i in near:d.polygon(f(Q[i]),fill=1)
        wall=np.asarray(im).copy();rd=Image.new('L',(w,h));dr=ImageDraw.Draw(rd)
        for i in hit:dr.line(f(lines[i][1]),fill=1)
        rd=np.asarray(rd)>0;wall[rd]=0;lk=Image.new('L',(w,h));dl=ImageDraw.Draw(lk)
        for l in lakes:dl.polygon(f(l['p']),fill=1)
        dist=distance_transform_edt(wall==0)*S;yy,xx=np.mgrid[0:h,0:w];hi=H[np.clip(((yy*S+z0)/CZ).astype(int),0,H.shape[0]-2),np.clip(((xx*S+x0)/CX).astype(int),0,H.shape[1]-2)]
        gz,gx=np.gradient(hi);sl=np.hypot(gx,gz)/S;rnd=np.random.default_rng(L).random((h//9+2,w//9+2)).repeat(9,0).repeat(9,1)[:h,:w]
        cost=1+7/np.maximum(dist,1)+np.minimum(sl*8,6)+rnd*.8;deep=binary_erosion(wall>0,np.ones((3,3)));cost[wall>0]=11;cost[deep]=80;wall=deep.astype('u1');cost[np.asarray(lk)>0]=400;cost[rd]=.2
        st=((R[ids,1]-z0)/S).astype(np.int32)*w+((R[ids,0]-x0)/S).astype(np.int32)
        for it in range(3):
            D,P,_=dijk(cost,rd);F=flow(P,st,wall.ravel(),0);
            if it<2:cost2=cost.copy();cost2[(F.reshape(h,w)>=6)&~rd]*=.4;cost=np.where(rd,.2,cost2)
        lane=(F>=3)&~rd.ravel();par=P
        # loops: join neighbouring branches where the way round is long
        D2,P2,_=dijk(np.where(wall>0,70,cost),((lane|rd.ravel()).reshape(h,w)))
        org=np.arange(h*w);
        for k in np.argsort(D2,kind='stable'):
            if P2[k]>=0:org[k]=org[P2[k]]
        o=org.reshape(h,w);d2=D2.reshape(h,w);links={}
        for dy,dx in((0,1),(1,0)):
            a=o[:h-dy,:w-dx];b=o[dy:,dx:];tot=d2[:h-dy,:w-dx]+d2[dy:,dx:];yy,xx=np.nonzero((a!=b)&(tot<75)&(tot>10))
            for y,x in zip(yy,xx):
                A,B=int(a[y,x]),int(b[y,x])
                if math.hypot(A//w-B//w,A%w-B%w)<9:continue
                k=(y//26,x//26)
                if k not in links or links[k][0]>tot[y,x]:links[k]=(tot[y,x],y*w+x,(y+dy)*w+x+dx,A,B)
        extra=[]
        def up(k,N=400):
            r={};i=0
            while k>=0 and i<N:r[k]=i;k=par[k];i+=1
            return r
        for tot,k1,k2,A,B in sorted(links.values()):
            u=up(A);j=0;k=B
            while k>=0 and k not in u and j<400:k=par[k];j+=1
            if k in u and j+u[k]<45:continue
            pa=[k1]
            while P2[pa[-1]]>=0:pa.append(P2[pa[-1]])
            pb=[k2]
            while P2[pb[-1]]>=0:pb.append(P2[pb[-1]])
            path=pa[::-1]+pb
            if wall.ravel()[path].any():continue
            if rd.ravel()[path[0]] and rd.ravel()[path[-1]]:
                a,b=path[0],path[-1]
                if math.hypot(a//w-b//w,a%w-b%w)<30:continue
            q=np.array(path);qx,qz=(q%w)*S+x0,(q//w)*S+z0;nb=((np.abs(R[ids,0][:,None]-qx[None,::4])<16)&(np.abs(R[ids,1][:,None]-qz[None,::4])<16)).any(1).sum()
            if nb<max(3,len(path)*S/22):continue
            extra.append(path)
        # chains between junctions
        ch=np.zeros(h*w,int);K=np.nonzero(lane)[0]
        for k in K:
            if P[k]>=0:ch[P[k]]+=1
        jn=set(k for k in K if ch[k]!=1)
        for e in extra:jn.add(e[0]);jn.add(e[-1])
        def pt(k):return((k%w)*S+x0,(k//w)*S+z0)
        def snap(k):
            p=shapely.Point(pt(k));i=hit[np.argmin(shapely.distance(tree.geometries[hit],p))];ln=tree.geometries[i];q=ln.interpolate(ln.project(p));return(q.x,q.y)
        def emit(path,c):
            q=[snap(k) if rd.ravel()[k] and i in(0,len(path)-1) else pt(k) for i,k in enumerate(path)]
            q=np.array(q)
            if len(q)>4:
                for _ in range(3):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
            ln=shapely.LineString(q).simplify(.55)
            if ln.length>4:new.append((c,shapely.get_coordinates(ln)))
        for s0 in list(jn):
            if not lane[s0]:continue
            path=[s0];k=P[s0]
            while k>=0:
                path.append(k)
                if not lane[k] or k in jn:break
                k=P[k]
            emit(path,4 if F[path[len(path)//2]]>=45 else 5)
        for e in extra:emit(e,5)
        cnt+=1
    print('settlements',cnt,'new streets',len(new),'km',sum(np.hypot(*np.diff(p,axis=0).T).sum() for _,p in new)/1000,'pts',sum(len(p) for _,p in new),round(time.time()-t0),'s')
    return new
def clear(roads_xy,R):
    """push, shrink or drop buildings until none overlaps a road"""
    seg=[];cl=[]
    for c,p in roads_xy:
        for a,b in zip(p[:-1],p[1:]):seg.append((a,b));cl.append(c)
    G=shapely.linestrings(np.array(seg));cl=np.array(cl);hw=np.array(HW)[cl]+np.array([1.2,.9,.5,.3,.35,.25])[cl];tr=shapely.STRtree(G)
    R=R.copy();todo=np.arange(len(R));moved=set();shr=set();first=None
    for it in range(7):
        q=shapely.polygons(quads(R[todo]));a,b=tr.query(q,predicate='dwithin',distance=5.2);d=shapely.distance(q[a],G[b]);pen=hw[b]-d;k=pen>.02;a,b,pen=a[k],b[k],pen[k]
        if first is None:
            first=len(np.unique(a));w2=np.array(HW)[cl];old=len(np.unique(a[(w2[b]-d[k])>0]));print('touching a road at the start',old,'(with verge',first,')')
        if not len(a):todo=todo[:0];break
        bad=np.unique(a)
        for u in bad:
            i=todo[u];m=a==u;mv=np.zeros(2)
            for s,p in zip(b[m],pen[m]):
                A,B=np.array(seg[s][0]),np.array(seg[s][1]);e=B-A;t=np.clip(((R[i,:2]-A)@e)/max(e@e,1e-6),0,1);n=R[i,:2]-(A+t*e);l=np.hypot(*n)
                if l<.3:n=np.array([-e[1],e[0]]);l=np.hypot(*n)+1e-9
                ru=np.array([math.cos(R[i,4]),math.sin(R[i,4])]);ext=abs(n@ru)/l*R[i,2]/2+abs(n@np.array([-ru[1],ru[0]]))/l*R[i,3]/2
                need=max(p,hw[s]+ext-l if t not in(0,1) else p);v=n/l*min(need,9)
                pr=mv@(n/l)
                if pr<need:mv+=(n/l)*(min(need,9)-max(pr,0))
            if it in(0,1):R[i,:2]+=mv*.55;R[i,2:4]=np.maximum(R[i,2:4]-pen[m].max()*.45,2.4);moved.add(i)
            elif it<5:R[i,:2]+=mv*.6;R[i,2:4]*=.84;shr.add(i)
        todo=todo[bad]
    # anything still blocking a road, or squeezed to nothing, goes
    bad=np.zeros(len(R),bool);bad[todo]=True;bad|=(R[:,2]<2.4)|(R[:,3]<2.2)
    print('moved or trimmed',len(moved),'of which hard',len(shr),'removed',bad.sum());return R[~bad]
def check(roads_xy,R):
    G=[shapely.LineString(p) for _,p in roads_xy];tr=shapely.STRtree(G);w=np.array([HW[c] for c,_ in roads_xy]);q=shapely.polygons(quads(R));a,b=tr.query(q,predicate='dwithin',distance=4);d=shapely.distance(q[a],tr.geometries[b]);return len(np.unique(a[d<w[b]-.02]))
