// The ten flags on the college lawn, as real cloth: a net of points held along the pole, pulled by gravity, pushed by the
// shared wind wherever the cloth faces it, and kept from stretching.
import {emblem} from './emblem.js';
import * as T from '../lib/three.module.min.js';import {wind} from './wind.js';
const NX=15,NY=9,N=NX*NY,S=1/75;
function pk(g,x,y,w,h){ // Pakistan: white quarter at the pole; crescent and star set out by the official construction
  g.fillStyle='#f4f3ee';g.fillRect(x,y,w,h);const gx=x+w/4,gw=w*3/4;g.fillStyle='#0b4a2a';g.fillRect(gx,y,gw+1,h);
  const px=gx+gw/2,py=y+h/2,tx=x+w,ty=y,L=Math.hypot(tx-gx,h),dx=(tx-gx)/L,dy=-h/L,cx=tx-dx*h*.65,cy=ty-dy*h*.65;
  g.save();g.beginPath();g.rect(gx,y,gw,h);g.clip();g.fillStyle='#f4f3ee';g.beginPath();g.arc(px,py,h*.3,0,7);g.fill();g.fillStyle='#0b4a2a';g.beginPath();g.arc(cx,cy,h*.275,0,7);g.fill();
  const sx=cx+dx*h*.175,sy=cy+dy*h*.175,a0=Math.atan2(dy,dx);g.fillStyle='#f4f3ee';g.beginPath();for(let i=0;i<10;i++){const r=i&1?h*.0382:h*.1,a=a0+i*Math.PI/5;g.lineTo(sx+Math.cos(a)*r,sy+Math.sin(a)*r)}g.fill();g.restore()}
