// The game's version is the moment its commit was made, in Barcelona time:
// 2026.12.24.1953 is 19:53 on 24 December 2026. Nobody has to raise a number,
// and it needs only the commit itself, because Cloudflare may fetch no history.
//
//   node tools/version.mjs    prints the version of the current commit
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const git=(...args)=>execFileSync('git',args,{stdio:['ignore','pipe','ignore']}).toString().trim();

export function versionAt(seconds) {
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hourCycle:'h23',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
    .formatToParts(new Date(seconds*1000)).map(({type,value})=>[type,value]));
  return `${p.year}.${p.month}.${p.day}.${p.hour}${p.minute}`;
}

export const releaseVersion=()=>versionAt(+git('log','-1','--format=%ct','HEAD'));

/** What the game shows. Only what Cloudflare builds from main is a release. */
export const label=(version,commit,released)=>`${version} (${commit.slice(0,7)}${released?'':', test build'})`;

export function gameVersion(env=process.env) {
  try { return label(releaseVersion(),env.WORKERS_CI_COMMIT_SHA||git('rev-parse','HEAD'),env.WORKERS_CI_BRANCH==='main'); }
  catch { return 'unknown version'; }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) console.log(releaseVersion());
