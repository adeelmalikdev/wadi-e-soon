// Shared rendering: soft shadows, ambient occlusion, light shafts, bloom, tone mapping and the lake mirror.
import * as T from '../lib/three.module.min.js';
const SC=T.ShaderChunk;
// Haze grows with distance. Everything is drawn in linear light and tone mapped once, at the end.
SC.fog_fragment=`#ifdef USE_FOG\n float fogFactor=1.-exp(-fogDensity*vFogDepth);\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif`;
// A 16-point Poisson disk, turned by a different angle at every pixel.
const DISK=[[-.942,-.399],[.946,-.769],[-.094,-.929],[.345,.294],[-.916,.458],[-.815,-.879],[-.382,.277],[.975,.756],[.443,-.975],[.537,-.474],[-.265,-.418],[.792,.191],[-.242,.997],[-.814,.914],[.2,.786],[.143,-.141]].map(p=>`vec2(${p[0].toFixed(3)},${p[1].toFixed(3)})`).join(',');
/* Soft shadows: look for what is blocking the sun, then widen the blur the further away the blocker is,
   so a wall is crisp at its foot and a minaret's shadow melts at the far end. */
SC.shadowmap_pars_fragment=(()=>{const s=SC.shadowmap_pars_fragment,a=s.indexOf('float getShadow('),b=s.indexOf('vec2 cubeToUV');const end=b>0?s.lastIndexOf('#',b)>s.lastIndexOf('}',b)?s.lastIndexOf('}',b)+1:b:s.lastIndexOf('#endif');
  return s.slice(0,a)+`
	const vec2 PD[16]=vec2[16](${DISK});
	float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		shadowCoord.xyz/=shadowCoord.w;shadowCoord.z+=shadowBias;vec2 e=abs(shadowCoord.xy-.5);float edge=max(e.x,e.y);if(edge>=.5||shadowCoord.z>1.)return 1.;
		float an=ign(gl_FragCoord.xy)*6.2831853,ca=cos(an),sa=sin(an),tx=1./shadowMapSize.x;mat2 rot=mat2(ca,sa,-sa,ca);
		float zb=0.,nb=0.;for(int i=0;i<SH_FIND;i++){float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+(i==0?vec2(0.):rot*PD[i])*tx*6.));if(d<shadowCoord.z){zb+=d;nb+=1.;}}
		if(nb<.5)return 1.;
		float w=clamp((shadowCoord.z-zb/nb)*shadowRadius,tx*.9,tx*13.),s=0.;
		for(int i=0;i<SH_TAPS;i++)s+=step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+rot*PD[i]*w)));
		s/=float(SH_TAPS);return mix(1.,mix(s,1.,smoothstep(.42,.5,edge)),shadowIntensity);
	}
	`+s.slice(end)})();
// Fewer shadow samples on slower settings; fixed when the game loads.
export function shadowTaps(q){SC.shadowmap_pars_fragment=SC.shadowmap_pars_fragment.replace(/SH_FIND/g,[4,6,10,14][q]).replace(/SH_TAPS/g,[6,10,16,24][q])}
// Metal, glass and cloth take their mirror-like light from the sky map, and most of their soft light from the sky/ground pair below.
SC.lights_fragment_maps=SC.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','iblIrradiance += getIBLIrradiance( geometryNormal )*.3;');

/* Colour grading: one film look per part of the day, blended by the clock, with its own look for rain.
   hour, exposure, shadow lift (r,g,b), highlight tint (r,g,b), saturation, contrast, dark-area boost, vignette */
