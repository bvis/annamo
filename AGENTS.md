# Annamo

## Versions

Versions and releases are automatic. Every push to `main` that passes the checks becomes a release named after its commit's time in Barcelona, such as `2026.12.24.1953`; `tools/version.mjs` works it out and the pause menu shows it. Do not add a version number to any file, and do not create tags or releases yourself. The first line of each commit becomes a line of the release notes, so say there what changed for the player.

## Cities

The game in `src/` serves every city in `cities/`. Put names, places and words of a city into its folder, not into `src/`, and never let one city's page mention another's. See "More than one city" in the README. Drawings of a city's own places also belong to its folder. They use the tools in `src/landmarks/` and `src/shared/`, and leave the page, keys, sounds and storage to the game; `tests/drawings.test.mjs` checks that.

## Folders

Each file of `src/` lies in the folder of the part of the game it serves; only `main.js` stands outside. `docs/adr/0001-folders-and-typescript.md` says which folder holds what. Imports go from `main.js` to the features, to `render`, to `shared`, never back, and never round in a circle: `npm run check:imports` lists those that do, by the rules in `.dependency-cruiser.js`, and GitHub fails on them.
