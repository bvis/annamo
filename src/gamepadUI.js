const controls = 'button, select, input, a[href], summary';

const visible = el => !el.matches(':disabled') && !el.closest('[hidden], [inert]')
  && el.getClientRects().length && getComputedStyle(el).visibility === 'visible';

export function focusControl(el) {
  if (!el || !visible(el)) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function gamepadControls(root) {
  return [...root.querySelectorAll(controls)].filter(visible);
}

// Use document order in lists and forms. Use positions on the map and the on-screen keyboard.
export function moveFocus(root, direction, spatial = false) {
  const items = gamepadControls(root), at = document.activeElement, index = items.indexOf(at);
  if (!items.length) return;
  if (index < 0) return focusControl(items[0]);
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  if (horizontal && at.matches('select, input[type=range]')) {
    if (at.matches('select')) {
      const options = [...at.options];
      const next = options.filter((o, i) => !o.disabled && !o.hidden && (i - at.selectedIndex) * sign > 0);
      if (!next.length) return;
      at.selectedIndex = options.indexOf(sign > 0 ? next[0] : next.at(-1));
    } else {
      const before = at.value;
      if (sign > 0) at.stepUp(); else at.stepDown();
      if (before === at.value) return;
    }
    at.dispatchEvent(new Event('input', { bubbles: true }));
    at.dispatchEvent(new Event('change', { bubbles: true }));
    if (document.activeElement === document.body) focusControl(at);
    return;
  }
  if (!spatial) {
    if (!horizontal) focusControl(items[(index + sign + items.length) % items.length]);
    return;
  }

  const bounds = el => {
    const r = el.getBoundingClientRect();
    return horizontal ? [r.left, r.right, r.top, r.bottom] : [r.top, r.bottom, r.left, r.right];
  };
  const [a, b, c, d] = bounds(at);
  let nearest, best = Infinity;
  for (const el of items) {
    const [e, f, g, h] = bounds(el);
    const along = (e + f - a - b) * sign / 2;
    if (along < 1) continue;
    const across = Math.max(0, g - d, c - h);
    const score = along + across * 4 + Math.abs(g + h - c - d) * .1;
    if (score < best) { best = score; nearest = el; }
  }
  focusControl(nearest ?? (!horizontal ? items[(index + sign + items.length) % items.length] : null));
}

export function activateControl(root, fallback) {
  const items = gamepadControls(root);
  const el = items.includes(document.activeElement) ? document.activeElement : fallback ?? items[0];
  if (!el || !visible(el)) return null;
  if (el.matches('select, input[type=range], input[type=search]')) focusControl(el);
  else el.click();
  return el;
}

export function mapKeyboard(box, search, hits) {
  function done() {
    box.hidden = true;
    focusControl(gamepadControls(hits)[0] ?? search);
  }
  for (const key of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 'Space', 'Delete', 'Results']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = key;
    b.addEventListener('click', () => {
      if (key === 'Results') return done();
      if (key === 'Delete') search.value = search.value.slice(0, -1);
      else if (search.value.length < 80) search.value += key === 'Space' ? ' ' : key;
      box.querySelector('output').textContent = search.value;
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    box.querySelector('div').append(b);
  }
  return {
    open() { box.hidden = false; box.querySelector('output').textContent = search.value; focusControl(gamepadControls(box)[0]); },
    done,
    close() { box.hidden = true; },
    get on() { return !box.hidden; }
  };
}

export function gamepadSettings($, store, defaults, actions, names, restore) {
  const saved = store.get('gamepad', {});
  const settings = { ...defaults, ...saved, bindings: restore(saved.bindings) };
  const action = $('#padAction'), button = $('#padButton'), list = $('#padBindings');
  for (const [id, [, label]] of Object.entries(actions)) action.add(new Option(label, id));
  names.forEach((name, i) => { if (i !== 6 && i !== 7) button.add(new Option(name, i)); });
  // Keep the continuous controls separate from the button assignments.
  const ranges = [['padDead', 'dead'], ['padLook', 'look']];
  function show() {
    for (const [id, key] of ranges) {
      const field = $('#' + id);
      field.value = settings[key];
      settings[key] = field.valueAsNumber;
      $('#' + id + 'Value').textContent = field.value + '%';
    }
    $('#padRumble').checked = settings.rumble;
    button.value = settings.bindings[action.value];
    const rows = [[names[7] + ' / ' + names[6], 'Throttle / brake'], ['Left / right stick', 'Steer / look']];
    for (const [id, [, label]] of Object.entries(actions)) rows.push([names[settings.bindings[id]], label]);
    list.replaceChildren(...rows.map(([key, description]) => {
      const row = document.createElement('div'), label = document.createElement('dt'), detail = document.createElement('dd');
      label.textContent = key;
      detail.textContent = description;
      row.append(label, detail);
      return row;
    }));
  }
  const save = () => { show(); store.set('gamepad', settings); };
  for (const [id, key] of ranges) $('#' + id).addEventListener('input', e => {
    settings[key] = e.target.valueAsNumber;
    $('#' + id + 'Value').textContent = e.target.value + '%';
    store.set('gamepad', settings);
  });
  $('#padRumble').addEventListener('change', e => { settings.rumble = e.target.checked; save(); });
  action.addEventListener('change', () => { button.value = settings.bindings[action.value]; });
  button.addEventListener('change', () => {
    const next = Number(button.value);
    const other = Object.keys(actions).find(id => settings.bindings[id] === next);
    settings.bindings[other] = settings.bindings[action.value];
    settings.bindings[action.value] = next;
    save();
  });
  $('#padReset').addEventListener('click', () => {
    Object.assign(settings, defaults, { bindings: restore() });
    save();
  });
  show();
  return settings;
}
