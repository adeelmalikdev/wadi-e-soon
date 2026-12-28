// Street furniture: concrete power poles with sagging wires and lamps along every village street, plus the everyday clutter beside them.
import * as T from '../lib/three.module.min.js';
import {G,HW,hash,ground,roadAt,eachBuilding,clamp} from './geo.js';
import {Kit,addSolid,solid,solids} from './build.js';
const col=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},R=430,CAP=420;
function poleGeo(){const k=new Kit(),c=col('#a9a196'),d=col('#4a4640'),w=col('#d8d4c8');k.lathe(0,-.6,0,[[.17,0],[.105,8.9],[0,8.9]],c,8,11);k.box(0,0,.95,.05,0,7.95,8.05,d);for(const x of[-.85,-.35,.35,.85])k.lathe(x,8.05,0,[[.035,0],[.06,.05],[.035,.09],[.06,.13],[.02,.2],[0,.2]],w,6);k.box(0,.12,.13,.09,0,1.9,2.3,col('#8d9aa0'));return k.geo()}
function lampGeo(){const k=new Kit(),d=col('#5b5f60');for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6,f=t=>[0,6.6+Math.sin(t*1.5)*.55,t*1.7],p=f(a),q=f(b);k.box(0,(p[2]+q[2])/2,.022,(q[2]-p[2])/2+.02,0,Math.min(p[1],q[1])-.02,Math.max(p[1],q[1])+.02,d)}k.box(0,1.85,.09,.24,0,7.08,7.17,d,0,0,d,15);k.box(0,1.88,.07,.19,0,7.04,7.08,col('#ffe2ad'),6,0,col('#ffe2ad'),15,true);return k.geo()}
const PROPS=[k=>{ // charpoy: a string bed on four turned legs
    const w=col('#7a4a26'),r=col('#c9b083');for(const x of[-.42,.42])for(const z of[-.92,.92])k.lathe(x,0,z,[[.03,0],[.045,.12],[.03,.2],[.05,.42],[.03,.5],[0,.52]],w,8);for(const x of[-.42,.42])k.box(x,0,.025,.92,0,.38,.43,w);for(const z of[-.92,.92])k.box(0,z,.42,.025,0,.38,.43,w);k.box(0,0,.4,.9,0,.395,.415,r,9);k.box(0,-.72,.3,.14,0,.415,.52,col('#8e2f3c'),9)},
  k=>{ // clay water pots
    const c=[col('#a85a36'),col('#b86a42'),col('#8f4a2c')];[[0,0,1],[.42,.1,.85],[.16,.42,.75],[-.35,.25,.6]].forEach((q,i)=>k.lathe(q[0],0,q[1],[[.1,0],[.21,.1],[.25,.24],[.18,.38],[.09,.44],[.09,.5],[.13,.53],[.1,.53],[0,.47]].map(p=>[p[0]*q[2],p[1]*q[2]]),c[i%3],14))},
  k=>{ // stacked bricks
    const c=col('#a5563c');for(let y=0;y<6;y++)for(let i=0;i<4-(y>4?2:0);i++)k.box((y&1?0:(i-1.5)*.24),(y&1?(i-1.5)*.24:0),y&1?.5:.112,y&1?.112:.5,0,y*.115,y*.115+.11,c.map(v=>v*(.8+.4*hash(i,y,3))),0,i+y*5)},
  k=>{ // oil drum and jerry cans
    k.lathe(0,0,0,[[.29,0],[.29,.28],[.305,.3],[.29,.32],[.29,.58],[.305,.6],[.29,.62],[.29,.88],[.26,.88],[.26,.86],[0,.86]],col('#28508a'),18);k.box(.52,.1,.11,.17,.3,0,.42,col('#4c5a34'));k.box(.5,-.3,.1,.16,-.2,0,.4,col('#c9b23a'))},
  k=>{ // firewood and dry stalks
    for(let i=0;i<16;i++){const y=.06+(i/5|0)*.12,z=((i%5)-2)*.14;k.box((hash(i,1)-.5)*.2,z,.75+hash(i,2)*.2,.05,(hash(i,3)-.5)*.12,y,y+.1,col(['#7d5c3c','#6a4a30','#8d6c48'][i%3]))}}];
