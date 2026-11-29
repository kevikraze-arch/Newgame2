import './style.css';
import { ThreeTouchLayer } from './engine/threeTouchLayer.js';
import { sfx } from './audio/synth.js';

// --- DOM Elements ---
const shell = document.getElementById('game-shell');
const bgLayer = document.getElementById('bg-layer');
const threeContainer = document.getElementById('three-layer');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const uiMoves = document.getElementById('ui-moves');
const uiStageLabel = document.getElementById('ui-stage-label');
const uiShieldFill = document.getElementById('ui-shield-fill');
const uiShieldText = document.getElementById('ui-shield-text');
const uiCoins = document.getElementById('ui-coins');
const uiAudioIcon = document.getElementById('ui-audio-icon');

const btnStageCycle = document.getElementById('btn-stage-cycle');
const btnAudio = document.getElementById('btn-audio');
const btnLauncher = document.getElementById('btn-launcher');
const uiLauncherIcon = document.getElementById('ui-launcher-icon');
const uiLauncherName = document.getElementById('ui-launcher-name');

const btnSlow = document.getElementById('btn-slow');
const btnPhase = document.getElementById('btn-phase');
const btnWild = document.getElementById('btn-wild');
const btnSwap = document.getElementById('btn-swap');
const badgeSlow = document.getElementById('badge-slow');
const badgePhase = document.getElementById('badge-phase');
const badgeWild = document.getElementById('badge-wild');

const winModal = document.getElementById('win-modal');
const winStars = document.getElementById('win-stars');
const winHeading = document.getElementById('win-heading');
const winSub = document.getElementById('win-sub');
const winScoreVal = document.getElementById('win-score-val');
const btnNextLevel = document.getElementById('btn-next-level');

// --- Rich Cartoon-3D Candy/Toy Palette (Deep Primary Saturation + Dark Bevel Contours) ---
const BALL_STYLES = [
  {
    name: 'Royal Blue',
    hi: '#47a3ff',
    mid: '#0d6efd',
    dark: '#042c7a',
    stroke: '#021745',
    mold: 'seam'
  },
  {
    name: 'Candy Green',
    hi: '#5ce346',
    mid: '#1fa828',
    dark: '#094d0e',
    stroke: '#042907',
    mold: 'cushion'
  },
  {
    name: 'Cherry Red',
    hi: '#ff5e6c',
    mid: '#dc1c2c',
    dark: '#690610',
    stroke: '#3d0207',
    mold: 'dimple'
  },
  {
    name: 'Tangerine',
    hi: '#ffb038',
    mid: '#f06d00',
    dark: '#823000',
    stroke: '#4a1900',
    mold: 'ring'
  },
  {
    name: 'Grape Berry',
    hi: '#d975ff',
    mid: '#9917e6',
    dark: '#470473',
    stroke: '#270142',
    mold: 'seam'
  }
];

const WORLDS = [
  {
    name: 'SKY CITADEL',
    bg: './backgrounds/bg_sky_citadel.jpg',
    bumperHi: '#85f2ff',
    bumperMid: '#15b2d3',
    bumperStroke: '#05445e'
  },
  {
    name: 'CORAL LAGOON',
    bg: './backgrounds/bg_coral_kingdom.jpg',
    bumperHi: '#ffe680',
    bumperMid: '#f59e0b',
    bumperStroke: '#693600'
  },
  {
    name: 'SAKURA SHRINE',
    bg: './backgrounds/bg_sakura_shrine.jpg',
    bumperHi: '#ffc2dc',
    bumperMid: '#ec4899',
    bumperStroke: '#660d39'
  },
  {
    name: 'DRAGON TREASURY',
    bg: './backgrounds/bg_dragon_treasury.jpg',
    bumperHi: '#9effc2',
    bumperMid: '#10b981',
    bumperStroke: '#064e3b'
  }
];

// Preload World Background Images
WORLDS.forEach((w) => {
  const img = new Image();
  img.src = w.bg;
});

const LAUNCHERS = [
  { id: 'sling', icon: '🏹', name: 'Slingshot', speed: 4.55, aimSteps: 62, blastMul: 1.0, use3D: false },
  { id: 'crossbow', icon: '⚙️', name: 'Crossbow', speed: 5.35, aimSteps: 96, blastMul: 1.0, use3D: false },
  { id: 'dragon3d', icon: '🐉', name: '3D Dragon', speed: 4.75, aimSteps: 72, blastMul: 1.42, use3D: true },
  { id: 'mortar', icon: '🔮', name: 'Mortar', speed: 4.9, aimSteps: 68, blastMul: 1.22, use3D: false }
];

// --- Initialize "Touch of 3D" Layer ---
const threeLayer = new ThreeTouchLayer(threeContainer);

let W = 390;
let H = 760;
let S = 1;

function resizeViewport() {
  const rect = shell.getBoundingClientRect();
  W = Math.max(300, rect.width);
  H = Math.max(520, rect.height);
  S = Math.min(1.15, Math.max(0.84, Math.min(W / 390, H / 740)));

  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  threeLayer.resize(W, H);
}
resizeViewport();
window.addEventListener('resize', resizeViewport);

// --- Core Layout Coordinates ---
const corePos = () => ({ x: W / 2, y: H * 0.39 });
const slingPos = () => ({ x: W / 2, y: H - 134 });
const coreR = () => 38 * S;
const orbR = () => 12.8 * S;
const dangerR = () => Math.min((slingPos().y - corePos().y) - 48 * S, 146 * S);

