import { defineConfig } from 'cf/config';
import { chosen, load } from './tools/city.mjs';
import * as entrypoint from './worker/report.js' with { type: 'cf-worker' };

/* The Worker that publishes the chosen city: files only, no code runs on the server, unless its site.js asks for `reports`.
   Without them the folder goes on the command line:
     npx cf deploy ./dist             from main
     npx cf previews deploy ./dist    from other branches
   With them wrangler.config.ts names the folder, and the upload is put together first:
     npx cf-wrangler build && npx cf deploy --prebuilt
   See "More than one city" in the README. */
export default defineConfig(async () => {
  const { id, site } = await load(chosen());
  if (!site.worker) throw new Error(`${id} has no Worker: cities/${id}/site.js does not name one.`);
  // With a domain of its own the game has no second address at workers.dev. Only its previews do. The domains are not
  // handed over: they were attached once in the Cloudflare account and stay, and setting them would take a stronger token.
  const address = site.domains?.length ? { workersDev: false, previewUrls: true } : {};
  // Workers Issues groups what worker/report.js writes. No log of each request: nobody needs to know who came.
  const code = site.reports ? { entrypoint, observability: { issues: { enabled: true }, logs: { enabled: true, invocationLogs: false } } } : {};
  return { ...(site.account && { accountId: site.account }), worker: { name: site.worker, compatibilityDate: '2026-12-01', ...address, ...code } };
});
