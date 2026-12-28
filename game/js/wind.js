// One wind for the whole world. Gusts are waves that travel across the ground, so a gust that bends the grass reaches the
// flags, then the trees behind them. The same sum is worked out here for things moved by the computer (flags, clothes, sound)
// and in the shaders for things moved by the graphics chip (grass, leaves, branches).
import * as T from '../lib/three.module.min.js';
const D=[.905,.425];   // the way the wind blows, east and a little south
export const WU={uWT:{value:0},uWS:{value:1},uWD:{value:new T.Vector2(...D)},uTr:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,.5))}};
export const wind={t:0,base:1,speed:2.4,
  // strength at a place, about 0 (still) to 1.6 (a strong gust)
  at(x,z){const t=this.t,a=x*D[0]+z*D[1],b=-x*D[1]+z*D[0],w=.5+.5*Math.sin(a*.085-t*.62+Math.sin(b*.05+t*.17)*1.6),v=.5+.5*Math.sin(a*.31-t*1.45+Math.sin(b*.23-t*.31)*1.2);return(.28+.85*w*w+.42*v*w)*this.base},
  // wind in metres a second, turning a little as it goes
  vec(x,z,o){const s=this.at(x,z)*this.speed,k=.28*Math.sin(this.t*.21+x*.02)+.12*Math.sin(this.t*.9+z*.07),c=Math.cos(k),q=Math.sin(k);return o.set((D[0]*c-D[1]*q)*s,0,(D[0]*q+D[1]*c)*s)},
  update(dt,rain=0){this.t+=dt;this.base+=((1+rain*.9)-this.base)*Math.min(1,dt*.3);WU.uWT.value=this.t;WU.uWS.value=this.base}};
// Where people have just walked: grass near these points lies down and slowly gets up again.
const tr=WU.uTr.value;let ti=0,lx=0,lz=0;
export function tread(dt,x,z,on){for(let i=0;i<8;i++)if(i!==ti||!on)tr[i].z*=Math.exp(-dt*1.15);if(!on)return;const e=tr[ti];
  if(Math.hypot(x-lx,z-lz)>.42){ti=(ti+1)%8;lx=x;lz=z;tr[ti].set(x,z,e.z*.75,.55)}const n=tr[ti];n.x=x;n.y=z;n.z+=(1-n.z)*Math.min(1,dt*9)}
export const WIND=`
uniform float uWT,uWS;uniform vec2 uWD;
float gust(vec2 p){float a=dot(p,uWD),b=dot(p,vec2(-uWD.y,uWD.x));float w=.5+.5*sin(a*.085-uWT*.62+sin(b*.05+uWT*.17)*1.6),v=.5+.5*sin(a*.31-uWT*1.45+sin(b*.23-uWT*.31)*1.2);return(.28+.85*w*w+.42*v*w)*uWS;}
`;
