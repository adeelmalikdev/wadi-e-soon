// The campus car and motorbike: modelled solids with real shut lines, glass, lamps and spokes (data/rides.json, built by tools rides/*.py). Own designs, no badges.
import * as T from '../lib/three.module.min.js';
let D=null;const GEO={};
const un=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
export async function loadRides(){try{const r=await fetch('data/rides.json');if(r.ok)D=await r.json()}catch(e){}return!!D}
export const have=()=>!!D;
function geo(set,k){const id=set+'/'+k;if(GEO[id])return GEO[id];const o=D[set][k];if(!o)return null;const g=new T.BufferGeometry(),q=un(o.p,Int16Array),p=new Float32Array(q.length),c=un(o.c,Uint8Array),C=new Uint8Array(c.length);for(let i=0;i<q.length;i++){p[i]=q[i]/32767*2;const v=c[i]/255;C[i]=Math.round(v*v*255)}
  const cf=new Float32Array(c.length);for(let i=0;i<c.length;i++){const v=c[i]/255;cf[i]=v*v}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(un(o.n,Int8Array),3,true));g.setAttribute('color',new T.BufferAttribute(cf,3));g.setIndex(new T.BufferAttribute(un(o.i,o.nv<65536?Uint16Array:Uint32Array),1));g.computeBoundingSphere();return GEO[id]=g}
/* ---- surfaces: road dust gathers low down and on level faces, worked out from the shape itself ---- */
const NOISE=`float rh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
function dusty(m,amt,key,paint){const u={uDust:{value:amt}};if(paint)u.uPaint=paint;m.userData.u=u;m.onBeforeCompile=S=>{Object.assign(S.uniforms,u);
  S.vertexShader=S.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;');
  S.fragmentShader=S.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;uniform float uDust;float gDu=0.;'+NOISE+(paint?'uniform vec3 uPaint;':''))
   .replace('#include <color_fragment>',(paint?'diffuseColor.rgb*=uPaint;':'')+`
#include <color_fragment>
float dn=rn(vOP*7.)*.6+rn(vOP*31.)*.4;gDu=uDust*clamp(smoothstep(.75,.22,vOP.y+dn*.22)*.75+smoothstep(.55,1.,vON.y)*(.10+.28*dn)+.05*dn,0.,.8);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.27,.175)*(.5+.5*max(vColor.r,.3)),gDu);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.92,min(1.,gDu*1.6));')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*(1.-gDu);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-min(1.,gDu*1.5);\n#endif')};m.customProgramCacheKey=()=>'ride'+key;return m}
const std=(o,d,k)=>dusty(new T.MeshStandardMaterial({vertexColors:true,...o}),d,k||'s');
let MT=null;const mats=()=>MT||(MT={trim:std({roughness:.70},.42),cloth:std({roughness:.96},.1),steel:std({roughness:.38,metalness:.75},.7),chrome:std({roughness:.12,metalness:1,envMapIntensity:1.2},.35),mirror:std({roughness:.05,metalness:1},0),rubber:std({roughness:.85},.9),
  white:std({roughness:.15},.1),bulb:new T.MeshBasicMaterial({color:'#efe9d8'}),
  glass:new T.MeshPhysicalMaterial({color:'#0c1513',transparent:true,opacity:.34,roughness:.03,metalness:0,envMapIntensity:1.5,depthWrite:false,side:T.DoubleSide}),
  lens:ribs(new T.MeshPhysicalMaterial({color:'#dfe9ee',transparent:true,opacity:.30,roughness:.05,envMapIntensity:1.6,depthWrite:false})),engine:std({roughness:.42,metalness:.7},.5),frame:std({roughness:.4},.5),silver:std({roughness:.3,metalness:.5},.2),bowl:std({roughness:.24,metalness:.7,emissive:'#5a5e60'},0)});
const ribs=m=>{m.onBeforeCompile=S=>{S.vertexShader=S.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');S.fragmentShader=S.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nfloat rb=sin(vOP.x*560.);normal=normalize(normal+dFdx(vViewPosition)*0.+vec3(.34*rb,.12*sin(vOP.y*190.),0.));').replace('#include <opaque_fragment>','diffuseColor.a+=.16*rb;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'ridelens';return m};
const lamp=()=>std({roughness:.14,emissive:'#000'},.15);
export function paintMat(color,amt=.55){return dusty(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1}),amt,'p',{value:new T.Color(color)})}
// Parts that look alike are joined, so a vehicle is a handful of draws instead of forty.
const CAT={steel:'steel',engine:'steel',bowl:'bowl',chrome:'chrome',silver:'chrome',mirror:'chrome',trim:'trim',frame:'trim',rubber:'trim',white:'trim',bulb:'trim',amber:'amber',red:'red',cloth:'cloth',paint:'paint',glass:'glass',lens:'lens'},LOWC={...CAT,bowl:'steel',chrome:'steel',amber:'trim',red:'trim',cloth:'trim',lens:null};
const base=k=>k.replace(/^(door|fork|up|dn|i(?=trim))/,'');
function join(id,L){if(GEO[id])return GEO[id];let nv=0,ni=0;for(const[g]of L){nv+=g.attributes.position.count;ni+=g.index.count}const P=new Float32Array(nv*3),N=new Int8Array(nv*3),C=new Float32Array(nv*3),I=nv<65536?new Uint16Array(ni):new Uint32Array(ni);let v=0,q=0;
  for(const[g,at,flip]of L){const p=g.attributes.position.array,n=g.attributes.normal.array,s=flip?-1:1;for(let i=0;i<p.length;i+=3){P[v*3+i]=p[i]*s+at[0];P[v*3+i+1]=p[i+1]+at[1];P[v*3+i+2]=p[i+2]*s+at[2];N[v*3+i]=n[i]*s;N[v*3+i+1]=n[i+1];N[v*3+i+2]=n[i+2]*s}C.set(g.attributes.color.array,v*3);const x=g.index.array;for(let i=0;i<x.length;i++)I[q+i]=x[i]+v;v+=p.length/3;q+=x.length}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();return GEO[id]=g}
