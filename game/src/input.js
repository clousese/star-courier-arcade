// Star Courier input: keyboard (arrows / WASD), mouse and touch.
// The drone follows the pointer when one is down or moving, and the
// keyboard always works. All state lives here so the world never
// touches the DOM.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, active: false, down: false };
  let anyKey = false;

  function keyName(event) {
    const k = event.key;
    if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight' || k === ' ') {
      event.preventDefault();
    }
    return k.length === 1 ? k.toLowerCase() : k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointer.down = false;
  });

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = pointFromEvent(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = pointFromEvent(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    anyKey = true;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    keys,
    pointer,
    /** True on the frame a key was first pressed; consumed at frame end. */
    wasPressed(name) {
      return pressed.has(name) || pressed.has(name.toLowerCase());
    },
    confirmPressed() {
      return (
        pressed.has('Enter') ||
        pressed.has(' ') ||
        pressed.has('r') ||
        pressed.has('R') ||
        pointer.down
      );
    },
    restartPressed() {
      return pressed.has('r') || pressed.has('R') || pointer.down;
    },
    /** -1 / 0 / 1 steering on each axis from the held keys. */
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
      return { x, y };
    },
    get anyKey() {
      return anyKey;
    },
    endFrame() {
      pressed.clear();
      anyKey = false;
    },
  };
}
