import { LEVELS } from "./levels.js";
import { createAudio } from "./audio.js";
import { VIEW_W, VIEW_H, drawWorld } from "./render.js";

const MOVE_SPEED = 312;
const GROUND_ACCEL = 2720;
const AIR_ACCEL = 1880;
const GROUND_FRICTION = 3000;
const AIR_FRICTION = 900;
const GRAVITY = 1680;
const JUMP_VEL = -612;
const JUMP_CUT = 0.48;
const FLAP_VEL = -398;
const FLAP_COOLDOWN = 0.14;
const MAX_AIR_FLAPS = 1;
const GLIDE_GRAVITY = 560;
const GLIDE_MAX_FALL = 204;
const MAX_FALL = 920;
const COYOTE_TIME = 0.1;
const JUMP_BUFFER = 0.11;
const CARD_TIME = 1.05;
const FAIL_TIME = 0.45;
const BIRD_W = 30;
const BIRD_H = 26;
const CAMERA_SMOOTH = 8.4;
const SEED_RADIUS = 18;

const canvas = document.getElementById("game");
const ctx = canvas ? canvas.getContext("2d") : null;

const els = {
  hud: document.getElementById("hud"),
  levelName: document.getElementById("level-name"),
  seedCount: document.getElementById("seed-count"),
  flapCount: document.getElementById("flap-count"),
  muteBtn: document.getElementById("mute-btn"),
  titleScreen: document.getElementById("title-screen"),
  startBtn: document.getElementById("start-btn"),
  levelCard: document.getElementById("level-card"),
  levelCardTitle: document.getElementById("level-card-title"),
  levelCardSub: document.getElementById("level-card-sub"),
  pauseScreen: document.getElementById("pause-screen"),
  completeScreen: document.getElementById("complete-screen"),
  completeTitle: document.getElementById("complete-title"),
  completeCopy: document.getElementById("complete-copy"),
  nextBtn: document.getElementById("next-btn"),
  endingScreen: document.getElementById("ending-screen"),
  replayBtn: document.getElementById("replay-btn"),
  failBanner: document.getElementById("fail-banner"),
  hintBar: document.getElementById("hint-bar"),
};

const audio = safeCreateAudio();

const keys = {
  left: false,
  right: false,
  flap: false,
};

const pressed = {
  flap: false,
  pause: false,
  restart: false,
  confirm: false,
};

const state = {
  time: 0,
  camera: { x: 0, y: 0 },
  level: LEVELS[0],
  levelIndex: 0,
  platforms: [],
  hazards: [],
  collectibles: [],
  goal: { x: 0, y: 0, w: 48, h: 40 },
  particles: [],
  bird: makeBird(80, 360),
  mode: "title",
  seeds: 0,
  cardTimer: 0,
  failTimer: 0,
  coyote: 0,
  jumpBuffer: 0,
  flapCool: 0,
  airFlaps: MAX_AIR_FLAPS,
  jumpCutReady: false,
  jumpAge: 0,
  riding: null,
  wasOnGround: false,
};

let lastTs = 0;
let audioUnlocked = false;

function safeCreateAudio() {
  try {
    return createAudio();
  } catch {
    return {
      unlock() {},
      setMuted() {},
      isMuted() {
        return false;
      },
      flap() {},
      collect() {},
      bump() {},
      goal() {},
      land() {},
    };
  }
}

function makeBird(x, y) {
  return {
    x,
    y,
    w: BIRD_W,
    h: BIRD_H,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    flapping: false,
    gliding: false,
    squash: 0,
    wing: 0,
  };
}

function setHidden(el, hidden) {
  if (!el) return;
  el.hidden = hidden;
}

function setText(el, text) {
  if (!el) return;
  el.textContent = text;
}

function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    audio.unlock();
  } catch {
    /* ignore */
  }
}

function playSfx(name) {
  try {
    if (audio && typeof audio[name] === "function") audio[name]();
  } catch {
    /* ignore */
  }
}

function hazardHitbox(h) {
  const type = h.type || "wig";
  const padX = type === "dart" ? 6 : 4;
  const padY = type === "bolt" ? 3 : 4;
  const shrinkX = type === "bolt" ? 10 : 8;
  const shrinkY = type === "bolt" ? 4 : 6;
  return {
    x: h.x + padX,
    y: h.y + padY,
    w: Math.max(8, h.w - shrinkX),
    h: Math.max(8, h.h - shrinkY),
  };
}

