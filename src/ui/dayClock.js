/** The hour in the menu, and the button that goes between day and night. `turn(hour)` sets the light and
    returns how far it is night, from 0 to 1; `moved(was, hour)` is told when the clock is moved by hand. */
export function makeDayClock({ $, store, turn, moved }) {
  const slider = $('#hour'), text = $('#hourt'), button = $('#light');
  let hour, daytime = store.get('daytime', 16.8), nighttime = store.get('nighttime', 22);
  function set(h) {
    hour = h;
    const night = turn(h) >= .5, minutes = Math.round(h * 60);
    text.textContent = [Math.floor(minutes / 60) % 24, minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
    slider.value = h;
    slider.setAttribute('aria-valuetext', text.textContent);
    if (night) nighttime = h;
    else daytime = h;
    const action = night ? 'Switch to day' : 'Switch to night';
    button.classList.toggle('night', night);
    button.setAttribute('aria-label', action);
    button.title = action + ' (N)';
    $('#switchTime').textContent = action;
  }
  function choose(h) {
    set(h);
    store.set('hour', h);
    store.set('daytime', daytime);
    store.set('nighttime', nighttime);
  }
  slider.addEventListener('input', () => {
    const was = hour;
    choose(+slider.value);
    moved(was, hour);
  });
  return {
    set,
    /** To the last hour of the day if it is dark, else to the last of the night. */
    swap(dark) { choose(dark ? daytime : nighttime); },
    get text() { return text.textContent; }
  };
}
