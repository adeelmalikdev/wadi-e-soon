# cam3.sh DIR : run beside walls, past doors and round corners on both floors, turning the view; counts views cut by a wall or taken from behind one
cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; 
for k in "gr','yard" "gu','wash" "wall','bound";do PRE="window.RK=['$k'];1" node tools/tests/ev.js ${1:-game} x 0 -$2cam "$(cat tools/tests/camtest.js)" & done; wait
