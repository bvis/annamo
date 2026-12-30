/* Records what people say in a city's streets with ElevenLabs: the lines of cities/<city>/voices.json, into its public/audio.
     ELEVENLABS_API_KEY=… node tools/assets/street_voice.mjs --city <city> [--only "chat-01,it-03"] [--again] [--seed 8] [--list]
   Its voices take turns, so that a street sounds like many people. A line can also name its own: ["text", number of the voice]; a voice with "own" speaks only such lines. Keeps recordings that exist
   unless --again; another seed gives another take. Behind a proxy add NODE_USE_ENV_PROXY=1. --list prints the lines and how many characters they cost. */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { finish, record } from './speech.mjs';
const { values: o } = parseArgs({ options: { city: { type: 'string' }, only: { type: 'string' }, seed: { type: 'string', default: '7' }, model: { type: 'string', default: 'eleven_v3' }, again: { type: 'boolean' }, list: { type: 'boolean' } } });
if (!/^[a-z]+$/.test(o.city ?? '')) throw Error('--city is needed');
const home = new URL(`../../cities/${o.city}/`, import.meta.url).pathname, out = join(home, 'public/audio'), { language, voices, lines } = JSON.parse(readFileSync(join(home, 'voices.json')));
const only = o.only?.split(',').map(s => s.trim()), unknown = only?.filter(n => !(n in lines)) ?? []; if (unknown.length) throw Error('No such line: ' + unknown.join(', '));
const all = Object.entries(lines).map(([name, l], i) => Array.isArray(l) ? [name, ...l] : [name, l, i % voices.filter(v => !v.own).length]);
const todo = all.filter(([name]) => (!only || only.includes(name)) && (o.again || !existsSync(join(out, name + '.mp3'))));
console.log(`${todo.length} of ${all.length} lines, ${todo.reduce((n, [, text]) => n + text.length, 0)} characters`);
if (o.list) { for (const [name, text] of todo) console.log(name.padEnd(12), text); process.exit(); }
mkdirSync(out, { recursive: true });
for (const [name, text, v] of todo) { finish(await record(text, { voice: voices[v]?.id, language, model: o.model, seed: o.seed, stability: .5 }), join(out, name + '.mp3'), .3); console.log(name, voices[v].name); }
