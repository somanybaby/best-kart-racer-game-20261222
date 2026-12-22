# Sunset Coast GP

An original pseudo-3D kart racer built for make.fun's "Make the best kart racer game" bounty.

Six karts race 3 laps of the Sunset Coast circuit at golden hour: a grandstand
straight, palm sweeps, a boardwalk item row, and a big right hairpin with a
dirt shortcut cutting its corner. Pick up Sun Stars (the further back you
are, the longer the comeback boost burns), Nitro Cans and — carefully —
Jelly Slicks, which spin a kart exactly once. Drift with intent to charge a
mini-boost; bump a rival while boosting and they spin once, too.

**Play:** arrows / WASD drive, Space (or Shift) drifts, R restarts.
Touch buttons appear on coarse-pointer devices.

**Layout:** `game/` is the whole game as static files (no build step, no
network). Its source is split one job per file under `game/src/` —
`track.js` builds the circuit and its shortcut, `race.js` runs laps,
positions and physics, `items.js` defines the pickups, `karts.js` the
field, `sprites.js` paints every kart and sign, `render.js` draws the
pseudo-3D road and HUD, `shots.js` stages the deterministic screenshot
scenes. `main.ts` copies `game/` and `screenshots/` to the output and
writes the dossier with the vendored make.fun library.

Serve locally with `node serve.ts`, then open http://localhost:8080.