// --- Game State ---
let level = 1;
let worldIdx = 0;
let launcherIdx = 0;
let coins = 250;
let score = 0;
let moves = 15;
let shield = 100;

let orbs = [];
let wards = [];
let shot = null;
let curCol = 0;
let nxtCol = 1;
let dragging = false;
let aimVel = { x: 0, y: 0 };
let combo = 0;
let resolveT = 0;
let won = false;
let winTimer = 0;

let boosters = { slow: 2, phase: 2, wild: 2 };
let slowTimer = 0;
let phaseActive = false;
let wildActive = false;

// VFX State
let particles = [];
let rings = [];
let popups = [];
let fireworks = [];
let shake = 0;
let hitStop = 0;
let recoil = 0;
let gearSpin = 0;

function spawnBurst(x, y, col, count = 18, spdMul = 1) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (55 + Math.random() * 185) * spdMul;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 25,
      g: 140,
      r: 3 + Math.random() * 4.5,
      c: i % 4 === 0 ? '#fff7d6' : col,
      life: 1
    });
  }
}

function spawnRing(x, y, col, maxR = 85) {
  rings.push({ x, y, r: 10, maxR, c: col, life: 1 });
}

function spawnPopup(x, y, txt, col = '#ffe066', big = false) {
  popups.push({ x, y, txt, col, big, life: 1.3 });
}

function getOutermostOrbEdge() {
  const c = corePos();
  const oR = orbR();
  let maxEdge = coreR();
  for (const o of orbs) {
    const d = Math.hypot(o.x - c.x, o.y - c.y) + oR;
    if (d > maxEdge) maxEdge = d;
  }
  return maxEdge;
}

function buildLevelSpec(lvl) {
  const wIdx = (lvl - 1) % WORLDS.length;
  const cycle = (lvl - 1) % 5; // Sawtooth 5-level cycle!
  const isPinata = cycle === 4;
  const colorCount = lvl >= 3 ? 5 : 4;
  const layers = lvl === 1 ? 2 : Math.min(3, 2 + Math.floor(lvl / 4));
  const orbCount = lvl === 1 ? 16 : isPinata ? 24 : Math.min(26, 15 + lvl * 2);
  const maxMoves = isPinata ? 17 : cycle === 3 ? 14 : 16;

  const wardDefs = [];
  if (lvl === 1 || isPinata) {
    wardDefs.push({ ringIdx: 0, arc: isPinata ? 0.3 : 0.42, spd: 0.9, a: 1.57 });
  } else if (lvl === 2 || cycle === 1) {
    wardDefs.push({ ringIdx: 0, arc: 0.36, spd: 1.0, a: 0.8 });
    wardDefs.push({ ringIdx: 0, arc: 0.36, spd: 1.0, a: 3.94 });
  } else {
    wardDefs.push({ ringIdx: 0, arc: 0.38, spd: 1.05, a: 1.2 });
    wardDefs.push({ ringIdx: 1, arc: 0.33, spd: -0.82, a: 2.6 });
  }

  return {
    lvl,
    wIdx,
    colorCount,
    layers,
    orbCount,
    maxMoves,
    isPinata,
    wardDefs,
    hasKey: lvl >= 2 && wardDefs.length > 0,
    iceCount: lvl >= 3 && !isPinata ? Math.min(4, Math.floor(lvl / 2)) : 0
  };
}

let spec = buildLevelSpec(1);

function syncHud() {
  uiMoves.textContent = `${moves}`;
  const world = WORLDS[worldIdx];
  uiStageLabel.textContent = spec.isPinata
    ? `LEVEL ${level} • PINATA BONUS!`
    : `LEVEL ${level} • ${world.name}`;
  uiShieldFill.style.width = `${Math.max(0, shield)}%`;
  uiShieldText.textContent = shield <= 0 ? 'SHATTERED!' : `BOSS ${Math.round(shield)}%`;
  uiCoins.textContent = `${coins}`;

  badgeSlow.textContent = `${boosters.slow}`;
  badgePhase.textContent = `${boosters.phase}`;
  badgeWild.textContent = `${boosters.wild}`;

  btnSlow.classList.toggle('is-armed', slowTimer > 0);
  btnPhase.classList.toggle('is-armed', phaseActive);
  btnWild.classList.toggle('is-armed', wildActive);

  const l = LAUNCHERS[launcherIdx];
  uiLauncherIcon.textContent = l.icon;
  uiLauncherName.textContent = l.name;
}

