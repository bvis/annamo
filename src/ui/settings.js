import { PHONE } from '../shared/util.js';
import { wirePictureSettings } from './pictureSettings.js';

const THUMBS = [['Hold', 'Throttle'], ['Slide left, right', 'Steer'], ['Slide up', 'Run, sprint or boost'], ['Slide down', 'Brake'], ['2nd thumb flick', 'Hop'], ['2nd thumb tap', 'Horn']];

/** The settings in the menu. `opt` holds what was chosen, `resize()` is for a picture of another size, and `ride()` gives
    what to go on with when the city has to be built again. */
export function wireSettings({ $, me, opt, store, native, post, sound, radio, weather, resize, ride }, game) {
  const sky = $('#weather'), adapt = $('#adapt'), edges = $('#edges'), mute = $('#mute');
  function chooseWeather(kind) {
    weather.set(kind);
    sky.value = weather.kind;
    if (!game.bench) store.set('weather', weather.kind);
  }
  sky.value = weather.kind;
  sky.onchange = e => chooseWeather(e.target.value);

  const handling = $('#handling');
  handling.value = me.modern ? 'new' : 'classic';
  handling.onchange = () => {
    me.modern = handling.value === 'new';
    store.set('handling', handling.value);
  };

  wirePictureSettings({ $, store, native, ride });
  adapt.checked = opt.adapt;
  adapt.addEventListener('change', () => {
    opt.adapt = adapt.checked;
    store.set('adapt', opt.adapt);
    resize();
  });
  // Only Mobile draws without smooth edges unless asked to.
  $('#edgesRow').hidden = !post?.smooth;
  edges.checked = opt.edges;
  post?.smooth?.(opt.edges);
  edges.addEventListener('change', () => {
    opt.edges = edges.checked;
    store.set('edges', opt.edges);
    post.smooth(opt.edges);
  });
  mute.checked = !opt.mute;
  mute.addEventListener('change', () => {
    const quiet = !mute.checked;
    store.set('mute', quiet);
    sound.mute(quiet);
    radio.mute(quiet);
  });
  if (PHONE) $('dl').innerHTML = THUMBS.map(([hand, does]) => `<div><dt style="min-width:9em">${hand}</dt><dd>${does}</dd></div>`).join('');
  return { weather: chooseWeather };
}
