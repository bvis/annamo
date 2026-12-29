import { defineWranglerConfig } from 'wrangler/experimental-config';
import { chosen, outDir } from './tools/city.mjs';

/* For a city whose Worker has code of its own (`reports` in its site.js), Wrangler puts the upload together
   (`npx cf-wrangler build`) and asks here where the built page is. */
export default defineWranglerConfig({ assetsDirectory: './' + outDir(chosen()) });
