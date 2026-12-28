// The places worth finding. Positions are real map positions; the models are simple originals built from published descriptions.
import * as T from '../lib/three.module.min.js';
import {G,PADS,dem,ground,height,nearRoad,rng,hash,inPoly} from './geo.js';
import {Kit,addSolid,solid} from './build.js';import {placeCampus,L2W,FRONT} from './campus.js';
const col=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
export const PLACES=[
 {id:'uchhali',name:'Uchhali Lake',ur:'اُچھالی جھیل',lake:'Uchhali Lake',fact:'The widest lake in the valley: brackish, ringed by hills with no outlet, and part of a protected Ramsar wetland. Wild ducks winter here, and Sakesar stands right over it.'},
 {id:'khabeki',name:'Khabeki Lake',ur:'کھبیکی جھیل',lake:'کھبیکی جھیل',fact:'About two kilometres long and one wide, beside Khabeki village. The rare white-headed duck has been recorded here.'},
 {id:'jahlar',name:'Jahlar Lake',ur:'جاہلر جھیل',lake:'Jahlar Lake',fact:'The smallest and quietest of the three protected lakes, tucked between forested ridges south of Koradhi.'},
 {id:'sakesar',name:'Sakesar summit',ur:'سکیسر',x:4790,z:20894,pad:20,fact:'The highest point of the Salt Range at about 1,522 metres. It is the one mountain in this part of Punjab that sees snow in winter.'},
 {id:'amb',name:'Amb Temples',ur:'امب شریف مندر',x:5310,z:24575,pad:34,fact:'Hindu Shahi temples of the 9th to 10th century, in porous kanjur stone. The main one still stands about 15 metres tall, with stairs inside its walls.'},
 {id:'kanhatti',name:'Kanhatti Garden',ur:'کنہٹی باغ',x:34701,z:5246,pad:17,fact:'An old garden in a green gorge, with springs, a waterfall and shady walks. People come to camp and hike.'},
 {id:'daep',name:'Daep Sharif spring',ur:'ڈیپ شریف چشمہ',x:18426,z:22058,pad:15,fact:'A clear spring and pool below the shrine at Daep Sharif, a favourite cold dip in summer.'},
 {id:'choha',name:'Suraki Choha',ur:'چوہا سرکی',x:24305,z:22025,pad:11,fact:'The spring-fed falls just above Suraki village.'},
 {id:'sakesri',name:'Sakesri viewpoint',ur:'سکیسری',x:23300,z:22180,pad:9,fact:'A small peak over Suraki with a view up and down the whole valley.'},
 {id:'tulaja',name:'Tulaja Fort',ur:'تلاجہ قلعہ',x:35875,z:26838,pad:38,fact:'Ruined stone walls on a rock table above the southern scarp. Local tradition gives it many builders; nobody is certain.'},
 {id:'bazaar',name:'Naushehra Bazaar',ur:'نوشہرہ بازار',x:26014,z:17522,road:1,fact:'The market town of the valley, where the farm trucks load up and every road meets.'},
 {id:'khura',name:'Khura',ur:'کھوڑہ',x:32003,z:22482,road:1,fact:'A big old village under the forested ridge, on the road down to Khushab.'},
 {id:'padhrar',name:'Padhrar',ur:'پدھراڑ',x:57300,z:8357,road:1,fact:'The valley is said to run from Padhrar in the east to Sakesar in the west, about 56 kilometres.'},
 {id:'angan',name:'Koradhi',ur:'کورڈھی',x:16587,z:21987,road:1,fact:'A village between Uchhali and Daep Sharif, known for its old madrassa.'},
 {id:'jabba',name:'Jabba',ur:'جابہ',x:46283,z:11368,road:1,fact:'Halfway along the eastern valley, where the fields open out between two ridges.'},
 {id:'katha',name:'Katha gorge',ur:'کٹھہ',x:52992,z:24635,road:1,fact:'Where the hills end. South of here the land drops to the hot plains of the Jhelum.'},
 {id:'campus',name:'Fauji Foundation Campus',ur:'فوجی فاؤنڈیشن کیمپس، نوشہرہ',site:1,r:46,x:0,z:0,fact:'A college on the road from Naushera to Jaba: two wings round a bright courtyard, looking over the fields.',fu:'نوشہرہ سے جابہ جانے والی سڑک پر ایک کالج: روشن صحن کے گرد دو منزلہ عمارت، سامنے کھیت۔'}];