function cloneMover(item) {
  const copy = {
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
    type: item.type || "wig",
    baseX: item.x,
    baseY: item.y,
    dx: 0,
    dy: 0,
  };
  if (item.move) {
    copy.move = {
      axis: item.move.axis === "y" ? "y" : "x",
      dist: item.move.dist || 0,
      speed: item.move.speed || 1,
      phase: item.move.phase || 0,
    };
  }
  return copy;
}

function motionOffset(move, time) {
  if (!move) return 0;
  return Math.sin(time * move.speed + (move.phase || 0)) * move.dist;
}

function updateMovers(list, time) {
  for (const item of list) {
    const prevX = item.x;
    const prevY = item.y;
    let x = item.baseX;
    let y = item.baseY;
    if (item.move) {
      const offset = motionOffset(item.move, time);
      if (item.move.axis === "y") y += offset;
      else x += offset;
    }
    item.x = x;
    item.y = y;
    item.dx = x - prevX;
    item.dy = y - prevY;
  }
}

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnParticles(x, y, count, kind, color, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const mag = speed * (0.35 + Math.random() * 0.75);
    const life = 0.28 + Math.random() * 0.35;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - 20,
      life,
      maxLife: life,
      size: kind === "dust" ? 3 + Math.random() * 3 : 2.4 + Math.random() * 2.6,
      color,
      kind,
    });
  }
}

function updateParticles(dt) {
  const next = [];
  for (const p of state.particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 280 * dt;
    next.push(p);
  }
  state.particles = next;
}

function loadLevel(index, { showCard = true } = {}) {
  const level = LEVELS[index] || LEVELS[0];
  state.levelIndex = index;
  state.level = level;
  state.platforms = level.platforms.map(cloneMover);
  state.hazards = level.hazards.map(cloneMover);
  state.collectibles = level.collectibles.map((c) => ({ x: c.x, y: c.y, taken: false }));
  state.goal = { ...level.goal };
  state.particles = [];
  state.seeds = 0;
  state.riding = null;
  state.coyote = 0;
  state.jumpBuffer = 0;
  state.flapCool = 0;
  state.airFlaps = MAX_AIR_FLAPS;
  state.jumpCutReady = false;
  state.jumpAge = 0;
  state.wasOnGround = false;
  state.failTimer = 0;
  state.bird = makeBird(level.spawn.x, level.spawn.y);
  updateMovers(state.platforms, state.time);
  updateMovers(state.hazards, state.time);
  snapBirdToGround();
  state.camera.x = clamp(state.bird.x + state.bird.w * 0.5 - VIEW_W * 0.5, 0, Math.max(0, level.width - VIEW_W));
  state.camera.y = clamp(state.bird.y + state.bird.h * 0.5 - VIEW_H * 0.5, 0, Math.max(0, level.height - VIEW_H));
  setText(els.levelName, level.name);
  setText(els.seedCount, "0");
  setText(els.flapCount, String(state.airFlaps));
  setText(els.levelCardTitle, level.name);
  setText(els.levelCardSub, level.subtitle);
  if (showCard) {
    state.mode = "card";
    state.cardTimer = CARD_TIME;
  } else {
    state.mode = "play";
    state.cardTimer = 0;
  }
  syncUi();
}

function snapBirdToGround() {
  const bird = state.bird;
  for (const p of state.platforms) {
    if (bird.x + bird.w > p.x + 6 && bird.x < p.x + p.w - 6) {
      if (bird.y + bird.h <= p.y + 18 && bird.y + bird.h >= p.y - 80) {
        bird.y = p.y - bird.h;
        bird.vy = 0;
        bird.onGround = true;
        state.riding = p;
        return;
      }
    }
  }
}

