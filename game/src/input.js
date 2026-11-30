// Keyboard and mouse input, kept apart from the simulation: it only reports
// what the player is doing this frame, in world coordinates.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0, moveY: 0, sprint: false, swing: false,
    mouseX: 640, mouseY: 360, clicked: false, clickX: 0, clickY: 0,
    eat: null, pressed: new Set(),
  };
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    input.pressed.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    input.clicked = true;
    input.clickX = input.mouseX;
    input.clickY = input.mouseY;
  });
  window.addEventListener('blur', () => keys.clear());

  function poll() {
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    input.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    input.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.swing = input.clicked;
    input.clicked = false;
    return input;
  }
  function wasPressed(code) {
    const hit = input.pressed.has(code);
    if (hit) input.pressed.delete(code);
    return hit;
  }
  function clearPressed() { input.pressed.clear(); }
  return { input, poll, wasPressed, clearPressed, keys };
}