function initLevel(lvl) {
  level = Math.max(1, lvl);
  spec = buildLevelSpec(level);
  worldIdx = spec.wIdx;

  // Switch Cartoon-3D World Background & 3D Boss Core
  bgLayer.style.backgroundImage = `url('${WORLDS[worldIdx].bg}')`;
  threeLayer.setWorld(worldIdx);
  winModal.classList.add('is-hidden');

  particles = [];
  rings = [];
  popups = [];
  fireworks = [];
  shake = 0;
  hitStop = 0;
  moves = spec.maxMoves;
  shield = 100;
  orbs = [];
  shot = null;
  dragging = false;
  combo = 0;
  resolveT = 0;
  won = false;
  winTimer = 0;
  slowTimer = 0;
  phaseActive = false;
  wildActive = false;

  const c = corePos();
  const cR = coreR();
  const oR = orbR();

  let placed = 0;
  let col = Math.floor(Math.random() * spec.colorCount);
  for (let layer = 0; layer < spec.layers && placed < spec.orbCount; layer++) {
    const ringR = cR + oR + layer * (oR * 1.84);
    const cap = layer === 0 ? 11 : 9;
    for (let i = 0; i < cap && placed < spec.orbCount; i++) {
      if (layer > 0 && i % 3 === 2) continue;
      if (placed % 2 === 0) col = (col + 1 + Math.floor(Math.random() * 2)) % spec.colorCount;
      const a = (i / cap) * Math.PI * 2 + layer * 0.28;
      const isKey = spec.hasKey && placed === spec.orbCount - 2;
      const hp = !isKey && placed < spec.iceCount ? 2 : 1;
      orbs.push({
        x: c.x + Math.cos(a) * ringR,
        y: c.y + Math.sin(a) * ringR,
        vx: 0,
        vy: 0,
        col,
        nova: spec.isPinata && placed % 6 === 0,
        wild: false,
        isKey,
        hp,
        jelly: 0
      });
      placed++;
    }
  }

  const outer = getOutermostOrbEdge();
  wards = spec.wardDefs.map((w) => ({
    ...w,
    curR: outer + (13 + w.ringIdx * 16) * S
  }));

  pickSmartColors(true);
  syncHud();
}

function pickSmartColors(both = false) {
  const c = corePos();
  const sorted = [...orbs]
    .filter((o) => !o.nova)
    .sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y));
  const outerPool = sorted.slice(0, Math.max(4, Math.ceil(sorted.length * 0.65))).map((o) => o.col);
  const pool = outerPool.length ? outerPool : [0, 1, 2, 3];
  if (both) curCol = pool[Math.floor(Math.random() * pool.length)];
  nxtCol = pool[Math.floor(Math.random() * pool.length)];
}

function checkWardHit(x, y, rad) {
  if (phaseActive) return null;
  const c = corePos();
  const dx = x - c.x;
  const dy = y - c.y;
  const d = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);

  for (const w of wards) {
    if (Math.abs(d - w.curR) < rad + 5.5 * S) {
      const diff = Math.atan2(Math.sin(ang - w.a), Math.cos(ang - w.a));
      if (Math.abs(diff) < w.arc) return { nx: dx / d, ny: dy / d };
    }
  }
  return null;
}

function resolveMatches() {
  if (won) return;
  const oR = orbR();
  const launcher = LAUNCHERS[launcherIdx];
  const vis = new Set();
  const groups = [];

  for (let i = 0; i < orbs.length; i++) {
    if (vis.has(i) || orbs[i].nova || orbs[i].wild) continue;
    const targetCol = orbs[i].col;
    const q = [i];
    const grp = [];
    vis.add(i);

    while (q.length) {
      const u = q.pop();
      grp.push(u);
      for (let j = 0; j < orbs.length; j++) {
        if (vis.has(j)) continue;
        if (orbs[j].col !== targetCol && !orbs[j].nova && !orbs[j].wild) continue;
        if (Math.hypot(orbs[u].x - orbs[j].x, orbs[u].y - orbs[j].y) <= oR * 2.48) {
          vis.add(j);
          q.push(j);
        }
      }
    }
    if (grp.length >= 3) groups.push({ grp, col: targetCol });
  }

  if (!groups.length) {
    if (moves <= 0 && shield > 0) {
      if (shield <= 28) {
        moves = 3;
        syncHud();
        spawnPopup(W / 2, corePos().y, '🎁 SECOND WIND! +3 MOVES!', '#ffe066', true);
      } else {
        spawnPopup(W / 2, corePos().y, 'Out of Moves — Try Again!', '#ff758f', true);
        setTimeout(() => initLevel(level), 1050);
      }
    }
    return;
  }

  combo++;
  sfx.playCombo(combo - 1);
  threeLayer.triggerBossHit();
  hitStop = 0.045;

  const rem = new Set();
  const novas = [];
  let brokeKey = false;

  groups.forEach(({ grp, col }) => {
    let cx = 0;
    let cy = 0;
    let hitNova = false;

    grp.forEach((idx) => {
      cx += orbs[idx].x;
      cy += orbs[idx].y;
      if (orbs[idx].nova) hitNova = true;
      if (orbs[idx].isKey) brokeKey = true;
      if (orbs[idx].hp > 1) orbs[idx].hp--;
      else rem.add(idx);
    });
    cx /= grp.length;
    cy /= grp.length;

    if (hitNova || launcher.blastMul > 1.15) {
      const extraR = (hitNova ? 76 : 34) * S * launcher.blastMul;
      orbs.forEach((o, idx) => {
        if (Math.hypot(o.x - cx, o.y - cy) < extraR) rem.add(idx);
      });
    } else if (grp.length >= 4) {
      novas.push({ x: cx, y: cy, col });
    }

    const style = BALL_STYLES[col % BALL_STYLES.length];
    spawnBurst(cx, cy, style.hi, 22, combo > 1 ? 1.25 : 1);
    spawnRing(cx, cy, style.hi, 82 * S * launcher.blastMul);
    shake = Math.min(14, 5 + combo * 3);

    const dmg = Math.round((grp.length * 10 * combo + (hitNova ? 22 : 0)) * launcher.blastMul);
    shield = Math.max(0, shield - dmg);
    score += dmg * 35;

    spawnPopup(
      cx,
      cy - 14,
      combo > 1 ? `🔥 ${combo}x COMBO! -${dmg}%` : `💥 -${dmg}%`,
      combo > 1 ? '#ffe066' : '#ffffff',
      combo > 1
    );

    orbs.forEach((o, idx) => {
      if (rem.has(idx)) return;
      const d = Math.hypot(o.x - cx, o.y - cy);
      if (d < 105 * S && d > 1) {
        const f = ((105 * S - d) / (105 * S)) * 190;
        o.vx += ((o.x - cx) / d) * f;
        o.vy += ((o.y - cy) / d) * f;
        o.jelly = 0.8;
      }
    });
  });

  orbs = orbs.filter((_, i) => !rem.has(i));

  if (brokeKey && wards.length > 0) {
    const w = wards.pop();
    sfx.playExplosion();
    const c = corePos();
    spawnBurst(c.x + Math.cos(w.a) * w.curR, c.y + Math.sin(w.a) * w.curR, '#85f2ff', 28, 1.3);
    spawnPopup(c.x, c.y - 52, '🗝️ KEY BROKE GUARD ARM!', '#85f2ff', true);
  }

  novas.forEach((n) => {
    orbs.push({
      x: n.x,
      y: n.y,
      vx: 0,
      vy: 0,
      col: n.col,
      nova: true,
      wild: false,
      hp: 1,
      jelly: 1.0
    });
    spawnPopup(n.x, n.y, '☀️ SOLAR BOMB!', '#ffe066');
  });

  syncHud();

  if (shield <= 0 || orbs.length === 0) {
    triggerVictory();
  } else {
    resolveT = 0.34;
  }
}

