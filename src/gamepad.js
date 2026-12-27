// Indices in the browser's standard Gamepad API mapping.
export const BUTTON_NAMES = [
  'A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'LB / L1', 'RB / R1',
  'LT / L2', 'RT / R2', 'View / Create', 'Menu / Options', 'L3', 'R3',
  'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →'
];
export const RIDE_BUTTONS = {
  hop: [0, 'Hop / swing / sit / launch'], bell: [1, 'Bell / horn / push'],
  wheel: [2, 'Wheelie / zip / stops'], view: [3, 'Change camera'],
  skid: [4, 'Skid / spin'], stand: [5, 'Boost / sprint / haul'],
  map: [8, 'Map'], menu: [9, 'Pause'], rear: [10, 'Look back'],
  stairs: [11, 'Board / get off / metro / lift'], hands: [12, 'No hands'],
  pilot: [13, 'Autopilot'], stationDown: [14, 'Previous station'], stationUp: [15, 'Next station']
};
const defaults = Object.fromEntries(Object.entries(RIDE_BUTTONS).map(([action, [button]]) => [action, button]));
export const idleRide = Object.freeze({ go: 0, brake: 0, x: 0, y: 0, stand: false, skid: false, wheel: false, hands: false, hop: false, rear: false });

export function rideBindings(saved) {
  const values = Object.keys(defaults).map(action => saved?.[action]);
  return new Set(values).size === values.length && values.every(value => Object.values(defaults).includes(value))
    ? { ...saved } : { ...defaults };
}

const value = (pad, i) => pad?.buttons[i]?.value ?? 0;
const down = (pad, i) => !!pad?.buttons[i]?.pressed || value(pad, i) > .5;
const axis = (v, dead) => Math.sign(v) * Math.max(0, (Math.abs(v) - dead) / (1 - dead));

export function makeGamepad(read) {
  let pad = null, held = [], previous = [], armed = true, analog = false;
  function poll(dead, focused) {
    const pads = Array.from(read() ?? []).filter(p => p?.connected && p.mapping === 'standard');
    const active = p => p.buttons.slice(0, 16).some(b => b.pressed || b.value > .06)
      || p.axes.some(v => Math.abs(v) > dead);
    const same = p => pad && p.index === pad.index && p.id === pad.id;
    const current = pads.find(same);
    const next = current && active(current) ? current : pads.find(active) ?? current ?? pads[0];
    const changed = !!next !== !!pad || !!next && !same(next);
    pad = next ?? null;
    previous = changed ? [] : held;
    held = Array.from({ length: 16 }, (_, i) => down(pad, i));
    if (!focused) armed = false;
    else if (!armed && !active(pad ?? { buttons: [], axes: [] })) armed = true;
    if (!armed) previous = held;
    analog = armed && !!pad && active(pad);
    return changed;
  }
  return {
    poll,
    disarm() { armed = false; },
    get connected() { return !!pad; },
    get active() { return analog; },
    pressed: i => armed && held[i] && !previous[i],
    held: i => armed && held[i],
    axis: (i, dead) => armed ? axis(pad?.axes[i] ?? 0, dead) : 0,
    value: i => armed ? value(pad, i) : 0,
    rumble(strength, duration) {
      const actuator = pad?.vibrationActuator;
      actuator?.playEffect?.('dual-rumble', { duration, strongMagnitude: strength, weakMagnitude: strength * .6 })?.catch(() => {});
    }
  };
}
