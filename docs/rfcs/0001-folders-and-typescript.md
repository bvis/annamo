# RFC 1: Folders by feature, then TypeScript

- **Status:** proposed, open for discussion
- **Author:** Andrea (@akira28)
- **Decision needed from:** @theletterf
- **Date:** 28 December 2026

## Summary

1. Sort the files of `src/` into folders, one for each part of the game. Nothing else changes in that step.
2. From then on, keep rules apart from drawing, and let dependencies go one way.
3. Bring in TypeScript one file at a time, starting with a small trial. We decide after the trial whether to go on.

Players notice none of this. Each step is useful without the next, so we can stop after any of them.

## Why

`src/` holds 221 JavaScript files side by side. Only `landmarks/` and `subway/` have folders of their own. Names help, but nothing shows which files belong together, or which ones the rest of the game may rely on.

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

`main.js` and `tex/` stay where they are. JSON files go with the code that reads them. The names are a proposal: which folder a file goes to is easy to change before the move and tedious afterwards.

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

## 2. Two habits

These need no big change. They apply to new code, and to old code when someone works on it anyway.

**Rules apart from drawing.** The rules decide what happens: where a bus is, when it stops, where a tree may grow. The drawing shows it. Rules need no graphics, so they can be tested directly. `forestRules.js` with `forest.js`, `rideLogic.js` with `ride.js`, and `swing.js` with `swinger.js` already work this way.

**Dependencies go one way.**

    main.js  ->  features  ->  render  ->  shared

A layer may use any layer to its right and never one to its left. The features are all the folders except `render` and `shared`. One feature may use another, preferably through one or two files meant for it rather than by reaching for whatever is inside.

Today, with the folders above, 14 of about 930 imports go the wrong way, such as `render/post.js` using `sky/weather.js`. Another 150 or so go from one feature to another. The first group is small enough to clear up. The second is mostly natural in a game where cars mind people and trams. A check in CI could start by only reporting imports that go the wrong way, and block new ones once those 14 are gone.

## 3. TypeScript, one file at a time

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
- **Converting everything to TypeScript at once.** It would touch nearly every file, conflict with all open work, and bring most of its benefit late.
- **Leaving things as they are.** It costs nothing today, but `src/` keeps growing and the move only gets bigger.

## Order

| Step | Pull request | Waits for |
| --- | --- | --- |
| 1 | This RFC | theletterf's view |
| 2 | Move the files into folders | Pull requests 12 and 20, and a quiet moment |
| 3 | Report imports that go the wrong way | Step 2 |
| 4 | TypeScript trial: the check and two or three files | Step 2 |
| 5 | Decide whether to go on | Some weeks with step 4 |

## Questions for theletterf

1. Do the folders and their names fit how you think of the game? Which files would you put elsewhere?
2. Are you happy to write new files in TypeScript if the trial goes well?
3. When would the move disturb you least, and which of your branches should go in first?
