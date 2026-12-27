// Public broadcasters heard in Barcelona, local ones first. The streams are the
// broadcasters' own; the game passes nothing on and contacts none of them before
// the player picks a station. `streams` are tried in order: .m3u8 lists are HLS,
// the rest plain MP3. Addresses as listed by TDTChannels and Radio Browser,
// December 2026. If a station falls silent, look there for its new address.
const cat = name => `https://directes-radio-int.3catdirectes.cat/live-content/${name}-hls/master.m3u8`;
const old = name => `https://shoutcast.ccma.cat/ccma/${name}HD.mp3`;
const rne = name => `https://rtvelivestream.rtve.es/rtvesec/rne/rne_${name}_main.m3u8`;
export const STATIONS = [
  { id: 'icat', name: 'iCat', about: 'New music, in Catalan', site: 'https://www.3cat.cat/3cat/directes/icat/', streams: [cat('icat'), old('icat')] },
  { id: 'catradio', name: 'Catalunya Ràdio', about: 'Talk and news, in Catalan', site: 'https://www.3cat.cat/3cat/directes/catalunya-radio/', streams: [cat('catalunya-radio'), old('catalunyaradio')] },
  { id: 'catmusica', name: 'Catalunya Música', about: 'Classical, in Catalan', site: 'https://www.3cat.cat/3cat/directes/catalunya-musica/', streams: [cat('catalunya-musica'), old('catalunyamusica')] },
  { id: '3catinfo', name: '3CatInfo', about: 'News, in Catalan', site: 'https://www.3cat.cat/3cat/directes/3catinfo-radio/', streams: [cat('catalunya-informacio'), old('catalunyainformacio')] },
  { id: 'radio4', name: 'Ràdio 4', about: 'Talk and culture, in Catalan', site: 'https://www.rtve.es/play/radio/radio-4/', streams: [rne('r4')] },
  { id: 'radio3', name: 'Radio 3', about: 'Independent music, in Spanish', site: 'https://www.rtve.es/play/radio/radio-3/', streams: [rne('r3')] },
  { id: 'clasica', name: 'Radio Clásica', about: 'Classical, in Spanish', site: 'https://www.rtve.es/play/radio/radio-clasica/', streams: [rne('r2')] },
  { id: 'radio5', name: 'Radio 5', about: 'News, in Spanish', site: 'https://www.rtve.es/play/audios/programa/rne5_cat/3894724/', streams: ['https://dispatcher.rndfnk.com/crtve/rne5/bcn/mp3/high', rne('r5_madrid')] },
];
