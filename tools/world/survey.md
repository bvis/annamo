# Barcelona roof survey and camera checks

ICGC [LiDAR Territorial v3r1](https://www.icgc.cat/ca/Geoinformacio-i-mapes/Dades-i-productes/Elevacions/Elevacions-territorial/LiDAR-Territorial), 2021–2023 coverage, Institut Cartogràfic i Geològic de Catalunya, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The street tiles contain derived estimates. Raw point clouds stay offline.

## Roof shapes across Barcelona

After rebuilding the street tiles, regenerate the roof catalogue from the repository root.
Use a separate cache from the six-sheet height survey below. Its NumPy files have a different format.

```bash
uv sync --project tools --group lidar
source tools/.venv/bin/activate
python tools/tests/test_fit_roofs.py
python tools/fetch/roof_points.py /path/to/roof-cache --jobs 3
OPENBLAS_NUM_THREADS=1 python tools/world/fit_roofs.py /path/to/roof-cache
node --test tests/roof.test.mjs
```

The downloader needs curl. Budget about 52 GB of traffic for the 2021–2023 coverage.
It checks each LAZ against the size listed by ICGC, writes a local point cache and
removes the LAZ. Run the same command to resume. Each worker holds at most one raw
sheet on disk. Use a fresh cache when changing editions.

The fitter reads the actual unit polygons, including courtyards, through the same
coordinate transform as the municipal map. It samples one building return per 50 cm
cell and joins neighbouring sheets before fitting. A 55 cm margin avoids walls and
vegetation near the eaves. At least 30 cells and half of the interior area must be
represented. Where a whole sheet lacks building returns, it tries unclassified
and overlapping flight returns inside footprints. These require at least 60 cells,
72% coverage, a median height within 3.5 m of the map and an 80th-percentile
absolute error at most 10 cm.

A nearly level surface stays flat. For other roofs the fitter compares a single plane,
a gable with an adjustable ridge, two to four parallel gables and, for convex buildings,
a hip. It downweights outliers and checks the packed model against all sampled cells.
For a slope to qualify, 80% of the returns must fall within 18 cm of the surface.
Its error must improve on the flat fit by at least 45% and 10 cm. Uncertain fits
leave the existing geometry alone. These are geometric estimates. A stepped
terrace can resemble a slope and a roof with many dormers may have no clear fit.

The cache's `survey.csv` gives one row per unit. Tile and zero-based unit index
locate the exact volume. Plot IDs can repeat. Eave and peak are fitted elevations
in metres in the scan's vertical datum. Pitch is in degrees. The slope axis runs
clockwise from game east towards south. For a gable the ridge runs perpendicular
to that axis, offset in metres from the mean of the exterior vertices. Coverage
is a fraction and the residual is the 80th percentile in metres. Empty fields
mean the model was unavailable or rejected.

The survey writes `cities/barcelona/roofs.json`. Both the dev server and the production build attach each tile's rows to its street file. The browser fetches them as you approach, with no separate request. Run `node --test tests/roof_tiles.test.mjs` to check the packing. Each row holds a check on
the plot and outline, shape (0 hip, 1 single plane, 2 gable, 3 repeated gables),
grade in thousandths and, where needed, axis in tenths of a degree and ridge
offset in centimetres or span count. The renderer anchors the measured shape to
the existing walls to preserve the alignment of windows and doors. Photographic
fronts, bespoke landmarks, canopies, setbacks and the distant skyline keep their
own geometry. The factory renderer accepts strip profiles and retains its own
roof for hips. The automated survey does not change the building heights from
the separate pass below.

## Reproduce the six-sheet pass

Use Python 3, numpy, shapely 2, laspy and lazrs. Start with freshly built tiles after restoring the reviewed Catastro corrections and installing the photographic façades. Allow about 2 GB of temporary space. From the repository root in Bash:

```bash
work=$(mktemp -d)
for id in 429581 429583 431581 432580 432581 433583; do
  base=https://datacloud.icgc.cat/datacloud/lidar-territorial/laz_unzip
  folder=full10km${id:0:2}${id:3:2}
  curl --fail --retry 3 "$base/$folder/lidar-territorial-v3r1-full1km$id-2021-2023.laz" -o "$work/$id.laz" || exit 1
  python tools/fetch/lidar_grid.py "$work/$id.laz" || exit 1
done
python tools/tests/test_roof_survey.py
python tools/world/roof_survey.py "$work"/*.npy
python tools/world/roof_survey.py "$work"/*.npy --write
```

The dry run prints the sheet, usable measurements, corrections and median difference in decimetres. Each grid cell averages at least two returns of the same class. The median of building cells inside the footprint, inset 1.3 m, estimates the roof plane. Ground returns check the municipal base elevation. The pass skips sparse or sloping roofs, sheet boundaries, public buildings, photo-covered addresses and complex wall chains.

A volume can rise by 0.7–4.7 m. Lowering a roof can expose a neighbour whose hidden walls were removed by the city builder. That needs a coordinated rebuild. The current pass leaves those cases alone. Floor counts are estimates using standard storey spacing. The distant skyline, rooftop fittings and façades remain approximations.

## Fixed camera checks

Start the production preview and use Playwright with Chromium.

```bash
python tools/checks/compare_views.py /tmp/bcn-views --quality low --software --chromium /usr/bin/chromium
```

The five street positions, view bearings and survey IDs live in `views.json`. Each image pair has the same centre. The municipal orthophoto covers 100 × 100 m with north up. Check street alignment, presence of medians, tree cover and massing. Use street photographs separately for colours, windows and signage. Orthophotos are from Ajuntament de Barcelona, CC BY 4.0. Pass a new output directory when changing positions.

## Whole playable area

The city pass extends the six-sheet pilot. It uses mapped building footprints
to choose ICGC sheets. A sheet with no class 6 building points cannot supply
roof measurements. The process leaves unsupported geometry in place.

Start from the reviewed world tiles, with Shapely 2, NumPy, laspy 2.5+ and
lazrs installed. Run the pavement audit once on the original map. The audit
uses the traffic graph in the tiles, so it cannot identify absent streets or
decide the legal status of a shared street. Check any street-specific changes
against current municipal mapping.

```bash
set -eu
work=$(mktemp -d)
python tools/passes/road_audit.py --write
python tools/fetch/survey_area.py > "$work/ids"
while read -r id; do
  base=https://datacloud.icgc.cat/datacloud/lidar-territorial/laz_unzip
  folder=full10km${id:0:2}${id:3:2}
  curl --fail --retry 3 "$base/$folder/lidar-territorial-v3r1-full1km$id-2021-2023.laz" -o "$work/$id.laz"
  python tools/fetch/lidar_grid.py "$work/$id.laz"
  unlink "$work/$id.laz"
done < "$work/ids"
python tools/tests/test_roof_survey.py
python tools/tests/test_city_survey.py
python tools/world/city_survey.py "$work" --write
python -c 'from pathlib import Path
import json
for f in Path("public/world").glob("far-*.json"):
    print(*json.loads(f.read_text()))' > "$work/keys"
python tools/world/skyline.py "$work/keys"
```

The pass accepts reductions of 0.7–4 m only on fully exposed volumes, checking
the entire wall chain down to ground level. It also looks for an elevated,
connected flat patch inside a larger roof. The rectangular fit must have at
least 88% support from the cells inside it. The game adds the measured upper
volume and leaves the lower part visible as a terrace. This is a conservative
approximation, with no attempt to infer railings or furniture from roof points.
The optional tile field `setbacks` maps unit indices to the rise and four
absolute tile-local corners in decimetres. Regenerate it if reordering units.
The distant silhouette keeps its existing 3 m height quantization.
