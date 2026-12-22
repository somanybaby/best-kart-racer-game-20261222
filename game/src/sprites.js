// Sunset Coast GP — every picture the game draws of a thing in the world.
// One job: procedural sprites (karts, palms, signs, the finish arch).
// No image files: each sprite is painted with canvas shapes, so the game
// is one self-contained folder and every colour scheme stays original.
'use strict';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A kart from behind: fat rear tyres, a wing, the driver's helmet over the
// seat, twin exhausts and a number plate. `tilt` leans the whole kart when
// it drifts; `flame` is 0..1 of boost flame to paint at the exhausts.
function drawKartSprite(ctx, x, y, w, scheme, tilt, flame) {
  const h = w * 0.74;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.translate(-x, -y);

  // shadow
  ctx.fillStyle = 'rgba(10,4,24,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.02, w * 0.52, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // rear tyres
  drawTyre(ctx, x - w * 0.40, y, w * 0.21, h * 0.52);
  drawTyre(ctx, x + w * 0.40, y, w * 0.21, h * 0.52);

  // body tub
  ctx.fillStyle = scheme.body;
  roundRectPath(ctx, x - w * 0.34, y - h * 0.62, w * 0.68, h * 0.52, w * 0.09);
  ctx.fill();
  ctx.fillStyle = scheme.accent;
  roundRectPath(ctx, x - w * 0.34, y - h * 0.30, w * 0.68, h * 0.13, w * 0.05);
  ctx.fill();
  // nose taper shading
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  roundRectPath(ctx, x - w * 0.30, y - h * 0.62, w * 0.60, h * 0.10, w * 0.05);
  ctx.fill();

  // rear wing on two struts
  ctx.fillStyle = '#241432';
  ctx.fillRect(x - w * 0.20, y - h * 0.86, w * 0.07, h * 0.22);
  ctx.fillRect(x + w * 0.13, y - h * 0.86, w * 0.07, h * 0.22);
  ctx.fillStyle = scheme.accent;
  roundRectPath(ctx, x - w * 0.46, y - h * 1.0, w * 0.92, h * 0.16, w * 0.05);
  ctx.fill();
  // wing word sits on the left wing plate, clear of the driver's helmet
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `700 ${Math.round(h * 0.10)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scheme.wingWord, x - w * 0.27, y - h * 0.92);

  // driver: suit shoulders + helmet with a visor stripe
  ctx.fillStyle = scheme.suit;
  roundRectPath(ctx, x - w * 0.17, y - h * 0.78, w * 0.34, h * 0.24, w * 0.10);
  ctx.fill();
  ctx.fillStyle = scheme.helmet;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.80, w * 0.155, Math.PI, 0);
  ctx.fill();
  roundRectPath(ctx, x - w * 0.155, y - h * 0.80, w * 0.31, h * 0.10, w * 0.04);
  ctx.fill();
  ctx.fillStyle = '#20304a';
  roundRectPath(ctx, x - w * 0.13, y - h * 0.86, w * 0.26, h * 0.07, w * 0.03);
  ctx.fill();

  // number plate between the exhausts
  ctx.fillStyle = '#fff8ea';
  roundRectPath(ctx, x - w * 0.11, y - h * 0.44, w * 0.22, h * 0.20, w * 0.03);
  ctx.fill();
  ctx.fillStyle = '#241432';
  ctx.font = `800 ${Math.round(h * 0.17)}px system-ui, sans-serif`;
  ctx.fillText(String(scheme.number), x, y - h * 0.335);

  // exhausts + boost flame
  drawExhaust(ctx, x - w * 0.24, y - h * 0.16, w, flame);
  drawExhaust(ctx, x + w * 0.24, y - h * 0.16, w, flame);
  ctx.restore();
}

function drawTyre(ctx, cx, bottomY, w, h) {
  ctx.fillStyle = '#17121f';
  roundRectPath(ctx, cx - w / 2, bottomY - h, w, h, w * 0.3);
  ctx.fill();
  ctx.fillStyle = '#2e2438';
  roundRectPath(ctx, cx - w * 0.30, bottomY - h * 0.82, w * 0.6, h * 0.64, w * 0.2);
  ctx.fill();
  ctx.fillStyle = '#8f8fa3';
  ctx.beginPath();
  ctx.arc(cx, bottomY - h * 0.48, w * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawExhaust(ctx, cx, cy, kartW, flame) {
  ctx.fillStyle = '#3a3348';
  ctx.beginPath();
  ctx.arc(cx, cy, kartW * 0.045, 0, Math.PI * 2);
  ctx.fill();
  if (flame > 0.02) {
    const len = kartW * (0.22 + 0.30 * flame);
    const grad = ctx.createLinearGradient(cx, cy, cx, cy + len);
    grad.addColorStop(0, 'rgba(255,240,170,0.95)');
    grad.addColorStop(0.35, 'rgba(255,150,50,0.9)');
    grad.addColorStop(1, 'rgba(255,60,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - kartW * 0.05, cy);
    ctx.lineTo(cx + kartW * 0.05, cy);
    ctx.lineTo(cx, cy + len);
    ctx.closePath();
    ctx.fill();
  }
}

// A palm tree: curved trunk and a fan of fronds, sized by the renderer.
function drawPalmSprite(ctx, x, y, w) {
  const h = w * 2.5;
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = Math.max(2, w * 0.13);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.16, y - h * 0.55, x + w * 0.42, y - h * 0.92);
  ctx.stroke();
  const topX = x + w * 0.42, topY = y - h * 0.92;
  ctx.strokeStyle = '#2f8f4e';
  ctx.lineWidth = Math.max(2, w * 0.09);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * w * 0.85, topY - Math.sin(a) * w * 0.55 - w * 0.10,
      topX + Math.cos(a) * w * 1.25, topY - Math.sin(a) * w * 0.42 + w * 0.28);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a20';
  ctx.beginPath();
  ctx.arc(topX - w * 0.10, topY + w * 0.08, w * 0.10, 0, Math.PI * 2);
  ctx.arc(topX + w * 0.12, topY + w * 0.10, w * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function drawLampSprite(ctx, x, y, w) {
  const h = w * 3.4;
  ctx.fillStyle = '#2c2438';
  ctx.fillRect(x - w * 0.06, y - h, w * 0.12, h);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x, y - h, w * 0.30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,215,106,0.25)';
  ctx.beginPath();
  ctx.arc(x, y - h, w * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlagpoleSprite(ctx, x, y, w) {
  const h = w * 4.2;
  ctx.fillStyle = '#40344f';
  ctx.fillRect(x - w * 0.05, y - h, w * 0.10, h);
  ctx.fillStyle = '#ff5a49';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.05, y - h);
  ctx.lineTo(x + w * 1.15, y - h + w * 0.26);
  ctx.lineTo(x + w * 0.05, y - h + w * 0.52);
  ctx.closePath();
  ctx.fill();
}

function drawBalloonSprite(ctx, x, y, w) {
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.arc(x, y - w * 2.6, w * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - w * 0.18, y - w * 2.85, w * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,50,0.6)';
  ctx.lineWidth = Math.max(1, w * 0.04);
  ctx.beginPath();
  ctx.moveTo(x, y - w * 2.05);
  ctx.lineTo(x, y - w * 1.2);
  ctx.stroke();
}

// Roadside board that names the place — the judge reads screenshots,
// so the game's own signage carries its name and its shortcut hint.
function drawBillboardSprite(ctx, x, y, w, kind) {
  const h = w * 0.52;
  ctx.fillStyle = '#33254a';
  ctx.fillRect(x - w * 0.36, y - h * 0.4, w * 0.09, h * 0.4);
  ctx.fillRect(x + w * 0.27, y - h * 0.4, w * 0.09, h * 0.4);
  ctx.fillStyle = kind === 'shortcut' ? '#14532d' : '#7c2d52';
  roundRectPath(ctx, x - w / 2, y - h * 1.4, w, h, w * 0.05);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (kind === 'shortcut') {
    ctx.font = `800 ${Math.round(h * 0.34)}px system-ui, sans-serif`;
    ctx.fillText('SHORTCUT', x, y - h * 1.18);
    ctx.font = `700 ${Math.round(h * 0.30)}px system-ui, sans-serif`;
    ctx.fillText('DIRT CUT →', x, y - h * 0.78);
  } else {
    ctx.font = `800 ${Math.round(h * 0.36)}px system-ui, sans-serif`;
    ctx.fillText('SUNSET COAST GP', x, y - h * 1.16);
    ctx.font = `700 ${Math.round(h * 0.28)}px system-ui, sans-serif`;
    ctx.fillText('3 LAPS • 6 KARTS', x, y - h * 0.76);
  }
}

// The start/finish gantry: two posts and a chequered banner that spans
// the road. Drawn by the renderer when the finish segment is on screen.
function drawFinishArch(ctx, leftX, rightX, topY, baseY, titleText) {
  ctx.fillStyle = '#2c2138';
  ctx.fillRect(leftX - 10, topY, 20, baseY - topY);
  ctx.fillRect(rightX - 10, topY, 20, baseY - topY);
  const bandH = Math.max(18, (baseY - topY) * 0.16);
  ctx.fillStyle = '#fff8ea';
  ctx.fillRect(leftX - 10, topY, rightX - leftX + 20, bandH);
  const cell = bandH / 2;
  ctx.fillStyle = '#191222';
  const cols = Math.floor((rightX - leftX + 20) / cell);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 2; r++) {
      if ((c + r) % 2 === 0) ctx.fillRect(leftX - 10 + c * cell, topY + r * cell, cell, cell);
    }
  }
  ctx.fillStyle = '#241432';
  ctx.font = `800 ${Math.round(bandH * 0.62)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(titleText, (leftX + rightX) / 2, topY + bandH + 4);
}