function showTitle() {
  state.mode = "title";
  state.levelIndex = 0;
  state.level = LEVELS[0];
  state.platforms = LEVELS[0].platforms.map(cloneMover);
  state.hazards = LEVELS[0].hazards.map(cloneMover);
  state.collectibles = LEVELS[0].collectibles.map((c) => ({ x: c.x, y: c.y, taken: false }));
  state.goal = { ...LEVELS[0].goal };
  state.particles = [];
  state.seeds = 0;
  state.airFlaps = MAX_AIR_FLAPS;
  state.failTimer = 0;
  updateMovers(state.platforms, state.time);
  updateMovers(state.hazards, state.time);
  const island = state.platforms[0];
  const standY = island ? island.y - BIRD_H : 360;
  state.bird = makeBird(96, standY);
  state.bird.onGround = true;
  state.camera.x = 0;
  state.camera.y = 0;
  setText(els.seedCount, "0");
  syncUi();
}

function startGame() {
  unlockAudio();
  state.time = 0;
  loadLevel(0, { showCard: true });
}

function restartLevel() {
  if (state.mode !== "play" && state.mode !== "pause" && state.mode !== "card" && state.mode !== "fail") return;
  playSfx("bump");
  spawnParticles(state.bird.x + state.bird.w * 0.5, state.bird.y + state.bird.h * 0.5, 10, "dust", "rgba(210, 190, 160, 0.85)", 90);
  loadLevel(state.levelIndex, { showCard: false });
}

function failLevel() {
  if (state.mode !== "play") return;
  playSfx("bump");
  spawnParticles(state.bird.x + state.bird.w * 0.5, Math.min(state.bird.y, VIEW_H - 20), 12, "dust", "rgba(180, 170, 210, 0.9)", 110);
  state.mode = "fail";
  state.failTimer = FAIL_TIME;
  state.bird.vx = 0;
  state.bird.vy = 0;
  syncUi();
}

function reachGoal() {
  playSfx("goal");
  spawnParticles(state.goal.x + state.goal.w * 0.5, state.goal.y + state.goal.h * 0.4, 18, "sparkle", "#ffe08a", 140);
  if (state.levelIndex >= LEVELS.length - 1) {
    state.mode = "ending";
  } else {
    state.mode = "complete";
    const next = LEVELS[state.levelIndex + 1];
    setText(els.completeTitle, `${state.level.name} cleared`);
    setText(
      els.completeCopy,
      next ? `Seeds gathered: ${state.seeds}. Next up: ${next.name}.` : "The next cloud is waiting."
    );
  }
  syncUi();
}

function goNextLevel() {
  unlockAudio();
  if (state.levelIndex >= LEVELS.length - 1) {
    state.mode = "ending";
    syncUi();
    return;
  }
  loadLevel(state.levelIndex + 1, { showCard: true });
}

function togglePause() {
  if (state.mode === "play") {
    state.mode = "pause";
    syncUi();
  } else if (state.mode === "pause") {
    state.mode = "play";
    syncUi();
  }
}

function toggleMute() {
  unlockAudio();
  const next = !audio.isMuted();
  audio.setMuted(next);
  setText(els.muteBtn, next ? "Sound off" : "Sound on");
}

function syncUi() {
  const mode = state.mode;
  setHidden(els.titleScreen, mode !== "title");
  setHidden(els.levelCard, mode !== "card");
  setHidden(els.pauseScreen, mode !== "pause");
  setHidden(els.completeScreen, mode !== "complete");
  setHidden(els.endingScreen, mode !== "ending");
  setHidden(els.failBanner, mode !== "fail");
  setHidden(els.hud, mode === "title" || mode === "ending");
  setHidden(els.hintBar, mode === "title" || mode === "ending" || mode === "complete");
  setText(els.muteBtn, audio.isMuted() ? "Sound off" : "Sound on");
  setText(els.seedCount, String(state.seeds));
  setText(els.flapCount, String(state.airFlaps));
  if (state.level) setText(els.levelName, state.level.name);
}

function fitCanvas() {
  if (!canvas || !ctx) return;
  const dpr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * 1.15));
  const cssW = canvas.clientWidth || VIEW_W;
  const cssH = canvas.clientHeight || VIEW_H;
  const bw = Math.max(1, Math.round(cssW * dpr));
  const bh = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(bw / VIEW_W, 0, 0, bh / VIEW_H, 0, 0);
  ctx.imageSmoothingEnabled = true;
  if (typeof ctx.imageSmoothingQuality !== "undefined") ctx.imageSmoothingQuality = "high";
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function inputAxis() {
  let axis = 0;
  if (keys.left) axis -= 1;
  if (keys.right) axis += 1;
  return axis;
}

