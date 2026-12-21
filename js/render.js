export const VIEW_W = 960;
export const VIEW_H = 540;

const SKY_TOPS = ["#7ec8e3", "#8ad4c8", "#6aa7d6", "#5b8ec8", "#4a7ab8"];
const SKY_MIDS = ["#f7c59f", "#f0b48a", "#e8b090", "#d9a07a", "#c99278"];
const SKY_BOTS = ["#2b4c7e", "#24506a", "#2a4578", "#243f72", "#1e3a68"];

function num(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function wrap(v, span) {
  return ((v % span) + span) % span;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function skyColors(levelId) {
  const i = Math.abs(Math.floor(num(levelId, 0))) % SKY_TOPS.length;
  return { top: SKY_TOPS[i], mid: SKY_MIDS[i], bot: SKY_BOTS[i] };
}

function drawSky(ctx, state) {
  const colors = skyColors(state.level && state.level.id);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, colors.top);
  g.addColorStop(0.42, colors.mid);
  g.addColorStop(1, colors.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const sunX = 760 - num(state.camera && state.camera.x, 0) * 0.04;
  const sunY = 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  glow.addColorStop(0, "rgba(255, 236, 190, 0.95)");
  glow.addColorStop(0.35, "rgba(255, 196, 140, 0.45)");
  glow.addColorStop(1, "rgba(255, 180, 120, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 244, 214, 0.92)";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  ctx.fill();
}

function drawDistantIsland(ctx, x, y, w, h, shade) {
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.35);
  ctx.quadraticCurveTo(x + w * 0.18, y, x + w * 0.5, y + h * 0.12);
  ctx.quadraticCurveTo(x + w * 0.82, y, x + w, y + h * 0.38);
  ctx.quadraticCurveTo(x + w * 0.92, y + h, x + w * 0.5, y + h);
  ctx.quadraticCurveTo(x + w * 0.08, y + h, x, y + h * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(111, 191, 115, 0.55)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.28, w * 0.42, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloudBlob(ctx, x, y, s, alpha) {
  ctx.fillStyle = `rgba(255, 248, 240, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * s, y + 4 * s, 24 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 30 * s, y + 3 * s, 26 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 10 * s, 22 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawParallax(ctx, state) {
  const camX = num(state.camera && state.camera.x, 0);
  const time = num(state.time, 0);
  const levelW = num(state.level && state.level.width, 2400);

  const span = Math.max(1600, levelW * 0.4);
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const px = wrap(i * 520 + 40 - camX * 0.12, span) - 200;
    const py = 268 + (i % 3) * 22;
    drawDistantIsland(ctx, px, py, 190 + (i % 3) * 36, 64, "rgba(43, 76, 126, 0.26)");
  }
  ctx.restore();

  for (let i = 0; i < 10; i++) {
    const drift = time * (8 + (i % 4));
    const px = wrap(i * 210 + drift - camX * 0.22, 1280) - 80;
    const py = 48 + hash01(i + 3) * 150;
    drawCloudBlob(ctx, px, py, 0.7 + hash01(i) * 0.5, 0.28 + hash01(i + 9) * 0.18);
  }

  for (let i = 0; i < 8; i++) {
    const drift = time * (12 + (i % 3) * 4);
    const px = wrap(i * 260 + 40 + drift - camX * 0.38, 1320) - 100;
    const py = 90 + hash01(i + 21) * 180;
    drawCloudBlob(ctx, px, py, 0.95 + hash01(i + 4) * 0.45, 0.42);
  }
}

function drawGrassTuft(ctx, x, y, h) {
  ctx.strokeStyle = "#4f9a58";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 3, y - h * 0.55, x - 1, y - h);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 1, y - h * 0.6, x + 3.5, y - h * 0.9);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 0.5, y - h * 0.4, x + 0.2, y - h * 1.05);
  ctx.stroke();
}

function drawVine(ctx, x, y, len) {
  ctx.strokeStyle = "rgba(74, 140, 78, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 6, y + len * 0.45, x - 2, y + len);
  ctx.stroke();
  ctx.fillStyle = "#6fbf73";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + len * 0.4, 4, 2.4, 0.6, 0, Math.PI * 2);
  ctx.ellipse(x - 3, y + len * 0.72, 3.5, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStonePlatform(ctx, p) {
  const x = num(p.x, 0);
  const y = num(p.y, 0);
  const w = Math.max(8, num(p.w, 80));
  const h = Math.max(10, num(p.h, 28));
  const r = Math.min(14, h * 0.45, w * 0.2);

  ctx.fillStyle = "rgba(30, 40, 60, 0.18)";
  roundRect(ctx, x + 4, y + 6, w, h, r);
  ctx.fill();

  const stone = ctx.createLinearGradient(x, y, x, y + h);
  stone.addColorStop(0, "#d9a06a");
  stone.addColorStop(0.35, "#c9845a");
  stone.addColorStop(1, "#8d5a3c");
  ctx.fillStyle = stone;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.fillStyle = "rgba(90, 52, 34, 0.18)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.28, y + h * 0.62, w * 0.12, 3.2, 0.2, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.7, y + h * 0.74, w * 0.1, 2.6, -0.15, 0, Math.PI * 2);
  ctx.fill();

  const moss = ctx.createLinearGradient(x, y - 4, x, y + 12);
  moss.addColorStop(0, "#8fd48a");
  moss.addColorStop(1, "#6fbf73");
  ctx.fillStyle = moss;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 10);
  ctx.quadraticCurveTo(x + w * 0.2, y - 3, x + w * 0.5, y + 1);
  ctx.quadraticCurveTo(x + w * 0.78, y - 4, x + w - 2, y + 10);
  ctx.lineTo(x + w - 2, y + 12);
  ctx.quadraticCurveTo(x + w * 0.5, y + 8, x + 2, y + 12);
  ctx.closePath();
  ctx.fill();

  const tufts = Math.max(2, Math.floor(w / 46));
  for (let i = 0; i < tufts; i++) {
    const tx = x + 14 + hash01(x + i * 3) * 10 + ((w - 28) * i) / Math.max(1, tufts - 1);
    drawGrassTuft(ctx, tx, y + 2, 6 + hash01(x + i) * 7);
  }

  if (w > 70) {
    drawVine(ctx, x + 16, y + h - 2, 16 + hash01(x) * 14);
    if (w > 120) drawVine(ctx, x + w - 22, y + h - 2, 12 + hash01(x + 8) * 16);
  }
}

function drawCloudLedge(ctx, p, time) {
  const x = num(p.x, 0);
  const y = num(p.y, 0);
  const w = Math.max(24, num(p.w, 90));
  const h = Math.max(16, num(p.h, 22));
  const bob = Math.sin(time * 1.6 + x * 0.01) * 1.4;

  ctx.fillStyle = "rgba(40, 60, 90, 0.16)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h + 8, w * 0.42, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 250, 244, 0.95)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.55 + bob, w * 0.52, h * 0.7, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.18, y + h * 0.62 + bob, w * 0.2, h * 0.48, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.82, y + h * 0.6 + bob, w * 0.22, h * 0.5, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.38, y + h * 0.28 + bob, w * 0.18, h * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.64, y + h * 0.26 + bob, w * 0.2, h * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(232, 244, 255, 0.7)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.42 + bob, w * 0.34, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlatforms(ctx, state) {
  const platforms = Array.isArray(state.platforms) ? state.platforms : [];
  const time = num(state.time, 0);
  for (const p of platforms) {
    if (!p) continue;
    if (p.move) drawCloudLedge(ctx, p, time);
    else drawStonePlatform(ctx, p);
  }
}

function drawStormWig(ctx, h, time) {
  const x = num(h.x, 0);
  const y = num(h.y, 0);
  const w = Math.max(16, num(h.w, 36));
  const hgt = Math.max(16, num(h.h, 28));
  const cx = x + w * 0.5;
  const cy = y + hgt * 0.52;
  const pulse = 1 + Math.sin(time * 3 + x) * 0.04;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = "rgba(36, 32, 78, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, hgt * 0.42, w * 0.42, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const puff = ctx.createRadialGradient(-w * 0.1, -hgt * 0.15, 4, 0, 0, w * 0.55);
  puff.addColorStop(0, "#6d6aa8");
  puff.addColorStop(0.55, "#3d3a78");
  puff.addColorStop(1, "#2a2758");
  ctx.fillStyle = puff;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.48, hgt * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(-w * 0.28, hgt * 0.04, w * 0.22, hgt * 0.28, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.3, hgt * 0.02, w * 0.24, hgt * 0.3, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -hgt * 0.22, w * 0.26, hgt * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(186, 176, 230, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.08, -hgt * 0.16, w * 0.16, hgt * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#1c1840";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  const spikes = 5;
  for (let i = 0; i < spikes; i++) {
    const t = (i / (spikes - 1) - 0.5) * 1.5;
    const sx = t * w * 0.32;
    const sy = -hgt * 0.28;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + t * 4, sy - 9 - (i % 2) * 3);
    ctx.stroke();
  }

  ctx.fillStyle = "#c9c4f0";
  ctx.beginPath();
  ctx.arc(-w * 0.12, hgt * 0.02, 2.2, 0, Math.PI * 2);
  ctx.arc(w * 0.12, hgt * 0.02, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d8d4f4";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, hgt * 0.16);
  ctx.quadraticCurveTo(0, hgt * 0.1, w * 0.1, hgt * 0.16);
  ctx.stroke();

  ctx.restore();
}

function drawBoltSprite(ctx, h, time) {
  const x = num(h.x, 0);
  const y = num(h.y, 0);
  const w = Math.max(12, num(h.w, 32));
  const hgt = Math.max(20, num(h.h, 34));
  const cx = x + w * 0.5;
  const cy = y + hgt * 0.5;
  const flicker = 0.85 + Math.sin(time * 14 + x * 0.03) * 0.15;

  ctx.save();
  ctx.translate(cx, cy);

  const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.9);
  aura.addColorStop(0, `rgba(255, 236, 120, ${0.55 * flicker})`);
  aura.addColorStop(0.5, `rgba(255, 196, 60, ${0.22 * flicker})`);
  aura.addColorStop(1, "rgba(255, 180, 40, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(30, 40, 70, 0.2)";
  ctx.beginPath();
  ctx.ellipse(0, hgt * 0.38, w * 0.35, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bolt = ctx.createLinearGradient(0, -hgt * 0.45, 0, hgt * 0.45);
  bolt.addColorStop(0, "#fff9c4");
  bolt.addColorStop(0.45, `#ffe566`);
  bolt.addColorStop(1, "#e8a830");
  ctx.fillStyle = bolt;
  ctx.globalAlpha = flicker;
  ctx.beginPath();
  ctx.moveTo(-w * 0.08, -hgt * 0.42);
  ctx.lineTo(w * 0.22, -hgt * 0.05);
  ctx.lineTo(-w * 0.04, -hgt * 0.02);
  ctx.lineTo(w * 0.12, hgt * 0.42);
  ctx.lineTo(-w * 0.18, hgt * 0.08);
  ctx.lineTo(0, hgt * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawDartSprite(ctx, h, time) {
  const x = num(h.x, 0);
  const y = num(h.y, 0);
  const w = Math.max(18, num(h.w, 38));
  const hgt = Math.max(14, num(h.h, 26));
  const cx = x + w * 0.5;
  const cy = y + hgt * 0.55;
  const vx = num(h.dx, 0);
  const face = vx < -0.02 ? -1 : vx > 0.02 ? 1 : Math.sin(time * 2 + x) >= 0 ? 1 : -1;
  const hover = Math.sin(time * 8 + x * 0.02) * 2;

  ctx.save();
  ctx.translate(cx, cy + hover);
  ctx.scale(face, 1);

  ctx.fillStyle = "rgba(30, 40, 55, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, hgt * 0.35, w * 0.38, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createLinearGradient(-w * 0.3, 0, w * 0.3, 0);
  body.addColorStop(0, "#f4a826");
  body.addColorStop(0.5, "#ffd04a");
  body.addColorStop(1, "#e88c20");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.34, hgt * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 248, 220, 0.75)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.08, -hgt * 0.08, w * 0.14, hgt * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();

  const wingBeat = Math.sin(time * 22) * 0.35;
  ctx.fillStyle = "rgba(210, 235, 255, 0.72)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.12, -hgt * 0.2 - wingBeat * 8, w * 0.22, hgt * 0.12, -0.4, 0, Math.PI * 2);
  ctx.ellipse(w * 0.08, -hgt * 0.18 + wingBeat * 6, w * 0.2, hgt * 0.1, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2a2438";
  ctx.beginPath();
  ctx.arc(w * 0.14, -hgt * 0.02, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, hgt * 0.12);
  ctx.lineTo(-w * 0.48, hgt * 0.28);
  ctx.stroke();

  ctx.restore();
}

function drawHazard(ctx, h, time) {
  const type = h.type || "wig";
  if (type === "bolt") drawBoltSprite(ctx, h, time);
  else if (type === "dart") drawDartSprite(ctx, h, time);
  else drawStormWig(ctx, h, time);
}

function drawHazards(ctx, state) {
  const hazards = Array.isArray(state.hazards) ? state.hazards : [];
  const time = num(state.time, 0);
  for (const h of hazards) {
    if (h) drawHazard(ctx, h, time);
  }
}

function drawCollectible(ctx, c, time) {
  if (c.taken) return;
  const x = num(c.x, 0);
  const y = num(c.y, 0);
  const bob = Math.sin(time * 3.2 + x * 0.05) * 4;
  const spin = time * 2.4 + x;

  ctx.save();
  ctx.translate(x, y + bob);

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
  glow.addColorStop(0, "rgba(255, 220, 110, 0.7)");
  glow.addColorStop(1, "rgba(255, 200, 70, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(spin) * 0.35);
  ctx.fillStyle = "#f0c14a";
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.quadraticCurveTo(5, -2, 4, 4);
  ctx.quadraticCurveTo(0, 8, -4, 4);
  ctx.quadraticCurveTo(-5, -2, 0, -7);
  ctx.fill();

  ctx.fillStyle = "#ffe9a0";
  ctx.beginPath();
  ctx.ellipse(-1.2, -1.5, 1.6, 2.4, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 236, 170, 0.9)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(8, -6);
  ctx.lineTo(11, -9);
  ctx.moveTo(-9, 2);
  ctx.lineTo(-12, 4);
  ctx.stroke();

  ctx.restore();
}

function drawCollectibles(ctx, state) {
  const items = Array.isArray(state.collectibles) ? state.collectibles : [];
  const time = num(state.time, 0);
  for (const c of items) {
    if (c) drawCollectible(ctx, c, time);
  }
}

function drawGoal(ctx, state) {
  const goal = state.goal || {};
  const x = num(goal.x, 0);
  const y = num(goal.y, 0);
  const w = Math.max(28, num(goal.w, 48));
  const h = Math.max(24, num(goal.h, 40));
  const time = num(state.time, 0);
  const cx = x + w * 0.5;
  const base = y + h;

  ctx.fillStyle = "rgba(40, 30, 20, 0.18)";
  ctx.beginPath();
  ctx.ellipse(cx, base + 4, w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8a5a38";
  ctx.beginPath();
  ctx.ellipse(cx, base - 6, w * 0.5, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#6e452c";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.28;
    ctx.beginPath();
    ctx.arc(cx, base - 8, w * 0.36, a, a + 0.22);
    ctx.stroke();
  }

  ctx.fillStyle = "#c9a06a";
  ctx.beginPath();
  ctx.ellipse(cx, base - 10, w * 0.34, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f3e2c4";
  ctx.beginPath();
  ctx.ellipse(cx - 6, base - 12, 5, 6.5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 5, base - 11, 4.5, 6, 0.25, 0, Math.PI * 2);
  ctx.fill();

  const poleX = x + w - 6;
  ctx.strokeStyle = "#6b4a32";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(poleX, base - 4);
  ctx.lineTo(poleX, y - 18);
  ctx.stroke();

  const wave = Math.sin(time * 3) * 3;
  ctx.fillStyle = "#e07a5f";
  ctx.beginPath();
  ctx.moveTo(poleX, y - 16);
  ctx.quadraticCurveTo(poleX + 16, y - 14 + wave, poleX + 26, y - 8 + wave);
  ctx.quadraticCurveTo(poleX + 14, y - 4 + wave * 0.4, poleX, y - 2);
  ctx.closePath();
  ctx.fill();

  const lanternY = y - 6 + Math.sin(time * 2.2) * 1.2;
  const lanternGlow = ctx.createRadialGradient(x + 8, lanternY, 2, x + 8, lanternY, 18);
  lanternGlow.addColorStop(0, "rgba(255, 214, 120, 0.7)");
  lanternGlow.addColorStop(1, "rgba(255, 180, 80, 0)");
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(x + 8, lanternY, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f0c56a";
  roundRect(ctx, x + 2, lanternY - 6, 12, 12, 3);
  ctx.fill();
  ctx.strokeStyle = "#8a5a32";
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function wingPath(ctx, flap, glide) {
  ctx.beginPath();
  if (glide) {
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-10, -16, -28, -8);
    ctx.quadraticCurveTo(-16, -2, -6, 4);
    ctx.quadraticCurveTo(-2, 2, 2, 0);
  } else {
    const lift = flap;
    ctx.moveTo(1, 1);
    ctx.quadraticCurveTo(-8, -10 - lift * 10, -18, -4 - lift * 12);
    ctx.quadraticCurveTo(-12, 2 - lift * 4, -4, 6);
    ctx.quadraticCurveTo(-1, 3, 1, 1);
  }
  ctx.closePath();
}

function drawBird(ctx, state) {
  const bird = state.bird || {};
  const time = num(state.time, 0);
  const w = Math.max(16, num(bird.w, 28));
  const h = Math.max(14, num(bird.h, 24));
  const x = num(bird.x, 80);
  const y = num(bird.y, 300);
  const facing = bird.facing === -1 || bird.facing === "left" ? -1 : 1;
  const squash = Math.max(0, Math.min(1, num(bird.squash, 0)));
  const onGround = !!bird.onGround;
  const gliding = !!bird.gliding;
  const flapping = !!bird.flapping;
  const wing = num(bird.wing, 0);
  const idleBob = onGround && !flapping ? Math.sin(time * 4.2) * 1.6 : 0;
  const flapAmt = Math.sin(wing * Math.PI * 2);

  const sx = 1 + squash * 0.28;
  const sy = 1 - squash * 0.32;

  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.58 + idleBob);
  ctx.scale(facing * sx * 1.12, sy * 1.12);

  ctx.fillStyle = "rgba(30, 40, 55, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, h * 0.46, w * 0.4, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(-3, 1);
  ctx.fillStyle = "#f6dcc0";
  wingPath(ctx, flapAmt * (flapping || !onGround ? 1 : 0.28), gliding);
  ctx.fill();
  ctx.restore();

  const body = ctx.createRadialGradient(-5, -5, 2, 0, 1, w * 0.58);
  body.addColorStop(0, "#fff6ea");
  body.addColorStop(0.42, "#f3c9a4");
  body.addColorStop(1, "#e36d58");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.46, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff8ee";
  ctx.beginPath();
  ctx.ellipse(3, 6, w * 0.28, h * 0.24, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ef7d64";
  ctx.beginPath();
  ctx.moveTo(-3, -h * 0.3);
  ctx.quadraticCurveTo(1, -h * 0.72, 10, -h * 0.36);
  ctx.quadraticCurveTo(4, -h * 0.32, -3, -h * 0.22);
  ctx.fill();

  ctx.fillStyle = "#fffaf2";
  ctx.beginPath();
  ctx.arc(w * 0.18, -2.4, 5.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2438";
  ctx.beginPath();
  ctx.arc(w * 0.22, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(w * 0.25, -2.9, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f0a24a";
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0.5);
  ctx.lineTo(w * 0.58, 3.6);
  ctx.lineTo(w * 0.36, 7.2);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(1, 1);
  ctx.fillStyle = gliding ? "#f8d7bc" : "#f0b08c";
  wingPath(ctx, flapAmt * (flapping || !onGround ? 1 : 0.22), gliding);
  ctx.fill();
  ctx.strokeStyle = "rgba(176, 86, 68, 0.4)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "#c9845a";
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, h * 0.34);
  ctx.lineTo(-6, h * 0.48);
  ctx.moveTo(4, h * 0.34);
  ctx.lineTo(6, h * 0.48);
  ctx.stroke();

  ctx.restore();
}

function drawParticles(ctx, state) {
  const particles = Array.isArray(state.particles) ? state.particles : [];
  for (const p of particles) {
    if (!p) continue;
    const life = num(p.life, 0);
    const maxLife = Math.max(0.001, num(p.maxLife, 1));
    const t = Math.max(0, Math.min(1, life / maxLife));
    const size = Math.max(1, num(p.size, 3));
    const kind = p.kind || "sparkle";
    ctx.save();
    ctx.globalAlpha = t;
    ctx.translate(num(p.x, 0), num(p.y, 0));

    if (kind === "dust") {
      ctx.fillStyle = p.color || "rgba(210, 190, 160, 0.8)";
      ctx.beginPath();
      ctx.ellipse(0, 0, size * (1.4 - t * 0.3), size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color || "#ffe08a";
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.28, -size * 0.28);
      ctx.lineTo(size, 0);
      ctx.lineTo(size * 0.28, size * 0.28);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.28, size * 0.28);
      ctx.lineTo(-size, 0);
      ctx.lineTo(-size * 0.28, -size * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawNestMarker(ctx, state) {
  const goal = state.goal;
  if (!goal) return;
  const x = num(goal.x, 0) + num(goal.w, 48) * 0.5;
  const y = num(goal.y, 0) - 28;
  ctx.fillStyle = "rgba(255, 236, 190, 0.85)";
  ctx.beginPath();
  ctx.arc(x, y, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(
    VIEW_W * 0.5,
    VIEW_H * 0.48,
    VIEW_H * 0.28,
    VIEW_W * 0.5,
    VIEW_H * 0.5,
    VIEW_H * 0.78
  );
  g.addColorStop(0, "rgba(20, 24, 40, 0)");
  g.addColorStop(1, "rgba(18, 22, 40, 0.34)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function defaultState(state) {
  const s = state && typeof state === "object" ? state : {};
  return {
    time: num(s.time, 0),
    camera: {
      x: num(s.camera && s.camera.x, 0),
      y: num(s.camera && s.camera.y, 0),
    },
    level: s.level && typeof s.level === "object" ? s.level : { width: 2400, height: 540 },
    platforms: Array.isArray(s.platforms) ? s.platforms : [],
    hazards: Array.isArray(s.hazards) ? s.hazards : [],
    collectibles: Array.isArray(s.collectibles) ? s.collectibles : [],
    goal: s.goal && typeof s.goal === "object" ? s.goal : null,
    particles: Array.isArray(s.particles) ? s.particles : [],
    bird: s.bird && typeof s.bird === "object" ? s.bird : { x: 80, y: 360, w: 28, h: 24, facing: 1 },
    mode: s.mode || "play",
  };
}

function applyRenderQuality(ctx) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;
  ctx.imageSmoothingEnabled = true;
  if (typeof ctx.imageSmoothingQuality !== "undefined") ctx.imageSmoothingQuality = "high";
}

export function drawWorld(ctx, state) {
  if (!ctx) return;
  const s = defaultState(state);

  ctx.save();
  applyRenderQuality(ctx);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, s);
  drawParallax(ctx, s);

  ctx.save();
  ctx.translate(-s.camera.x, -s.camera.y);
  drawPlatforms(ctx, s);
  drawHazards(ctx, s);
  drawCollectibles(ctx, s);
  if (s.goal) {
    drawGoal(ctx, s);
    drawNestMarker(ctx, s);
  }
  drawParticles(ctx, s);
  drawBird(ctx, s);
  ctx.restore();

  drawVignette(ctx);
  ctx.restore();
}
