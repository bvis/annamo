/* Only for the commands in the Cloudflare dashboard that still name this file. It is `npx cf deploy`, or with `previews`
   `npx cf previews deploy`. Delete it once the commands say that (README, "Publishing"). */
import {spawnSync} from 'node:child_process';

const [first,...rest]=process.argv.slice(2);
const args=first==='previews' ? ['previews','deploy',...rest] : ['deploy',...process.argv.slice(2)];
process.exitCode=spawnSync('npx',['cf',...args],{stdio:'inherit'}).status ?? 1;