function triggerVictory() {
  won = true;
  shield = 0;
  winTimer = 0.01;
  const stars = moves >= 6 ? 3 : moves >= 3 ? 2 : 1;
  const coinReward = 40 + stars * 25;
  coins += coinReward;
  score += moves * 300;
  syncHud();

  sfx.playVictory();
  const c = corePos();
  spawnBurst(c.x, c.y, '#ffd84d', 55, 1.5);
  spawnRing(c.x, c.y, '#ffffff', 195);
  shake = 15;

  for (let k = 0; k < 5; k++) {
    fireworks.push({
      delay: 0.2 + k * 0.22,
      x: W * (0.2 + Math.random() * 0.6),
      y: H * (0.18 + Math.random() * 0.28),
      col: BALL_STYLES[k % BALL_STYLES.length].hi
    });
  }

  setTimeout(() => {
    winStars.textContent = '★ '.repeat(stars).trim() + (stars < 3 ? ' ' + '☆ '.repeat(3 - stars).trim() : '');
    winHeading.textContent = `LEVEL ${level} CLEAR!`;
    winSub.textContent = `${WORLDS[worldIdx].name} • +${coinReward} Coins`;
    winScoreVal.textContent = score.toLocaleString();
    winModal.classList.remove('is-hidden');
  }, 1150);
}

// --- Pointer / Thumb Aiming ---
function ptFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (won || shot || moves <= 0) return;
  const p = ptFromEvent(e);
  const s = slingPos();

  // Tap next-ball preview beside launcher to swap!
  if (Math.hypot(p.x - (s.x + 48 * S), p.y - (s.y + 10)) < 24 * S) {
    swapColors();
    return;
  }

  canvas.setPointerCapture(e.pointerId);
  dragging = true;
  updateAim(p);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  updateAim(ptFromEvent(e));
});

function updateAim(p) {
  const s = slingPos();
  const launcher = LAUNCHERS[launcherIdx];
  let dx = s.x - p.x;
  let dy = s.y - p.y;

  // Support both pull-back AND direct aim-above-launcher gestures
  if (p.y < s.y - 24) {
    dx = (p.x - s.x) * 0.56;
    dy = (p.y - s.y) * 0.56;
  }

  const len = Math.hypot(dx, dy);
  const maxP = 84;
  if (len > maxP) {
    dx = (dx / len) * maxP;
    dy = (dy / len) * maxP;
  }
  if (dy > -18) dy = -18;
  aimVel = { x: dx * launcher.speed * S, y: dy * launcher.speed * S };
}

canvas.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (Math.hypot(aimVel.x, aimVel.y) < 65 * S) return;

  const s = slingPos();
  const launcher = LAUNCHERS[launcherIdx];
  shot = {
    x: s.x,
    y: s.y,
    vx: aimVel.x,
    vy: aimVel.y,
    col: curCol,
    wild: wildActive,
    phase: phaseActive,
    age: 0,
    trail: []
  };

  wildActive = false;
  moves--;
  combo = 0;
  recoil = 10;
  curCol = nxtCol;
  pickSmartColors(false);
  sfx.playLaunch(launcher.blastMul > 1.15);
  spawnBurst(s.x, s.y - 14, '#ffe082', 8, 0.65);
  syncHud();
});

canvas.addEventListener('pointercancel', () => {
  dragging = false;
});

// --- Tray & Header Button Wiring ---
function swapColors() {
  if (won || shot) return;
  const t = curCol;
  curCol = nxtCol;
  nxtCol = t;
  sfx.unlock();
  sfx.playSwap();
}