const LOOK=[
  [0,   1.22, .0022,.0066,.0125,  .93,1.0,1.05,  .86,.14,1.25,.40],  // night: blue, but faces and signs still read
  [4.9, 1.20, .0035,.0065,.0125,  .95,.99,1.08,  .86,.10,1.40,.40],
  [6.6, 1.12, .0110,.0085,.0100,  1.07,.985,.93, .96,.10,.80,.36],   // dawn: rose and pale gold over cool shadows
  [8.4, 1.06, .0090,.0072,.0055,  1.05,1.00,.92, 1.00,.15,.45,.32],
  [12,  1.03, .0085,.0068,.0045,  1.035,1.0,.93, .98,.20,.35,.30],   // noon: dry, bright, a little dusty
  [15.4,1.05, .0095,.0070,.0045,  1.06,1.0,.90, 1.02,.18,.45,.32],
  [17.4,1.14, .0085,.0055,.0055,  1.12,.985,.85, 1.07,.20,.85,.38],  // sunset: amber light, plum shadows
  [18.6,1.20, .0070,.0065,.0110,  1.00,.98,1.02, .94,.10,1.30,.40],
  [19.6,1.22, .0022,.0066,.0125,  .93,1.0,1.05,  .86,.14,1.25,.40],
  [24,  1.22, .0022,.0066,.0125,  .93,1.0,1.05,  .86,.14,1.25,.40]];
const WET=[0,1.02,.0050,.0072,.0080,.965,1.0,1.02,.80,.17,.55,.36];    // rain: cool, washed, brick and cloth keep their colour
const lk=[];
function look(t,rain,night){let i=0;while(LOOK[i+1][0]<t)i++;const a=LOOK[i],b=LOOK[i+1],f=(t-a[0])/(b[0]-a[0]),w=rain*(1-.75*night);for(let k=1;k<a.length;k++){const v=a[k]+(b[k]-a[k])*f;lk[k]=v+(WET[k]-v)*w}return lk}

