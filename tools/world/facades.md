# How the buildings got their looks
AREA is `sepulveda` or `sagrada`.
1. `photos/mp.py` lists Mapillary photographs with a solved camera position; `fac.py` pairs each street wall with those that face it.
2. `dl.py` downloads them, `rect.py` straightens each onto its wall, `best.py` keeps the clearest, `sheets.py` lays them out in numbered sheets.
3. The sheets were read by eye into `data/seen-AREA.txt`, one wall a line: `wall code bays floors crown bay color`.
4. `python cities/barcelona/tools/facades.py squares_dir out.json`, run from the top of the repository, finds each photographed house again by where its front stands and writes `facades.json`, which goes with the rest of the city in `public/world/`.

`code` is openings, material and balconies.
Openings: d tall balcony window, a arched, o ornate, w plain window, W glass from side to side, g office glass, s white shutters.
Material: p plaster, b brick, s stone, t panels, B brick on a stone foot, Z zigzag brick.
Balconies: i iron, c continuous iron, s solid, S continuous solid, r rail or glass, m alternate bays, n none.
Crown: f flat, b balustrade, g gable, m mansard. Floors 0 = could not be counted. Color letters are in `facades.py`.

The scripts in `photos/` keep their working files in the current folder and still hold local paths. A Mapillary token is needed.
`photos/near.py` finds the closest, sharpest views, `orig.py` fetches them full size, and `parts.py` cuts out the windows, doors, shutters and shopfronts used in the game. The Monumental bullring (`cities/barcelona/drawings/monumental.js`) and the Mercat de Sant Antoni (`cities/barcelona/drawings/santantoni.js`) were drawn after them too.
