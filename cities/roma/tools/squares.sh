#!/bin/sh
# Builds all squares, four at a time.   usage: squares.sh WORK
W=$1; D=$(dirname "$0")/../../..; export CITY=roma; rm -rf "$W/sq"; mkdir -p "$W/sq/log"
python3 -c "import json,sys; [print(*k) for k in sorted({(i//2,j//2) for i,j in json.load(open(sys.argv[1]))['tiles']})]" "$W/plan.json" | xargs -P 4 -L 1 sh -c 'timeout 500 python3 '"$D"'/tools/world/build_world.py "$1" "$2" '"$W/cut $W/survey.pkl $W/heights.npz $W/plan.json $W/sq"' > '"$W"'/sq/log/$1_$2.txt 2>&1 || echo "failed $1 $2"' x
