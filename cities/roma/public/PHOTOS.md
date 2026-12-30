# Photographs inside the game
`src/tex/parts.webp` holds windows, doors, shutters and shopfronts cut from these Mapillary photographs, straightened, color-balanced and in places mirrored or extended.
They are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so is that file.

- [1135593841862685](https://www.mapillary.com/app/?pKey=1135593841862685) by toniserra: doo4, shu8, sho7
- [1166819358887942](https://www.mapillary.com/app/?pKey=1166819358887942) by frank984: doo3
- [1172991467563283](https://www.mapillary.com/app/?pKey=1172991467563283) by frank984: sho6
- [1218435060133293](https://www.mapillary.com/app/?pKey=1218435060133293) by frank984: shu1
- [122829089812947](https://www.mapillary.com/app/?pKey=122829089812947) by quicksand: shu4
- [1324379326104025](https://www.mapillary.com/app/?pKey=1324379326104025) by frank984: rol2, gar1
- [1365270985047774](https://www.mapillary.com/app/?pKey=1365270985047774) by frank984: shu6
- [1535362014280671](https://www.mapillary.com/app/?pKey=1535362014280671) by frank984: doo2
- [153680686821067](https://www.mapillary.com/app/?pKey=153680686821067) by rubencarbonero: bay1
- [1729897184375584](https://www.mapillary.com/app/?pKey=1729897184375584) by frank984: arc2, sho9
- [2347466572338231](https://www.mapillary.com/app/?pKey=2347466572338231) by frank984: doo6
- [24588973570785778](https://www.mapillary.com/app/?pKey=24588973570785778) by frank984: shu7
- [2575711239451304](https://www.mapillary.com/app/?pKey=2575711239451304) by frank984: rol1, sho2
- [2716495491946804](https://www.mapillary.com/app/?pKey=2716495491946804) by ccossio: woo1
- [3023908307817226](https://www.mapillary.com/app/?pKey=3023908307817226) by frank984: sho3
- [3501475819952759](https://www.mapillary.com/app/?pKey=3501475819952759) by ugz: lou1
- [366872988083221](https://www.mapillary.com/app/?pKey=366872988083221) by quicksand: shu3
- [3738660176268164](https://www.mapillary.com/app/?pKey=3738660176268164) by frank984: cur1, alu1
- [566076249858993](https://www.mapillary.com/app/?pKey=566076249858993) by toniserra: gre2, whi1, shu2
- [734081295609406](https://www.mapillary.com/app/?pKey=734081295609406) by frank984: shu5
- [788339507177366](https://www.mapillary.com/app/?pKey=788339507177366) by toniserra: arc1, doo5
- [806832321799109](https://www.mapillary.com/app/?pKey=806832321799109) by toniserra: bro1, bro2
- [820480773943922](https://www.mapillary.com/app/?pKey=820480773943922) by frank984: sho1
- [827172523052366](https://www.mapillary.com/app/?pKey=827172523052366) by frank984: sho4
- [842421061502649](https://www.mapillary.com/app/?pKey=842421061502649) by frank984: sho5
- [936878990408468](https://www.mapillary.com/app/?pKey=936878990408468) by quicksand: gre1, gre3, doo1, sho8
- [992189494918377](https://www.mapillary.com/app/?pKey=992189494918377) by richlv: lou2

## Rooms behind the windows of homes and offices
`homeRooms.webp` holds 20 views into six indoor panoramas by [ambientCG](https://ambientcg.com), [CC0](https://creativecommons.org/publicdomain/zero/1.0/): IndoorEnvironmentHDRI001 (a flat), IndoorEnvironmentHDRI013 (a lounge), IndoorEnvironmentHDRI003, IndoorEnvironmentHDRI017, IndoorEnvironmentHDRI018 and IndoorEnvironmentHDRI023 (offices and classrooms). Its right half shows the same rooms without their furniture, painted in with LaMa. `homeDepth.webp` was estimated from them with Depth Anything V2 Small.

## Additional shop and home interiors

The 16 alternate shops and 16 additional apartments in `tools/assets/room_sources/` are original AI-generated illustrations for the game. The layouts do not represent specific addresses or businesses. `tools/assets/room_variants.py` combines them with the original sheets, using Depth Anything V2 Small for depth and LaMa to fill the spaces behind objects.

## Posters in the bus shelters

`shelterAds.webp` is drawn by `cities/roma/tools/posters.mjs`, without photographs. The businesses and events on it are invented.

`shopRooms.webp` and `shopBehind.webp` are the shared sheets with two changes by `cities/roma/tools/rooms.py`: the estate agent's large picture is a view from this game, and the flag in the restaurant has Rome's colors.

## Metro stations

Looked at for shapes and colors only; no picture is part of the game. Those of the stations are on Wikimedia Commons, where each page names its author and license.

- Colosseo, line B: [platform](https://commons.wikimedia.org/wiki/File:Rome_Metro_-_Line_B_-_Colosseo_-_Platform_01.jpg), [name and wall, December 2026](https://commons.wikimedia.org/wiki/File:202612_Metropolitana_di_Roma_linea_B_-_Colosseo_01.jpg)
- Colosseo, line C: [walls of the platform](https://commons.wikimedia.org/wiki/File:Colosseo_%28linea_C_della_Metropolitana_di_Roma%29_-_pareti_della_banchina.jpg), [glass doors](https://commons.wikimedia.org/wiki/File:Colosseo_%28linea_C_della_Metropolitana_di_Roma%29_-_binari_e_porte_automatiche.jpg)
- San Giovanni, line C: [platform](https://commons.wikimedia.org/wiki/File:San_Giovanni_%28line_C_platform%29.jpg)
- Repubblica: [platform](https://commons.wikimedia.org/wiki/File:Repubblica_%28banchina%29.jpeg)
- Spagna: [platform](https://commons.wikimedia.org/wiki/File:Station_M%C3%A9tro_Ligne_A_Spagna_-_Rome_%28IT62%29_-_2021-08-29_-_1.jpg)
- Trains of lines A and B: the one standing in the photograph of Spagna, and photographs on [urbanrail.net](https://www.urbanrail.net/eu/it/rom/roma.htm) (Vittorio Emanuele and inside a train, both by Maurits Vink) and [RailPictures](https://railpictures.net/photo/828795/) (line B), all rights reserved
- Trains of line C: photographs on [urbanrail.net](https://www.urbanrail.net/eu/it/rom/roma.htm) (front by Craig Moore, inside by Francesco Barberini) and on the page of its maker, [Hitachi Rail](https://www.hitachirail.com/products-and-solutions/rolling-stock/driverless-trains/rome/), all rights reserved
