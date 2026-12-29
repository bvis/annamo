/* Tells the city's own server when the game breaks: errors nobody caught, a picture that was lost, and a ride that ended without
   the page being closed, which on a phone mostly means the browser ran out of memory. Only for a city with `reports` in its
   site.js; in any other this does nothing. worker/report.js takes it from there.

   Loaded before everything else in main.js, so that what breaks while the rest loads is heard too. */
const MOST = 5, OPEN = 'ride-open', EVERY = 10000;

/** `url` is where reports go, `page` the window. */
export function makeReporter(url, page, version) {
  const told = new Set(), began = Date.now();
  let context = () => ({}), riding = false;
  const details = () => {
    try {
      const { quality, mode, x = 0, z = 0 } = context();
      // to the nearest 100 m: enough to find the corner, not where someone stood
      return { quality, mode, x: Math.round(x / 100) * 100, z: Math.round(z / 100) * 100 };
    } catch { return {}; }
  };
  function send(report) {
    try { page.navigator.sendBeacon(url, JSON.stringify(report)); } catch { /* a report must never break the game */ }
  }
  function report(kind, error) {
    const message = String(error?.message ?? error ?? '').slice(0, 500);
    if (!url || told.size >= MOST || told.has(kind + message)) return;
    told.add(kind + message);
    send({ kind, message, stack: String(error?.stack ?? '').slice(0, 4000), version, after: Math.round((Date.now() - began) / 1000), ...details() });
  }

  // The note that a ride is open. It is taken down whenever the page is hidden or left, where a phone may drop it without it being a fault.
  const note = () => {
    try {
      if (riding && page.document.visibilityState === 'visible') page.localStorage.setItem(OPEN, JSON.stringify({ version, after: Math.round((Date.now() - began) / 1000), ...details() }));
      else page.localStorage.removeItem(OPEN);
    } catch { /* storage is closed to us: no such reports */ }
  };
  const forget = () => { try { page.localStorage.removeItem(OPEN); } catch { /* as above */ } };

  if (url) {
    try {
      const left = JSON.parse(page.localStorage.getItem(OPEN));
      if (left) send({ ...left, kind: 'ride cut off', message: 'the last ride ended without the page being closed' });
    } catch { /* nothing to read */ }
    forget();
    page.addEventListener('error', e => {
      // Browser extensions and scripts of other sites are not the game.
      if (e.error && !/^(chrome|moz|safari-web)-extension:/.test(e.filename ?? '')) report('error', e.error);
    });
    page.addEventListener('unhandledrejection', e => {
      // Turned down by the browser, not broken: sound before a first touch, a fetch that was called off.
      if (!['AbortError', 'NotAllowedError'].includes(e.reason?.name)) report('promise', e.reason);
    });
    page.addEventListener('pagehide', forget);
    page.addEventListener('pageshow', note);
    page.document.addEventListener('visibilitychange', note);
  }
  return {
    report,
    /** The city is up. From here on `say()` tells where the ride is and how it is drawn. */
    ride(say) {
      context = say;
      if (!url || riding) return;
      riding = true;
      note();
      page.setInterval(note, EVERY);
    }
  };
}

const ENDPOINT = typeof __REPORTS__ === 'string' ? __REPORTS__ : '';
export const crash = makeReporter(typeof window === 'undefined' ? '' : ENDPOINT, globalThis.window, typeof __VERSION__ === 'string' ? __VERSION__ : '');
