#!/bin/bash
# The Rondas, their ramps and the city's road tunnels, from OpenStreetMap and the municipal map into public/world. About two minutes once the sources are there.
#   ways     which roads they are, from WORK/Barcelona.osm.pbf (an extract of OpenStreetMap)
#   levels   spot heights of the municipal topographic map round them, asked once and kept in WORK/mtm
#   heights  how high every road runs: a least squares fit of levels, clearances and gentle grades; and the ground without the cuttings
#   ribbons  their surfaces, forks shared out lane by lane, medians and the street bridges over them
#   shapes   triangles, walls, barriers and mouths
#   squares  all of it written into the squares, with whatever stood in the way taken out
#   sheets   the big map
# The Barcelona rebuild takes this snapshot just before adding the Rondas.
set -eu
W=${RONDAS_WORK:-"$(dirname "$0")/../../../.rondas"}
PY=${PYTHON:-python3}
for f in city heights ages; do
  [ -s "$W/before/$f.json" ] || {
    echo "Missing $W/before/$f.json. Run cities/barcelona/tools/rebuild.py before --build NEW_DIRECTORY or supply a pre-Rondas world." >&2
    exit 1
  }
done
export RONDAS_WORK="$(cd "$W" && pwd)"
W=$RONDAS_WORK
cd "$(dirname "$0")"
"$PY" ../../../cities/barcelona/tools/rebuild.py verify --world "$W/before" --before
mkdir -p "$W/after"
[ -s "$W/ways.json" ] || "$PY" ways.py
"$PY" levels.py
for s in heights ribbons shapes squares; do echo "== $s"; "$PY" "$s.py"; done
"$PY" ../../../cities/barcelona/tools/rebuild.py verify --world "$W/after"
"$PY" sheets.py
cp "$W"/after/*.json ../../../public/world/
cd ../../..
"$PY" tools/passes/restand.py
