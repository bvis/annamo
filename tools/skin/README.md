# House fronts from street photographs
Puts merged Mapillary photographs on the houses. The game reads `public/world/skins.json` and `public/world/skin/*.webp` (`src/buildings/skin.js`); a street wall without a picture keeps its drawn front.

`SKIN_WORK` is a working folder with room for about 6 GB, one for each area, and `CITY_RAW` the folder that holds `heights.npz`. `SKIN_SQ` names the squares of the city that the area touches; without it, those round the Sagrada Família. Needs numpy, scipy, opencv-python, shapely, PyMaxflow and rectpack.

    export SKIN_WORK=~/skin/santantoni CITY_RAW=~/city/raw SKIN_SQ="0_0 -1_0 -2_0 0_-1 -1_-1 -2_-1"
    python area.py "Sant Antoni"            # its street fronts, and the open photographs near them
    python sfm.py; python fit2.py; python fit3.py; python bend.py   # point clouds laid on the street walls of the map: a pose for each photograph
    python flatall.py list; python get.py   # the photographs worth having
    python flatall.py                       # every photograph flattened onto the fronts it sees, 40 px a metre
    python mergeall.py                      # for each front the best view of every part; can be stopped and started again
    python finish.py                        # colors, roofline, hidden parts filled from the floors above and below, a mark from 0 to 1
    SKIN_SAGRADA=~/skin/sagrada python pack.py ../../public/world santantoni   # sheets, and the list of all areas together
    SKIN_SAGRADA=~/skin/sagrada python credits.py santantoni "Words about it." # their photographs, in public/PHOTOS.md

`areas/<area>.json` holds what was judged by eye, as front numbers: `yes` and `no` overrule the mark (`min`); of the fronts in `street` only the ground floor is used; those in `lend`, and in `lend_<other area>` from that area's working folder (`SKIN_<OTHER AREA>`), are clean enough to stand in, above a drawn ground floor, for houses without photographs. Houses whose look is known (`facades.json`) and public buildings are never given a stand-in. The numbers hold as long as `public/world` and `SKIN_SQ` stay the same. `first` is the area's first sheet; `.out.json` and `.photos.json` are written by the tools and let one area be packed without the others.

`edges.py` compares the joints between houses in the pictures with those on the map.
