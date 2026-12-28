// Fauji Foundation campus, Naushera. Laid out by hand from the plan Adeel approved.
// Everything here is measured in the campus's own metres: u to the right seen from the road, v away from the road, y above the courtyard.
import {emblem} from './emblem.js';
import * as T from '../lib/three.module.min.js';
import {G,SITES,dem,ground,roadAt,inPoly,eachBuilding,lerp,clamp,smooth,hash,noise,rng} from './geo.js';
import {stone,rod,pot,cone,ring} from './props.js';import {Rooms} from './rooms.js';import {Plants,Grass} from './plants.js';import {Flags} from './flags.js';import {CU as LU,lightOnly} from './campusmat.js';
import {Kit,addSolid,solid,solids,covers,col} from './build.js';
const A=69.8*Math.PI/180,C=Math.cos(A),S=Math.sin(A),OX=26703.44,OZ=16530.97,Y0=803.6;
export const L2W=(u,v)=>[OX+u*C+v*S,OZ+u*S-v*C],W2L=(x,z)=>{x-=OX;z-=OZ;return[x*C+z*S,x*S-z*C]};
// the road runs across at a slant, and the front wall follows it
const front=u=>-95.5-.8408*(u+41.5),FD=[.7654,-.6436],FN=[-.6436,-.7654],F0=[-48.2,front(-48.2)],FP=(s,o=0)=>[F0[0]+FD[0]*s+FN[0]*o,F0[1]+FD[1]*s+FN[1]*o];
const G2S=54.986;      // the walkers' gate at the far end of the road wall: second panel from the corner
export const WALL=[[-56,33],[-56,-22.5],[-26.5,-22.5],[-31.5,-61],[-48.2,front(-48.2)],[-2.4,front(-2.4)],[20.5,-54],[20.5,33]];
const FIELD=[[-28,-24],[-33,-62],[-50.5,-89],[-62,-77],[-84,-58],[-84,-24]];
const HL=-37.2,HR=11.5,B1=10.1,E0=-54.1;       // left end, right side, back, road end of the building
// heights above the courtyard
const PL=.55,LB=2.95,LT=4.1,UF=4,PAR=5,RAIL=5.3,UB=6.65,RF=7.15,TOP=7.85,VD=2.4,CW=.36;
// the galleries reach GD further into the courtyard than first measured (Adeel: twice as deep), GF is their outer face on both wings
const GD=2.4,GF=-GD,LBAY=(GF-HL)/11,RBAY=(GF-E0)/17;
// stairs and washrooms at the inner corner: from CA to VD along v, twelve steps up to a landing at LH, then eight back; the landing roofs the children's toilet, so it sits a little over half way
const CA=-1.42,SP=[.40,.55],HS=(UF-PL)/20,GO=.3,LH=PL+12*HS,LB0=LH-.12,ST=2.75,SE=ST+11*GO,S2=SE-7*GO,TF=6.6,WD=[4.9,5.8],TD=[1.05,1.8],WU=[2.95,3.85];
const polyD=(p,x,z)=>{let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],ex=b[0]-a[0],ez=b[1]-a[1],t=clamp(((x-a[0])*ex+(z-a[1])*ez)/(ex*ex+ez*ez),0,1);d=Math.min(d,Math.hypot(a[0]+ex*t-x,a[1]+ez*t-z))}return inPoly(p,x,z)?-d:d};
const roadH=new Map();function frontH(u){const k=clamp(Math.round(u/3),-20,8);const f=k=>{let h=roadH.get(k);if(h===undefined){const w=L2W(k*3,front(k*3)-1),r=roadAt(...w);h=(r.d<13?dem(r.x,r.z):dem(...w))-Y0;roadH.set(k,h)}return h};const a=clamp(u/3,-20,8),i=Math.min(7,Math.floor(a));return lerp(f(i),f(i+1),a-i)}
// Ground above the courtyard: flat round the building, then a gentle even rise to the road.
// The back playground and the open way (13) lie lower: the cafeteria floor stands about a person's height above the way beside it.
const DROP=1.15,SLAB=.25,CU=-42.9,CV=B1,SV=12.3;       // drop, slab height, outer edge and back end of the open cafeteria floor (in line with the back wall), outer edge of the slab behind
function low(u,v){if(v<-10)return 0;const b=smooth(3.5,9.5,v),w=u<-38?smooth(-38,-42.5,u)*clamp((v+10)/11,0,1):0,e=u>11?smooth(11,12.5,u)*smooth(-3,11,v):0;return -DROP*Math.max(b,w,e)}
export function hs(u,v){return v>-57?low(u,v):lerp(0,frontH(u),clamp((v+57)/(front(u)+57),0,1.05))}

/* ---------- ground cover ---------- */
const CTR=[-14.6,-40],GR=[[[-41,-15.1],[-41,-22],[-27.2,-22],[-31,-55],[-19.7,-55],[-19.7,-15.1]]],PATCH=[[-46,-19,6],[-12,-70,7],[4,-84,9],[-22,-80,5],[-8,-100,8],[9,-72,5],[-20,17,8],[-34,26,7],[4,24,7],[-46,14,3.5],[-2,14,5],[16,-10,3],[16,-36,3.5],[-50,28,4],[-44,-72,2],[-26,-58,4]];
function green(u,v){let g=0;if(inPoly(GR[0],u,v)){g=.95;for(const m of[[-33,-18.6,2.2],[-26.2,-30,1.7]])g*=smooth(m[2]*.75,m[2]*1.2,Math.hypot(u-m[0],v-m[1])+noise(u*1.3,v*1.3)*.35)}
  for(const p of PATCH){const d=Math.hypot(u-p[0],v-p[1])/p[2]+noise(u*.35,v*.35)*.35;g=Math.max(g,.34*(1-smooth(.35,1.05,d)))}return g}
const hardAt=(u,v)=>u>-39&&u<HR+.6&&v>-15.1&&v<B1+1||u>-19.7&&u<HR+.6&&v>-55.6&&v<0||onDrive(u,v,.4)||u<-37&&u>CU-.1&&v>GF-.2&&v<CV+.1||u>CU-.1&&u<HR+.1&&v>CV-.1&&v<SV+.1;
const DR=[[-43.9,front(-43.9)],[-40.2,front(-40.2)],[-14.2,-55.2],[-19.6,-55.2]];
const onDrive=(u,v,p=0)=>polyD(DR,u,v)<p;
const apron=l=>{const a=l[0]-F0[0],b=l[1]-F0[1],s=a*FD[0]+b*FD[1],o=a*FN[0]+b*FN[1];return s>-6&&s<16&&o>-.5&&o<4.6};
function paint(g,s){const d=s<=512,poly=(p,c)=>{g.beginPath();p.forEach((q,i)=>{const w=L2W(...q);i?g.lineTo(...w):g.moveTo(...w)});g.closePath();g.fillStyle=c;g.fill()};
  // the same outline with a broken edge
  const rag=(p,a,st=1.1)=>{const o=[];for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],L=Math.hypot(r[0]-q[0],r[1]-q[1]),n=Math.max(1,L/st|0);for(let k=0;k<n;k++){const t=k/n,x=lerp(q[0],r[0],t),y=lerp(q[1],r[1],t);o.push([x+noise(x*.9+3,y*.9)*a+noise(x*2.7,y*2.7)*a*.5,y+noise(x*.9,y*.9+9)*a+noise(x*2.7+5,y*2.7)*a*.5])}}return o};
  const blob=(u,v,r,c)=>{const o=[];for(let i=0;i<22;i++){const t=i/22*6.283,q=r*(1+noise(u+Math.cos(t)*1.7,v+Math.sin(t)*1.7)*.42);o.push([u+Math.cos(t)*q,v+Math.sin(t)*q])}poly(o,c)};
  {const c=L2W(...CTR),k=g.createRadialGradient(...c,60,...c,560);k.addColorStop(0,'rgba(206,150,114,.44)');k.addColorStop(.55,'rgba(204,152,116,.30)');k.addColorStop(1,'rgba(204,152,116,0)');g.globalCompositeOperation='source-atop';g.fillStyle=k;g.fillRect(c[0]-560,c[1]-560,1120,1120);g.globalCompositeOperation='source-over'}      // the fields round here are bare red-brown earth in the video
  poly(d?rag([[-62,30],[24,30],[24,40],[-62,40]],1.6):[[-62,30],[24,30],[24,40],[-62,40]],'rgba(214,172,136,.62)');
  poly(d?rag(FIELD,.8):FIELD,'rgba(198,154,120,.80)');
  if(s<=256){g.lineWidth=.5;g.strokeStyle='rgba(138,96,70,.65)';g.beginPath();for(let v=-88;v<-24;v+=1.7){let a=null,b=null;for(let u=-84;u<-26;u+=.7)if(inPoly(FIELD,u,v)){a??=u;b=u}if(a===null)continue;for(let u=a+.4;u<b;u+=1.4){const w=L2W(u,v+noise(u*.2,v)*.35);u===a+.4?g.moveTo(...w):g.lineTo(...w)}}g.stroke()}
  poly(WALL,'rgba(255,234,212,.88)');if(!d)poly([[-39,-15],[-39,11],[12,11],[12,-55.5],[-19.6,-55.5],[-19.6,-15]],'rgba(206,202,194,.96)');
  if(!d){poly(DR,'rgba(200,196,189,.95)');poly(GR[0],'rgba(112,124,66,.75)');return}
  const R=rng(5);for(let i=0;i<150;i++){const u=-55+R()*75,v=-126+R()*158;if(!inPoly(WALL,u,v))continue;blob(u,v,.6+R()*2.6,['rgba(244,222,200,.35)','rgba(206,172,140,.30)','rgba(232,204,176,.35)'][i%3])}      // paler and browner earth
  for(const p of PATCH)for(let i=0;i<Math.round(p[2]*2.4);i++){const a=R()*6.28,q=Math.sqrt(R())*p[2]*.8,u=p[0]+Math.cos(a)*q,v=p[1]+Math.sin(a)*q;if(inPoly(WALL,u,v))blob(u,v,.35+R()*1.1,'rgba(136,138,84,.50)')}
  poly(rag(GR[0],.45,.8),'rgba(118,130,70,.76)');for(let i=0;i<46;i++){const u=-41+R()*21,v=-55+R()*40;if(inPoly(GR[0],u,v))blob(u,v,.2+R()*.7,'rgba(196,164,128,.6)')}
  blob(-33,-18.6,2.1,'rgba(208,176,142,.8)');blob(-26.2,-30,1.6,'rgba(208,176,142,.75)');
  const VG=[FP(-7,-1),FP(-7,4.5),FP(20,4.5),FP(20,-.2)];poly(rag(VG,.9),'rgba(212,184,154,.8)');
  // the ground shader reads a nearly solid coat as paving, so thin the coat wherever it is bare earth or grass
  g.globalCompositeOperation='destination-out';for(const p of[WALL,VG,FIELD,[[-62,33],[24,33],[24,40],[-62,40]]])poly(p,'rgba(0,0,0,.26)');g.globalCompositeOperation='source-over';
  poly(rag([FP(-.3,-1),FP(-.9,5),FP(12.6,5),FP(11.6,-1)],.25),'rgba(196,190,180,.96)');      // apron at the gate
  poly(rag(DR,.28,.8),'rgba(200,196,189,.95)');poly([[-47.2,-89],[-34,-66.6],[-31.6,-68.2],[-44.6,-90.8]],'rgba(196,192,185,.95)');
  poly(rag([[-38.8,-15],[-38.8,11],[12.2,11],[12.2,-55.4],[-19.6,-55.4],[-19.6,-15]],.10,.7),'rgba(206,202,194,.96)')}

let SITE;export function placeCampus(){if(SITES.length)return;const c=L2W(-17,-46),s={x:c[0],z:c[1],R:112,P:560,hid:[],inside:(x,z,p=0)=>{const l=W2L(x,z),f=apron(l);if(f)return true;return polyD(WALL,...l)<p||polyD(FIELD,...l)<Math.min(p,.5)},
    h(x,z,h,rd){const l=W2L(x,z),d=polyD(WALL,...l),w=(1-smooth(.5,12,d))*smooth(4.6,6.6,rd);return w>0?lerp(h,Y0+hs(...l),w):h},
    grass(x,z){const l=W2L(x,z);if(apron(l))return 0;if(polyD(WALL,...l)>0)return .03;return hardAt(...l)?0:green(...l)},hard(x,z){const l=W2L(x,z);return !!apron(l)||hardAt(...l)},paint};
  eachBuilding(s.x,s.z,s.R,i=>{const l=W2L(G.b.x[i],G.b.z[i]),r=Math.hypot(G.b.w[i],G.b.d[i])/4;if(polyD(WALL,...l)<r+2||polyD(FIELD,...l)<r)s.hid.push(i)});for(const i of s.hid){G.b.x[i]=-9999;G.b.z[i]=-9999}s.own=true;SITE=s;SITES.push(s)}

