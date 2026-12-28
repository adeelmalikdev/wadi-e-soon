cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; export PRE="$(cat tools/tests/spotf.txt);$(cat tools/tests/walkt.js);1"
A=26.565
spir(){ python3 - <<'P'
import math
c=(3.85,-55.6)
def at(a,r):return (c[0]+math.cos(math.radians(a))*r,c[1]+math.sin(math.radians(a))*r)
o=[]
for i in range(1,20):
    if i%2 or i==19: a=223+(19-i)*26;p=at(a,.72);o.append(['s%d'%i,round(p[0],2),round(p[1],2)])
o.append(['landing',1.9,-55.3,4.0]);up=list(o)
f=[['landing',2.3,-55.7,4.0]]
for k in range(1,16):
    a=137-26*(k-1);p=at(a,.72);f.append(['r%d'%k,round(p[0],2),round(p[1],2)])
f+=[['bridge',3.35,-54.5,7.15],['roof',4,-52.5,7.15]]
import json,sys
print(json.dumps(o)+'|'+json.dumps(f))
P
}
IFS='|' read U F <<< "$(spir)"
R1="[['road',-41.6,-104.9],['by the road gate',-44.0,-100.9],['side gate',-45.15,-93.05],['inside',-43.7,-91.3],['drive',-30,-74],['courtyard',-10,-50,.03],['S4 foot',-4.2,-25.5,.03],['S4 top',-1,-25.5,.55],['veranda R',0,-5,.55],['corner',0,0,.55],['veranda L',-20,0,.55],['S2 top',-19.9,-1.5,.55],['S2 foot',-19.9,-4.4,.03],['S3 foot',-4,-4.4,.03],['S3 top',-4,-1.4,.55],['L far',-36.2,0,.55],['S1 top',-39.5,-1.5,.55],['S1 foot',-39.5,-6.4],['S1 low side up',-42.3,-6.4],['S1 low side top',-42.3,-1.5,.55],['S1 low side down',-42.3,-6.4],['courtyard side',-24,-13.2,.03],['stage side',-14,-13.2,.03],['stage',-14,-9.4,.72],['stage off',-22.6,-9.4,.03],['S1 again',-38,-6.4],['S1 up',-38,-1.3,.55],['cafeteria floor',-38.7,1.3,.55],['girls window',-38.0,4.7,.55],['boys window',-38.0,7.4,.55],['floor end',-40.3,9.6,.55],['slab behind',-40.3,11.2,.25],['jump down',-40.3,13.6],['13 back',-48,12,-1.15],['13 mid',-48,3],['13 front',-48,-10],['S1 b',-40.5,-6.4],['S1 c',-40.5,-1.4,.55],['floor c',-38.8,9.5,.55],['jump off the side',-44.4,9.5],['13 round',-48,-10],['S1 d',-40.5,-6.4],['S1 e',-40.5,-1.4,.55],['floor e',-38.8,9.5,.55],['slab',-38.8,11.2,.25],['back to floor',-38.8,9.5,.55],['slab again',-38.8,11.2,.25],['slab far end',10.5,11.2,.25],['slab back',-14,11.2,.25],['off slab',-14,13.4],['playground',-24,21,-1.15],['far corner',14,26],['east side',18.3,-20,0],['front side',14,-57,0],['between the benches',5.6,-60.5],['between the benches 2',5.6,-66],['front ground',2,-75],['gate again',-41,-88]]"
one(){ node tools/tests/ev.js game x 0 "-$1" "return __walk($2)" 2>&1 | grep -v '^0$\|^1$' | tr ',' '\n'; }
[ "$1" = a -o -z "$1" ] && one route "$R1" &
[ "$1" = b -o -z "$1" ] && { P2="[['start',7.2,-58,0],['foot',5.45,-55.5],$(echo "$U"|sed 's/^\[//;s/\]$//'),$(echo "$F"|sed 's/^\[//;s/\]$//'),['roof mid',5,-20,7.15],['roof corner',5,3,7.15],['roof left',-15,1.5,7.15]]"; one S5 "$P2" & }
[ "$1" = c -o -z "$1" ] && one upper "[['landing',1.9,-55.3,4.0],['upper end',1.4,-52.5,4],['upper R',0,-10,4],['upper corner',0,0,4],['upper L',-36,0,4],['back',0,1.5,4],['top of stairs',2.2,1.5,4],['down to platform',6.7,1.5,2.62],['platform far',10.8,.5,2.62],['platform turn',6.7,-.5,2.62],['down to gallery',1.6,-.5,.55],['up first half',6.7,-.5,2.62],['turn left',6.7,1.5,2.62],['up second half',1.6,1.5,4],['out',1.6,-53,4],['landing',1.8,-55.2,4]]" &
[ "$1" = d -o -z "$1" ] && one inner "[['gallery',0,1.4,.55],['passage',3.6,1.5,.55],['front of toilet',6.2,1.5,.55],['toilet',7.4,1.45,.55],['front again',6.2,1.45,.55],['under platform',6.35,-.5,.55],['empty corner',10.6,-.5,.55],['front 3',6.35,-.3,.55],['front 4',6.25,1.4,.55],['left door',5.38,1.9,.55],['washroom',5.4,3.5,.55],['sink 1',7.6,3.6,.55],['sink 2',9.7,3.6,.55],['window',10.8,3.9,.55],['aisle',5.4,3.8,.55],['cubicle 1',5.5,5.35,.55],['in cubicle 1',6.8,5.4,.55],['out',5.5,5.35,.55],['cubicle 4',5.5,9.1,.55],['in cubicle 4',6.8,9.15,.55],['out',5.5,9.1,.55],['door again',5.4,3.4,.55],['passage 2',5.3,1.5,.55],['gallery 2',1.4,1.4,.55],['stair foot',2.3,-.5,.55],['platform',6.7,-.5,2.62],['upper',6.7,1.5,2.62],['top',3.2,1.5,4],['gallery up',1.4,1.5,4],['door up',3.4,1.6,4],['washroom up',3.4,3.4,4],['sink up',7,3.6,4],['window up',10.8,3.9,4],['aisle up',3.4,3.8,4],['cubicle 1 up',3.5,5.35,4],['in 1 up',4.8,5.4,4],['out',3.5,5.35,4],['cubicle 4 up',3.5,9.1,4],['in 4 up',4.8,9.15,4],['out',3.5,9.1,4],['door up again',3.4,3.4,4],['gallery up 2',1.4,1.5,4],['stairs down',3.4,1.5,4],['landing',6.7,1.5,2.62]]" &
[ "$1" = e -o -z "$1" ] && one coolers "[['start',-20,-10],['cooler 5 front',-35.9,-2.9],['round it',-36.6,-3.9],['steps foot',-38.6,-6.4],['steps beside it',-37.7,-1.5,.55],['gallery end',-36.4,.5,.55],['steps down',-38.2,-6.4],['cooler 3 front',-3.3,-48.7],['past it',-3.0,-52],['drive',-27.89,-72.73],['cooler 4 side',-33.24,-70.80],['cooler 4 front',-36.63,-72.56],['between it and the benches',-35.98,-73.14],['back out',-35.14,-69.69]]" &
[ "$1" = e -o -z "$1" ] && one coolersup "[['landing',1.9,-55.3,4.0],['in',1.6,-53.4,4],['cooler 2 front',-1.6,-52.9,4],['right',0,-10,4],['corner',0,0,4],['cooler 1 front',-35.9,-1.6,4],['end beside it',-36.6,-.4,4],['door 216',-35.6,1.9,4]]" &
wait
