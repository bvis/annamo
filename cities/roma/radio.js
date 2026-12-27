// Stations of Rome that put their live stream on the open web themselves, community radio first. The game
// passes nothing on and contacts none of them before the player picks a station. All are plain MP3.
// Where each address comes from, December 2026: Onda Rossa from the public list of radio.dyne.org, which
// carries it; Città Aperta from https://www.radiocittaperta.it/rca.pls; Radio Sonar from its page On Air;
// Vatican Radio from the public list of radio.vaticannews.va. If a station falls silent, look there first.
export const STATIONS = [
  { id: 'ondarossa', name: 'Radio Onda Rossa', about: 'Community radio, in Italian', site: 'https://www.ondarossa.info/', streams: ['https://radio.dyne.org/ondarossa.mp3'] },
  { id: 'cittaperta', name: 'Radio Città Aperta', about: 'Music and culture, in Italian', site: 'https://www.radiocittaperta.it/', streams: ['https://sp3.server89.com/8100/stream'] },
  { id: 'sonar', name: 'Radio Sonar', about: 'Independent music and talk, in Italian', site: 'https://radiosonar.net/', streams: ['https://sr7.inmystream.it/proxy/studio1?mp=/stream'] },
  { id: 'vaticana', name: 'Radio Vaticana', about: 'Vatican Radio, in Italian', site: 'https://www.vaticannews.va/it.html', streams: ['https://radio.vaticannews.va/stream-it'] },
  { id: 'vaticanaEn', name: 'Vatican Radio', about: 'The English service', site: 'https://www.vaticannews.va/en.html', streams: ['https://radio.vaticannews.va/stream-en'] },
];
