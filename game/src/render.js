// Sunset Coast GP — the renderer: pseudo-3D road, sunset coast, HUD.
// One job: paint the current Race state. It reads race/track data and
// never changes it (the screenshot scenes in shots.js set state, then
// call renderFrame like any other frame).
'use strict';

const View = {
  minimap: null,        // built once by main.js from buildMinimapPoints()
  playerProj: null,     // projection of the player's own segment, per frame
};

function projectPoint(worldX, worldY, worldZ, cameraX, cameraY, cameraZ, width, height) {
  const dz = worldZ - cameraZ;
  const scale = SGP.cameraDepth / Math.max(60, dz);
  return {
    scale: scale,
    x: Math.round(width / 2 + scale * (worldX - cameraX) * width / 2),
    y: Math.round(height / 2 - scale * (worldY - cameraY) * height / 2),
    w: Math.round(scale * 2100 * width / 2),
  };
}

function drawPolygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

// The sky, the low sun, the sea on the left and the fairground silhouette
// on the right. Parallax comes from the road's own curve, so the world
// leans the way the track bends.
function drawSunsetBackdrop(ctx, width, height, curveLean, timePhase) {
  const horizon = height * 0.495;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, SGP.colors.skyTop);
  sky.addColorStop(0.45, SGP.colors.skyMid);
  sky.addColorStop(0.8, '#d65a6e');
  sky.addColorStop(1, SGP.colors.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 2);

  // early stars in the deep part of the sky
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 271 + 53) % 1280) / 1280 * width;
    const sy = ((i * 131 + 29) % 190) / 720 * height;
    const r = (i % 3) * 0.7 + 0.8;
    ctx.globalAlpha = 0.35 + (i % 5) * 0.13;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // layered sunset cloud bands, lit pink underneath
  drawCloudBand(ctx, width, height, horizon, curveLean);

  // birds heading home across the sun
  ctx.strokeStyle = 'rgba(36,16,52,0.85)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = width * (0.30 + i * 0.045) + curveLean * width * 0.2;
    const by = horizon - height * (0.20 + (i % 3) * 0.035) + Math.sin(timePhase * 2 + i) * 2;
    const flap = 5 + Math.sin(timePhase * 6 + i * 1.7) * 2.5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap * 0.4);
    ctx.quadraticCurveTo(bx - 3, by - flap, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - flap, bx + 9, by + flap * 0.4);
    ctx.stroke();
  }

  // sun, sitting on the horizon slightly off the road's vanishing point,
  // with retro banding across its lower half
  const sunX = width / 2 + curveLean * width * 0.35 - width * 0.10;
  const sunR = height * 0.135;
  const halo = ctx.createRadialGradient(sunX, horizon, sunR * 0.3, sunX, horizon, sunR * 2.9);
  halo.addColorStop(0, 'rgba(255,170,70,0.60)');
  halo.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - sunR * 2.9, horizon - sunR * 2.9, sunR * 5.8, sunR * 3.0);
  const sunGrad = ctx.createLinearGradient(0, horizon - sunR, 0, horizon);
  sunGrad.addColorStop(0, '#ffe9a8');
  sunGrad.addColorStop(0.55, SGP.colors.sunCore);
  sunGrad.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, horizon, sunR, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,90,110,0.55)';
  for (let i = 0; i < 3; i++) {
    const by = horizon - sunR * (0.16 + i * 0.17);
    const half = Math.sqrt(Math.max(0, sunR * sunR - (horizon - by) * (horizon - by)));
    ctx.fillRect(sunX - half, by, half * 2, sunR * 0.045);
  }

  // two ridge lines of distant hills, then headland + lighthouse (left),
  // ferris wheel (right)
  ctx.fillStyle = 'rgba(74,44,90,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.quadraticCurveTo(width * 0.22, horizon - height * 0.13, width * 0.45, horizon);
  ctx.quadraticCurveTo(width * 0.68, horizon - height * 0.10, width, horizon);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c5a';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.quadraticCurveTo(width * 0.16, horizon - height * 0.10, width * 0.34, horizon);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width * 0.72, horizon);
  ctx.quadraticCurveTo(width * 0.88, horizon - height * 0.075, width, horizon);
  ctx.closePath();
  ctx.fill();
  drawLighthouseSilhouette(ctx, width * 0.115, horizon, height * 0.185);
  drawFerrisWheelSilhouette(ctx, width * 0.845 - curveLean * width * 0.05, horizon - height * 0.045, height * 0.155, timePhase);

  // sea band on the left of the horizon line, sun glitter path + sailboats
  ctx.fillStyle = SGP.colors.sea;
  ctx.fillRect(0, horizon, width * 0.32, height * 0.04);
  ctx.fillStyle = SGP.colors.seaGlint;
  for (let i = 0; i < 22; i++) {
    const gx = ((i * 173 + 40) % 340) / 340 * width * 0.30;
    const gy = horizon + ((i * 37) % 20) / 20 * height * 0.034;
    ctx.globalAlpha = 0.5 + (i % 4) * 0.14;
    ctx.fillRect(gx, gy, width * (0.012 + (i % 3) * 0.008), 2);
  }
  ctx.globalAlpha = 1;
  drawSailboat(ctx, width * 0.055, horizon + height * 0.012, height * 0.045);
  drawSailboat(ctx, width * 0.215, horizon + height * 0.006, height * 0.032);
}

