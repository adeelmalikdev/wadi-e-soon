cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; rm -f shots/c-*.txt
W(){ bash tools/tests/walkc.sh $1 > shots/c-w$1.txt 2>&1; }
(W a;W b;W c) & (W d;W e; PRE="$(cat tools/tests/spotf.txt)" node tools/tests/ev.js game x 0 -d "$(cat tools/tests/doors.txt)" > shots/c-doors.txt 2>&1) & (bash tools/tests/cam3.sh game n > shots/c-cam.txt 2>&1;node tools/tests/turn.js game > shots/c-turn.txt 2>&1; node tools/tests/phone.js game > shots/c-phone.txt 2>&1) & wait
