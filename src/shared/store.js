import { STORE } from '#city/facts';

/** What the browser remembers between visits, each city under its own names. Without storage the game runs and forgets. */
export const store = {
  get(name, usual) {
    try { return JSON.parse(localStorage.getItem(STORE + name)) ?? usual; } catch { return usual; }
  },
  set(name, value) {
    try { localStorage.setItem(STORE + name, JSON.stringify(value)); } catch { }
  }
};

/** Keeps the ride for a page that is about to load again. */
export function keepRide(ride) {
  try { sessionStorage.setItem(STORE + 'again', JSON.stringify(ride)); } catch { }
}

/** The ride kept before the page loaded again, once. */
export function keptRide() {
  try {
    const ride = JSON.parse(sessionStorage.getItem(STORE + 'again'));
    sessionStorage.removeItem(STORE + 'again');
    return ride;
  } catch { return null; }
}