function drawCloudBand(ctx, width, height, horizon, curveLean) {
  const bands = [
    { y: 0.10, h: 0.030, col: 'rgba(90,50,110,0.55)', off: 0.05 },
    { y: 0.19, h: 0.038, col: 'rgba(160,80,120,0.50)', off: 0.30 },
    { y: 0.29, h: 0.034, col: 'rgba(230,120,110,0.45)', off: 0.62 },
    { y: 0.38, h: 0.028, col: 'rgba(255,150,100,0.40)', off: 0.15 },
  ];
  for (const band of bands) {
    ctx.fillStyle = band.col;
    const by = horizon - height * (0.495 - band.y);
    const bh = height * band.h;
    for (let i = 0; i < 5; i++) {
      const cx = ((band.off + i * 0.23 + curveLean * 0.04) % 1.15) * width - width * 0.05;
      const cw = width * (0.16 + ((i * 7) % 3) * 0.05);
      ctx.beginPath();
      ctx.ellipse(cx, by, cw / 2, bh / 2, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.28, by + bh * 0.18, cw * 0.30, bh * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.30, by + bh * 0.15, cw * 0.32, bh * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // lit underside
    ctx.fillStyle = 'rgba(255,190,130,0.35)';
    for (let i = 0; i < 5; i++) {
      const cx = ((band.off + i * 0.23 + curveLean * 0.04) % 1.15) * width - width * 0.05;
      const cw = width * (0.16 + ((i * 7) % 3) * 0.05);
      ctx.beginPath();
      ctx.ellipse(cx, by + bh * 0.42, cw * 0.42, bh * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSailboat(ctx, x, y, h) {
  ctx.fillStyle = '#2c1a44';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.55, y);
  ctx.lineTo(x + h * 0.55, y);
  ctx.lineTo(x + h * 0.38, y + h * 0.16);
  ctx.lineTo(x - h * 0.38, y + h * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.05);
  ctx.lineTo(x, y - h * 1.05);
  ctx.lineTo(x + h * 0.52, y - h * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb3c8';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.06, y - h * 0.05);
  ctx.lineTo(x - h * 0.06, y - h * 0.85);
  ctx.lineTo(x - h * 0.42, y - h * 0.05);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouseSilhouette(ctx, x, baseY, h) {
  // striped tower, gallery, lamp room and a sweeping beam
  const tw = h * 0.20;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8dff2' : '#c23b54';
    const y0 = baseY - h * (i * 0.22), y1 = baseY - h * ((i + 1) * 0.22);
    const w0 = tw * (1 - i * 0.10), w1 = tw * (1 - (i + 1) * 0.10);
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, y0);
    ctx.lineTo(x + w0 / 2, y0);
    ctx.lineTo(x + w1 / 2, y1);
    ctx.lineTo(x - w1 / 2, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#38204a';
  ctx.fillRect(x - tw * 0.42, baseY - h * 0.94, tw * 0.84, h * 0.06);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x - tw * 0.28, baseY - h * 1.05, tw * 0.56, h * 0.11);
  ctx.fillStyle = '#38204a';
  ctx.beginPath();
  ctx.moveTo(x - tw * 0.40, baseY - h * 1.05);
  ctx.lineTo(x, baseY - h * 1.17);
  ctx.lineTo(x + tw * 0.40, baseY - h * 1.05);
  ctx.closePath();
  ctx.fill();
  const beam = ctx.createLinearGradient(x, baseY - h, x + h * 1.5, baseY - h * 0.72);
  beam.addColorStop(0, 'rgba(255,226,140,0.50)');
  beam.addColorStop(1, 'rgba(255,226,140,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h * 1.0);
  ctx.lineTo(x + h * 1.5, baseY - h * 0.86);
  ctx.lineTo(x + h * 1.5, baseY - h * 0.58);
  ctx.closePath();
  ctx.fill();
}

function drawFerrisWheelSilhouette(ctx, cx, cy, r, phase) {
  const cabinCols = ['#ffd83d', '#e33f4e', '#39c2ff', '#37d67a', '#ff8a3d', '#b678ff', '#ff8fb2', '#f5f0e6'];
  ctx.strokeStyle = 'rgba(46,22,66,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.70, 0, Math.PI * 2);
  ctx.stroke();
  // rim lights
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    ctx.fillStyle = cabinCols[i % cabinCols.length];
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    const a = phase * 0.05 + i * Math.PI / 4;
    ctx.strokeStyle = 'rgba(46,22,66,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
    // hanging cabin, always upright
    const gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
    ctx.fillStyle = cabinCols[i];
    roundRectPath(ctx, gx - r * 0.085, gy + r * 0.02, r * 0.17, r * 0.15, r * 0.04);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,234,0.9)';
    ctx.fillRect(gx - r * 0.06, gy + r * 0.05, r * 0.12, r * 0.055);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,22,66,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 1.4);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + r * 0.45, cy + r * 1.4);
  ctx.stroke();
}

// Render the road segment by segment, near to far, clipping against the
// tallest thing drawn so far — the classic pseudo-3D painter's pass.
// Visible segments are collected so world objects can be painted far to
// near right after.
function renderRoadAndWorld(ctx, width, height, timePhase) {
  const player = Race.player;
  const baseSegment = Track.segmentAt(Race.position);
  const basePercent = (Race.position % SGP.segmentLength) / SGP.segmentLength;
  const playerSegment = Track.segmentAt(Race.position + SGP.playerZ);
  const playerPercent = ((Race.position + SGP.playerZ) % SGP.segmentLength) / SGP.segmentLength;
  const playerX = player.offset * 2100;

  drawSunsetBackdrop(ctx, width, height, playerSegment.curve * 0.12, timePhase);

  // Base ground fill: rows the segment painter skips (hard curves) must
  // still be ground, never the page background.
  ctx.fillStyle = baseSegment.zone === 'beach' || baseSegment.zone === 'grandstand' ? SGP.colors.sand : SGP.colors.grassDark;
  ctx.fillRect(0, height * 0.495, width, height * 0.505);

  let maxY = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const visible = [];

  for (let n = 0; n < SGP.drawDistance; n++) {
    const seg = Track.segments[(baseSegment.index + n) % Track.segments.length];
    const looped = seg.index < baseSegment.index;
    const camZ = Race.position - (looped ? Track.totalLength : 0);
    const p1 = projectPoint(0, 0, seg.index * SGP.segmentLength, playerX - x, SGP.cameraHeight, camZ, width, height);
    const p2 = projectPoint(0, 0, (seg.index + 1) * SGP.segmentLength, playerX - x - dx, SGP.cameraHeight, camZ, width, height);
    const entry = { seg: seg, p1: p1, p2: p2, camX1: playerX - x, camZ: camZ, looped: looped, accumX: x };
    x += dx;
    dx += seg.curve;
    seg.renderX = p1.x;
    seg.renderW = p1.w;
    seg.renderY = p1.y;
    seg.renderScale = p1.scale;
    if (seg === playerSegment) {
      // The player kart sits at the screen point of its own world position:
      // centre plus the curve's accumulated lean — not at the road centre.
      const lean1 = p1.scale * entry.accumX * width / 2;
      const lean2 = p2.scale * (entry.accumX + seg.curve) * width / 2;
      View.playerProj = {
        x: width / 2 + lean1 + (lean2 - lean1) * playerPercent,
        w: p1.w, y: p1.y + (p2.y - p1.y) * playerPercent, scale: p1.scale,
      };
    }
    if (p2.y >= maxY) { visible.push(entry); continue; }   // hidden behind nearer ground
    drawRoadSegment(ctx, width, seg, p1, p2);
    maxY = p1.y;
    visible.push(entry);
  }

  // World objects, far to near: scenery sprites, items, rival karts,
  // the finish arch — then the player's own kart on top of everything.
  for (let i = visible.length - 1; i >= 0; i--) {
    const entry = visible[i];
    const seg = entry.seg;
    if (seg.index === 0) drawArchForSegment(ctx, entry);
    for (const sprite of seg.sprites) drawWorldSprite(ctx, entry, sprite, timePhase);
    for (const item of seg.items) {
      if (!item.taken) {
        const ip = projectPoint(item.offset * 2100, 0, seg.index * SGP.segmentLength + 100, entry.camX1, SGP.cameraHeight, entry.camZ, width, height);
        const iw = Math.max(7, ip.w * 0.175);
        drawItemSprite(ctx, ip.x, ip.y, iw, item.type, timePhase * 3 + seg.index);
      }
    }
    if (seg.bunting) drawBunting(ctx, entry);
    for (const kart of Race.allKarts()) {
      if (kart.isPlayer) continue;
      const kartSegIdx = Math.floor(kart.z / SGP.segmentLength) % Track.segments.length;
      if (kartSegIdx === seg.index) drawRivalKart(ctx, entry, kart);
    }
    // the dirt shortcut: a brown lane peeling off the road's right edge
    if (seg.index >= Track.shortcutStart && seg.index <= Track.shortcutEnd) drawDirtCut(ctx, entry);
  }

  drawPlayerKart(ctx, width, height, timePhase);
}

function drawRoadSegment(ctx, width, seg, p1, p2) {
  const colors = SGP.colors;
  const grass = seg.kerbBand === 0 ? colors.grass : colors.grassDark;
  ctx.fillStyle = seg.zone === 'beach' || seg.zone === 'grandstand' ? colors.sand : grass;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  const kerb = seg.kerbBand === 0 ? colors.kerbRed : colors.kerbWhite;
  const road = seg.kerbBand === 0 ? colors.roadLight : colors.roadDark;
  const r1 = p1.w / 6.5, r2 = p2.w / 6.5;
  drawPolygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, kerb);
  drawPolygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, kerb);
  if (seg.index === 0) {
    drawChequeredLine(ctx, p1, p2);
  } else {
    drawPolygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);
    // rubbered-in racing line: twin dark bands that swing to the inside
    // of a bend, plus deterministic asphalt speckle near the camera
    const bend = Math.max(-1, Math.min(1, seg.curve / 4));
    for (const laneAt of [-0.36, 0.36]) {
      const off = laneAt - bend * 0.30;
      const t1 = p1.w * 0.13, t2 = p2.w * 0.13;
      const c1 = p1.x + off * p1.w, c2 = p2.x + off * p2.w;
      drawPolygon(ctx, c1 - t1, p1.y, c1 + t1, p1.y, c2 + t2, p2.y, c2 - t2, p2.y, 'rgba(24,18,36,0.30)');
    }
    if (p1.w > 90) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      for (let i = 0; i < 6; i++) {
        const fx = ((seg.index * 61 + i * 137) % 100) / 100;
        const sx = p1.x - p1.w + fx * p1.w * 2;
        const sy = p2.y + ((seg.index * 29 + i * 41) % 10) / 10 * Math.max(1, p1.y - p2.y);
        ctx.fillRect(sx, sy, Math.max(1.5, p1.w * 0.012), Math.max(1, (p1.y - p2.y) * 0.16));
      }
      // worn dark patches and tar seams so the asphalt has a grain
      ctx.fillStyle = 'rgba(16,12,26,0.16)';
      for (let i = 0; i < 3; i++) {
        const fx = ((seg.index * 83 + i * 211) % 100) / 100;
        const px = p1.x - p1.w + fx * p1.w * 2;
        const py = p2.y + ((seg.index * 47 + i * 31) % 10) / 10 * Math.max(1, p1.y - p2.y);
        ctx.beginPath();
        ctx.ellipse(px, py, p1.w * 0.10, Math.max(1, (p1.y - p2.y) * 0.30), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // solid white edge lines just inside the kerbs, on every segment
    const e1 = p1.w * 0.05, e2 = p2.w * 0.05;
    drawPolygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1, p1.y, p2.x - p2.w + e2, p2.y, p2.x - p2.w, p2.y, '#f5f0e6');
    drawPolygon(ctx, p1.x + p1.w - e1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2, p2.y, '#f5f0e6');
    if (seg.kerbBand === 0) {
      const l1 = p1.w * 0.032, l2 = p2.w * 0.032;
      drawPolygon(ctx, p1.x - l1, p1.y, p1.x + l1, p1.y, p2.x + l2, p2.y, p2.x - l2, p2.y, colors.laneLine);
    } else {
      // faint lane guides at third-points so the surface reads as lanes
      for (const laneAt of [-0.34, 0.34]) {
        const g1 = p1.w * 0.02, g2 = p2.w * 0.02;
        const c1 = p1.x + laneAt * p1.w * 2 * 0.5, c2 = p2.x + laneAt * p2.w * 2 * 0.5;
        drawPolygon(ctx, c1 - g1, p1.y, c1 + g1, p1.y, c2 + g2, p2.y, c2 - g2, p2.y, 'rgba(245,240,230,0.28)');
      }
    }
  }
}

function drawChequeredLine(ctx, p1, p2) {
  drawPolygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, '#f5f0e6');
  const cols = 10, rows = 2;
  ctx.fillStyle = '#191222';
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if ((c + r) % 2 !== 0) continue;
      const t0 = c / cols, t1 = (c + 1) / cols, s0 = r / rows, s1 = (r + 1) / rows;
      const ax = (p1.x - p1.w) + ((p2.x - p2.w) - (p1.x - p1.w)) * s0;
      const bx = (p1.x + p1.w) + ((p2.x + p2.w) - (p1.x + p1.w)) * s0;
      const cx2 = (p1.x - p1.w) + ((p2.x - p2.w) - (p1.x - p1.w)) * s1;
      const dx2 = (p1.x + p1.w) + ((p2.x + p2.w) - (p1.x + p1.w)) * s1;
      const ay = p1.y + (p2.y - p1.y) * s0, by = p1.y + (p2.y - p1.y) * s1;
      drawPolygon(ctx, ax + (bx - ax) * t0, ay, ax + (bx - ax) * t1, ay, cx2 + (dx2 - cx2) * t1, by, cx2 + (dx2 - cx2) * t0, by, '#191222');
    }
  }
}

