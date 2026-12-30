#!/bin/sh
# The next town beyond the city line, from open data alone: public/world grows by its squares, and nothing outside the plan changes. A few minutes after the downloads.
#   PYTHON=python BASE=dir sh tools/world/town.sh WORK "Sant Adrià de Besòs"
# WORK needs   overture/  Overture's segment building building_part infrastructure land_use land water division_area place of the town and a margin (fetch_overture.py)
#              coast/  Overture's land, land_use and water of the whole seafront, as for beaches.py, water.py and seafront.py, and the list fountains.json
#              relief.npz   what fetch_relief.py makes for the grown map
#              registry/    catastro.py fetch W S E N WORK/registry, in UTM 31N, or `whole` from the files of the town
# A few quarters of a town are named "Badalona: Gorg, Progrés". A town past the edge of the photograph needs tools/world/widen.py on BASE first.
# BASE is public/world from before. WORK/plan.json is made if it is not there; look at it before going on.
set -e; P=${PYTHON:-python}; W=$1; O=public/world; R=$W/registry; B=${BASE:?}
[ -f "$W/plan.json" ] || { $P tools/world/registry_survey.py plan "$W/overture" "$W" "$2"; echo "look at $W/plan.json, then run this again"; exit; }
[ -f "$R/level.json" ] || $P tools/fetch/catastro.py heights "$R" "$W/plan.json"
mkdir -p "$W/sq" "$W/roads" "$W/spots"
$P tools/world/registry_survey.py survey "$W/overture" "$R" "$W"
$P tools/world/extend.py heights "$W/spots" "$W/relief.npz" "$W/plan.json" "$W/heights.npz" "$B" "$W/coast/land.json"
$P tools/world/cut_city.py "$W/ov" "$W/none" "$W/plan.json" "$W/cut"
$P -c "import json,sys;print(*sorted({(i//2,j//2) for i,j in json.load(open(sys.argv[1]))['tiles']}),sep='\n')" "$W/plan.json" | tr -d '(),' |
  xargs -P 5 -L 1 sh -c "$P tools/world/build_world.py \$0 \$1 $W/cut $W/survey.pkl $W/heights.npz $W/plan.json $W/sq"
$P tools/world/audit.py "$W/sq" --fix
cp "$B"/*.json "$B"/paper* "$B"/ortho* $O/
for f in $O/*_*.json; do [ -f "$B/${f##*/}" ] || rm "$f"; done
$P tools/world/extend.py merge "$B" "$W/sq" $O
$P tools/world/enlarge.py "$B" "$W/plan.json" "$W/heights.npz"
# expressways and bridges
export RONDAS_WORK="$(cd "$W/roads" && pwd)"
$P tools/world/rondas/ways_overture.py "$W/overture" "$R" "$W/plan.json" "$B"
for s in heights ribbons shapes squares; do $P tools/world/rondas/$s.py; done
$P tools/world/rondas/ways_overture.py back "$W/plan.json" "$B"
$P tools/passes/restand.py; $P tools/passes/twins.py --write; $P tools/passes/clear_lanes.py --write
$P tools/world/enlarge.py "$B" "$W/plan.json" "$W/heights.npz"
$P tools/passes/build_lamps.py
$P tools/passes/beaches.py "$W/coast/land.json" --write; $P tools/world/build_water.py "$W/coast/water.json" "$W/coast/fountains.json" --write; $P tools/passes/seafront.py "$W/coast/land_use.json" --write
[ ! -f "${RIVER:-$W}/river.json" ] || $P tools/passes/river.py "${RIVER:-$W}" --write   # counts the points of the grid, which may have grown: RIVER is the WORK of Sant Adrià
$P cities/barcelona/tools/trades_overture.py "$W/overture" "$2" "$B"
# Badalona's waterfront: its quays, then the traffic and the trees there
if [ -f "$W/harbor.npz" ]; then $P tools/passes/harbor.py "$W" --write; $P cities/barcelona/tools/badalona.py; $P cities/barcelona/tools/quay_roads.py --write; $P tools/passes/restand.py; $P tools/passes/twins.py --write; fi
# what stands in the parks
$P cities/barcelona/tools/catalana.py; $P tools/passes/playgrounds.py "$W/play" --write
$P tools/world/enlarge.py keep "$B" "$W/plan.json"
$P tools/world/extend.py shore "$W/coast/land.json"
