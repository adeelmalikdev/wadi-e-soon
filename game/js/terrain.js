// Ground: a quadtree of 40x40 meshes, finest near the camera. Colour comes from satellite imagery, with roads and
// farm plots painted per chunk and procedural rock/soil/grass detail added in the shader.
import * as T from '../lib/three.module.min.js';
import {SURF} from './surfaces.js';
import {G,HW,LEAF,NSEG,lattice,height,dem,corner,plot,PLOT,hash,clamp,SITES} from './geo.js';
const W=NSEG+3;
export function noiseTex(n=256){const d=new Uint8Array(n*n*4);for(let ch=0;ch<4;ch++){const f=new Float32Array(n*n);let a=1,s=0;for(let P=[4,8,16,8][ch];P<=n/2;P*=2){for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*P/n,y=j*P/n,xi=x|0,yi=y|0,u=x-xi,v=y-yi,U=u*u*(3-2*u),V=v*v*(3-2*v),h=(a,b)=>hash(a%P,b%P,P+ch*99);const q=(h(xi,yi)*(1-U)+h(xi+1,yi)*U)*(1-V)+(h(xi,yi+1)*(1-U)+h(xi+1,yi+1)*U)*V;f[j*n+i]+=a*(ch===3?Math.abs(q*2-1):q)}s+=a;a*=.6}
    if(ch===3)for(let k=0;k<n*n;k++)f[k]*=1.25;   // folded octaves: the turbulence channel, used for clouds, dust, smoke and stains

    for(let k=0;k<n*n;k++)d[k*4+ch]=clamp((f[k]/s-.5)*2.1+.5,0,1)*255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}

