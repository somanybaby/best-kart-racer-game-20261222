// Sunset Coast GP — the race itself: state, physics, laps, positions.
// One job: turn input and time into kart movement. Rendering lives in
// render.js; this file never touches the canvas.
'use strict';

const Race = {
  state: 'grid',            // grid -> racing -> finished
  countdown: 3.999,
  raceTime: 0,
  position: 0,              // the player camera's z along the track
  playerDx: 0,
  speedRatio: 0,
  player: null,
  rivals: [],
  message: '',
  messageTime: 0,
  lastLapTime: 0,
  bestLapTime: 0,
  lapStartTime: 0,
  playerPlace: 6,
  shortcutArmed: false,
  finishedOrder: [],

  reset() {
    buildSunsetCoastTrack();
    this.state = 'grid';
    this.countdown = 3.999;
    this.raceTime = 0;
    this.finishedOrder = [];
    this.message = '';
    this.messageTime = 0;
    this.bestLapTime = 0;
    this.lastLapTime = 0;
    this.lapStartTime = 0;
    this.shortcutArmed = false;

    const all = [];
    // Player takes the last grid slot: every screenshot comeback starts here.
    this.player = makeKart(0, true, 5);
    all.push(this.player);
    this.rivals = [];
    for (let i = 0; i < 5; i++) {
      const rival = makeKart(i + 1, false, i);
      this.rivals.push(rival);
      all.push(rival);
    }
    for (const kart of all) {
      const place = gridSlotPlacement(kart.gridSlot);
      kart.offset = place.offset;
      kart.z = (Track.totalLength - place.behind) % Track.totalLength;
      kart.progress = -place.behind;
    }
    this.player.progress -= 60;   // the last grid slot is really last (no tie)
    this.position = (this.player.z - SGP.playerZ + Track.totalLength) % Track.totalLength;
    this.playerDx = 0;
    this.speedRatio = 0;
    this.updatePositions();
  },

  allKarts() {
    return [this.player, ...this.rivals];
  },

  playerSegment() {
    return Track.segmentAt(this.position + SGP.playerZ);
  },

  updatePositions() {
    const ranked = this.allKarts().slice().sort((a, b) => b.progress - a.progress);
    ranked.forEach((kart, i) => { kart.place = i + 1; });
    this.playerPlace = this.player.place;
    return ranked;
  },

  rankedKarts() {
    return this.allKarts().slice().sort((a, b) => b.progress - a.progress);
  },
};

function showRaceMessage(text, seconds) {
  Race.message = text;
  Race.messageTime = seconds;
}

// Advance one kart along the track: boost, spin, items, the shortcut jump
// and lap wrapping all live here so player and rivals play by the same rules.
function advanceKart(kart, seconds, isPlayerControlled) {
  const seg = Track.segmentAt(kart.z);
  if (kart.boostTime > 0) kart.boostTime = Math.max(0, kart.boostTime - seconds);
  if (kart.heldItemTime > 0) kart.heldItemTime = Math.max(0, kart.heldItemTime - seconds);

  if (kart.spinTime > 0) {
    kart.spinTime = Math.max(0, kart.spinTime - seconds);
    const done = 1 - kart.spinTime / 0.85;
    kart.spinAngle = done * Math.PI * 2 * SGP.spinTurns;   // exactly one turn
    kart.speed = Math.min(kart.speed, SGP.maxSpeed * 0.12);
    if (kart.spinTime === 0) { kart.spinAngle = 0; kart.spinTurnsLeft = 0; }
  }

  const before = kart.z;
  kart.z += kart.speed * seconds;
  kart.progress += kart.speed * seconds;

  // Item pickups: crossing a segment with an item close to your line takes it.
  const fromSeg = Math.floor(before / SGP.segmentLength);
  const toSeg = Math.floor(kart.z / SGP.segmentLength);
  for (let s = fromSeg; s <= toSeg; s++) {
    const segNow = Track.segments[((s % Track.segments.length) + Track.segments.length) % Track.segments.length];
    for (const item of segNow.items) {
      if (!item.taken && Math.abs(kart.offset - item.offset) < 0.42) {
        item.taken = true;
        item.respawnAt = Race.raceTime + 8;
        applyItemToKart(kart, item.type, kart.place || 6);
        kart.heldItemTime = 1.6;
        if (isPlayerControlled) {
          if (item.type === 'jelly') showRaceMessage('JELLY SLICK — SPIN OUT!', 1.6);
          else showRaceMessage(ItemKinds[item.type].label + '!', 1.4);
        }
      }
    }
  }

  // The dirt shortcut: enter the hairpin on the dirt side (offset > 0.78)
  // and leave it still on the dirt, and the cut pays out a forward jump —
  // the chord across the corner, once per pass.
  const idx = seg.index;
  const onDirt = kart.offset > 0.78;
  if (idx === Track.shortcutStart && onDirt) kart.shortcutArmed = true;
  if (idx === Track.shortcutEnd && kart.shortcutArmed) {
    kart.shortcutArmed = false;
    if (onDirt) {
      const jump = (Track.shortcutEnd - Track.shortcutStart) * SGP.segmentLength * 0.38;
      kart.z += jump;
      kart.progress += jump;
      if (isPlayerControlled) showRaceMessage('SHORTCUT! THE DIRT CUT PAYS OFF', 2.0);
    }
  }

  // Lap wrap.
  if (kart.z >= Track.totalLength) {
    kart.z -= Track.totalLength;
    kart.lap += 1;
    if (isPlayerControlled) {
      Race.lastLapTime = Race.raceTime - Race.lapStartTime;
      Race.lapStartTime = Race.raceTime;
      if (Race.bestLapTime === 0 || Race.lastLapTime < Race.bestLapTime) Race.bestLapTime = Race.lastLapTime;
    }
    if (kart.lap > SGP.totalLaps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = Race.raceTime;
      Race.finishedOrder.push(kart);
    }
  }
  return seg;
}

