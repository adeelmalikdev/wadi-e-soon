cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; export PRE="$(cat tools/tests/spotf.txt)"
# c.sh OUT Q name u v y  lu lv ly cond ...
o=$1;q=$2;shift 2;a=();while [ $# -gt 0 ]; do a+=("$1" "const l=g.L2W;const p=l($2,$3),t=l($5,$6);window.CAMF=null;if(window.__c!=='$8'+p){window.__c='$8'+p;const bk=3/Math.hypot(t[0]-p[0],t[1]-p[1]);go([p[0]-(t[0]-p[0])*bk,p[1]-(t[1]-p[1])*bk,0,0],'$8');}const Y=803.6;g.cam.position.set(p[0],Y+$4,p[1]);window.__nr=1;for(let i=0;i<3;i++)g.campus.update(.01,g.cam.position,g.P,$q);window.__nr=0;window.CAMF=()=>[p[0],Y+$4,p[1],t[0],Y+$7,t[1]];g.cam.fov=${FOV:-62};g.cam.updateProjectionMatrix();");shift 8;done
node tools/tests/ev.js ${G:-game} $o $q "${a[@]}"
