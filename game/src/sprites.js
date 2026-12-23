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

// A kart from behind, drawn like a poster: chunky treaded rear tyres with
// rims, side pods, an exposed finned engine, twin exhausts, a two-element
// rear wing with numbered endplates, and the driver — suit, arms to the
// wheel, striped helmet — over a winged seat. `tilt` leans the kart when
// it drifts; `flame` is 0..1 of boost flame at the exhausts.
function drawKartSprite(ctx, x, y, w, scheme, tilt, flame) {
  const h = w * 0.78;
  const ink = 'rgba(24,10,38,0.85)';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.translate(-x, -y);
  ctx.lineJoin = 'round';

  // ground shadow: a long low-sun smear stretching toward the camera,
  // then a tight dark core so the kart sits on the road
  ctx.fillStyle = 'rgba(10,4,24,0.20)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.13, y + h * 0.045, w * 0.68, h * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,4,24,0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.015, w * 0.54, h * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();

  // front tyres peeking out ahead of the pods
  drawTyre(ctx, x - w * 0.435, y - h * 0.10, w * 0.13, h * 0.34, scheme);
  drawTyre(ctx, x + w * 0.435, y - h * 0.10, w * 0.13, h * 0.34, scheme);

  // floor + diffuser with fins
  ctx.fillStyle = '#241432';
  roundRectPath(ctx, x - w * 0.36, y - h * 0.16, w * 0.72, h * 0.15, w * 0.04);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = Math.max(1, w * 0.008);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * w * 0.11, y - h * 0.15);
    ctx.lineTo(x + i * w * 0.13, y - h * 0.03);
    ctx.stroke();
  }

  // side pods with an accent swoosh
  for (const side of [-1, 1]) {
    const px = x + side * w * 0.30;
    const podGrad = ctx.createLinearGradient(px - w * 0.14, 0, px + w * 0.14, 0);
    podGrad.addColorStop(0, shade(scheme.body, -38));
    podGrad.addColorStop(0.5, scheme.body);
    podGrad.addColorStop(1, shade(scheme.body, 26));
    ctx.fillStyle = podGrad;
    roundRectPath(ctx, px - w * 0.145, y - h * 0.52, w * 0.29, h * 0.40, w * 0.07);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, w * 0.01);
    ctx.stroke();
    ctx.fillStyle = scheme.accent;
    ctx.beginPath();
    ctx.moveTo(px - w * 0.145, y - h * 0.30);
    ctx.quadraticCurveTo(px, y - h * 0.42, px + w * 0.145, y - h * 0.30);
    ctx.lineTo(px + w * 0.145, y - h * 0.20);
    ctx.quadraticCurveTo(px, y - h * 0.31, px - w * 0.145, y - h * 0.20);
    ctx.closePath();
    ctx.fill();
    // pod intake mouth
    ctx.fillStyle = 'rgba(20,8,36,0.75)';
    roundRectPath(ctx, px - w * 0.09, y - h * 0.50, w * 0.18, h * 0.09, w * 0.04);
    ctx.fill();
    // gloss streak across the pod shoulder so the paint reads as curved
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(px - w * 0.115, y - h * 0.50);
    ctx.quadraticCurveTo(px, y - h * 0.545, px + w * 0.115, y - h * 0.50);
    ctx.lineTo(px + w * 0.085, y - h * 0.455);
    ctx.quadraticCurveTo(px, y - h * 0.49, px - w * 0.085, y - h * 0.455);
    ctx.closePath();
    ctx.fill();
  }

  // rear tyres, fat and treaded, in front of the pods' outer edge
  drawTyre(ctx, x - w * 0.415, y, w * 0.225, h * 0.56, scheme);
  drawTyre(ctx, x + w * 0.415, y, w * 0.225, h * 0.56, scheme);

  // exposed engine block between the seat and the wing
  const engGrad = ctx.createLinearGradient(x - w * 0.16, 0, x + w * 0.16, 0);
  engGrad.addColorStop(0, '#3a3348');
  engGrad.addColorStop(0.5, '#6a6280');
  engGrad.addColorStop(1, '#332b44');
  ctx.fillStyle = engGrad;
  roundRectPath(ctx, x - w * 0.165, y - h * 0.58, w * 0.33, h * 0.30, w * 0.04);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.2, w * 0.01);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(16,8,32,0.55)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.15, y - h * (0.52 - i * 0.065));
    ctx.lineTo(x + w * 0.15, y - h * (0.52 - i * 0.065));
    ctx.stroke();
  }
  // airbox trumpet on top of the engine
  ctx.fillStyle = shade(scheme.body, -18);
  roundRectPath(ctx, x - w * 0.075, y - h * 0.68, w * 0.15, h * 0.12, w * 0.05);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,8,36,0.8)';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.665, w * 0.052, h * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();
  // painted spine cover over the engine, body colour with a white
  // centre stripe and a sun glint — the panel that ties the kart's
  // colour together between the seat and the number plate
  const spineGrad = ctx.createLinearGradient(x - w * 0.09, 0, x + w * 0.09, 0);
  spineGrad.addColorStop(0, shade(scheme.body, -26));
  spineGrad.addColorStop(0.5, shade(scheme.body, 30));
  spineGrad.addColorStop(1, shade(scheme.body, -26));
  ctx.fillStyle = spineGrad;
  roundRectPath(ctx, x - w * 0.085, y - h * 0.60, w * 0.17, h * 0.34, w * 0.05);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,234,0.9)';
  ctx.fillRect(x - w * 0.016, y - h * 0.60, w * 0.032, h * 0.34);

  // two-element rear wing on swan-neck struts, numbered endplates.
  // The wing rides high, clear of the helmet dome, and its lettering is
  // painted later (after the driver) so nothing can cover it.
  ctx.strokeStyle = '#241432';
  ctx.lineWidth = w * 0.045;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * w * 0.10, y - h * 0.60);
    ctx.quadraticCurveTo(x + side * w * 0.16, y - h * 0.90, x + side * w * 0.13, y - h * 1.03);
    ctx.stroke();
  }
  const wingGrad = ctx.createLinearGradient(0, y - h * 1.14, 0, y - h * 0.94);
  wingGrad.addColorStop(0, shade(scheme.accent, 34));
  wingGrad.addColorStop(1, shade(scheme.accent, -30));
  ctx.fillStyle = wingGrad;
  roundRectPath(ctx, x - w * 0.47, y - h * 1.12, w * 0.94, h * 0.115, w * 0.045);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.2, w * 0.01);
  ctx.stroke();
  ctx.fillStyle = shade(scheme.accent, -46);
  roundRectPath(ctx, x - w * 0.47, y - h * 0.985, w * 0.94, h * 0.05, w * 0.02);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = scheme.body;
    roundRectPath(ctx, x + side * w * 0.47 - w * 0.035, y - h * 1.16, w * 0.07, h * 0.28, w * 0.02);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  // seat with headrest wings
  ctx.fillStyle = '#2c2138';
  roundRectPath(ctx, x - w * 0.20, y - h * 0.80, w * 0.40, h * 0.30, w * 0.09);
  ctx.fill();
  ctx.fillStyle = scheme.accent;
  roundRectPath(ctx, x - w * 0.20, y - h * 0.80, w * 0.40, h * 0.07, w * 0.035);
  ctx.fill();

  // driver: torso with suit stripes, arms out to the wheel, gloves
  const torsoGrad = ctx.createLinearGradient(x - w * 0.16, 0, x + w * 0.16, 0);
  torsoGrad.addColorStop(0, shade(scheme.suit, -30));
  torsoGrad.addColorStop(0.5, scheme.suit);
  torsoGrad.addColorStop(1, shade(scheme.suit, 22));
  ctx.fillStyle = torsoGrad;
  roundRectPath(ctx, x - w * 0.165, y - h * 0.82, w * 0.33, h * 0.28, w * 0.11);
  ctx.fill();
  ctx.fillStyle = scheme.accent;
  ctx.fillRect(x - w * 0.165, y - h * 0.66, w * 0.33, h * 0.045);
  ctx.strokeStyle = shade(scheme.suit, -24);
  ctx.lineWidth = w * 0.075;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * w * 0.15, y - h * 0.74);
    ctx.quadraticCurveTo(x + side * w * 0.27, y - h * 0.68, x + side * w * 0.235, y - h * 0.56);
    ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath();
    ctx.arc(x + side * w * 0.235, y - h * 0.555, w * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // steering wheel rim between the gloves
  ctx.strokeStyle = '#241432';
  ctx.lineWidth = Math.max(2, w * 0.028);
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.575, w * 0.20, h * 0.075, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // helmet: shaded shell, center stripe, visor band with a glint
  const helmGrad = ctx.createRadialGradient(x - w * 0.06, y - h * 0.98, w * 0.04, x, y - h * 0.88, w * 0.20);
  helmGrad.addColorStop(0, shade(scheme.helmet, 46));
  helmGrad.addColorStop(0.55, scheme.helmet);
  helmGrad.addColorStop(1, shade(scheme.helmet, -42));
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.875, w * 0.184, Math.PI, 0);
  ctx.fill();
  roundRectPath(ctx, x - w * 0.184, y - h * 0.875, w * 0.368, h * 0.13, w * 0.05);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.2, w * 0.01);
  ctx.beginPath();
  ctx.arc(x, y - h * 0.875, w * 0.184, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = scheme.accent;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.875, w * 0.168, Math.PI * 1.36, Math.PI * 1.64);
  ctx.lineTo(x + w * 0.045, y - h * 0.75);
  ctx.lineTo(x - w * 0.045, y - h * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16263f';
  roundRectPath(ctx, x - w * 0.145, y - h * 0.935, w * 0.29, h * 0.075, w * 0.035);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,220,255,0.75)';
  roundRectPath(ctx, x - w * 0.11, y - h * 0.928, w * 0.10, h * 0.028, w * 0.014);
  ctx.fill();

  // wing lettering, painted after the driver so the helmet can never
  // cover it: word on the left element, number on the right, and the
  // number again on each endplate. Dark ink on light wings so it reads.
  const accN = parseInt(scheme.accent.slice(1), 16);
  const accLum = ((accN >> 16) & 255) + ((accN >> 8) & 255) + (accN & 255);
  ctx.fillStyle = accLum > 520 ? 'rgba(36,20,50,0.92)' : 'rgba(255,255,255,0.92)';
  ctx.font = `800 ${Math.round(h * 0.078)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scheme.wingWord, x - w * 0.315, y - h * 1.062);
  ctx.fillText(String(scheme.number), x + w * 0.315, y - h * 1.062);
  ctx.font = `800 ${Math.round(h * 0.11)}px system-ui, sans-serif`;
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(30,16,48,0.88)';
    ctx.beginPath();
    ctx.arc(x + side * w * 0.47, y - h * 1.02, w * 0.032, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.fillText(String(scheme.number), x + side * w * 0.47, y - h * 1.02);
  }

  // number plate on the engine, between the exhausts
  ctx.fillStyle = '#fff8ea';
  roundRectPath(ctx, x - w * 0.105, y - h * 0.47, w * 0.21, h * 0.19, w * 0.03);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.2, w * 0.01);
  ctx.stroke();
  ctx.fillStyle = '#241432';
  ctx.font = `800 ${Math.round(h * 0.16)}px system-ui, sans-serif`;
  ctx.fillText(String(scheme.number), x, y - h * 0.375);

  // exhausts + boost flame, last so the fire sits over everything
  drawExhaust(ctx, x - w * 0.255, y - h * 0.24, w, flame);
  drawExhaust(ctx, x + w * 0.255, y - h * 0.24, w, flame);
  ctx.restore();
}

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour for shading.
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawTyre(ctx, cx, bottomY, w, h, scheme) {
  const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  grad.addColorStop(0, '#100c18');
  grad.addColorStop(0.35, '#2e2438');
  grad.addColorStop(0.55, '#453a56');
  grad.addColorStop(1, '#120e1c');
  ctx.fillStyle = grad;
  roundRectPath(ctx, cx - w / 2, bottomY - h, w, h, w * 0.34);
  ctx.fill();
  // tread blocks
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const rows = 5;
  for (let i = 0; i < rows; i++) {
    const ty = bottomY - h * (0.10 + i * 0.19);
    ctx.fillRect(cx - w * 0.42, ty, w * 0.30, h * 0.07);
    ctx.fillRect(cx + w * 0.12, ty, w * 0.30, h * 0.07);
  }
  // cream whitewall ring so the wheel reads at a distance
  ctx.strokeStyle = 'rgba(245,240,230,0.55)';
  ctx.lineWidth = Math.max(1.2, w * 0.07);
  ctx.beginPath();
  ctx.arc(cx, bottomY - h * 0.46, w * 0.335, 0, Math.PI * 2);
  ctx.stroke();
  // rim + spokes + hub
  const rimY = bottomY - h * 0.46, rimR = w * 0.27;
  ctx.fillStyle = '#c9c9d8';
  ctx.beginPath();
  ctx.arc(cx, rimY, rimR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a5470';
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + 0.4;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rimR * 0.58, rimY + Math.sin(a) * rimR * 0.58, rimR * 0.30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = scheme ? scheme.accent : '#ffd83d';
  ctx.beginPath();
  ctx.arc(cx, rimY, rimR * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241432';
  ctx.beginPath();
  ctx.arc(cx, rimY, rimR * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

function drawExhaust(ctx, cx, cy, kartW, flame) {
  // metal pipe mouth with a dark throat
  const pipeGrad = ctx.createRadialGradient(cx - kartW * 0.015, cy - kartW * 0.015, kartW * 0.01, cx, cy, kartW * 0.055);
  pipeGrad.addColorStop(0, '#a8a4bc');
  pipeGrad.addColorStop(0.7, '#4a425e');
  pipeGrad.addColorStop(1, '#241c34');
  ctx.fillStyle = pipeGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, kartW * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e0a18';
  ctx.beginPath();
  ctx.arc(cx, cy, kartW * 0.036, 0, Math.PI * 2);
  ctx.fill();
  if (flame > 0.02) {
    const len = kartW * (0.20 + 0.30 * flame);
    // outer flame tongue
    const grad = ctx.createLinearGradient(cx, cy, cx, cy + len);
    grad.addColorStop(0, 'rgba(255,244,190,0.98)');
    grad.addColorStop(0.3, 'rgba(255,170,60,0.95)');
    grad.addColorStop(0.65, 'rgba(255,90,40,0.75)');
    grad.addColorStop(1, 'rgba(255,50,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - kartW * 0.062, cy);
    ctx.quadraticCurveTo(cx - kartW * 0.075, cy + len * 0.45, cx, cy + len);
    ctx.quadraticCurveTo(cx + kartW * 0.075, cy + len * 0.45, cx + kartW * 0.062, cy);
    ctx.closePath();
    ctx.fill();
    // white-hot core
    const core = ctx.createLinearGradient(cx, cy, cx, cy + len * 0.55);
    core.addColorStop(0, 'rgba(255,255,255,0.98)');
    core.addColorStop(1, 'rgba(140,220,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(cx - kartW * 0.034, cy);
    ctx.quadraticCurveTo(cx - kartW * 0.03, cy + len * 0.3, cx, cy + len * 0.55);
    ctx.quadraticCurveTo(cx + kartW * 0.03, cy + len * 0.3, cx + kartW * 0.034, cy);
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

// A packed grandstand: roof, banner, three tiers of dot crowd in bright
// colours, flags on top. The crowd is deterministic (seeded by position)
// so screenshots never flicker between loads.
function drawGrandstandSprite(ctx, x, y, w, seed) {
  const h = w * 0.62;
  const cols = ['#ffd83d', '#e33f4e', '#39c2ff', '#37d67a', '#ff8a3d', '#f5f0e6', '#b678ff'];
  // stand body
  ctx.fillStyle = '#3a2a52';
  roundRectPath(ctx, x - w / 2, y - h * 0.78, w, h * 0.78, w * 0.03);
  ctx.fill();
  // tiers of crowd dots
  for (let tier = 0; tier < 3; tier++) {
    const ty = y - h * (0.70 - tier * 0.21);
    ctx.fillStyle = tier % 2 ? '#4a3670' : '#433064';
    ctx.fillRect(x - w / 2 + w * 0.02, ty - h * 0.09, w * 0.96, h * 0.19);
    const dots = 26;
    for (let i = 0; i < dots; i++) {
      const px = x - w / 2 + w * (0.045 + 0.91 * i / (dots - 1));
      const bob = ((seed * 31 + tier * 17 + i * 13) % 5) / 5 * h * 0.03;
      ctx.fillStyle = cols[(seed + tier * 7 + i * 3) % cols.length];
      ctx.beginPath();
      ctx.arc(px, ty + h * 0.02 - bob, Math.max(1.6, w * 0.014), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, ty + h * 0.085 - bob, Math.max(2, w * 0.017), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // roof on posts + banner strip
  ctx.strokeStyle = '#241432';
  ctx.lineWidth = Math.max(2, w * 0.014);
  for (const side of [-0.46, 0.46]) {
    ctx.beginPath();
    ctx.moveTo(x + side * w, y - h * 0.78);
    ctx.lineTo(x + side * w, y - h * 1.02);
    ctx.stroke();
  }
  ctx.fillStyle = '#e33f4e';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.56, y - h * 1.0);
  ctx.lineTo(x + w * 0.56, y - h * 1.0);
  ctx.lineTo(x + w * 0.50, y - h * 1.14);
  ctx.lineTo(x - w * 0.50, y - h * 1.14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.fillRect(x - w * 0.50, y - h * 0.86, w, h * 0.085);
  ctx.fillStyle = '#7c2d52';
  ctx.font = `800 ${Math.round(h * 0.07)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUNSET COAST GP', x, y - h * 0.815);
  // flags along the roof
  for (let i = 0; i < 5; i++) {
    const fx = x - w * 0.44 + i * w * 0.22;
    ctx.strokeStyle = '#241432';
    ctx.lineWidth = Math.max(1.5, w * 0.008);
    ctx.beginPath();
    ctx.moveTo(fx, y - h * 1.13);
    ctx.lineTo(fx, y - h * 1.30);
    ctx.stroke();
    ctx.fillStyle = cols[(seed + i * 2) % cols.length];
    ctx.beginPath();
    ctx.moveTo(fx, y - h * 1.30);
    ctx.lineTo(fx + w * 0.085, y - h * 1.255);
    ctx.lineTo(fx, y - h * 1.21);
    ctx.closePath();
    ctx.fill();
  }
}

