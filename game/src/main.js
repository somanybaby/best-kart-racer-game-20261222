// Sunset Coast GP — boot and the frame loop.
// One job: wire the files together and run the game at a fixed timestep.
'use strict';

(function bootSunsetCoastGP() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  Race.reset();
  View.minimap = buildMinimapPoints();
  bindInput(window, () => Race.reset());

  // A ?shot= scene (shots.js) freezes one deterministic frame for the
  // maker's screenshots; normal play runs the loop below.
  const shotName = new URLSearchParams(window.location.search).get('shot');
  if (shotName && typeof setupShotScene === 'function' && setupShotScene(shotName)) {
    renderFrame(ctx, 1.25);
    document.title = 'shot:' + shotName;
    return;
  }

  let last = performance.now();
  let accumulator = 0;
  const step = 1 / 60;
  function frame(now) {
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;
    accumulator += elapsed;
    while (accumulator >= step) {
      updateRace(step, Input);
      accumulator -= step;
    }
    renderFrame(ctx, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