export function placePads(){placeCampus();for(const p of PLACES){
  if(p.site){[p.x,p.z]=L2W(...FRONT(8,-14));p.at=[...L2W(...FRONT(4.3,4.6))];continue}
  if(p.lake){const L=G.lakes.find(l=>l.n===p.lake);p.L=L;let b=null,bd=1e9;const P=L.p,n=P.length;for(let i=0;i<n;i++)for(let t=0;t<1;t+=.25){const A=P[i],B=P[(i+1)%n],x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,r=nearRoad(x,z,500,3);if(r&&r.d<bd&&r.d>14){bd=r.d;let nx=B[1]-A[1],nz=A[0]-B[0];const l=(L.cw?1:-1)/Math.hypot(nx,nz);b={x,z,nx:nx*l,nz:nz*l}}}
    b||={x:P[0][0],z:P[0][1],nx:1,nz:0};{let d=-6;while(d<90&&height(b.x+b.nx*d,b.z+b.nz*d)<L.l+.3)d+=1;b.x+=b.nx*d;b.z+=b.nz*d}Object.assign(p,{jx:b.x,jz:b.z,nx:b.nx,nz:b.nz,x:b.x+b.nx*9,z:b.z+b.nz*9})}
  else if(p.road){const r=nearRoad(p.x,p.z,500,2);if(r){p.x=r.x;p.z=r.z}}
  else if(p.pad)PADS.push({x:p.x,z:p.z,r:p.pad,h:dem(p.x,p.z)+.3});}
  const a=PLACES.find(p=>p.id==='amb');PADS.push({x:a.x-75,z:a.z,r:9,h:dem(a.x-75,a.z)+.3})}
