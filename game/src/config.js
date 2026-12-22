// Sunset Coast GP — shared tuning constants for the whole game.
// One job: every number the other files agree on lives here, nowhere else.
'use strict';

const SGP = {
  canvasWidth: 1280,
  canvasHeight: 720,
  totalLaps: 3,
  segmentLength: 200,          // world units per road segment
  rumbleLength: 3,             // segments per red/white kerb band
  drawDistance: 170,           // segments the renderer looks ahead
  cameraHeight: 1080,          // camera height above the road
  cameraDepth: 0.84,           // projection depth (1 / tan(fov/2) style)
  playerZ: 0,                  // filled in by main.js: cameraHeight * cameraDepth
  maxSpeed: 12000,             // world units per second at full throttle
  boostSpeed: 17200,           // speed while a nitro boost is burning
  accelRate: 0.32,             // fraction of maxSpeed gained per second
  brakeRate: 0.85,
  decelRate: 0.22,
  offRoadDecel: 0.72,
  offRoadLimit: 0.24,          // off-road top speed as a fraction of maxSpeed
  centrifugal: 0.31,           // how hard a curve throws the kart outward
  driftChargeMax: 100,         // drift charge needed for a mini-boost
  spinTurns: 1,                // a hit spins a kart exactly once — never more
  fieldSize: 6,                // player + 5 rival karts
  colors: {
    skyTop: '#2e1a5e',
    skyMid: '#8a3b78',
    skyLow: '#e86a4e',
    sunCore: '#ffd76a',
    sunHalo: '#ff9a3d',
    sea: '#3d2b63',
    seaGlint: '#ffb347',
    sand: '#c97e4f',
    grass: '#3f7d4e',
    grassDark: '#356b41',
    roadLight: '#716c7d',
    roadDark: '#5d586a',
    kerbRed: '#e33f4e',
    kerbWhite: '#f5f0e6',
    laneLine: '#f8e98a',
  },
};
SGP.playerZ = SGP.cameraHeight * SGP.cameraDepth;