function updatePlayer(seconds, input) {
  const kart = Race.player;
  const seg = Race.playerSegment();
  const speedRatio = kart.speed / SGP.maxSpeed;
  Race.speedRatio = speedRatio;

  // Steering: direct at low speed, heavier with speed; drifting throws the
  // kart wider and charges the mini-boost.
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  kart.drifting = !!(input.drift && steer !== 0 && speedRatio > 0.42 && kart.spinTime <= 0);
  const steerPower = kart.drifting ? 2.55 : 2.0;
  Race.playerDx = steer * steerPower * seconds * (0.35 + speedRatio);
  kart.offset += Race.playerDx;
  // The curve throws you outward unless you steer against it.
  kart.offset -= seg.curve * SGP.centrifugal * speedRatio * seconds * (kart.drifting ? 0.45 : 1);
  kart.offset = Math.max(-2.4, Math.min(2.4, kart.offset));
  kart.visualTilt = steer * (kart.drifting ? 0.16 : 0.05) + (kart.drifting ? steer * 0.05 : 0);

  if (kart.drifting) {
    kart.driftCharge = Math.min(SGP.driftChargeMax, kart.driftCharge + seconds * 46);
  } else if (kart.driftCharge > 0) {
    if (kart.driftCharge >= SGP.driftChargeMax * 0.55) {
      kart.boostTime = Math.max(kart.boostTime, 0.55);
      showRaceMessage('DRIFT BOOST!', 0.9);
    }
    kart.driftCharge = 0;
  }

  // Throttle.
  const onDirtCut = seg.index >= Track.shortcutStart && seg.index <= Track.shortcutEnd && kart.offset > 0.78;
  const offRoad = Math.abs(kart.offset) > 1 && !onDirtCut;
  const topSpeed = kart.boostTime > 0 ? SGP.boostSpeed : (offRoad ? SGP.maxSpeed * SGP.offRoadLimit * 3.2 : SGP.maxSpeed);
  if (Race.state === 'racing' && kart.spinTime <= 0) {
    if (input.gas) kart.speed += SGP.maxSpeed * SGP.accelRate * seconds * (kart.boostTime > 0 ? 1.5 : 1);
    else if (input.brake) kart.speed -= SGP.maxSpeed * SGP.brakeRate * seconds;
    else kart.speed -= SGP.maxSpeed * SGP.decelRate * seconds;
  }
  if (offRoad && kart.boostTime <= 0) kart.speed -= SGP.maxSpeed * SGP.offRoadDecel * seconds * speedRatio;
  kart.speed = Math.max(0, Math.min(topSpeed, kart.speed));

  advanceKart(kart, seconds, true);
  // The camera trails the player by playerZ: Race.position is the camera,
  // the player kart itself lives at position + playerZ.
  Race.position = (kart.z - SGP.playerZ + Track.totalLength) % Track.totalLength;

  // Bumping a rival: with boost you spin them once; without it, you bounce.
  for (const rival of Race.rivals) {
    const dz = (rival.z - kart.z + Track.totalLength) % Track.totalLength;
    if (dz < 130 && dz > 0 && Math.abs(rival.offset - kart.offset) < 0.34 && rival.spinTime <= 0) {
      if (kart.boostTime > 0) {
        rival.spinTime = 0.85;
        rival.spinTurnsLeft = SGP.spinTurns;
        showRaceMessage('BUMP! ' + rival.scheme.name + ' SPINS ONCE', 1.5);
      } else {
        kart.speed *= 0.55;
        rival.speed = Math.min(SGP.maxSpeed, rival.speed + 900);
      }
    }
  }
}

function updateRivals(seconds) {
  for (const rival of Race.rivals) {
    if (rival.finished) { rival.speed = Math.max(0, rival.speed - 4000 * seconds); }
    const seg = Track.segmentAt(rival.z);
    rivalSteer(rival, seg, seconds, Race.raceTime);
    const curveDrag = 1 - Math.min(0.30, Math.abs(seg.curve) * 0.055);
    const target = SGP.maxSpeed * rival.aiSkill * curveDrag * (rival.boostTime > 0 ? 1.35 : 1);
    if (rival.spinTime > 0) rival.speed = Math.min(rival.speed, SGP.maxSpeed * 0.12);
    else if (rival.speed < target) rival.speed = Math.min(target, rival.speed + SGP.maxSpeed * 0.26 * seconds);
    else rival.speed = Math.max(target, rival.speed - SGP.maxSpeed * 0.4 * seconds);
    rival.visualTilt = Math.max(-0.14, Math.min(0.14, seg.curve * 0.03));
    advanceKart(rival, seconds, false);
  }
}

function updateRace(seconds, input) {
  if (Race.messageTime > 0) Race.messageTime = Math.max(0, Race.messageTime - seconds);
  for (const seg of Track.segments) {
    for (const item of seg.items) {
      if (item.taken && Race.raceTime >= item.respawnAt) item.taken = false;
    }
  }
  if (Race.state === 'grid') {
    Race.countdown -= seconds;
    if (Race.countdown <= 0) { Race.state = 'racing'; showRaceMessage('GO!', 0.9); }
    return;
  }
  if (Race.state !== 'racing') return;
  Race.raceTime += seconds;
  updatePlayer(seconds, input);
  updateRivals(seconds);
  Race.updatePositions();
  if (Race.player.finished) {
    Race.state = 'finished';
    showRaceMessage(Race.player.place === 1 ? 'FINISH — YOU WIN!' : 'FINISH — P' + Race.player.place, 4);
  }
}
