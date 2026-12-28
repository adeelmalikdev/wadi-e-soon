// The valley itself: real heights, roads, buildings, land cover and lakes, plus every "how high is the ground here" question.
// World units are metres: x runs east, z runs south, from the north-west corner of the map.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
export function hash(x,y,s=0){let h=(x|0)*374761393+(y|0)*668265263+(s|0)*1274126177|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,1911520717);return((h^h>>>16)>>>0)/4294967296}
export function rng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)*2-1}

export const G={};            // filled by load()
export const HW=[3.7,3.1,2.3,1.3,2.2,1.5];   // road half widths by class: highway, main, lane, track, village street, narrow gali
export const PADS=[];         // levelled ground for landmarks: {x,z,r,h}
export const SITES=[];         // places laid out by hand: {x,z,R,h(x,z,h,road),inside(x,z,pad),grass(x,z),paint(g,s)}
export const siteAt=(x,z,pad=0)=>{for(const s of SITES)if((x-s.x)**2+(z-s.z)**2<(s.R+pad)**2&&s.inside(x,z,pad))return s;return null};
const RC=64;                  // road index cell

async function gunzip(b64){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}

export async function load(progress){
  progress(.05,'Unrolling the map');
  const D=(await import('../data/valley.js')).default,M=D.meta;Object.assign(G,M);
  progress(.45,'Raising the Salt Range');
  const d=new Int16Array(await gunzip(D.hgt)),H=G.H=new Float32Array(M.NX*M.NZ);
  let first=0;
  for(let j=0,k=0;j<M.NZ;j++){first+=d[k];let v=first;H[k++]=200+v/20;for(let i=1;i<M.NX;i++){v+=d[k];H[k++]=200+v/20}}
  G.CX=M.WX/(M.NX-1);G.CZ=M.WZ/(M.NZ-1);
  G.lc=new Uint8Array(await gunzip(D.lc));
  progress(.6,'Laying the roads');
  const V=JSON.parse(new TextDecoder().decode(await gunzip(D.vec)));
  buildRoads(V.roads);G.towers=V.towers;G.lines=V.lines;
  G.towns=V.towns.map(t=>({name:t[0],ur:t[1],x:t[2],z:t[3],size:t[4],n:t[5]}));
  buildLakes(V.lakes);
  progress(.7,'Building the villages');
  const b=await gunzip(D.bld),n=M.nb;
  const fr=new Uint8Array(b,8*n,n),X=Float32Array.from(new Uint16Array(b,0,n),(v,i)=>v+(fr[i]&15)/16),Z=Float32Array.from(new Uint16Array(b,2*n,n),(v,i)=>v+(fr[i]>>4)/16);
  G.b={x:X,z:Z,w:new Uint8Array(b,4*n,n),d:new Uint8Array(b,5*n,n),a:new Uint8Array(b,6*n,n),f:new Uint8Array(b,7*n,n).slice()};
  G.bt=new Map();                     // 512 m tile -> [start,end)
  for(let i=0;i<n;i++){const k=(G.b.z[i]>>9)*1000+(G.b.x[i]>>9),r=G.bt.get(k);if(r)r[1]=i+1;else G.bt.set(k,[i,i+1])}
  // The biggest building near the middle of each village stands in as its main mosque.
  for(const t of G.towns){t.road=nearRoad(t.x,t.z,400,2)||{x:t.x,z:t.z,dx:1,dz:0,d:0,c:2};
    if(t.n<90)continue;let best=-1,ba=110;
    eachBuilding(t.x,t.z,260,i=>{const A=G.b.w[i]*G.b.d[i]/4,r=G.b.w[i]/G.b.d[i];if(A>ba&&A<700&&r<2.2){ba=A;best=i}});
    if(best>=0){G.b.f[best]=1;t.mosque=best}}
}
export function eachBuilding(x,z,r,f){for(let j=(z-r)>>9;j<=(z+r)>>9;j++)for(let i=(x-r)>>9;i<=(x+r)>>9;i++){const R=G.bt.get(j*1000+i);if(!R)continue;
  for(let k=R[0];k<R[1];k++){const a=G.b.x[k]-x,b=G.b.z[k]-z;if(a*a+b*b<r*r)f(k)}}}

