/* Speech from ElevenLabs for the tools that record it. Needs ffmpeg, and ELEVENLABS_API_KEY from the environment only; never write it into a file. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/** Says `text` and returns the MP3. */
export async function record(text, { voice, model = 'eleven_v3', language, seed = 7, stability = 1 }) {
  const key = process.env.ELEVENLABS_API_KEY; if (!key || !voice) throw Error('ELEVENLABS_API_KEY and a voice are needed');
  for (let n = 0; ; n++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: model, language_code: language, seed: +seed, voice_settings: { stability } }) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if ((r.status !== 429 && r.status < 500) || n === 4) throw Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
    await new Promise(f => setTimeout(f, 2000 * 2 ** n));
  }
}
/** Cuts silence at both ends and brings every recording to the same loudness. Shorter than `least` seconds means something went wrong. */
export function finish(raw, to, least = .8, { rate = 44100, bits = '64k' } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), 'speech-'));
  try {
    const a = join(tmp, 'raw.mp3'), b = join(tmp, 'cut.wav'), c = join(tmp, 'done.mp3'), cut = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05', run = (...x) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...x], { stdio: ['ignore', 'pipe', 'pipe'] });
    writeFileSync(a, raw); run('-i', a, '-af', `${cut},areverse,${cut},areverse,apad=pad_dur=0.1`, b);
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', b, '-f', 'f32le', '-ac', '1', '-'], { maxBuffer: 1 << 28 }), x = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length - pcm.length % 4)), rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length); if (!(rms > .001) || x.length < 44100 * least) throw Error('almost nothing to hear: ' + to);
    run('-i', b, '-af', `volume=${(.1 / rms).toFixed(3)},alimiter=limit=0.9:level=false`, '-ac', '1', '-ar', String(rate), '-b:a', bits, '-map_metadata', '-1', c); writeFileSync(to, readFileSync(c));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
