# RFC 1: Folders by feature, cities as data, then TypeScript

- **Status:** proposed, open for discussion
- **Author:** Andrea (@akira28)
- **Decision needed from:** @theletterf
- **Date:** 28 December 2026

## Summary

1. Sort the files of `src/` into folders, one for each part of the game. Nothing else changes in that step.
2. Make cities data only. A folder in `cities/` says what a city has, `src/` knows how to do it, and what a city has no data for is off.
3. From then on, keep rules apart from drawing, and let dependencies go one way.
4. Bring in TypeScript one file at a time, starting with a small trial. We decide after the trial whether to go on.

Players notice none of this. Each step is useful without the next, so we can stop after any of them.

## Why

`src/` holds 222 JavaScript files side by side. Only `landmarks/` and `subway/` have folders of their own. Names help, but nothing shows which files belong together, or which ones the rest of the game may rely on.

No file says what its functions take and give back. A renamed method or a wrong argument shows up only when a test or a ride happens to pass by it. That matters most when large files are split, as several were this week.

## 1. Folders by feature

| Folder in `src/` | Holds | Examples |
| --- | --- | --- |
| `player` | Scooter, walking, gliding, swinging, courier, tours | `travel.js`, `glide.js`, `courier.js` |
| `traffic` | Cars, bikes and how they drive | `life.js`, `fleet.js`, `courtesy.js` |
| `transit` | Buses and trams, stops, timetable, rides | `buses.js`, `tram.js`, `ride.js` |
| `subway` | The metro, as today | `train.js` |
| `people` | Walkers, dogs, pigeons | `crowd.js`, `streetLife.js`, `dogs.js` |
| `buildings` | Houses, shops, rooms | `city.js`, `house.js`, `shops.js` |
| `landmarks` | As today | `kit.js` |
| `street` | Tiles, ground, kerbs, signs, street furniture | `tiles.js`, `ground.js`, `signs.js` |
| `nature` | Trees, grass, water, beaches | `forest.js`, `greenery.js`, `water.js` |
| `sky` | Weather, sky, seasons | `weather.js`, `sky.js` |
| `ui` | Menu, maps, radio panel | `menu.js`, `bigMap.js` |
| `sound` | Everything one hears | `sound.js`, `synth.js` |
| `render` | Graphics card, post-processing, what is hidden | `post.js`, `gpu.js`, `warm.js` |
| `shared` | Small helpers used everywhere | `numbers.js`, `ring.js`, `land.js` |

`main.js` and `tex/` stay where they are. Files that draw one building, such as `sagrada.js` and `santantoni.js`, could go to `landmarks` rather than `buildings`. JSON files go with the code that reads them. The names are a proposal: which folder a file goes to is easy to change before the move and tedious afterwards.

### What a trial showed

The move was tried on a copy of `main` (029762d), with a script that moves the files and corrects the imports.