const CROP=['','rgba(96,132,52,.62)','rgba(122,88,58,.6)','rgba(92,128,86,.62)','rgba(196,170,44,.62)','rgba(172,148,104,.45)'];
export class Terrain{
  constructor(scene,sat,noiseT,surf){this.pom=1;this.sharp=1;this.scene=scene;this.chunks=new Map();this.queue=[];this.split=2.1;this.free=[];
    const ix=[];const q=(a,b,c,d)=>ix.push(a,c,b,b,c,d),N=NSEG+1;
    for(let j=0;j<NSEG;j++)for(let i=0;i<NSEG;i++){const a=j*N+i;q(a,a+1,a+N,a+N+1)}
    const rim=[];for(let i=0;i<NSEG;i++)rim.push(i);for(let j=0;j<NSEG;j++)rim.push(j*N+NSEG);for(let i=NSEG;i>0;i--)rim.push(NSEG*N+i);for(let j=NSEG;j>0;j--)rim.push(j*N);
    this.rim=rim;const B=N*N,R=rim.length;for(let k=0;k<R;k++){const a=rim[k],b=rim[(k+1)%R],c=B+k,d=B+(k+1)%R;ix.push(a,b,c,b,d,c)}
    this.index=new T.BufferAttribute(new Uint16Array(ix),1);
    const uv=new Float32Array((B+R)*2);for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++){uv[k++]=i/NSEG;uv[k++]=1-j/NSEG}rim.forEach((a,k)=>{uv[(B+k)*2]=uv[a*2];uv[(B+k)*2+1]=uv[a*2+1]});
    this.uv=new T.BufferAttribute(uv,2);this.B=B;
    this.u={uSat:{value:sat},uNoise:{value:noiseT},uWorld:{value:new T.Vector2(G.WX,G.WZ)},uWet:{value:0},uDry:{value:new T.Vector4(0,0,-1,-1)},uDryA:{value:new T.Vector2(1,0)},uSunV:{value:new T.Vector3()},...surf};
    this.stats=0;}
  material(tex){const m=new T.MeshLambertMaterial({map:tex});m.defines={POM:this.pom};m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL;varying vec3 vWn;varying vec2 vS;varying vec3 vE;uniform vec2 uWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vL.y+=modelMatrix[3].y;vWn=normal;vec4 wP=modelMatrix*vec4(position,1.);vS=wP.xz/uWorld;vE=wP.xyz-cameraPosition;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;varying vec3 vWn;varying vec2 vS;varying vec3 vE;uniform sampler2D uSat,uNoise;uniform float uWet;uniform vec2 uWorld;uniform vec4 uDry;uniform vec2 uDryA;float gAO=1.;vec3 gN=vec3(0.),cG=vec3(0.);\n'+SURF)
      // Texture splatting: stony soil, grass, tilled earth, gravel and cliff, chosen by land cover, slope and crop, and
      // joined where one surface's bumps rise above the other's rather than by a plain fade.
      .replace('#include <map_fragment>',`
        vec3 sat=texture2D(uSat,vec2(vS.x,1.-vS.y)).rgb;
        float lum=dot(sat,vec3(.3,.59,.11));sat=max(vec3(0.),mix(vec3(lum),sat,1.22));sat=sat*sat*1.45+sat*.42;
        {float l=dot(sat,vec3(.3,.59,.11)),g=smoothstep(.0,.06,sat.g-sat.r);sat=mix(sat,l*vec3(1.12,1.28,.5)+vec3(.016,.017,.005),g*.75);}   // satellite greens are cold: bring them back to olive
        vec4 n0=texture2D(uNoise,vL.xz*(3./512.)),n1=texture2D(uNoise,vL.xz*(9./128.)),n2=texture2D(uNoise,vL.zx*(71./128.));
        float dist=length(vViewPosition),near=1.-smoothstep(60.,420.,dist),mid=1.-smoothstep(500.,4000.,dist),close=1.-smoothstep(28.,120.,dist);
        vec4 ov=texture2D(map,vMapUv);vec3 oc=ov.rgb/max(ov.a,.01);
        float hard=smoothstep(.80,.93,ov.a),tilled=smoothstep(.45,.58,ov.a)*(1.-hard)*smoothstep(.02,.10,oc.r-oc.g)*(1.-smoothstep(.17,.25,oc.b)),
          red=hard*smoothstep(.10,.17,oc.r-oc.b),tar=hard*(1.-smoothstep(.02,.05,abs(oc.r-oc.b)));
        float green=smoothstep(-.012,.03,sat.g-sat.r*.86),gr=smoothstep(.42,.62,n0.b*.55+n1.g*.45+green*.2-.05+smoothstep(.45,.6,ov.a)*(smoothstep(.0,.05,oc.g-oc.r)*.9-.35))*(1.-hard),steep=1.-smoothstep(.70,.87,vWn.y+(n1.b-.5)*.18);
        vec2 g1=vL.xz*(48./128.),g2=vL.zx*(11./128.),Dx=dFdx(g1),Dy=dFdy(g1);float ly=mix(tilled>.5?2.:gr>.5?1.:0.,red>.5?5.:4.,step(.5,hard)),lsc=hard>.5?(red>.5?2.:1.5):1.;
        #if POM>0
        // Displacement: push the ground picture around by its own height map, so stones, clods and bricks stand up.
        float pr=POM>1?26.:17.;if(dist<pr){vec3 V=normalize(vE);float k=(1.-smoothstep(pr*.46,pr,dist))*mix(1.,.35,hard)*(1.-steep),amp=mix(.075,.12,tilled)*k*(POM>1?.26:.2);vec2 st=-V.xz/max(.22,-V.y)*amp;float N=POM>1?20.:8.,h=1.,hh;vec2 q=g1;
          for(float i=0.;i<N;i++){hh=surfH(q*lsc,ly,Dx*lsc,Dy*lsc).r;if(hh>=h)break;h-=1./N;q-=st/N;}g1=q;}
        #endif
        vec3 a0=vec3(1.),a1=a0,a2=a0,a4=a0;vec2 h0=vec2(.5,1.),h1=h0,h2=h0;if(dist<420.){if(hard<.99){a0=surf(g1,0.,Dx,Dy);h0=surfH(g1,0.,Dx,Dy);if(gr>.01){a1=surf(g1,1.,Dx,Dy);h1=surfH(g1,1.,Dx,Dy);}if(tilled>.12){a2=surf(g1,2.,Dx,Dy);h2=surfH(g1,2.,Dx,Dy);}}if(hard>.01)a4=surf(g1*1.5,4.,Dx*1.5,Dy*1.5);}
        vec2 bm=vec2(0.);if(dist<130.){float e=max(.004,length(Dx)*.7);float hc=surfH(g1*lsc,ly,Dx*lsc,Dy*lsc).r;bm=vec2(surfH((g1+vec2(e,0.))*lsc,ly,Dx*lsc,Dy*lsc).r-hc,surfH((g1+vec2(0.,e))*lsc,ly,Dx*lsc,Dy*lsc).r-hc)/e*.375;}
        float w1=smoothstep(-.18,.18,gr*2.-1.+(h1.x-h0.x)*.9),w2=smoothstep(-.2,.2,tilled*2.-1.+(h2.x-h0.x)*.7);
        vec3 tx=mix(a0,a1,w1);tx=mix(tx,a2,w2);vec2 hx=mix(mix(h0,h1,w1),h2,w2);
        tx=mix(tx,surf(g2,0.)*mix(tx,vec3(1.),.6),.45);tx=mix(vec3(dot(tx,vec3(.333))),tx,.6);
        float d=mix(1.,.70+.6*n0.g,mid)*mix(1.,.76+.48*n1.r,near);
        vec3 col=sat*d;vec3 grass=mix(vec3(.19,.175,.07),vec3(.085,.12,.035),green)*(.6+.8*n2.r);
        col=mix(col,grass,w1*near*.55*smoothstep(.55,.85,vWn.y));
        col=col*(1.-ov.a)+ov.rgb*mix(1.,.82+.36*n1.g,near);
        // made ground: tarmac, concrete streets, brick lanes
        vec3 hx3=vec3(1.);if(hard>.01){hx3=mix(a4,vec3(1.),.35);float crack=smoothstep(.05,.0,abs(n1.a-.33))*smoothstep(.5,.62,n0.r)*close;
        if(tar>.01)hx3=mix(hx3,mix(surf(g1*3.,4.,Dx*3.,Dy*3.),vec3(1.),.5)*(1.-.3*crack),tar);if(red>.01){vec3 br=surf(g1*2.,5.,Dx*2.,Dy*2.);br=mix(vec3(dot(br,vec3(.333))),br,.45);hx3=mix(hx3,mix(br,vec3(1.),.2),red);}}vec2 hr=vec2(.5,1.);if(hard>.01&&dist<130.)hr=surfH(g1*lsc,red>.5?5.:4.,Dx*lsc,Dy*lsc);
        float stain=smoothstep(.45,.75,n1.a)*smoothstep(.45,.7,n0.g);hx3*=1.-.28*stain;
        float cl2=max(close,.35*near);tx=mix(tx,hx3,hard);hx=mix(hx,hr,hard);col*=mix(vec3(1.),tx,mix(cl2,close,hard));
        // cliffs, projected from the side they face so nothing smears
        if(steep>.01){vec3 aw=pow(abs(vWn),vec3(4.));aw/=aw.x+aw.y+aw.z;vec3 cq=vec3(vL.x,vL.y,vL.z)*(20./128.);vec3 ct=surf(cq.zy,3.)*aw.x+surf(cq.xy,3.)*aw.z+surf(cq.xz,3.)*aw.y;vec2 ch=surfH(cq.zy,3.)*aw.x+surfH(cq.xy,3.)*aw.z+surfH(cq.xz,3.)*aw.y;ct=mix(vec3(dot(ct,vec3(.333))),ct,.55);
          if(dist<130.){vec3 px=dFdx(cq),py=dFdy(cq);float e=max(.004,max(length(px),length(py))*.7);vec2 ex=vec2(e,0.),ey=vec2(0.,e);
            float a=surfH(cq.zy,3.).r,b=surfH(cq.xy,3.).r,c=surfH(cq.xz,3.).r;
            cG=(vec3(0.,surfH(cq.zy+ey,3.).r-a,surfH(cq.zy+ex,3.).r-a)*aw.x+vec3(surfH(cq.xy+ex,3.).r-b,surfH(cq.xy+ey,3.).r-b,0.)*aw.z+vec3(surfH(cq.xz+ex,3.).r-c,0.,surfH(cq.xz+ey,3.).r-c)*aw.y)/e*(20./128.);}
          float band=sin((vL.y+n0.r*9.+vL.x*.06)*1.15)*.5+.5,b2=sin((vL.y+n0.g*5.)*4.7)*.5+.5;vec3 rock=mix(vec3(.30,.235,.175),vec3(.46,.38,.29),band)*(.72+.4*b2*n1.a+.25*n2.b);rock=mix(rock,rock*vec3(1.12,.82,.7),smoothstep(.55,.8,n0.a));
          float ws=smoothstep(-.25,.25,steep*2.-1.+(ch.x-hx.x)*.8)*(1.-hard);col=mix(col,mix(sat*1.25,rock,.6)*mix(vec3(1.),ct,mix(.4,.95,near)),ws*mix(.45,.95,mid));hx=mix(hx,ch,ws);}
        gAO=mix(1.,hx.y,close);
        // rain: darkens the soil and leaves puddles in the low spots
        vec2 dq=vS*uWorld-uDry.xy;dq=abs(vec2(dq.x*uDryA.x+dq.y*uDryA.y,dq.y*uDryA.x-dq.x*uDryA.y))-uDry.zw;float wet=uWet*smoothstep(-.35,.05,max(dq.x,dq.y));
        float pud=wet*smoothstep(.30,.12,hx.x*.5+n1.r*.5)*step(.9,vWn.y)*close;diffuseColor.rgb=col*(1.-.38*wet)*(1.-.5*pud);`)
      .replace('#include <normal_fragment_maps>',`if(dist<130.){float bf=(1.-smoothstep(45.,130.,dist))*(1.-pud);normal=normalize(normal-(viewMatrix*vec4(bm.x,0.,bm.y,0.)).xyz*mix(mix(.085,.13,tilled),mix(.03,.012,tar),hard)*bf*(1.-steep));if(steep>.01)normal=normalize(normal-(viewMatrix*vec4(cG,0.)).xyz*.34*steep*bf);}`)
      .replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=gAO;reflectedLight.directDiffuse*=mix(1.,gAO,.35);
        #if NUM_DIR_LIGHTS>0
        if(wet>.05){vec3 hv=normalize(directionalLights[0].direction+normalize(vViewPosition));float fr=pow(max(0.,1.-max(dot(normalize(vViewPosition),normal),0.)),4.);reflectedLight.directDiffuse+=wet*(pud*.8+.12+.25*hard)*(directionalLights[0].color*pow(max(dot(normal,hv),0.),90.)*.5+hemisphereLights[0].skyColor*fr*.35);}
        #endif`)};
    m.customProgramCacheKey=()=>'ground'+this.pom;return m}
  paint(x,z,s){const maxC=s>4096?1:s>2048?2:5,vis=[];for(let k=0;k<=maxC;k++)for(const r of G.rc[k])if(r.x1>x-9&&r.x0<x+s+9&&r.z1>z-9&&r.z0<z+s+9)vis.push(r);
    const n=s<=LEAF?(this.sharp&&vis.some(r=>r.c!==3)?1024:512):256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),k=n/s;g.scale(k,k);g.translate(-x,-z);
    if(s<=2048){const a=s<=512?1:.75;g.globalAlpha=a;for(let j=Math.floor(z/PLOT)-1;j<=(z+s)/PLOT+1;j++)for(let i=Math.floor(x/PLOT)-1;i<=(x+s)/PLOT+1;i++){const t=plot(i,j);if(!t)continue;const A=corner(i,j),B=corner(i+1,j),C=corner(i+1,j+1),D=corner(i,j+1);
        g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.lineTo(...D);g.closePath();g.fillStyle=CROP[t];g.fill();
        if(s<=256&&t!==5){g.save();g.clip();g.lineWidth=.45;g.strokeStyle=t===2?'rgba(70,48,30,.5)':'rgba(64,62,30,.42)';g.beginPath();const h=hash(i,j,11)<.5,ox=i*PLOT-14,oz=j*PLOT-14;for(let q=0;q<PLOT+30;q+=1.6)h?(g.moveTo(ox,oz+q),g.lineTo(ox+90,oz+q)):(g.moveTo(ox+q,oz),g.lineTo(ox+q,oz+90));g.stroke();g.restore()}
        if(s<=1024){g.lineWidth=1.1;g.strokeStyle='rgba(112,100,62,.7)';g.stroke()}}g.globalAlpha=1}
    const px=1/k;
    if(s<=2048)for(const q of SITES)if(q.x>x-q.P&&q.x<x+s+q.P&&q.z>z-q.P&&q.z<z+s+q.P)q.paint(g,s);
    g.lineJoin=g.lineCap='round';const line=(r,w,st)=>{g.lineWidth=w;g.strokeStyle=st;g.beginPath();g.moveTo(r.p[0],r.p[1]);for(let i=2;i<r.p.length;i+=2)g.lineTo(r.p[i],r.p[i+1]);g.stroke()};
    // Surfaces are colour coded for the shader: grey is tarmac, buff is concrete or gravel, red is brick soling.
    const kind=r=>r.c===5?(hash(r.x0,r.z0)<.62?'rgba(150,104,80,.97)':'rgba(158,146,126,.95)'):r.c===4?(hash(r.x0,r.z0)<.3?'rgba(150,106,84,.97)':'rgba(164,155,138,.96)'):r.c===2?(hash(r.x0,r.z0)<.45?'rgba(150,140,126,.94)':'rgba(166,146,116,.92)'):s>512?'rgba(92,88,86,.92)':'rgba(84,82,81,.96)';
    for(const c of[3,5,4,2,1,0]){if(c>maxC)continue;const w=Math.max(HW[c]*2,px*[1.5,1.2,.9,.7,.7,.5][c]),V=vis.filter(r=>r.c===c);if(!V.length)continue;
      if(s<=1024&&c<3)for(const r of V){line(r,w+3.2,'rgba(168,146,112,.28)');line(r,w+1.7,'rgba(168,146,112,.42)')}else if(s<=512)for(const r of V)line(r,w+(c===3?1:1.3),'rgba(150,132,104,.4)');
      for(const r of V)if(c===3){if(s<=256){line(r,w,'rgba(172,148,112,.72)');line(r,w*.35,'rgba(128,116,76,.5)')}else line(r,w,'rgba(178,154,118,.6)')}else line(r,w,kind(r));
      if(s<=256&&c<2)for(const r of V){for(const o of[-1,1]){g.save();line(r,w*(o<0?.74:.3),o<0?'rgba(70,68,67,.38)':'rgba(92,90,88,.5)');g.restore()}if(c===0){g.setLineDash([3,6]);line(r,.16,'rgba(226,220,200,.85)');g.setLineDash([])}}
      if(s<=128&&c>3)for(const r of V)if(r.len>14){line(r,.5,'rgba(120,112,98,.95)');line(r,.26,'rgba(52,52,46,.96)')}}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.premultiplyAlpha=true;t.anisotropy=s<=512?8:4;return t}
  build(key,x,z,s){const g=new T.BufferGeometry(),N=NSEG+1,st=s/NSEG,B=this.B,P=new Float32Array((B+this.rim.length)*3),Q=new Float32Array(P.length);let a;
    if(s===LEAF)a=lattice(x/LEAF|0,z/LEAF|0);else{a=new Float32Array(W*W);const f=st>26?dem:height;for(let j=0,k=0;j<W;j++)for(let i=0;i<W;i++)a[k++]=f(x+(i-1)*st,z+(j-1)*st)}
    let y0=1e9,y1=-1e9;for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=3){const q=(j+1)*W+i+1,h=a[q];P[k]=i*st;P[k+1]=h;P[k+2]=j*st;y0=Math.min(y0,h);y1=Math.max(y1,h);const nx=(a[q-1]-a[q+1])/(2*st),nz=(a[q-W]-a[q+W])/(2*st),l=1/Math.hypot(nx,1,nz);Q[k]=nx*l;Q[k+1]=l;Q[k+2]=nz*l}
    const drop=st*.9+1;this.rim.forEach((r,k)=>{const d=(B+k)*3;P[d]=P[r*3];P[d+1]=P[r*3+1]-drop;P[d+2]=P[r*3+2];Q[d]=Q[r*3];Q[d+1]=Q[r*3+1];Q[d+2]=Q[r*3+2]});
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('uv',this.uv);g.setIndex(this.index);
    g.boundingSphere=new T.Sphere(new T.Vector3(s/2,(y0+y1)/2,s/2),Math.hypot(s*.71,(y1-y0)/2+drop));
    const m=new T.Mesh(g,this.material(this.paint(x,z,s)));m.position.set(x,0,z);m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();m.visible=false;this.scene.add(m);
    const c={m,x,z,s,y:(y0+y1)/2,used:0};this.chunks.set(key,c);return c}
  // Pick the wanted set of chunks; keep a parent on screen until all four children are ready.
  update(cam,budget){const now=++this.stats,want=[],cx=cam.x,cz=cam.z,cy=cam.y;for(const c of this.chunks.values())c.m.visible=false;
    const get=(x,z,s)=>this.chunks.get(s*1e8+(z/LEAF|0)*1e4+(x/LEAF|0));
    const go=(x,z,s)=>{if(x>=G.WX||z>=G.WZ)return true;const dx=Math.max(x-cx,0,cx-x-s),dz=Math.max(z-cz,0,cz-z-s),own=get(x,z,s),dy=own?Math.max(0,Math.abs(cy-own.y)-s*.3):0,d=Math.hypot(dx,dz,dy);
      if(own)own.used=now;
      if(s>LEAF&&d<s*this.split*.62){const h=s/2,k=[[x,z],[x+h,z],[x,z+h],[x+h,z+h]];let ok=true;for(const q of k)if(q[0]<G.WX&&q[1]<G.WZ&&!get(q[0],q[1],h)){ok=false;want.push([d,q[0],q[1],h])}
        if(ok){for(const q of k)go(q[0],q[1],h);return true}}
      if(own){own.m.visible=true;return true}want.push([d-1e6,x,z,s]);return false};
    for(let z=0;z<G.WZ;z+=8192)for(let x=0;x<G.WX;x+=8192)go(x,z,8192);
    want.sort((a,b)=>a[0]-b[0]);const t0=performance.now();let n=0;for(const w of want){this.build(w[3]*1e8+(w[2]/LEAF|0)*1e4+(w[1]/LEAF|0),w[1],w[2],w[3]);n++;if(performance.now()-t0>budget)break}
    if(now%120===0)for(const [k,c] of this.chunks)if(now-c.used>600&&c.s<8192){this.scene.remove(c.m);c.m.geometry.dispose();c.m.material.map.dispose();c.m.material.dispose();this.chunks.delete(k)}
    this.pending=want.length-n;return this.pending}
}
