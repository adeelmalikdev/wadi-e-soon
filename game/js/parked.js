// Motorbikes left on their side stands outside the gate, as in Adeel's aerial photo. Five draws each when near, three from further off.
import * as T from '../lib/three.module.min.js';
import {bikeStill,have,paintMat} from './rides.js';
import {ground} from './geo.js';
const COL=['#a01414','#16181c','#a01414','#1b2f5a','#16181c','#8c1212'],NO=['KHB 318','KHB 77','SGD 4502','KHB 901','KHB 1260','MWL 655'];
export class Parked{
  constructor(scene,spots){this.L=[];if(!have())return;spots.forEach(([x,z,yaw],i)=>{const g=new T.Group(),pm=paintMat(COL[i%6],.75),near=bikeStill(pm,NO[i%6],false),far=bikeStill(pm,'',true);g.add(near,far);g.position.set(x,ground(x,z)-.042,z);g.rotation.set(0,yaw,-.17,'YXZ');g.updateMatrixWorld(true);g.traverse(o=>{o.matrixAutoUpdate=false});far.traverse(o=>{if(o.isMesh&&o.name!=='trim'&&o.name!=='paint')o.castShadow=false});scene.add(g);this.L.push({g,near,far,x,z})})}
  update(c,r){for(const b of this.L){const d=Math.hypot(b.x-c.x,b.z-c.z);b.g.visible=d<(r<12?75:160);b.near.visible=d<r;b.far.visible=d>=r}}
}