btnStageCycle.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  initLevel(level + 1);
});

btnAudio.addEventListener('click', () => {
  const on = sfx.toggle();
  uiAudioIcon.textContent = on ? '🔊' : '🔇';
});

btnLauncher.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  launcherIdx = (launcherIdx + 1) % LAUNCHERS.length;
  syncHud();
  const l = LAUNCHERS[launcherIdx];
  spawnPopup(W / 2, slingPos().y - 54, `${l.icon} ${l.name} Equipped!`, '#ffe066', true);
});

btnSlow.addEventListener('click', () => {
  sfx.unlock();
  if (won) return;
  if (boosters.slow <= 0) boosters.slow = 1;
  if (slowTimer <= 0) {
    boosters.slow--;
    slowTimer = 7.5;
    sfx.playBooster();
    syncHud();
    spawnPopup(W / 2, corePos().y + 70, '❄️ ARMS FROZEN -80%!', '#85f2ff', true);
  }
});

btnPhase.addEventListener('click', () => {
  sfx.unlock();
  if (won) return;
  if (boosters.phase <= 0) boosters.phase = 1;
  if (!phaseActive) {
    boosters.phase--;
    phaseActive = true;
    sfx.playBooster();
    syncHud();
    spawnPopup(W / 2, corePos().y + 70, '⚡ PIERCE SHOT ARMED!', '#ffe066', true);
  }
});

btnWild.addEventListener('click', () => {
  sfx.unlock();
  if (won) return;
  if (boosters.wild <= 0) boosters.wild = 1;
  if (!wildActive) {
    boosters.wild--;
    wildActive = true;
    sfx.playBooster();
    syncHud();
    spawnPopup(W / 2, corePos().y + 70, '🌈 RAINBOW BALL LOADED!', '#ffb3ff', true);
  }
});

btnSwap.addEventListener('click', swapColors);

btnNextLevel.addEventListener('click', () => {
  sfx.unlock();
  initLevel(level + 1);
});