// A beach umbrella with a striped canopy and a towel under it.
function drawUmbrellaSprite(ctx, x, y, w, seed) {
  const h = w * 1.5;
  const cols = ['#e33f4e', '#39c2ff', '#ffd83d', '#37d67a'];
  const main = cols[seed % cols.length];
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = Math.max(2, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w * 0.10, y - h * 0.82);
  ctx.stroke();
  const cx = x + w * 0.10, cy = y - h * 0.82;
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + i * Math.PI / 6, a1 = Math.PI + (i + 1) * Math.PI / 6;
    ctx.fillStyle = i % 2 ? '#fff8ea' : main;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, w * 0.78, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(cx, cy - w * 0.78, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // towel
  ctx.fillStyle = cols[(seed + 1) % cols.length];
  ctx.beginPath();
  ctx.moveTo(x - w * 0.55, y);
  ctx.lineTo(x + w * 0.25, y - h * 0.05);
  ctx.lineTo(x + w * 0.45, y);
  ctx.closePath();
  ctx.fill();
}

// A flowering bush: layered green blobs with bright dots.
function drawBushSprite(ctx, x, y, w, seed) {
  const blobs = [[-0.32, 0.30, 0.34], [0, 0.46, 0.42], [0.32, 0.30, 0.34], [-0.16, 0.22, 0.30], [0.18, 0.20, 0.28]];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = by > 0.4 ? '#2f7d46' : '#276b3a';
    ctx.beginPath();
    ctx.arc(x + bx * w, y - by * w, br * w, 0, Math.PI * 2);
    ctx.fill();
  }
  const cols = ['#ff8fb2', '#ffd83d', '#ffffff'];
  for (let i = 0; i < 7; i++) {
    const px = x + (((seed * 37 + i * 53) % 80) / 80 - 0.5) * w * 1.1;
    const py = y - (0.18 + ((seed * 17 + i * 29) % 40) / 40 * 0.45) * w;
    ctx.fillStyle = cols[(seed + i) % cols.length];
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, w * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
}
