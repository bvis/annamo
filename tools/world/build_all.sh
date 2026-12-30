#!/bin/sh
# Builds every square of plan.json that has not been built yet, four at a time.   usage: build_all.sh python raw_dir out_dir
P=$1; B=$2; O=$3; mkdir -p "$O/log"
$P -c "import json;[print(*k) for k in sorted({(i//2,j//2) for i,j in json.load(open('$B/plan.json'))['tiles']})]" | while read i j; do [ -f "$O/${i}_$j.json" ] || echo "$i $j"; done |
xargs -P 4 -L 1 sh -c 'timeout 900 '"$P"' "$(dirname "$0")"/build_world.py "$1" "$2" '"$B/cut $B/mtm $B/heights.npz $B/plan.json $O"' > '"$O"'/log/"$1"_"$2".txt 2>&1 || echo "failed $1 $2" >> '"$O"'/log/failed.txt' "$0"
echo done >> "$O/log/failed.txt"
