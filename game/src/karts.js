// Sunset Coast GP — the six karts: colour schemes, drivers and AI pace.
// One job: who is on the grid. Every kart is a different colour so a
// screenshot tells them apart at a glance; names are all original.
'use strict';

const KartSchemes = [
  { name: 'YOU', body: '#e33f4e', accent: '#ffd83d', helmet: '#f5f0e6', suit: '#e33f4e', number: 7, wingWord: 'SUNSET' },
  { name: 'MIRA', body: '#39c2ff', accent: '#ffffff', helmet: '#ffd83d', suit: '#1d7fb8', number: 3, wingWord: 'MIRA' },
  { name: 'KOBA', body: '#37d67a', accent: '#14532d', helmet: '#37d67a', suit: '#14532d', number: 5, wingWord: 'KOBA' },
  { name: 'PIPPA', body: '#ff8a3d', accent: '#7c2d12', helmet: '#ff8a3d', suit: '#c2410c', number: 9, wingWord: 'PIPPA' },
  { name: 'ZED', body: '#b678ff', accent: '#3b1470', helmet: '#241432', suit: '#6d28d9', number: 2, wingWord: 'ZED' },
  { name: 'OTTO', body: '#f5f0e6', accent: '#e33f4e', helmet: '#39c2ff', suit: '#475569', number: 11, wingWord: 'OTTO' },
];

// A kart's live state. `progress` is total world units travelled this race
// (lap * trackLength + position), which is what positions are ranked by.
function makeKart(schemeIndex, isPlayer, gridSlot) {
  return {
    scheme: KartSchemes[schemeIndex],
    isPlayer: isPlayer,
    gridSlot: gridSlot,
    offset: 0,               // lateral position, -1..1 across the road
    z: 0,                    // position along the track this lap
    progress: 0,
    speed: 0,
    lap: 1,
    finished: false,
    finishTime: 0,
    boostTime: 0,
    spinTime: 0,
    spinTurnsLeft: 0,
    spinAngle: 0,
    driftCharge: 0,
    drifting: false,
    heldItem: '',
    heldItemTime: 0,
    aiSkill: 0.86 + (gridSlot % 5) * 0.035,   // rivals are close, not equal
    aiLanePhase: gridSlot * 1.7,
  };
}

// Grid slots: two columns, player starts last — the comeback is the story.
// Returns lateral offset and how far behind the line the slot sits.
function gridSlotPlacement(slot) {
  const col = slot % 2 === 0 ? -0.42 : 0.42;
  const row = Math.floor(slot / 2);
  return { offset: col, behind: 40 + row * 850 };
}

// Rival driving: follow the road's racing line (lean into the curve's
// inside), take the dirt shortcut when close to it, and chase nitro rows.
function rivalSteer(kart, segment, seconds, raceTime) {
  const inside = segment.curve > 0.4 ? -0.35 : (segment.curve < -0.4 ? 0.35 : 0);
  const wobble = Math.sin(raceTime * 0.7 + kart.aiLanePhase) * 0.13;
  let target = inside + wobble;
  const nearShortcut = Math.abs(segment.index - Track.shortcutStart) < 26;
  if (nearShortcut && kart.scheme.number % 2 === 1) target = 0.55;  // odd plates try the cut
  kart.offset += (target - kart.offset) * Math.min(1, seconds * 2.2);
}
