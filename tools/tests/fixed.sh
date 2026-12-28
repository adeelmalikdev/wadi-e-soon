# fixed.sh OUT Q : the matching camera positions for before and after pictures
cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; o=$1;q=${2:-1}
FOV=62 bash tools/tests/c.sh $o $q gate -52 -106 1.7 -40 -90 1.6 noon yard -24 -42 1.7 -8 -4 3 noon stage -14 -20 1.7 -30 0 2.5 noon gallery -2.0 -40 2.15 .4 -10 2.1 noon \
 garden -20 -34 1.7 -36 -20 1.2 noon flags -26 -52 1.7 -21 -40 4 noon front -8 -80 1.7 4 -54 4 noon ground -24 24 .6 -10 11 1.5 noon dusk -24 -42 1.7 -8 -4 3 sunset nightg -2.0 -40 2.15 .4 -10 2.1 night
