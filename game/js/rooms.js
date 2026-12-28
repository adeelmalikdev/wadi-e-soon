// The insides of the college: partitions, doors on hinges, glass, and furniture that is only there while you are close.
// Rooms are laid out from their doors: each numbered door gets its own room, and a partition never cuts a window (at worst it meets the middle post of one).
import * as T from '../lib/three.module.min.js';
import {clamp,lerp,smooth,hash} from './geo.js';
import {Kit,col} from './build.js';
const CREAM=col('#efe6cf'),TILE=col('#e9e6de'),WHITE=col('#efeeea'),IRON=col('#34383a'),STEEL=col('#a9adae'),WOOD=col('#5a3a22'),BLUE=col('#1f3f8c'),BLACK=col('#1b1c1e'),RED=col('#a5231c');
const DW=.92,DH=2.09;
// where to put the walls between neighbouring doors
function split(a,b,cw,rw){let best=(a+b)/2,bc=1e9;const mid=best;for(let p=a+.62;p<=b-.61;p+=.02){if(cw.some(w=>Math.abs(w-p)<.66))continue;let c=Math.abs(p-mid);for(const w of rw){const d=Math.abs(w-p);if(d<1.04)c+=d<.03?2.5:50}if(c<bc){bc=c;best=p}}if(bc>=50)for(const w of rw)if(w>a+.58&&w<b-.58&&!cw.some(q=>Math.abs(w-q)<.62))best=w;return best}
export class Rooms{
  // C: the campus, L: rows of doors {ax,doors,cw,rw,s0,s1,t0,t1,y,h,no}
  constructor(C,L){this.C=C;this.rooms=[];this.doors=[];
    for(const r of L){const d=r.doors,e=[r.s0];for(let i=0;i<d.length-1;i++)e.push(split(d[i][0],d[i+1][0],r.cw,r.rw));e.push(r.s1);
      for(let i=1;i<e.length;i++)if(i<e.length-1||r.end)this.wall(r,e[i]);
      this.lining(r);d.forEach((q,i)=>{const R={...r,a:e[i]+(i?.06:0),b:e[i+1]-(i<d.length-1||r.end?.06:0),door:q[0],dark:q[1],kitchen:r.kitchen&&!i,i:this.rooms.length};R.w=R.b-R.a;this.rooms.push(R);this.hang(R);this.fit(R)})}}
  ab(K,r,s0,s1,t0,t1,...q){this.C.ab(K,r.ax,s0,s1,t0,t1,...q)}
  sol(r,s0,s1,t0,t1,...q){return r.ax==='u'?this.C.sol(s0,s1,t0,t1,...q):this.C.sol(t0,t1,s0,s1,...q)}
  wall(r,p){this.ab(this.C.K,r,p-.06,p+.06,r.t0,r.t1,r.y,r.h,CREAM,17,{top:0});this.sol(r,p-.06,p+.06,r.t0,r.t1,r.y,r.h);for(const e of[-1,1])this.ab(this.C.D,r,p+(e<0?-.075:.06),p+(e<0?-.06:.075),r.t0,r.t1,r.y,r.y+.1,TILE,21)}
  // painted inside faces of the outer walls, and skirtings
  lining(r){const h=r.rw.map(s=>[s-.95,s+.95,r.y+.95+(r.y>2?.25:0),r.y+2.2+(r.y>2?.25:0)]);this.C.wall(this.C.K,r.ax,r.s0,r.s1,r.t1-.012,r.t1,r.y,r.h,h,CREAM,17,{top:0});this.ab(this.C.D,r,r.s0,r.s1,r.t1-.03,r.t1-.012,r.y,r.y+.1,TILE,21);
    this.C.wall(this.C.K,r.ax==='u'?'v':'u',r.t0,r.t1,r.s0,r.s0+.012,r.y,r.h,r.eh||[],CREAM,17,{top:0});
    let s=r.s0;for(const d of r.doors){this.ab(this.C.D,r,s,d[0]-.55,r.t0,r.t0+.015,r.y,r.y+.1,TILE,21);s=d[0]+.55}this.ab(this.C.D,r,s,r.s1,r.t0,r.t0+.015,r.y,r.y+.1,TILE,21)}
  hang(R){const near=R.door-R.a<R.b-R.door,h=near?1:-1,hs=R.door-h*DW/2,t=R.t0-.13,D={R,h,s:R.door,hs,t:0,want:0,ax:R.ax,y:R.y};
    D.no=this.sol(R,R.door-.47,R.door+.47,t-.04,t+.04,R.y,R.y+2.1);D.yes=this.sol(R,hs-.03,hs+.03,t,t+DW,R.y,R.y+2.1,4);for(const b of[D.no,D.yes]){b.a=b.y0;b.b=b.y1}
    D.p=R.ax==='u'?[hs,R.y,-t]:[t,R.y,-hs];D.a0=R.ax==='v'?h*Math.PI/2:h>0?0:Math.PI;D.a1=R.ax==='v'?h*-.06:Math.PI/2+h*.06;R.D=D;this.doors.push(D);this.solid(D)}
  solid(D){for(const[b,on]of[[D.no,!D.want],[D.yes,D.want]]){b.y0=on?b.a:-1e6;b.y1=on?b.b:-1e6}}
  /* ---- what is in a room ---- */
  fit(R){const C=this.C,I=R.items={chair:[],desk:[],stand:[],cup:[],fan:[],exh:[],office:[]},y=R.y,put=(k,s,t,a=0,dy=0,sc=1)=>{const w=R.ax==='u'?[s,y+dy,-t]:[t,y+dy,-s];I[k].push([...w,a+(R.ax==='u'?0:Math.PI/2),sc,hash(s*31|0,t*17|0)])};
    const f=R.D.h,front=f>0?R.a:R.b,dep=R.t1-R.t0,cx=(R.t0+R.t1)/2,F=(x)=>front+f*x;R.c=R.ax==='u'?[(R.a+R.b)/2,cx]:[cx,(R.a+R.b)/2];
    // a: the angle that makes something face the front wall (their own +x is their back)
    const face=f>0?0:Math.PI,toT=R.ax==='u'?Math.PI/2:-Math.PI/2,wallPic=(n,s,t,h,w,H,dir)=>C.pic(n,R.ax==='u'?'v':'u',t,s,h,w,H,dir),fd=f>0?1:-1;
    // ceiling: tube lights and fans
    const nf=Math.max(1,Math.round(R.w/3.4));for(let i=0;i<nf;i++){const s=lerp(R.a,R.b,(i+.5)/nf);for(const t of dep>8?[.3,.72]:[.5])put('fan',s,lerp(R.t0,R.t1,t),0,R.h-R.y)}
    for(const e of[.28,.72]){const t=lerp(R.t0,R.t1,e),s=front+f*.03;this.ab(C.D,R,Math.min(s,s+f*.05),Math.max(s,s+f*.05),t-.62,t+.62,R.h-.42,R.h-.36,WHITE,21,{bot:true});this.ab(C.F,R,Math.min(s+f*.05,s+f*.08),Math.max(s+f*.05,s+f*.08),t-.58,t+.58,R.h-.41,R.h-.375,col('#fff3da'),6,{bot:true})}
    if(R.kitchen){this.canteen(R.y);return}
    if(R.w<4.3){ // an office: a desk across the room, a chair behind and two in front, steel cupboards
      const s=(R.a+R.b)/2,t=R.t1-2.1,q=toT;put('desk',s,t,q,0,1.15);put('office',s,t+.85,q);put('office',s-.5,t-1.05,q+Math.PI);put('office',s+.5,t-1.05,q+Math.PI);for(let i=0;i<2;i++)put('cup',F(R.w-.28),R.t0+2.2+i*.95,face);this.sol(R,s-.75,s+.75,t-.4,t+.4,y,y+.78,4);const e=F(R.w-.28);this.sol(R,e-.26,e+.26,R.t0+1.7,R.t0+3.7,y,y+1.9,4);
      wallPic('pin',F(.015),cx,y+1.35,1.3,.8,fd);return}
    // the white board on the front wall with its tray, notice boards with red edges at the back
    this.ab(C.D,R,Math.min(F(.0),F(.03)),Math.max(F(0),F(.03)),cx-1.5,cx+1.5,y+.9,y+2.15,col('#9aa0a2'),21);this.ab(C.D,R,Math.min(F(.03),F(.034)),Math.max(F(.03),F(.034)),cx-1.45,cx+1.45,y+.95,y+2.1,col('#f2f4f3'),21);this.ab(C.D,R,Math.min(F(.0),F(.1)),Math.max(F(0),F(.1)),cx-.9,cx+.9,y+.87,y+.9,col('#9aa0a2'),21);
    wallPic('pin',F(R.w-.015),R.t0+dep*.36,y+1.3,1.5,.95,-fd);wallPic('notice',F(R.w-.015),R.t0+dep*.66,y+1.25,.75,1.05,-fd);
    // exhaust fan high in the outer wall
    put('exh',(R.a+R.b)/2,R.t1-.02,toT,R.h-R.y-.55);
    put('desk',F(1.05),R.t1-1.9,face+Math.PI);put('office',F(.5),R.t1-1.9,face+Math.PI);put('stand',F(1.25),cx-.4,face+Math.PI);this.sol(R,F(1.05)-.36,F(1.05)+.36,R.t1-2.55,R.t1-1.25,y,y+.76,4);
    const rows=clamp(Math.floor((R.w-2.5)/.98),1,7),t0=R.t0+1.35,t1=R.t1-.5,n=Math.floor((t1-t0-.9)/.78),A=Math.ceil(n/2);
    for(let i=0;i<rows;i++){const s=F(2.55+i*.98);for(let k=0;k<n;k++){const t=k<A?t0+.3+k*.78:t1-.3-(n-1-k)*.78,h=hash(R.i*50+i,k);if(h<.06)continue;put('chair',s+(h-.5)*.12,t+(hash(k,i+R.i*9)-.5)*.1,face+(hash(i*7+k,R.i)-.5)*.32)}
      this.sol(R,s-.3,s+.3,t0,t0+A*.78-.1,y,y+.8,4);this.sol(R,s-.3,s+.3,t1-(n-A)*.78+.1,t1,y,y+.8,4)}}
  /* ---- the canteen, as Adeel described it: one open room; under each window a sectioned counter of biscuits, toffees and nimco; two crisp racks behind the wall between the windows, facing them ---- */
  // a sealed packet: puffed in the middle, flat and crimped at top and bottom. o: the way it faces, lean: how far it leans back
  packet(n,u,v,y,o,w,h,th,lean=0,roll=0){const S=this.C.S,[U,V,W,H]=this.C.cells[n],r=[-o[1],o[0]],cl=Math.cos(lean),sl=Math.sin(lean),cr=Math.cos(roll),sr=Math.sin(roll),N=4,M=4;
    for(const f of[1,-1]){const p=(i,j)=>{const a=i/N*2-1,b=j/M,z=f*th*(1-a**4)*Math.sin(Math.PI*Math.min(1,Math.max(0,b*1.1-.05)))**.6;let x=a*w/2*(1-.05*Math.sin(Math.PI*b)),q=b*h;const X=x*cr-q*sr,Q=x*sr+q*cr,k=z*cl-Q*sl,Y=Q*cl+z*sl;return[u+r[0]*X+o[0]*k,y+Y,-(v+r[1]*X+o[1]*k)]};
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)];if(f>0)S.quad(...q,[1,1,1],0,0,U+W*i/N,V+H*j/M,W/N,H/M);else S.quad(q[1],q[0],q[3],q[2],[.9,.9,.9],0,0,U+W*i/N,V+H*j/M,W/N,H/M)}}}
  canteen(Y){const{C}=this,{D,F}=C,x0=-36.97,out=[-1,0],r=(a,b)=>hash(a*37|0,b*53|0),RC=col('#b3171d'),PW=col('#d8c7a4'),GL=col('#efe9da'),bx=(K,...a)=>C.bx(K,...a,21,{bot:true});
    for(const[a,b,s]of[[4.05,5.4,1.35],[6.75,8.1,1.35]]){const v0=a-.12,v1=b+.12,u1=x0+.5,n=4,w=(v1-v0)/n;
      bx(D,x0+.01,u1,v0,v1,Y,s-.02,PW);bx(D,u1-.02,u1,v0,v1,s-.02,s+.2,PW);bx(D,x0+.01,x0+.03,v0,v1,s-.02,s+.06,GL);for(let i=0;i<=n;i++){const v=v0+w*i;bx(D,x0+.01,u1,v-.009,v+.009,s-.02,s+.16,GL)}C.sol(x0,u1,v0,v1,Y,s+.1,4);
      for(let i=0;i<n;i++){const c=v0+w*(i+.5),k=(a<6?[0,2,1,3]:[1,2,0,3])[i];
        if(k===2)for(let q=0;q<150;q++){const t=r(q,i),z=r(q+9,a),h=r(q+3,q);F.box(x0+.05+t*.41,-(c+(z-.5)*(w-.05)),.017,.011,h*6.28,s-.015+h*.075,s+.006+h*.075,[col('#d8322b'),col('#e9b93a'),col('#3f9a4f'),col('#e07fb0'),col('#efe6d2'),col('#6d3a22')][q%6],21)}
        else if(k===3)for(let q=0;q<9;q++)this.packet('nim'+(q+i)%2,x0+.12+(q/3|0)*.13,c+((q%3)-1)*.105+(r(q,a)-.5)*.02,s-.01+(q/3|0)*.025,out,.115,.17,.018,.35+r(q,2)*.15,(r(q,5)-.5)*.2);
        else for(let q=0;q<12;q++)this.packet('bis'+(k*2+(q%2)),x0+.09+(q/4|0)*.13,c+((q&1)-.5)*.17,s-.01+((q>>1)&1)*.055+(q/4|0)*.035,out,.155,.055,.016,.5,(r(q,a+i)-.5)*.08)}}
    // two red wire racks
    for(const vc of[5.68,6.42]){const f=-35.2,b=f+.44,w=.33,pip=(p,q,t=.008)=>C.pipe(t>.007?D:F,p,q,t,RC,t>.007?6:4,21);
      for(const e of[-1,1]){pip([b,vc+e*w,Y],[b,vc+e*w,Y+1.86],.014);pip([b,vc+e*w,Y+.03],[f+.04,vc+e*w,Y+.03],.012);pip([f+.04,vc+e*w,Y],[f+.04,vc+e*w,Y+.03],.012)}pip([b,vc-w,Y+.03],[b,vc+w,Y+.03],.01);
      C.pic('rackh','v',vc,b-.02,Y+1.56,.64,.27,-1);bx(D,b-.018,b-.004,vc-w,vc+w,Y+1.55,Y+1.84,RC);
      for(let k=0;k<5;k++){const y=Y+.2+k*.265,z=y+.07,d=.40-.02*k,fr=b-d,h=.095;           // each basket: back and front rails, a sloping floor, wires
        for(const[u,q]of[[fr,y],[fr,y+h]])pip([u,vc-w,q],[u,vc+w,q],.007+.0011);pip([b,vc-w,z],[b,vc+w,z]);for(const e of[-1,1]){pip([b,vc+e*w,z+h],[fr,vc+e*w,y+h]);pip([b,vc+e*w,z],[fr,vc+e*w,y])}
        for(let i=0;i<=10;i++){const v=vc-w+2*w*i/10;pip([b,v,z],[fr,v,y],.0035);pip([fr,v,y],[fr,v,y+h],.0035)}for(const e of[-1,1])for(let i=1;i<5;i++){const u=fr+d*i/5,q=y+.07*i/5;pip([u,vc+e*w,q],[u,vc+e*w,q+h],.0035)}
        const L=[[0,3],[0,3],[2,1],[1,2],[0,1]][k],top=k===4;for(let q=0;q<15;q++){const row=q/5|0,c=q%5,big=top&&c>2;if(big&&(row>1||c===3&&row))continue;const u=fr+.06+row*.115,v=vc+(c-2)*.122+(r(q+k*20,vc*9)-.5)*.03;this.packet('chip'+(big?1:c<(k%2?3:2)+(r(k,vc*7)>.5?1:0)?L[0]:L[1]),u,v,y+.012+row*.022,out,big?.17:.135,big?.23:.175,.028,.12+r(q,k)*.3,(r(q,k+vc*5)-.5)*.5)}}
      C.sol(f+.02,b+.02,vc-w,vc+w,Y,Y+1.8,4)}}
  /* ---- models ---- */
  build(g,mat){const mk=(k,n,st=21)=>{for(let i=0;i<k.f.length;i+=4)if(k.f[i]===0)k.f[i]=st;const m=new T.InstancedMesh(k.geo(),mat,n);m.count=0;m.frustumCulled=false;m.receiveShadow=true;g.add(m);return m},C=this.C;
    const bx=(k,x0,x1,z0,z1,y0,y1,c,st=0)=>k.box((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,0,y0,y1,c,st,0,c,15,true),pipe=(k,a,b,r,c,n=6)=>C.pipe(k,[a[0],-a[2],a[1]],[b[0],-b[2],b[1]],r,c,n,21);
    // a moulded shell from a profile (x,y) swept across z with rounded sides
    const shell=(k,pr,w,dish,c)=>{const N=8,p=(i,j)=>{const[x,y,ww]=pr[i],t=j/N*2-1;return[x+(1-t*t)*-dish*(i<4?0:1),y+(i<4?t*t*.018:0),t*w*ww]};for(let i=0;i<pr.length-1;i++)for(let j=0;j<N;j++){const a=p(i,j),b=p(i,j+1),d=p(i+1,j+1),e=p(i+1,j);k.quad(a,b,d,e,c,21)}};
    const chair=new Kit();shell(chair,[[-.21,.415,.8],[-.17,.44,1],[0,.43,1],[.15,.425,1],[.205,.47,1],[.225,.56,.98],[.25,.70,1],[.262,.80,.9],[.266,.83,.6]],.225,-.03,BLUE);
    for(const z of[-.19,.19]){pipe(chair,[-.16,.43,z],[-.23,0,z*1.12],.012,BLACK);pipe(chair,[.15,.43,z],[.24,0,z*1.12],.012,BLACK);pipe(chair,[-.17,.42,z],[.16,.42,z],.012,BLACK)}pipe(chair,[-.2,.17,-.205],[-.2,.17,.205],.009,BLACK);pipe(chair,[.205,.17,-.205],[.205,.17,.205],.009,BLACK);
    pipe(chair,[.12,.43,.21],[.12,.655,.27],.012,BLACK);pipe(chair,[.12,.655,.27],[-.36,.655,.27],.012,BLACK);{const P=[[.14,.24],[.14,.31],[-.1,.33],[-.40,.33],[-.44,.28],[-.44,-.02],[-.40,-.06],[-.24,-.06],[-.17,.02],[-.12,.2]],y=.685,c=[-.25,.14];for(const[h,f]of[[y,0],[y-.018,1]])for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],q=[[c[0],h,c[1]],[a[0],h,a[1]],[b[0],h,b[1]],[b[0],h,b[1]]];chair.quad(...(f?[q[0],q[2],q[1],q[1]]:q),BLACK,21)}for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];chair.quad([a[0],y-.018,a[1]],[b[0],y-.018,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],BLACK,21)}}
    const desk=new Kit();bx(desk,-.33,.33,-.62,.62,.72,.755,WOOD,22);bx(desk,-.31,-.29,-.58,.58,.28,.72,col('#4d311d'),22);for(const z of[-.6,.24])bx(desk,-.28,.28,z,z+.36,.42,.72,WOOD,22);for(const x of[-.3,.25])for(const z of[-.6,.55])bx(desk,x,x+.05,z,z+.05,0,.72,WOOD,22);for(const z of[-.42,.42])for(const y of[.5,.63])bx(desk,.28,.3,z-.06,z+.06,y,y+.02,STEEL);bx(desk,-.12,.1,-.2,.1,.755,.775,col('#7d1f1c'));bx(desk,-.1,.1,-.18,.08,.775,.79,col('#e8e4d8'));bx(desk,.05,.2,.25,.42,.755,.79,col('#2a4f86'));
    const stand=new Kit();bx(stand,-.26,.24,-.36,.36,1.0,1.02,BLACK);stand.quad([.24,1.02,-.36],[.24,1.02,.36],[-.26,1.12,.36],[-.26,1.12,-.36],col('#22252b'),21);bx(stand,-.2,.18,-.3,.3,.84,1.0,col('#5b6470'));for(const z of[-.24,.24])bx(stand,-.03,.03,z-.03,z+.03,.05,.84,BLACK);bx(stand,-.03,.03,-.24,.24,.3,.36,BLACK);for(const z of[-.24,.24])bx(stand,-.27,.27,z-.035,z+.035,0,.055,BLACK);
    const cup=new Kit(),gc=col('#7d8a86');bx(cup,-.23,.23,-.45,.45,.04,1.85,gc);for(const z of[-.225,.225]){bx(cup,-.243,-.23,z-.215,z+.215,.08,1.81,col('#87948f'));bx(cup,-.262,-.243,z*.12-.012,z*.12+.012,.9,1.04,STEEL)}
    const fan=new Kit();pipe(fan,[0,0,0],[0,-.38,0],.013,WHITE);fan.lathe(0,-.08,0,[[.05,0],[.05,.05],[.02,.08]],WHITE,10,21);fan.lathe(0,-.5,0,[[0,0],[.09,.01],[.12,.05],[.12,.09],[.05,.13]],WHITE,14,21);for(let i=0;i<3;i++){const a=i*2.0944,c=Math.cos(a),s=Math.sin(a),q=(x,z,y)=>[x*c-z*s,y,x*s+z*c];for(const f of[0,1]){const p=[q(.11,-.05,-.44),q(.6,-.075,-.43),q(.6,.06,-.45),q(.11,.05,-.45)];fan.quad(...(f?p:[...p].reverse()),WHITE,21)}}
    const exh=new Kit();exh.lathe(0,0,0,[[.24,0],[.24,.06],[.19,.06],[.19,-.02]],WHITE,20,21);exh.lathe(0,0,0,[[.19,.0],[0,.0]],BLACK,16,21);for(let i=0;i<4;i++){const a=i*1.5708,c=Math.cos(a),s=Math.sin(a),q=(x,z,y)=>[x*c-z*s,y,x*s+z*c];exh.quad(q(.02,-.05,.03),q(.17,-.08,.03),q(.17,.06,.045),q(.02,.05,.045),col('#c9ced0'),21)}{const p=exh.p,n=exh.n;for(const a of[p,n])for(let i=0;i<a.length;i+=3){const y=a[i+1];a[i+1]=a[i];a[i]=-y}}
    const office=new Kit(),MR=col('#6e2a20');bx(office,-.23,.22,-.24,.24,.43,.49,MR);bx(office,.2,.25,-.24,.24,.62,.98,MR);for(const z of[-.25,.25]){pipe(office,[-.22,0,z],[-.22,.68,z],.014,WOOD,22);pipe(office,[.23,0,z],[.25,1,z],.014,WOOD,22);pipe(office,[-.24,.68,z],[.25,.68,z],.02,WOOD,22);pipe(office,[-.22,.42,z],[.23,.42,z],.014,WOOD)}
    this.kinds={chair:mk(chair,420),desk:mk(desk,14),stand:mk(stand,14),cup:mk(cup,20),fan:mk(fan,40),exh:mk(exh,14),office:mk(office,30)};
    const leaf=(c,e)=>{const k=new Kit();bx(k,0,DW,-.02,.02,.012,DH,c,22);for(const s of[-1,1]){const z=s*.02;bx(k,.0,DW,Math.min(z,z+s*.004),Math.max(z,z+s*.004),DH-.09,DH,e,22);bx(k,DW-.1,DW-.045,Math.min(z,z+s*.008),Math.max(z,z+s*.008),.93,1.13,STEEL);pipe(k,[DW-.072,1.05,z],[DW-.072,1.05,z+s*.05],.011,STEEL);pipe(k,[DW-.072,1.05,z+s*.05],[DW-.2,1.05,z+s*.05],.010,STEEL)}return k},n=this.doors.length;
    const a=mk(leaf(col('#c48f56'),col('#b98348')),n),b=mk(leaf(col('#4b3021'),col('#432a1c')),n);for(const m of[a,b])m.castShadow=true;this.leaf=[a,b];this.leaves()
    // window glass: mostly clear looking straight in, a mirror of the sky from the side
    const gm=this.gm=new T.MeshStandardMaterial({color:'#16241f',roughness:.05,metalness:0,transparent:true,depthWrite:false,envMapIntensity:1.1,side:T.DoubleSide});gm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float fz=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),4.);diffuseColor.a=mix(.34,.96,fz);\n#include <opaque_fragment>')};
    const G=this.pane=new T.Mesh(C.glass.geo(),gm);G.renderOrder=2;G.layers.set(1);g.add(G)}
  leaves(){const M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),o=new T.Vector3(1,1,1),c=[0,0];for(const D of this.doors){const k=D.R.dark?1:0,t=smooth(0,1,D.t),a=lerp(D.a0,D.a1,t);M.compose(new T.Vector3(...D.p),q.setFromAxisAngle(up,a),o);this.leaf[k].setMatrixAt(c[k]++,M)}this.leaf.forEach((m,k)=>{m.count=c[k];m.instanceMatrix.needsUpdate=true})}
  update(dt,l,y,q,t){let mv=false;for(const D of this.doors)if(D.t!==D.want){D.t=D.want?Math.min(1,D.t+dt*1.6):Math.max(0,D.t-dt*1.6);mv=true}if(mv)this.leaves();
    this.wait=(this.wait||0)-dt;if(this.wait<0){this.wait=.3;const R=[13,24,34][Math.min(q,2)],near=this.rooms.map(r=>[Math.hypot(r.c[0]-l[0],r.c[1]-l[1],(r.y+1.4-y)*1.6),r]).filter(e=>e[0]<R).sort((a,b)=>a[0]-b[0]).slice(0,[4,7,9][Math.min(q,2)]).map(e=>e[1]),key=near.map(r=>r.i).sort().join();
      if(key!==this.key){this.key=key;this.fans=[];const M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0);for(const k in this.kinds){const m=this.kinds[k];let n=0;for(const r of near)for(const e of r.items[k]){if(n>=m.instanceMatrix.count)break;m.setMatrixAt(n++,M.compose(new T.Vector3(e[0],e[1],e[2]),Q.setFromAxisAngle(up,e[3]),new T.Vector3(e[4],1,e[4])));if(k==='fan')this.fans.push(e)}m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true}}}
    if(this.fans?.length&&q>0){const m=this.kinds.fan,M=new T.Matrix4();this.fans.forEach((e,i)=>{if(i<m.count)m.setMatrixAt(i,M.makeRotationY(e[5]*6+t*(5+e[5]*2)).setPosition(e[0],e[1],e[2]))});m.instanceMatrix.needsUpdate=true}}
  // the door you could open or close from here
  near(l,y){let b=null,bd=1.55;for(const D of this.doors){if(Math.abs(y-D.y)>1)continue;const c=D.ax==='u'?[D.s,D.R.t0-.1]:[D.R.t0-.1,D.s],d=Math.hypot(c[0]-l[0],c[1]-l[1]);if(d<bd&&(d>.62||!D.want)){bd=d;b=D}}return b}
  toggle(D){D.want=1-D.want;this.solid(D)}
}