function applyHorizontal(dt) {
  const bird = state.bird;
  const axis = inputAxis();
  const accel = bird.onGround ? GROUND_ACCEL : AIR_ACCEL;
  const friction = bird.onGround ? GROUND_FRICTION : AIR_FRICTION;
  if (axis !== 0) {
    bird.vx += axis * accel * dt;
    bird.vx = clamp(bird.vx, -MOVE_SPEED, MOVE_SPEED);
    bird.facing = axis > 0 ? 1 : -1;
  } else if (bird.vx !== 0) {
    const sign = Math.sign(bird.vx);
    bird.vx -= sign * friction * dt;
    if (Math.sign(bird.vx) !== sign) bird.vx = 0;
  }
}

function tryJumpOrFlap() {
  const bird = state.bird;
  const canGroundJump = bird.onGround || state.coyote > 0;
  if (canGroundJump) {
    bird.vy = JUMP_VEL;
    bird.onGround = false;
    bird.flapping = true;
    bird.gliding = false;
    state.coyote = 0;
    state.jumpBuffer = 0;
    state.riding = null;
    state.flapCool = FLAP_COOLDOWN;
    state.jumpCutReady = true;
    state.jumpAge = 0;
    playSfx("flap");
    spawnParticles(bird.x + bird.w * 0.5, bird.y + bird.h, 5, "dust", "rgba(210, 190, 160, 0.8)", 70);
    return;
  }
  if (state.airFlaps > 0 && state.flapCool <= 0) {
    bird.vy = Math.min(bird.vy, FLAP_VEL);
    bird.flapping = true;
    bird.gliding = false;
    state.airFlaps -= 1;
    state.flapCool = FLAP_COOLDOWN;
    state.jumpBuffer = 0;
    state.jumpCutReady = true;
    state.jumpAge = 0;
    playSfx("flap");
    spawnParticles(bird.x + bird.w * 0.35, bird.y + bird.h * 0.55, 4, "sparkle", "#ffe9a0", 60);
    setText(els.flapCount, String(state.airFlaps));
  } else {
    state.jumpBuffer = 0;
  }
}

function rideMovingPlatform() {
  const bird = state.bird;
  const p = state.riding;
  if (!p || !bird.onGround) return;
  bird.x += p.dx;
  bird.y += p.dy;
}

function collidePlatformSides(prevX) {
  const bird = state.bird;
  for (const p of state.platforms) {
    if (!aabb(bird, p)) continue;
    const feet = bird.y + bird.h;
    if (feet <= p.y + 12) continue;
    if (bird.y >= p.y + p.h - 4) continue;
    if (prevX + bird.w <= p.x + 8) {
      bird.x = p.x - bird.w;
      bird.vx = Math.min(0, bird.vx);
    } else if (prevX >= p.x + p.w - 8) {
      bird.x = p.x + p.w;
      bird.vx = Math.max(0, bird.vx);
    }
  }
}

function collidePlatforms(prevBottom) {
  const bird = state.bird;
  bird.onGround = false;
  state.riding = null;

  for (const p of state.platforms) {
    const overlapX = bird.x + bird.w > p.x + 2 && bird.x < p.x + p.w - 2;
    if (!overlapX) continue;
    const bottom = bird.y + bird.h;
    const crossedTop = prevBottom <= p.y + 14 && bottom >= p.y;
    const standing = Math.abs(bottom - p.y) <= 10 && bird.vy >= -30;
    if ((crossedTop || standing) && bird.vy >= -40 && prevBottom <= p.y + p.h) {
      bird.y = p.y - bird.h;
      if (bird.vy > 80 && !state.wasOnGround) {
        bird.squash = 1;
        playSfx("land");
        spawnParticles(bird.x + bird.w * 0.5, p.y, 6, "dust", "rgba(210, 190, 160, 0.85)", 80);
      }
      bird.vy = 0;
      bird.onGround = true;
      bird.gliding = false;
      state.riding = p;
      state.airFlaps = MAX_AIR_FLAPS;
      state.jumpCutReady = false;
    }
  }
}