const SHADE=new Set(['paint','trim','steel','chrome']);
function build(id,sets,own,G,filter,cat=CAT){const R={};for(const[set,at,flip]of sets)for(const k in D[set]){if(filter&&!filter(k))continue;const c=cat[base(k)]||(cat===LOWC?null:'trim');if(c)(R[c]=R[c]||[]).push([geo(set,k),at||[0,0,0],flip])}
  for(const c in R){const m=new T.Mesh(join(id+':'+c,R[c]),own[c]||mats()[c]);if(c==='glass'||c==='lens')m.renderOrder=c==='glass'?3:2;m.castShadow=SHADE.has(c);m.receiveShadow=true;m.name=c;G.add(m)}return G}
export function plate(t,w=.42,h=.10){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle='#eceadf';g.fillRect(0,0,512,c.height);g.strokeStyle='#1a1c1e';g.lineWidth=5;g.strokeRect(8,8,496,c.height-16);g.fillStyle='#14161a';g.font=`700 ${c.height*.68|0}px Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,c.height*.54,460);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:x,roughness:.5}))}
const WH=[[1,1.12],[-1,1.12],[1,-1.08],[-1,-1.08]];
const plates=(g,no)=>{const a=plate(no);a.position.set(0,.376,1.6485);const b=plate(no);b.position.set(0,.652,-1.609);b.rotation.y=Math.PI;g.add(a,b)};
export function carBody(color,no='KHB 86'){const g=new T.Group(),pm=paintMat(color),red=lamp(),amber=lamp(),own={paint:pm,red,amber};build('car',[['car']],own,g,k=>!k.startsWith('door'));const pv=new T.Group();pv.position.set(-.672,0,.622);build('card',[['car',[.672,0,-.622]]],own,pv,k=>k.startsWith('door'));g.add(pv);plates(g,no);return{g,pv,pm,red,amber}}
export function carFar(pm){return build('carl',[['carl'],...WH.map(([s,z])=>['carwl',[s*.605,.262,z],s<0])],{paint:pm},new T.Group(),k=>k!=='itrim'&&k!=='cloth',LOWC)}
export function wheelOf(set,side=1){const g=new T.Group(),s=new T.Group(),f=new T.Group();if(side<0)f.rotation.y=Math.PI;build(set,[[set]],{},f);s.add(f);g.add(s);return g}
export function steering(R=.185){const g=new T.Group(),m=mats().trim,b=new T.Color('#141516'),add=(q,x,y,z,rz=0)=>{const n=q.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)b.toArray(c,i*3);q.setAttribute('color',new T.BufferAttribute(c,3));const o=new T.Mesh(q,m);o.position.set(x,y,z);o.rotation.z=rz;g.add(o)};add(new T.TorusGeometry(R,.0125,8,36),0,0,0);add(new T.BoxGeometry(R*1.9,.026,.012),0,-.01,.012);add(new T.BoxGeometry(.03,R*.95,.012),0,-R*.48,.012);add(new T.CylinderGeometry(.05,.055,.035,18).rotateX(Math.PI/2),0,-.008,.008);return g}
// The front end hangs on the raked steering head, so bars, lamp, mudguard and wheel turn together.
export const RAKE=Math.atan2(.262,.68);
const bplates=(g,q,no)=>{const a=plate(no,.18,.115);a.position.set(0,.5,-.9395);a.rotation.set(-.12,Math.PI,0,'YXZ');g.add(a);const b=plate(no,.165,.072);b.position.set(0,.79,.5885);q.add(b)};
export function bikeBody(color,no='KHB 125'){const g=new T.Group(),pm=paintMat(color,.4),red=lamp(),amber=lamp(),own={paint:pm,red,amber};build('bike',[['bike']],own,g,k=>!/^(fork|dn)/.test(k));const pv=new T.Group();pv.position.set(0,.86,.44);pv.rotation.x=-RAKE;const w=wheelOf('bikew').children[0],q=new T.Group();q.rotation.x=RAKE;const inv=v=>v.applyAxisAngle(new T.Vector3(1,0,0),RAKE);w.position.copy(inv(new T.Vector3(0,.30-.86,.68-.44)));q.position.copy(inv(new T.Vector3(0,-.86,-.44)));build('bikef',[['bike']],own,q,k=>k.startsWith('fork'));pv.add(w,q);g.add(pv);const r=wheelOf('bikew');r.position.set(0,.3,-.62);g.add(r);bplates(g,q,no);return{g,pv,rear:r,pm,red,amber}}
// Standing on its side stand: everything joined, nothing moves.
export function bikeStill(color,no,far){const l=far?'l':'',g=new T.Group();build('bikes'+l,[['bike'+l],['bikew'+l,[0,.3,.68]],['bikew'+l,[0,.3,-.62]]],{paint:color.isMaterial?color:paintMat(color,.7),red:mats().redOff||(mats().redOff=lamp()),amber:mats().ambOff||(mats().ambOff=lamp())},g,k=>!k.startsWith(no===null?'dn':'up'),far?LOWC:CAT);if(!far&&no)bplates(g,g,no);return g}
