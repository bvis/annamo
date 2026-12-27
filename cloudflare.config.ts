import { defineConfig } from 'cf/config';
import { chosen, load } from './tools/city.mjs';

/* The Worker that publishes the chosen city: files only, no code runs on the server. The folder goes on the command line:
     npx cf deploy ./dist             from main
     npx cf previews deploy ./dist    from other branches
   See "More than one city" in the README. */
export default defineConfig(async () => {
  const { id, site } = await load(chosen());
  if (!site.worker) throw new Error(`${id} has no Worker: cities/${id}/site.js does not name one.`);
  // With a domain of its own the game has no second address at workers.dev. Only its previews do. The domains are not
  // handed over: they were attached once in the Cloudflare account and stay, and setting them would take a stronger token.
  const address = site.domains?.length ? { workersDev: false, previewUrls: true } : {};
  return { ...(site.account && { accountId: site.account }), worker: { name: site.worker, compatibilityDate: '2026-12-01', ...address } };
});
