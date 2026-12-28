// Sky, sun, moon, haze and lake water, all driven by one time-of-day clock.
import * as T from '../lib/three.module.min.js';
import {G,lerp,clamp,smooth,inPoly,noise} from './geo.js';
const C=h=>new T.Color(h);
// hour, zenith, horizon, sun colour, sun power, ambient power
const K=[[0,'#070d1c','#141d30','#8fa6d8',.55,.8],[4.8,'#0d1730','#28304a','#8fa6d8',.5,.75],[6,'#38507e','#d99a72','#ffb070',.9,.75],[7.2,'#4d83bd','#e6cfae','#ffdcae',2.3,1.05],[10,'#3a7cc4','#c9d8e2','#fff3df',3.2,1.25],[14,'#3a7cc4','#cdd8de','#fff1da',3.2,1.25],[16.6,'#4a7fb6','#e4cfac','#ffd49a',2.6,1.08],[18,'#3f4f82','#e28d58','#ff9450',1.1,.78],[19,'#141d3c','#4a4260','#8fa6d8',.4,.62],[24,'#070d1c','#141d30','#8fa6d8',.55,.8]].map(k=>[k[0],C(k[1]),C(k[2]),C(k[3]),k[4],k[5]]);
export class Sky{
  constructor(scene,noiseT,mirror){this.mirror=mirror;this.haze=1;this.dust=0;this.mist=0;this.floor=0;this.albedo=C('#8a7658');this.t=8.2;this.rain=0;this.wantRain=0;this.scene=scene;scene.fog=new T.FogExp2('#cdd8de',.00007);
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(2048,2048);s.camera.near=1;s.camera.far=600;s.bias=-.0004;s.normalBias=.12;this.range(75);scene.add(this.sun,this.sun.target);
    this.hemi=new T.HemisphereLight('#bcd4ee','#8a7658',1.2);scene.add(this.hemi);this.dir=new T.Vector3(0,1,0);this.night=0;
    this.u={uZ:{value:C('#fff')},uH:{value:C('#fff')},uSun:{value:this.dir},uSC:{value:C('#fff')},uNight:{value:0},uN:{value:noiseT},uT:{value:0},uRain:{value:0},uMoon:{value:new T.Vector3(0,1,0)}};
    this.dome=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({uniforms:this.u,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
      vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader:`varying vec3 d;uniform vec3 uZ,uH,uSun,uSC,uMoon;uniform float uNight,uT,uRain;uniform sampler2D uN;
      // Clouds are built from turbulence: octaves of folded noise that push each other about.
      float cloud(vec2 p,float cv){vec4 a=texture2D(uN,p*.02+uT*.0002);vec2 w=(a.rg-.5)*.9;float n=texture2D(uN,(p+w)*.045+uT*.0004).r*.55+texture2D(uN,(p+w*1.6)*.11+uT*.0007).a*.27+texture2D(uN,(p-w)*.31-uT*.0009).a*.13+texture2D(uN,p*.83).g*.05;return smoothstep(cv,cv+.2,n);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uH,uZ,1.-exp(-y*4.2));float s=max(dot(v,uSun),0.);
        c+=uSC*(pow(s,6.)*.10+pow(s,48.)*.22+pow(s,400.)*.6)*(1.-uNight)*(1.-uRain*.8);
        if(v.y>.01){vec2 p=v.xz/(v.y+.13)*1.25;float cv=.52-.27*uRain,k=smoothstep(.015,.2,v.y),cl=cloud(p,cv)*k;
          float st=step(.9972,fract(sin(dot(floor(v.xz/(v.y+.4)*230.),vec2(12.9898,78.233)))*43758.5453));c+=st*uNight*.8*(1.-cl);
          if(cl>.003){vec2 l=uSun.xz/(abs(uSun.y)+.35);float sh=cloud(p+l*.35,cv)*.5+cloud(p+l*.8,cv)*.3+cloud(p+l*1.5,cv)*.2;
            vec3 dark=mix(uH*.62+uZ*.12,uZ*.7+uH*.2,.35),lit=(mix(vec3(1.),uSC,.55)*(.9-.62*uNight)+uH*.18);float thick=exp(-cl*sh*2.3);vec3 cc=mix(dark,lit,thick)+uSC*pow(s,18.)*(1.-cl)*.9;cc*=mix(1.,.5,uRain)*mix(1.,.22,uNight);
            c=mix(c,cc,cl*.93);}}
        c+=uSC*smoothstep(.99955,.99985,s)*24.*(1.-uNight)*(1.-uRain);
        c+=vec3(.9,.93,1.)*smoothstep(.99965,.9998,dot(v,uMoon))*uNight*1.8;
        gl_FragColor=vec4(c,1.);}`}));
    // The same sky, plus the lit ground, blurred into the map that metal, glass and cloth reflect.
    this.env=new T.Scene();this.eu={...this.u,uG:{value:C('#555')}};const em=new T.Mesh(new T.SphereGeometry(50,32,16),new T.ShaderMaterial({uniforms:this.eu,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 d;uniform vec3 uZ,uH,uSun,uSC,uG;uniform float uNight,uRain;uniform sampler2D uN;void main(){vec3 v=normalize(d);vec3 c=mix(uH,uZ,1.-exp(-max(v.y,0.)*4.2));float s=max(dot(v,uSun),0.);c+=uSC*(pow(s,8.)*.16+pow(s,90.)*2.)*(1.-uNight)*(1.-uRain*.8);float n=texture2D(uN,v.xz/(abs(v.y)+.3)*.05).r;c=mix(c,vec3(.8)*mix(uH,vec3(1.),.4),smoothstep(.55,.75,n)*step(0.,v.y)*.4*(1.-uNight));
        c=mix(uG*(.75+.5*n),c,smoothstep(-.06,.04,v.y+(n-.5)*.09));gl_FragColor=vec4(c,1.);}`}));this.env.add(em);
    this.dome.frustumCulled=false;this.dome.renderOrder=-10;scene.add(this.dome);this.water(scene,noiseT)}
  // The big lake close enough for its morning mist to matter, if any.
  mistLake(c){let b=null,bd=1400;for(const L of G.lakes){if(!L.big)continue;const d=Math.hypot(Math.max(L.x0-c.x,0,c.x-L.x1),Math.max(L.z0-c.z,0,c.z-L.z1));if(d<bd){bd=d;b=L}}return b}
  range(r){const c=this.sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix();this.r=r;this.sun.shadow.radius=599/(2*r)*.045}
  // Re-bake the reflection map when the light has moved enough to notice.
  bake(R){const k=this.t+this.rain*4;if(this.envK!==undefined&&Math.abs(k-this.envK)<.14)return;this.envK=k;this.pm||=new T.PMREMGenerator(R);const o=this.envT;this.envT=this.pm.fromScene(this.env,.015,.1,100);this.scene.environment=this.envT.texture;this.scene.environmentIntensity=1;o?.dispose()}
  water(scene,noiseT){this.wu={...this.u,uCam:{value:new T.Vector3()},uFD:{value:.00007},uW:{value:waveTex()},...this.mirror.u};
    const mk=(x,big)=>new T.ShaderMaterial({uniforms:{...this.wu,...x},transparent:true,defines:big?{BIG:1}:{},
      vertexShader:'varying vec3 w;varying vec3 l;varying vec4 m;uniform mat4 uMM;void main(){l=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;m=uMM*p;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 w,l;varying vec4 m;uniform vec3 uCam,uZ,uH,uSun,uSC;uniform vec4 uMOn;uniform float uT,uNight,uFD,uRain;uniform sampler2D uN,uW,uMir;
      #ifdef BIG
      uniform sampler2D uFl;uniform vec4 uFr;
      #endif
      vec2 wn(vec2 p){return texture2D(uW,p).xy-.5;}
      // Flow-map distortion: two copies of the ripples slide along the current and cross-fade before either stretches.
      vec2 flow(vec2 p,vec2 f,float s,float r){float t=uT*r+texture2D(uN,p*.013).r,a=fract(t),b=fract(t+.5);return mix(wn(p*s-f*a),wn(p*s-f*b+.37),abs(1.-2.*a));}
      void main(){vec3 v=w-uCam;float D=length(v);v/=D;
        #ifdef BIG
        vec4 F=texture2D(uFl,(l.xz-uFr.xy)*uFr.zw);vec2 f=(F.xy*2.-1.)*1.2;float shore=F.z;
        #else
        vec2 f=vec2(.25,.12);float shore=.15;
        #endif
        float gust=texture2D(uN,w.xz*.0021+uT*.004).a,k=(.35+1.1*gust)*mix(.55,1.,smoothstep(0.,.5,shore))+uRain*.5;
        vec2 a=(flow(l.xz,f,.052,.09)*1.1+flow(l.xz+7.,f*.8,.17,.16)*.8*exp(-D*.004)+flow(l.zx,f.yx*.7,.61,.3)*.55*exp(-D*.03))*k;
        a*=1./(1.+D*.0035);vec3 n=normalize(vec3(a.x*.55,1.,a.y*.55)),r=reflect(v,n);r.y=abs(r.y);
        vec3 sky=mix(uH,uZ,1.-exp(-r.y*4.2));float c1=max(dot(-v,n),0.),F0=.02+.98*pow(1.-c1,5.);
        if(uMOn.w>.5&&distance(uMOn.xy,w.xz-l.xz)<1.){vec2 q=m.xy/m.w+a*vec2(.10,.16)*(.35+.65*smoothstep(1.,30.,D));sky=texture2D(uMir,clamp(q,.002,.998)).rgb;}
        float sun=max(uSun.y,.0),day=mix(1.,.07,uNight);vec3 deep=mix(vec3(.040,.125,.095),vec3(.012,.055,.070),smoothstep(.0,.75,shore))*(.35+1.1*sun)*day;
        deep+=vec3(.02,.075,.05)*pow(max(dot(v,uSun)*.5+.5,0.),4.)*max(a.x+a.y,0.)*3.*day;
        vec3 c=mix(deep,sky*.94,clamp(F0,0.,1.));float s=max(dot(r,uSun),0.);c+=uSC*(pow(s,420.)*9.+pow(s,40.)*.10)*(1.-uRain)*mix(1.,.12,uNight);
        c=mix(c,uH,1.-exp(-uFD*D));gl_FragColor=vec4(c,mix(mix(.72,.93,shore),.985,smoothstep(3.,45.,D)));}`});
    const small=mk({},false);
    for(const L of G.lakes){const p=L.p,n=p.length,o=L.big?32:1.5,sh=new T.Shape();p.forEach((q,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n];let nx=b[1]-a[1],nz=a[0]-b[0];const k=(L.cw?1:-1)*o/Math.hypot(nx,nz);const x=q[0]+nx*k-L.cx,z=q[1]+nz*k-L.cz;i?sh.lineTo(x,-z):sh.moveTo(x,-z)});
      const g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,L.big?mk(flowMap(L),true):small);m.position.set(L.cx,L.l,L.cz);m.layers.set(1);scene.add(m);L.mesh=m}}
  update(dt,cam,focus){this.t=(this.t+dt/3600*this.speed)%24;const t=this.t;let i=0;while(K[i+1][0]<t)i++;const a=K[i],b=K[i+1],f=(t-a[0])/(b[0]-a[0]);
    this.rain=lerp(this.rain,this.wantRain,1-Math.exp(-dt*.25));const R=this.rain,z=this.u.uZ.value.copy(a[1]).lerp(b[1],f),h=this.u.uH.value.copy(a[2]).lerp(b[2],f),sc=this.u.uSC.value.copy(a[3]).lerp(b[3],f);
    const gz=new T.Color(.34,.37,.4).multiplyScalar(clamp(lerp(a[4],b[4],f)/3,.08,1)*1.2);z.lerp(gz,R*.8);h.lerp(gz.multiplyScalar(1.25),R*.75);
    const day=t>5.6&&t<18.6,p=(day?(t-5.6)/13:((t<5.6?t+24:t)-18.6)/11)*Math.PI;const v=new T.Vector3(Math.cos(p),Math.sin(p)*.82+.05,Math.sin(p)*.5+.12).normalize();
    if(day)this.dir.copy(v);else{this.u.uMoon.value.copy(v);this.dir.copy(v)}
    this.night=1-smooth(5.2,6.6,t)+smooth(17.9,19.2,t);this.u.uNight.value=this.night;this.u.uT.value+=dt;this.u.uRain.value=R;
    this.sun.color.copy(sc);this.sun.intensity=lerp(a[4],b[4],f)*(1-R*.72)*smooth(.02,.12,v.y);this.hemi.intensity=lerp(a[5],b[5],f)*(1.38+R*.15);this.hemi.color.copy(z).lerp(new T.Color(1,1,1),.45);
    // Bounce light: sun and sky falling on the ground around you come back up in that ground's own colour.
    const hi=this.hemi.intensity,up=this.sun.intensity*Math.max(0,this.dir.y)*.46,gc=this.hemi.groundColor;gc.setRGB(this.albedo.r*(sc.r*up+this.hemi.color.r*hi*.7)/hi,this.albedo.g*(sc.g*up+this.hemi.color.g*hi*.7)/hi,this.albedo.b*(sc.b*up+this.hemi.color.b*hi*.7)/hi);this.eu.uG.value.copy(gc).multiplyScalar(hi/Math.PI);
    this.mist=smooth(3.6,5.4,t)*(1-smooth(8,9.6,t))*(1-R);
    this.haze=(.22+.62*smooth(.75,.12,this.dir.y))*(1-.55*this.night)*(1-.6*R);
    // Snap the shadow frustum to whole texels so shadows do not crawl as you move.
    const q=this.r*2/this.sun.shadow.mapSize.x*8,fx=Math.round(focus.x/q)*q,fz=Math.round(focus.z/q)*q,fy=Math.round(focus.y/q)*q;this.sun.target.position.set(fx,fy,fz);this.sun.position.set(fx,fy,fz).addScaledVector(this.dir,300);this.sun.target.updateMatrixWorld();
    const fog=this.scene.fog;fog.color.copy(h);const alt=clamp((cam.y-700)/900,0,1);fog.density=lerp(.000085,.000045,alt)*(1+R*5)*(1+.5*this.night);this.wu.uFD.value=fog.density;this.wu.uCam.value.copy(cam)}
}
Sky.prototype.speed=60;

