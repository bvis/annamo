#!/bin/bash
# The Rondas, their ramps and the city's road tunnels, from OpenStreetMap and the municipal map into public/world. About two minutes once the sources are there.
#   ways     which roads they are, from WORK/Barcelona.osm.pbf (an extract of OpenStreetMap)
#   levels   spot heights of the municipal topographic map round them, asked once and kept in WORK/mtm
#   heights  how high every road runs: a least squares fit of levels, clearances and gentle grades; and the ground without the cuttings
#   ribbons  their surfaces, forks shared out lane by lane, medians and the street bridges over them
#   shapes   triangles, walls, barriers and mouths
#   squares  all of it written into the squares, with whatever stood in the way taken out
#   sheets   the big map
# It starts from the squares as they were before the Rondas: commit 078446f, unpacked into WORK/before. After a full rebuild of the city
# (tools/world/build_all.sh) put those squares there instead.
set -e; cd "$(dirname "$0")"; W=${RONDAS_WORK:-$(cd ../../..; pwd)/.rondas}; PY=${PYTHON:-python3}; mkdir -p "$W/after"
[ -d "$W/before" ] || git -C ../../.. cat-file -e 078446f^{commit} 2>/dev/null || { echo "This repository's history lacks commit 078446f. Put the squares from before the Rondas into $W/before by hand (see above)." >&2; exit 1; }
[ -d "$W/before" ] || { mkdir -p "$W/before"; git -C ../../.. archive 078446f public/world | tar x -C "$W/before" --strip-components=2; }
[ -f "$W/ways.json" ] || $PY ways.py
[ -d "$W/mtm" ] || $PY levels.py
for s in heights ribbons shapes squares sheets; do echo "== $s"; $PY $s.py; done
cp "$W"/after/*.json ../../../public/world/
cd ../../..; $PY tools/passes/restand.py