/* ---------- roads ---------- */
function buildRoads(R){
  const roads=G.roads=[],idx=G.ri=new Map(),S=G.seg=[];G.ends=new Map();
  for(const [c,name,q] of R){let x=q[0],z=q[1];const p=[x/2,z/2];for(let i=2;i<q.length;i+=2){x+=q[i];z+=q[i+1];p.push(x/2,z/2)}
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,len=0;const id=roads.length;
    for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);z0=Math.min(z0,p[i+1]);z1=Math.max(z1,p[i+1]);
      if(i){const ax=p[i-2],az=p[i-1],bx=p[i],bz=p[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.1)continue;const k=S.length;S.push({ax,az,bx,bz,c,id,L,i});len+=L;
        const pad=14;for(let v=Math.floor((Math.min(az,bz)-pad)/RC);v<=Math.floor((Math.max(az,bz)+pad)/RC);v++)for(let u=Math.floor((Math.min(ax,bx)-pad)/RC);u<=Math.floor((Math.max(ax,bx)+pad)/RC);u++){
          // skip cells the segment does not come near
          const cx=(u+.5)*RC,cz=(v+.5)*RC,t=clamp(((cx-ax)*(bx-ax)+(cz-az)*(bz-az))/(L*L),0,1),ddx=ax+(bx-ax)*t-cx,ddz=az+(bz-az)*t-cz;
          if(ddx*ddx+ddz*ddz>(RC*.71+pad)**2)continue;const K=v*4096+u;let a=idx.get(K);if(!a)idx.set(K,a=[]);a.push(k)}}}
    const o={c,name,p,x0,x1,z0,z1,len};roads.push(o);(G.rc||=[[],[],[],[],[],[]])[c].push(o);
    for(const e of [0,p.length-2]){const K=Math.round(p[e])+','+Math.round(p[e+1]);let a=G.ends.get(K);if(!a)G.ends.set(K,a=[]);a.push([id,e?1:0])}}
}
const RQ={d:1e9,x:0,z:0,c:0,s:null};
// Nearest road centreline within ~14 m. Returns a shared object: copy what you keep.
export function roadAt(x,z){RQ.d=1e9;const a=G.ri.get(Math.floor(z/RC)*4096+Math.floor(x/RC));if(!a)return RQ;
  let bd=1e9;for(let n=0;n<a.length;n++){const s=G.seg[a[n]],ex=s.bx-s.ax,ez=s.bz-s.az,t=clamp(((x-s.ax)*ex+(z-s.az)*ez)/(s.L*s.L),0,1),px=s.ax+ex*t,pz=s.az+ez*t,d=(px-x)**2+(pz-z)**2;
    if(d<bd){bd=d;RQ.x=px;RQ.z=pz;RQ.c=s.c;RQ.s=s}}
  RQ.d=Math.sqrt(bd);return RQ}
export function nearRoad(x,z,R=600,maxC=3){let b=null,bd=R*R;const n=Math.ceil(R/RC),u=Math.floor(x/RC),v=Math.floor(z/RC);
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const a=G.ri.get((v+j)*4096+u+i);if(!a)continue;for(const k of a){const s=G.seg[k];if(s.c>maxC)continue;const ex=s.bx-s.ax,ez=s.bz-s.az,t=clamp(((x-s.ax)*ex+(z-s.az)*ez)/(s.L*s.L),0,1),px=s.ax+ex*t,pz=s.az+ez*t,d=(px-x)**2+(pz-z)**2;
    if(d<bd){bd=d;b={x:px,z:pz,dx:ex/s.L,dz:ez/s.L,d:Math.sqrt(d),c:s.c,seg:s}}}}
  return b}

/* ---------- lakes ---------- */
function buildLakes(L){G.lakes=L.map(l=>{const p=l.p;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,A=0,cx=0,cz=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];x0=Math.min(x0,a[0]);x1=Math.max(x1,a[0]);z0=Math.min(z0,a[1]);z1=Math.max(z1,a[1]);cx+=a[0]/p.length;cz+=a[1]/p.length}
  const o={n:l.n,l:l.l,p,x0,x1,z0,z1,cx,cz,area:Math.abs(A/2),cw:A>0};o.big=o.area>1e5;o.r=Math.hypot(x1-x0,z1-z0)/2;
  if(!o.big)PADS.push({x:(x0+x1)/2,z:(z0+z1)/2,r:o.r*.9+3,h:o.l+.3,lake:o});return o})}