- 224 files moved, and imports changed in about 300 files.
- Both cities build. All unit tests pass, once the paths written out in five test files are corrected. The `ride` part of the launch check passes in Barcelona. It was not run for Rome.
- Eleven scripts in `tools/` also have paths into `src/` written out, such as `src/panes.json`. **CI does not notice when these break**, so they have to be corrected and checked by hand. Comments and documents that name files need the same care.
- Branches opened before the move get conflicts in their import lines. Pull requests [12](https://github.com/theletterf/annamo/pull/12) and [20](https://github.com/theletterf/annamo/pull/20) merge cleanly without the move and conflict with it.

### How to do it

- Merge 12 and 20 first, and any other branch that is nearly ready.
- Agree on a quiet moment. Run the script on the `main` of that day.
- One pull request with moves and paths only, so that Git still follows each file's history.
- Any branch still open runs the same script before merging `main`. The script comes with the pull request and is deleted once no branch needs it.

## 2. Cities are data

**A city folder holds data and no functions. If a city has the data for a feature, the feature is on. If not, it is off.**

The radio already works this way. `cities/<city>/radio.js` lists stations, `src/radio.js` plays them, and a city with an empty list has no radio in its menu. Nothing in `src/` asks which city it is running, and that stays so.

### Where we are

| | Barcelona | Rome |
| --- | --- | --- |
| Functions among the values of `facts.js` | 7 | 25 |
| Drawing code in the city's folder | About 110 lines, nearly all lists of what stands where | About 1,100 lines in ten files |
| Where its landmarks are drawn | `src/landmarks/` and files such as `src/sagrada.js` | `cities/roma/` |

So the two cities follow opposite habits today: Barcelona's drawings are in the shared code and Rome's are in its own folder. One shared file, `src/landmarks/steps.js`, even reads Barcelona's `facts.js` directly.

Features are switched off in several ways: an empty list (`RADIO`), `null` (`COURIER`, `NOON`, `FALLS`), a missing name (`PORT`, `FOREST`, `INDUSTRY`), or a stand-in. Rome has no sea, so its data put the coast a thousand kilometres away.

### What changes

**One way to switch a feature on.** A feature reads its own part of the city's data. If that part is missing, the feature adds nothing: no menu entry, no button, no download. Stand-ins such as Rome's faraway coast go. Only a few things are required, such as the name, the start and the words on signs. The test that now asks every city for every name then checks two lists, required and optional.

**Functions in `facts.js` become values.** Some examples:

| Today | As data |
| --- | --- |
| `METRO.trains(line)` picks a train's coat | A table from line to coat. The coats are data already |
| `BUSES.long(operator, line)`, `BUSES.color(operator)` | Lists of lines and colors by operator |
| `quarter(name)` picks the look of a quarter | A list of names and looks, first match wins |
| `at(lon, lat)` turns coordinates into metres | Longitude and latitude in the data, turned by one shared function that reads `frame.json` |

### Things only one city has

This is the hard case. Someone has to write the code that draws the Colosseum or a Roman drinking fountain, and it isn't data. The rule: **the code goes to `src/`, named after what it draws, and the city's data say that it is there, where, and with what measures.**

| Thing | In `src/` | In the city's data |
| --- | --- | --- |
| Rome's metro trains | One train that can wear any coat, as today | The coats, as today |
| Domes of Rome | One function that draws a dome | The list of houses, places, radii and heights, which exists already |
| Monuments from open 3D models | The loader | Name, place, turn and reach, and the model in `public/` |
| Single buildings, such as the Sagrada Família or St Peter's Square | A file each in `landmarks/`, next to those already there | Which one, and where it stands |
| Drinking fountains, lamps, shutters, front doors | A set of named kinds, in `street` and `buildings` | The name of the kind: `fountain: 'nasone'` |
| Who swings on lines | The bodies, in `player` | Which one, and its name |

Where several drawings share a shape (a dome, an arch, an obelisk, a city wall), one function with measures replaces them. A new city can then use it without writing code. A building like no other keeps a file of its own.

**A city must not download another's drawings.** Today that holds because each city imports its own. When the data only name a drawing, the build has to turn those names into imports: `tools/city.mjs`, which already points `#city/facts` at the right folder, would write that list. The check that no page mentions another city stays as it is and guards this. This is the one new piece of machinery, so it should be tried first, with a single monument.

### What a city folder looks like then

    cities/<city>/
      facts.js                     name, words, start, colors
      radio.js, metro.js, ...      one file for each feature the city has
      landmarks.js                 which drawings stand where
      site.js, credits.html, frame.json
      tex/, public/

A test walks through everything these files export and fails if it finds a function. The files stay `.js` rather than JSON, so that they can keep their comments. With TypeScript, one type describes what a city can have, and the editor shows it to whoever starts a new one.

The tools in `cities/roma/tools/` never reach the player and can wait. In time the same split fits them: the program in `tools/`, and the names of lines, operators and files in the city's data. `survey.py` reads the format of one regional map, so it would be named after that format.

### What it costs

- `src/landmarks/` grows with every city, and holds code that only one city uses.
- Moving Rome's drawings is real work, not a script: places and measures have to be taken out of the code. It goes one feature at a time, in small pull requests, each compared with pictures from before.
- For a one-off building the gain is small. It is the price of a rule without exceptions.

## 3. Two habits

These need no big change. They apply to new code, and to old code when someone works on it anyway.

**Rules apart from drawing.** The rules decide what happens: where a bus is, when it stops, where a tree may grow. The drawing shows it. Rules need no graphics, so they can be tested directly. `forestRules.js` with `forest.js`, `rideLogic.js` with `ride.js`, and `swing.js` with `swinger.js` already work this way.

**Dependencies go one way.**

    main.js  ->  features  ->  render  ->  shared

A layer may use any layer to its right and never one to its left. The features are all the folders except `render` and `shared`. One feature may use another, preferably through one or two files meant for it rather than by reaching for whatever is inside.

Today, with the folders above, 14 of about 930 imports go the wrong way, such as `render/post.js` using `sky/weather.js`. Another 150 or so go from one feature to another. The first group is small enough to clear up. The second is mostly natural in a game where cars mind people and trams. A check in CI could start by only reporting imports that go the wrong way, and block new ones once those 14 are gone.

## 4. TypeScript, one file at a time

TypeScript and JavaScript files work side by side. Vite and Node 26 both run TypeScript by removing the types. Neither checks them, so a check in CI has to come with the first file. Without it the types protect nothing.

### The trial

1. Add `typescript`, `@types/three` and `@types/node` as development dependencies, a `tsconfig.json`, and a CI step that runs `tsc`. Only `.ts` files are checked, in strict mode. JavaScript files stay as they are and raise no errors.
2. Convert two or three small files of rules from `shared`, such as `numbers.js` and `ring.js`.
3. Work with them for a while, then decide together.

If we go on, new files are written in TypeScript, and old ones are converted when someone works on them anyway: `shared` first, then the rules of each feature, then the drawing. Big files such as `main.js` and `life.js` come last. There is no deadline and no need to reach every file.

If we stop, the few converted files go back to JavaScript by removing their types.

### What we know so far

- `numbers.js` was converted on the copy with the new folders. It builds, the tests pass, and strict checking takes about a second or less.
- Renaming a file changes every import that names it: 29 files for `numbers.js`, one of the most used.
- Only types that can simply be removed will work, because Node does no more than that. So no `enum` and no parameter properties. The option `erasableSyntaxOnly` enforces it.
- A `.ts` file that uses untyped JavaScript is only partly checked. The benefit grows as the files underneath are converted.
- `tests/city.test.mjs` looks only at `.js` files when it reads the sources. It has to include `.ts`, or converted files escape its checks. Whether the quality report on pull requests counts `.ts` files still has to be checked.

Checking everything at once is not worth it. In strict mode, TypeScript finds about 17,900 problems in today's JavaScript, and about 1,560 in its loosest mode. About 15 of the most suspicious of the latter were looked at, and none was a real bug.

Types also say nothing about shaders or about how the game looks. Those still need the launch check and a pair of eyes.

## Considered and left out

- **Domain-driven design in full**, with layers, entities and repositories. It suits business software with stored data and many rules. Here it would mostly add steps to follow. Two of its ideas are kept: folders named after the things of the game, and rules on their own.
- **Entity component system**, where everything is plain data worked on by separate systems. It suits thousands of similar moving things, but would mean rewriting most of the game. It could be worth a look for traffic and people alone, if measurements ever show that they slow the game down.
- **Letting each city bring its own code**, as Rome does now. It keeps one city's drawings out of `src/`. But a new city then starts by copying code, and what one city can do, the others cannot use.
- **Converting everything to TypeScript at once.** It would touch nearly every file, conflict with all open work, and bring most of its benefit late.
- **Leaving things as they are.** It costs nothing today, but `src/` keeps growing and the move only gets bigger.

## Order

| Step | Pull request | Waits for |
| --- | --- | --- |
| 1 | This RFC | theletterf's view |
| 2 | Move the files of `src/` into folders | Pull requests 12 and 20, and a quiet moment |
| 3 | One way to switch features on, and `facts.js` without functions | Step 2 |
| 4 | One monument drawn by name, to try how the build picks drawings | Step 2 |
| 5 | The rest of the cities' code, one feature at a time, then the test that finds functions | Steps 3 and 4 |
| 6 | Report imports that go the wrong way | Step 2 |
| 7 | TypeScript trial: the check and two or three files | Step 2 |
| 8 | Decide whether to go on with TypeScript | Some weeks with step 7 |

## Questions for theletterf

1. Do the folders and their names fit how you think of the game? Which files would you put elsewhere?
2. Do you agree that cities hold only data, even for buildings that a single city has?
3. Are you happy to write new files in TypeScript if the trial goes well?
4. When would the move disturb you least, and which of your branches should go in first?