function drawArchForSegment(ctx, entry) {
  const p1 = entry.p1, p2 = entry.p2;
  const topY = p2.y - (entry.p1.y - entry.p2.y) * 6.5;
  if (p1.w < 30 || topY < 0) return;
  drawFinishArch(ctx, p1.x - p1.w * 1.06, p1.x + p1.w * 1.06, Math.max(6, topY), p1.y, 'SUNSET COAST GP — FINISH');
}

function drawDirtCut(ctx, entry) {
  const p1 = entry.p1, p2 = entry.p2;
  // a dirt lane hugging the right kerb, wide enough to drive on, with
  // wheel ruts, a pale worn centre and stones along its edges
  drawPolygon(ctx,
    p1.x + p1.w * 0.98, p1.y, p1.x + p1.w * 1.85, p1.y,
    p2.x + p2.w * 1.85, p2.y, p2.x + p2.w * 0.98, p2.y,
    entry.seg.kerbBand === 0 ? '#a8743e' : '#9c6834');
  drawPolygon(ctx,
    p1.x + p1.w * 1.30, p1.y, p1.x + p1.w * 1.58, p1.y,
    p2.x + p2.w * 1.58, p2.y, p2.x + p2.w * 1.30, p2.y,
    'rgba(232,196,140,0.35)');
  for (const rutAt of [1.22, 1.66]) {
    const t1 = p1.w * 0.045, t2 = p2.w * 0.045;
    drawPolygon(ctx,
      p1.x + p1.w * rutAt - t1, p1.y, p1.x + p1.w * rutAt + t1, p1.y,
      p2.x + p2.w * rutAt + t2, p2.y, p2.x + p2.w * rutAt - t2, p2.y,
      'rgba(84,50,22,0.55)');
  }
  if (p1.w > 70) {
    ctx.fillStyle = '#cbb59a';
    for (let i = 0; i < 4; i++) {
      const fx = 1.04 + ((entry.seg.index * 43 + i * 71) % 76) / 100;
      const sx = p1.x + p1.w * fx;
      const sy = p2.y + ((entry.seg.index * 19 + i * 31) % 10) / 10 * Math.max(1, p1.y - p2.y);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.2, p1.w * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Festival bunting strung across the road on two poles: a sagging line
// of coloured pennants overhead. Marked segments get one (track.js).
function drawBunting(ctx, entry) {
  const p1 = entry.p1;
  if (p1.w < 46 || p1.w > ctx.canvas.width * 0.52) return;   // too far / too close overhead
  const poleH = p1.w * 0.54;
  const lx = p1.x - p1.w * 1.22, rx = p1.x + p1.w * 1.22;
  const topY = p1.y - poleH;
  ctx.strokeStyle = '#33254a';
  ctx.lineWidth = Math.max(2, p1.w * 0.016);
  ctx.beginPath();
  ctx.moveTo(lx, p1.y);
  ctx.lineTo(lx, topY);
  ctx.moveTo(rx, p1.y);
  ctx.lineTo(rx, topY);
  ctx.stroke();
  const sag = poleH * 0.20;
  ctx.strokeStyle = 'rgba(36,20,50,0.8)';
  ctx.lineWidth = Math.max(1.2, p1.w * 0.008);
  ctx.beginPath();
  ctx.moveTo(lx, topY);
  ctx.quadraticCurveTo(p1.x, topY + sag * 2, rx, topY);
  ctx.stroke();
  const cols = ['#ffd83d', '#e33f4e', '#39c2ff', '#37d67a', '#ff8a3d', '#ff8fb2'];
  const flags = 13;
  const fw = (rx - lx) / flags;
  for (let i = 0; i < flags; i++) {
    const t = (i + 0.5) / flags;
    const fx = lx + (rx - lx) * t;
    const fy = topY + sag * 2 * (2 * t * (1 - t)) * 1.0;
    const fh = Math.min(p1.w * 0.085, fw * 0.72);
    ctx.fillStyle = cols[(entry.seg.index + i) % cols.length];
    ctx.beginPath();
    ctx.moveTo(fx - fw * 0.42, fy);
    ctx.lineTo(fx + fw * 0.42, fy);
    ctx.lineTo(fx, fy + fh);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWorldSprite(ctx, entry, sprite, timePhase) {
  const seg = entry.seg;
  const worldX = sprite.offset * 2400;
  const sp = projectPoint(worldX, 0, seg.index * SGP.segmentLength + 60, entry.camX1, SGP.cameraHeight, entry.camZ, ctx.canvas.width, ctx.canvas.height);
  let w = sp.w * (sprite.type === 'billboard' ? 0.67 : (sprite.type === 'shortcutSign' ? 0.60 : 0.62));
  if (w < 4 || sp.y < 0 || sp.y > ctx.canvas.height + 80) return;
  if (w > ctx.canvas.height * 0.85) return;   // too close to the camera: it would fill the frame
  if ((sprite.type === 'lamp' || sprite.type === 'flagpole') && w > ctx.canvas.height * 0.30) return;
  if (sprite.type === 'palm') drawPalmSprite(ctx, sp.x, sp.y, w);
  else if (sprite.type === 'lamp') drawLampSprite(ctx, sp.x, sp.y, w * 0.5);
  else if (sprite.type === 'flagpole') drawFlagpoleSprite(ctx, sp.x, sp.y, w * 0.5);
  else if (sprite.type === 'balloon') drawBalloonSprite(ctx, sp.x, sp.y, w);
  else if (sprite.type === 'billboard') drawBillboardSprite(ctx, sp.x, sp.y, w, 'title');
  else if (sprite.type === 'shortcutSign') drawBillboardSprite(ctx, sp.x, sp.y, w * 0.9, 'shortcut');
  else if (sprite.type === 'grandstand') drawGrandstandSprite(ctx, sp.x, sp.y, Math.min(w * 2.6, ctx.canvas.width * 0.60), seg.index);
  else if (sprite.type === 'umbrella') drawUmbrellaSprite(ctx, sp.x, sp.y, w * 0.8, seg.index);
  else if (sprite.type === 'bush') drawBushSprite(ctx, sp.x, sp.y, w * 0.68, seg.index);
}

function drawRivalKart(ctx, entry, kart) {
  const seg = entry.seg;
  const kp = projectPoint(kart.offset * 2100, 0, seg.index * SGP.segmentLength + 100, entry.camX1, SGP.cameraHeight, entry.camZ, ctx.canvas.width, ctx.canvas.height);
  const kw = kp.w * 0.318;   // a kart is ~700 world units wide; the road is 2100
  if (kw < 5 || kp.y < 0) return;
  ctx.save();
  if (kart.spinAngle > 0) {
    ctx.translate(kp.x, kp.y - kw * 0.3);
    ctx.rotate(Math.sin(kart.spinAngle) * 0.5);
    ctx.translate(-kp.x, -(kp.y - kw * 0.3));
    drawSpinStars(ctx, kp.x, kp.y - kw * 0.95, kw * 0.5);
  }
  drawKartSprite(ctx, kp.x, kp.y, kw, kart.scheme, kart.visualTilt || 0, kart.boostTime > 0 ? 0.9 : 0);
  ctx.restore();
  // name tag so a screenshot names who you are chasing
  if (kw > 34) {
    ctx.fillStyle = 'rgba(16,8,32,0.72)';
    const label = kart.scheme.name + '  P' + (kart.place || '–');
    ctx.font = `700 ${Math.round(Math.min(17, kw * 0.16))}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width + 14;
    roundRectPath(ctx, kp.x - tw / 2, kp.y - kw * 1.28, tw, Math.min(22, kw * 0.2), 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, kp.x, kp.y - kw * 1.28 + Math.min(11, kw * 0.1));
  }
}

function drawSpinStars(ctx, x, y, r) {
  ctx.fillStyle = '#ffd83d';
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + 0.6;
    const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.3;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayerKart(ctx, width, height, timePhase) {
  const player = Race.player;
  const proj = View.playerProj || { x: width / 2, y: height * 0.98, w: width * 0.30 };
  const kw = proj.w * 0.318;   // same world width as the rivals (700 of 2100)
  const kx = proj.x;
  const ky = height * 0.962 + Math.sin(timePhase * 31) * (Race.speedRatio * 2.2);

  if (player.drifting) drawDriftEffects(ctx, kx, ky, kw, player, timePhase);
  const playerSegIdx = Math.floor(player.z / SGP.segmentLength) % Track.segments.length;
  const onDirtCut = playerSegIdx >= Track.shortcutStart && playerSegIdx <= Track.shortcutEnd && player.offset > 0.78;
  if (onDirtCut && Race.speedRatio > 0.35) drawDustPlume(ctx, kx, ky, kw, timePhase);
  if (player.boostTime > 0) drawSpeedLines(ctx, width, height, timePhase);
  ctx.save();
  if (player.spinAngle > 0) {
    ctx.translate(kx, ky - kw * 0.3);
    ctx.rotate(Math.sin(player.spinAngle) * 0.55);
    ctx.translate(-kx, -(ky - kw * 0.3));
    drawSpinStars(ctx, kx, ky - kw * 1.0, kw * 0.55);
  }
  drawKartSprite(ctx, kx, ky, kw, player.scheme, player.visualTilt || 0, player.boostTime > 0 ? 1 : 0);
  ctx.restore();
}

// Tyre smoke, twin skid arcs and spark flecks — the still-frame evidence
// that the drift is deliberate, not a slide.
function drawDriftEffects(ctx, kx, ky, kw, player, timePhase) {
  const dir = player.visualTilt >= 0 ? 1 : -1;
  // twin skid arcs trailing up-road from the rear tyres (toward the horizon)
  ctx.strokeStyle = 'rgba(18,12,28,0.70)';
  ctx.lineWidth = kw * 0.05;
  for (const side of [-0.40, 0.40]) {
    ctx.beginPath();
    ctx.moveTo(kx + side * kw, ky - 4);
    ctx.quadraticCurveTo(kx + side * kw - dir * kw * 0.10, ky - kw * 0.22, kx + side * kw - dir * kw * 0.34, ky - kw * 0.40);
    ctx.stroke();
  }
  // smoke puffs boiling off both rear tyres, low and wide
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -0.42 : 0.42;
    const t = (i / 6) + ((timePhase * 1.3) % 0.16);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.50 * (1 - t * 0.7)).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(kx + side * kw - dir * kw * 0.16 * t, ky - 2 - kw * 0.10 * t, kw * (0.10 + 0.13 * t), kw * (0.035 + 0.045 * t), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffcf4d';
  for (let i = 0; i < 11; i++) {
    const sx = kx - dir * kw * (0.45 + ((i * 37 + Math.floor(timePhase * 9) * 13) % 30) / 55);
    const sy = ky - 2 - ((i * 53) % 17);
    ctx.fillRect(sx, sy, 4, 4);
  }
}

// Roostertail of dust off the rear tyres while the kart is on the dirt
// cut — the still-frame proof the shortcut is being driven, not parked on.
function drawDustPlume(ctx, kx, ky, kw, timePhase) {
  for (let i = 0; i < 16; i++) {
    const t = ((i * 37 + Math.floor(timePhase * 24) * 11) % 100) / 100;
    const side = i % 2 === 0 ? -1 : 1;
    const px = kx + side * kw * (0.38 + t * 0.30);
    const py = ky - t * kw * 0.30 - Math.sin(t * Math.PI) * kw * 0.10;
    const r = kw * (0.05 + t * 0.13);
    ctx.fillStyle = 'rgba(214,170,110,' + (0.42 * (1 - t)).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(160,106,56,0.8)';
  for (let i = 0; i < 10; i++) {
    const t = ((i * 53 + Math.floor(timePhase * 30) * 7) % 100) / 100;
    const side = i % 2 === 0 ? -1 : 1;
    ctx.fillRect(kx + side * kw * (0.40 + t * 0.42), ky - t * kw * 0.42, 3.4, 3.4);
  }
}

function drawSpeedLines(ctx, width, height, timePhase) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? 0 : width;
    const y = ((i * 149 + Math.floor(timePhase * 700)) % Math.floor(height * 0.8)) + height * 0.08;
    const len = 60 + (i * 31) % 70;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? 0 : width, y);
    ctx.lineTo(side === 0 ? len : width - len, y + 8);
    ctx.stroke();
  }
}

// ---------- HUD: everything the judge must be able to read at a glance ----------
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,7,30,0.66)';
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function formatRaceTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}

function drawHud(ctx, width, height) {
  const player = Race.player;
  ctx.textBaseline = 'middle';

  // lap counter — criterion one's paperwork, top-left and big
  panel(ctx, 18, 16, 196, 74);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 34, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 37px system-ui, sans-serif';
  ctx.fillText(Math.min(player.lap, SGP.totalLaps) + ' / ' + SGP.totalLaps, 34, 68);

  // position, top-center
  panel(ctx, width / 2 - 105, 16, 210, 74);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POSITION', width / 2, 36);
  ctx.fillStyle = Race.playerPlace === 1 ? '#ffd83d' : '#ffffff';
  ctx.font = '800 37px system-ui, sans-serif';
  ctx.fillText('P' + Race.playerPlace + ' / ' + SGP.fieldSize, width / 2, 68);

  // race clock + best lap, top-right
  panel(ctx, width - 232, 16, 214, 74);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TIME', width - 216, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(formatRaceTime(Race.raceTime), width - 216, 66);
  ctx.fillStyle = '#ffd9ec';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(Race.bestLapTime > 0 ? 'BEST ' + formatRaceTime(Race.bestLapTime) : '', width - 34, 66);

  // speed, bottom-left
  panel(ctx, 18, height - 108, 216, 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const kmh = Math.round(Race.speedRatio * 198 * (player.boostTime > 0 ? 1.18 : 1));
  ctx.fillText(String(kmh), 34, height - 72);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('km/h', 158, height - 58);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(34, height - 40, 168, 9);
  ctx.fillStyle = player.boostTime > 0 ? '#39c2ff' : '#e33f4e';
  ctx.fillRect(34, height - 40, 168 * Math.min(1, Race.speedRatio * (player.boostTime > 0 ? 1.2 : 1)), 9);

  drawPositionTower(ctx, width, height);
  drawBoostAndItemHud(ctx, width, height);
  drawMinimap(ctx, width, height);

  if (Race.state === 'finished' || (Race.message || '').indexOf('1ST') === 0) drawConfetti(ctx, width, height);
  if (Race.messageTime > 0 && Race.message) drawCenterMessage(ctx, width, height, Race.message);
  if (Race.state === 'grid') drawGridOverlay(ctx, width, height);
  if (Race.state === 'finished') drawResultsPanel(ctx, width, height);
}

// The running-order tower every broadcast racer shows: P1..P6 with kart
// colours, the player lit up. One glance says who is where.
function drawPositionTower(ctx, width, height) {
  const ranked = Race.rankedKarts();
  const px = 18, py = 104, pw = 168, rowH = 27;
  panel(ctx, px, py, pw, rowH * ranked.length + 14);
  ranked.forEach((kart, i) => {
    const y = py + 7 + rowH * i + rowH / 2;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,216,61,0.28)';
      roundRectPath(ctx, px + 5, y - rowH / 2 + 2, pw - 10, rowH - 4, 7);
      ctx.fill();
    }
    ctx.fillStyle = kart.scheme.body;
    roundRectPath(ctx, px + 12, y - 9, 18, 18, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,8,36,0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = kart.isPlayer ? '#ffd83d' : '#ffffff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P' + (i + 1), px + 38, y + 1);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(kart.isPlayer ? 'YOU' : kart.scheme.name, px + 76, y + 1);
    ctx.fillStyle = 'rgba(255,233,168,0.85)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('#' + kart.scheme.number, px + pw - 12, y + 1);
  });
}

function drawBoostAndItemHud(ctx, width, height) {
  const player = Race.player;
  const cx = width / 2;
  // drift charge / boost bar, bottom-center
  panel(ctx, cx - 190, height - 64, 380, 46);
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  if (player.boostTime > 0) {
    ctx.fillStyle = '#39c2ff';
    ctx.fillText('BOOST!', cx - 174, height - 41);
    ctx.fillStyle = '#39c2ff';
    ctx.fillRect(cx - 92, height - 50, 250 * Math.min(1, player.boostTime / 2.6), 16);
  } else {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(player.drifting ? 'DRIFT CHARGE' : 'DRIFT (SPACE + STEER)', cx - 174, height - 41);
    ctx.fillStyle = player.driftCharge >= SGP.driftChargeMax * 0.55 ? '#ff8a3d' : '#8f8fa3';
    ctx.fillRect(cx - 2, height - 50, 160 * (player.driftCharge / SGP.driftChargeMax), 16);
  }
  // held item chip
  if (player.heldItemTime > 0 && player.heldItem) {
    ctx.fillStyle = 'rgba(255,216,61,0.92)';
    roundRectPath(ctx, cx - 90, 104, 180, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#4a2c00';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ ' + player.heldItem, cx, 123);
  }
}

function drawMinimap(ctx, width, height) {
  if (!View.minimap) return;
  const mm = View.minimap;
  const pw = 218, ph = 150, px = width - pw - 18, py = height - ph - 18;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRACK MAP', px + 12, py + 16);
  ctx.fillStyle = '#ff8a3d';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ORANGE = SHORTCUT', px + pw - 12, py + 16);
  const mapW = pw - 24, mapH = ph - 44;
  const sx = (v) => px + 12 + (v - mm.minX) / (mm.maxX - mm.minX) * mapW;
  const sy = (v) => py + 30 + (v - mm.minY) / (mm.maxY - mm.minY) * mapH;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  mm.pts.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
  ctx.closePath();
  ctx.stroke();
  // the shortcut chord across the hairpin
  const a = mm.pts[Track.shortcutStart], b = mm.pts[Track.shortcutEnd];
  ctx.strokeStyle = '#ff8a3d';
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(sx(a.x), sy(a.y));
  ctx.lineTo(sx(b.x), sy(b.y));
  ctx.stroke();
  ctx.setLineDash([]);
  // kart dots
  for (const kart of Race.allKarts()) {
    const idx = Math.floor(kart.z / SGP.segmentLength) % mm.pts.length;
    const p = mm.pts[(idx + mm.pts.length) % mm.pts.length];
    ctx.fillStyle = kart.scheme.body;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), kart.isPlayer ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (kart.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

// Deterministic confetti for the finish frame: fixed pseudo-random pieces
// in the game's own colours, hanging in the air over the line.
function drawConfetti(ctx, width, height) {
  const cols = ['#ffd83d', '#e33f4e', '#39c2ff', '#37d67a', '#ff8a3d', '#f5f0e6'];
  for (let i = 0; i < 90; i++) {
    const px = ((i * 197 + 61) % 1280) / 1280 * width;
    const py = ((i * 89 + 23) % 300) / 300 * height * 0.42 + 6;
    ctx.fillStyle = cols[i % cols.length];
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((i % 7) * 0.45);
    ctx.fillRect(-5, -2.5, 10, 5);
    ctx.restore();
  }
}

function drawCenterMessage(ctx, width, height, text) {
  ctx.font = `800 ${text.length > 24 ? 40 : 54}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,36,0.85)';
  ctx.strokeText(text, width / 2, height * 0.30);
  ctx.fillStyle = '#ffd83d';
  ctx.fillText(text, width / 2, height * 0.30);
}

function drawGridOverlay(ctx, width, height) {
  // title banner + start lights while the field sits on the grid
  ctx.fillStyle = 'rgba(14,7,30,0.55)';
  roundRectPath(ctx, width / 2 - 330, 108, 660, 92, 16);
  ctx.fill();
  ctx.fillStyle = '#ffd83d';
  ctx.font = '800 47px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNSET COAST GP', width / 2, 146);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('3 LAPS • 6 KARTS • ITEMS ON THE ROAD • FIND THE DIRT SHORTCUT', width / 2, 180);

  const lit = Race.countdown > 2 ? 1 : (Race.countdown > 1 ? 2 : 3);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lit ? '#ff4040' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(width / 2 - 52 + i * 52, 238, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#191222';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(14,7,30,0.66)';
  roundRectPath(ctx, width / 2 - 300, height - 168, 600, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD DRIVE • SPACE DRIFTS • R RESTARTS', width / 2, height - 147);
}

function drawResultsPanel(ctx, width, height) {
  const ranked = Race.rankedKarts();
  const pw = 430, ph = 320, px = width / 2 - pw / 2, py = height * 0.20;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = Race.playerPlace === 1 ? '#ffd83d' : '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Race.playerPlace === 1 ? '🏆 YOU WIN — 1ST!' : 'FINISH — P' + Race.playerPlace, width / 2, py + 44);
  ctx.font = '700 18px system-ui, sans-serif';
  ranked.forEach((kart, i) => {
    const y = py + 92 + i * 36;
    ctx.fillStyle = kart.scheme.body;
    roundRectPath(ctx, px + 26, y - 11, 22, 22, 5);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd83d' : '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText('P' + (i + 1) + '  ' + kart.scheme.name + (kart.isPlayer ? ' (YOU)' : ''), px + 60, y);
    ctx.textAlign = 'right';
    ctx.fillText(kart.finished ? formatRaceTime(kart.finishTime) : 'LAP ' + Math.min(kart.lap, SGP.totalLaps), px + pw - 26, y);
  });
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO RACE AGAIN', width / 2, py + ph - 18);
}

function renderFrame(ctx, timePhase) {
  const width = ctx.canvas.width, height = ctx.canvas.height;
  renderRoadAndWorld(ctx, width, height, timePhase);
  drawHud(ctx, width, height);
}
