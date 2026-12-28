cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; S='const l=g.L2W,p=l(-14,-16),q=l(-15,-48);go([p[0],p[1],0,0],"noon");g.look.yaw=Math.atan2(q[0]-p[0],q[1]-p[1]);run(.5);g.cam.fov=22;g.cam.updateProjectionMatrix();window.Y0=g.look.yaw;window.fr=n=>{window.__nr=1;for(let i=0;i<n;i++)g.frame(1/60);window.__nr=0};window.ph=(a)=>{window.__nr=1;for(let i=0;i<120;i++){g.frame(1/60);if(Math.abs(g.P.m.phase()-a)<.02)break}window.__nr=0};window.V=(a,r=3.4,h=.95,d=.85)=>{window.CAMF=()=>{const P=g.P;return[P.x+Math.sin(Y0+a)*r,P.y+h,P.z+Math.cos(Y0+a)*r,P.x,P.y+d,P.z]}};'
node tools/tests/ev.js game mv 2 a "$S;g.K.KeyW=1;fr(100);ph(.02);V(.6)" b "ph(.25);V(1.57)" c "ph(.5);V(2.5)" d "g.K.ShiftLeft=1;fr(150);ph(.05);V(.6)" e "ph(.35);V(1.57)" f "ph(.6);V(2.6)" g "V(-1.2)" h "V(0)" 2>&1 | tail -3
python3 - <<'P'
from PIL import Image
W=Image.new('RGB',(2000,1080))
for i,x in enumerate('abcdefgh'):W.paste(Image.open(f'shots/mv-{x}.jpg').crop((230,0,730,540)),(i%4*500,i//4*540))
W.save('shots/h.jpg')
P