export function inPoly(p,x,z){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export function lakeAt(x,z,pad=0){for(const l of G.lakes)if(x>l.x0-pad&&x<l.x1+pad&&z>l.z0-pad&&z<l.z1+pad&&(l.big||inPoly(l.p,x,z)))return l;return null}

/* ---------- heights ---------- */
export function dem(x,z){const {H,NX,NZ}=G;let u=clamp(x/G.CX,0,NX-1.001),v=clamp(z/G.CZ,0,NZ-1.001);const i=u|0,j=v|0;u-=i;v-=j;
  const i0=i>0?i-1:0,i2=i+1,i3=i+2<NX?i+2:NX-1,u2=u*u,u3=u2*u,a0=-.5*u3+u2-.5*u,a1=1.5*u3-2.5*u2+1,a2=-1.5*u3+2*u2+.5*u,a3=.5*u3-.5*u2;
  const v2=v*v,v3=v2*v,b0=-.5*v3+v2-.5*v,b1=1.5*v3-2.5*v2+1,b2=-1.5*v3+2*v2+.5*v,b3=.5*v3-.5*v2;
  const r0=(j>0?j-1:0)*NX,r1=j*NX,r2=(j+1)*NX,r3=(j+2<NZ?j+2:NZ-1)*NX;
  return b0*(H[r0+i0]*a0+H[r0+i]*a1+H[r0+i2]*a2+H[r0+i3]*a3)+b1*(H[r1+i0]*a0+H[r1+i]*a1+H[r1+i2]*a2+H[r1+i3]*a3)+b2*(H[r2+i0]*a0+H[r2+i]*a1+H[r2+i2]*a2+H[r2+i3]*a3)+b3*(H[r3+i0]*a0+H[r3+i]*a1+H[r3+i2]*a2+H[r3+i3]*a3)}
export function slope(x,z){const {H,NX,NZ}=G,i=clamp(Math.round(x/G.CX),1,NX-2),j=clamp(Math.round(z/G.CZ),1,NZ-2),k=j*NX+i;return Math.hypot(H[k+1]-H[k-1],H[k+NX]-H[k-NX])/60}
export function cover(x,z){const i=clamp(x/G.CX|0,0,G.lcW-1),j=clamp(z/G.CZ|0,0,G.lcH-1);return G.lc[j*G.lcW+i]}
// Full-detail height: survey data + small-scale relief on slopes + levelled roads, ponds and landmark sites.
export function height(x,z){
  let h=dem(x,z);const amp=smooth(.07,.45,slope(x,z));
  if(amp>0){const a=noise(x*.045,z*.045),b=noise(x*.13+7,z*.13);h+=amp*(2.1*a+.75*b+1.1*Math.abs(noise(x*.02+31,z*.055)))}
  const r=roadAt(x,z),rd=r.d;if(r.d<13){const w=HW[r.c]+(r.c<3?1:.3),t=smooth(w,w+(r.c<2?8:r.c>3?3.4:5),r.d);if(t<1)h=lerp(dem(r.x,r.z),h,t)}
  for(let i=0;i<PADS.length;i++){const p=PADS[i],dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz,R=p.r*1.7+6;if(d2<R*R){h=lerp(p.h,h,smooth(p.r,R,Math.sqrt(d2)));if(p.lake&&inPoly(p.lake.p,x,z))h=p.lake.l-1.1}}
  for(const s of SITES)if((x-s.x)**2+(z-s.z)**2<s.R*s.R)h=s.h(x,z,h,rd);
  return h}
// Heights on the same 3.2 m lattice the nearest terrain mesh is drawn with, so feet and wheels touch what you see.
export const LEAF=128,NSEG=40;const STEP=LEAF/NSEG,W=NSEG+3,cache=new Map();
export function lattice(ix,iz){const K=iz*1024+ix;let a=cache.get(K);if(a){return a}
  a=new Float32Array(W*W);const ox=ix*LEAF-STEP,oz=iz*LEAF-STEP;for(let j=0,k=0;j<W;j++)for(let i=0;i<W;i++)a[k++]=height(ox+i*STEP,oz+j*STEP);
  if(cache.size>700){let n=0;for(const q of cache.keys()){cache.delete(q);if(++n>200)break}}
  cache.set(K,a);return a}
export function ground(x,z){x=clamp(x,1,G.WX-1);z=clamp(z,1,G.WZ-1);const ix=x/LEAF|0,iz=z/LEAF|0,a=lattice(ix,iz);let u=(x-ix*LEAF)/STEP,v=(z-iz*LEAF)/STEP;const i=Math.min(u|0,NSEG-1),j=Math.min(v|0,NSEG-1);u-=i;v-=j;
  const k=(j+1)*W+i+1,h00=a[k],h10=a[k+1],h01=a[k+W],h11=a[k+W+1];
  return u+v<1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v)}
export function normal(x,z,o,e=1.6){const a=ground(x+e,z)-ground(x-e,z),b=ground(x,z+e)-ground(x,z-e);o.set(-a/(2*e),1,-b/(2*e)).normalize();return o}

/* ---------- farm plots: an irregular patchwork wherever the land-cover map says cropland ---------- */
export const PLOT=58;
const jit=(i,j,s)=>(hash(i,j,s)-.5)*26;
export const corner=(i,j)=>[i*PLOT+jit(i,j,5),j*PLOT+jit(i,j,6)];
// 0 none, 1 wheat, 2 ploughed, 3 cauliflower, 4 mustard, 5 fallow
export function plot(i,j){const c=corner(i,j),d=corner(i+1,j+1),x=(c[0]+d[0])/2,z=(c[1]+d[1])/2,k=cover(x,z);if(k!==3||slope(x,z)>.16)return 0;const h=hash(i,j,9);return h<.36?1:h<.56?2:h<.74?3:h<.84?4:5}
export function plotAt(x,z){const i=Math.floor(x/PLOT),j=Math.floor(z/PLOT);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const A=corner(i+a,j+b),B=corner(i+a+1,j+b),C=corner(i+a+1,j+b+1),D=corner(i+a,j+b+1);if(inPoly([A,B,C,D],x,z)){
  const t=plot(i+a,j+b);if(!t)return null;let e=1e9;const q=[A,B,C,D];for(let n=0;n<4;n++){const p=q[n],r=q[(n+1)%4],L=Math.hypot(r[0]-p[0],r[1]-p[1]);e=Math.min(e,Math.abs((r[0]-p[0])*(z-p[1])-(r[1]-p[1])*(x-p[0]))/L)}return{t,edge:e,i:i+a,j:j+b,dir:hash(i+a,j+b,11)<.5}}}return null}
export const lonlat=(x,z)=>[G.lo0+x/G.mx,G.la1-z/G.mz];
