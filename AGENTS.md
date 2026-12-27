# Annamo

## Versions

Versions and releases are automatic. Every push to `main` that passes the checks becomes a release named after its commit's time in Barcelona, such as `2026.12.24.1953`; `tools/version.mjs` works it out and the pause menu shows it. Do not add a version number to any file, and do not create tags or releases yourself. The first line of each commit becomes a line of the release notes, so say there what changed for the player.

## Cities

The game in `src/` serves every city in `cities/`. Put names, places and words of a city into its folder, not into `src/`, and never let one city's page mention another's. See "More than one city" in the README.