const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));return g};
// A broken pixel (not a number, or infinite) must never reach the glow, which would spread it over the screen.
const BAD='bool bad(vec3 c){uvec3 e=floatBitsToUint(c)&0x7f800000u;return e.x==0x7f800000u||e.y==0x7f800000u||e.z==0x7f800000u;}';
const HF={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false};
export class Post{
  constructor(R,noiseT){this.R=R;this.q=quad();this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new T.Scene();this.m=new T.Mesh(this.q);this.m.frustumCulled=false;this.sc.add(this.m);this.lv=1;
    const V2=()=>({value:new T.Vector2()}),Tx=()=>({value:null});
    this.uL={tD:Tx(),tS:Tx(),uN:{value:noiseT},uP:{value:new T.Vector4()},uPx:V2(),uCW:{value:new T.Matrix4()},uSM:{value:new T.Matrix4()},uSun:{value:new T.Vector3()},uSS:{value:new T.Vector3()},uCam:{value:new T.Vector3()},uV:{value:new T.Vector4()},uT:{value:0},uAO:{value:1},uM:{value:new T.Vector4()},uMf:Tx(),uMr:{value:new T.Vector4()}};
    const DEP=`uniform sampler2D tD;uniform vec4 uP;float lin(vec2 u){float z=texture2D(tD,u).r;return uP.z/(uP.w-z);}vec3 vpos(vec2 u,float d){return vec3((u*2.-1.)*uP.xy*d,-d);}`;
    this.low=n=>new T.ShaderMaterial({uniforms:this.uL,defines:{AO_N:n[0],VS_N:n[1],SH_N:n[2],MI_N:n[3]},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`#include <packing>
      varying vec2 u;${DEP}uniform sampler2D tS,uN;uniform vec2 uPx;uniform mat4 uCW,uSM;uniform vec3 uSun,uSS,uCam;uniform vec4 uV;uniform float uT,uAO;uniform vec4 uM,uMr;uniform sampler2D uMf;
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){vec2 u=u+.5*uPx;float d=lin(u);vec3 p=vpos(u,d);float r=ign(gl_FragCoord.xy),ao=1.;
        if(d<220.&&uAO>0.){ // ambient occlusion from the depth picture
          float dl=lin(u-vec2(uPx.x,0.)),dr=lin(u+vec2(uPx.x,0.)),db=lin(u-vec2(0.,uPx.y)),dt=lin(u+vec2(0.,uPx.y));
          vec3 dx=abs(dl-d)<abs(dr-d)?p-vpos(u-vec2(uPx.x,0.),dl):vpos(u+vec2(uPx.x,0.),dr)-p,dy=abs(db-d)<abs(dt-d)?p-vpos(u-vec2(0.,uPx.y),db):vpos(u+vec2(0.,uPx.y),dt)-p;vec3 n=normalize(cross(dx,dy));
          float R=.75+d*.018,sr=R/(d*2.);vec2 as=vec2(sr/uP.x,sr/uP.y);float o=0.;
          for(int i=0;i<AO_N;i++){float f=(float(i)+r)/float(AO_N),a=(float(i)+r)*2.39996;vec2 q=u+vec2(cos(a),sin(a))*as*sqrt(f);vec3 v=vpos(q,lin(q))-p;float vv=dot(v,v);o+=max(0.,dot(v,n)-.012*d-.015)/(vv+.05)*max(0.,1.-vv/(R*R*1.6))*R;}
          ao=mix(max(0.,1.-o*2.1/float(AO_N)),1.,smoothstep(110.,220.,d));}
        // light shafts: walk along the view ray and ask the shadow map whether each speck of dust is in the sun
        vec3 rd=normalize((uCW*vec4(normalize(p),0.)).xyz);float PL=length(p),L=min(PL,uV.y),v=0.;
        #if VS_N>0
        if(uV.x>0.){float st=L/float(VS_N),li=0.;for(int i=0;i<VS_N;i++){float t=(float(i)+r)*st;vec3 w=uCam+rd*t;vec4 sc=uSM*vec4(w,1.);float lit=1.;vec2 e=abs(sc.xy-.5);if(max(e.x,e.y)<.49&&sc.z<1.)lit=step(sc.z-.0015,unpackRGBAToDepth(texture2D(tS,sc.xy)));
            float tb=texture2D(uN,w.xz*.013+vec2(uT*.006,w.y*.02)).a;li+=lit;v+=lit*(.3+1.4*tb*tb*(1.+uV.z)+.35*uV.z*smoothstep(.35,.7,tb))*exp(-max(0.,w.y-uV.w)*.035);}li/=float(VS_N);v*=st/uV.y*(.22+1.05*li*li);}
        #endif
        // and long shafts over ridges and roofs, from the open sky around the sun
        float g=0.;
        #if SH_N>0
        if(uSS.z>0.){vec2 s=(uSS.xy-u)/float(SH_N)*.85;vec2 q=u+s*r;for(int i=0;i<SH_N;i++){float k=step(.99999,texture2D(tD,clamp(q,0.,1.)).r);g+=k*exp(-dot(q-uSS.xy,q-uSS.xy)*5.);q+=s;}g/=float(SH_N);g=g*(.35+g*1.5)*uSS.z;}
        #endif
        // morning mist: a thin slab of torn, drifting vapour lying on the water, thickest away from the bank
        float mi=0.;
        #if MI_N>0
        if(uM.z>0.){float ry=abs(rd.y)<1e-4?1e-4:rd.y,ta=(uM.x-.3-uCam.y)/ry,tb=(uM.x+uM.y-uCam.y)/ry,t0=max(0.,min(ta,tb)),t1=min(max(ta,tb),min(PL,1500.));
          if(t1>t0){float od=0.;for(int i=0;i<MI_N;i++){float f=(float(i)+r)/float(MI_N),t=t0+(t1-t0)*f*f;vec3 w=uCam+rd*t;float h=(w.y-uM.x)/uM.y;vec2 wd=vec2(uT*.35,uT*.12);
            vec4 n1=texture2D(uN,(w.xz+wd)*.0042+h*.05),n2=texture2D(uN,(w.xz-wd*1.7)*.021+n1.rg*.25+vec2(0.,h*.35));float in_=smoothstep(.0,.22,texture2D(uMf,(w.xz+(n1.rg-.5)*46.-uMr.xy)*uMr.zw).z);
            float top=.25+.95*n1.a;od+=in_*max(0.,2.6*n2.a*n1.r-.38)*smoothstep(top,top*.25,h)*f*2.;}mi=1.-exp(-od*(t1-t0)/float(MI_N)*uM.z);}}
        #endif
        gl_FragColor=vec4(ao,v*uV.x+g,mi,min(d,60000.));}`});
    this.blur=new T.ShaderMaterial({uniforms:{t:Tx(),px:V2()},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,u);vec3 s=vec3(0.);float w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 q=texture2D(t,u+(vec2(x,y)+.5)*px);float k=1./(.02+abs(q.a-c.a)/(c.a*.06+.05));k=min(k,1.);s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}`});
    this.down=new T.ShaderMaterial({uniforms:{t:Tx(),px:V2(),th:{value:0}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float th;${BAD}vec3 g(vec2 o){vec3 c=texture2D(t,u+o*px).rgb;if(bad(c))return vec3(0.);c=min(c,vec3(30.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/(l+.001);c/=1.+l*.12;}return c;}
      void main(){vec3 c=g(vec2(0.))*4.+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*2.+g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.));gl_FragColor=vec4(c/16.,1.);}`});
    this.uF={tC:Tx(),tL:Tx(),b0:Tx(),b1:Tx(),b2:Tx(),b3:Tx(),uSC:{value:new T.Color()},uB:{value:.5},uOn:{value:new T.Vector2(1,1)},uH:{value:new T.Color()},uE:{value:1.02},uW:{value:0},uPx:V2(),uG0:{value:new T.Vector4()},uG1:{value:new T.Vector4()},uG2:{value:new T.Vector4()}};
    this.fin=new T.ShaderMaterial({uniforms:this.uF,vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 u;uniform sampler2D tC,tL,b0,b1,b2,b3;uniform vec3 uSC,uH;uniform float uB,uE,uW;uniform vec2 uOn,uPx;uniform vec4 uG0,uG1,uG2;${BAD}
      vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*(c*uE/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(B*c,0.,1.);}
      vec3 up(sampler2D t,float k){vec2 p=uPx*k;return (texture2D(t,u+vec2(p.x,p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u-p).rgb)*.25;}
      void main(){vec3 c=texture2D(tC,u).rgb;if(bad(c)){vec3 s=vec3(0.);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec3 q=texture2D(tC,u+vec2(x,y)*uPx*1.5).rgb;if(!bad(q)){s+=q;w+=1.;}}c=w>0.?s/w:vec3(0.);}vec4 l=vec4(1.,0.,0.,1.);if(uOn.x>.5){l=texture2D(tL,u);if(bad(l.rgb))l=vec4(1.,0.,0.,1.);float y=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(l.r),vec3(1.),.06+.1*vec3(1.,.55,.3)*(1.-l.r)),vec3(1.),smoothstep(.5,2.2,y)*.5);c=mix(c,uH*(1.+.5*l.b),l.b*uW);c+=uSC*l.g;}
        if(uOn.y>.5)c+=(up(b0,2.)*.3+up(b1,4.)*.28+up(b2,8.)*.24+up(b3,16.)*.18)*uB;
        c=aces(c);float y=dot(c,vec3(.2126,.7152,.0722));
        c*=1.+uG0.w*exp(-y*16.);y=dot(c,vec3(.2126,.7152,.0722));                   // open up the dark areas
        c=mix(vec3(y),c,uG1.w);c=mix(c,c*c*(3.-2.*c),uG2.x);                        // saturation, then a soft S-curve
        c*=mix(vec3(1.),uG1.rgb,smoothstep(.02,.6,y));c+=uG0.rgb*(1.-smoothstep(0.,.55,y));   // tint the light, lift and tint the shade
        vec2 v=u-.5;c*=1.-dot(v,v)*uG2.y;
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;c+=(fract(sin(dot(floor(gl_FragCoord.xy/uG2.w)+uG2.z,vec2(12.9898,78.233)))*43758.5453)-.5)*.014*(1.-.6*c);gl_FragColor=vec4(c,1.);}`});
    this.rt=[];}
  set(level,w,h){for(const t of this.rt)t.dispose();const lv=this.lv=level,D=new T.DepthTexture(w,h,T.UnsignedIntType);D.format=T.DepthFormat;
    const mk=(k,o={})=>{const t=new T.WebGLRenderTarget(Math.max(2,Math.round(w/k)),Math.max(2,Math.round(h/k)),{...HF,...o});this.rt.push(t);return t};
    this.main=mk(1,{depthBuffer:true,samples:[0,2,4,4][lv],depthTexture:D});this.l0=this.l1=null;this.b=[];if(lv){this.l0=mk(2,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.l1=mk(2)}for(const k of[4,8,16,32])this.b.push(mk(k));
    this.lows||=[null];this.lowM=lv?this.lows[lv]||=this.low(lv>2?[20,26,20,12]:lv>1?[14,18,14,9]:[8,9,7,5]):null;this.w=w;this.h=h}
  pass(m,to){this.m.material=m;this.R.setRenderTarget(to);this.R.render(this.sc,this.cam)}
  render(scene,cam,sky){const R=this.R;{const e=this.open?.(cam.position)??1;this.eye=this.eye&&!window.CAMF?this.eye+(e-this.eye)*(1-Math.exp(-(this.dt||0)*2)):e}R.setRenderTarget(this.main);R.render(scene,cam);const calls=R.info.render.calls,tri=R.info.render.triangles;const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;const F=this.uF;
    if(this.lowM){const U=this.uL,p=cam.projectionMatrix.elements;U.tD.value=this.main.depthTexture;U.uP.value.set(1/p[0],1/p[5],cam.near*cam.far/(cam.far-cam.near),cam.far/(cam.far-cam.near));U.uPx.value.set(1/this.w,1/this.h);U.uCW.value.copy(cam.matrixWorld);U.uCam.value.copy(cam.position);U.uT.value=sky.u.uT.value;
      const sh=sky.sun.shadow,on=!!sh.map&&sky.sun.castShadow;U.tS.value=on?sh.map.texture:null;U.uSM.value.copy(sh.matrix);U.uSun.value.copy(sky.dir);const d=cam.getWorldDirection(new T.Vector3()),c=d.dot(sky.dir),ph=.055+.46*Math.pow(Math.max(0,(1+c)/2),7),dry=1-sky.rain,v=sky.haze*(1+.3*sky.dust*dry);
      U.uV.value.set(on?ph*v:0,sky.r*1.3,sky.dust*dry,sky.floor);const s=new T.Vector3().copy(cam.position).addScaledVector(sky.dir,1e4).project(cam);U.uSS.value.set(s.x*.5+.5,s.y*.5+.5,c>.05&&sky.night<.7?.5*v*Math.min(1,(c-.05)*2.2):0);
      const ml=sky.mist>.01&&sky.mistLake(cam.position);U.uM.value.z=0;F.uW.value=0;if(ml){const a=ml.mesh.material.uniforms;U.uMf.value=a.uFl.value;const q=a.uFr.value;U.uMr.value.set(q.x+ml.cx,q.y+ml.cz,q.z,q.w);U.uM.value.set(ml.l,8,.1*sky.mist,0);F.uW.value=1;
        F.uH.value.copy(sky.u.uH.value).multiplyScalar(.85).add(new T.Color().copy(sky.sun.color).multiplyScalar(sky.sun.intensity*(.03+.1*Math.pow(Math.max(0,c),4))))}
      this.pass(this.lowM,this.l0);this.blur.uniforms.t.value=this.l0.texture;this.blur.uniforms.px.value.set(2/this.w,2/this.h);this.pass(this.blur,this.l1);F.tL.value=this.l1.texture}
    let src=this.main.texture,w=this.w,h=this.h;this.b.forEach((t,i)=>{const D=this.down.uniforms;D.t.value=src;D.px.value.set((i?1:2)/w,(i?1:2)/h);D.th.value=i?0:1.1;this.pass(this.down,t);src=t.texture;w=t.width;h=t.height});
    F.tC.value=this.main.texture;this.b.forEach((t,i)=>F['b'+i].value=t.texture);F.uOn.value.set(this.lowM?1:0,1);F.uPx.value.set(1/this.w,1/this.h);F.uSC.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity*.34);F.uB.value=.55+.5*sky.night;const g=look(sky.t,sky.rain,sky.night);F.uE.value=g[1]*(this.eye||1);F.uG0.value.set(g[2],g[3],g[4],g[10]);F.uG1.value.set(g[5],g[6],g[7],g[8]);F.uG2.value.set(g[9],g[11],Math.floor(sky.u.uT.value*24)%64,Math.max(1,this.h/900));this.pass(this.fin,null);R.shadowMap.autoUpdate=au;R.info.render.calls=calls;R.info.render.triangles=tri}
}
/* Planar reflection: the valley drawn a second time from below the water line, then projected onto the lake. */
export class Mirror{
  constructor(){this.cam=new T.PerspectiveCamera();this.u={uMir:{value:null},uMM:{value:new T.Matrix4()},uMOn:{value:new T.Vector4(0,0,0,0)}};this.fr=new T.Frustum();this.m=new T.Matrix4();this.k=0}
  set(w,h,on){this.rt?.dispose();this.rt=null;this.u.uMOn.value.w=0;if(on){this.rt=new T.WebGLRenderTarget(Math.round(w*.5),Math.round(h*.5),{type:T.HalfFloatType,generateMipmaps:false});this.u.uMir.value=this.rt.texture}}
  update(R,scene,cam,lakes){const U=this.u;U.uMOn.value.w=0;if(!this.rt)return;this.m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.m);let b=null,bd=2600;for(const L of lakes){if(!L.big||cam.position.y<L.l+.15)continue;const d=Math.hypot(Math.max(L.x0-cam.position.x,0,cam.position.x-L.x1),Math.max(L.z0-cam.position.z,0,cam.position.z-L.z1));if(d<bd&&this.fr.intersectsObject(L.mesh)){bd=d;b=L}}
    if(!b||cam.position.y-b.l>900)return;const c=this.cam,y=b.l,d=cam.getWorldDirection(new T.Vector3());c.position.set(cam.position.x,2*y-cam.position.y,cam.position.z);c.up.set(0,1,0);c.lookAt(c.position.x+d.x,c.position.y-d.y,c.position.z+d.z);c.near=cam.near;c.far=cam.far;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    U.uMM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // tilt the near plane onto the water so nothing under the surface shows
    const pl=new T.Plane(new T.Vector3(0,1,0),-(y-.12)).applyMatrix4(c.matrixWorldInverse),C=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),P=c.projectionMatrix,e=P.elements,q=new T.Vector4((Math.sign(C.x)+e[8])/e[0],(Math.sign(C.y)+e[9])/e[5],-1,(1+e[10])/e[14]);C.multiplyScalar(2/C.dot(q));e[2]=C.x;e[6]=C.y;e[10]=C.z+1;e[14]=C.w;c.projectionMatrixInverse.copy(P).invert();
    const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(this.rt);R.render(scene,c);R.setRenderTarget(null);R.shadowMap.autoUpdate=au;U.uMOn.value.set(b.cx,b.cz,0,1)}
}
