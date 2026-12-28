cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots
S='const l=g.L2W;window.fr=n=>{window.__nr=1;for(let i=0;i<n;i++)g.frame(1/60);window.__nr=0};window.V=(dx,dy,dz)=>{window.CAMF=()=>{const P=g.P,o=l(0,0),q=l(dx,dz);return[P.x+q[0]-o[0],P.m.position.y+dy,P.z+q[1]-o[1],P.x,P.m.position.y+.8,P.z]}};window.at=(u,v,u2,v2,y)=>{const a=l(u,v),b=l(u2,v2);g.place(a[0],a[1],803.6+y);g.look.yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);g.P.face=g.look.yaw;const A=a;go([a[0],a[1],g.look.yaw,0],"noon");g.place(a[0],a[1],803.6+y);fr(20)};'
node tools/tests/ev.js game st 2 a "$S;at(-19.9,-4.9,-19.9,0,.03);V(-3.2,1,-.6);g.K.KeyW=1;fr(26)" b "fr(8)" c "fr(8)" d "fr(8)" e "for(const k in g.K)g.K[k]=0;at(-19.9,0,-19.9,-6,.55);V(-3.2,1,-.6);g.K.KeyW=1;fr(42)" f "fr(10)" g "fr(10)" h "fr(10)" i "fr(7)" -j "for(const k in g.K)g.K[k]=0;return g.P.y-803.6" 2>&1 | tail -3
python3 - <<'P'
from PIL import Image
W=Image.new('RGB',(2000,1080))
for i,x in enumerate('abcdefgh'):W.paste(Image.open(f'shots/st-{x}.jpg').crop((230,0,730,540)),(i%4*500,i//4*540))
W.save('shots/h.jpg')
P
