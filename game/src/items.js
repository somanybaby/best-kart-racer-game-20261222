// Sunset Coast GP — the pickups: what they are, what they do, how they look.
// One job: item definitions and item effects. Original names only:
// a Sun Star (comeback boost), a Nitro Can (straight boost) and a
// Jelly Slick (a puddle that spins whoever slides through it — once).
'use strict';

const ItemKinds = {
  sunstar: {
    label: 'SUN STAR',
    blurb: 'comeback boost — the further back you are, the longer it burns',
    color: '#ffd83d',
  },
  nitro: {
    label: 'NITRO CAN',
    blurb: 'a short, hard boost',
    color: '#39c2ff',
  },
  jelly: {
    label: 'JELLY SLICK',
    blurb: 'slide through and you spin exactly once',
    color: '#b678ff',
  },
};

// How long a Sun Star burns for the kart in `position` (1 = leading).
// Last place gets the longest burn: that is the comeback the rules ask for.
function sunStarBurnSeconds(position) {
  return 1.1 + Math.max(0, position - 1) * 0.55;
}

function applyItemToKart(kart, itemType, racePosition) {
  if (itemType === 'sunstar') {
    kart.boostTime = Math.max(kart.boostTime, sunStarBurnSeconds(racePosition));
    kart.heldItem = 'SUN STAR!';
  } else if (itemType === 'nitro') {
    kart.boostTime = Math.max(kart.boostTime, 0.9);
    kart.heldItem = 'NITRO!';
  } else if (itemType === 'jelly') {
    if (kart.spinTime <= 0 && kart.boostTime <= 0) {
      kart.spinTime = 0.85;              // one full turn, then it stops
      kart.spinTurnsLeft = SGP.spinTurns;
      kart.heldItem = 'SPIN OUT!';
    }
  }
}

// The floating pickup as it sits on the road, drawn big and simple so it
// reads at a glance long before a kart reaches it.
function drawItemSprite(ctx, x, y, w, itemType, bobPhase) {
  const bobY = y - Math.sin(bobPhase) * w * 0.08;
  // pulsing ground ring so a pickup reads from far down the road
  const ringR = w * (0.52 + 0.10 * Math.sin(bobPhase * 1.7));
  ctx.strokeStyle = itemType === 'jelly' ? 'rgba(150,255,120,0.55)' : 'rgba(255,216,61,0.65)';
  ctx.lineWidth = Math.max(1.5, w * 0.05);
  ctx.beginPath();
  ctx.ellipse(x, y - w * 0.02, ringR, ringR * 0.30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, bobY);
  if (itemType === 'sunstar') drawSunStar(ctx, w);
  else if (itemType === 'nitro') drawNitroCan(ctx, w);
  else drawJellySlick(ctx, w, y - bobY);
  ctx.restore();
  // sparkle flecks around the prize
  if (itemType !== 'jelly') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      const a = bobPhase * 0.9 + i * Math.PI * 2 / 3;
      const sx = x + Math.cos(a) * w * 0.62;
      const sy = bobY - w * 0.5 + Math.sin(a) * w * 0.34;
      const r = Math.max(1.2, w * 0.045);
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 2);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx, sy + r * 2);
      ctx.lineTo(sx - r, sy);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawSunStar(ctx, w) {
  ctx.fillStyle = 'rgba(255,216,61,0.30)';
  ctx.beginPath();
  ctx.arc(0, -w * 0.5, w * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd83d';
  ctx.strokeStyle = '#e8930c';
  ctx.lineWidth = Math.max(1.5, w * 0.05);
  ctx.beginPath();
  const spikes = 8, outer = w * 0.48, inner = w * 0.24;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = -w * 0.5 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a4a00';
  ctx.beginPath();
  ctx.arc(-w * 0.10, -w * 0.55, w * 0.045, 0, Math.PI * 2);
  ctx.arc(w * 0.10, -w * 0.55, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

function drawNitroCan(ctx, w) {
  ctx.fillStyle = '#1d7fb8';
  roundRectPath(ctx, -w * 0.26, -w * 0.95, w * 0.52, w * 0.85, w * 0.08);
  ctx.fill();
  ctx.fillStyle = '#39c2ff';
  roundRectPath(ctx, -w * 0.26, -w * 0.95, w * 0.52, w * 0.24, w * 0.08);
  ctx.fill();
  ctx.fillStyle = '#dff6ff';
  ctx.font = `800 ${Math.round(w * 0.30)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N2O', 0, -w * 0.55);
  ctx.fillStyle = '#0e4a6e';
  ctx.fillRect(-w * 0.10, -w * 1.12, w * 0.20, w * 0.18);
}

function drawJellySlick(ctx, w, groundDrop) {
  ctx.fillStyle = 'rgba(150,80,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, groundDrop - w * 0.06, w * 0.62, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,180,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, groundDrop - w * 0.09, w * 0.20, w * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}
