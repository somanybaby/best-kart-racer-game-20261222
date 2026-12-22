// Sunset Coast GP — keyboard, mouse and touch input.
// One job: keep a plain `Input` state object up to date. The race reads
// it; nothing here knows about physics.
'use strict';

const Input = {
  left: false,
  right: false,
  gas: false,
  brake: false,
  drift: false,
  restartPressed: false,
};

const KeyMap = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift',
};

function bindInput(windowObj, onRestart) {
  windowObj.addEventListener('keydown', (ev) => {
    if (ev.code === 'KeyR') { Input.restartPressed = true; onRestart(); return; }
    const key = KeyMap[ev.code];
    if (key) { Input[key] = true; ev.preventDefault(); }
  });
  windowObj.addEventListener('keyup', (ev) => {
    const key = KeyMap[ev.code];
    if (key) { Input[key] = false; ev.preventDefault(); }
  });
  // Mouse: hold the left half / right half of the screen to steer,
  // hold anywhere with two fingers (or the GAS button) to accelerate.
  const bindButton = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (ev) => { Input[key] = true; ev.preventDefault(); };
    const off = (ev) => { Input[key] = false; ev.preventDefault(); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointerleave', off);
    el.addEventListener('pointercancel', off);
  };
  bindButton('btn-left', 'left');
  bindButton('btn-right', 'right');
  bindButton('btn-drift', 'drift');
  bindButton('btn-gas', 'gas');
}
