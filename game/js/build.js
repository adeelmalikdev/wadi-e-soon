// Geometry kit plus every building in the valley. Footprints are the real ones; walls, windows, shopfronts are generated.
import * as T from '../lib/three.module.min.js';
import {SURF} from './surfaces.js';
import {G,HW,hash,rng,ground,roadAt,nearRoad,eachBuilding,clamp,cover,PADS,SITES,noise} from './geo.js';
export const col=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
/* Which openings a wall has is worked out twice, here and in the wall shader, so both must agree to the last bit:
   an integer hash of (wall seed, bay, floor, question). Seeds from OPEN up mark walls whose near openings are real 3D parts. */
export const OPEN=65536,oh=(s,i,f,k)=>{let h=(Math.imul(s,374761393)+Math.imul(i,668265263)+Math.imul(f,1274126177)+Math.imul(k,951274213))>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return((h^(h>>>16))&65535)/65536};
export const WOOD=['#3f706c','#74543a','#54636f','#7d3a2e','#4f6b45','#8a7a5c'],FC={value:0};
// Accumulates quads, boxes, cylinders and domes into one mesh. fac = (style, seed, far end of the face in metres along and up), so the shader knows where the edges are
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.f=[];this.i=[]}
  quad(a,b,c,d,co,st=0,seed=0,u0=0,v0=0,uw,vh){const k=this.p.length/3,ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=d[0]-a[0],fy=d[1]-a[1],fz=d[2]-a[2];let nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    this.p.push(...a,...b,...c,...d);for(let q=0;q<4;q++){this.n.push(nx,ny,nz);this.c.push(...co)}
    uw??=Math.hypot(ex,ey,ez);vh??=Math.hypot(fx,fy,fz);for(let q=0;q<4;q++)this.f.push(st,seed,u0+uw,v0+vh);this.u.push(u0,v0,u0+uw,v0,u0+uw,v0+vh,u0,v0+vh);this.i.push(k,k+1,k+2,k,k+2,k+3)}
  // oriented box: centre x,z; half sizes; angle; y range
  box(x,z,w,d,a,y0,y1,co,st=0,seed=0,top=co,sides=15,bot=false){const c=Math.cos(a),s=Math.sin(a),P=(u,v,y)=>[x+u*c-v*s,y,z+u*s+v*c];
    const q=[[-w,d,w,d],[w,d,w,-d],[w,-d,-w,-d],[-w,-d,-w,d]];
    q.forEach((e,i)=>{if(sides>>i&1)this.quad(P(e[0],e[1],y0),P(e[2],e[3],y0),P(e[2],e[3],y1),P(e[0],e[1],y1),co,st,seed+i*7,0,0)});
    if(top)this.quad(P(-w,d,y1),P(w,d,y1),P(w,-d,y1),P(-w,-d,y1),top,st===2||st===5||st===8?st:0,seed);if(bot)this.quad(P(-w,-d,y0),P(w,-d,y0),P(w,d,y0),P(-w,d,y0),co)}
  lathe(x,y,z,prof,co,seg=16,st=0,sx=1,sz=1){for(let i=0;i<prof.length-1;i++){const[r0,h0]=prof[i],[r1,h1]=prof[i+1];for(let k=0;k<seg;k++){const a=k/seg*6.2832,b=(k+1)/seg*6.2832,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),K=this.p.length/3,L=Math.hypot(r0-r1,h1-h0)||1,ny=(r0-r1)/L,nr=(h1-h0)/L;
      this.p.push(x+ca*r0*sx,y+h0,z+sa*r0*sz,x+cb*r0*sx,y+h0,z+sb*r0*sz,x+cb*r1*sx,y+h1,z+sb*r1*sz,x+ca*r1*sx,y+h1,z+sa*r1*sz);this.n.push(ca*nr,ny,sa*nr,cb*nr,ny,sb*nr,cb*nr,ny,sb*nr,ca*nr,ny,sa*nr);for(let q=0;q<4;q++){this.c.push(...co);this.f.push(st,0,1e4,1e4)}
      const U=6.2832*r0/seg;this.u.push(k*U,h0,(k+1)*U,h0,(k+1)*U,h1,k*U,h1);this.i.push(K,K+2,K+1,K,K+3,K+2)}}}
  dome(x,y,z,r,co,bulge=1.12){const p=[];for(let i=0;i<=9;i++){const t=i/9*Math.PI/2;p.push([r*Math.cos(t)*(1+(bulge-1)*Math.sin(t*2)),r*1.15*Math.sin(t)])}this.lathe(x,y,z,p,co,20);this.lathe(x,y+r*1.13,z,[[.16,0],[.08,.5],[.22,.7],[.05,1],[0,1.8]],col('#d9b04a'),8)}
  // rough boulder: a sphere pushed in and out by noise
  rock(x,y,z,rx,ry,rz,co,seed){const g=new T.IcosahedronGeometry(1,rx>1.2?5:3),p=g.attributes.position;for(let i=0;i<p.count;i+=3){const q=[0,1,2].map(k=>{const a=p.getX(i+k),b=p.getY(i+k),c=p.getZ(i+k),f=.86+.3*noise(a*1.7+seed*9,b*1.7+c*1.3)+.13*noise(a*4+seed,c*4+b*3.3)+.06*noise(a*9.5+c*3,b*9.5+seed)+.03*noise(a*21,b*21+c*9);return[x+a*f*rx,y+(b*f*.55+Math.round(b*f*7+noise(a*3,c*3))/7*.45)*ry,z+c*f*rz]});const K=this.p.length/3;this.quad(q[0],q[1],q[2],q[2],co,12,0);const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],v=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(let k=0;k<4;k++)for(let m=0;m<3;m++)this.n[(K+k)*3+m]=n[m]/l;this.i.length-=3}}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('fac',new T.Float32BufferAttribute(this.f,4));g.setIndex(this.i);g.computeBoundingSphere();return g}
}
// One shared wall material. Styles: 0 plain, 1 plaster house, 2 stone rubble, 3 brick house, 4 stone house, 5 weathered temple stone,
// 6 glow, 7 shop interior, 8 crate of fruit, 9 striped awning, 10 roller shutter, 11 concrete
export function wallMaterial(sky,noiseT,surf,patch=null,std=false){const m=std?new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});if(patch)m.customProgramCacheKey=()=>'campus'+std;m.onBeforeCompile=s=>{s.uniforms.uNight=sky.u.uNight;s.uniforms.uSkyZ=sky.u.uZ;s.uniforms.uSkyH=sky.u.uH;s.uniforms.uNoise={value:noiseT};s.uniforms.uFC=FC;Object.assign(s.uniforms,surf);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 fac;varying vec4 vF;varying vec2 vW2;varying float vNy;varying vec3 vO,vM;').replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(fac.y<-.5)vColor.xyz=color;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vM=normal;vF=fac;vW2=uv;vNy=abs(normal.y);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec4 vF;varying vec2 vW2;varying float vNy;varying vec3 vO,vM;uniform float uNight;uniform vec3 uSkyZ,uSkyH;uniform sampler2D uNoise;uniform float uFC;float gB=0.,gA=1.;${SURF}
      float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float oh(uint s,uint i,uint f,uint k){uint h=s*374761393u+i*668265263u+f*1274126177u+k*951274213u;h=(h^(h>>13))*1274126177u;return float((h^(h>>16))&65535u)/65536.;}
      const vec3 WD[6]=vec3[6](${WOOD.map(c=>'vec3('+col(c).map(v=>v.toFixed(4)).join(',')+')').join(',')});
      float rect(vec2 p,vec2 c,vec2 h,float e){vec2 d=abs(p-c)-h;return 1.-smoothstep(-e,e,max(d.x,d.y));}
      vec3 goods(vec2 q,float s){float row=floor(q.y/.36);vec2 f=vec2(q.x/.17+h1(vec2(row,s))*3.,fract(q.y/.36));vec2 id=vec2(floor(f.x),row);float a=h1(id+s);f.x=fract(f.x);float in_=step(.08,f.x)*step(f.x,.92)*step(.1,f.y)*step(f.y,.5+.38*a);vec3 c=.42+.34*cos(6.283*(a*3.1+vec3(.0,.10,.22))+.4);c=mix(c,vec3(dot(c,vec3(.333))),.25);return mix(vec3(.05,.035,.025),c*c*.8*(.7+.5*f.y),in_)+vec3(.13,.085,.05)*step(f.y,.08);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 glow=vec3(0.);{float st=floor(vF.x+.5);vec2 w=vW2;float px=max(fwidth(w.x),fwidth(w.y)),nr=1.-smoothstep(.03,.16,px),D=length(vViewPosition);float sq=floor(vF.y+.5),sd=sq>=65536.?mod(sq,977.):sq;vec4 n=texture2D(uNoise,w*.11+mod(vF.y,97.)*.137),n2=texture2D(uNoise,w*.9);
      bool wall=vNy<.5;vec3 base=diffuseColor.rgb;
      vec2 ed=vec2(min(w.x,vF.z-w.x),vF.w-w.y);     // metres to the nearest corner, and to the top
      bool ms=st==1.||st==2.||st==3.||st==4.||st==5.||st==11.||st==0.||st>=16.&&st<19.||st==20.;
      if(ms){float ly=st==3.?5.:(st==2.||st==4.)?7.:st==5.?8.:6.,sc=st==3.?.62:(st==2.||st==4.)?.42:st==5.?.36:.33;float tf=1.-smoothstep(.06,.5,px);
        vec3 tx=surf(w*sc,ly);vec2 h=surfH(w*sc,ly);tx=mix(vec3(dot(tx,vec3(.333))),tx,st==1.||st==0.||st>=11.?.35:.7);float k=(st>=18.?.30:st>=16.?.10:st==0.?.45:st==1.||st==11.?.75:.95)*tf;base*=mix(vec3(1.),tx,k);gB=h.x*(st>=18.?.006:st>=16.?.0005:st==1.||st==0.||st==11.?.012:st==3.?.02:.05);gA=mix(1.,h.y,tf*(st==16.||st==17.?.12:1.));
        base*=st>=16.?.92+.16*n.r:.84+.30*n.r;base*=mix(1.,st>=16.?.95+.1*n2.g:.9+.2*n2.g,nr);if(st==5.)base*=.74+.46*smoothstep(.3,.7,n.b);
        if(st>=16.){ // a cared-for building: painted render with a little dust, faint rain marks and few chips
          if(st==16.||st==17.){float dr=texture2D(uNoise,vec2(w.x*.42+.31,w.y*.021)).a;if(wall){base*=1.-(st==17.?.03:.10)*smoothstep(.48,.8,dr);base*=mix(.86,1.,smoothstep(0.,.55,w.y+n.g*.45));float ch=smoothstep(.70,.73,n.r*.55+n2.r*.30+.18*exp(-max(w.y,0.)*2.));if(st==16.)base=mix(base,vec3(dot(base,vec3(.333)))*.72,ch*.6*nr);}else base*=1.-(st==17.?.05:.16)*smoothstep(.5,.8,n.a);}
          if(st==17.)glow=base*(mix(uSkyH,vec3(dot(uSkyH,vec3(.333))),.6)*.30*(1.-uNight)+vec3(1.,.70,.40)*.20*uNight);      // light thrown back up from the bright yard, lamps after dark
          if(st==18.){vec2 j=1.5-abs(fract(w/3.)-.5)*3.,e=max(fwidth(w)*.8,.014),q=1.-smoothstep(e*.6,e*1.6,j);base*=1.-.30*max(q.x*(1.-smoothstep(.02,.16,e.x)),q.y*(1.-smoothstep(.02,.16,e.y)));base*=.93+.12*h1(floor(w/3.))*(1.-smoothstep(.3,1.2,px));base*=1.-.22*smoothstep(.05,.0,abs(n.a-.30))*smoothstep(.55,.66,n2.b*.3+n.g*.7)*nr;base*=1.-.16*smoothstep(.5,.75,n.b);}
          if(st==20.&&wall){float f=fract(w.y/.4)*.4,e=max(px,.012);base*=.90+.2*h1(vec2(floor(w.y/.4),floor(w.x/2.4)+sd));base*=1.-.5*(1.-smoothstep(e,e*2.5,min(f,.4-f)))*(1.-smoothstep(.08,.3,px));gB-=.02*(1.-smoothstep(.0,.03,min(f,.4-f)));base*=1.-.25*smoothstep(.45,.8,texture2D(uNoise,vec2(w.x*.5,w.y*.03)).a);}}
        else if(wall&&st!=0.){
          // rain streaks from the parapet and rising damp
          float dr=texture2D(uNoise,vec2(w.x*.42+sd*.31,w.y*.021)).a;base*=1.-.42*smoothstep(.42,.75,dr)*exp(-max(ed.y,0.)*.55)*step(ed.y,50.);
          // edge wear: render chips off the corners and along the top first, showing the brick underneath
          float ew=.30*exp(-max(min(ed.x,ed.y*1.3),0.)*3.2)+.20*exp(-max(w.y,0.)*1.7);float chip=smoothstep(.60,.64,n.r*.50+n.g*.16+n2.r*.14+ew);
          if(st==1.&&chip>.001){vec3 br=vec3(.40,.20,.13)*mix(vec3(1.),surf(w*.62,5.),.9);base=mix(base,br,chip*mix(.35,1.,nr));gB-=chip*.016;base*=1.-.35*chip*(1.-chip)*4.*nr;}
          else base*=1.+.32*smoothstep(.5,.72,n2.r*.5+ew*1.5)*nr*(st==5.?1.6:1.);
          base*=mix(.70,1.,smoothstep(0.,.9,w.y+n.g*.6));}}
      if(wall&&(st==1.||st==3.||st==4.)&&w.y>=0.){float b=3.3,fl=floor(w.y/3.3);vec2 id=vec2(floor(w.x/b),fl),p=vec2(fract(w.x/b)*b,w.y-fl*3.3);bool real=sq>=65536.;uint su=uint(sq),iu=uint(id.x),fu=uint(max(fl,0.));float h=real?((su&1u)==1u&&fl<.5?1.:oh(su,iu,fu,0u)):h1(id+sd*3.1),e=max(px,.012),va=real?oh(su,iu,fu,2u):1.;
        float vis=1.-smoothstep(.35,1.1,px);bool fit=(id.x+1.)*b<=vF.z+.05;bool door=fl<.5&&h<.3;vec2 c=door?vec2(1.65,1.05):vec2(1.65,1.62),hs=door?vec2(.55,1.05):vec2(.52,.6);
        if(fit&&h<.78&&w.y<6.4){if(real&&D<uFC){vec2 g=abs(p-c)-hs;if(max(g.x,g.y)<0.)discard;}float fr=rect(p,c,hs+.12,e),in_=rect(p,c,hs,e);vec3 dc=real?WD[int(oh(su,iu,fu,1u)*6.)]*.8:h1(id+sd)<.4?vec3(.05,.17,.16):h1(id+sd)<.7?vec3(.17,.09,.045):vec3(.09,.12,.15);vec2 q=p-c;
          float pan=door?max(1.-smoothstep(.012,.03,abs(q.x)),max(rect(abs(q),vec2(.29,.42),vec2(.18,.34),.01)-rect(abs(q),vec2(.29,.42),vec2(.155,.315),.01),0.)):0.;
          float bars=door?0.:max(max(1.-smoothstep(.010,.018,abs(fract(q.x*7.+.5)-.5)/7.),1.-smoothstep(.02,.03,abs(q.x))),1.-smoothstep(.012,.02,abs(q.y-.12)));bars=mix(bars,.22,smoothstep(.01,.04,px));
          vec3 vd=normalize(-vViewPosition);float fz=pow(max(0.,1.-abs(dot(vd,normalize(vNormal)))),3.);vec3 glass=mix(vec3(.018,.022,.026),mix(uSkyH,uSkyZ,.4)*.5,.10+.6*fz);
          vec3 wc=door?dc*(1.25-.8*pan)*(.8+.4*n2.r):mix(glass,dc*1.5,bars);if(!door&&va<.22)wc=dc*(1.-.5*(1.-smoothstep(.01,.03,abs(q.x))))*(.8+.4*n2.r);else if(!door&&va<.32)wc=base*.55;wc*=1.-.6*smoothstep(hs.y-.16,hs.y,q.y);      // shade under the lintel
          base=mix(base,base*1.18+.02,fr*vis);base*=1.-.35*fr*(1.-in_)*smoothstep(.0,.12,-q.y-hs.y+.02)*nr;base=mix(base,wc,in_*vis);gB=mix(gB,-.03,in_*vis);
          if(!door&&va>=.32&&(real?oh(su,iu,fu,3u):h1(id+sd*1.7+4.))<.6)glow=vec3(1.,.62,.24)*in_*(1.-bars*.7)*uNight*1.1*vis;}}
      if(st==14.||st==15.){ // window glass with a curtain behind it, dark or with the lamp on
        vec3 vd=normalize(-vViewPosition);float fz=pow(max(0.,1.-abs(dot(vd,normalize(vNormal)))),3.),fold=.55+.45*sin(w.x*38.+sin(w.y*3.)*1.2),cu=step(.17,abs(w.x-.52)+.06*sin(w.y*5.));vec3 cc=mix(vec3(.30,.16,.12),vec3(.34,.31,.24),step(.5,fract(vO.x*3.7)));
        base=mix(mix(vec3(.012,.014,.016),cc*.16*fold,cu),mix(uSkyH,uSkyZ,.4)*.6,.08+.6*fz);if(st==15.)glow=mix(vec3(1.,.62,.24)*.95,cc*vec3(2.4,1.5,.7)*fold,cu)*uNight*(.75+.3*w.y);}
      if(st==21.)base*=mix(1.,.93+.14*n2.g,nr);
      if(st==19.){vec3 vd=normalize(-vViewPosition);float fz=pow(max(0.,1.-abs(dot(vd,normalize(vNormal)))),3.);base=mix(base,mix(uSkyH,uSkyZ,.4)*.55,.10+.55*fz);}
      if(st==12.){vec3 a=pow(abs(normalize(vM)),vec3(3.));a/=a.x+a.y+a.z;vec3 q=vO*.21;vec3 c=surf(q.zy,3.)*a.x+surf(q.xz,3.)*a.y+surf(q.xy,3.)*a.z;vec2 h=surfH(q.zy,3.)*a.x+surfH(q.xz,3.)*a.y+surfH(q.xy,3.)*a.z;float bd=sin(vO.y*2.6+texture2D(uNoise,vO.xz*.03).r*7.)*.5+.5;c=mix(vec3(dot(c,vec3(.333))),c,.5);base=mix(base,base*vec3(1.12,.86,.72),bd*.7)*c*(.75+.4*texture2D(uNoise,vO.xy*.07).a+.2*bd);base=mix(base,vec3(.10,.13,.05)*c,smoothstep(.45,.7,texture2D(uNoise,vO.xz*.05).b)*smoothstep(.35,.8,vM.y)*.8);gB=h.x*.22;gA=h.y;}
      if(st==6.)glow=base*(.15+uNight*1.6);
      if(st==7.){ // a room behind the opening, traced per pixel, with stocked shelves on three walls
        vec3 P=-vViewPosition,ax=dFdx(P),ay=dFdy(P);vec2 bx=dFdx(w),by=dFdy(w);float dt=bx.x*by.y-by.x*bx.y;dt=abs(dt)<1e-12?1e-12:dt;vec3 T_=normalize((ax*by.y-ay*bx.y)/dt),B_=normalize((ay*bx.x-ax*by.x)/dt),N_=normalize(cross(ax,ay));vec3 v=normalize(P);vec3 r=vec3(dot(v,T_),dot(v,B_),abs(dot(v,N_))+.001);
        vec3 room=vec3(vF.z,vF.w,2.4);vec3 o=vec3(w,0.),t=(mix(vec3(0.),room,step(0.,r))-o)/r;float tm=min(t.x,min(t.y,t.z));vec3 q=o+r*tm;vec3 c;if(tm==t.y)c=r.y>0.?vec3(.32,.30,.26):vec3(.20,.17,.14);else c=q.y>.34?goods(tm==t.z?q.xy:q.zy,sd+(tm==t.z?0.:7.)):vec3(.22,.13,.07);
        float lamp=1.5/(1.+dot(q-vec3(room.x*.5,room.y-.2,1.),q-vec3(room.x*.5,room.y-.2,1.))*.7);base=c*exp(-q.z*.55)*.8;glow=c*lamp*mix(vec3(.16,.13,.10),vec3(1.1,.72,.36),uNight);}
      if(st==8.){if(wall){float f=fract(w.y/.13);base=vec3(.36,.23,.12)*(.6+.6*n2.r)*step(.14,f)*(.8+.3*h1(vec2(floor(w.y/.13),sd)));}else{vec2 g=w/.105;g.x+=mod(floor(g.y),2.)*.5;vec2 i=floor(g),f=fract(g)-.5;float rr=length(f);float ty=h1(i+sd);base=mix(base*.16,base*(.75+.5*ty)*(1.25-1.3*rr*rr*2.)+.14*smoothstep(.2,.0,length(f-vec2(-.12,.14))),1.-smoothstep(.42,.5,rr));base=mix(base,diffuseColor.rgb*.85,smoothstep(.02,.06,px));}}
      if(st==9.){float s=step(.5,fract(w.x/.62));base=mix(base,vec3(.78,.74,.64),s*(1.-smoothstep(.1,.5,px)));base*=.8+.35*n.r;base*=1.-.3*smoothstep(.5,.8,n2.a);}
      if(st==10.){float f=fract(w.y/.085);gB=abs(f-.5)*.03;base*=mix(.82,.6+.8*abs(f-.5),1.-smoothstep(.01,.05,px));base=mix(base,vec3(.22,.11,.06),smoothstep(.62,.72,n2.a*.5+n.a*.35+.28*exp(-w.y*2.5))*.8);}
      diffuseColor.rgb=base;}`)
    .replace('#include <normal_fragment_maps>','{float bd=length(vViewPosition);if(bd<70.)normal=bumpN(normal,-vViewPosition,gB,1.-smoothstep(35.,70.,bd));}')
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gA;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');patch?.(s,std)};return m}

const PLASTER=['#cdbb9c','#d8cbb2','#c3a988','#e2dccd','#b99f7e','#c9b7a0','#d6c3a5','#a9bdb4','#d9b9a0'].map(col),BRICK=['#b08468','#b98f74','#a67a62','#b48a72'].map(col),STONE=['#a8977c','#988a74','#b5a487'].map(col),ROOF=['#a08c72','#b3a084','#92826c','#bdb09a'].map(col);
const CON=col('#b5ac9b'),white=col('#eae6da'),green=col('#2f7d5b'),teal=col('#2a7f86');
/* ---------- shop signs: one atlas of original names ---------- */
const SIGNS=[['وادی شہد','Wadi Honey'],['سون جنرل سٹور','Soon General Store'],['چائے ہوٹل','Chai Hotel'],['تازہ سبزی','Fresh Sabzi'],['کتابیں','Books & Paper'],['درزی','Star Tailors'],['موبائل','Mobile Repair'],['بیکری','Lake Bakery'],['دواخانہ','Dawakhana'],['کریانہ','Kiryana'],['زیتون','Zaitoon Oil'],['ٹائر','Tyre & Puncture'],['دودھ دہی','Milk & Dahi'],['جوتے','Awan Shoes'],['پھل','Fruit Corner'],['سکیسر ٹی','Sakesar Tea']];
export function signTexture(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const g=c.getContext('2d'),P=['#b3261e','#0c5c63','#e2a21c','#22543d','#7a1f4b','#1d3f73','#d2601a','#f1ead8'];
  SIGNS.forEach((s,i)=>{const x=i%2*512,y=(i>>1)*128,b=P[i*3%8],light=b==='#f1ead8'||b==='#e2a21c';g.fillStyle=b;g.fillRect(x,y,512,128);g.strokeStyle=light?'#7a1f1a':'#f3d36b';g.lineWidth=7;g.strokeRect(x+9,y+9,494,110);g.fillStyle=light?'#3a1512':'#fff6dc';g.textAlign='center';g.textBaseline='middle';g.font='700 50px "Noto Naskh Arabic","Noto Sans Arabic","Geeza Pro",Tahoma,sans-serif';g.fillText(s[0],x+256,y+45);g.font='700 28px "Baloo 2",sans-serif';g.fillText(s[1],x+256,y+97)});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

/* ---------- streaming ---------- */
export const solids=new Map();        // 32 m cell -> oriented boxes to bump into
export const CELL=32;export const covers=[];      // roofs too light to stand on, that still keep the rain off
export function addSolid(b,own){const r=Math.hypot(b.w,b.d);for(let j=Math.floor((b.z-r)/CELL);j<=Math.floor((b.z+r)/CELL);j++)for(let i=Math.floor((b.x-r)/CELL);i<=Math.floor((b.x+r)/CELL);i++){const k=j*8192+i;let a=solids.get(k);if(!a)solids.set(k,a=[]);a.push(b);own&&own.push([k,b])}}
// Optional flags k: 1 floor only (steps you walk up), 2 a kerb no vehicle can climb, 4 too thin to block the camera, 8 stops vehicles and nothing else.
export function solid(x,z,w,d,a,y0,y1,k=0){return{x,z,w,d,c:Math.cos(a),s:Math.sin(a),y0,y1,k}}
// Push a circle out of walls. Returns true when something was hit; o.x/o.z are corrected in place.
// who: 0 a person, 1 the camera, 2 a vehicle.
export function collide(o,r,y,h=1.6,who=0){const a=solids.get(Math.floor(o.z/CELL)*8192+Math.floor(o.x/CELL));let hit=false;if(!a)return false;for(const b of a){const k=b.k;if(k){if(who===2){if(k&1&&!(k&2))continue}else if(k&9||who===1&&k&4)continue}if((who===2&&k&10?y>b.y1:y>b.y1-.35)||y+h<b.y0)continue;const dx=o.x-b.x,dz=o.z-b.z,u=dx*b.c+dz*b.s,v=-dx*b.s+dz*b.c,pu=b.w+r-Math.abs(u),pv=b.d+r-Math.abs(v);if(pu<=0||pv<=0)continue;hit=true;let nu=u,nv=v;if(pu<pv)nu=Math.sign(u)*(b.w+r);else nv=Math.sign(v)*(b.d+r);o.x=b.x+nu*b.c-nv*b.s;o.z=b.z+nu*b.s+nv*b.c;o.nx=pu<pv?Math.sign(u)*b.c:-Math.sign(v)*b.s;o.nz=pu<pv?Math.sign(u)*b.s:Math.sign(v)*b.c}return hit}
// Highest walkable surface at or just below y: the ground, or a roof.
export function floorAt(x,z,y){let g=ground(x,z);const a=solids.get(Math.floor(z/CELL)*8192+Math.floor(x/CELL));if(a)for(const b of a){if(b.y1>y+.4||b.y1<=g||b.k&8)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c+dz*b.s)<b.w&&Math.abs(-dx*b.s+dz*b.c)<b.d)g=b.y1}return g}

// Underside of the lowest slab over your head, so a jump stops at the ceiling and never pushes you through a wall.
export function ceilAt(x,z,y){let g=1e9;const a=solids.get(Math.floor(z/CELL)*8192+Math.floor(x/CELL));if(a)for(const b of a){if(b.k&8||b.y0<y+1.2||b.y0>=g)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c+dz*b.s)<b.w+.34&&Math.abs(-dx*b.s+dz*b.c)<b.d+.34)g=b.y0}return g}

export class Buildings{
  constructor(scene,mat){this.scene=scene;this.mat=mat;this.signMat=new T.MeshLambertMaterial({map:signTexture()});this.tiles=new Map();this.near=520;this.far=2600;this.skip=new Set();for(const p of PADS)if(!p.lake)eachBuilding(p.x,p.z,p.r+16,i=>this.skip.add(i));for(const s of SITES)for(const i of s.hid)this.skip.add(i);
    const nau=G.towns.find(t=>t.name==='Naushehra');this.bazaars=G.towns.filter(t=>t.n>250).map(t=>[t.x,t.z,t===nau?900:190])}
  // Everything the walls, the 3D parts and the wall paint need to know about one building.
  shape(i){const B=G.b,x=B.x[i],z=B.z[i],w=B.w[i]/4,d=B.d[i]/4,a=B.a[i]/255*Math.PI,A=w*d*4,f=B.f[i],h=hash(i,3),c=Math.cos(a),s=Math.sin(a),e=[[w,d],[-w,d],[-w,-d],[w,-d]].map(q=>ground(x+q[0]*c-q[1]*s,z+q[0]*s+q[1]*c)),lo=Math.min(...e),hi=Math.max(...e);
    const floors=f===1?1.5:A>70&&h<.24||f===3?2:1,H=A<16?2.5:floors*3.3,top=hi+H;let st,co;if(f===1){st=1;co=white}else if(f===2){st=1;co=col('#e0cda0')}else if(A<16){st=h<.5?3:0;co=h<.5?BRICK[i&3]:PLASTER[i%9]}else if(h<.34){st=3;co=BRICK[i&3]}else if(h<.56){st=4;co=STONE[i%3]}else{st=1;co=PLASTER[i%9]}
    return{i,x,z,w,d,a,A,f,h,c,s,lo,hi,floors,H,top,st,co,par:A<16?.12:.75,seed:f===1||f===2?i%97:0,wall:n=>OPEN+(i%8000)*8+n*2}}
  // The row of shops a building has on its road side, if it is in a bazaar.
  front(i,b=this.shape(i)){if(b.f===1||b.f===2||!this.shop(b.x,b.z))return null;const{x,z,w,d,a,c,s}=b,r=nearRoad(x,z,34,2);if(!r||r.d>=Math.hypot(w,d)+9)return null;const u=(r.x-x)*c+(r.z-z)*s,v=-(r.x-x)*s+(r.z-z)*c,side=Math.abs(u)/w>Math.abs(v)/d?(u>0?1:3):(v>0?0:2),L=side&1?d:w,D=side&1?w:d,n=Math.max(1,Math.floor(L*2/4.2)),W=L*2/n,bays=[];for(let k=0;k<n;k++){const h2=hash(i,k,8);bays.push({m:-L+W*(k+.5),h2,open:h2<.6})}return{side,L,D,n,W,an:a+[0,-Math.PI/2,Math.PI,Math.PI/2][side],bays}}
  shop(x,z){for(const b of this.bazaars)if((x-b[0])**2+(z-b[1])**2<b[2]**2)return true;return false}
  make(key,lod){const R=G.bt.get(key),ox=(key%1000)*512,oz=(key/1000|0)*512,K=new Kit(),S=new Kit(),own=[],B=G.b;
    for(let i=R[0];i<R[1];i++){if(this.skip.has(i))continue;const q0=this.shape(i),{x,z,w,d,a,A,f,h,c,s,lo,hi,floors,H,top,st,co}=q0,seed=i%97,lx=x-ox,lz=z-oz,fr=lod?null:this.front(i,q0),sn=n=>f===1||f===2?seed+n*7:q0.wall(n)+(fr&&fr.side===n?1:0);
      const roof=ROOF[i&3],P=(u,v,y)=>[lx+u*c-v*s,y,lz+u*s+v*c];
      const wall=(w,d,y0,y1,vb)=>{[[-w,d,w,d],[w,d,w,-d],[w,-d,-w,-d],[-w,-d,-w,d]].forEach((q,n)=>K.quad(P(q[0],q[1],y0),P(q[2],q[3],y0),P(q[2],q[3],y1),P(q[0],q[1],y1),co,st,sn(n),0,y0-vb))};
      if(lod){wall(w,d,lo-3,top+.5,hi);K.quad(P(-w,d,top+.4),P(w,d,top+.4),P(w,-d,top+.4),P(-w,-d,top+.4),roof);if(f===1&&w>4)K.dome(lx,top,lz,Math.min(w,d)*.5,green);continue}
      const par=q0.par;wall(w,d,lo-1.5,top+par,hi);K.quad(P(-w,d,top),P(w,d,top),P(w,-d,top),P(-w,-d,top),roof);
      if(par>.5){const t=.2,Y=top+par;[[-w,d,w,d,-w+t,d-t,w-t,d-t],[w,d,w,-d,w-t,d-t,w-t,-d+t],[w,-d,-w,-d,w-t,-d+t,-w+t,-d+t],[-w,-d,-w,d,-w+t,-d+t,-w+t,d-t]].forEach(q=>{K.quad(P(q[0],q[1],Y),P(q[2],q[3],Y),P(q[6],q[7],Y),P(q[4],q[5],Y),co);K.quad(P(q[6],q[7],top),P(q[4],q[5],top),P(q[4],q[5],Y),P(q[6],q[7],Y),co)})}
      if(A>=16&&f!==1&&h>.12)for(let fl=0;fl<floors;fl++)for(const k of w>=d?[-1,1]:[-2,2]){const v=k%2?[0,k*(d+.2)]:[k/2*(w+.2),0],q=P(v[0],v[1],0),y=hi+fl*3.3+2.36;K.box(q[0],q[2],k%2?w*.97:.22,k%2?.22:d*.97,a,y,y+.09,CON,11,seed,CON,15,true)}   // concrete sunshade
      addSolid(solid(x,z,w,d,a,lo-2,top),own);
      if(f===1){this.mosque(K,P,w,d,hi,top,lx,lz,a);continue}
      if(A>45&&h>.3&&h<.75){const tx=(hash(i,5)-.5)*w,tz=(hash(i,6)-.5)*d,q=P(tx,tz,0);K.lathe(q[0],top,q[2],[[.5,.4],[.56,.42],[.56,.62],[.52,.65],[.56,.68],[.56,.9],[.52,.93],[.56,.96],[.56,1.18],[.52,1.21],[.56,1.24],[.55,1.42],[.36,1.6],[.2,1.64],[.2,1.72],[0,1.73]],h<.55?col('#2b4f8a'):col('#23282b'),14);for(const g of[-.36,.36])for(const e of[-.36,.36])K.box(q[0]+g,q[2]+e,.03,.03,0,top,top+.42,col('#4a4d4f'));K.box(q[0],q[2],.45,.45,0,top+.36,top+.41,col('#4a4d4f'))}   // roof tank
      if(A>90&&h>.62){const q=P((hash(i,7)-.5)*w,(hash(i,8)-.5)*d,0);K.box(q[0],q[2],1.3,1.2,a,top,top+2.4,co,0,seed)}      // stair head
      if(fr){const{L,D,W,an,bays}=fr,ca=Math.cos(an),sa=Math.sin(an),Q=(p,o,y)=>[lx+p*ca-o*sa,y,lz+p*sa+o*ca],y=hi,bx=(p,o,hw,hd,y0,y1,cc,st=0,sd=0,top=cc)=>{const e=Q(p,o,0);K.box(e[0],e[2],hw,hd,an,y0,y1,cc,st,sd,top,15,true)},IRON=col('#3b3f42');
          for(const[k,{m,h2,open}]of bays.entries()){const g=W*.42,cc=open?col('#1c1712'):col(['#7d9298','#8d9c8a','#a19d92'][h2*30%3|0]);
            K.quad(Q(m-g,D+.03,y),Q(m+g,D+.03,y),Q(m+g,D+.03,y+2.35),Q(m-g,D+.03,y+2.35),cc,open?7:10,(h2*991)|0);
            // piers and a beam stand proud of the shutter, with the shutter's roll tucked under the beam
            const pw=W*.08;bx(m-W/2+pw/2,D+.12,pw/2,.12,lo-.5,y+2.45,CON,11,k);bx(m+W/2-pw/2,D+.12,pw/2,.12,lo-.5,y+2.45,CON,11,k+3);bx(m,D+.14,W/2,.14,y+2.35,y+2.62,CON,11,k);bx(m,D+.13,g,.09,y+2.14,y+2.35,open?col('#7d8a8e'):cc,open?10:0,k);bx(m,D+.42,W*.47,.42,lo-.4,y+.1,col('#8f8778'),11,k);
            if(open){for(let b=0;b<3;b++)K.box(...(q=>[q[0],q[2]])(Q(m-g*.6+b*g*.6,D+.62,0)),g*.26,.32,an,y+.1,y+.5+.14*(b&1),col('#6b4a2c'),8,b,col(['#c23a22','#e0952a','#6d9a3a','#e8c23a','#a8481f'][(h2*50+b)%5|0]))}
            const ac=col(['#9c2f22','#1f6f63','#24507f','#b98a2a'][(h2*113|0)%4]),aw=open?1.55:.95,ay=open?2.34:2.5;K.quad(Q(m-W*.48,D+aw,y+ay),Q(m+W*.48,D+aw,y+ay),Q(m+W*.48,D+.1,y+2.8),Q(m-W*.48,D+.1,y+2.8),ac,9);K.quad(Q(m-W*.48,D+aw,y+ay-.2),Q(m+W*.48,D+aw,y+ay-.2),Q(m+W*.48,D+aw,y+ay),Q(m-W*.48,D+aw,y+ay),ac,9);
            for(const e of[-1,1]){const X=m+e*W*.47;K.quad(Q(X,D+.1,y+ay-.02),Q(X,D+aw,y+ay-.05),Q(X,D+aw,y+ay),Q(X,D+.1,y+ay+.03),IRON);K.quad(Q(X,D+.1,y+1.95),Q(X,D+aw*.8,y+ay-.05),Q(X,D+aw*.8,y+ay),Q(X,D+.1,y+2.),IRON)}
            const id=(h2*977|0)%16,uu=id%2/2,vv=1-((id>>1)+1)/8;bx(m,D+.08,W*.47,.07,y+2.83,y+3.77,col('#3a3630'));S.quad(Q(m-W*.46,D+.16,y+2.85),Q(m+W*.46,D+.16,y+2.85),Q(m+W*.46,D+.16,y+3.75),Q(m-W*.46,D+.16,y+3.75),[1,1,1],0,0,uu,vv,.5,.125)}}
      else if(A>36&&hash(i,12)<.3&&cover(x,z)!==4||A>50&&hash(i,12)<.12){ // walled yard
        const yd=4.5+hash(i,13)*4,q=[x-s*(d+yd),z+c*(d+yd)];let ok=roadAt(q[0],q[1]).d>yd+4;if(ok)eachBuilding(q[0],q[1],Math.max(w,yd)+7,j=>{if(j!==i)ok=false});
        if(ok){const t=.16,wl=(u,v,hw,hd)=>{const p=P(u,v,0),gx=p[0]+ox,gz=p[2]+oz,g=Math.min(ground(gx+hw*c-hd*s,gz+hw*s+hd*c),ground(gx-hw*c+hd*s,gz-hw*s-hd*c)),y1=Math.max(g+1.9,hi+1.5);K.box(p[0],p[2],hw,hd,a,g-1,y1,co,st===3?2:0,seed);addSolid(solid(gx,gz,hw,hd,a,g-1,y1),own)};
          const L=d+yd*2;wl(-w+t,d+yd,t,yd);wl(w-t,d+yd,t,yd);const gate=1.6,gw=(w*2-gate*2)/2;if(gw>.4){wl(-w+gw/2,L,gw/2,t);wl(w-gw/2,L,gw/2,t)}}}
    }
    const g=new T.Group();g.position.set(ox,0,oz);if(K.i.length){const m=new T.Mesh(K.geo(),this.mat);m.castShadow=!lod;m.receiveShadow=!lod;g.add(m)}if(S.i.length){const m=new T.Mesh(S.geo(),this.signMat);g.add(m)}
    g.updateMatrixWorld();g.matrixAutoUpdate=false;this.scene.add(g);return{g,own,lod}}
  mosque(K,P,w,d,y,top,lx,lz,a){const r=Math.min(w,d);K.box(lx,lz,w+.25,d+.25,a,top+.55,top+.95,green);K.lathe(lx,top,lz,[[r*.52,0],[r*.52,1.5]],white,20);K.dome(lx,top+1.5,lz,r*.52,green);
    const q=[-1,1];for(const k of q){const p=P(k*(w-.9),d-.9,0);if(w>7)K.dome(...(b=>[b[0],top,b[2]])(P(k*w*.62,0,0)),r*.27,white);this.minaret(K,p[0],y-1,p[2],Math.min(20,10+r))}
    const n=Math.max(3,Math.floor(w*2/3.4))|1,W=w*2/n;for(let i=0;i<n;i++){const m=-w+W*(i+.5),g=W*.33;const A=(u,yy)=>{const e=P(u,d+.06,0);return[e[0],yy,e[2]]};const cc=i===(n>>1)?col('#174d3c'):col('#24483f');K.quad(A(m-g,y),A(m+g,y),A(m+g,y+2.3),A(m-g,y+2.3),cc);K.quad(A(m-g,y+2.3),A(m+g,y+2.3),A(m,y+3.1),A(m,y+3.1),cc)}}
  minaret(K,x,y,z,h){K.lathe(x,y,z,[[1,0],[.9,h*.45],[1.35,h*.46],[1.35,h*.49],[.75,h*.5],[.7,h*.8],[1.2,h*.81],[1.2,h*.85],[.6,h*.86],[.55,h*.95]],white,10);K.lathe(x,y+h*.46,z,[[1.37,0],[1.37,h*.03]],green,10);K.dome(x,y+h*.95,z,.72,green)}
  update(cam,budget){const t0=performance.now(),cx=cam.x,cz=cam.z,F=this.far,want=[];for(let j=Math.floor((cz-F)/512);j<=(cz+F)/512;j++)for(let i=Math.floor((cx-F)/512);i<=(cx+F)/512;i++){if(i<0||j<0)continue;const k=j*1000+i;if(!G.bt.has(k))continue;const d=Math.hypot(Math.max(i*512-cx,0,cx-i*512-512),Math.max(j*512-cz,0,cz-j*512-512));if(d>F)continue;const e=this.tiles.get(k),lod=d<(e&&e.lod===0?this.near*1.25:this.near)?0:1;if(!e||e.lod!==lod)want.push([d,k,lod])}
    want.sort((a,b)=>a[0]-b[0]);let n=0;for(const w of want){this.drop(w[1]);this.tiles.set(w[1],this.make(w[1],w[2]));n++;if(performance.now()-t0>budget)break}
    for(const k of [...this.tiles.keys()]){const i=k%1000,j=k/1000|0;if(Math.hypot(Math.max(i*512-cx,0,cx-i*512-512),Math.max(j*512-cz,0,cz-j*512-512))>F*1.15)this.drop(k)}
    return want.length-n}
  drop(k){const e=this.tiles.get(k);if(!e)return;this.scene.remove(e.g);e.g.children.forEach(m=>m.geometry.dispose());for(const[c,b]of e.own){const a=solids.get(c);if(a){const i=a.indexOf(b);if(i>=0)a.splice(i,1);if(!a.length)solids.delete(c)}}this.tiles.delete(k)}
}
