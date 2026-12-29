/* Which way imports go: main.js -> features -> render -> shared (docs/adr/0001-folders-and-typescript.md). Each may use
   what is to its right, never what is to its left. The features are all the folders of src/ except render and shared, and
   may use one another, but no import goes round in a circle. What a city draws uses the drawing tools and nothing else of the game. `npm run check:imports` checks it here, and GitHub does on every pull request. */
export default {
  forbidden: [
    {
      name: 'shared-uses-only-shared',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/', pathNot: '^src/shared/' },
    },
    {
      name: 'render-uses-only-shared',
      severity: 'error',
      from: { path: '^src/render/' },
      to: { path: '^src/', pathNot: '^src/(render|shared)/' },
    },
    {
      name: 'nothing-uses-main',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^src/[^/]+$' },
    },
    {
      name: 'no-circles',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'drawings-use-only-drawing-tools',
      severity: 'error',
      from: { path: '^cities/([^/]+)/(?!tools/)' },
      to: { pathNot: ['^cities/$1/', '^src/(landmarks|shared)/', '^src/buildings/textures[.]js$', '^src/street/streetFurniture[.]js$', '^node_modules/three/build/'] },
    },
  ],
  options: { doNotFollow: { path: 'node_modules' } },
};
