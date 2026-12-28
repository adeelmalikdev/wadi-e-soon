// Getting in and out: walk round to the driver's door, take the handle, open it, sit down, pull it shut. Pakistan drives on the left, so the driver sits on the right.
import * as T from '../lib/three.module.min.js';
import {clamp} from './geo.js';
import {collide,floorAt} from './build.js';
import {sitIn,stand} from './actors.js';
const ez=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,wrap=e=>((e+Math.PI)%6.28319+6.28319)%6.28319-Math.PI;
export class Boarding{
  constructor(c){this.c=c;this.s=null;this.shut=null;this.q=new T.Vector3()}
  at(v,x,z){const s=Math.sin(v.yaw),c=Math.cos(v.yaw);return{x:v.x+x*c+z*s,z:v.z-x*s+z*c}}
  loc(v,x,z){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),dx=x-v.x,dz=z-v.z;return[dx*c-dz*s,dx*s+dz*c]}
  spot(v){const m=v.m,D=m.door;return D?[-(m.wid+.4),D.z0+.02]:m.kind==='bike'?[.58,-.28]:[.9,.1]}
  get busy(){return!!this.s}
  get locked(){return!!this.s&&this.s.ph!=='walk'}
  start(v){const P=this.c.P,st=this.spot(v),w=this.at(v,...st),o={x:w.x,z:w.z};if(this.shut)this.endShut();if(!v.lake&&(collide(o,.3,v.y+.2)||Math.abs(v.vx)+Math.abs(v.vz)>1)||P.air||P.swim)return false;
    let path=[];const m=v.m;if(!v.lake){const[u,z]=this.loc(v,P.x,P.z),W=m.wid+.2,L=m.spec.len+.15,of=m.off||0,hit=(a,b)=>{for(let t=0;t<=1;t+=.04){const x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)-of;if(Math.abs(x)<W&&Math.abs(y)<L)return true}return false},len=p=>p.reduce((s,q,i)=>i?s+Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
      const a=[u,z];if(!hit(a,st)||m.kind==='bike'&&Math.abs(u)<.3)path=[st];else{let b=1e9;for(const e of[of+L+.5,of-L-.5]){const k=Math.sign(u||1)*(W+.35),c1=[k,e],c2=[Math.sign(st[0])*(W+.35),e];let p=hit(a,c2)?[a,c1,c2,st]:[a,c2,st];const l=len(p);if(l<b){b=l;path=p.slice(1)}}}}
    this.s={v,ph:v.lake?'grab':'walk',t:0,path,st,stuck:0,total:0};return true}
  cancel(){const P=this.c.P,M=P.m;M.reach=null;M.handW=M.footW=1;M.bs=0;M.crouch=0;if(this.s&&this.s.v.m.door)this.s.v.m.door.set(0);this.s=null}
  // One step of the sequence. Returns true while it owns the player.
  update(dt,moving){this.tickShut(dt);const s=this.s;if(!s)return false;const{P,snd,scene}=this.c,v=s.v,m=v.m,D=m.door,M=P.m;s.t+=dt;s.total+=dt;
    if(s.ph==='walk'){if(moving){this.cancel();return false}const g=s.path[0],w=this.at(v,g[0],g[1]),dx=w.x-P.x,dz=w.z-P.z,d=Math.hypot(dx,dz),last=s.path.length===1,sp=last?Math.min(2.1,.55+d*1.9):2.4;
      if(d<(last?.07:.35)){s.path.shift();if(!s.path.length){s.ph='grab';s.t=0}}else{const k=Math.min(1,sp*dt/d),o={x:P.x+dx*k,z:P.z+dz*k};collide(o,.25,P.y);const mv=Math.hypot(o.x-P.x,o.z-P.z)/Math.max(dt,1e-4);if(mv<sp*.3)s.stuck+=dt;P.x=o.x;P.z=o.z;P.speed=mix(P.speed,mv,1-Math.exp(-dt*9));const f=d<.4&&last?v.yaw+(st0(s)):Math.atan2(dx,dz);P.face+=wrap(f-P.face)*(1-Math.exp(-dt*9))}
      if(s.stuck>1||s.total>9){s.ph='grab';s.t=0}this.ground(dt);return true}
    const side=D?1:m.kind==='bike'?-1:0,face=v.yaw+side*Math.PI/2;
    if(s.ph==='grab'||s.ph==='open'){P.speed=mix(P.speed,0,1-Math.exp(-dt*12));P.face+=wrap(face-P.face)*(1-Math.exp(-dt*10));this.ground(dt);
      if(!D){if(m.kind==='bike'){m.updateMatrixWorld();this.q.set(.31,1.02,.3).applyMatrix4(m.matrixWorld);M.reach={p:this.q,w:ez(Math.min(1,s.t/.35)),left:false}}if(s.t>.38||v.lake)this.sit(s);return true}
      const a=s.ph==='open'?Math.min(1,s.t/.55):0;D.set(ez(a)*1.12);D.grip(this.q);M.reach={p:this.q,w:s.ph==='grab'?ez(Math.min(1,s.t/.34)):1-ez(clamp((a-.7)/.3,0,1)),left:false};
      if(s.ph==='grab'&&s.t>.42){s.ph='open';s.t=0;snd.hiss(.05,.25,1900)}else if(s.ph==='open'&&s.t>.6)this.sit(s);return true}
    if(s.ph==='in'){const T0=D?.95:v.lake?.7:.8,u=Math.min(1,s.t/T0);this.pose(s,u,dt);if(u>=1){sitIn(M,m);M.handW=1;M.footW=1;M.bs=0;M.crouch=0;s.ph=D?'close':'done';s.t=0;if(!D)this.s=null}return true}
    if(s.ph==='close'){const a=Math.min(1,s.t/.45);D.set((1-ez(a))*1.12);D.inner(this.q);M.reach={p:this.q,w:Math.sin(Math.min(1,a*1.02)*Math.PI),left:false};if(a>=1){D.set(0);M.reach=null;snd.thud(3.2);this.s=null}return true}
    if(s.ph==='stop'){if(Math.abs(v.speed||0)<.5){v.vx=v.vz=0;s.ph=D?'push':'out';s.t=0}return true}
    if(s.ph==='push'){const a=Math.min(1,s.t/.45);D.set(ez(a)*1.12);D.inner(this.q);M.reach={p:this.q,w:Math.sin(Math.min(1,a+.05)*Math.PI),left:false};if(!s.k){s.k=1;snd.hiss(.05,.25,1900)}if(a>=1){M.reach=null;s.ph='out';s.t=0}return true}
    if(s.ph==='out'){const T0=D?.95:.75,u=Math.min(1,s.t/T0);this.pose(s,1-u,dt);if(u>=1){const w=this.at(v,...s.st);this.c.detach(w.x,w.z,face);M.crouch=0;M.bs=0;M.handW=M.footW=1;this.s=null;if(D)this.shut={v,t:0}}return true}
    return true}
  sit(s){const{P,snd}=this.c,M=P.m,m=s.v.m;s.ph='in';s.t=0;M.reach=null;s.y0=P.y-s.v.y;sitIn(M,m);s.seat=M.position.clone();s.lean=M.lean;s.pose=M.pose;M.bs=2.6;M.unlock();this.c.attach(s.v);this.pose(s,0,0)}
  // u runs from standing by the door (0) to seated (1)
  pose(s,u,dt){const M=this.c.P.m,m=s.v.m,D=m.door,side=D?1:m.kind==='bike'?-1:0,k=ez(clamp((u-.12)/.88,0,1)),e=ez(clamp((u-.3)/.7,0,1)),bike=m.kind==='bike';
    M.position.set(mix(s.st[0],s.seat.x,k),mix(s.y0,s.seat.y,e)+(bike?Math.sin(e*Math.PI)*.16:D&&m.floor?0:0),mix(s.st[1],s.seat.z,ez(clamp(u*1.5,0,1))));M.rotation.set(0,side*Math.PI/2*(1-ez(clamp((u-.25)/.6,0,1))),0);
    const seated=u>.36;M.lean=seated?s.lean:0;M.crouch=D&&!seated&&m.spec.len<3?u*1.6:0;M.footIK=0;M.handW=M.footW=ez(clamp((u-.72)/.28,0,1));M.updateMatrixWorld(true);M.anim(dt,seated?0:.5*u,seated?s.pose:'')}
  leave(v){if(this.s)return;const m=v.m,st=this.spot(v),w=this.at(v,...st);if(v.lake)return false;const o={x:w.x,z:w.z};if(Math.abs(v.speed)<.6&&collide(o,.3,v.y+.2))return false;const M=this.c.P.m;sitIn(M,m);this.s={v,ph:'stop',t:0,total:0,st,seat:M.position.clone(),lean:M.lean,pose:M.pose,y0:0};M.bs=2.6;return true}
  tickShut(dt){const q=this.shut;if(!q)return;q.t+=dt;const a=clamp((q.t-.12)/.42,0,1),D=q.v.m.door,P=this.c.P;D.set((1-ez(a))*1.12);if(P.speed<.6&&!this.s){D.grip(this.q);P.m.reach={p:this.q,w:Math.sin(a*Math.PI),left:false}}else P.m.reach=null;if(a>=1)this.endShut()}
  endShut(){const q=this.shut;this.shut=null;q.v.m.door.set(0);this.c.P.m.reach=null;this.c.snd.thud(3)}
  ground(dt){const P=this.c.P,g=floorAt(P.x,P.z,P.y+.05);P.y=mix(P.y,g,1-Math.exp(-dt*18));P.vy=0;P.air=false;const M=P.m;M.position.set(P.x,P.y,P.z);M.rotation.set(0,P.face,0);M.updateMatrixWorld();M.footIK=1;M.anim(dt,P.speed,'')}
}
const st0=s=>(s.v.m.door?1:-1)*Math.PI/2;
