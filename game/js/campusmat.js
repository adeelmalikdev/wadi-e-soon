// How the college is painted and lit: photographed surfaces (Poly Haven, CC0), and a grid of light probes worked out beforehand
// (tools/v4/bakelight.py) that says how much sky and how much sunlit ground each spot sees, so galleries and rooms darken the way real ones do.
import * as T from '../lib/three.module.min.js';
// layers: 0 rough render, 1 painted plaster, 2 worn smooth concrete, 3 weathered concrete, 4 wood, 5 cement
const LN=6,O=[-39.6,-1.05,-13.9],C=[.45,.525,.45],N=[118,18,157];
let vol=null;const bmp=async u=>createImageBitmap(await(await fetch(u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
const pixels=(b,w=b.width,h=b.height,sy=0,sh=b.height)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,sy,b.width,sh,0,0,w,h);return g.getImageData(0,0,w,h).data};
export const CU={uCam:{value:null},uCamN:{value:null},uP0:{value:null},uP1:{value:null},uP2:{value:null},uCI:{value:new T.Matrix4()},uWet2:{value:0}};
export async function loadCampus(size){const[a,b,l]=await Promise.all(['data/camp.jpg','data/campn.jpg','data/light.png'].map(bmp));
  const arr=b=>{const d=new Uint8Array(size*size*4*LN),w=b.width;for(let i=0;i<LN;i++)d.set(pixels(b,size,size,i*w,w),i*size*size*4);b.close();const t=new T.DataArrayTexture(d,size,size,LN);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=size>512?8:4;t.needsUpdate=true;return t};
  CU.uCam.value=arr(a);CU.uCamN.value=arr(b);
  const s=pixels(l),W=l.width,[nx,ny,nz]=N,v=vol=[0,1,2].map(()=>new Uint8Array(nx*2*ny*nz*4));l.close();
  for(let k=0;k<2;k++)for(let y=0;y<ny;y++)for(let c=0;c<4;c++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const i=((y*nz+z)*W+(k*4+c)*nx+x)*4,o=(z*ny*nx*2+y*nx*2+k*nx+x)*4;for(let e=0;e<3;e++){const h=c*3+e;v[h>>2][o+(h&3)]=s[i+e]}}
  v.forEach((d,i)=>{const t=new T.Data3DTexture(d,nx*2,ny,nz);t.format=T.RGBAFormat;t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;CU['uP'+i].value=t})}
export const inRoom=(x,y,z)=>y>.3&&y<7.2&&x<11.39&&z>-9.98&&(x>2.515&&z<53.98||x>-37.09&&z<-2.515);
// The same probes for one spot, in campus metres [x,y,z]: average share of sky and of sunlit ground around it. 1 and 1 in the open.
export function lightAt(x,y,z){if(!vol)return null;const p=[(x-O[0])/C[0]-.5,(y-O[1])/C[1]-.5,(z-O[2])/C[2]-.5];if(p.some((q,i)=>q<0||q>N[i]-1.01))return null;const f=p.map(Math.floor),t=p.map((q,i)=>q-f[i]),r=new Float32Array(12),k0=inRoom(x,y,z)?N[0]:0;
  for(let k=0;k<8;k++){const e=[k&1,k>>1&1,k>>2],w=e.reduce((s,b,i)=>s*(b?t[i]:1-t[i]),1),o=((f[2]+e[2])*N[1]*N[0]*2+(f[1]+e[1])*N[0]*2+f[0]+e[0]+k0)*4;for(let c=0;c<12;c++)r[c]+=w*(vol[c>>2][o+(c&3)]/255)**2}return r}
const PROBE=`precision highp sampler3D;uniform sampler2DArray uCam,uCamN;uniform sampler3D uP0,uP1,uP2;uniform mat4 uCI;uniform float uWet2;varying vec3 vL;float gR=.9,gM=0.,gIn=0.,gSk=1.,gRm=0.;vec3 gN=vec3(0.,0.,1.);vec4 gP0=vec4(1.),gP1=vec4(1.),gP2=vec4(1.);
  const vec3 PO=vec3(${O.join(',')}),PS=vec3(${N.map((n,i)=>(n*C[i]).toFixed(4)).join(',')});
  void probe(vec3 nl){vec3 at=vL+nl*.08;float rm=at.y>.3&&at.y<7.2&&at.x<11.39&&at.z>-9.98&&(at.x>2.515&&at.z<53.98||at.x>-37.09&&at.z<-2.515)?1.:0.;gRm=rm;vec3 q=(vL+nl*.32-PO)/PS,e=min(q,1.-q)*PS;gIn=smoothstep(.2,2.,min(e.x,e.z))*smoothstep(-.6,.1,e.y);if(gIn>0.){q.x=(clamp(q.x,.5/${N[0]}.,1.-.5/${N[0]}.)+rm)*.5;gP0=texture(uP0,q);gP1=texture(uP1,q);gP2=texture(uP2,q);gP0*=gP0;gP1*=gP1;gP2*=gP2;}}
  vec2 amb(vec3 d){vec3 s=d*d;bvec3 g=lessThan(d,vec3(0.));vec2 o;o.x=s.x*(g.x?gP0.y:gP0.x)+s.y*(g.y?gP0.w:gP0.z)+s.z*(g.z?gP1.y:gP1.x);o.y=s.x*(g.x?gP1.w:gP1.z)+s.y*(g.y?gP2.y:gP2.x)+s.z*(g.z?gP2.w:gP2.z);float h=.5*d.y+.5;o.y*=1.+2.3*(1.-min(1.,gP0.z));o+=gRm*vec2(.065,.07);return mix(vec2(h,1.-h),o,gIn);}
  vec4 cam2(sampler2DArray t,vec2 u,float l,vec2 dx,vec2 dy){return textureGrad(t,vec3(u,l),dx,dy);}`;
// with shadows switched off (Low), the baked share of sky overhead keeps the sun out from under the roofs
const SUN=()=>T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_SHADOWMAP\ndirectLight.color*=mix(1.,smoothstep(.16,.42,gP0.z),gIn);\n#endif');
// what the surface is, from its style number: paint decides the hue, the photograph everything finer
const PAINT=`bool cp=st==0.||st>=16.&&st<19.||st>19.5&&st<22.5;if(cp){vec2 dx=dFdx(vW2),dy=dFdy(vW2);bool up=vM.y>.5;float l,sc,k,nk,rr,rv=1.;vec2 q=w;
    if(st==16.){l=0.;sc=.62;k=.30;nk=.8;rr=.95;if(!wall){l=5.;sc=.5;}}
    else if(st==17.){if(up){l=2.;sc=.36;k=.85;nk=1.1;rr=.80;}else{l=1.;sc=.45;k=.32;nk=.55;rr=.92;}}
    else if(st==18.){l=3.;sc=.30;k=.62;nk=1.2;rr=1.25;}
    else if(st==20.){l=5.;sc=.42;k=1.;nk=1.6;rr=1.1;}
    else if(st==22.){l=4.;sc=.9;k=.9;nk=.8;rr=.72;q=w.yx;}
    else{l=5.;sc=.6;k=.18;nk=.35;rr=.62;}
    vec2 q2=mat2(.80,.60,-.60,.80)*q*.63+7.3;mat2 M=mat2(.80,.60,-.60,.80);vec2 gx=q==w?dx:dx.yx,gy=q==w?dy:dy.yx;
    // two turned copies of the photograph hide its repeat; only the narrow seam between them pays for both
    float b=st==22.?0.:smoothstep(.45,.55,n.g);vec3 c1=vec3(0.),m1=vec3(0.,0.,rr);
    #ifdef CAMPUS_FINE
    vec2 t1=vec2(0.);float ro=0.;
    if(b<1.){vec2 ax=gx*sc,ay=gy*sc;vec3 c=cam2(uCam,q*sc,l,ax,ay).rgb;m1=cam2(uCamN,q*sc,l,ax,ay).rgb;c1+=c*(1.-b);vec2 t=m1.xy*2.-1.;t1+=(st==22.?t.yx:t)*(1.-b);ro+=m1.z*(1.-b);}
    if(b>0.){vec2 ax=M*gx*.63*sc,ay=M*gy*.63*sc;vec3 c=cam2(uCam,q2*sc,l,ax,ay).rgb;m1=cam2(uCamN,q2*sc,l,ax,ay).rgb;c1+=c*b;t1+=transpose(M)*(m1.xy*2.-1.)*b;ro+=m1.z*b;}
    gN=vec3(t1*nk,1.);gR=clamp(ro*rr,.06,1.);
    #else
    c1=texture(uCam,vec3(q*sc,l)).rgb;
    #endif
    c1=c1*c1*4.;
    float gy1=dot(c1,vec3(.333));base*=mix(vec3(1.),mix(vec3(gy1),c1,st==22.?.6:.45),k);
    float big=n.r*.6+n.b*.4;base*=.93+.14*big;                                                       // no two metres of wall quite alike
    if(st==16.&&wall){float run=texture2D(uNoise,vec2(w.x*.23+.31,w.y*.013)).a;base*=1.-.13*smoothstep(.52,.86,run)*smoothstep(.35,.7,n.b);     // rain runs, faint and uneven
      float sp=smoothstep(.75,.0,w.y+(n2.g-.5)*.5+n.g*.35);base=mix(base,base*vec3(.80,.72,.62),sp*step(-.2,w.y)*.55);            // dust thrown up at the foot
      float ch=smoothstep(.80,.815,n.r*.50+n2.r*.36+.13*exp(-max(w.y,0.)*2.));base=mix(base,mix(vec3(dot(base,vec3(.333))),vec3(.55,.52,.48),.4)*c1,ch*.45*nr);gR=mix(gR,.97,ch);}
    else if(st==17.&&wall){base=mix(base,base*vec3(.90,.86,.80),smoothstep(.9,.1,fract((w.y-.55)/3.45)*3.45+(n2.g-.5)*.4)*.5);base*=1.-.10*smoothstep(.62,.9,n2.b*.5+n.a*.5)*step(fract((w.y-.55)/3.45)*3.45,1.6);}
    else if(st==17.&&up){float d=smoothstep(.45,.75,n.a*.6+n2.r*.4);base=mix(base,base*vec3(.86,.82,.76),d*.4);gR=mix(gR,.85,d*.6);}
    else if(st==18.){vec2 j=1.5-abs(fract(w/3.)-.5)*3.,e=max(fwidth(w)*.8,.012),g=1.-smoothstep(e*.6,e*1.6,j);float jt=max(g.x*(1.-smoothstep(.02,.16,e.x)),g.y*(1.-smoothstep(.02,.16,e.y)));base*=1.-.45*jt;base*=.92+.14*h1(floor(w/3.))*(1.-smoothstep(.3,1.2,px));
      vec2 cw=w*.42+(vec2(n2.r,n2.g)-.5)*.35;float cr=abs(texture2D(uNoise,cw*.19).b-.5);cr=(1.-smoothstep(.0015,.006,cr))*smoothstep(.52,.62,texture2D(uNoise,w*.031).r)*nr;base*=1.-.55*cr;          // hairline cracks
      float du=smoothstep(.42,.72,n.b*.65+n2.a*.35);base=mix(base,base*vec3(.86,.78,.66),du*.6);gR=mix(gR,.95,du*.5);}
    else if(st==20.&&wall){float f=fract(w.y/.4)*.4,e=max(px,.012);base*=.88+.22*h1(vec2(floor(w.y/.4),floor(w.x/2.4)+sd));base*=1.-.55*(1.-smoothstep(e,e*2.5,min(f,.4-f)))*(1.-smoothstep(.08,.3,px));float run=texture2D(uNoise,vec2(w.x*.37,w.y*.03)).a;base*=1.-.16*smoothstep(.5,.85,run)*smoothstep(.3,.7,n.b);}
    else if(st==21.||st==0.){base*=1.-.10*smoothstep(.6,.85,n2.b*.5+n2.r*.5)*nr;}
    float wt=uWet2*(up?1.:.25);if(wt>.01){vec3 nl=up?vec3(0.,1.,0.):vec3(0.);probe(nl);float op=smoothstep(.55,.85,amb(vec3(0.,1.,0.)).x);wt*=op;float pu=up?smoothstep(.48,.62,n.r*.6+n.g*.4):0.;base*=1.-.42*wt;gR=mix(gR,mix(.42,.05,pu),wt);gN.xy*=1.-.9*pu*wt;}
  }`;
export function campusPatch(s,std){Object.assign(s.uniforms,CU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uCI;varying vec3 vL;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvL=(uCI*modelMatrix*p).xyz;}');
  let f=(std?'#define CAMPUS_FINE\n':'')+s.fragmentShader;const R=(a,b)=>{if(!f.includes(a))throw Error('campus paint: '+a.slice(0,40));f=f.replace(a,b)};
  R('#include <common>','#include <common>\n'+PROBE.replace('precision highp sampler3D;','precision highp sampler3D;precision highp sampler2DArray;'));
  R('if(ms){',PAINT+'\nif(ms&&!cp){');R('if(st==21.)base*=','if(st==21.&&!cp)base*=');
  // lamps after dark still come from the style; daylight comes from the probes
  R("if(st==19.)","if(cp&&st==17.)glow=base*vec3(1.,.70,.40)*.20*uNight;if(st==19.)");
  R('{float bd=length(vViewPosition);',`{vec3 N_=normal,p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 u1=dFdx(vW2),u2=dFdy(vW2);vec3 a_=cross(p2,N_),b_=cross(N_,p1),t_=a_*u1.x+b_*u2.x,c_=a_*u1.y+b_*u2.y;float m_=max(dot(t_,t_),dot(c_,c_));if(m_>1e-16&&gN.xy!=vec2(0.)){m_=inversesqrt(m_);float fd=1.-smoothstep(25.,60.,length(vViewPosition));normal=normalize(t_*m_*gN.x*fd+c_*m_*gN.y*fd+N_*gN.z);}}
  vec3 nL=normalize(mat3(uCI)*inverseTransformDirection(normal,viewMatrix));probe(normalize(mat3(uCI)*inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix)));
  {float bd=length(vViewPosition);`);
  R('#include <lights_fragment_begin>',SUN()+`
  #if NUM_HEMI_LIGHTS>0
  {vec2 a=amb(nL);irradiance=ambientLightColor+hemisphereLights[0].skyColor*a.x+hemisphereLights[0].groundColor*a.y;}
  #endif`);
  if(std){R('#include <roughnessmap_fragment>','float roughnessFactor=gR;');R('#include <metalnessmap_fragment>','float metalnessFactor=gM;');
    const lm=T.ShaderChunk.lights_fragment_maps,k=/iblIrradiance\s*\+=\s*getIBLIrradiance\(\s*geometryNormal\s*\)[^;]*;/;if(!k.test(lm))throw Error('campus paint: ibl');
    R('#include <lights_fragment_maps>',lm.replace(k,'')+`\n{vec3 rl=normalize(mat3(uCI)*inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix));vec2 a=amb(rl);radiance*=min(1.,a.x+a.y*.8);}`)}
  s.fragmentShader=f}
// only the daylight, for things with their own picture (signs, tiles, packets)
export function lightOnly(m){m.customProgramCacheKey=()=>'campuslight';m.onBeforeCompile=s=>{Object.assign(s.uniforms,CU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uCI;varying vec3 vL;').replace('#include <project_vertex>','#include <project_vertex>\nvL=(uCI*modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+PROBE.replace('uniform sampler2DArray uCam,uCamN;','').replace(/vec4 cam2.*\n?/,'')).replace('#include <lights_fragment_begin>',`vec3 nL=normalize(mat3(uCI)*inverseTransformDirection(normal,viewMatrix));probe(nL);
`+SUN()+`
  #if NUM_HEMI_LIGHTS>0
  {vec2 a=amb(nL);irradiance=ambientLightColor+hemisphereLights[0].skyColor*a.x+hemisphereLights[0].groundColor*a.y;}
  #endif`)};return m}
