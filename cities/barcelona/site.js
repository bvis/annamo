/* The published page: its address, what search engines and shared links say, and who is thanked. Only the build reads this; the game
   itself reads facts.js. Every city has an address of its own, and no page may name another city's: tools/city.mjs checks that. */
export default {
  url: 'https://bike-through-barcelona.algernon.workers.dev/',
  /** Must match the name of the Worker in the Cloudflare dashboard. A city without one cannot be published. */
  worker: 'bike-through-barcelona',
  /** Domains of its own that Cloudflare points at the Worker, in the same account. Without any it is reached at workers.dev. */
  domains: [],
  description: 'Explore Barcelona on foot, by bike, scooter or car. Follow real streets from the Eixample to the sea.',
  headline: 'SimBarna: ride through Barcelona in your browser',
  summary: 'Explore a 3D Barcelona made from open data, on foot, by bike, scooter or car. Follow real streets from the Eixample to the sea.',
  picture: 'A rider on a mint green scooter at a street corner in front of the Sagrada Família, as seen in the game',
  mapCredit: '© Ajuntament de Barcelona, OpenStreetMap contributors, Overture Maps Foundation',
  /** The language people in the street speak, for the thanks to ElevenLabs. */
  dialogue: 'Catalan',
  /** How tools/assets/metro_voice.mjs records the announcements: the language, and the voice and the model at ElevenLabs, and the mark that makes it pause after "next stop". */
  speech: { language: 'ca', voice: '', model: 'eleven_v3', pause: '…' },
  /** Thanks for the city's own data are in credits.html. These two belong to sections that all cities share. */
  radioCredits: `<li>Radio: live streams of 3Cat and RNE, played straight from the broadcasters. HLS playback with hls.js (Apache 2.0).</li>
`,
  independent: 'Independent project with no affiliation to vehicle makers, broadcasters, Bicing, the City of Barcelona or the Basilica.',
  /** For a city made from another's game: a row on the About page that says so. The one place where a page may name another city. */
  original: '',
  /** Where the game sends word when it breaks: '/report' to have this city's Worker take it (worker/report.js), or empty for no reports. */
  reports: '/report',
  /** Counts visits. Each city needs its own, or none: leave it empty. */
  counter: `<script data-goatcounter="https://simbarna.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
`,
};