export class Street{
  constructor(scene,mat,sky){this.scene=scene;this.at=null;this.own=[];this.roads=new Map();this.sky=sky;const im=(g,n,sh=true)=>{const m=new T.InstancedMesh(g,mat,n);m.count=0;m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;scene.add(m);return m};
    this.pole=im(poleGeo(),CAP);this.lamp=im(lampGeo(),CAP);this.props=PROPS.map(f=>{const k=new Kit();f(k);return im(k.geo(),60)});
    this.wire=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#17181a',transparent:true,opacity:.8}));this.wire.frustumCulled=false;this.wire.layers.set(1);scene.add(this.wire);
    this.pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,uniforms:{n:sky.u.uNight},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float n;void main(){float d=length(u);float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vec3(1.,.66,.30)*a*.30*n,1.);}'});
    this.pool=new T.InstancedMesh(new T.PlaneGeometry(1,1,6,6).rotateX(-Math.PI/2),this.pm,CAP);this.pool.count=0;this.pool.frustumCulled=false;this.pool.layers.set(1);scene.add(this.pool);
    this.T=G.towns.filter(t=>t.n>=60).map(t=>[t.x,t.z,150+Math.sqrt(t.n)*(t.size===2?17:13)])}
  town(x,z){for(const t of this.T)if((x-t[0])**2+(z-t[1])**2<t[2]**2)return true;return false}
  // Poles for one road, worked out once: evenly spaced, on one side, never in a carriageway or a wall.
  plan(r,id){let L=this.roads.get(id);if(L)return L;L=[];this.roads.set(id,L);if(r.c===3||r.c===5||r.len<22)return L;const side=hash(r.x0,r.z1,4)<.5?1:-1,p=r.p;let d=9,k=0;for(let i=2;i<p.length;i+=2){const ax=p[i-2],az=p[i-1],dx=p[i]-ax,dz=p[i+1]-az,l=Math.hypot(dx,dz);while(d<l){const x=ax+dx*d/l,z=az+dz*d/l,nx=dz/l,nz=-dx/l;d+=33;k++;if(!this.town(x,z)){L.push(null);continue}let ok=null;for(const o of[.45,.9,1.5]){const X=x+nx*side*(HW[r.c]+o),Z=z+nz*side*(HW[r.c]+o),q=roadAt(X,Z);if(q.d<HW[q.c]+.25)continue;let hit=false;eachBuilding(X,Z,22,b=>{if(hit)return;const A=G.b.a[b]/255*Math.PI,c=Math.cos(A),s=Math.sin(A),u=X-G.b.x[b],v=Z-G.b.z[b];if(Math.abs(u*c+v*s)<G.b.w[b]/4+.3&&Math.abs(-u*s+v*c)<G.b.d[b]/4+.3)hit=true});if(!hit){ok=[X,Z];break}}
        L.push(ok&&{x:ok[0],z:ok[1],a:Math.atan2(-nx*side,-nz*side),lamp:r.c<3||k%2===0,k});
        // clutter on the other side of the street
        const h=hash(x|0,z|0,8);if(h<.5&&r.c>1){const o=HW[r.c]+.75,X=x-nx*side*o+dx/l*9,Z=z-nz*side*o+dz/l*9,q=roadAt(X,Z);let hit=q.d<HW[q.c]+.5;eachBuilding(X,Z,22,b=>{if(hit)return;const A=G.b.a[b]/255*Math.PI,c=Math.cos(A),s=Math.sin(A),u=X-G.b.x[b],v=Z-G.b.z[b];if(Math.abs(u*c+v*s)<G.b.w[b]/4+.7&&Math.abs(-u*s+v*c)<G.b.d[b]/4+.7)hit=true});if(!hit)(this.junk||=new Map()).set((X|0)+','+(Z|0),{x:X,z:Z,a:Math.atan2(dx,dz)+(h*97%1-.5)*.4,t:h*10%1*5|0})}}d-=l}return L}
  update(c){if(this.at&&Math.hypot(c.x-this.at.x,c.z-this.at.z)<70)return;this.at={x:c.x,z:c.z};for(const[k,b]of this.own){const a=solids.get(k);if(a){const i=a.indexOf(b);if(i>=0)a.splice(i,1)}}this.own=[];
    const M=new T.Matrix4(),W=[],Q=[];this.poles=[];let n=0,m=0;const near=(x,z)=>(x-c.x)**2+(z-c.z)**2<R*R;
    if(this.T.some(t=>Math.hypot(t[0]-c.x,t[1]-c.z)<t[2]+R))for(const k of[0,1,2,4])for(const r of G.rc[k]){if(r.x1<c.x-R||r.x0>c.x+R||r.z1<c.z-R||r.z0>c.z+R)continue;let pv=null;for(const p of this.plan(r,r.p)){if(!p||!near(p.x,p.z)||n>=CAP){pv=null;continue}p.y??=ground(p.x,p.z);M.makeRotationY(p.a).setPosition(p.x,p.y,p.z);this.pole.setMatrixAt(n++,M);if((p.x-c.x)**2+(p.z-c.z)**2<4e4)this.poles.push(p);if(p.lamp){this.lamp.setMatrixAt(m,M);const lx=p.x+Math.sin(p.a)*2.2,lz=p.z+Math.cos(p.a)*2.2;M.makeScale(17,1,17).setPosition(lx,ground(lx,lz)+.06,lz);this.pool.setMatrixAt(m++,M)}addSolid(solid(p.x,p.z,.14,.14,0,p.y-1,p.y+8),this.own);
        if(pv&&Math.hypot(pv.x-p.x,pv.z-p.z)<60)for(const o of[-.85,-.35,.35,.85,0]){const low=o===0,A=[pv.x+Math.cos(pv.a)*o,pv.y+(low?6.2:8.22),pv.z-Math.sin(pv.a)*o],B=[p.x+Math.cos(p.a)*o,p.y+(low?6.2:8.22),p.z-Math.sin(p.a)*o],sg=low?1.1:.75;let q=A;for(let i=1;i<=7;i++){const t=i/7,e=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-sg*4*t*(1-t),A[2]+(B[2]-A[2])*t];W.push(...q,...e);q=e}}pv=p}}
    this.pole.count=n;this.lamp.count=this.pool.count=m;this.pole.instanceMatrix.needsUpdate=this.lamp.instanceMatrix.needsUpdate=this.pool.instanceMatrix.needsUpdate=true;
    this.wire.geometry.dispose();const g=this.wire.geometry=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(W.length?W:[0,-99,0,0,-99,0],3));
    const cn=PROPS.map(()=>0);for(const j of(this.junk||new Map()).values()){if((j.x-c.x)**2+(j.z-c.z)**2>190*190||cn[j.t]>=60)continue;M.makeRotationY(j.a).setPosition(j.x,ground(j.x,j.z)-.02,j.z);this.props[j.t].setMatrixAt(cn[j.t]++,M)}this.props.forEach((p,i)=>{p.count=cn[i];p.instanceMatrix.needsUpdate=true})}
}
