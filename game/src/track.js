// Sunset Coast GP — the Sunset Coast circuit: segment list, scenery, shortcut.
// One job: build the track data every other file reads. No drawing, no physics.
'use strict';

// Small seeded random so the scenery layout is identical on every load
// (the screenshot scenes depend on the track never changing shape).
function trackRandom(seedStart) {
  let seed = seedStart >>> 0;
  return function nextRandom() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const Track = {
  segments: [],
  totalLength: 0,
  shortcutStart: 0,   // segment index where the dirt shortcut leaves the road
  shortcutEnd: 0,     // segment index where it rejoins
  finishIndex: 0,     // the start/finish line segment

  addSegment(curve, zone) {
    const n = this.segments.length;
    this.segments.push({
      index: n,
      curve: curve,
      zone: zone,
      kerbBand: Math.floor(n / SGP.rumbleLength) % 2,
      sprites: [],
      items: [],
      karts: [],
    });
  },

  addRoad(enter, hold, leave, curve, zone) {
    const total = enter + hold + leave;
    for (let i = 0; i < enter; i++) this.addSegment(easeInCurve(i / enter) * curve, zone);
    for (let i = 0; i < hold; i++) this.addSegment(curve, zone);
    for (let i = 0; i < leave; i++) this.addSegment(curve - easeOutCurve(i / leave) * curve, zone);
    return total;
  },

  segmentAt(z) {
    const idx = Math.floor(z / SGP.segmentLength) % this.segments.length;
    return this.segments[(idx + this.segments.length) % this.segments.length];
  },

  placeSprite(segmentIndex, type, offset) {
    const seg = this.segments[segmentIndex % this.segments.length];
    seg.sprites.push({ type: type, offset: offset });
  },

  placeItem(segmentIndex, type, offset) {
    const seg = this.segments[segmentIndex % this.segments.length];
    seg.items.push({ type: type, offset: offset, taken: false, respawnAt: 0 });
  },
};

function easeInCurve(t) { return t * t; }
function easeOutCurve(t) { return 1 - (1 - t) * (1 - t); }

// The Sunset Coast lap, section by section. The hairpin is where the dirt
// shortcut cuts the corner: its segment range is recorded so the minimap,
// the roadside sign and the AI all agree on where it is.
function buildSunsetCoastTrack() {
  Track.segments = [];
  const rnd = trackRandom(20261223);

  Track.addRoad(30, 30, 30, 0, 'grandstand');            // start/finish straight
  Track.addRoad(24, 24, 24, 1.6, 'palms');               // gentle right past the palms
  Track.addRoad(20, 20, 20, -2.4, 'beach');              // left sweeper along the sea
  Track.addRoad(26, 26, 26, 0, 'beach');                 // boardwalk straight, item row
  const hairpinStart = Track.segments.length;
  Track.addRoad(22, 30, 22, 4.6, 'hairpin');             // the big right hairpin
  const hairpinEnd = Track.segments.length;
  Track.shortcutStart = hairpinStart + 16;
  Track.shortcutEnd = hairpinEnd - 14;
  Track.addRoad(20, 16, 20, -1.8, 'fairground');         // left past the ferris wheel
  Track.addRoad(18, 18, 18, 2.2, 'lighthouse');          // right climb to the lighthouse
  Track.addRoad(24, 20, 24, 0, 'grandstand');            // home straight back to the line
  Track.totalLength = Track.segments.length * SGP.segmentLength;
  Track.finishIndex = 0;

  // Scenery, dense enough that any frame of the lap looks like race day:
  // palms, lamps, flowering bushes, beach umbrellas, balloons, packed
  // grandstands, bunting overhead and boards that name the place.
  for (let i = 0; i < Track.segments.length; i++) {
    const seg = Track.segments[i];
    if (i % 5 === 0) Track.placeSprite(i, 'palm', -2.5 - rnd() * 1.5);
    if (i % 6 === 3) Track.placeSprite(i, 'palm', 2.7 + rnd() * 1.3);
    if (i % 11 === 0) Track.placeSprite(i, 'lamp', 1.9);
    if (i % 13 === 0) Track.placeSprite(i, 'lamp', -1.9);
    if (i % 8 === 2) Track.placeSprite(i, 'bush', -2.1 - rnd() * 0.7);
    if (i % 9 === 6) Track.placeSprite(i, 'bush', 2.2 + rnd() * 0.7);
    if (seg.zone === 'grandstand' && i % 6 === 0) Track.placeSprite(i, 'flagpole', -3.4);
    if (seg.zone === 'fairground' && i % 8 === 0) Track.placeSprite(i, 'balloon', 3.6 + rnd());
    if (seg.zone === 'beach' && i % 10 === 5) Track.placeSprite(i, 'umbrella', -3.1 - rnd() * 0.8);
    if (seg.zone === 'beach' && i % 14 === 8) Track.placeSprite(i, 'umbrella', 3.3 + rnd() * 0.6);
    // festival bunting over the road through the crowd zones
    if ((seg.zone === 'grandstand' || seg.zone === 'hairpin' || seg.zone === 'fairground') && i % 17 === 4) {
      seg.bunting = true;
    }
  }
  // packed stands: both straights and the outside of the hairpin
  Track.placeSprite(16, 'grandstand', -4.3);
  Track.placeSprite(52, 'grandstand', 4.3);
  Track.placeSprite(Track.shortcutStart + 8, 'grandstand', -4.4);
  Track.placeSprite(Track.shortcutStart + 40, 'grandstand', -3.6);
  Track.placeSprite(Track.segments.length - 34, 'grandstand', 4.3);
  Track.placeSprite(Track.segments.length - 66, 'grandstand', -4.3);
  Track.placeSprite(6, 'billboard', -3.8);               // SUNSET COAST GP board
  Track.placeSprite(Track.shortcutStart - 10, 'shortcutSign', 1.75);
  Track.placeSprite(Track.shortcutStart + 2, 'shortcutSign', 1.75);
  Track.placeSprite(Track.segments.length - 18, 'billboard', 3.9);
  Track.placeSprite(hairpinStart - 44, 'billboard', 3.9);
  Track.placeSprite(hairpinEnd + 34, 'billboard', -3.9);

  // Pickup rows the whole field can see coming: a star line on the
  // boardwalk, nitro cans before the hairpin, jelly slicks after it.
  const starRow = hairpinStart - 66;
  Track.placeItem(starRow, 'sunstar', -0.45);
  Track.placeItem(starRow, 'sunstar', 0.45);
  Track.placeItem(starRow + 9, 'sunstar', 0);
  Track.placeItem(hairpinStart - 20, 'nitro', -0.5);
  Track.placeItem(hairpinStart - 20, 'nitro', 0.5);
  Track.placeItem(Track.shortcutStart - 24, 'nitro', 0.34);
  Track.placeItem(Track.shortcutStart - 8, 'nitro', -0.4);
  Track.placeItem(Track.shortcutStart + 4, 'sunstar', 0.3);
  Track.placeItem(Track.shortcutStart - 2, 'jelly', 0.8);
  // The cut pays: a Sun Star sits on the dirt line itself, a nitro just
  // after the rejoin — taking the shortcut is how you come back.
  Track.placeItem(Track.shortcutStart + 23, 'sunstar', 1.28);
  Track.placeItem(Track.shortcutStart + 27, 'sunstar', 1.10);
  Track.placeItem(Track.shortcutStart + 30, 'sunstar', 1.25);
  Track.placeItem(Track.shortcutStart + 38, 'nitro', 0.2);
  Track.placeItem(Track.shortcutStart + 52, 'sunstar', -0.85);
  Track.placeItem(hairpinEnd + 12, 'jelly', -0.3);
  Track.placeItem(hairpinEnd + 26, 'jelly', 0.35);
  Track.placeItem(Track.segments.length - 60, 'nitro', 0);
  Track.placeItem(52, 'sunstar', 0.2);
  Track.placeItem(Track.segments.length - 24, 'sunstar', 0.35);
  Track.placeItem(Track.segments.length - 17, 'nitro', -0.5);
  return Track;
}

// A top-down outline of the lap for the minimap: walk the segments and let
// each curve bend the heading, then record the point. The shortcut is drawn
// as a straight chord between its two recorded ends.
function buildMinimapPoints() {
  const pts = [];
  // Scale the heading step so the lap's total turning is exactly one full
  // circle — the outline then closes on itself like the real circuit.
  // Compress strong curves with a square root so the hairpin reads as a
  // tight corner instead of a full loop, then spread the leftover turning
  // evenly so the outline still closes exactly on itself.
  const bendOf = (c) => Math.sign(c) * Math.sqrt(Math.abs(c));
  let curveSum = 0;
  for (const seg of Track.segments) curveSum += bendOf(seg.curve);
  const baseStep = 0.034;
  const headingStep = baseStep;
  const closureDrift = (Math.PI * 2 - curveSum * baseStep) / Track.segments.length;
  let x = 0, y = 0, heading = 0;
  for (let i = 0; i < Track.segments.length; i++) {
    pts.push({ x: x, y: y });
    heading += bendOf(Track.segments[i].curve) * headingStep + closureDrift;
    x += Math.sin(heading) * 10;
    y -= Math.cos(heading) * 10;
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { pts: pts, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
}