function hitHazard() {
  const bird = state.bird;
  const box = { x: bird.x + 4, y: bird.y + 4, w: bird.w - 8, h: bird.h - 6 };
  for (const h of state.hazards) {
    if (aabb(box, hazardHitbox(h))) return true;
  }
  return false;
}

function collectSeeds() {
  const bird = state.bird;
  const cx = bird.x + bird.w * 0.5;
  const cy = bird.y + bird.h * 0.5;
  for (const seed of state.collectibles) {
    if (seed.taken) continue;
    const dx = seed.x - cx;
    const dy = seed.y - cy;
    if (dx * dx + dy * dy <= (SEED_RADIUS + 16) * (SEED_RADIUS + 16) || aabb(bird, { x: seed.x - 14, y: seed.y - 16, w: 28, h: 32 })) {
      seed.taken = true;
      state.seeds += 1;
      setText(els.seedCount, String(state.seeds));
      playSfx("collect");
      spawnParticles(seed.x, seed.y, 10, "sparkle", "#ffe08a", 120);
    }
  }
}

function updateCamera(dt) {
  const bird = state.bird;
  const level = state.level;
  const look = bird.facing * 42;
  const targetX = bird.x + bird.w * 0.5 - VIEW_W * 0.5 + look;
  const targetY = bird.y + bird.h * 0.5 - VIEW_H * 0.55;
  const blend = 1 - Math.exp(-CAMERA_SMOOTH * dt);
  state.camera.x += (targetX - state.camera.x) * blend;
  state.camera.y += (targetY - state.camera.y) * blend;
  state.camera.x = clamp(state.camera.x, 0, Math.max(0, level.width - VIEW_W));
  state.camera.y = clamp(state.camera.y, 0, Math.max(0, level.height - VIEW_H));
}

function updatePlay(dt) {
  const bird = state.bird;
  updateMovers(state.platforms, state.time);
  updateMovers(state.hazards, state.time);
  rideMovingPlatform();

  applyHorizontal(dt);

  if (pressed.flap) state.jumpBuffer = JUMP_BUFFER;
  else state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);

  if (bird.onGround) state.coyote = COYOTE_TIME;
  else state.coyote = Math.max(0, state.coyote - dt);

  state.flapCool = Math.max(0, state.flapCool - dt);

  if (state.jumpBuffer > 0) tryJumpOrFlap();

  if (state.jumpCutReady) state.jumpAge += dt;
  if (state.jumpCutReady && !keys.flap && state.jumpAge > 0.09 && bird.vy < -180) {
    bird.vy *= JUMP_CUT;
    state.jumpCutReady = false;
  }

  bird.gliding = !bird.onGround && keys.flap && bird.vy > 24;
  bird.flapping = keys.flap && !bird.onGround && !bird.gliding;

  if (bird.gliding) {
    bird.vy += GLIDE_GRAVITY * dt;
    if (bird.vy > GLIDE_MAX_FALL) bird.vy = GLIDE_MAX_FALL;
  } else {
    bird.vy += GRAVITY * dt;
    if (bird.vy > MAX_FALL) bird.vy = MAX_FALL;
  }

  const prevX = bird.x;
  bird.x += bird.vx * dt;
  bird.x = clamp(bird.x, 0, state.level.width - bird.w);
  collidePlatformSides(prevX);

  const prevBottom = bird.y + bird.h;
  bird.y += bird.vy * dt;

  collidePlatforms(prevBottom);
  collectSeeds();
  setText(els.flapCount, String(state.airFlaps));

  if (bird.y > state.level.height + 8 || hitHazard()) {
    failLevel();
    return;
  }

  if (aabb(bird, state.goal)) {
    reachGoal();
    return;
  }

  bird.squash = Math.max(0, bird.squash - dt * 4.2);
  const wingRate = bird.gliding ? 1.4 : bird.flapping || !bird.onGround ? 9 : 3.2;
  bird.wing = (bird.wing + dt * wingRate) % 1;
  state.wasOnGround = bird.onGround;
  updateCamera(dt);
}