export function buildLandmarks(scene,mat,sky){const falls=[];const fallMat=new T.ShaderMaterial({uniforms:sky.u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform float uT,uNight;uniform sampler2D uN;void main(){float n=texture2D(uN,vec2(u.x*.55,u.y*.35+uT*.42)).r*.6+texture2D(uN,vec2(u.x*1.7,u.y*.6+uT*.8)).g*.5;float e=smoothstep(0.,.16,u.x)*smoothstep(1.,.84,u.x);gl_FragColor=vec4(vec3(.78,.9,.93)*(.55+.6*n)*mix(1.,.2,uNight),smoothstep(.3,.62,n)*e*.92);\n#include <colorspace_fragment>\n}`});
  const S=col('#b09a78'),S2=col('#9a8466'),W=col('#e8e2d2'),wood=col('#7a5a3a'),rock=col('#a5937a'),grn=col('#2f7d5b');
  for(const p of PLACES){if(p.site)continue;const K=new Kit(),y=p.pad?PADS.find(q=>q.x===p.x&&q.z===p.z).h:0,ox=p.x,oz=p.z;const add=(x,z,w,d,a,y0,y1,co,st,sol=1,top)=>{K.box(x,z,w,d,a,y0,y1,co,st,x*3+z,top);if(sol)addSolid(solid(ox+x,oz+z,w,d,a,y0,y1))};
    p.y=y||ground(p.x,p.z);
    if(p.id==='amb'){const temple=(x,z,h,w,y)=>{const n=h>10?3:2;add(x,z,w+1.6,w+1.6,0,y-2,y+1.1,S2,5);const fh=(h-1.1)/n;for(let i=0;i<n;i++){const W=w*(1-i*.09),a=y+1.1+i*fh,b=a+fh;K.box(x,z,W,W,0,a,b,S,5,i);K.box(x,z,W+.28,W+.28,0,b-.55,b-.3,S2,5,i);K.box(x,z,W+.5,W+.5,0,b-.3,b,S,5,i);
          for(let s=0;s<4;s++){const an=s*Math.PI/2,c=Math.cos(an),q=Math.sin(an),at=(u,o)=>[x+u*c-o*q,z+u*q+o*c];for(const k of[-1,-.5,.5,1]){const e=at(k*(W-.45),W+.1);K.box(e[0],e[1],.34,.14,an,a,b-.5,S,5,s)}      // pilasters
            const e=at(0,W+.12);K.box(e[0],e[1],W*.3,.2,an,a+fh*.1,a+fh*.62,S2,5,s);const A=(u,o,Y)=>{const t=at(u,o);return[t[0],Y,t[1]]},g=W*.2,Y0=a+(i?fh*.16:0),D=col('#1d1712');
            K.quad(A(-g,W+.35,Y0),A(g,W+.35,Y0),A(g,W+.35,a+fh*.42),A(-g,W+.35,a+fh*.42),D);for(let m=0;m<3;m++){const u=-g+g*2*(m+.5)/3;K.quad(A(u-g/3,W+.35,a+fh*.42),A(u+g/3,W+.35,a+fh*.42),A(u+g*.1,W+.35,a+fh*(m===1?.56:.5)),A(u-g*.1,W+.35,a+fh*(m===1?.56:.5)),D)}
            K.quad(A(-W*.36,W+.3,a+fh*.6),A(W*.36,W+.3,a+fh*.6),A(0,W+.3,a+fh*.84),A(0,W+.3,a+fh*.84),S2,5)}}
        addSolid(solid(ox+x,oz+z,w,w,0,y,y+h));const T0=y+h,r=rng(4);for(let i=0;i<14;i++){const u=(r()-.5)*w*1.5,v=(r()-.5)*w*1.5;K.box(x+u,z+v,.5+r()*.7,.4+r()*.6,r()*3,T0-.2,T0+.2+r()*.8,S2,5)}
        for(let i=0;i<5;i++)add(x,z+w+1.6+.35+i*.4,1.6,.2,0,y-1,y+1.1-(i+1)*.19,S,5,0)};
      temple(0,0,15,5.4,y);temple(-75,0,7.5,3,PADS[PADS.length-1].h);const r=rng(12);for(let i=0;i<46;i++){const a=i/46*6.283;if(i%11===5||r()<.12)continue;const R=31,h=.6+r()*2.4;add(Math.cos(a)*R,Math.sin(a)*R,2.1,.55,a+Math.PI/2,y-2,y+h,S2,2)}
      for(let i=0;i<30;i++)K.box((r()-.5)*44,(r()-.5)*44,.3+r()*.5,.25+r()*.4,r()*3,y-.2,y+.15+r()*.4,S,5)}
    if(p.id==='tulaja'){const r=rng(5);for(let i=0;i<30;i++){const a=i/30*6.283,R=34;if(i===7||r()<.1)continue;const h=1.5+r()*3.4;add(Math.cos(a)*R,Math.sin(a)*R,3.6,.8,a+Math.PI/2,y-4,y+h,S2,2);if(i%6===0)K.lathe(Math.cos(a)*R,y-4,Math.sin(a)*R,[[2.9,0],[2.5,h+5],[0,h+5]],S2,12,2)}
      for(let i=0;i<9;i++){const x=(r()-.5)*42,z=(r()-.5)*42,a=r()*.4,w=2+r()*2,d=2+r()*2,h=.8+r()*1.7;add(x,z-d,w,.35,a,y-1,y+h,S,2);add(x-w,z,.35,d,a,y-1,y+h*.8,S,2);add(x+w,z,.35,d,a,y-1,y+h*.5,S,2)}}
    if(p.id==='sakesar'){add(0,0,7,7,0,y-3,y+.5,col('#b7b0a2'),0);const red=col('#b9301f'),wt=col('#ece8de');for(let i=0;i<14;i++){const y0=y+.5+i*3,w=1.5-i*.095,c=i%2?wt:red;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.box(-4+a*w,-4+b*w,.07,.07,0,y0,y0+3,c);K.box(-4,-4-w,w,.04,0,y0+2.9,y0+3,c);K.box(-4,-4+w,w,.04,0,y0+2.9,y0+3,c);K.box(-4-w,-4,.04,w,0,y0+2.9,y0+3,c);K.box(-4+w,-4,.04,w,0,y0+2.9,y0+3,c)}
      add(-4,-4,1.6,1.6,0,y,y+2.4,W,0);K.box(-4,-4,.16,.16,0,y+42.5,y+46,red);K.box(-4,-4,.3,.3,0,y+46,y+46.5,col('#ff5030'),6);pavilion(K,add,3,3,y+.5,W,grn);for(let i=-7;i<=7;i+=1.75)for(const[a,b]of[[i,7],[7,i]])K.box(a,b,.06,.06,0,y+.5,y+1.5,wt);K.box(0,7,7,.05,0,y+1.4,y+1.5,wt);K.box(7,0,.05,7,0,y+1.4,y+1.5,wt)}
    if(p.id==='sakesri'){pavilion(K,add,0,0,y,W,grn);add(4,-3,1,.25,.4,y-.5,y+.5,rock,2)}
    if(p.id==='kanhatti'||p.id==='choha'||p.id==='daep'){const big=p.id==='kanhatti',R=big?15:p.id==='daep'?11:8,Hh=big?11:p.id==='daep'?4.2:6,r=rng(big?3:9);const a0=big?-1.2:-2;const cx=Math.cos(a0),cz=Math.sin(a0);
      for(let i=-6;i<=6;i++)for(let l=0;l<3;l++){const a=a0+i*.17,q=R+l*1.5,h=(Hh-(Math.abs(i)*.07)*Hh)*(1-(2-l)*.27)*(.82+r()*.3)*(i?1:1);const X=Math.cos(a)*q,Z=Math.sin(a)*q,s=1.7+r()*1.2;K.rock(X,y+h*.35,Z,s,h*.68,s,rock,i*3+l);addSolid(solid(ox+X,oz+Z,s*.7,s*.7,a,y-3,y+h*.9))}
      const w=big?1.7:1.1,f=new T.Mesh(new T.PlaneGeometry(w*2,Hh*.86),fallMat);f.position.set(ox+cx*(R-1.9),y+Hh*.43,oz+cz*(R-1.9));f.rotation.y=-a0-Math.PI/2;scene.add(f);falls.push(f.position);
      K.rock(cx*(R+.6),y+Hh*.42,cz*(R+.6),w+1.6,Hh*.66,2.3,rock,2);
      const wm=G.lakes[0].mesh.material,pr=big?4.6:4,pool=new T.Mesh(new T.CircleGeometry(pr,28).rotateX(-Math.PI/2),wm);const px=cx*(R-6),pz=cz*(R-6);pool.position.set(ox+px,y+.32,oz+pz);scene.add(pool);for(let i=0;i<22;i++){const a=i/22*6.283;K.box(px+Math.cos(a)*(pr+.1),pz+Math.sin(a)*(pr+.1),.75,.35,a+Math.PI/2,y-.4,y+.42+r()*.12,S,2)}
      if(p.id==='daep'){add(-6,6,3,3,0,y-1,y+.3,W);add(-6,6,2.3,2.3,0,y,y+3.6,W,1);K.dome(-6,y+3.6,6,2.1,grn);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.dome(-6+a*2.1,y+3.6,6+b*2.1,.35,W)}else pavilion(K,add,-cx*R*.45,-cz*R*.45,y,W,big?col('#7c3a2c'):grn);
      if(big)for(let i=0;i<4;i++)add(-cx*3+i*2.6-4,-cz*10,.8,.22,0,y-.3,y+.45,wood)}
    if(p.lake){const a=Math.atan2(-p.nz,-p.nx),L=p.L.l,ux=-p.nx,uz=-p.nz;const wd=(d,s,w,h,y0,y1,c,sol)=>add(ux*(d+9)-uz*s,uz*(d+9)+ux*s,w,h,a,y0,y1,c,0,sol);wd(5,0,10,1.05,L+.42,L+.6,wood,1);wd(16,0,1.6,2.4,L+.42,L+.6,wood,1);for(let i=-4;i<=17;i+=3.5)for(const s of[-1,1])wd(i,s,.09,.09,L-4,L+1.15,wood,0);
      p.dock={x:ox+ux*27-uz*4.2,z:oz+uz*27+ux*4.2,a};const g=ground(ox-uz*9,oz+ux*9);pavilion(K,(x,z,...r)=>add(x,z,...r),-uz*9,ux*9,g,wood,col('#c9a052'))}
    if(p.id==='bazaar'||p.id==='padhrar'){const r=nearRoad(p.x,p.z,60,2),a=Math.atan2(r.dz,r.dx)+Math.PI/2,c=Math.cos(a),s=Math.sin(a),g=ground(p.x,p.z);for(const k of[-1,1]){add(c*k*6.6,s*k*6.6,.9,.9,a,g-2,g+6.4,W,0);K.dome(c*k*6.6,g+6.4,s*k*6.6,.75,grn)}K.box(0,0,7.4,.55,a,g+5.2,g+6.6,W,0,0,W,15,true);K.box(0,0,6.2,.62,a,g+5.45,g+6.35,grn,0)}
    if(K.i.length){const m=new T.Mesh(K.geo(),mat);m.position.set(ox,0,oz);m.castShadow=m.receiveShadow=true;scene.add(m)}}
  // power line: real tower positions
  const K=new Kit(),st=col('#9aa0a2');const g0=G.towers[0];const tw=(x,z)=>{const y=ground(x,z),H=30;for(let i=0;i<5;i++){const a=y+i*6,w=2.6-i*.5,w2=2.6-(i+1)*.5;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.quad([x-g0[0]+p*w-.09,a,z-g0[1]+q*w],[x-g0[0]+p*w+.09,a,z-g0[1]+q*w],[x-g0[0]+p*w2+.09,a+6,z-g0[1]+q*w2],[x-g0[0]+p*w2-.09,a+6,z-g0[1]+q*w2],st);K.box(x-g0[0],z-g0[1],w2,.06,0,a+5.9,a+6,st);K.box(x-g0[0],z-g0[1],.06,w2,0,a+5.9,a+6,st)}for(const h of[20,25,29.5])K.box(x-g0[0],z-g0[1],h===25?6.2:4.8,.12,.3,y+h,y+h+.25,st);return y};
  const Y=new Map();for(const t of G.towers)Y.set(t[0]+','+t[1],tw(t[0],t[1]));const m=new T.Mesh(K.geo(),mat);m.position.set(g0[0],0,g0[1]);scene.add(m);
  const v=[];for(const l of G.lines)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>900)continue;const ya=ground(a[0],a[1]),yb=ground(b[0],b[1]);for(const o of[-5.4,0,5.4]){const h=o?25:20;let q=null;for(let k=0;k<=6;k++){const t=k/6,P=[a[0]+(b[0]-a[0])*t+o*.96-g0[0],ya+(yb-ya)*t+h-4*t*(1-t)*L*.03,a[1]+(b[1]-a[1])*t+o*.3-g0[1]];if(q)v.push(...q,...P);q=P}}}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(v,3));const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#3a3d40'}));ln.position.set(g0[0],0,g0[1]);scene.add(ln);return{falls}}
function pavilion(K,add,x,z,y,co,roof){for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])add(x+a*1.9,z+b*1.9,.14,.14,0,y-1,y+2.7,co,0);add(x,z,2.4,2.4,0,y-1,y+.18,co,0);K.box(x,z,2.6,2.6,0,y+2.7,y+2.85,co,0,0,co,15,true);const h=1.3,w=2.7,Y=y+2.85;[[-w,w,w,w],[w,w,w,-w],[w,-w,-w,-w],[-w,-w,-w,w]].forEach(q=>K.quad([x+q[0],Y,z+q[1]],[x+q[2],Y,z+q[3]],[x,Y+h,z],[x,Y+h,z],roof));add(x,z-1.6,1.6,.25,0,y,y+.6,co,0,0)}
