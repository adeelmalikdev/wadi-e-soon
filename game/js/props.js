// Small things on the campus with rounder, truer shapes: stones, flower pots, the basketball hoop's ring and net, cones, bench brackets.
// K is a Kit in the campus's own axes (x = u, y up, z = -v); colours are [r,g,b].
import {hash} from './geo.js';
import {col} from './build.js';
// a stone: a ball pushed in and out by a few broad lumps and cut flat in places, smooth all over
export function stone(K,x,y,z,r,co,seed=0,flat=.72,seg=12,rows=7){
  const cuts=[];for(let i=0;i<7;i++){const a=hash(seed,i*3+1)*6.283,b=hash(seed,i*3+2)*1.9-.75,c=Math.sqrt(Math.max(0,1-b*b));cuts.push([Math.cos(a)*c,b,Math.sin(a)*c,.76+hash(seed,i*3+3)*.2])}
  const sx=.88+hash(seed,31)*.3,sz=.88+hash(seed,32)*.3,tn=hash(seed,33)*6.28,ct=Math.cos(tn),st=Math.sin(tn),P=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const t=(j/rows)*2.2,a=i%seg/seg*6.283,d=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];let q=1;for(const c of cuts){const e=d[0]*c[0]+d[1]*c[1]+d[2]*c[2];if(e>.2){const m=c[3]/e;if(m<q)q=q*.18+m*.82}}
    const X=d[0]*q*sx*r,Z=d[2]*q*sz*r;P.push([x+X*ct-Z*st,y+d[1]*q*r*flat+r*flat*.42,z+X*st+Z*ct])}
  const B=K.p.length/3,W=seg+1,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const p=P[j*W+i],e=sub(P[j*W+(i+1)%seg],P[j*W+(i-1+seg)%seg]),f=j?sub(P[Math.min(rows,j+1)*W+i],P[(j-1)*W+i]):null;let n=[0,1,0];if(f){n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);if(n[0]*(p[0]-x)+n[1]*(p[1]-y-r*flat*.4)+n[2]*(p[2]-z)<0)n=n.map(v=>-v)}
    // a little earth has splashed up round the foot
    const h=(p[1]-y)/r,m=Math.min(1,Math.max(0,.55-h*1.5)),k=.93+hash(seed*7+i%seg,j)*.1;K.p.push(...p);K.n.push(...n);K.c.push((co[0]*k)*(1-m)+.32*m,(co[1]*k)*(1-m)+.24*m,(co[2]*k)*(1-m)+.16*m);K.u.push(i*.05,j*.05);K.f.push(0,seed,1e4,1e4)}
  for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=B+j*W+i,b=a+W;if(j)K.i.push(a,a+1,b);K.i.push(b,a+1,b+1)}}
// a bent rod through a list of points, one skin from end to end
export function rod(K,pts,r,co,n=7,st=0,shut=false){
  const N=pts.length,B=K.p.length/3;let up=[0,1,0];const nm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];let L=0;
  pts.forEach((p,i)=>{const a=shut?pts[(i-1+N-1)%(N-1)]:pts[Math.max(0,i-1)],b=shut?pts[(i+1)%(N-1)]:pts[Math.min(N-1,i+1)],d=nm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);if(!i&&Math.abs(d[1])>.9)up=[1,0,0];const e=nm(cr(up,d)),f=cr(d,e);up=f;if(i)L+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]);
    for(let k=0;k<n;k++){const t=k/n*6.2832,c=Math.cos(t),s=Math.sin(t),q=[e[0]*c+f[0]*s,e[1]*c+f[1]*s,e[2]*c+f[2]*s];K.p.push(p[0]+q[0]*r,p[1]+q[1]*r,p[2]+q[2]*r);K.n.push(...q);K.c.push(...co);K.u.push(k*.1,L);K.f.push(st,0,1e4,1e4)}});
  for(let i=0;i<N-1;i++)for(let k=0;k<n;k++){const a=B+i*n+k,b=B+i*n+(k+1)%n;K.i.push(a,b,a+n,b,b+n,a+n)}}
const SOIL=col('#4a3626');
// a glazed cement pot: small foot, belly, rolled rim, soil a little below the edge, and a stained saucer
export function pot(K,x,y,z,co){const d=co.map(v=>v*.62);K.lathe(x,y,z,[[.185,0],[.205,.012],[.205,.026],[.17,.018],[0,.018]],d,24);
  K.lathe(x,y+.016,z,[[.128,0],[.140,.02],[.156,.10],[.176,.20],[.190,.275]],co,24);K.lathe(x,y+.016,z,[[.190,.275],[.212,.282],[.219,.300],[.213,.320],[.198,.328],[.184,.322],[.176,.300]],co,24);K.lathe(x,y+.016,z,[[.176,.300],[.170,.262]],d,24);K.lathe(x,y+.016,z,[[.170,.262],[.09,.272],[0,.268]],SOIL,20)}
// traffic cone: square foot with rounded edge, one tapering shell, two reflecting sleeves, open tip
export function cone(K,x,y,z,a){const O=col('#d9531a'),D=col('#a83c10');K.box(x,z,.192,.192,a,y,y+.022,D,0);K.box(x,z,.182,.182,a,y+.022,y+.036,O,0);const r=h=>.142-.168*h;
  K.lathe(x,y+.036,z,[[.158,0],[.148,.012],[r(.03),.03],[r(.24),.24]],O,24);K.lathe(x,y+.036,z,[[r(.24)+.003,.24],[r(.385)+.003,.385]],[.80,.80,.78],24);K.lathe(x,y+.036,z,[[r(.385),.385],[r(.46),.46]],O,24);K.lathe(x,y+.036,z,[[r(.46)+.003,.46],[r(.53)+.003,.53]],[.80,.80,.78],24);K.lathe(x,y+.036,z,[[r(.53),.53],[r(.66),.66],[.026,.672],[.018,.668],[.016,.62]],O,24)}
// ring with its bracket, springy braces and a hanging net. (x,y,z) middle of the ring, dir = which way along x the board lies
export function ring(F,D,x,y,z,dir,R=.228){const c=col('#c4511c'),w=col('#e8e5dc'),n=28,pt=(a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];rod(D,Array.from({length:n+1},(_,i)=>pt(i/n*6.2832,R,0)),.0095,c,7,0,true);
  const bx=x+dir*(R+.055);D.box(bx+dir*.02,z,.012,.11,0,y-.10,y+.03,c,0);for(const s of[-1,1]){rod(D,[[bx,y,z+s*.05],[x+dir*R*.88,y-.002,z+s*R*.47]],.009,c,6);rod(D,[[bx,y-.085,z+s*.05],[x+dir*R*.72,y-.01,z+s*R*.70]],.006,c,5)}
  // net: 12 cords crossing in diamonds, drawn in toward the bottom
  const rr=h=>.215-.105*Math.sin(Math.min(1,h/.42)*1.5),m=12;for(let i=0;i<m;i++)for(const s of[-1,1]){const q=[];for(let k=0;k<=6;k++){const h=k/6*.42;q.push(pt((i+s*k*.5)/m*6.2832,rr(h),-h-.008))}rod(F,q,.0028,w,4)}}