function updateIdleBird(dt) {
  const bird = state.bird;
  updateMovers(state.platforms, state.time);
  updateMovers(state.hazards, state.time);
  bird.vx = 0;
  bird.vy = 0;
  bird.onGround = true;
  bird.flapping = false;
  bird.gliding = false;
  bird.squash = Math.max(0, bird.squash - dt * 4);
  bird.wing = (bird.wing + dt * 2.4) % 1;
  if (state.platforms[0] && state.mode === "title") {
    bird.y = state.platforms[0].y - bird.h;
  }
}

function update(dt) {
  if (state.mode !== "pause") state.time += dt;

  if (pressed.pause) togglePause();
  if (pressed.restart) restartLevel();

  if (state.mode === "title") {
    if (pressed.confirm || pressed.flap) startGame();
    updateIdleBird(dt);
    updateParticles(dt);
  } else if (state.mode === "card") {
    state.cardTimer -= dt;
    updateIdleBird(dt);
    snapBirdToGround();
    updateCamera(dt);
    updateParticles(dt);
    if (state.cardTimer <= 0) {
      state.mode = "play";
      syncUi();
    }
  } else if (state.mode === "play") {
    updatePlay(dt);
    updateParticles(dt);
  } else if (state.mode === "fail") {
    state.failTimer -= dt;
    updateIdleBird(dt);
    updateParticles(dt);
    if (state.failTimer <= 0) loadLevel(state.levelIndex, { showCard: false });
  } else if (state.mode === "pause") {
    updateParticles(0);
  } else if (state.mode === "complete" || state.mode === "ending") {
    updateIdleBird(dt);
    updateParticles(dt);
    if (state.mode === "complete" && pressed.confirm) goNextLevel();
    if (state.mode === "ending" && pressed.confirm) showTitle();
  }

  pressed.flap = false;
  pressed.pause = false;
  pressed.restart = false;
  pressed.confirm = false;
}

function draw() {
  if (!ctx) return;
  fitCanvas();
  try {
    drawWorld(ctx, state);
  } catch {
    ctx.fillStyle = "#6aa7d6";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function frame(ts) {
  const now = ts || 0;
  const raw = lastTs ? (now - lastTs) / 1000 : 0.016;
  lastTs = now;
  const dt = clamp(raw, 0, 0.033);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function onKey(e, down) {
  const code = e.code;
  const key = e.key;
  const isMoveLeft = code === "ArrowLeft" || code === "KeyA" || key === "a" || key === "A";
  const isMoveRight = code === "ArrowRight" || code === "KeyD" || key === "d" || key === "D";
  const isFlap = code === "Space" || code === "ArrowUp" || code === "KeyW" || key === " " || key === "w" || key === "W";
  const isPause = code === "Escape" || code === "KeyP" || key === "p" || key === "P" || key === "Escape";
  const isRestart = code === "KeyR" || key === "r" || key === "R";
  const isConfirm = code === "Enter" || key === "Enter";

  if (isMoveLeft || isMoveRight || isFlap || isPause || isRestart || isConfirm || code === "ArrowDown") {
    e.preventDefault();
  }

  if (down) unlockAudio();

  if (isMoveLeft) keys.left = down;
  if (isMoveRight) keys.right = down;
  if (isFlap) {
    if (down && !keys.flap) pressed.flap = true;
    keys.flap = down;
  }
  if (!down) return;
  if (isPause) pressed.pause = true;
  if (isRestart) pressed.restart = true;
  if (isConfirm) pressed.confirm = true;
}

function bindUi() {
  if (els.startBtn) {
    els.startBtn.addEventListener("click", () => {
      unlockAudio();
      startGame();
    });
  }
  if (els.nextBtn) {
    els.nextBtn.addEventListener("click", () => {
      unlockAudio();
      goNextLevel();
    });
  }
  if (els.replayBtn) {
    els.replayBtn.addEventListener("click", () => {
      unlockAudio();
      showTitle();
    });
  }
  if (els.muteBtn) {
    els.muteBtn.addEventListener("click", (e) => {
      e.preventDefault();
      toggleMute();
    });
  }

  window.addEventListener("keydown", (e) => onKey(e, true));
  window.addEventListener("keyup", (e) => onKey(e, false));
  window.addEventListener("pointerdown", unlockAudio, { once: false });
  window.addEventListener("resize", fitCanvas);
  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
    keys.flap = false;
  });
}

function boot() {
  bindUi();
  fitCanvas();
  showTitle();
  requestAnimationFrame(frame);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