// ============================================================================
// CARTOON-3D RENDERING HELPERS (Modeled after Candy Crush & Block Blast!)
// ============================================================================
function drawCartoon3DBall(x, y, r, o, now, sx = 1, sy = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);

  // 1. Grounded Dark Contact Drop-Shadow (gives instant 3D weight!)
  ctx.fillStyle = 'rgba(2, 10, 28, 0.46)';
  ctx.beginPath();
  ctx.ellipse(1.5, 3.2, r * sx * 0.96, r * sy * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  if (o.wild) {
    // Cartoon-3D Rainbow Color-Bomb Ball
    const hue = (now * 0.22) % 360;
    const g = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.08, 0, 0, r);
    g.addColorStop(0, '#fff2b2');
    g.addColorStop(0.48, `hsl(${hue}, 90%, 52%)`);
    g.addColorStop(0.86, `hsl(${(hue + 110) % 360}, 88%, 32%)`);
    g.addColorStop(1, '#1a0633');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#240842';
    ctx.stroke();
  } else if (o.nova) {
    // Cartoon-3D Golden Sun-Bomb
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fff7b8');
    g.addColorStop(0.5, '#ff9d00');
    g.addColorStop(0.9, '#9e3800');
    g.addColorStop(1, '#4f1800');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff099';
    ctx.stroke();
  } else {
    const st = BALL_STYLES[o.col % BALL_STYLES.length];

    // 2. Rich Deep Cartoon-3D Body Gradient (Dark bevel bottom -> Saturated Mid -> Crisp Upper-Left)
    const g = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, r * 0.08, r * 1.05);
    g.addColorStop(0, st.hi);
    g.addColorStop(0.46, st.mid);
    g.addColorStop(0.84, st.dark);
    g.addColorStop(1, st.stroke);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 3. Molded 3D Toy Candy Seam / Ridge Detail (like Candy Crush Lollipop & Lozenge!)
    if (st.mold === 'seam') {
      ctx.strokeStyle = 'rgba(0, 18, 60, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.92, r * 0.32, -0.12, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else if (st.mold === 'ring') {
      ctx.strokeStyle = 'rgba(90, 28, 0, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.mold === 'cushion') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
    }

    // 4. Dark Cartoon Outer Contour Bevel (keeps balls crisp & solid, NEVER washed out!)
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = st.stroke;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Crisp Cartoon-3D Curved Gloss Highlight at Top-Left
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.3, r * 0.16, -0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-r * 0.1, -r * 0.55, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Frost 2-Hit Shell or Key Emblem
  if (o.hp > 1) {
    ctx.strokeStyle = '#bdf2ff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (o.isKey) {
    ctx.fillStyle = '#fff5cc';
    ctx.font = `900 ${Math.round(r * 0.95)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🗝', 0, 1);
  }

  ctx.restore();
}

function drawCartoonLauncher(s, aimAngle, pullX, pullY, now) {
  const l = LAUNCHERS[launcherIdx];
  const oR = orbR();

  if (l.use3D) {
    // 3D Dragonmaw Cannon is rendered by ThreeTouchLayer; draw loaded ball in its jaws!
    if (!shot && !won && moves > 0) {
      ctx.save();
      ctx.translate(s.x, s.y + 4 + recoil);
      ctx.rotate(aimAngle);
      drawCartoon3DBall(0, -14 * S, oR * 0.94, { col: curCol, wild: wildActive }, now);
      ctx.restore();
    }
    return;
  }

  if (l.id === 'sling') {
    // 1. Royal Wood & Gold Cartoon-3D Slingshot
    ctx.save();
    ctx.translate(s.x, s.y);
    // Back Fork Shadow & Carved Chestnut Wood
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3d1c05';
    ctx.lineWidth = 13 * S;
    ctx.beginPath();
    ctx.moveTo(0, 28 * S);
    ctx.lineTo(0, 6 * S);
    ctx.moveTo(-22 * S, -8 * S);
    ctx.quadraticCurveTo(0, 12 * S, 22 * S, -8 * S);
    ctx.stroke();

    ctx.strokeStyle = '#9c4f1a';
    ctx.lineWidth = 9 * S;
    ctx.stroke();

    // Gold Fork Caps
    [-22 * S, 22 * S].forEach((px) => {
      ctx.fillStyle = '#ffb703';
      ctx.strokeStyle = '#5c3300';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, -9 * S, 6.5 * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    // Elastic Sling Bands + Ball
    const bx = dragging ? pullX : s.x;
    const by = dragging ? pullY : s.y - 4 * S;
    ctx.strokeStyle = '#592808';
    ctx.lineWidth = 4.5 * S;
    ctx.beginPath();
    ctx.moveTo(s.x - 22 * S, s.y - 9 * S);
    ctx.lineTo(bx, by);
    ctx.lineTo(s.x + 22 * S, s.y - 9 * S);
    ctx.stroke();

    if (!shot && !won && moves > 0) {
      drawCartoon3DBall(bx, by, oR, { col: curCol, wild: wildActive }, now);
    }
  } else if (l.id === 'crossbow') {
    // 2. Twin-Gear Brass Cartoon-3D Crossbow
    ctx.save();
    ctx.translate(s.x, s.y + recoil * 0.7);
    ctx.rotate(aimAngle);

    // Spinning side gears
    [-26 * S, 26 * S].forEach((gx, idx) => {
      ctx.save();
      ctx.translate(gx, 4 * S);
      ctx.rotate((idx === 0 ? 1 : -1) * gearSpin);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#5c3000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5 * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Bow limbs & stock
    ctx.strokeStyle = '#4a2500';
    ctx.lineWidth = 11 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30 * S, 4 * S);
    ctx.quadraticCurveTo(0, -14 * S, 30 * S, 4 * S);
    ctx.moveTo(0, -12 * S);
    ctx.lineTo(0, 26 * S);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 6.5 * S;
    ctx.stroke();

    // Glowing bowstring
    const pullOff = dragging ? 14 * S : 2 * S;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-29 * S, 4 * S);
    ctx.lineTo(0, pullOff);
    ctx.lineTo(29 * S, 4 * S);
    ctx.stroke();

    if (!shot && !won && moves > 0) {
      drawCartoon3DBall(0, pullOff - 6 * S, oR, { col: curCol, wild: wildActive }, now);
    }
    ctx.restore();
  } else {
    // 4. Arcane Cobalt & Gold Mortar Cannon
    ctx.save();
    ctx.translate(s.x, s.y + 6 * S + recoil);
    ctx.rotate(aimAngle);

    // Cannon Barrel
    const bg = ctx.createLinearGradient(-18 * S, 0, 18 * S, 0);
    bg.addColorStop(0, '#0f367a');
    bg.addColorStop(0.45, '#2b7fff');
    bg.addColorStop(1, '#08204d');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#041230';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-17 * S, -24 * S, 34 * S, 42 * S, 10 * S);
    ctx.fill();
    ctx.stroke();

    // Gold Muzzle Rim
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(-20 * S, -26 * S, 40 * S, 8 * S, 4 * S);
    ctx.fill();
    ctx.stroke();

    if (!shot && !won && moves > 0) {
      drawCartoon3DBall(0, -24 * S, oR * 0.92, { col: curCol, wild: wildActive }, now);
    }
    ctx.restore();
  }
}

// ============================================================================
// MAIN PHYSICS & RENDER LOOP
// ============================================================================
initLevel(1);
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  if (hitStop > 0) {
    hitStop -= dt;
  } else {
    gearSpin += dt * 2.2;
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 38);
    if (slowTimer > 0) {
      slowTimer = Math.max(0, slowTimer - dt);
      if (slowTimer === 0) syncHud();
    }
    if (won) winTimer += dt;

    for (let i = fireworks.length - 1; i >= 0; i--) {
      fireworks[i].delay -= dt;
      if (fireworks[i].delay <= 0) {
        const fw = fireworks[i];
        spawnBurst(fw.x, fw.y, fw.col, 30, 1.35);
        spawnRing(fw.x, fw.y, fw.col, 78);
        sfx.playCombo(3 + (i % 4));
        fireworks.splice(i, 1);
      }
    }

    const c = corePos();
    const cR = coreR();
    const oR = orbR();
    const GM = 235000 * S * S;

    // Dynamic Expanding Guard Orbits (strictly outside widest multi-layer ball ring!)
    const outerEdge = getOutermostOrbEdge();
    const spdMul = slowTimer > 0 ? 0.2 : 1.0;
    wards.forEach((w) => {
      w.a += w.spd * spdMul * dt;
      const targetR = outerEdge + (13 + w.ringIdx * 16) * S;
      const minSafeR = outerEdge + (7.5 + w.ringIdx * 15) * S;
      w.curR = Math.max(minSafeR, w.curR + (targetR - w.curR) * Math.min(1, dt * 10));
    });

    if (shot) {
      shot.age += dt;
      const dx = c.x - shot.x;
      const dy = c.y - shot.y;
      const d2 = Math.max(900, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      shot.vx += (dx / d) * (GM / d2) * dt;
      shot.vy += (dy / d) * (GM / d2) * dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.trail.push({ x: shot.x, y: shot.y });
      if (shot.trail.length > 14) shot.trail.shift();

      if (!shot.phase) {
        const wn = checkWardHit(shot.x, shot.y, oR);
        if (wn) {
          const dot = shot.vx * wn.nx + shot.vy * wn.ny;
          shot.vx -= 1.86 * dot * wn.nx;
          shot.vy -= 1.86 * dot * wn.ny;
          shot.x += wn.nx * 5;
          shot.y += wn.ny * 5;
          sfx.playBounce();
          spawnBurst(shot.x, shot.y, WORLDS[worldIdx].bumperHi, 6, 0.55);
        }
      }

      let cap = d <= cR + oR + 2;
      let hitCol = shot.col;
      if (!cap) {
        for (const o of orbs) {
          if (Math.hypot(o.x - shot.x, o.y - shot.y) <= oR * 2.02) {
            cap = true;
            o.vx += shot.vx * 0.22;
            o.vy += shot.vy * 0.22;
            o.jelly = 0.75;
            if (shot.wild || o.nova) hitCol = o.col;
            break;
          }
        }
      }

      if (cap) {
        phaseActive = false;
        syncHud();
        orbs.push({
          x: shot.x,
          y: shot.y,
          vx: shot.vx * 0.12,
          vy: shot.vy * 0.12,
          col: hitCol,
          wild: shot.wild,
          nova: false,
          hp: 1,
          jelly: 1.0
        });
        shot = null;
        resolveT = 0.08;
      } else if (shot.age > 4.4 || shot.x < -70 || shot.x > W + 70 || shot.y < -90 || shot.y > H + 70) {
        phaseActive = false;
        syncHud();
        shot = null;
        if (moves <= 0 && shield > 0) resolveMatches();
      }
    }

    // Multi-Layer Spherical Gravity + 4-Pass Rigid Packing
    for (const o of orbs) {
      const dx = c.x - o.x;
      const dy = c.y - o.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      o.vx += (dx / d) * 520 * S * dt;
      o.vy += (dy / d) * 520 * S * dt;
      o.vx *= 0.88;
      o.vy *= 0.88;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.jelly > 0) o.jelly = Math.max(0, o.jelly - dt * 3.4);
    }

    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < orbs.length; i++) {
        for (let j = i + 1; j < orbs.length; j++) {
          const a = orbs[i];
          const b = orbs[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.max(0.1, Math.hypot(dx, dy));
          const minD = oR * 2.02;
          if (d < minD) {
            const push = (minD - d) * 0.5;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
        const o = orbs[i];
        const rdx = o.x - c.x;
        const rdy = o.y - c.y;
        const rd = Math.max(1, Math.hypot(rdx, rdy));
        if (rd < cR + oR) {
          o.x = c.x + (rdx / rd) * (cR + oR);
          o.y = c.y + (rdy / rd) * (cR + oR);
        }
      }
    }

    if (resolveT > 0) {
      resolveT -= dt;
      if (resolveT <= 0) resolveMatches();
    }

    particles.forEach((p) => {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.9;
    });
    particles = particles.filter((p) => p.life > 0);
    rings.forEach((r) => {
      r.r += (r.maxR - r.r) * 8.5 * dt;
      r.life -= dt * 2.1;
    });
    rings = rings.filter((r) => r.life > 0);
    popups.forEach((p) => {
      p.y -= 28 * dt;
      p.life -= dt;
    });
    popups = popups.filter((p) => p.life > 0);
  }

  // --- Render Frame ---
  const c = corePos();
  const s = slingPos();
  const cR = coreR();
  const oR = orbR();
  const launcher = LAUNCHERS[launcherIdx];
  const world = WORLDS[worldIdx];
  const GM = 235000 * S * S;

  let aimAngle = 0;
  if (dragging && !shot && !won) {
    aimAngle = Math.atan2(aimVel.x, -aimVel.y) * 0.58;
  }

  // Render Layer 2: Three.js 3D Boss Core & 3D Dragonmaw Cannon
  threeLayer.render({
    dt,
    elapsed,
    coreX: c.x,
    coreY: c.y,
    coreRadius: cR,
    won,
    slingX: s.x,
    slingY: s.y,
    show3DCannon: launcher.use3D,
    aimAngle,
    recoil,
    scaleFactor: S
  });

  // Render Layer 3: Crisp Cartoon-3D Gameplay Canvas
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // Soft Playfield Ring Backdrop behind Core (gives Candy-Crush board readability!)
  const boardGrad = ctx.createRadialGradient(c.x, c.y, cR * 0.5, c.x, c.y, dangerR() + 14);
  boardGrad.addColorStop(0, 'rgba(7, 18, 42, 0.52)');
  boardGrad.addColorStop(0.82, 'rgba(7, 18, 42, 0.34)');
  boardGrad.addColorStop(1, 'rgba(7, 18, 42, 0)');
  ctx.fillStyle = boardGrad;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR() + 14, 0, Math.PI * 2);
  ctx.fill();

  // Outer Overload Ring
  const nearOverload = getOutermostOrbEdge() > dangerR() * 0.85;
  ctx.strokeStyle = nearOverload ? 'rgba(255, 75, 100, 0.65)' : 'rgba(255, 255, 255, 0.14)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = nearOverload ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR(), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Golden Core Rim Frame around the 3D Boss Sculpture
  if (!won) {
    ctx.strokeStyle = 'rgba(255, 208, 88, 0.55)';
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.arc(c.x, c.y, cR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cartoon-3D Beveled Expanding Guard Bumpers
  if (!won) {
    wards.forEach((w) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, w.curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = phaseActive ? 0.35 : 1;
      ctx.lineCap = 'round';
      // Dark outer cartoon outline
      ctx.strokeStyle = world.bumperStroke;
      ctx.lineWidth = 11 * S;
      ctx.beginPath();
      ctx.arc(c.x, c.y, w.curR, w.a - w.arc, w.a + w.arc);
      ctx.stroke();
      // Rich midtone body
      ctx.strokeStyle = world.bumperMid;
      ctx.lineWidth = 7 * S;
      ctx.stroke();
      // Crisp top gloss highlight
      ctx.strokeStyle = world.bumperHi;
      ctx.lineWidth = 2.6 * S;
      ctx.stroke();
      ctx.restore();
    });
  }

  // Settled Multi-Layer Cartoon-3D Balls
  for (const o of orbs) {
    const wave = o.jelly > 0 ? Math.sin(o.jelly * 18) * o.jelly * 0.22 : 0;
    drawCartoon3DBall(o.x, o.y, oR, o, now, 1 + wave, 1 - wave * 0.85, 0);
  }

  // Curved Orbital Trajectory Dots
  let pullX = s.x;
  let pullY = s.y;
  if (dragging && !shot && !won) {
    pullX = s.x - (aimVel.x / (launcher.speed * S)) * 0.36;
    pullY = s.y - (aimVel.y / (launcher.speed * S)) * 0.36;

    let px = s.x;
    let py = s.y;
    let vx = aimVel.x;
    let vy = aimVel.y;
    const st = BALL_STYLES[curCol % BALL_STYLES.length];

    for (let i = 0; i < launcher.aimSteps; i++) {
      const dx = c.x - px;
      const dy = c.y - py;
      const d2 = Math.max(900, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      vx += (dx / d) * (GM / d2) * 0.015;
      vy += (dy / d) * (GM / d2) * 0.015;
      px += vx * 0.015;
      py += vy * 0.015;

      const blocked = checkWardHit(px, py, oR * 0.72);
      if (i % 2 === 0) {
        const dotR = blocked ? 5.5 * S : (4.4 - (i / launcher.aimSteps) * 2.1) * S;
        ctx.globalAlpha = (1 - i / launcher.aimSteps) * 0.95;
        ctx.fillStyle = blocked ? '#ff3b5c' : '#ffffff';
        ctx.strokeStyle = blocked ? '#590012' : st.stroke;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (blocked || d < cR + oR || orbs.some((o) => Math.hypot(o.x - px, o.y - py) < oR * 1.92)) {
        break;
      }
    }
    ctx.globalAlpha = 1;
  }

  // Equipped Launcher + Next Ball Bubble
  drawCartoonLauncher(s, aimAngle, pullX, pullY, now);

  if (!won && moves > 0) {
    ctx.fillStyle = 'rgba(8, 22, 52, 0.75)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(s.x + 48 * S, s.y + 10, 14 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCartoon3DBall(s.x + 48 * S, s.y + 10, 8.8 * S, { col: nxtCol }, now);
  }

  // Active Flying Ball with Flight Stretch
  if (shot) {
    const st = BALL_STYLES[shot.col % BALL_STYLES.length];
    shot.trail.forEach((t, i) => {
      ctx.fillStyle = shot.wild ? '#fff099' : st.hi;
      ctx.globalAlpha = (i / shot.trail.length) * 0.38;
      ctx.beginPath();
      ctx.arc(t.x, t.y, oR * (i / shot.trail.length) * 0.85, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const flightAng = Math.atan2(shot.vy, shot.vx) + Math.PI / 2;
    drawCartoon3DBall(shot.x, shot.y, oR, shot, now, 0.9, 1.13, flightAng);
  }

  // Shockwaves & Particles
  rings.forEach((r) => {
    ctx.strokeStyle = r.c;
    ctx.globalAlpha = Math.max(0, r.life);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  particles.forEach((p) => {
    ctx.fillStyle = p.c;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Outlined Cartoon Floating Combo Text
  popups.forEach((p) => {
    ctx.font = p.big
      ? `900 ${Math.round(17 * S)}px 'Fredoka', system-ui, sans-serif`
      : `800 ${Math.round(14 * S)}px 'Nunito', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 16, 38, 0.92)';
    ctx.strokeText(p.txt, p.x, p.y);
    ctx.fillStyle = p.col;
    ctx.fillText(p.txt, p.x, p.y);
  });
  ctx.globalAlpha = 1;

  ctx.restore();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