/* ---------- lettering and pictures, all drawn here ---------- */
const CELLS={};
function atlas(){const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d'),cell=(n,x,y,w,h,f)=>{CELLS[n]=[(x+2)/2048,1-(y+h-2)/1024,(w-4)/2048,(h-4)/1024];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()};
  const fill=(w,h,b)=>{g.fillStyle=b;g.fillRect(0,0,w,h)},R=rng(12);
  for(const[n,x,a,b]of[['gateL',0,'FAUJI  FOUNDATION','NAUSHERA'],['gateR',640,'EDUCATION  SYSTEM','CAMPUS']])cell(n,x,0,640,170,(w,h)=>{fill(w,h,'#e9e8ea');g.fillStyle='#23262e';g.textBaseline='middle';g.font='700 62px "Baloo 2","Segoe UI",sans-serif';g.textAlign='center';g.fillText(a,w/2,56,w-70);g.textAlign=n==='gateL'?'right':'left';g.fillText(b,n==='gateL'?w-26:26,124,w-60);g.strokeStyle='rgba(120,110,100,.35)';g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);for(let i=0;i<14;i++){g.fillStyle='rgba(130,112,92,.10)';g.fillRect(R()*w,0,3+R()*7,h*R())}});
  cell('plaque',1290,0,100,90,(w,h)=>{fill(w,h,'#23272c');g.fillStyle='#c9ccc9';g.font='600 20px "Noto Naskh Arabic","Geeza Pro",Tahoma,sans-serif';g.textAlign='center';g.fillText('کیمپس',50,36);g.fillText('نوشہرہ',50,68)});
  for(let k=0;k<5;k++)cell('board'+k,k*300,180,290,220,(w,h)=>{fill(w,h,'#e6e9ee');g.fillStyle='#2a55a0';g.fillRect(8,8,w-16,34);g.fillStyle='#eef2f8';g.fillRect(60,18,w-120,12);for(let j=0;j<3;j++)for(let i=0;i<4;i++){g.fillStyle=(i+j+k)%3?'#3b66ad':'#7d9bcb';g.fillRect(14+i*67,52+j*55,58,36);g.fillStyle='rgba(60,72,96,.55)';for(let q=0;q<2;q++)g.fillRect(16+i*67,92+j*55+q*5,30+R()*22,2.4)}});
  cell('banner',0,410,200,270,(w,h)=>{fill(w,h,'#eef0ef');g.fillStyle='#1d5b3c';g.fillRect(60,16,80,54);g.fillStyle='rgba(50,60,70,.7)';for(let i=0;i<13;i++)g.fillRect(26,92+i*12,100+R()*48,4)});
  cell('notice',210,410,190,268,(w,h)=>{fill(w,h,'#f0efec');g.fillStyle='rgba(40,46,56,.78)';g.fillRect(34,18,w-68,12);g.fillRect(54,40,w-108,7);for(let i=0;i<14;i++)g.fillRect(20,70+i*13,(w-46)*(.6+R()*.4),4)});
  cell('pin',500,410,260,170,(w,h)=>{fill(w,h,'#5a2a1c');g.fillStyle='#c23a20';g.fillRect(5,5,w-10,h-10);g.fillStyle='#e9b44a';g.beginPath();for(let i=0;i<13;i++)for(const y of[20,h-20]){g.moveTo(18+i*18.6+9,y);g.arc(18+i*18.6,y,9,0,6.3)}for(let i=0;i<8;i++)for(const x of[20,w-20]){g.moveTo(x+9,20+i*18.6);g.arc(x,20+i*18.6,9,0,6.3)}g.fill();g.fillStyle='#e3c078';g.fillRect(22,22,w-44,h-44);[[34,32,60,46],[104,34,44,60],[160,30,62,40],[36,88,54,48],[158,80,64,54],[102,104,46,34]].forEach(([x,y,a,b],i)=>{g.fillStyle=['#f6f2e6','#f3dfe0','#fbfaf4','#dfeadd','#f8f4e8','#dde6f0'][i];g.fillRect(x,y,a,b);g.fillStyle='rgba(60,60,70,.55)';for(let q=0;q<b/8-1;q++)g.fillRect(x+5,y+6+q*8,(a-10)*(.5+R()*.5),2.4)})});
  cell('hoop',770,410,260,170,(w,h)=>{fill(w,h,'#eceeef');g.strokeStyle='#27406e';g.lineWidth=9;g.strokeRect(6,6,w-12,h-12);g.strokeRect(86,62,88,72)});
  cell('white',1760,410,60,60,(w,h)=>fill(w,h,'#ffffff'));
  cell('tile',1840,410,200,200,(w,h)=>{fill(w,h,'#c9cbc6');for(let j=0;j<5;j++)for(let i=0;i<5;i++){const q=226+R()*12|0;g.fillStyle=`rgb(${q},${q},${q-4})`;g.fillRect(i*40+1,j*40+1,38,38)}});
  cell('fcol',1040,410,300,162,(w,h)=>{fill(w,h,'#3f8fcb');g.fillStyle='#eef0f0';g.fillRect(12,12,w-24,h-24);emblem(g,w/2,h/2,66)});
  cell('pk',1350,410,390,260,(w,h)=>{fill(w,h,'#f0f0ec');g.fillStyle='#0b4a2c';g.fillRect(0,0,w*.75,h);const x=w*.375,y=h/2;g.fillStyle='#f0f0ec';g.beginPath();g.arc(x,y,h*.3,0,6.3);g.fill();g.fillStyle='#0b4a2c';g.beginPath();g.arc(x+h*.075,y-h*.065,h*.27,0,6.3);g.fill();g.fillStyle='#f0f0ec';g.beginPath();for(let i=0;i<10;i++){const a=-.72+i*.6283,r=i&1?h*.04:h*.1;g.lineTo(x+h*.15+Math.cos(a)*r,y-h*.13+Math.sin(a)*r)}g.fill()});
  for(let k=0;k<60;k++)cell('n'+k,(k%20)*100,690+(k/20|0)*60+0,96,56,(w,h)=>{const f=k<30?101+k:201+k-30;fill(w,h,'#26323a');g.fillStyle='#eef0ea';g.font='700 38px "Baloo 2",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(f,w/2,h/2+3)});
  // the canteen's packets: made-up plain designs, no real maker's name
  const pack=(n,x,w,h,a,b,f)=>cell(n,x,872,w,h,(w,h)=>{const l=g.createLinearGradient(0,0,w,0);l.addColorStop(0,b);l.addColorStop(.3,a);l.addColorStop(.75,a);l.addColorStop(1,b);g.fillStyle=l;g.fillRect(0,0,w,h);f(w,h);g.fillStyle='rgba(255,255,255,.28)';for(let i=0;i<5;i++)g.fillRect(R()*w,h*.06,1+R()*3,h*.88);g.fillStyle='rgba(235,235,235,.55)';if(h>100){g.fillRect(0,0,w,7);g.fillRect(0,h-7,w,7)}});
  const word=(t,x,y,s,c,m)=>{g.fillStyle=c;g.font=`800 ${s}px "Baloo 2","Segoe UI",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,m)};
  [['#e8821c','#b9560f'],['#a9cf2f','#6f9a1c'],['#c22a22','#861713'],['#1f6b36','#12441f'],['#efb51f','#c08312']].forEach(([a,b],k)=>pack('chip'+k,k*92,88,146,a,b,(w,h)=>{g.fillStyle='#f6e3a0';g.beginPath();g.ellipse(w/2,h*.36,33,23,-.15,0,6.3);g.fill();word('WADI',w/2,h*.35,23,'#7d1a14',58);word('chips',w/2,h*.55,17,'#fff6df',60);g.fillStyle='#f0cf6a';for(let i=0;i<4;i++){g.beginPath();g.ellipse(20+i*16,h*.78+(i%2)*8,13,8,i,0,6.3);g.fill()}}));
  [['#d9a63a','#a9741d'],['#c9582a','#8f3514']].forEach(([a,b],k)=>pack('nim'+k,470+k*92,88,146,a,b,(w,h)=>{g.fillStyle='#7d1a14';g.fillRect(0,12,w,42);word('NIMCO',w/2,34,24,'#fff1c4',74);for(let i=0;i<170;i++){g.fillStyle=['#e9c35c','#b8742a','#f0d98a','#7c4a1c','#6f8a35'][R()*5|0];g.save();g.translate(8+R()*(w-16),62+R()*70);g.rotate(R()*3);g.fillRect(-5,-1.3,10,2.6);g.restore()}}));
  [['#7d2f8a','#561d61','ZEERA'],['#c8322b','#8e1d18','GLUCOSE'],['#2c5fa8','#1b3f77','CREAM'],['#d8a22c','#a87514','NAN KHATAI']].forEach(([a,b,t],k)=>pack('bis'+k,660+k*165,160,70,a,b,(w,h)=>{word(t,62,h*.4,24,'#fff3d2',108);word('biscuits',58,h*.74,15,'#ffe9b0');g.fillStyle='#d9a45c';g.beginPath();g.arc(132,35,21,0,6.3);g.fill();g.fillStyle='#b67c36';for(let i=0;i<7;i++)g.fillRect(120+(i%3)*10,24+(i/3|0)*10,3,3)}));
  cell('rackh',660,946,330,76,(w,h)=>{fill(w,h,'#b3171d');g.strokeStyle='#8a0f14';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#f3d36a';g.beginPath();g.ellipse(w/2,h/2,96,29,0,0,6.3);g.fill();word('WADI CHIPS',w/2,h/2+2,33,'#8e1419',170)});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

// smooth enamel and metal (21) instead of plastered (0)
const paintOnly=k=>{for(let i=0;i<k.f.length;i+=4)if(k.f[i]===0)k.f[i]=21;return k};
/* ---------- the campus itself ---------- */
const TEAL=col('#b2d0ce'),TEAL2=col('#9fc4c3'),LTEAL=col('#c3d9d3'),PINK=col('#dcc2b9'),PINK2=col('#d6b9af'),CREAM=col('#e5decb'),WHITE=col('#e9e7e0'),CONC=col('#dedad2'),GREY=col('#c9c4c0'),STEEL=col('#9fb4b8'),SPIR=col('#a9c6cd'),RAILC=col('#6f8280'),TILE=col('#eeece6'),FLOOR=col('#f3e3d0'),AMBER=col('#dba468'),ORANGE=col('#c98a32'),DARK=col('#33261f'),FRAME=col('#6d4a26'),GLASS=col('#1b2624'),IRON=col('#3c4244'),BLUE=col('#2f90ff'),REDB=col('#7a3a30');
const ROOMR=[[-51.3],[-46.9],[-42.9],[-39.1],[-37.3],[-29.45],[-27.95],[-19.5],[-7.4],[-2.5]],WINR=[-49.2,-44.6,-33.4,-23.6,-13.2],UPR=[-53.1,-45.9,-39.2,-32.7,-26.3,-19.5,-14.1,-7.6,-2.6],UWINR=[-49.6,-42.5,-29.6,-17.4,-10.8,-4.4];
const CAFW=[[4.05,5.4,1.35,2.83],[6.75,8.1,1.35,2.83]];      // the cafeteria's two serving windows in the end wall: girls' near S1, boys' near the back
const ROOML=[[-36.25],[-32.6,1],[-30,1],[-23.8,1],[-17.2,1],[-10.4,1],[-3.6]],WINL=[-28.3,-13.6],UPL=[[-35.6,1],[-30.2,1],[-23.9,1],[-21.8],[-17.2,1],[-10.4,1],[-3.6,1]],UWINL=[-33,-26.8,-19.7,-13.6,-7];
export class Campus{
  constructor(scene,mat,sky,flora,gl){this.gl=gl;this.site=SITE;this.sky=sky;this.mats=mat;this.hi=1;mat=this.mat=mat[1];this.open=0;this.want=0;const g=this.g=new T.Group();g.position.set(OX,Y0,OZ);g.rotation.y=-A;scene.add(g);this.own=[];
    const K=this.K=new Kit(),D=this.D=new Kit(),F=this.F=new Kit(),P=this.P=new Kit();this.glass=new Kit();this.S=new Kit();this.cells=CELLS;this.lines=[];this.tex=atlas();
    this.building();this.stairs();this.spiral();this.roof();this.yard();this.cafeteria();this.walls();this.gate();this.grounds();
    const sm=this.signMat=lightOnly(new T.MeshLambertMaterial({map:this.tex,vertexColors:true})),add=(k,m,cast=true)=>{paintOnly(k);const e=new T.Mesh(k.geo(),m);e.castShadow=cast;e.receiveShadow=true;g.add(e);return e};
    this.shell=add(K,mat);this.det=[add(D,mat),add(P,sm,false)];this.fine=[add(F,mat),add(this.S,sm,false)];
    // the big walls are first drawn into the depth buffer alone, so the costly paint is only worked out for what you can see
    {const dm=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});for(const m of[this.shell,this.det[0]]){const e=new T.Mesh(m.geometry,dm);e.renderOrder=-1;m.add(e)}}
    // barbed wire: one-pixel lines that fade out long before they can shimmer
    const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(this.lines,3));const lm=this.lineMat=new T.LineBasicMaterial({color:'#8d9294',transparent:true,depthWrite:false});lm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vD;').replace('#include <project_vertex>','#include <project_vertex>\nvD=length(mvPosition.xyz);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vD;').replace('#include <color_fragment>','diffuseColor.a*=min(1.,11./max(vD,.1))*(1.-smoothstep(50.,85.,vD));')};
    const l=new T.LineSegments(lg,lm);l.layers.set(1);g.add(l);this.fine.push(l);
    this.rooms.build(g,mat);this.trees(scene,flora);g.updateMatrixWorld(true);LU.uCI.value.copy(g.matrixWorld).invert();for(const m of[this.shell,...this.det,...this.fine]){m.matrixAutoUpdate=false}
    this.K=this.D=this.F=this.P=this.lines=this.glass=this.S=null}
  /* ---- small tools ---- */
  sol(u0,u1,v0,v1,y0,y1,k=0){const w=L2W((u0+u1)/2,(v0+v1)/2),b=solid(...w,Math.abs(u1-u0)/2,Math.abs(v1-v0)/2,A,Y0+y0,Y0+y1,k);addSolid(b,this.own);return b}
  // box with pictures that run on from one box to the next
  bx(K,u0,u1,v0,v1,y0,y1,c,st=16,o={}){const t=o.top===undefined?c:o.top,sd=o.sd||0,f=o.f??15,p=(u,v,y)=>[u,y,-v];
    if(f&1)K.quad(p(u0,v0,y0),p(u1,v0,y0),p(u1,v0,y1),p(u0,v0,y1),c,st,sd,u0,y0);if(f&2)K.quad(p(u1,v0,y0),p(u1,v1,y0),p(u1,v1,y1),p(u1,v0,y1),c,st,sd,v0,y0);
    if(f&4)K.quad(p(u1,v1,y0),p(u0,v1,y0),p(u0,v1,y1),p(u1,v1,y1),c,st,sd,-u1,y0);if(f&8)K.quad(p(u0,v1,y0),p(u0,v0,y0),p(u0,v0,y1),p(u0,v1,y1),c,st,sd,-v1,y0);
    if(t)K.quad(p(u0,v0,y1),p(u1,v0,y1),p(u1,v1,y1),p(u0,v1,y1),t,o.ts??st,sd,u0,v0);if(o.bot)K.quad(p(u0,v1,y0),p(u1,v1,y0),p(u1,v0,y0),p(u0,v0,y0),o.bot===true?c:o.bot,o.bs??st,sd,u0,v0)}
  // the same along either axis: s runs along the wall, t through it
  ab(K,ax,s0,s1,t0,t1,...r){ax==='u'?this.bx(K,s0,s1,t0,t1,...r):this.bx(K,t0,t1,s0,s1,...r)}
  line(K,a,b,th,y0,y1,c,st=16,k=null,top=c){const du=b[0]-a[0],dv=b[1]-a[1],L=Math.hypot(du,dv),ph=Math.atan2(dv,du),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(c)K.box(m[0],-m[1],L/2,th/2,-ph,y0,y1,c,st,m[0]*3|0,top);if(k!==null){const w=L2W(...m);const q=solid(...w,L/2,th/2,A-ph,Y0+y0,Y0+y1,k);addSolid(q,this.own);return q}}
  pipe(K,a,b,r,c,n=6,st=0){const p=new T.Vector3(a[0],a[2],-a[1]),q=new T.Vector3(b[0],b[2],-b[1]),d=q.clone().sub(p),L=d.length();d.normalize();const e=new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize(),f=d.clone().cross(e),B=K.p.length/3;for(let k=0;k<2;k++)for(let i=0;i<n;i++){const t=i/n*6.2832,x=e.x*Math.cos(t)+f.x*Math.sin(t),y=e.y*Math.cos(t)+f.y*Math.sin(t),z=e.z*Math.cos(t)+f.z*Math.sin(t),o=k?q:p;K.p.push(o.x+x*r,o.y+y*r,o.z+z*r);K.n.push(x,y,z);K.c.push(...c);K.u.push(i*.1,k*L);K.f.push(st,0,1e4,1e4)}for(let i=0;i<n;i++){const j=(i+1)%n;K.i.push(B+i,B+j,B+n+j,B+i,B+n+j,B+n+i)}}
  // wall with openings cut out of it; holes are [from, to, bottom, top]
  wall(K,ax,s0,s1,t0,t1,y0,y1,holes,c,st=16,o={}){const e=[...new Set([s0,s1,...holes.flatMap(h=>[h[0],h[1]])])].filter(s=>s>=s0&&s<=s1).sort((a,b)=>a-b);for(let i=0;i<e.length-1;i++){const a=e[i],b=e[i+1],m=(a+b)/2,H=holes.filter(h=>h[0]<m&&h[1]>m&&h[3]>y0&&h[2]<y1).sort((p,q)=>p[2]-q[2]);let y=y0;for(const h of H){if(h[2]>y)this.ab(K,ax,a,b,t0,t1,y,h[2],c,st,o);y=h[3]}if(y<y1)this.ab(K,ax,a,b,t0,t1,y,y1,c,st,{...o,bot:H.length?c:0})}}
  // flat picture on a wall. dir: which way it faces (-1 toward the road or the left, 1 away)
  pic(n,ax,s,t,y,w,h,dir=-1){const[U,V,W,H]=CELLS[n],p=(s,y)=>ax==='u'?[s,y,-t]:[t,y,-s],l=ax==='u'?dir<0:dir>0,a=l?s-w/2:s+w/2,b=l?s+w/2:s-w/2;this.P.quad(p(a,y),p(b,y),p(b,y+h),p(a,y+h),[1,1,1],0,0,U,V,W,H)}
  // door: a frame that stands proud and a leaf set back in the wall
  door(ax,s,t,y,dark,no,dir=-1){const w=.5,h=2.1,D=this.D,d=dir,o=(a,b)=>d<0?[t+a,t+b]:[t-b,t-a],q=(s0,s1,a,b,y0,y1,c,K=D,st=0)=>this.ab(K,ax,s0,s1,...o(a,b),y0,y1,c,st,{bot:true});
    q(s-w-.05,s-w+.04,-.025,.12,y,y+h+.05,dark?FRAME:col('#a86f25'));q(s+w-.04,s+w+.05,-.025,.12,y,y+h+.05,dark?FRAME:col('#a86f25'));q(s-w-.05,s+w+.05,-.025,.12,y+h-.04,y+h+.05,dark?FRAME:col('#a86f25'));
    if(no!==undefined)this.pic('n'+no,ax,s+(ax==='u'?-1:1)*(w+.28),d<0?t-.03:t+.03,y+1.78,.34,.2,d)}
  window(ax,s,t,y,w,h,dir=-1,o={}){const D=this.D,q=(s0,s1,a,b,y0,y1,c,K=D,st=0,x)=>dir<0?this.ab(K,ax,s0,s1,t+a,t+b,y0,y1,c,st,x):this.ab(K,ax,s0,s1,t-b,t-a,y0,y1,c,st,x),fc=o.fc||col('#8b8f8c');
    for(const e of[0,1])this.pane(ax,s-w/2+e*w/2,s+e*w/2,dir<0?t+.08+e*.03:t-.08-e*.03,y,y+h);for(const e of[-1,1])q(s+e*w/2-.03,s+e*w/2+.03,.04,.12,y,y+h,fc);for(const e of[0,h])q(s-w/2,s+w/2,.04,.12,y+e-.03,y+e+.03,fc);q(s-.025,s+.025,.05,.12,y,y+h,fc);
    if(o.shade)q(s-w/2-.16,s+w/2+.16,-.45,.02,y+h+.10,y+h+.17,o.sc||LTEAL,D,16,{bot:true});if(o.sill!==0)q(s-w/2-.05,s+w/2+.05,-.05,.05,y-.07,y,CONC,D,16);
    const n=Math.round(w/.13);for(let i=1;i<n;i++){const u=s-w/2+w*i/n,T_=dir<0?t+.05:t-.05;ax==='u'?this.pipe(this.F,[u,T_,y],[u,T_,y+h],.007,IRON,4):this.pipe(this.F,[T_,u,y],[T_,u,y+h],.007,IRON,4)}for(const e of[.33,.67]){const T_=dir<0?t+.05:t-.05;ax==='u'?this.pipe(this.F,[s-w/2,T_,y+h*e],[s+w/2,T_,y+h*e],.008,IRON,4):this.pipe(this.F,[T_,s-w/2,y+h*e],[T_,s+w/2,y+h*e],.008,IRON,4)}}
  pane(ax,s0,s1,t,y0,y1){const p=(s,y)=>ax==='u'?[s,y,-t]:[t,y,-s];this.glass.quad(p(s0,y0),p(s1,y0),p(s1,y1),p(s0,y1),[1,1,1])}
  // the veranda walls are solid except where a door is
  doorway(ax,s0,s1,y0,y1,doors){let s=s0;const q=(a,b,c,d)=>ax==='u'?this.sol(a,b,VD,VD+.23,c,d):this.sol(VD,VD+.23,a,b,c,d);for(const d of doors){q(s,d-.5,y0,y1);q(d-.5,d+.5,y0+2.1,y1);s=d+.5}q(s,s1,y0,y1)}
  /* ---- the two wings ---- */
  building(){const{K,D,F}=this,I=.23;
    // floors: a raised base, an upper slab and a roof, each its own piece
    const L=[HL,HR,GF,B1],R=[GF,HR,E0,GF],UPS=[[HL,ST,GF,B1],[ST,S2,SP[0],VD+.1],[ST,HR,VD,B1],[ST,HR,GF,CA]],slab=(y0,y1,k)=>{this.sol(...L,y0,y1,k);this.sol(...R,y0,y1,k)};slab(-1,PL,2);for(const q of[...UPS,R])this.sol(...q,UF-.15,UF);slab(RF-.15,RF);
    const base={top:FLOOR,ts:17};this.bx(K,HL,HR,GF,B1,-1.7,PL,PINK2,16,base);this.bx(K,GF,HR,E0,GF,-1.7,PL,PINK2,16,base);
    for(const[y0,y1,bc]of[[UF-.15,UF,1],[RF-.15,RF,1]]){const o={top:y1===RF?col('#cfc8bf'):FLOOR,ts:y1===RF?18:17,bot:CREAM,bs:17};if(y1===RF)this.bx(K,HL+.1,HR-.1,GF+.1,B1-.1,y0,y1,CREAM,16,o);else{this.bx(K,HL+.1,ST,GF+.1,B1-.1,y0,y1,CREAM,16,o);this.bx(K,ST,HR-.1,VD+.1,B1-.1,y0,y1,CREAM,16,o);this.bx(K,ST,HR-.1,GF+.1,CA-.1,y0,y1,CREAM,16,o);this.bx(K,ST,S2,SP[0],VD+.1,y0,y1,CREAM,16,o)}this.bx(K,GF+.1,HR-.1,E0+.1,GF+.1,y0,y1,CREAM,16,o)}
    // courtyard sides
    this.side('u',HL,GF,11,LBAY);this.side('v',E0,GF,17,RBAY);
    // veranda back walls, white below on the left wing
    const dh=(a,y)=>a.map(d=>[(d[0]??d)-.5,(d[0]??d)+.5,y,y+2.1]),wh=(a,y,w=1.1,h=1.3)=>a.map(s=>[s-w/2,s+w/2,y,y+h]),in_={top:0};
    const hl=[...dh(ROOML,PL),...wh(WINL,1.35)],hr=[[CA,VD,PL,3.4],...dh(ROOMR,PL),...wh(WINR,1.3)],ul=[...dh(UPL,UF),...wh(UWINL,UF+.8)],ur=[[CA,VD,UF,UF+2.55],...dh(UPR,UF),...wh(UWINR,UF+.8)];
    this.wall(K,'u',HL+.1,VD+I,VD,VD+I,PL,1.7,hl,WHITE,17,in_);this.wall(K,'u',HL+.1,VD+I,VD,VD+I,1.7,UF-.15,hl,CREAM,17,in_);this.wall(K,'u',HL+.1,VD+I,VD,VD+I,UF,UF+1.15,ul,WHITE,17,in_);this.wall(K,'u',HL+.1,VD+I,VD,VD+I,UF+1.15,RF-.15,ul,CREAM,17,in_);
    this.wall(K,'v',E0+.1,VD,VD,VD+I,PL,UF-.15,hr,CREAM,17,in_);this.wall(K,'v',E0+.1,VD,VD,VD+I,UF,RF-.15,ur,CREAM,17,in_);
    for(const[w,a,b,h]of[[WD,PL,UF,1.95],[WU,UF,RF,2.1]]){this.doorway('u',HL,w[0],a,b,(a===PL?ROOML:UPL).map(d=>d[0]));this.sol(w[1],HR-I,VD,VD+I,a,b);this.sol(...w,VD,VD+I,a+h,b)}
    this.doorway('v',E0,CA,PL,UF,ROOMR.map(d=>d[0]));this.doorway('v',E0,CA,UF,RF,UPR);this.sol(VD,VD+I,CA,VD,3.4,UF);this.sol(VD,VD+I,CA,VD,UF+2.55,RF);this.core(I);
    this.bx(K,HL+.003,HL+.12,VD+.003,VD+I,PL,UF-.15,CREAM,17,{top:0});this.bx(K,HL+.003,HL+.12,VD+.003,VD+I,UF,RF-.15,CREAM,17,{top:0});
    // pale tiles along the foot of the walls, broken at the doors
    this.wall(D,'u',HL+.1,VD,VD-.018,VD,PL,PL+.13,hl,TILE,21);this.wall(D,'u',HL+.1,ST,VD-.018,VD,UF,UF+.13,ul,TILE,21);this.wall(D,'v',E0+.1,VD,VD-.018,VD,PL,PL+.13,hr,TILE,21);this.wall(D,'v',E0+.1,CA,VD-.018,VD,UF,UF+.13,ur,TILE,21);this.bx(D,HL-.02,HL,VD-.02,CV,PL,PL+.13,TILE,21);
    let n=0;for(const d of ROOMR)this.door('v',d[0],VD,PL,d[1],n++);n=11;for(const d of [...ROOML].reverse())this.door('u',d[0],VD,PL,d[1],d[0]===-36.25?undefined:n++);n=30;for(const d of UPR)this.door('v',d,VD,UF,0,n++);for(const d of [...UPL].reverse())this.door('u',d[0],VD,UF,d[1],n++);
    for(const s of WINR)this.window('v',s,VD,1.3,1.1,1.3);for(const s of UWINR)this.window('v',s,VD,UF+.8,1.1,1.3);for(const s of WINL)this.window('u',s,VD,1.35,1.1,1.3);for(const s of UWINL)this.window('u',s,VD,UF+.8,1.1,1.3);
    // back wall: 14 windows on each floor
    const bw=[];for(let k=0;k<14;k++)bw.push(-34.75+3.46*k);const oh=a=>[...a.flatMap(s=>[[s-.95,s+.95,1.5,2.75],[s-.95,s+.95,5.2,6.45]])];
    const skin=(ax,s0,s1,t0,t1,a,dir)=>{const h=oh(a),P=[[PL,3.35,PINK],[3.35,4.3,LTEAL],[4.3,6.75,PINK],[6.75,TOP,LTEAL]];for(const[y0,y1,c]of P)this.wall(K,ax,s0,s1,t0,t1,y0,y1,h,c,16,{top:y1===TOP?c:0});const T_=dir>0?t1:t0;for(const s of a){this.window(ax,s,T_,1.5,1.9,1.25,dir,{shade:1,clear:ax==='v'&&s>3.5&&s<4.2});this.window(ax,s,T_,5.2,1.9,1.25,dir,{shade:1,clear:ax==='v'&&(s>0&&s<1||s===3.6)})}
      for(let k=0;k<a.length;k+=2){const s=a[k]+1.7;for(const y of[3.75,7.15])this.ab(D,ax,s-.13,s+.13,dir>0?T_-.02:T_-.03,dir>0?T_+.03:T_+.02,y,y+.26,DARK,0)}};
    skin('u',HL,HR,B1-I,B1,bw,1);const rw=[];for(let k=0;k<18;k++)rw.push(k===16?3.6:-52+3.5*k);skin('v',E0,B1,HR-I,HR,rw,1);
    this.sol(HL,HR,B1-I,B1,PL,TOP);this.sol(HR-I,HR,E0,B1,PL,TOP);
    for(const s of[-33.1,-22.7,-12.3,4.9])this.pipe(D,[s,B1+.07,0],[s,B1+.07,7.3],.055,WHITE,7);for(const s of[-50.2,-36.2,-22.2,-8.2,2.3])this.pipe(D,[HR+.07,s,0],[HR+.07,s,7.3],.055,WHITE,7);
    this.bx(K,CU,HR,B1,SV,-1.9,SLAB,CONC,16,{top:FLOOR,ts:18});this.sol(CU,HR,B1,SV,-1.9,SLAB,2);
    // the end by the cafeteria: rooms behind, both verandas closed with a low wall and rail upstairs
    const ew=(y0,y1,c,o)=>this.wall(K,'v',VD,B1-I,HL,HL+I,y0,y1,o||[],c,16,{top:y1===TOP?c:0});ew(PL,2.95,col('#e4c6b2'),CAFW);ew(2.95,4.1,LTEAL);ew(4.1,UB,PINK);ew(UB,TOP,LTEAL);this.sol(HL,HL+I,VD,B1,PL,TOP);
    this.bx(K,HL,HL+.2,GF,VD,LB,LT,TEAL);this.bx(K,HL,HL+.2,GF,VD,UB,TOP,TEAL);this.bx(K,HL+.03,HL+.19,GF+CW,VD,UF,PAR,PINK);this.sol(HL,HL+.2,GF,VD,LB,PAR+.3);this.sol(HL,HL+.2,GF,VD,UB,TOP);this.pipe(D,[HL+.11,GF+CW,RAIL],[HL+.11,VD,RAIL],.03,RAILC,8,21);for(let v=GF+CW+.3;v<VD;v+=.55)this.bx(F,HL+.096,HL+.124,v-.014,v+.014,PAR,RAIL,RAILC,21,{top:0});
    // front end wall
    const f=[[3.5,6.3,1.3,2.75]],fw=(y0,y1,c,o=f,a=VD)=>this.wall(K,'u',a,HR,E0,E0+I,y0,y1,o,c,16,{top:y1===TOP?c:0});fw(PL,LB,PINK);fw(LB,LT,LTEAL);fw(LT,UB,PINK);this.sol(VD,HR,E0,E0+I,PL,RF);
    this.wall(K,'u',GF,HR,E0,E0+.2,UB,TOP,[[2.9,4.4,RF,TOP+1]],LTEAL,16);this.bx(K,GF+CW,VD,E0,E0+.2,LB,LT,LTEAL);this.bx(K,GF+CW,1,E0+.03,E0+.19,UF,PAR,PINK);this.sol(GF+CW,1,E0,E0+.2,UF,PAR+.3);this.sol(GF,VD,E0,E0+.2,LB,UF);this.sol(GF,HR,E0,E0+.2,UB,RF);this.sol(GF,2.9,E0,E0+.2,RF,TOP);this.sol(4.4,HR,E0,E0+.2,RF,TOP);
    this.pipe(D,[GF+CW,E0+.1,RAIL],[1,E0+.1,RAIL],.03,RAILC,8,21);for(let u=GF+CW+.3;u<1.05;u+=.55)this.pipe(F,[u,E0+.1,PAR],[u,E0+.1,RAIL],.016,RAILC,5,21);
    for(const y of[LB+.02,UB+.02])this.bx(D,GF+CW-.1,VD+.4,E0-.5,E0,y,y+.08,TEAL,16,{bot:true});
    this.window('u',4.9,E0,1.3,2.8,1.45,-1,{fc:col('#7c776e')});this.pic('notice','u',7.35,E0-.02,.75,1.35,1.95);this.bx(D,6.62,8.08,E0-.018,E0,.7,2.75,IRON,0);
    {const l={ax:'u',s0:HL+I,s1:2.6,t0:VD+I,t1:B1-I,rw:bw},r={ax:'v',s0:E0+I,s1:CA-I,t0:VD+I,t1:HR-I,rw:rw.filter(v=>v<CA)},gh=UF-.15,uh=RF-.15;
      this.rooms=new Rooms(this,[{...l,doors:ROOML,cw:WINL,y:PL,h:gh,end:1,kitchen:1,eh:CAFW},{...l,s1:WU[0]-.3,doors:UPL,cw:UWINL,y:UF,h:uh},{...r,doors:ROOMR,cw:WINR,y:PL,h:gh,eh:f},{...r,doors:UPR.map(v=>[v]),cw:UWINR,y:UF,h:uh}])}
    // band line and a joint down the end wall, as on the photo
    this.bx(D,2.42,2.46,E0-.015,E0,UB,TOP,TEAL2,0)}
  /* ---- the inner corner: stairs on the right, an open passage on the left back to the children's toilet under the landing, and the washroom behind the door on its left ---- */
  tiles(ax,s0,s1,t,y0,y1,dir){const[U,V,W,H]=CELLS.tile;for(let s=s0;s<s1-.01;s++)for(let y=y0;y<y1-.01;y++){const b=Math.min(s+1,s1),h=Math.min(1,y1-y),l=ax==='u'?dir<0:dir>0,p=(s,y)=>ax==='u'?[s,y,-t]:[t,y,-s],a=l?s:b,c=l?b:s;this.P.quad(p(a,y),p(c,y),p(c,y+h),p(a,y+h),[1,1,1],0,0,U,V,W*(b-s),H*h)}}
  floorTiles(u0,u1,v0,v1,y){const[U,V,W,H]=CELLS.tile;for(let u=u0;u<u1-.01;u++)for(let v=v0;v<v1-.01;v++){const a=Math.min(u+1,u1),b=Math.min(v+1,v1);this.P.quad([u,y,-v],[a,y,-v],[a,y,-b],[u,y,-b],[1,.90,.76],0,0,U,V,W*(a-u),H*(b-v))}}
  lamp(u,v,y){this.F.lathe(u,y,-v,[[.15,-.035],[.15,0]],col('#8d7a62'),12);this.F.lathe(u,y,-v,[[0,-.06],[.09,-.055],[.115,-.03],[.15,-.035]],col('#ffe2ae'),12,6)}
  // a sloping slab along u: lower edge a..b, upper edge c..d
  slope(u0,u1,v0,v1,a,b,c,d,cl){const K=this.K,q=(u,v,y)=>[u,y,-v];K.quad(q(u0,v0,a),q(u1,v0,b),q(u1,v0,d),q(u0,v0,c),cl,17,0,u0,a);K.quad(q(u1,v1,b),q(u0,v1,a),q(u0,v1,c),q(u1,v1,d),cl,17,0,-u1,b);K.quad(q(u0,v1,a),q(u1,v1,b),q(u1,v0,b),q(u0,v0,a),cl,17,0,u0,v0);K.quad(q(u0,v0,c),q(u1,v0,d),q(u1,v1,d),q(u0,v1,c),cl,17,0,u0,v0);K.quad(q(u1,v0,b),q(u1,v1,b),q(u1,v1,d),q(u1,v0,d),cl,17,0,v0,b);K.quad(q(u0,v1,a),q(u0,v0,a),q(u0,v0,c),q(u0,v1,c),cl,17,0,-v1,a)}
  core(I){const{K,D,F}=this,E=HR-I,[p0,p1]=SP,V=(p0+p1)/2,STEP=col('#ecdfcb'),no={top:0},W=col('#f1efea'),h=UF-.15,v0=VD+I,DH=1.95,TH=1.84;
    // side walls from the floor to the roof, and the lining of the outer wall with the window that lights the stairs
    this.bx(K,VD+I,E,CA-I,CA,PL,RF-.15,CREAM,17,no);this.sol(VD+I,E,CA-I,CA,PL,RF);this.wall(K,'u',VD+I,E,VD,v0,PL,RF-.15,[[...WD,PL,PL+DH],[...WU,UF,UF+2.1]],CREAM,17,no);
    this.wall(K,'v',CA,VD,E-.012,E,LH,RF-.15,[[-.45,1.45,5.2,6.45]],CREAM,17,no);this.bx(K,E-.012,E,CA,p0,PL,LB0,CREAM,17,no);
    // first flight, on the right: a slab with nothing under it
    for(let i=1;i<=11;i++){const u=ST+GO*(i-1),y=PL+HS*i;this.bx(K,u,u+GO+.01,CA,p0,y-HS,y,STEP,16,{ts:17});this.bx(D,u-.02,u+.03,CA,p0,y-.03,y+.004,TILE,21);this.sol(u,u+GO+.01,CA,p0,y-.27,y);this.sol(u,u+GO,p0+.03,p1-.03,y-.1,y+.95,4);if(i<=10&&y-.2>PL)this.sol(u,u+GO,CA,p1,PL,y-.2,4)}
    this.bx(K,SE-.02,SE+.12,CA,p0,LH-.33,LH,STEP,16,no);this.bx(D,SE-.02,SE+.03,CA,p0,LH-.03,LH+.004,TILE,21);
    const L1=u=>PL-.19+HS*(u-ST)/GO,L2=u=>LB0-.07+HS*(SE-u)/GO,HI=HS+.24;this.slope(ST,SE,CA,p0,L1(ST),L1(SE),L1(ST)+.13,L1(SE)+.13,CREAM);this.slope(ST,SE,p0,p1,L1(ST),L1(SE),L1(ST)+HI,L1(SE)+HI,CREAM);
    // the landing, right across to the window wall
    this.bx(K,SE,E,CA,VD,LB0,LH,STEP,16,{ts:17,bot:CREAM,bs:17});this.sol(SE,E,CA,VD,LB0,LH);
    // second flight, back to the left, over the passage
    for(let j=1;j<=7;j++){const u1=SE-GO*(j-1),u0=u1-GO,y=LH+HS*j;this.bx(K,u0-.01,u1,p1,VD,y-HS,y,STEP,16,{ts:17});this.bx(D,u1-.03,u1+.02,p1,VD,y-.03,y+.004,TILE,21);this.sol(u0-.01,u1,p1,VD,y-.28,y);this.sol(u0,u1,p0+.03,p1-.03,y-.1,y+.95,4)}
    this.bx(K,S2-.12,S2+.02,p1,VD,UF-.32,UF-.01,STEP,16,no);this.slope(S2,SE,p1,VD,L2(S2),L2(SE),L2(S2)+.11,L2(SE)+.11,CREAM);this.slope(S2,SE,p0,p1,L2(S2),L2(SE),L2(S2)+HI,L2(SE)+HI,CREAM);
    // rails: up the open side of both flights, along the edge of the upper floor and across the gap at the top, and a handrail on the wall
    const rl=(a,b,n)=>{this.pipe(D,[...a.slice(0,2),a[2]+.92],[...b.slice(0,2),b[2]+.92],.03,RAILC,8,21);for(let i=0;i<=n;i++){const t=i/n,q=[0,1,2].map(k=>lerp(a[k],b[k],t));this.pipe(F,q,[q[0],q[1],q[2]+.9],.014,RAILC,5,21)}};
    rl([ST+.05,V,PL+HS+.03],[SE,V,LH+.05],12);rl([SE,V,LH+.05],[S2,V,UF+.02],8);rl([S2,V,UF],[ST-.03,V,UF],5);rl([ST-.03,CA,UF],[ST-.03,V,UF],8);this.sol(ST-.06,ST,CA,p1,UF-.1,UF+.95,4);this.sol(ST-.06,S2,p0+.03,p1-.03,UF-.1,UF+.95,4);
    this.pipe(D,[ST,CA+.07,PL+1],[SE,CA+.07,LH+.92],.026,RAILC,8,21);this.pipe(D,[SE,CA+.07,LH+.92],[SE+.35,CA+.07,LH+.92],.026,RAILC,8,21);for(let i=0;i<4;i++){const t=(i+.5)/4,u=lerp(ST,SE,t),y=lerp(PL+1,LH+.92,t);this.pipe(F,[u,CA,y-.06],[u,CA+.07,y],.01,RAILC,4,21)}
    this.lamp(4,.5,RF-.15);this.lamp(3.3,1.5,h);this.lamp(8.6,-.5,LB0);this.lamp(6.32,1.5,LB0);
    // ---- the children's toilet under the landing: tiles, and a low western commode straight ahead
    const B=8.5,t0=TF+.12;this.wall(K,'v',p1,VD,TF,t0,PL,LB0,[[...TD,PL,PL+TH]],CREAM,17,no);this.sol(TF,t0,p1,TD[0],PL,LB0);this.sol(TF,t0,TD[1],VD,PL,LB0);this.sol(TF,t0,...TD,PL+TH,LB0);
    this.bx(K,TF,E,p0,p1,PL,LB0,CREAM,17,no);this.sol(TF,E,p0,p1,PL,LB0);this.bx(K,B,B+.1,p1,VD,PL,LB0,CREAM,17,no);this.sol(B,B+.1,p1,VD,PL,LB0);
    this.tiles('v',p1,VD,B-.004,PL,PL+1.4,-1);this.tiles('u',t0,B,VD-.004,PL,PL+1.4,-1);this.tiles('u',t0,B,p1+.004,PL,PL+1.4,1);this.floorTiles(t0,B,p1,VD,PL+.004);
    {const u=B-.52,v=1.45;D.lathe(u+.05,PL,-v,[[.11,0],[.10,.08],[.08,.16],[.16,.30],[.185,.335]],W,16,21,1.15,1);D.lathe(u,PL+.335,-v,[[.185,0],[.19,.02],[.12,.022],[.10,-.05],[0,-.09]],W,16,21,1.2,1);this.bx(D,B-.2,B-.01,v-.19,v+.19,PL+.33,PL+.68,W,21,{bot:true});this.bx(D,B-.215,B-.005,v-.2,v+.2,PL+.68,PL+.705,W,21);this.bx(D,B-.225,B-.2,v-.17,v-.11,PL+.6,PL+.62,STEEL,21);
      this.bx(D,B-.27,B-.235,v-.17,v+.17,PL+.36,PL+.70,col('#e8e6e0'),21);this.sol(B-.75,B,v-.2,v+.2,PL,PL+.7,4);
      this.pipe(D,[B-.35,VD,PL+.42],[B-.35,VD-.08,PL+.42],.014,STEEL,6,21);D.lathe(B-.35,PL,-(VD-.17),[[.07,0],[.085,.12],[.06,.15]],col('#3a78b8'),10,21)}
    this.lamp(7.5,1.45,LB0);
    // ---- open doors: orange frames, the leaf swung in
    const O2=col('#a86f25'),fr=(ax,a,b,t0,t1,y,H)=>{this.ab(D,ax,a-.05,a+.03,t0-.025,t1+.02,y,y+H+.02,O2,21);this.ab(D,ax,b-.03,b+.05,t0-.025,t1+.02,y,y+H+.02,O2,21);this.ab(D,ax,a-.05,b+.05,t0-.025,t1+.02,y+H-.03,y+H+.05,O2,21,{bot:true})},tl=TD[1]-TD[0]-.06;fr('v',...TD,TF,t0,PL,TH);fr('u',...WD,VD,v0,PL,DH);fr('u',...WU,VD,v0,UF,2.1);
    this.bx(D,t0,t0+tl,TD[0]+.03,TD[0]+.07,PL+.02,PL+TH-.04,ORANGE,0,{bot:true});this.sol(t0,t0+tl,TD[0],TD[0]+.07,PL,PL+TH-.04,4);for(const[w,y,H]of[[WD,PL,DH],[WU,UF,2.1]]){this.bx(D,w[0]+.03,w[0]+.07,v0,v0+.84,y+.02,y+H-.04,ORANGE,0,{bot:true});this.sol(w[0],w[0]+.07,v0,v0+.84,y,y+H-.04,4)}
    this.washroom(E,v0,PL,h,WD,1.5);this.washroom(E,v0,UF,RF-.15,WU,5.2)}
  // ---- one washroom, the same on both floors: Y its floor, h its ceiling, dr its door, wy the foot of its window
  // an aisle straight on from the door, the sink bay on the right out to the window, then four cubicles on the right
  washroom(E,v0,Y,h,dr,wy){const{K,D,F}=this,no={top:0},W=col('#f1efea');
    const a=dr[0]-.15,b=9.7,vb=4.56,cf=dr[1]+.3,cb=cf+1.6;this.bx(K,a-.15,a,v0,b,Y,h,CREAM,17,no);this.sol(a-.15,a,v0,b,Y,h);this.bx(K,a-.15,cb+.15,b,b+.15,Y,h,CREAM,17,no);this.sol(a-.15,cb+.15,b,b+.15,Y,h);
    this.bx(K,cf,E,vb,vb+.12,Y,h,CREAM,17,no);this.sol(cf,E,vb,vb+.12,Y,h);this.bx(K,cb,cb+.15,vb+.12,b,Y,h,CREAM,17,no);this.sol(cb,cb+.15,vb+.12,b,Y,h);
    this.wall(K,'v',v0,vb,E-.012,E,Y,h,[[2.65,4.55,wy,wy+1.25]],CREAM,17,no);this.floorTiles(a,E,v0,vb,Y+.004);this.floorTiles(a,cb,vb,b,Y+.004);
    this.tiles('u',a,cb,b-.004,Y,Y+1.5,-1);this.tiles('v',v0,b,a+.004,Y,Y+1.5,1);this.tiles('u',dr[1]+.06,E,v0+.004,Y,Y+1.12,1);this.tiles('u',cf,E,vb-.004,Y,Y+1.5,-1);this.tiles('v',vb,vb+.12,cf-.004,Y,Y+1.5,-1);this.tiles('v',v0,vb,E-.016,Y,wy-.01,-1);this.tiles('v',vb+.12,b,cb-.004,Y,Y+1.5,-1);
    // one long sink with the mirror above it to the end of the wall, and two double taps
    {const s0=dr[1]+.35,s1=E-.02,f=v0+.5,y=Y+.8;this.bx(D,s0,s1,v0,f,y-.2,y-.14,W,21,{bot:true});this.bx(D,s0,s1,f-.05,f,y-.14,y,W,21);this.bx(D,s0,s1,v0,v0+.07,y-.14,y+.02,W,21);for(const u of[s0,s1-.05])this.bx(D,u,u+.05,v0+.07,f-.05,y-.14,y,W,21);for(const u of[s0+.12,(s0+s1)/2-.05,s1-.24])this.bx(K,u,u+.1,v0,f-.08,Y,y-.2,CREAM,17,no);this.sol(s0,s1,v0,f,Y,y,4);
      this.bx(D,s0,s1,v0+.005,v0+.02,Y+1.14,Y+1.86,col('#7d5a38'),21,{bot:true});const n=4,w=(s1-s0-.06)/n;for(let i=0;i<n;i++)this.bx(D,s0+.03+w*i+.006,s0+.03+w*(i+1)-.006,v0+.02,v0+.025,Y+1.17,Y+1.83,col('#a9bcc2'),19);
      for(const t of[.3,.7]){const u=lerp(s0,s1,t),z=y+.17;this.pipe(D,[u-.13,v0+.07,z],[u+.13,v0+.07,z],.024,STEEL,8,21);for(const e of[-1,1]){const x=u+e*.13;this.pipe(D,[x,v0,z],[x,v0+.13,z],.02,STEEL,8,21);this.pipe(D,[x-.045,v0+.14,z],[x+.045,v0+.14,z],.011,STEEL,6,21);this.pipe(D,[x,v0+.14,z-.045],[x,v0+.14,z+.045],.011,STEEL,6,21);this.pipe(D,[x,v0+.13,z],[x,v0+.155,z],.02,col(e<0?'#b8453a':'#3a78b8'),8,21)}
        this.pipe(D,[u,v0+.07,z],[u,v0+.11,z+.09],.014,STEEL,6,21);this.pipe(D,[u,v0+.11,z+.09],[u,v0+.24,z+.07],.014,STEEL,6,21);this.pipe(D,[u,v0+.24,z+.07],[u,v0+.25,z+.01],.014,STEEL,6,21)}}
    const c0=vb+.12,cn=4,cw=(b-c0)/cn,CP=col('#d9e2e0'),DB=col('#5f8fa8');for(let i=1;i<cn;i++){const v=c0+cw*i;this.bx(K,cf,cb,v-.04,v+.04,Y,Y+2.05,CP,17);this.sol(cf,cb,v-.04,v+.04,Y,Y+2.05)}
    for(let i=0;i<cn;i++){const l=c0+cw*i+(i?.04:0),e=c0+cw*(i+1)-(i<cn-1?.04:0),d0=l+.17,d1=e-.17;for(const[x,y]of[[l,d0],[d1,e]]){this.bx(K,cf,cf+.07,x,y,Y,Y+2.05,CP,17);this.sol(cf,cf+.07,x,y,Y,Y+2.05)}this.bx(K,cf,cf+.07,d0,d1,Y+1.95,Y+2.05,CP,17,{bot:true});
      // each leaf stands open against its side wall; a floor pan behind it
      const L=d1-d0;this.bx(D,cf+.07,cf+.07+L,d0,d0+.03,Y+.12,Y+1.93,DB,21,{bot:true});const m=(l+e)/2+.05,n=cb-.52;this.bx(D,n-.33,n+.33,m-.22,m+.22,Y+.005,Y+.06,W,21);this.bx(D,n-.24,n+.26,m-.09,m+.09,Y+.06,Y+.064,col('#6d7475'),21);for(const q of[-1,1])this.bx(D,n-.16,n+.12,m+q*.155-.05,m+q*.155+.05,Y+.06,Y+.075,col('#dcdad4'),21);this.pipe(D,[cb-.4,e,Y+.5],[cb-.4,e-.09,Y+.48],.013,STEEL,6,21);D.lathe(cb-.3,Y,-(e-.16),[[.07,0],[.085,.12],[.06,.15]],col(i&1?'#3a78b8':'#b8453a'),10,21)}
    for(const[u,v]of[[a+.65,3.6],[9,3.7],[a+.65,6.2],[a+.65,8.6]])this.lamp(u,v,h);
    // the window casements stand open outside, over the peach trees
    for(const v of[2.65,4.55]){const u=HR;this.bx(D,u+.02,u+.85,v-.02,v+.02,wy+.03,wy+.08,col('#8b8f8c'),21,{bot:true});this.bx(D,u+.02,u+.85,v-.02,v+.02,wy+1.17,wy+1.22,col('#8b8f8c'),21,{bot:true});for(const x of[.02,.81])this.bx(D,u+x,u+x+.04,v-.02,v+.02,wy+.03,wy+1.22,col('#8b8f8c'),21);this.bx(D,u+.05,u+.82,v-.004,v+.004,wy+.08,wy+1.17,col('#3f5c55'),19)}}
  // one courtyard side: columns, sunk teal panels, bracket ends, solid parapet and its rail
  side(ax,s0,s1,n,bay){const{K,D,F}=this,o={bot:true},ab=(K,ax,a,b,t0,t1,...r)=>this.ab(K,ax,a,b,t0+GF,t1+GF,...r),sol=(a,b,t0,t1,...r)=>ax==='u'?this.sol(a,b,t0+GF,t1+GF,...r):this.sol(t0+GF,t1+GF,a,b,...r);
    for(let k=0;k<=n;k++){let s=s0+bay*k;const a=k===0?s:Math.min(s-CW/2,s1),b=k===0?s+CW:a+CW;if(k===n&&ax==='u')continue;
      for(const[y0,y1]of[[PL,LB],[LT,UB]])ab(K,ax,a,b,0,CW,y0,y1,PINK,16,{top:0});ab(K,ax,a,b,-.03,.14,LB,LT,TEAL,16,o);ab(K,ax,a,b,-.03,.14,UB,TOP,TEAL,16,o);
      sol(a,b,0,CW,PL,RF,4);
      for(const y of[LB,UB])for(const e of k===0?[1]:k===n?[-1]:[-1,1]){const p=e<0?a-.17:b;ab(D,ax,p,p+.17,-.15,.1,y-.02,y+.14,col('#c9dcd6'),16,o)}}
    const run=(t0,t1,y0,y1,c,x=o,KK=K)=>ab(KK,ax,s0,s1+(ax==='v'?0:0),t0,t1,y0,y1,c,16,x);
    for(const[y0,y1]of[[LB,LT],[UB,TOP]]){run(.09,.30,y0,y1,TEAL2);run(-.02,.09,y1-.2,y1,TEAL);run(-.005,.09,y0,y0+.24,TEAL)}
    // the inside faces of the columns and the beam above are cream
    run(.30,.312,LB,UF-.15,CREAM,o,D);run(.30,.312,UB,RF-.15,CREAM,o,D);for(let k=0;k<=n;k++){if(k===n&&ax==='u')continue;const a=k===0?s0:Math.min(s0+bay*k-CW/2,s1),b=k===0?a+CW:Math.min(a+CW,ax==='u'?s1:s1);if(b-a<.1)continue;for(const[y0,y1]of[[PL,UF-.15],[UF,RF-.15]])ab(D,ax,a,b,CW,CW+.012,y0,y1,CREAM,17)}
    for(let k=0;k<n;k++){const a=k===0?s0+CW:s0+bay*k+CW/2,b=Math.min(s0+bay*(k+1)-CW/2,s1);ab(K,ax,a,b,.09,.25,UF,PAR,PINK2,16);ab(D,ax,a-CW/2,b+CW/2,.25,.262,UF+.12,PAR-.02,CREAM,17);ab(D,ax,a-CW/2,b+CW/2,.25,.318,UF,UF+.12,TILE,21);const q=(s,y)=>ax==='u'?[s,GF+.17,y]:[GF+.17,s,y];this.pipe(D,q(a,RAIL),q(b,RAIL),.03,RAILC,8,21);for(const e of[a,b-.025])ab(F,ax,e,e+.025,.115,.225,RAIL-.055,RAIL+.055,RAILC,21,{bot:true});const m=Math.round((b-a)/.55);for(let i=0;i<m;i++){const p=lerp(a,b,(i+.5)/m);ab(F,ax,p-.014,p+.014,.156,.184,PAR,RAIL-.01,RAILC,21,{top:0})}}
    sol(s0,s1,.05,.3,LB,PAR+.3);sol(s0,s1,.05,.3,UB,TOP);
    // ceiling lamps, and white rain pipes down a few columns
    for(let k=0;k<n;k++)for(const y of[UF-.15,RF-.15]){const s=s0+bay*(k+.5);const c=ax==='u'?[s,-.05]:[.05,-s],V=[[.0,-.06],[.09,-.055],[.115,-.03]];F.lathe(c[0],y,c[1],[[.15,-.035],[.15,0]],col('#8d7a62'),12);F.lathe(c[0],y,c[1],[...V,[.15,-.035]],col('#ffe2ae'),12,6)}
    for(const k of ax==='u'?[2,6,9]:[3,8,13]){const s=s0+bay*k+CW/2+.07,p=ax==='u'?[s,GF-.07]:[GF-.07,s];this.pipe(D,[...p,0],[...p,UB+.3],.05,WHITE,7);
      const f=s0+bay*(k+1)-.2;ab(D,ax,f,f+.36,-.32,-.05,LT-.05,LT+.42,col('#1c1e20'),0);ab(D,ax,f+.05,f+.31,-.335,-.32,LT+.06,LT+.32,col('#8f8c82'),6)}}
  // low steps: every tread is its own floor
  flight(ax,s0,s1,t,n,dir=-1,c=WHITE,run=.40,top=PL){const h=top/n;for(let i=1;i<n;i++){const a=t+dir*run*(n-i),b=t,y=h*i;const[p,q]=a<b?[a,b]:[b,a];ax==='u'?this.bx(this.K,s0,s1,p,q,-.3,y,c):this.bx(this.K,p,q,s0,s1,-.3,y,c);ax==='u'?this.sol(s0,s1,p,q,-.3,y,3):this.sol(p,q,s0,s1,-.3,y,3)}}
  stairs(){
    // S1, across the front of the open cafeteria floor: even steps carried down until the falling ground takes them in
    for(let i=1;i<=8;i++){const y=PL-i*.172;this.bx(this.K,CU,HL,GF-.36*i,GF,-1.9,y,WHITE);this.sol(CU,HL,GF-.36*i,GF,-1.9,y,3)}
    this.flight('u',-23.7,-16.9,GF,3);this.flight('u',GF-5.2,GF-.05,GF,3);this.flight('v',-28.6,-22.3,GF,3);this.flight('u',GF-.1,2.35,E0,4,-1,WHITE,.36)}
  /* ---- S5: round stairs from the ground to the upper veranda, then to the roof ---- */
  spiral(){const{K,D,F}=this,c=[3.85,-55.6],R=1.3,dg=Math.PI/180,W=26,at=(a,r)=>[c[0]+Math.cos(a*dg)*r,c[1]+Math.sin(a*dg)*r];
    this.pipe(D,[...c,-.2],[...c,RF+1.15],.06,SPIR,10);this.sol(c[0]-.06,c[0]+.06,c[1]-.06,c[1]+.06,0,RF+1.1,4);const all=[];
    for(let i=1;i<20;i++)all.push([223+(19-i)*W,UF*i/20,i]);for(let k=1;k<16;k++)all.push([137-W*(k-1),UF+(RF-UF)*k/16,20+k]);
    const tread=(a,y,w=W)=>{const p=[at(a+w/2,.05),at(a+w/2,R),at(a-w/2,R),at(a-w/2,.05)],q=(e,h)=>[e[0],h,-e[1]];for(const h of[0,1]){const o=h?p:[...p].reverse(),Y=y-(h?0:.035);D.quad(q(o[0],Y),q(o[1],Y),q(o[2],Y),q(o[3],Y),SPIR)}for(let i=0;i<4;i++){const m=p[i],n=p[(i+1)%4];D.quad(q(n,y-.035),q(m,y-.035),q(m,y),q(n,y),SPIR)}
      const m=at(a,R/2),half=Math.tan(w/2*dg)*R*.86,w_=L2W(...m);addSolid(solid(...w_,R/2,half,A-a*dg,Y0+y-.05,Y0+y,1),this.own)};
    for(const[a,y,i]of all){tread(a,y);const o=at(a+W/2,R-.02),p=at(a-W/2,R-.02),st=UF/20;if(i!==1&&i!==35)this.line(null,at(a+W/2,R+.02),at(a-W/2,R+.02),.05,y-.05,y+1,null,0,4);
      const q=at(a,R-.02);this.pipe(F,[...q,y],[...q,y+.92],.012,WHITE,5);this.pipe(F,[...at(a,.66),y-.02],[...at(a,.66),y-.03-st],.01,SPIR,4);if(i!==35)this.pipe(F,[...o,y+.92-st/2],[...p,y+.92+st/2],.02,STEEL,6)}
    this.pipe(F,[...at(223+18*W+13,R-.02),.0],[...at(223+18*W+13,R-.02),1.05],.026,SPIR,6);
    // landing outside the upper veranda
    const pl=(u0,u1,v0,v1,y)=>{this.bx(D,u0,u1,v0,v1,y-.06,y,SPIR,0,{bot:true});this.sol(u0,u1,v0,v1,y-.06,y,1)};pl(1,2.74,-56.2,E0,UF);tread(180,UF,60);
    const rail=(a,b,y)=>{this.line(null,a,b,.05,y-.05,y+1,null,0,4);const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/.4));for(let i=0;i<=n;i++){const p=[lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)];this.pipe(F,[...p,y],[...p,y+.95],.013,WHITE,5)}this.pipe(F,[...a,y+.95],[...b,y+.95],.022,STEEL,6)};
    rail([1,E0],[1,-56.2],UF);rail([1,-56.2],[2.72,-56.2],UF);
    // and the bridge on to the roof
    pl(2.9,4.4,-54.95,E0+.2,RF);rail([4.4,-54.95],[4.4,E0],RF);rail([3.72,-54.97],[4.4,-54.97],RF);rail([2.76,-54.86],[2.9,-54.75],RF);rail([2.9,-54.75],[2.9,E0],RF);
    this.pipe(D,[1.02,-56.18,0],[1.02,-56.18,UF],.035,SPIR,7);this.pipe(D,[4.38,-54.93,0],[4.38,-54.93,RF],.035,SPIR,7)}
  roof(){const{K,D,F}=this,z=RF;
    this.bx(K,8.3,11.27,6.3,9.87,z,z+2.1,PINK2);this.sol(8.3,11.3,6.3,9.9,z,z+2.1);this.bx(D,8.15,11.42,6.15,10,z+2.1,z+2.22,CONC,16,{bot:true});this.bx(D,9.2,10.1,6.27,6.3,z,z+1.9,DARK,0);
    // flat sunshade on thin poles
    for(const u of[7.15,9.85])for(const v of[-49.65,-46.95]){this.pipe(D,[u,v,z],[u,v,z+2.4],.035,STEEL,7);this.sol(u-.05,u+.05,v-.05,v+.05,z,z+2.4,4)}this.bx(D,6.9,10.1,-49.9,-46.7,z+2.4,z+2.47,col('#d5cfc6'),16,{bot:true});
    // solar panels: six tilted rows, facing south
    const p0=col('#4d627e');for(let i=0;i<6;i++){const u=-35+i*3.35,w=1.05,y0=z+.45,y1=z+1.5;for(let j=0;j<6;j++){const v=2.9+j*1.06,q=(a,b,h)=>[a,h,-b],u1=u+w,u0=u-w;K.quad(q(u0,v,y1),q(u1,v,y0),q(u1,v+1.02,y0),q(u0,v+1.02,y1),p0,19);D.quad(q(u0,v+1.02,y1-.04),q(u1,v+1.02,y0-.04),q(u1,v,y0-.04),q(u0,v,y1-.04),col('#b9bdbf'),0);
          for(const e of[0,1.02]){this.pipe(F,[u0,v+e,y1],[u1,v+e,y0],.012,col('#c4c8ca'),4)}}
        this.pipe(F,[u-w,2.9,y1],[u-w,9.22,y1],.016,col('#c4c8ca'),4);this.pipe(F,[u+w,2.9,y0],[u+w,9.22,y0],.016,col('#c4c8ca'),4);for(const v of[3.1,6.1,9.1]){this.pipe(D,[u-w,v,z],[u-w,v,y1],.022,STEEL,5);this.pipe(D,[u+w,v,z],[u+w,v,y0],.022,STEEL,5)}this.sol(u-w,u+w,2.9,9.25,z,y1+.1,4)}}
  /* ---- courtyard ---- */
  yard(){const{K,D,F}=this,Y=.03,o={top:col('#e9e6df'),f:15};this.bx(K,-38.8,0,-15,0,-.2,Y,CONC,18,o);this.bx(K,-19.6,0,-55.2,-15,-.2,Y,CONC,18,o);this.sol(-38.8,0,-15,0,-.2,Y,1);this.sol(-19.6,0,-55.2,-15,-.2,Y,1);
    // stage: blue, orange and dark red steps on the front and both ends
    const s=[-17.5+GF,-5.5+GF,-9.5+GF,-4.2+GF],st=[['#2450b4',.18],['#cf7d2c',.36],['#6e2430',.54],['#dcd8d0',.72]];st.forEach(([c,y],i)=>{const e=i*.36;this.bx(K,s[0]+e,s[1]-e,s[2]+e,s[3],0,y,i===3?WHITE:col(c),16,{top:col(i===3?c:'#cfcac2')});this.sol(s[0]+e,s[1]-e,s[2]+e,s[3],0,y,3)});
    for(const u of[-15.2+GF,-8+GF]){this.pipe(D,[u,-6.1+GF,.7],[u,-6.1+GF,4.9],.028,STEEL,6)}this.pipe(D,[-15.2+GF,-6.1+GF,4.6],[-8+GF,-6.1+GF,4.6],.018,STEEL,5);
    // faded court lines
    const lc=col('#8d9598'),q=(u0,u1,v0,v1)=>this.bx(D,u0,u1,v0,v1,Y,Y+.006,lc,18,{f:0}),arc=(u,v,r,a0,a1)=>{const n=Math.ceil(Math.abs(a1-a0)*r*2.2);for(let i=0;i<n;i++){const t=lerp(a0,a1,i/n),e=lerp(a0,a1,(i+.86)/n),p=(t,r)=>[u+Math.cos(t)*r,Y+.006,-(v+Math.sin(t)*r)];D.quad(p(t,r-.03),p(t,r+.03),p(e,r+.03),p(e,r-.03),lc,18)}};
    q(-37.6,-24.5,-14.2,-14.14);q(-37.6,-24.5,-5.06,-5);q(-37.6,-37.54,-14.2,-5);q(-24.56,-24.5,-14.2,-5);q(-37.6,-32,-11.4,-11.34);q(-37.6,-32,-7.9,-7.84);q(-32.06,-32,-11.4,-7.84);arc(-32,-9.6,1.75,-1.57,1.57);arc(-24.5,-9.6,1.8,0,6.283);arc(-37.2,-9.6,5.2,-1.05,1.05);
    // hoop
    this.pipe(D,[-38.2,-10.2,0],[-38.2,-10.2,2.7],.05,WHITE,7);this.pipe(D,[-38.2,-9,0],[-38.2,-9,2.7],.05,WHITE,7);for(const v of[-10.2,-9])this.pipe(D,[-38.2,v,2.6],[-37.3,v,3.2],.03,WHITE,5);this.bx(D,-37.32,-37.26,-10.5,-8.7,2.75,3.9,WHITE,0);this.pic('hoop','v',-9.6,-37.25,2.75,1.8,1.15,1);ring(F,D,-36.98,3.02,9.6,-1);for(const v of[-10.2,-9]){this.pipe(D,[-38.2,v,2.05],[-37.34,v,2.95],.018,WHITE,6);this.pipe(D,[-37.36,v,2.8],[-37.36,v,3.85],.018,WHITE,6);D.box(-38.2,-v,.11,.11,0,Y,Y+.012,WHITE,0)}this.pipe(D,[-38.2,-10.2,2.3],[-38.2,-9,2.3],.022,WHITE,6);this.sol(-38.3,-38.1,-10.3,-8.9,0,3.2,4);
    // boards along the left wing, a banner upstairs
    [-22,-19.55,-15.2,-12.75,-7.9].forEach((u,i)=>{this.bx(D,u-.99,u+.99,VD-.03,VD,.97,2.49,col('#33508a'),0);this.pic('board'+i,'u',u,VD-.035,1.0,1.92,1.46)});this.pic('banner','u',-10.9,GF-.05,3.75,1.35,1.75);this.bx(D,-11.6,-10.2,GF-.045,GF-.03,3.7,5.55,IRON,0);
    this.pic('pin','v',-52.8,VD-.03,1.75,1.5,.95);
    // pots along the plinth
    for(const[u,v,c]of[[GF-.35,-46.5,'#b3261e'],[GF-.35,-40.2,'#1f62ab'],[GF-.35,-33.8,'#b3261e'],[GF-.35,-17.9,'#1f62ab'],[GF-.35,-11.5,'#b3261e'],[-15.6,GF-.35,'#1f62ab'],[-25,GF-.35,'#b3261e'],[-28.4,GF-.35,'#1f62ab'],[-31.7,GF-.35,'#b3261e']]){pot(D,u,Y,-v,col(c));(this.pots||=[]).push([u,v,.28])}
    // play corner on the grass
    {const u=-33,v=-18.6,c=['#c23a22','#2b6fc0','#e0b02a','#3f9a52'];D.lathe(u,.0,-v,[[1.25,0],[1.25,.08],[1.22,.1],[.0,.12]],CONC,40,16);D.lathe(u,.3,-v,[[.98,-.02],[1.05,-.02],[1.05,.045],[1.04,.05],[0,.05]],col('#b9c2c4'),40);D.lathe(u,.1,-v,[[.16,0],[.12,.19]],IRON,16);this.pipe(D,[u,v,0],[u,v,1.25],.05,col('#c23a22'),8);for(let i=0;i<4;i++){const a=i*1.571+.4,p=(r,o=0)=>[u+Math.cos(a+o)*r,v+Math.sin(a+o)*r];this.pipe(D,[...p(.05),1.1],[...p(.95),.75],.024,col(c[i]),6);this.pipe(D,[...p(.95),.35],[...p(.95),1],.024,col(c[i]),6);this.pipe(D,[...p(.95),1],[...p(.95,.7),1],.022,col(c[i]),6);this.pipe(D,[...p(.95,.7),.35],[...p(.95,.7),1],.022,col(c[i]),6);const m=p(.78,.35);for(const e of[-.14,.14]){const g=p(.78,.35+e);this.pipe(D,[...g,.35],[...g,.53],.018,IRON,6)}D.box(m[0],-m[1],.2,.14,-a,.52,.57,col(c[(i+1)%4]))}this.sol(u-.95,u+.95,v-.95,v+.95,0,1,4)}
    {const u=-25.5,v=-30,L=1.35,H=2.3,cc=['#c4391f','#e8e6e0','#e2a824','#c4391f'],t=[[-L,-L],[L,-L],[L,L],[-L,L]];t.forEach((e,i)=>{const f=t[(i+1)%4],a=[u+e[0],v+e[1]],b=[u+e[0]*.35,v+e[1]*.35],a2=[u+f[0],v+f[1]],b2=[u+f[0]*.35,v+f[1]*.35];this.pipe(D,[...a,0],[...b,H],.03,col(cc[i]),6);for(const k of[.25,.5,.75,1]){const m=(p,q)=>[lerp(p[0],q[0],k),lerp(p[1],q[1],k),H*k];this.pipe(D,m(a,b),m(a2,b2),.022,col(cc[(i+k*4)%4|0]),6)}});this.sol(u-1.1,u+1.1,v-1.1,v+1.1,0,1.4,4)}
    // ten flags in a row in the grass strip, from the road end: green, navy, red, yellow, the national flag and a light blue one on taller poles, pink, maroon, purple, orange
    {const FU=-20.75,fv=i=>-42.6+i*.87;this.flagList=[];
      ['#1d6b57','#262457','#c8301f','#e6ac12','PK','FF','#e069ba','#8d1230','#3d1250','#ea6410'].forEach((c,i)=>{const v=fv(i),tall=i===4||i===5,H=tall?5.2:3.95;this.pipe(D,[FU,v,-.1],[FU,v,H],.026,WHITE,8);D.lathe(FU,H,-v,[[.04,0],[.04,.04],[0,.06]],col('#8a8a86'),6);{const w=L2W(FU,v),h=tall?1.05:.95;this.flagList.push({x:w[0]-OX,y:H-.07,z:w[1]-OZ,w:tall?1.55:1.2,h,c});this.pipe(this.F,[FU+.05,v,.9],[FU+.034,v,H-.04],.004,col('#cfc8b4'),4);this.pipe(this.F,[FU+.02,v,1],[FU+.07,v,1.06],.007,col('#6d6d6a'),4)}this.sol(FU-.03,FU+.03,v-.03,v+.03,0,H,4)});
      // the college's name on a small board at the foot of the poles, plain lettering only
      {const v=-38,u=FU+.45,w=.78,h=.42;this.bx(D,u-.03,u,v-w/2-.02,v+w/2+.02,.02,h+.1,WHITE,0);this.pic('fcol','v',v,u+.006,.05,w,h,1)}
      // painted stones along the edge of the paving, and rough stones round the end poles
      const pc=['#c94f5c','#d9a21e','#2f6fc0'];for(let i=0;i<34;i++){const v=-47.4+i*.42+(hash(i,3)-.5)*.16,r=.075+hash(i,8)*.035,c=col(pc[hash(i,5)*3|0]);stone(D,-19.9+(hash(i,1)-.5)*.07,-.01,-v,r*1.28,c,i+3,.85+hash(i,9)*.2)}
      for(const[v0,n]of[[-42.2,9],[-35.4,10]])for(let i=0;i<n;i++){const a=hash(i,v0|0)*6.28,q=.25+hash(i,7)*.4;stone(D,FU+Math.cos(a)*q*.7,-.02,-(v0+Math.sin(a)*q*1.3),.085+hash(i,2)*.05,col(i&1?'#b9a78c':'#a8957b'),i*5+(v0|0)*-3,.8,10,6)}}
    for(const[u,v]of[[-20.2,-20],[-20.2,-31.5],[-20.2,-46],[-30,-15.7]]){this.pipe(D,[u,v,0],[u,v,.5],.03,IRON,5);this.bx(D,u-.17,u+.17,v-.1,v+.1,.5,.78,col('#17191b'),0);this.bx(D,u+(v>-16?-.14:.17),u+(v>-16?.14:.18),v-.08,v+.08,.53,.75,col('#d8d4c4'),6)}
    // slanted edging bricks between grass and concrete
    for(let v=-54.8;v<-15.3;v+=.42)if(v<-47.6||v>-33)D.box(-19.75,-v,.09,.17,.35,-.05,.1+hash(v*9|0,2)*.05,v*7%2|0?WHITE:col('#c9a58e'),0)}
  /* ---- cafeteria: the last room of the left wing, and the open raised floor under its own roof ---- */
  cafeteria(){const{K,D,F}=this,p=(u,v,y)=>[u,y,-v],y0=2.98,y1=3.5,V0=GF-.55,V1=CV+.06,at=u=>lerp(y0,y1,(u-CU)/(HL-CU));
    // raised floor, level with the veranda, with a plain concrete side down to the lower ground
    this.bx(K,CU,HL,GF,CV,-1.9,PL,CONC,16,{top:FLOOR,ts:17});this.sol(CU,HL,GF,CV,-1.9,PL,2);this.bx(D,CU-.05,HL,GF-.05,GF,PL-.12,PL+.004,col('#c4bfb5'),16);this.bx(D,CU-.05,CU,GF-.05,CV,PL-.12,PL+.004,col('#c4bfb5'),16);
    // no steps at the back end: people jump down, or step across to the cemented slab behind the building (shoulder height) and jump from there
    // two sliding windows: greenish glass on one side, the other side slid open on the lit shelves; each has its own marble counter
    const FR=col('#a0978a'),GG=col('#3f6b5c'),MB=col('#e9e4dc');for(const[a,b,s0,s1]of CAFW){const t=HL+.3,m=(a+b)/2;
      this.pane('v',a,m,HL+.105,s0,s1);const fr=(v0,v1,y0,y1,x=0)=>this.bx(D,HL+.06+x,HL+.13+x,v0,v1,y0,y1,FR,21,{bot:true});for(const v of[a+.025,m,b-.025])fr(v-.028,v+.028,s0,s1);fr(m-.09,m-.034,s0,s1,.05);fr(a,b,s0,s0+.07);fr(a,b,s1-.06,s1);fr(a,m,s0+.07,s0+.12);
      this.bx(D,HL-.01,HL+.13,a,b,s1,s1+.045,col('#c79a5a'),0,{bot:true});
      this.bx(D,HL-.36,HL+.08,a-.2,b+.2,s0-.035,s0,MB,21,{bot:true});this.bx(D,HL-.33,HL,a-.17,b+.17,s0-.14,s0-.035,PINK,16,{bot:true});this.sol(HL-.36,HL+.1,a-.2,b+.2,s0-.14,s0,4)}
    // the roof: see-through sheets on a cream frame, bleached pale on top and amber from below, falling a little away from the building
    {const q=[p(CU-.35,V0,at(CU-.35)),p(HL,V0,y1),p(HL,V1,y1),p(CU-.35,V1,at(CU-.35))];K.quad(...q,col('#e6dfd2'),16);const nu=5,nv=18,X=k=>lerp(CU-.35,HL,k/nu),Z=k=>lerp(V0,V1,k/nv),FC=col('#e6dcc6');
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const h=hash(i*7+3,j*5+1),g=.80+.4*h,c=[AMBER[0]*g,AMBER[1]*(g*.92+.05),AMBER[2]*(.7+h*.5)],e=(u,v)=>p(u,v,at(u)-.02);K.quad(e(X(i),Z(j+1)),e(X(i+1),Z(j+1)),e(X(i+1),Z(j)),e(X(i),Z(j)),c,17)}
      for(let i=0;i<=nu;i++){const u=clamp(X(i),CU-.32,HL-.03);this.bx(D,u-.025,u+.025,V0,V1,at(u)-.085,at(u)-.02,FC,21,{bot:true,top:0})}
      for(let j=0;j<=nv;j++){const v=clamp(Z(j),V0+.03,V1-.03),w=j%2?.014:.024,a=CU-.35,b=HL,q=(u,v,d)=>p(u,v,at(u)-d),d=j%2?.05:.08;D.quad(q(a,v+w,d),q(b,v+w,d),q(b,v-w,d),q(a,v-w,d),FC,21);D.quad(q(a,v-w,d),q(b,v-w,d),q(b,v-w,.02),q(a,v-w,.02),FC,21);D.quad(q(b,v+w,d),q(a,v+w,d),q(a,v+w,.02),q(b,v+w,.02),FC,21)}}
    const e=(a,b)=>{K.quad([a[0],a[1]-.07,a[2]],[b[0],b[1]-.07,b[2]],b,a,col('#d9d6ce'),0)};e(p(CU-.35,V0,at(CU-.35)),p(HL,V0,y1));e(p(CU-.35,V1,at(CU-.35)),p(CU-.35,V0,at(CU-.35)));e(p(HL,V1,y1),p(CU-.35,V1,at(CU-.35)));
    this.pipe(D,[CU+.15,V0,at(CU)-.1],[CU+.15,V1,at(CU)-.1],.045,col('#d9d0bb'),7,21);
    for(const v of[GF+.15,.7,3.77,6.83,9.9]){this.pipe(D,[CU+.15,v,PL],[CU+.15,v,at(CU)-.08],.05,col('#d9d0bb'),8,21);this.sol(CU+.1,CU+.2,v-.05,v+.05,PL,at(CU),4)}
    for(let i=0;i<4;i++){const a=lerp(CU-.35,HL,i/4),b=lerp(CU-.35,HL,(i+1)/4);this.sol(a,b,V0,V1,at(a)-.08,at(a)+.02)}}      // the floor stays empty: no tables or chairs
  /* ---- boundary ---- */
  coil(a,b,ya,yb,r=.24){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/.21)*9,d=[(b[0]-a[0])/L,(b[1]-a[1])/L];let q=null;for(let i=0;i<=n;i++){const t=i/n,h=i/9*6.283,s=L*t,o=Math.sin(h)*r,y=lerp(ya,yb,t)+r+Math.cos(h)*r,e=[a[0]+d[0]*s-d[1]*o,y,-(a[1]+d[1]*s+d[0]*o)];if(q)this.lines.push(...q,...e);q=e}}
  panels(a,b,H=2.35){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2.4)),at=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];for(let i=0;i<n;i++){const p=at(i/n),q=at((i+1)/n),m=at((i+.5)/n),y=hs(...m);this.line(this.K,p,q,.07,y-1.2,y+H,col('#dfdad4'),20);this.line(this.D,at(Math.max(0,i/n-.09/L)),at(i/n+.09/L),.17,y-1.2,y+H+.05,col('#cbc7c2'),16);this.coil(p,q,y+H,y+H)}
      const k=Math.max(1,Math.ceil(L/14));for(let i=0;i<k;i++){const p=at(i/k),q=at((i+1)/k),h=[hs(...p),hs(...q)];this.line(null,p,q,.22,Math.min(...h)-1.2,Math.max(...h)+H,null,0,0)}}
  walls(){const W=WALL;this.panels(W[0],W[1]);this.panels(W[1],W[2]);this.panels(W[2],W[3]);this.panels(W[3],W[4]);this.panels(FP(11.3),FP(G2S));this.panels(FP(G2S+1.62),FP(G2S+2.427));this.panels(FP(G2S+2.427),W[5]);this.panels(W[5],W[6]);this.panels(W[6],W[7]);
    // wire fence at the back: concrete posts, strands and a coil on top
    const v=33,a=-56,b=20.5,n=25;for(let i=0;i<=n;i++){const u=lerp(a,b,i/n);const y=hs(u,v);this.bx(this.D,u-.08,u+.08,v-.08,v+.08,y-1.4,y+2.1,GREY);this.pipe(this.F,[u,v,y+2.1],[u,v+.25,y+2.5],.018,IRON,4);if(i<n){const q=lerp(a,b,(i+1)/n),z=hs(q,v);for(let k=0;k<9;k++){const h=.15+k*.22;this.lines.push(u,y+h,-v,q,z+h,-v)}this.coil([u,v+.1],[q,v+.1],y+2,z+2,.2)}}for(let u=a;u<b;u+=.3){const y=hs(u,v);this.lines.push(u,y+.1,-v,u,y+1.95,-v)}this.sol(a,b,v-.06,v+.06,-2.4,1.6,4)}
  /* ---- 1 and 2: gate and guard room ---- */
  gate(){const{K,D,F}=this,yb=hs(...FP(5)),Y=yb,pil=(s0,s1,H=2.65)=>{const a=FP(s0),b=FP(s1);this.line(K,a,b,.6,Y-.8,Y+H,PINK,16,0);this.line(D,FP(s0-.05),FP(s1+.05),.7,Y+H,Y+H+.1,LTEAL,16);
        return FP((s0+s1)/2)},lantern=p=>{D.lathe(p[0],Y+2.75,-p[1],[[.05,0],[.1,.04],[.1,.08]],DARK,6);for(let i=0;i<4;i++){const a=i*1.571+.78;this.pipe(D,[p[0]+Math.cos(a)*.1,p[1]+Math.sin(a)*.1,Y+2.83],[p[0]+Math.cos(a)*.12,p[1]+Math.sin(a)*.12,Y+3.08],.012,DARK,4)}D.lathe(p[0],Y+2.85,-p[1],[[.07,0],[.08,.2]],col('#e8cf9a'),6,6);D.lathe(p[0],Y+3.08,-p[1],[[.17,0],[.06,.13],[.02,.2],[0,.24]],DARK,6)};
    pil(3.2,3.62);const p1=pil(4.95,5.5),p2=pil(10.6,11.3);lantern(p1);lantern(p2);this.wp=[p1,p2];this.gy=Y;
    {const a=FP(5.15,.32),b=FP(4.93,.32),c=FP(5.37,.32),U=CELLS.plaque;this.P.quad([b[0],Y+1.35,-b[1]],[c[0],Y+1.35,-c[1]],[c[0],Y+1.78,-c[1]],[b[0],Y+1.78,-b[1]],[1,1,1],0,0,...U)}
    // guard room: panel walls between pink corner posts under an overhanging green sheet roof
    const q=(s,d)=>FP(s,-d),room=[[q(.05,0),q(3.2,0)],[q(.05,0),q(.05,2.9)],[q(.05,2.9),q(3.2,2.9)],[q(3.2,1.3),q(3.2,2.9)]];for(const[a,b]of room)this.line(K,a,b,.12,Y-.8,Y+2.5,col('#e2ded8'),20,0);for(const[s,d]of[[.05,0],[.05,2.9],[3.2,2.9]]){const p=q(s,d);D.box(p[0],-p[1],.13,.13,.6991,Y-.8,Y+2.52,PINK,16)}
    {const a=q(-.35,1.35),b=q(3.75,1.35);this.line(K,a,b,3.7,Y+2.52,Y+2.62,col('#3e6b5c'),16,0,col('#5d7f72'))}{const a=q(.9,-.075),b=q(1.9,-.075);this.line(D,a,b,.02,Y+1.15,Y+1.45,WHITE,0)}
    this.coil(q(0,0),q(4.8,0),Y+2.7,Y+2.9,.28);
    // leaves of the gates, each hung on its own hinge
    this.leaves=[];const leaf=(s0,s1,hinge,H,sign,ang,Y=yb)=>{const k=new Kit(),pk=new Kit(),w=Math.abs(s1-s0),bl=BLUE,b2=col('#2a84fb'),box=(x0,x1,z,y0,y1,c)=>k.box((x0+x1)/2,0,(x1-x0)/2,z,0,y0,y1,c,0);box(0,w,.018,.08,H,bl);for(let x=.06;x<w;x+=.24)box(x,x+.1,.04,.1,H-.02,b2);for(const y of[.08,H*.36,H-.08])box(0,w,.05,y,y+.07,bl);for(const x of[0,w-.07])box(x,x+.07,.05,.05,sign?H+1.12:H,bl);
        if(sign){for(let x=.2;x<w;x+=.22)k.lathe(x,H,0,[[.012,0],[.012,.16],[0,.26]],bl,4);box(0,w,.02,H+.36,H+1.1,WHITE);const U=CELLS[sign],z=.026;const f=(a,b,z)=>pk.quad([a,H+.37,z],[b,H+.37,z],[b,H+1.09,z],[a,H+1.09,z],[1,1,1],0,0,...U);if(hinge===s0)f(.02,w-.02,z);else f(0,0,z)}
        const g=new T.Group(),p=FP(hinge,.02);g.position.set(p[0],Y,-p[1]);const base=.6991;/* wall direction seen from above */g.rotation.y=-base;const m=new T.Mesh(paintOnly(k).geo(),this.mat);m.castShadow=m.receiveShadow=true;g.add(m);this.g.add(g);return{g,m,s0,s1,hinge,w,base,ang,pk,sign,H}};
    this.leaves.push(leaf(5.53,8.04,5.53,2.2,'gateL',1),leaf(8.06,10.57,10.57,2.2,'gateR',-1));this.side_=leaf(3.64,4.9,3.64,2.2,null,1);
    // the right-hand leaf is built from its hinge back toward the middle, so its board is drawn the other way round
    {const r=this.leaves[1],U=CELLS.gateR,k=new Kit(),z=-.026,w=r.w,H=r.H;k.quad([w-.02,H+.37,z],[.02,H+.37,z],[.02,H+1.09,z],[w-.02,H+1.09,z],[1,1,1],0,0,...U);r.pk=k}
    const sm=new T.MeshLambertMaterial({map:this.tex});for(const l of this.leaves){const m=new T.Mesh(l.pk.geo(),sm);m.receiveShadow=true;l.g.add(m)}
    this.swing(0);
    // the two small gates for people on foot: one beside the big gate, standing open, and one at the far end of the same wall
    {const y2=hs(...FP(G2S+.8)),a=FP(G2S-.085),b=FP(G2S+.13),c=FP(G2S+1.47),d=FP(G2S+1.68);for(const[p,q]of[[a,b],[c,d]]){this.line(K,p,q,.24,y2-1.2,y2+2.5,col('#cbc7c2'),16,0);this.line(D,p,q,.32,y2+2.5,y2+2.56,LTEAL,16)}this.far_=leaf(G2S+.17,G2S+1.43,G2S+.17,2.2,null,1,y2);
      this.foot=[[this.side_,3.66,Y,1],[this.far_,G2S+.19,y2,0]].map(([l,s,y,o])=>{const f={l,s:s+.6,t:o,want:o,no:this.line(null,FP(s),FP(s+1.22),.08,y-.2,y+2.2,null,0,4),yes:this.line(null,FP(s,-.1),FP(s+.06,-1.2),.08,y-.2,y+2.2,null,0,4)};for(const b of[f.no,f.yes]){b.a=b.y0;b.b=b.y1}this.foot1(f);return f})}
    this.shut=this.line(null,FP(5.5),FP(10.6),.16,Y-.2,Y+3.3,null,0,0);
    // ramp, barrier and cones outside; the way in to the main gate stays clear
    const bar=(s0,s1,o)=>{const at=(s,d,y)=>[...FP(s,o+d),Y0r(s,o+d)+y],Y0r=(s,o)=>hs(...FP(s,0));const n=8;for(let i=0;i<n;i++)this.pipe(D,at(lerp(s0,s1,i/n),0,1.02),at(lerp(s0,s1,(i+1)/n),0,1.02),.05,i&1?WHITE:col('#b32a22'),8);for(const s of[s0+.3,(s0+s1)/2,s1-.3])for(const d of[-.32,.32]){this.pipe(D,at(s,d,0),at(s,d*.5,.5),.028,WHITE,6);this.pipe(D,at(s,d*.5,.5),at(s,0,1),.028,col('#b32a22'),6)}for(const y of[.3,.75])this.pipe(F,at(s0+.3,0,y),at(s1-.3,0,y),.012,STEEL,4);for(let s=s0+.4;s<s1-.3;s+=.16)this.pipe(F,at(s,0,.3),at(s,0,.75),.005,STEEL,3);this.line(null,FP(s0,o),FP(s1,o),.3,Y-.5,Y+1.05,null,0,4)};bar(.2,4.9,2.3);
    for(const s of[-4.05,-8.65])this.line(null,FP(s,.75),FP(s,2.5),.42,Y-.6,Y+1.0,null,0,4);for(let i=1;i<5;i++)this.line(null,FP(-4.05-i*.92,.75),FP(-4.05-i*.92,2.5),.42,Y-.6,Y+1.0,null,0,4);this.cones=[];for(const[s,o]of[[-.6,2.5],[5.4,2.4],[11.2,2.2]]){const p=FP(s,o),y=hs(...FP(s));cone(D,p[0],y,-p[1],.5+s)}}
  // whichever way a small gate stands, only that way is solid
  foot1(f){f.l.g.rotation.y=-f.l.base+1.45*smooth(0,1,f.t);for(const[b,on]of[[f.no,!f.want],[f.yes,f.want]]){b.y0=on?b.a:-1e6;b.y1=on?b.b:-1e6}}
  swing(t){for(const l of this.leaves){const a=t*1.5;l.g.rotation.y=-l.base+(l.ang>0?a:Math.PI-a)}}
  /* ---- a steel water cooler: x across, z out of its curved front, (fu,fv) the way it faces; plain, with no maker's name. Proportions of the real one (49 x 23 x 20 inches), a third larger because Adeel found it small: 1.65 m tall, .78 wide, .67 deep ---- */
  cooler(u,v,y,fu,fv){const{D,F}=this,P=(x,z,h)=>{x*=1.19;z*=1.34;return[u-fv*x+fu*z,v+fu*x+fv*z,y+h*1.138]},q=(x,z,h)=>{const e=P(x,z,h);return[e[0],e[2],-e[1]]},W=.32,B=-.25,zf=x=>.16+.09*(1-(x/W)**2);
    // brushed steel: soft upright light and dark bands round the curve
    const st=(x,k=1)=>{const t=x/W,b=(.60+.26*Math.exp(-(((t+.45)/.16)**2))+.22*Math.exp(-(((t-.5)/.2)**2))-.10*Math.exp(-((t/.22)**2)))*k;return[b*.97,b,b*1.02]},BL=[.03,.03,.035],MID=st(0,.95);
    const Q=(a,b,c,d,co)=>D.quad(q(...a),q(...b),q(...c),q(...d),co,21),arc=(x0,x1,y0,y1,o,k,n=8,co)=>{for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n);Q([a,zf(a)+o,y0],[b,zf(b)+o,y0],[b,zf(b)+o,y1],[a,zf(a)+o,y1],co||st((a+b)/2,k))}},
      lid=(x0,x1,h,o,up,co,z0=B,n=8)=>{for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n);up?Q([a,zf(a)+o,h],[b,zf(b)+o,h],[b,z0,h],[a,z0,h],co):Q([a,z0,h],[b,z0,h],[b,zf(b)+o,h],[a,zf(a)+o,h],co)}},
      box=(x0,x1,z0,z1,y0,y1,co)=>{Q([x0,z1,y0],[x1,z1,y0],[x1,z1,y1],[x0,z1,y1],co);Q([x1,z0,y0],[x0,z0,y0],[x0,z0,y1],[x1,z0,y1],co);Q([x1,z1,y0],[x1,z0,y0],[x1,z0,y1],[x1,z1,y1],co);Q([x0,z0,y0],[x0,z1,y0],[x0,z1,y1],[x0,z0,y1],co);Q([x0,z1,y1],[x1,z1,y1],[x1,z0,y1],[x0,z0,y1],co);Q([x0,z0,y0],[x1,z0,y0],[x1,z1,y0],[x0,z1,y0],co)};
    const sides=(w,y0,y1,o,co)=>{const f=zf(W)+o;Q([w,f,y0],[w,B,y0],[w,B,y1],[w,f,y1],co);Q([-w,B,y0],[-w,f,y0],[-w,f,y1],[-w,B,y1],co);Q([w,B,y0],[-w,B,y0],[-w,B,y1],[w,B,y1],co)};
    // black foot, cabinet, and the lid with its deeper rim
    for(const x of[-.27,.27])for(const z of[-.2,.12])box(x-.045,x+.045,z-.045,z+.045,-.03,.06,BL);sides(W,.05,.11,0,BL);arc(-W,W,.05,.11,0,1,8,BL);lid(-W,W,.05,0,false,BL);
    sides(W,.11,1.38,0,MID);arc(-W,W,.11,.90,0,1,26);const R=.255;arc(-W,-R,.90,1.30,0,1,2);arc(R,W,.90,1.30,0,1,2);arc(-W,W,1.30,1.38,0,1,26);
    sides(W+.006,1.38,1.45,.006,st(0,1.05));arc(-W-.006,W+.006,1.38,1.45,.008,1.12,26);lid(-W-.006,W+.006,1.45,.008,true,st(0,1.1));lid(-W-.006,W+.006,1.38,.008,false,st(0,.6),.1);
    // the tap recess
    const zb=.0,k1=zf(R),dk=st(0,.72);Q([-R,zb,.90],[R,zb,.90],[R,zb,1.30],[-R,zb,1.30],st(.1,.62));Q([-R,k1,.90],[-R,zb,.90],[-R,zb,1.30],[-R,k1,1.30],dk);Q([R,zb,.90],[R,k1,.90],[R,k1,1.30],[R,zb,1.30],dk);lid(-R,R,.90,0,true,st(0,.9),zb);lid(-R,R,1.30,0,false,st(0,.5),zb);
    // raised trims: under the recess, the two curved seams of the door, and the pillars' edges
    arc(-R,R,.86,.90,.008,1.15,12);lid(-R,R,.90,.008,true,st(0,1.1),.12);const seam=(f,c)=>{for(let i=0;i<14;i++){const a=lerp(-R,R,i/14),b=lerp(-R,R,(i+1)/14);this.pipe(F,P(a,zf(a)+.001,f(a)),P(b,zf(b)+.001,f(b)),.005,c,5,21)}},hi=st(0,1.35);
    seam(x=>.79-.07*(1-(x/R)**2),hi);seam(x=>.28+.05*Math.cos(x/R*Math.PI),hi);seam(()=>.205,hi);for(const e of[-1,1])this.pipe(F,P(e*R,zf(R)+.001,.11),P(e*R,zf(R)+.001,1.38),.005,st(0,.35),5,21);
    // vents
    for(let r=0;r<2;r++)for(let i=0;i<7+r;i++){const x=(i-(6+r)/2)*.047,h=.172-r*.027;Q([x-.018,zf(x-.018)+.003,h-.006],[x+.018,zf(x+.018)+.003,h-.006],[x+.018,zf(x+.018)+.003,h+.006],[x-.018,zf(x-.018)+.003,h+.006],BL)}
    // two taps with push levers, the wire glass-rest and the two lamps
    const C=st(0,1.7);for(const x of[-.13,.13]){this.pipe(D,P(x,zb,1.215),P(x,zb+.014,1.215),.036,C,12,21);this.pipe(D,P(x,zb,1.215),P(x,zb+.075,1.215),.016,C,8,21);this.pipe(D,P(x,zb+.06,1.225),P(x,zb+.06,1.155),.012,C,8,21);this.pipe(D,P(x,zb+.075,1.235),P(x,zb+.095,1.15),.007,C,6,21);this.pipe(F,P(x,zb+.05,1.155),P(x,zb+.05,.965),.005,C,5,21)}
    this.pipe(F,P(-.165,zb+.05,.965),P(.165,zb+.05,.965),.005,C,5,21);this.pipe(F,P(-.165,zb+.075,.95),P(.165,zb+.075,.95),.005,C,5,21);for(const x of[-.165,.165])this.pipe(F,P(x,zb+.05,.965),P(x,zb+.075,.95),.005,C,5,21);
    for(const[x,c]of[[-.05,'#d8262b'],[.05,'#1f9a5a']])this.pipe(F,P(x,zb,1.235),P(x,zb+.012,1.235),.011,col(c),8,6);for(const[x,c]of[[-.05,'#ff3a3a'],[.05,'#35d07e']])Q([x-.007,zb+.0125,1.228],[x+.007,zb+.0125,1.228],[x+.007,zb+.0125,1.242],[x-.007,zb+.0125,1.242],col(c));
    const a=P(-W,-.01,0),b=P(W,-.01,0);this.line(null,a.slice(0,2),b.slice(0,2),.67,y-.05,y+1.65,null,0,4)}
  /* ---- shade 3, drive edge, front ground, back playground ---- */
  grounds(){const{K,D,F}=this,w0=WALL[4],w1=WALL[3],L=Math.hypot(w1[0]-w0[0],w1[1]-w0[1]),d=[(w1[0]-w0[0])/L,(w1[1]-w0[1])/L],at=(s,o)=>[w0[0]+d[0]*s+d[1]*o,w0[1]+d[1]*s-d[0]*o];
    // curved white roof on steel posts over red-brown benches
    const s0=8,s1=20.5,N=10,n2=6;for(let j=0;j<n2;j++)for(let i=0;i<N;i++){const p=(s,k)=>{const t=k/N,o=.35+3.5*t,q=at(s,o);return[q[0],hs(...at((s0+s1)/2,2))+2.35+Math.sin(t*Math.PI*.86+.25)*.75-.1,-q[1]]},a=lerp(s0,s1,j/n2),b=lerp(s0,s1,(j+1)/n2),q=[p(a,i+1),p(b,i+1),p(b,i),p(a,i)];K.quad(q[3],q[2],q[1],q[0],col('#e4e2dd'),16);K.quad(...q.map(e=>[e[0],e[1]-.03,e[2]]),col('#c8c5bd'),17)}
    {const q=at((s0+s1)/2,2.1),w=L2W(...q);covers.push(solid(...w,(s1-s0)/2,1.75,A-Math.atan2(d[1],d[0]),Y0-2,Y0+hs(...q)+2.7));for(let k=0;k<4;k++){const t=(k+.5)/4,e=L2W(...at((s0+s1)/2,.35+3.5*t)),y=hs(...at((s0+s1)/2,2))+2.25+Math.sin(t*Math.PI*.86+.25)*.75;addSolid(solid(...e,(s1-s0)/2,.45,A-Math.atan2(d[1],d[0]),Y0+y-.12,Y0+y+.08),this.own)}}
    const yb=hs(...at(14,2));for(const s of[8.3,12.4,16.4,20.2])for(const o of[.55,3.6]){const p=at(s,o);this.pipe(D,[...p,hs(...p)-.2],[...p,yb+2.25+Math.sin((o-.35)/3.5*Math.PI*.86+.25)*.75-.04],.045,IRON,7);const w=L2W(...p);addSolid(solid(...w,.06,.06,A,Y0+yb-1,Y0+yb+2.6,4),this.own)}
    for(const o of[1.05,2.75])for(let k=0;k<4;k++){const a=at(9+k*2.95,o),b=at(11.3+k*2.95,o),y=hs(...at(10+k*2.95,o));this.line(D,a,b,.42,y+.4,y+.46,REDB,16,null);const c=at(9+k*2.95,o+(o<2?-.22:.22)),e=at(11.3+k*2.95,o+(o<2?-.22:.22));this.line(D,c,e,.05,y+.5,y+.88,REDB,16,null);for(const s of[9.35,10.15,10.95]){const e=o<2?-1:1,g=(d,h)=>{const p=at(s+k*2.95,o+e*d);return[p[0],y+h,-p[1]]};rod(D,[g(.12,.385),g(.2,.40),g(.243,.46),g(.256,.56),g(.262,.84)],.013,IRON,6)}for(const s of[9.2,11.1]){const p=at(s+k*2.95,o);D.box(p[0],-p[1],.05,.18,-Math.atan2(d[1],d[0]),y-.1,y+.4,IRON)}this.line(null,a,b,.5,y-.2,y+.85,null,0,4)}
    // water coolers where Adeel marked them: both ends of the upper gallery, against the base of the right wing, against the boundary wall past the last bench, and with its back to the end of the cafeteria steps
    {const p=at(20.78,.46);this.cooler(HL+.56,GF+CW+.48,UF,1,0);this.cooler(GF+CW+.48,E0+.56,UF,0,1);this.cooler(GF-.36,E0+2*RBAY-.72,hs(GF-.3,-49),-1,0);this.cooler(...p,hs(...p),d[1],-d[0]);this.cooler(HL+.36,GF-.44,hs(HL+.5,GF-.4),1,0)}
    // edging stones down both sides of the drive
    for(const[a,b]of[[DR[0],DR[3]],[DR[1],DR[2]]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),an=-Math.atan2(b[1]-a[1],b[0]-a[0]);for(let s=1;s<L;s+=.62){const u=lerp(a[0],b[0],s/L),v=lerp(a[1],b[1],s/L),y=hs(u,v),h=hash(s*10|0,a[0]|0);if(h<.08)continue;D.box(u,-v,.22,.07,an+(h-.5)*.2,y-.1,y+.08+h*.05,h<.5?CONC:col('#c8b3a2'),0)}}
    // low concrete benches between the building and the front ground, then the frame like a goalpost
    for(const u of[-9.4,-3.4,2.6,8.6]){const v=-63.7,y=hs(u,v);this.bx(D,u-1.9,u+1.9,v-.2,v+.2,y+.32,y+.42,CONC,16,{bot:true});for(const e of[-1.4,0,1.4])this.bx(D,u+e-.12,u+e+.12,v-.16,v+.16,y-.1,y+.32,CONC);this.sol(u-1.9,u+1.9,v-.2,v+.2,y-.1,y+.42,2)}
    {const a=[-22.5,-76],b=[-18.6,-72.6],y=[hs(...a),hs(...b)];this.pipe(D,[...a,y[0]-.2],[...a,y[0]+2.6],.045,IRON,7);this.pipe(D,[...b,y[1]-.2],[...b,y[1]+2.6],.045,IRON,7);this.pipe(D,[...a,y[0]+2.6],[...b,y[1]+2.6],.04,IRON,7);for(const p of[a,b])this.sol(p[0]-.06,p[0]+.06,p[1]-.06,p[1]+.06,-1,4,4)}
    // back playground: a thin pole, two low concrete blocks
    const gy=hs(-24,22.5);this.pipe(D,[-24,22.5,gy-.2],[-24,22.5,gy+2.3],.04,GREY,7);this.sol(-24.05,-23.95,22.45,22.55,gy,gy+2.3,4);for(const[u,v,w,e,h]of[[-9.5,13.6,1.9,.9,.75],[-3,29.4,.75,.75,1]]){const y=hs(u,v);this.bx(K,u-w,u+w,v-e,v+e,y-.3,y+h,CONC);this.sol(u-w,u+w,v-e,v+e,y-.3,y+h)}
    // loose stones
    const R=rng(77);for(let i=0;i<260;i++){const u=-55+R()*74,v=-124+R()*156;if(!inPoly(WALL,u,v)||hardAt(u,v))continue;const r=.03+R()*.07;stone(F,u,hs(u,v)-.02,-v,r*1.1,i%3?col('#b9a58e'):col('#9c8a78'),i,.7,7,4)}}
  /* ---- planting: the game's own trees, in the campus's own places ---- */
  trees(scene,flora){const R=rng(41),g=this.tg=new T.Group();g.position.set(OX,Y0,OZ);scene.add(g);const P=this.plants=new Plants(g,this.gl),G1='#e6f2c8',G2='#f4f7dc',G3='#ffffff';
    // kinds: 0 phulai, 1 olive, 2 kikar, 4 shisham and other leafy trees, 5 bush; s is the size used in the plan
    const put=(k,u,v,s,t=G3,sq=1,y=hs(u,v))=>{const w=L2W(u,v),H={0:4.6,1:5.4,2:7.2,3:14,4:10,5:1.5}[k]*s,n=k===5?(R()<.5?'bushA':'bushB'):k===1||k===0?'round':'leafy';P.put(n,w[0]-OX,y-.04,w[1]-OZ,H/P.shape[n].H,R()*6.28,t,sq);if(k<5&&s>.3)addSolid(solid(...w,.14,.14,0,Y0+y-1,Y0+y+2.4,4),this.own)};
    for(const[u,v,s]of[[-12.5,-58.6,.46],[-8.6,-60,.5],[-4.4,-59.2,.52],[-.4,-60.6,.5],[8.4,-59.6,.54],[12.4,-61,.5],[16,-59,.44]])put(2,u,v,s*1.16,G2);
    for(const v of[-49,-42,-35,-28,-21,-14,-7,0,7])put(4,15.6+R()*.8,v+R(),.27+R()*.05,G1);
    put(1,-24.5,-19.2,.86,G3);put(1,-22.6,-25.5,.72,G3);put(4,-39.5,-19.5,.42,G2);put(4,-36.6,-20.4,.36,G2);put(0,-21.9,-51.8,.75,G1);put(0,-23.6,-54,.6,G1);put(1,-29.3,-20.6,.6,G1);
    for(const[u,v,s]of[[15,28,.95],[9,29.5,.85],[17,21,.8],[-50,27,.6],[-52.5,18,.45],[-40.5,20,.32],[17.6,-75,1.1],[6.5,15.2,.62],[2.2,15.6,.55]])put(4,u,v,s,G2);put(3,18.3,13,.5);for(const[u,v,k]of[[-58.6,2,.5],[-59.2,8.5,.62],[-58.4,14.5,.55],[-59,21,.68],[-58.6,27,.6],[-59.5,-68,.95]])put(4,u,v,k,G2,.95);for(const[u,v]of[[-6.4,-61.4],[8,-62.6],[10.6,-58.4]])put(2,u,v,.5,G1);for(const[u,v]of[[-35.2,15.2],[-34.4,15.9],[-35.9,15.9]])put(5,u,v,1.1,G2);
    // the climber that covers the walls beside the grass: overlapping stretches, thicker in some places, bushes at its foot
    // (as in the flag photo: thick from the middle flags to the corner, spilling over the top of the wall)
    const cl=(a,b,f)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/1.05),q0=L2W(...a),q1=L2W(...b),yaw=-Math.atan2(q1[1]-q0[1],q1[0]-q0[0]),m=L2W(-18,-32),s=(m[0]-q0[0])*Math.sin(yaw)+(m[1]-q0[1])*Math.cos(yaw)>0?0:Math.PI;for(let i=0;i<n;i++){const t=(i+.5)/n,k=f(t);if(R()>k)continue;const w=L2W(lerp(a[0],b[0],t),lerp(a[1],b[1],t));const S=.85+R()*.3,q=k<.98?.45+.5*k*R():.98+R()*.14;P.put('creeper',w[0]-OX,hs(lerp(a[0],b[0],t),lerp(a[1],b[1],t))+2.42-2.3*S*q,w[1]-OZ,S,yaw+s,[G1,G2,G3][R()*3|0],q)}};cl([-26.75,-24],[-29.1,-42.5],t=>t<.62?1:1.45-t*1.05);cl([-27.2,-22.5],[-37,-22.5],t=>.85-t*.5);
    const pl=(u,v,s,y=hs(u,v))=>{const w=L2W(u,v);P.put('flower',w[0]-OX,y,w[1]-OZ,s,R()*6.28,'#ffffff')};
    for(const[v,s]of[[-44.2,.42],[-40.9,.36],[-39.6,.44],[-36.9,.48],[-35.9,.34],[-33.6,.42]])pl(-21.7,v,s);// shrubs and flowers along the foot of the wall
    for(let i=0;i<34;i++){const v=-54.5+i*.92+R()*.4,u=lerp(-26.5,-31.5,(-22.5-v)/38.5)+.45+R()*.45,k=R();if(k<.3)pl(u,v,.4+R()*.3);else if(k<.62)put(5,u,v,.45+R()*.35,G2);else{const w=L2W(u,v),s=.24+R()*.17;P.put('ball',w[0]-OX,hs(u,v)+s*.7,w[1]-OZ,s,R()*6.28,G2)}}
    for(const p of this.pots||[])pl(p[0],p[1],.62,hs(p[0],p[1])+.31);
    // round clipped shrubs down the right of the drive
    this.balls=[];const ball=(u,v,s)=>{const w=L2W(u,v);this.balls.push([w[0]-OX,hs(u,v)+s*.72,w[1]-OZ,s*.94]);P.put('ball',w[0]-OX,hs(u,v)+s*.72,w[1]-OZ,s*.96,R()*6.28,[G1,G2][R()*2|0]);addSolid(solid(...w,s*.6,s*.6,0,Y0+hs(u,v)-.3,Y0+hs(u,v)+s*1.3,2),this.own)};for(let i=0;i<9;i++){const t=.12+i*.105;ball(lerp(DR[2][0],DR[1][0],t)+1.3,lerp(DR[2][1],DR[1][1],t)-.35,.56+R()*.1)}for(const[u,v]of[[-21,-56.8],[-22.8,-58.2],[-12.7,-56.7],[-14,-57.4]])ball(u,v,.62);
    // the shaded inside of a clipped shrub
    {const m=this.balM=new T.InstancedMesh(new T.IcosahedronGeometry(.84,2),new T.MeshLambertMaterial({color:'#141b0b'}),this.balls.length),M=new T.Matrix4();this.balls.forEach((e,i)=>m.setMatrixAt(i,M.makeScale(e[3],e[3]*.95,e[3]).setPosition(e[0],e[1],e[2])));m.castShadow=true;m.computeBoundingSphere();g.add(m)}
    P.finish();this.lawn=new Grass(g,OX,Y0,OZ,this.site);this.flags=new Flags(g,this.flagList,OX,OZ);g.updateMatrixWorld(true)}
  /* ---- every frame ---- */
  update(dt,cam,P,q){const d=Math.hypot(cam.x-OX-2,cam.z-OZ),l=W2L(cam.x,cam.z),e=Math.max(0,polyD(WALL,...l)),far=[1500,2400,3400][q];this.g.visible=this.tg.visible=e<far;if(!this.g.visible)return;
    if((q>0?1:0)!==this.hi){this.hi=q>0?1:0;this.g.traverse(o=>{if(this.mats.includes(o.material))o.material=this.mats[this.hi]})}
    const nd=[110,170,280][q],nf=[34,55,90][q];for(const m of this.det)m.visible=e<nd;for(const m of this.fine)m.visible=e<nf;this.fine[0].castShadow=q>1;this.plants.sort(cam.x-OX,cam.z-OZ,q);this.lawn.set([13,25,38][q],[4,9,13][q]);if(e<40)this.lawn.update(cam.x,cam.z);this.flags.update(dt,Math.hypot(cam.x-OX-this.flagList[4].x,cam.z-OZ-this.flagList[4].z));this.balM.visible=e<nd*2;
    this.lineMat.color.setRGB(.30,.31,.32).multiplyScalar(1-.93*this.sky.night);
    if(this.want!==this.open){this.open=this.want>this.open?Math.min(1,this.open+dt*.55):Math.max(0,this.open-dt*.55);this.swing(smooth(0,1,this.open));this.g.updateMatrixWorld()}
    for(const f of this.foot)if(f.t!==f.want){f.t=f.want?Math.min(1,f.t+dt*1.1):Math.max(0,f.t-dt*1.1);this.foot1(f);f.l.g.updateMatrixWorld()}
    {const w=W2L(P.x,P.z);this.rooms.update(dt,w,P.y-Y0,q,this.clock=(this.clock||0)+dt)}
    if(this.want&&Math.hypot(P.x-this.gx,P.z-this.gz)>140)this.setGate(0)}
  get gx(){return L2W(...FP(8))[0]}get gz(){return L2W(...FP(8))[1]}
  setGate(v){this.want=v;const b=this.shut;b.k=v?16:0;if(v){b.sy=b.y0;b.y0=b.y1=-1e6}else if(b.sy!==undefined){b.y0=b.sy;b.y1=b.sy+3.5}}
  // What E would do here, or null.
  action(P,V){const l=W2L(P.x,P.z);this.at_=null;if(!V)for(const f of this.foot){const c=FP(f.s),d=Math.hypot(l[0]-c[0],l[1]-c[1]);if(d<1.7&&(d>.75||!f.want)){this.at_=f;return f.want?'Close the small gate':'Open the small gate'}}if(!V){const D=this.rooms.near(l,P.y-Y0);if(D){this.at_=D;return D.want?'Close the door':'Open the door'}}
    const c=FP(8.05),o=(l[0]-c[0])*FN[0]+(l[1]-c[1])*FN[1],s=(l[0]-c[0])*FD[0]+(l[1]-c[1])*FD[1];if(Math.abs(s)>(V?4.2:3.4)||Math.abs(o)>(V?9:3))return null;if(V&&(this.want||V.lake||Math.abs(V.speed)>9))return null;return this.want?(Math.abs(o)<1.9?null:'Close the gate'):'Open the gate'}
  act(){const f=this.at_;if(f?.R){this.rooms.toggle(f);return}if(f){f.want=1-f.want;this.foot1(f);return}this.setGate(this.want?0:1)}
}
export const GATE=FP(8.05,5),SPOT=(...a)=>L2W(...a),FRONT=FP;
// where bikes are left outside: along the verge beside the guard room
const PK=[0,1,2,3,4,5].map(i=>[...FP(-4.05-i*.92,1.62+[0,.12,-.08,.05,.16,-.05][i]),[0,.05,-.04,.09,-.02,.06][i]]);
const dirW=(du,dv)=>Math.atan2(du*C+dv*S,du*S-dv*C),at_=(p,yaw)=>[...L2W(...p),yaw];
// Where the game begins, what is parked outside, and the slow walk of the menu's camera.
export const CAMPUS={parked:PK.map(p=>[...L2W(p[0],p[1]),dirW(-FN[0],-FN[1])+p[2]]),get start(){const p=L2W(...FP(8.05,5.2));return{x:p[0],z:p[1],yaw:dirW(-FN[0],-FN[1])}},car:at_(FP(18.5,3.1),dirW(...FD)),bike:at_(FP(-3,1.6),dirW(-FN[0],-FN[1])),
  menu(cam,t){const a=Math.sin(t*.05),p=L2W(-14+a*7,-74+Math.cos(t*.05)*4),q=L2W(-6,-24);cam.position.set(p[0],Y0+2.6+hs(-14,-74),p[1]);cam.lookAt(q[0],Y0+3.4,q[1])}};
