// GREYMAW v5b "THE HUNT IS THE CRAFT" — input.js
// Keyboard only. WASD moves Ash, E gathers, F feeds the fire, C crafts a
// spear (the hunt's action), B feeds the fire (the choice's other key),
// Q blows the horn, Space throws the spear. Every key must answer.
export function createInput(onKey) {
  const keys = new Set();
  const map = {
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    KeyE: 'gather', KeyF: 'feed', KeyC: 'craft', KeyB: 'feed',
    KeyQ: 'horn', Space: 'throw',
  };
  function handler(e) {
    const action = map[e.code];
    if (!action) return;
    e.preventDefault();
    keys.add(action);
    if (onKey) onKey(action, e);
  }
  window.addEventListener('keydown', handler);
  return {
    keys,
    pressed(action) { return keys.has(action); },
    clear(action) { keys.delete(action); },
  };
}
