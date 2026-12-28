// The main character: a student of the college. Body and hands are from Microsoft Rocketbox (MIT), refitted by tools/hero/student.py: smoothed, with fingers,
// a striped tie that hangs and swings on its own small bones, a chest pocket with the college badge, and a short side part made of locks of hair.
import * as T from '../lib/three.module.min.js';
import {anims} from './people.js';
import {lightAt} from './campusmat.js';import {W2L} from './campus.js';
const DIR='data/people/',tx={};let D,bin;
export async function loadHero(size=2048){const j=await fetch(DIR+'hero.json').then(r=>r.json());bin=Uint8Array.from(atob(j.bin),c=>c.charCodeAt(0)).buffer;j.bin=null;D=j;
  {const m=await fetch(DIR+'moves.json').then(r=>r.json()),b=Uint8Array.from(atob(m.bin),c=>c.charCodeAt(0)).buffer,an=anims();for(const k in m.anims){const A=an[k]=m.anims[k];A.Q=new Int16Array(b,A.q[0],A.q[1]);A.P=new Float32Array(b,A.p[0],A.p[1]);A.len=(A.n-1)/A.fps}}
  await Promise.all(['hero_body','hero_body_n','hero_head','hero_head_n','hero_kit','hero_kit_n','hero_hair'].map(async n=>{const o={imageOrientation:'none'};if(size<2048&&n[5]!=='k'&&n!=='hero_hair'){o.resizeWidth=o.resizeHeight=size;o.resizeQuality='high'}
    const b=await createImageBitmap(await fetch(DIR+n+(n==='hero_hair'?'.webp':'.jpg')).then(r=>r.blob()),{...o,colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=new T.Texture(b);t.flipY=false;t.anisotropy=8;t.needsUpdate=true;if(!n.endsWith('_n')&&n!=='hero_hair')t.colorSpace=T.SRGBColorSpace;tx[n]=t}))}
const U={uB:{value:null},uHv:{value:new T.Vector3()},uHt:{value:0},uL0:{value:new T.Vector4(1,1,1,0)},uL1:{value:new T.Vector4(.5,.5,.5,.5)},uL2:{value:new T.Vector4(0,1,.5,.5)},uIn:{value:0},uLI:{value:new T.Matrix4()},uSunK:{value:1}};
const SK=`attribute vec4 aSkin,aSkinW;uniform highp sampler2D uB;varying vec3 vBind,vBN;
mat4 bm(float j){int p=int(j+.5)*3;vec4 a=texelFetch(uB,ivec2(p,0),0),b=texelFetch(uB,ivec2(p+1,0),0),c=texelFetch(uB,ivec2(p+2,0),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 skin(){return bm(aSkin.x)*aSkinW.x+bm(aSkin.y)*aSkinW.y+bm(aSkin.z)*aSkinW.z+bm(aSkin.w)*aSkinW.w;}`;
const NOI=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
function mat(kind,o){const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:.9,...o});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  const hr=kind==='hair';s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(hr?SK.replace('attribute vec4 aSkin,aSkinW;','attribute vec4 aN,aTn;uniform vec3 uHv;uniform float uHt;varying vec4 vTn;varying vec2 vH;').replace(/mat4 skin\(\)[^]*$/,'mat4 skin(){return bm(5.);}'):SK)).replace('#include <beginnormal_vertex>','mat4 sk=skin();vec3 objectNormal=mat3(sk)*'+(hr?'aN.xyz':'normal')+';vBN='+(hr?'aN.xyz':'normal')+';').replace('#include <begin_vertex>',(hr?
      `vTn=vec4(normalMatrix*(mat3(sk)*aTn.xyz),aTn.w*1.2);vH=vec2(aN.w,uv.y);vec3 hp=position;{float q=uv.y*uv.y*(.35+.65*aTn.w*1.2);hp+=uHv*q*(.75+.5*sin(uHt*(5.+aN.w*4.)+aN.w*40.));}vBind=position;vec3 transformed=(sk*vec4(hp,1.)).xyz;`:'vBind=position;vec3 transformed=(sk*vec4(position,1.)).xyz;'));
  let f=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vBind,vBN;${hr?'varying vec4 vTn;varying vec2 vH;':''}uniform vec4 uL0,uL1,uL2;uniform float uIn,uSunK;uniform mat4 uLI;float gSkin=0.,gR=.8;${NOI}
    vec2 amb(vec3 d){vec3 s=d*d;bvec3 g=lessThan(d,vec3(0.));vec2 o;o.x=s.x*(g.x?uL0.y:uL0.x)+s.y*(g.y?uL0.w:uL0.z)+s.z*(g.z?uL1.y:uL1.x);o.y=s.x*(g.x?uL1.w:uL1.z)+s.y*(g.y?uL2.y:uL2.x)+s.z*(g.z?uL2.w:uL2.z);o.y*=1.+2.3*(1.-min(1.,uL0.z));float h=.5*d.y+.5;return mix(vec2(h,1.-h),o,uIn);}`);
  const R=(a,b)=>{if(!f.includes(a))throw Error('hero: '+a);f=f.replace(a,b)};
  if(kind==='body')R('#include <map_fragment>',`#include <map_fragment>
    {vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=(mx-mn)/(mx+.002);gSkin=smoothstep(.35,.55,sa)*smoothstep(.04,.1,mx);
    c*=1.-(1.-gSkin)*.10*smoothstep(.20,.10,vBind.y)*step(.09,vBind.y);diffuseColor.rgb=c;}`);
  if(kind==='cap')R('#include <map_fragment>','diffuseColor.rgb=vec3(.0085,.0066,.0055)*(.7+.6*h2(floor(vBind.xy*900.)));');
  if(kind==='head')R('#include <map_fragment>',`#include <map_fragment>
    {vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));gSkin=smoothstep(.28,.45,(mx-mn)/(mx+.002))*smoothstep(.03,.1,mx);}`);
  if(hr){R('#include <map_fragment>',`vec4 hx=texture2D(map,vMapUv);if(hx.r<.42)discard;float lay=clamp(vTn.w,0.,1.1);
    {vec3 c=mix(vec3(.0068,.0053,.0046),vec3(.0155,.0115,.0092),hx.g*.8+.2*fract(vH.x*7.3));c*=mix(.35,1.5,smoothstep(.2,.85,hx.g));c*=mix(.38,1.,lay)*mix(.5,1.,smoothstep(0.,.3,vH.y));diffuseColor.rgb=c;}`);
    R('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;');R('#include <roughnessmap_fragment>','float roughnessFactor=.78;')}
  if(o.normalMap){R('#include <roughnessmap_fragment>','float roughnessFactor=texture2D(normalMap,vNormalMapUv).z;');R('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mt=texture2D(normalMap,vNormalMapUv).xyz;vec3 mapN=vec3(mt.xy*2.-1.,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'));}
  R('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_SHADOWMAP\ndirectLight.color*=uSunK;\n#endif')+`
    vec3 nL=normalize(mat3(uLI)*inverseTransformDirection(normal,viewMatrix));
    #if NUM_HEMI_LIGHTS>0
    {vec2 a=amb(nL);irradiance=ambientLightColor+hemisphereLights[0].skyColor*a.x+hemisphereLights[0].groundColor*a.y;float rf=uIn*(1.-smoothstep(.1,.45,uL0.z));irradiance*=mix(vec3(1.),vec3(1.85,1.66,1.38),rf);}
    #endif${hr?`\n#if NUM_DIR_LIGHTS>0\n{vec3 Ld=directionalLights[0].direction,Hv=normalize(Ld+geometryViewDir),Tt=normalize(vTn.xyz);float sh=(hx.g-.5)*.40+(vH.x-.5)*.10,nl=smoothstep(-.15,.5,dot(normal,Ld));float a1=dot(normalize(Tt+normal*(sh+.06)),Hv),a2=dot(normalize(Tt+normal*(sh-.10)),Hv);float s1=pow(max(0.,1.-a1*a1),70.),s2=pow(max(0.,1.-a2*a2),18.);reflectedLight.directSpecular+=directLight.color*nl*lay*(s1*.012+s2*vec3(.0098,.0075,.0060))*(2.*hx.g*hx.g+.1)*(1.-.75*smoothstep(.55,1.,vH.y));}\n#endif`:''}`);
  {const lm=T.ShaderChunk.lights_fragment_maps;R('#include <lights_fragment_maps>',lm+'\n{vec3 rl=normalize(mat3(uLI)*inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix));vec2 a=amb(rl);radiance*=mix(1.,min(1.,a.x+a.y*.8),uIn);iblIrradiance*=mix(1.,min(1.,a.x+a.y*.8),uIn);}')}
  R('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS>0
    {vec3 Ls=directionalLights[0].direction;float nl=dot(normal,Ls);vec3 bl=vec3(.55,.15,.07)*max(0.,.28-abs(nl-.02))*1.5;reflectedLight.directDiffuse+=gSkin*bl*directionalLights[0].color*diffuseColor.rgb*.22*uSunK;}
    #endif
    ${kind==='body'?'{float ndv=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=1.+(1.-gSkin)*.35*pow(1.-ndv,3.);}':''}`);
  s.fragmentShader=f};m.customProgramCacheKey=()=>'hero'+kind;return m}
const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dep.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SK).replace('#include <begin_vertex>','vBind=position;vBN=normal;vec3 transformed=(skin()*vec4(position,1.)).xyz;')};dep.customProgramCacheKey=()=>'herodep';
function geo(e){const C=(c,r)=>new c(bin,r[0],r[1]),g=new T.BufferGeometry(),n8=C(Int8Array,e.n);g.setAttribute('position',new T.BufferAttribute(C(Float32Array,e.p),3));g.setAttribute('normal',new T.BufferAttribute(n8,4,true));g.setAttribute('uv',new T.BufferAttribute(C(Float32Array,e.uv),2));g.setAttribute('aSkin',new T.BufferAttribute(C(Uint8Array,e.j),4));g.setAttribute('aSkinW',new T.BufferAttribute(C(Uint8Array,e.w),4,true));g.setIndex(new T.BufferAttribute(C(Uint32Array,e.i),1));return g}
function hairGeo(e){const C=(c,r)=>new c(bin,r[0],r[1]),g=new T.BufferGeometry(),n=C(Int8Array,e.n),q=C(Uint16Array,e.p),N=e.n_*e.m,p=new Float32Array(N*3);for(let i=0;i<N;i++)for(let k=0;k<3;k++)p[i*3+k]=e.b0[k]+q[i*4+k]/65535*e.b1[k];const I=new Uint32Array(e.n_*e.per);for(let i=0,o=0;i<e.n_;i++)for(const x of e.ix)I[o++]=i*e.m+x;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,4,true));g.setAttribute('aN',new T.BufferAttribute(n,4,true));g.setAttribute('aTn',new T.BufferAttribute(C(Int8Array,e.t),4,true));g.setAttribute('uv',new T.BufferAttribute(C(Uint16Array,e.uv),2,true));g.setIndex(new T.BufferAttribute(I,1));
  // lighter weaves of the same locks: every second row, and for Low only the two edges of each lock with a row in four
  const rows=e.m/3,W=(step,cols)=>{const k=[];for(let r=0;r<rows-1;r+=step){const a=r*3,b=Math.min(rows-1,r+step)*3;for(let c=0;c<2;c+=cols)k.push(a+c,b+c,a+c+cols,a+c+cols,b+c,b+c+cols)}const J=new Uint32Array(e.n_*k.length);for(let i=0,o=0;i<e.n_;i++)for(const x of k)J[o++]=i*e.m+x;return{a:new T.BufferAttribute(J,1),per:k.length}};g.weave=[W(4,2),W(2,1),{a:g.index,per:e.per}];return g}
const q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),ONE=new T.Vector3(1,1,1),M=new T.Matrix4(),MI=new T.Matrix4(),Z=new T.Vector3(0,0,1);
export class Hero{
  constructor(g,o={}){this.g=g;const n=this.n=D.bones.length,S=D.skel,P=D.par;
    this.w=[];this.inv=[];for(let i=0;i<n;i++){const s=S[i],m=new T.Matrix4().compose(new T.Vector3(s[0],s[1],s[2]),new T.Quaternion(s[3],s[4],s[5],s[6]),ONE);this.w.push(P[i]<0?m:this.w[P[i]].clone().multiply(m));this.inv.push(this.w[i].clone().invert())}
    this.rq=S.map(s=>new T.Quaternion(s[3],s[4],s[5],s[6]));this.rp=S.map(s=>new T.Vector3(s[0],s[1],s[2]));this.Q=S.map(()=>new T.Quaternion());this.X=S.map(()=>new T.Vector3());
    this.data=new Float32Array(n*12);const t=this.tex=new T.DataTexture(this.data,n*3,1,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;U.uB.value=t;
    const ns=new T.Vector2(1,-1),add=(geo,m,cast=true)=>{const e=new T.Mesh(geo,m);e.frustumCulled=false;e.castShadow=cast;e.receiveShadow=true;e.customDepthMaterial=dep;e.name='hero';g.add(e);return e};
    this.parts=[add(geo(D.body),mat('body',{map:tx.hero_body,normalMap:tx.hero_body_n,normalScale:ns,side:T.DoubleSide})),add(geo(D.head),mat('head',{map:tx.hero_head,normalMap:tx.hero_head_n,normalScale:ns})),add(geo(D.kit),mat('kit',{map:tx.hero_kit,normalMap:tx.hero_kit_n,normalScale:ns,side:T.DoubleSide})),add(geo(D.cap),mat('cap',{map:tx.hero_head,envMapIntensity:.2}))];
    this.hair=add(hairGeo(D.hair),mat('hair',{map:tx.hero_hair,envMapIntensity:.14,side:T.DoubleSide}),false);
    this.c=D.tie.map(p=>new T.Vector3(...p));this.p=this.c.map(()=>new T.Vector3());this.o=this.c.map(()=>new T.Vector3());this.hv=new T.Vector3();this.hs=new T.Vector3();this.hl=new T.Vector3();
    this.fresh=1;this.acc=0;this.t=0;this.wind=new T.Vector3();this.li=0;g.hero=this}
  quality(q){const g=this.hair.geometry,w=g.weave[Math.min(2,q)];g.setIndex(w.a);g.setDrawRange(0,w.per*Math.round(D.hair.n_*(q?1:.75)))}
  // The body's 24 joints come from people.js already posed; add the fingers, the hanging tie and the eyelids, and hand it all to the shader.
  pose(W,X,dt,m){const{Q,X:P,rq,rp}=this;this.t+=dt;for(let i=0;i<24;i++){Q[i].fromArray(W,i*4);P[i].fromArray(X,i*3)}
    for(let s=0;s<2;s++){const hand=s?18:9,f1=s?19:10,b0=24+s*15;q0.copy(rq[f1]).invert().multiply(q1.copy(Q[hand]).invert()).multiply(Q[f1]);const cu=Math.min(1.5,2*Math.acos(Math.min(1,Math.abs(q0.w))));
      for(let f=0;f<5;f++)for(let j=0;j<3;j++){const i=b0+f*3+j,p=j?i-1:hand;q2.copy(rq[i]);if(f){if(j===0)q2.multiply(q0).multiply(q1.setFromAxisAngle(Z,(.05+.05*f)));else q2.multiply(q1.setFromAxisAngle(Z,(.26+.05*f+cu*.75)))}else if(j)q2.multiply(q1.setFromAxisAngle(Z,(.12+cu*.35)));Q[i].copy(Q[p]).multiply(q2);P[i].copy(rp[i]).applyQuaternion(Q[p]).add(P[p])}}
    this.tie(dt,m);
    // blink now and then
    const u=this.t%4.3,u2=this.t%7.1,bl=Math.max(0,1-Math.abs(u-.12)/.09,1-Math.abs(u2-.1)/.09);for(const k of[0,1]){const i=this.n-2+k;Q[i].copy(Q[5]).multiply(rq[i]);P[i].copy(rp[i]).applyQuaternion(Q[5]).add(P[5]);v0.set(0,-.0095*bl,.0008*bl);P[i].add(v0.applyQuaternion(q1.copy(Q[5]).multiply(q2.setFromRotationMatrix(this.w[5]).invert())))}
    const d=this.data;for(let i=0;i<this.n;i++){M.compose(P[i],Q[i],ONE).multiply(this.inv[i]);const e=M.elements,o=i*12;for(let r=0;r<3;r++)for(let c=0;c<4;c++)d[o+r*4+c]=e[c*4+r]}this.tex.needsUpdate=true}
  // The tie: four points down the shirt front. The first is held by the knot, the rest hang, swing with the walk and the wind, and cannot pass into the chest.
  tie(dt,m){const{Q,X:P,c,p,o}=this,b0=54;MI.copy(m).invert();const pw=q2.setFromRotationMatrix(M.extractRotation(m)).clone();
    const at=(i,out)=>{out.set(0,0,0);const[w,k]=D.tiew[i];for(let j=0;j<4;j++)if(k[j]){v3.copy(c[i]).sub(v2.setFromMatrixPosition(this.w[w[j]])).applyQuaternion(q0.setFromRotationMatrix(this.w[w[j]]).invert()).applyQuaternion(Q[w[j]]).add(P[w[j]]);out.addScaledVector(v3,k[j])}return out};
    const A=c.map((_,i)=>at(i,new T.Vector3()).applyMatrix4(m)),bq=q0.setFromRotationMatrix(this.w[2]).invert().premultiply(Q[2]).clone(),bw=bq.clone().premultiply(pw),nz=new T.Vector3(0,0,1).applyQuaternion(bw),nx=new T.Vector3(1,0,0).applyQuaternion(bw);
    const tp=v1.set(0,1.78,.02).sub(v2.setFromMatrixPosition(this.w[5])).applyQuaternion(q0.setFromRotationMatrix(this.w[5]).invert()).applyQuaternion(Q[5]).add(P[5]).applyMatrix4(m).clone();
    if(this.fresh||A[0].distanceTo(this.pA[0])>1.2){this.fresh=0;A.forEach((a,i)=>{p[i].copy(a);o[i].copy(a)});this.pA=A.map(a=>a.clone());this.hl.copy(tp);this.hv.set(0,0,0);this.hs.set(0,0,0);this.pt=tp.clone()}
    this.acc=Math.min(this.acc+dt,.1);const h=1/90,N=Math.floor(this.acc/h);this.acc-=N*h;const L=i=>c[i].distanceTo(c[i-1]);
    for(let s=1;s<=N;s++){const f=s/N;for(let i=0;i<4;i++){const a=v0.lerpVectors(this.pA[i],A[i],f);if(!i){p[0].copy(a);continue}
        v2.copy(p[i]).sub(o[i]).multiplyScalar(.965);o[i].copy(p[i]);p[i].add(v2);p[i].y-=9.8*h*h;const gust=.55+.45*Math.sin(this.t*3.3+i*.7)+.3*Math.sin(this.t*8.1+i);p[i].addScaledVector(this.wind,Math.max(0,gust)*h*h*(1.+i*.8));p[i].lerp(a,.02);
        v2.copy(p[i]).sub(p[i-1]);p[i].copy(p[i-1]).addScaledVector(v2,L(i)/(v2.length()||1));
        v2.copy(p[i]).sub(a);const z=v2.dot(nz),x=v2.dot(nx);p[i].addScaledVector(nz,z<0?-z:z>.03+.03*i?(.03+.03*i-z)*.6:0);const mx=.05+.03*i;if(Math.abs(x)>mx)p[i].addScaledVector(nx,(Math.sign(x)*mx-x)*.5)}
      // the ends of the hair lag behind the head a little
      v2.lerpVectors(this.pt,tp,f).sub(this.hl);this.hl.add(v2);v3.copy(v2).divideScalar(-h).multiplyScalar(.0011).addScaledVector(this.wind,.0009*(1+.5*Math.sin(this.t*4.)));v3.clampLength(0,.012);v3.sub(this.hv).multiplyScalar(170);v3.addScaledVector(this.hs,-15);this.hs.addScaledVector(v3,h);this.hv.addScaledVector(this.hs,h)}
    if(N){this.pA=A;this.pt=tp}
    U.uHt.value=this.t;v3.copy(this.hv).applyQuaternion(q1.copy(pw).invert()).applyQuaternion(q1.copy(Q[5]).invert()).applyQuaternion(q1.setFromRotationMatrix(this.w[5]));U.uHv.value.copy(v3).clampLength(0,.014);
    // hand over in the body's own space: drawn from where the knot is now, so that a late step never lifts the tie off it
    const d=v0.copy(A[0]).sub(p[0]).clone(),l=p.map((q,i)=>{const u=q.clone().add(d);v2.copy(u).sub(A[i]);if(v2.length()>.24)u.copy(A[i]);else{const z=v2.dot(nz);if(z<0)u.addScaledVector(nz,-z)}return u.applyMatrix4(MI)});
    for(let i=0;i<3;i++){const r=v1.copy(c[i+1]).sub(c[i]).applyQuaternion(bq).normalize();v2.copy(l[i+1]).sub(l[i]).normalize();Q[b0+i].setFromUnitVectors(r,v2).multiply(bq);P[b0+i].copy(l[i])}}
  // the same baked daylight the walls use, picked up where the player stands
  light(dt,x,y,z,campusInv,sunUp){const l=W2L(x,z),r=lightAt(l[0],y-803.6+1.1,-l[1]),k=1-Math.exp(-dt*7);U.uLI.value.copy(campusInv);this.li+=((r?1:0)-this.li)*k;U.uIn.value=this.li;let sk=1;if(r){const f=(v,i)=>{const e=[r[i],r[i+1],r[i+2],r[i+3]];v.set(...v.toArray().map((q,j)=>q+(e[j]+(i===0?.045:0)-q)*k))};f(U.uL0.value,0);f(U.uL1.value,4);f(U.uL2.value,8);sk=T.MathUtils.smoothstep(r[2],.16,.42)}U.uSunK.value+=(sk-U.uSunK.value)*k}
}
