#!/bin/bash
# Builds the squares of PLAN_DIR/plan.json that are not there yet, four at a time, and fails if one of them does.
#   build_all.sh PYTHON PLAN_DIR OUT_DIR [SURVEY]
# PLAN_DIR also holds cut/ and heights.npz. SURVEY is what build_world.py reads the houses from: PLAN_DIR/mtm unless named.
set -euo pipefail
export PY=$1 RAW=$2 OUT=$3 SURVEY=${4:-$2/mtm}
mkdir -p "$OUT/log"
"$PY" -c 'import json,sys
for i,j in sorted({(x//2,y//2) for x,y in json.load(open(sys.argv[1]))["tiles"]}):
    print(i,j)' "$RAW/plan.json" |
xargs -r -P 4 -n 2 bash -c '
  file="$OUT/${1}_$2.json"
  [ -s "$file" ] && exit 0
  if ! timeout 900 "$PY" "$(dirname "$0")/build_world.py" "$1" "$2" "$RAW/cut" "$SURVEY" "$RAW/heights.npz" "$RAW/plan.json" "$OUT" > "$OUT/log/${1}_$2.txt" 2>&1 || [ ! -s "$file" ]; then
    rm -f "$file"
    echo "failed $1 $2" | tee -a "$OUT/log/failed.txt" >&2
    exit 1
  fi
' "$0"
