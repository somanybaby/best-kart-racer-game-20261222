// Sunset Coast GP — deterministic screenshot scenes.
// One job: put the real race into a named moment (?shot=cover|grid|drift|
// finish) using the same state the game itself plays with, so the maker
// can photograph it. Nothing is drawn here that the engine cannot draw.
'use strict';

function shotPlaceKart(kart, unwrappedSeg, offset, lap, speed) {
  const segLen = SGP.segmentLength;
  kart.z = ((unwrappedSeg * segLen) % Track.totalLength + Track.totalLength) % Track.totalLength;
  kart.offset = offset;
  kart.lap = lap;
  kart.progress = (lap - 1) * Track.totalLength + unwrappedSeg * segLen;
  kart.speed = speed;
  kart.finished = false;
}

function shotSyncPlayer(placeWanted) {
  Race.position = (Race.player.z - SGP.playerZ + Track.totalLength) % Track.totalLength;
  Race.speedRatio = Race.player.speed / SGP.maxSpeed;
  Race.updatePositions();
}

// The cover: the hairpin comeback. The player is ON the dirt shortcut,
// boost burning, bursting out of the cut past the paved bend — a rival
// spins on the jelly at the cut's entry, the Sun Star that rewards the
// cut glows on the dirt line ahead, and the two leaders are still on the
// asphalt outside. Track, karts, items and the lap counter in one frame;
// the grid and the finish live in the smaller frames below it.
function shotCover() {
  const player = Race.player;
  const at = Track.shortcutStart + 13;
  shotPlaceKart(player, at, 1.12, 2, SGP.maxSpeed * 0.84);
  player.boostTime = 1.9;
  player.heldItem = 'SUN STAR!';
  player.heldItemTime = 1.4;
  const mira = Race.rivals[0], koba = Race.rivals[1];
  shotPlaceKart(mira, at + 8, -0.20, 2, SGP.maxSpeed * 0.86);     // P2 on the asphalt, close and big
  shotPlaceKart(koba, at + 14, -0.62, 2, SGP.maxSpeed * 0.83);   // P1 wide left, clear of the wing
  const zed = Race.rivals[3];
  shotPlaceKart(zed, at + 7, 0.80, 1, SGP.maxSpeed * 0.10);      // a lap down, spinning on the jelly
  zed.spinTime = 0.5;
  zed.spinTurnsLeft = 1;
  zed.spinAngle = Math.PI / 2;
  shotPlaceKart(Race.rivals[2], at + 24, 0.62, 2, SGP.maxSpeed * 0.7);
  shotPlaceKart(Race.rivals[4], at + 29, -0.05, 1, SGP.maxSpeed * 0.78);   // Otto is a lap down
  Race.raceTime = 16.8;
  Race.bestLapTime = 9.4;
  Race.state = 'racing';
  showRaceMessage('SHORTCUT! THE DIRT CUT PAYS OFF', 3.0);
  shotSyncPlayer();
}

// The grid: six karts in two columns under the gantry, lights lit,
// LAP 1/3 — proof the race starts somewhere real.
function shotGrid() {
  Race.state = 'grid';
  Race.countdown = 1.4;
  Race.raceTime = 0;
  // a lower, closer camera for the grid so the six karts fill the frame,
  // stepped half a lane sideways so the column ahead peeks out from
  // behind the player's kart instead of hiding inside its silhouette
  SGP.cameraHeight = 905;
  SGP.cameraDepth = 0.865;
  SGP.playerZ = SGP.cameraHeight * SGP.cameraDepth;
  Race.player.offset += 0.18;
  shotSyncPlayer();
}

// The hairpin: drifting on charge with sparks and skid arcs, a rival
// spinning exactly once on the dirt, the SHORTCUT sign and the dirt cut
// both in frame, minimap chord lit.
function shotDrift() {
  const player = Race.player;
  const at = Track.shortcutStart - 30;
  shotPlaceKart(player, at, 0.34, 2, SGP.maxSpeed * 0.64);
  player.drifting = true;
  player.driftCharge = 100;
  player.visualTilt = 0.19;
  // slightly lower camera so the drifting kart looms larger; the nitro
  // can placed on this line six segments out is in frame, ring pulsing
  SGP.cameraHeight = 940;
  SGP.cameraDepth = 0.85;
  SGP.playerZ = SGP.cameraHeight * SGP.cameraDepth;
  player.heldItem = 'NITRO!';
  player.heldItemTime = 1.2;
  const zed = Race.rivals[3];
  shotPlaceKart(zed, at + 11, -0.72, 2, SGP.maxSpeed * 0.10);
  zed.spinTime = 0.45;
  zed.spinTurnsLeft = 1;
  zed.spinAngle = Math.PI * 0.9;
  const mira = Race.rivals[0];
  shotPlaceKart(mira, at + 34, -0.30, 2, SGP.maxSpeed * 0.85);
  shotPlaceKart(Race.rivals[1], at - 9, -0.5, 2, SGP.maxSpeed * 0.7);
  shotPlaceKart(Race.rivals[2], at + 44, 0.2, 2, SGP.maxSpeed * 0.8);
  shotPlaceKart(Race.rivals[4], at - 16, 0.45, 2, SGP.maxSpeed * 0.66);
  Race.raceTime = 15.1;
  Race.bestLapTime = 9.4;
  Race.state = 'racing';
  showRaceMessage('DRIFT!', 2.5);
  shotSyncPlayer();
}

// The finish: P1 reaches the chequered line first, arch overhead,
// LAP 3/3, the field strung out behind.
function shotFinish() {
  const total = Track.segments.length;
  const player = Race.player;
  shotPlaceKart(player, total - 2.2, 0.05, 3, SGP.maxSpeed * 0.97);
  player.boostTime = 1.1;
  const mira = Race.rivals[0], koba = Race.rivals[1];
  // Mira is a lap down, right beside you at the line — you lap her as you
  // cross first. Koba, the real P2, is behind the camera and off-frame.
  shotPlaceKart(mira, total - 1.0, -0.58, 2, SGP.maxSpeed * 0.88);
  shotPlaceKart(koba, total - 15, 0.48, 3, SGP.maxSpeed * 0.84);
  shotPlaceKart(Race.rivals[4], total + 3, 0.42, 2, SGP.maxSpeed * 0.72);
  shotPlaceKart(Race.rivals[2], total - 26, -0.2, 3, SGP.maxSpeed * 0.8);
  shotPlaceKart(Race.rivals[3], total - 40, 0.3, 3, SGP.maxSpeed * 0.75);
  Race.raceTime = 28.6;
  Race.bestLapTime = 9.1;
  Race.state = 'racing';
  showRaceMessage('1ST — YOU CROSS FIRST!', 3.5);
  shotSyncPlayer();
}

function setupShotScene(name) {
  if (name === 'cover') shotCover();
  else if (name === 'grid') shotGrid();
  else if (name === 'drift') shotDrift();
  else if (name === 'finish') shotFinish();
  else return false;
  return true;
}
