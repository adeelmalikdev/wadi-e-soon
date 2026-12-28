// Shared surface photographs (Poly Haven, CC0), packed as two strips and split into texture arrays.
// Layers: 0 dry stony ground, 1 grassy ground, 2 tilled soil, 3 cliff, 4 gravel, 5 brick, 6 mud plaster, 7 rubble wall, 8 dressed stone
import * as T from '../lib/three.module.min.js';
export const LAYERS=9;
async function strip(url,size,aniso,srgb){const b=await createImageBitmap(await(await fetch(url)).blob()),c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(size*size*4*LAYERS);for(let i=0;i<LAYERS;i++){g.drawImage(b,0,i*b.width,b.width,b.width,0,0,size,size);d.set(g.getImageData(0,0,size,size).data,i*size*size*4)}b.close();
  const t=new T.DataArrayTexture(d,size,size,LAYERS);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t}
export async function loadSurfaces(size){const[a,b]=await Promise.all([strip('data/surf.jpg',size,size>512?8:3),strip('data/surfh.jpg',Math.min(size,512),size>512?4:2)]);return{uSurf:{value:a},uSurfH:{value:b}}}
// surf(): colour relative to the photo's own average, so satellite colour or paint still decides the hue.
export const SURF=`precision highp sampler2DArray;uniform sampler2DArray uSurf,uSurfH;
vec3 surf(vec2 u,float l){vec3 c=texture(uSurf,vec3(u,l)).rgb;return c*c*4.;}
vec2 surfH(vec2 u,float l){return texture(uSurfH,vec3(u,l)).rg;}
vec3 surf(vec2 u,float l,vec2 dx,vec2 dy){vec3 c=textureGrad(uSurf,vec3(u,l),dx,dy).rgb;return c*c*4.;}
vec2 surfH(vec2 u,float l,vec2 dx,vec2 dy){return textureGrad(uSurfH,vec3(u,l),dx,dy).rg;}
vec3 bumpN(vec3 n,vec3 p,float h,float k){vec3 dx=dFdx(p),dy=dFdy(p);float hx=dFdx(h)*k,hy=dFdy(h)*k;vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);vec3 q=abs(det)*n-g;float l=dot(q,q);return l>1e-24&&l<1e24?q*inversesqrt(l):n;}`;