// Tiling ripple normals: a few dozen travelling waves of whole-number frequency, bent by noise.
function waveTex(n=256){const d=new Uint8Array(n*n*4),H=new Float32Array(n*n),W=[];for(let i=0;i<44;i++){const a=i*2.399,f=2+(i*i*.017+i*.42),x=Math.round(Math.cos(a)*f),y=Math.round(Math.sin(a)*f);if(x||y)W.push([x,y,1/Math.pow(Math.hypot(x,y),1.15),i*1.7])}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let h=0;for(const w of W)h+=w[2]*(1-Math.abs(Math.sin((w[0]*i+w[1]*j)/n*Math.PI+w[3]))*1.3);H[j*n+i]=h}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=H[j*n+(i+1)%n]-H[j*n+(i+n-1)%n],y=H[(j+1)%n*n+i]-H[(j+n-1)%n*n+i];d[k*4]=clamp(128+x*210,0,255);d[k*4+1]=clamp(128+y*210,0,255);d[k*4+3]=255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// Current for one lake: slow gyres that turn along the real shoreline (curl of a stream function that is zero at the bank).
function flowMap(L,n=80){const pad=40,x0=L.x0-pad,z0=L.z0-pad,w=L.x1-L.x0+2*pad,h=L.z1-L.z0+2*pad,D=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)D[j*n+i]=inPoly(L.p,x0+(i+.5)/n*w,z0+(j+.5)/n*h)?1e6:0;
  const e=(k,q,c)=>{if(D[q]+c<D[k])D[k]=D[q]+c},cx=w/n,cz=h/n;for(let t=0;t<2;t++){for(let j=1;j<n;j++)for(let i=1;i<n;i++){const k=j*n+i;e(k,k-1,cx);e(k,k-n,cz);e(k,k-n-1,Math.hypot(cx,cz))}for(let j=n-2;j>=0;j--)for(let i=n-2;i>=0;i--){const k=j*n+i;e(k,k+1,cx);e(k,k+n,cz);e(k,k+n+1,Math.hypot(cx,cz))}}
  const P=D.map((d,k)=>smooth(0,260,d)*(.55+.8*noise((k%n)/n*4.3+L.cx,(k/n|0)/n*4.3+L.cz))),d=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,a=P[j*n+Math.min(n-1,i+1)]-P[j*n+Math.max(0,i-1)],b=P[Math.min(n-1,j+1)*n+i]-P[Math.max(0,j-1)*n+i];let fx=b/cz*150+.18,fz=-a/cx*150+.08;const l=Math.max(1,Math.hypot(fx,fz));d[k*4]=128+fx/l*126;d[k*4+1]=128+fz/l*126;d[k*4+2]=clamp(D[k]/150,0,1)*255;d[k*4+3]=255}
  const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return{uFl:{value:t},uFr:{value:new T.Vector4(x0-L.cx,z0-L.cz,1/w,1/h)}}}
