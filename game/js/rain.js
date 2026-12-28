// Rain that stays outdoors. Drops keep their place in the world, and a small map of the roofs round the camera ends each one where it lands.
import * as T from '../lib/three.module.min.js';
import {solids,CELL,covers} from './build.js';
import {clamp} from './geo.js';
const N=128,C=.35,BOX=[36,18,36];
export class Rain{
  constructor(scene,n=1500){const p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const q=[Math.random()*BOX[0],Math.random()*BOX[1],Math.random()*BOX[2]];p.set([...q,...q],i*6);e[i*2+1]=1}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
    this.h=new Float32Array(N*N);const t=this.t=new T.DataTexture(this.h,N,N,T.RedFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;
    this.u={uT:{value:0},uA:{value:0},uC:{value:new T.Vector3()},uH:{value:t},uO:{value:new T.Vector2()},uCol:{value:new T.Color('#b9c8d0')}};
    this.m=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,
      vertexShader:`attribute float e;uniform float uT;uniform vec3 uC;uniform sampler2D uH;uniform vec2 uO;varying float vY,vR;const vec3 B=vec3(${BOX.map(v=>v.toFixed(1))});
        void main(){vec3 o=uC-B*.5+vec3(0.,2.,0.),p=position;p.y-=uT;p=mod(p-o,B)+o;vec2 k=(p.xz-uO)/${(N*C).toFixed(3)};vR=texture2D(uH,k).r;p+=vec3(.03,.55,0.)*e;vY=p.y+cameraPosition.y;vec3 q=vec3(p.x,p.y,p.z);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(q-vec3(uC.x,0.,uC.z),1.);}`,
      fragmentShader:'uniform vec3 uCol;uniform float uA;varying float vY,vR;void main(){if(vY<vR)discard;gl_FragColor=vec4(uCol,uA);}'}));
    this.m.frustumCulled=false;this.m.layers.set(1);this.m.visible=false;scene.add(this.m)}
  // height of the highest roof over each square, from the same boxes you bump into
  roofs(x,z){const h=this.h,ox=(Math.round(x/C)-N/2)*C,oz=(Math.round(z/C)-N/2)*C,W=N*C;h.fill(-1e4);this.x=x;this.z=z;this.ox=ox;this.oz=oz;const seen=new Set(),put=b=>{const ex=Math.abs(b.w*b.c)+Math.abs(b.d*b.s),ez=Math.abs(b.w*b.s)+Math.abs(b.d*b.c),i0=clamp(Math.floor((b.x-ex-ox)/C)-1,0,N),i1=clamp(Math.ceil((b.x+ex-ox)/C)+1,0,N),j0=clamp(Math.floor((b.z-ez-oz)/C)-1,0,N),j1=clamp(Math.ceil((b.z+ez-oz)/C)+1,0,N);
      for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const k=j*N+i;if(h[k]>=b.y1)continue;const dx=ox+(i+.5)*C-b.x,dz=oz+(j+.5)*C-b.z;if(Math.abs(dx*b.c+dz*b.s)<b.w+.26&&Math.abs(-dx*b.s+dz*b.c)<b.d+.26)h[k]=b.y1}};
    for(let j=Math.floor(oz/CELL);j<=Math.floor((oz+W)/CELL);j++)for(let i=Math.floor(ox/CELL);i<=Math.floor((ox+W)/CELL);i++)for(const b of solids.get(j*8192+i)||[])if(!(b.k&12)&&!seen.has(b)){seen.add(b);put(b)}
    for(const b of covers)if(Math.hypot(b.x-x,b.z-z)<60)put(b);this.t.needsUpdate=true}
  over(x,z){const i=Math.floor((x-this.ox)/C),j=Math.floor((z-this.oz)/C);return i<0||j<0||i>=N||j>=N?-1e4:this.h[j*N+i]}
  update(dt,cam,rain){const on=this.m.visible=rain>.3;if(this.x===undefined||Math.hypot(cam.x-this.x,cam.z-this.z)>3&&rain>.02)this.roofs(cam.x,cam.z);
    this.in=rain>.02&&this.over(cam.x,cam.z)>cam.y?1:0;if(!on)return;this.y=((this.y||0)+dt*13)%BOX[1];const U=this.u;U.uT.value=(this.y+cam.y)%BOX[1];U.uC.value.set(cam.x%BOX[0],0,cam.z%BOX[2]);U.uO.value.set(U.uC.value.x-(cam.x-this.ox),U.uC.value.z-(cam.z-this.oz));U.uA.value=rain*.4}
}