function sheet(cols){const c=document.createElement('canvas');c.width=1280;c.height=1024;const g=c.getContext('2d');cols.forEach((k,i)=>{const x=(i%4)*320,y=(i>>2)*320,w=320,h=320;if(k==='PK')pk(g,x,y,w,h);else if(k==='FF'){g.fillStyle='#4a86cc';g.fillRect(x,y,w,h);g.save();g.translate(x+w/2,y+h/2);g.scale(1.05/1.55,1);emblem(g,0,0,104,{disc:'#1c3a86',line:'#4f8bd0',pale:'#4f8bd0'});g.restore()}else{g.fillStyle=k;g.fillRect(x,y,w,h)}
    // sun-faded towards the free end, a sleeve at the pole, stitched hems, a little dust
    let q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'rgba(255,250,235,0)');q.addColorStop(1,'rgba(255,250,235,.10)');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='rgba(0,0,0,.13)';g.fillRect(x,y,9,h);g.fillStyle='rgba(0,0,0,.10)';for(const e of[y,y+h-7])g.fillRect(x,e,w,7);g.fillRect(x+w-7,y,7,h);
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;g.setLineDash([4,3]);g.strokeRect(x+10.5,y+8.5,w-20,h-17);g.setLineDash([]);
    for(let j=0;j<90;j++){const a=((Math.sin(j*91.7+i*13)*43758.5)%1+1)%1,b=((Math.sin(j*47.3+i*7)*24634.6)%1+1)%1;g.fillStyle=`rgba(120,95,60,${.02+.03*a})`;g.beginPath();g.ellipse(x+a*w,y+b*h,14+20*b,8+12*a,a*3,0,7);g.fill()}});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export class Flags{
  // list: {x,y,z (top of the hoist, in the group's space), w,h,c}
  constructor(g,list,ox,oz,seed=1){this.ox=ox;this.oz=oz;this.F=list;const n=list.length*N,pos=this.pos=new Float32Array(n*3),nor=this.nor=new Float32Array(n*3),uv=new Float32Array(n*2),ix=[];this.old=new Float32Array(n*3);this.acc=0;this.v=new T.Vector3();
    list.forEach((f,k)=>{const lean=.5+.4*Math.sin(k*2.3);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const o=k*N+j*NX+i,a=i/(NX-1),b=j/(NY-1);pos.set([f.x+.03+a*f.w*.6,f.y-b*f.h-a*a*f.w*.6,f.z+a*f.w*.35*lean+Math.sin(a*9+k)*.05*a],o*3);const e=.004;uv.set([((k%4)+e+(1-2*e)*a)*.25,1-((k>>2)+e+(1-2*e)*b)*.3125],o*2);if(i<NX-1&&j<NY-1)ix.push(o,o+NX,o+1,o+1,o+NX,o+NX+1)}});
    this.old.set(pos);const C=this.C=[];list.forEach((f,k)=>{const dx=f.w/(NX-1),dy=f.h/(NY-1),at=(i,j)=>(k*N+j*NX+i)*3,add=(a,b,l,s)=>C.push([a,b,l,s]);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(i<NX-1)add(at(i,j),at(i+1,j),dx,1);if(j<NY-1)add(at(i,j),at(i,j+1),dy,1);if(i<NX-1&&j<NY-1){const d=Math.hypot(dx,dy);add(at(i,j),at(i+1,j+1),d,.35);add(at(i+1,j),at(i,j+1),d,.35)}if(i<NX-2)add(at(i,j),at(i+2,j),dx*2,.12);if(j<NY-2)add(at(i,j),at(i,j+2),dy*2,.12)}});
    const G=this.geo=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));G.setAttribute('normal',new T.BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));G.setAttribute('uv',new T.BufferAttribute(uv,2));G.setIndex(ix);
    const m=new T.MeshLambertMaterial({map:sheet(list.map(f=>f.c)),side:T.DoubleSide});m.onBeforeCompile=s=>{
      // woven cotton: threads up close, and sunlight coming through from the other side
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n{vec2 q=vMapUv*vec2(1280.,1024.);vec2 f=fwidth(q);float k=1.-smoothstep(.2,.6,max(f.x,f.y));diffuseColor.rgb*=1.-k*.10*(.5+.5*sin(q.x*2.6)*sin(q.y*2.6));}`)
       .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace(/float dotNL[\s\S]*?material\.diffuseColor \);/,`float nl=dot(geometryNormal,directLight.direction);reflectedLight.directDiffuse+=directLight.color*(saturate(nl)*BRDF_Lambert(material.diffuseColor)+.42*saturate(-nl)*BRDF_Lambert(material.diffuseColor*material.diffuseColor*1.25+material.diffuseColor*.15));`))};
    const M=this.mesh=new T.Mesh(G,m);M.castShadow=true;M.frustumCulled=true;G.boundingSphere=new T.Sphere(new T.Vector3(...['x','y','z'].map(a=>list.reduce((s,f)=>s+f[a],0)/list.length)),9);M.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});g.add(M);for(let i=0;i<110;i++)this.step();this.normals()}
  step(){const p=this.pos,o=this.old,F=this.F,v=this.v,dt=S;this.k=(this.k||0)+1;const t=this.k*S;
    F.forEach((f,k)=>{wind.vec(this.ox+f.x,this.oz+f.z,v);const b=k*N;
      for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=(b+j*NX+i)*3;if(!i)continue;
        // the way this bit of cloth faces
        const l=a-3,r=i<NX-1?a+3:a,u=j?a-NX*3:a,d=j<NY-1?a+NX*3:a,ex=p[r]-p[l],ey=p[r+1]-p[l+1],ez=p[r+2]-p[l+2],hx=p[d]-p[u],hy=p[d+1]-p[u+1],hz=p[d+2]-p[u+2];let nx=ey*hz-ez*hy,ny=ez*hx-ex*hz,nz=ex*hy-ey*hx;const L=Math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;nx/=L;ny/=L;nz/=L;
        const vx=(p[a]-o[a])/dt,vy=(p[a+1]-o[a+1])/dt,vz=(p[a+2]-o[a+2])/dt,sp=.35+Math.hypot(v.x,v.z)*.42;
        // small whirls that roll off the pole and run along the cloth
        const q=i/NX*7-t*(3.2+sp)+k*1.7,w1=Math.sin(q+j*.35)*sp,w2=Math.sin(q*1.9+j*.8+k)*sp*.55,wx=v.x-v.z*.35*w1/(sp+.6)-vx,wy=.35+w2*.35-vy,wz=v.z+v.x*.35*w1/(sp+.6)+(w1+w2)*.3-vz,W=Math.sqrt(wx*wx+wy*wy+wz*wz),D=(nx*wx+ny*wy+nz*wz)*(1.5+W*.75)*2.1;
        const ax=nx*D+wx*.35,ay=ny*D+wy*.35-9.8,az=nz*D+wz*.35;
        for(let c=0;c<3;c++){const x=p[a+c],A=c?c>1?az:ay:ax;let m=(x-o[a+c])*.988;m=m>.09?.09:m<-.09?-.09:m;p[a+c]=x+m+A*dt*dt;o[a+c]=x}}});
    for(let it=0;it<4;it++)for(const[a,b,l,s]of this.C){let dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2];const d=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9;let e=(d-l)/d*s;const A=(a/3%N)%NX===0,B=(b/3%N)%NX===0;if(A&&B)continue;if(l>0&&s<.2&&d>l)continue;const wa=A?0:B?1:.5,wb=B?0:A?1:.5;p[a]+=dx*e*wa;p[a+1]+=dy*e*wa;p[a+2]+=dz*e*wa;p[b]-=dx*e*wb;p[b+1]-=dy*e*wb;p[b+2]-=dz*e*wb}
    // the cloth can't pass through its own pole
    F.forEach((f,k)=>{for(let j=0;j<NY;j++)for(let i=1;i<NX;i++){const a=(k*N+j*NX+i)*3,dx=p[a]-f.x,dz=p[a+2]-f.z,d=Math.hypot(dx,dz);if(d<.036){p[a]=f.x+dx/(d+1e-6)*.036;p[a+2]=f.z+dz/(d+1e-6)*.036}}})}
  normals(){const p=this.pos,n=this.nor;for(let k=0;k<this.F.length;k++)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=(k*N+j*NX+i)*3,l=i?a-3:a,r=i<NX-1?a+3:a,u=j?a-NX*3:a,d=j<NY-1?a+NX*3:a,ex=p[r]-p[l],ey=p[r+1]-p[l+1],ez=p[r+2]-p[l+2],hx=p[d]-p[u],hy=p[d+1]-p[u+1],hz=p[d+2]-p[u+2];const nx=hy*ez-hz*ey,ny=hz*ex-hx*ez,nz=hx*ey-hy*ex,L=Math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;n[a]=nx/L;n[a+1]=ny/L;n[a+2]=nz/L}
    this.geo.attributes.position.needsUpdate=this.geo.attributes.normal.needsUpdate=true}
  update(dt,d){if(d>150||!this.mesh.parent.visible)return;this.acc=Math.min(this.acc+dt,S*(d<45?3:1.5));let k=0;while(this.acc>=S){this.acc-=S;this.step();k++}if(k)this.normals()}
}
