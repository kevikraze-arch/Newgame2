import './style.css';
import { ThreeTouchLayer } from './engine/threeTouchLayer.js';
import { sfx } from './audio/synth.js';

// --- DOM Elements ---
const shell = document.getElementById('game-shell');
const bgLayer = document.getElementById('bg-layer');
const feverAura = document.getElementById('fever-aura');
const threeContainer = document.getElementById('three-layer');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const uiMoves = document.getElementById('ui-moves');
const uiStageLabel = document.getElementById('ui-stage-label');
const uiShieldFill = document.getElementById('ui-shield-fill');
const uiShieldText = document.getElementById('ui-shield-text');
const uiCoins = document.getElementById('ui-coins');
const uiAudioIcon = document.getElementById('ui-audio-icon');
const uiHearts = document.getElementById('ui-hearts');
const uiStreak = document.getElementById('ui-streak');
const uiDropTimer = document.getElementById('ui-drop-timer');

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

// --- Rich Cartoon-3D Candy/Toy Ball Palette ---
const BALL_STYLES = [
  { name: 'Royal Blue', hi: '#47a3ff', mid: '#0d6efd', dark: '#042c7a', stroke: '#021745', mold: 'seam' },
  { name: 'Candy Green', hi: '#5ce346', mid: '#1fa828', dark: '#094d0e', stroke: '#042907', mold: 'cushion' },
  { name: 'Cherry Red', hi: '#ff5e6c', mid: '#dc1c2c', dark: '#690610', stroke: '#3d0207', mold: 'dimple' },
  { name: 'Tangerine', hi: '#ffb038', mid: '#f06d00', dark: '#823000', stroke: '#4a1900', mold: 'ring' },
  { name: 'Grape Berry', hi: '#d975ff', mid: '#9917e6', dark: '#470473', stroke: '#270142', mold: 'seam' }
];

const WORLDS = [
  { name: 'SKY CITADEL', bg: './backgrounds/bg_sky_citadel.jpg', bumperHi: '#85f2ff', bumperMid: '#15b2d3', bumperStroke: '#05445e' },
  { name: 'CORAL LAGOON', bg: './backgrounds/bg_coral_kingdom.jpg', bumperHi: '#ffe680', bumperMid: '#f59e0b', bumperStroke: '#693600' },
  { name: 'SAKURA SHRINE', bg: './backgrounds/bg_sakura_shrine.jpg', bumperHi: '#ffc2dc', bumperMid: '#ec4899', bumperStroke: '#660d39' },
  { name: 'DRAGON TREASURY', bg: './backgrounds/bg_dragon_treasury.jpg', bumperHi: '#9effc2', bumperMid: '#10b981', bumperStroke: '#064e3b' }
];

WORLDS.forEach((w) => {
  const img = new Image();
  img.src = w.bg;
});

// --- Meaningful RPG Launchers (Speed, Power, Sight & Layer-Smash Perks!) ---
const LAUNCHERS = [
  {
    id: 'sling',
    icon: '🏹',
    name: 'Slingshot',
    perk: 'Speed 1.0x • Tight Gravity Curves',
    speed: 4.55,
    aimSteps: 64,
    powerMul: 1.0,
    smashLayers: 0,
    chillOnHit: false,
    use3D: false
  },
  {
    id: 'crossbow',
    icon: '⚙️',
    name: 'Crossbow',
    perk: 'Speed 1.32x • Long Bank-Shot Sight!',
    speed: 5.85,
    aimSteps: 105,
    powerMul: 1.15,
    smashLayers: 0,
    chillOnHit: false,
    use3D: false
  },
  {
    id: 'mortar',
    icon: '🔮',
    name: 'Frost Mortar',
    perk: 'Power 1.3x • Blasts Slow Guards 2s!',
    speed: 5.05,
    aimSteps: 74,
    powerMul: 1.3,
    smashLayers: 0,
    chillOnHit: true,
    use3D: false
  },
  {
    id: 'dragon3d',
    icon: '🐉',
    name: 'Super Dragon',
    perk: 'Power 1.45x • SMASHES 1 OUTER LAYER!',
    speed: 5.45,
    aimSteps: 82,
    powerMul: 1.45,
    smashLayers: 1,
    chillOnHit: false,
    use3D: true
  }
];

const threeLayer = new ThreeTouchLayer(threeContainer);

let W = 390;
let H = 760;
let S = 1;

function resizeViewport() {
  const rect = shell.getBoundingClientRect();
  W = Math.max(300, rect.width);
  H = Math.max(520, rect.height);
  S = Math.min(1.14, Math.max(0.84, Math.min(W / 390, H / 750)));

  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  threeLayer.resize(W, H);
}
resizeViewport();
window.addEventListener('resize', resizeViewport);

// --- Core Layout Coordinates (Balls +11% larger for chunky mobile feel!) ---
const corePos = () => ({ x: W / 2, y: H * 0.4 });
const slingPos = () => ({ x: W / 2, y: H - 134 });
const coreR = () => 35 * S;
const orbR = () => 14.1 * S; // +10% larger Cartoon-3D balls!
const dangerR = () => Math.min((slingPos().y - corePos().y) - 52 * S, 148 * S);

// --- Game State ---
let level = 1;
let worldIdx = 0;
let launcherIdx = 0;
let coins = 250;
let score = 0;
let moves = 16;
let lives = 3;
let shield = 100;
let streak = 0;
let shotScoredMatch = false;

let orbs = [];
let fallingOrbs = [];
let wards = [];
let paddles = [];
let floatDeflectors = [];
let lightningArcs = [];
let shot = null;

let curCol = 0;
let nxtCol = 1;
let dragging = false;
let aimVel = { x: 0, y: 0 };
let combo = 0;
let resolveT = 0;
let won = false;
let lost = false;
let winTimer = 0;
let shotsUntilDrop = 3;
let overloadTimer = 0;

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
let screenFlash = { color: '#ffffff', alpha: 0 };

function triggerFlash(color = '#ffffff', alpha = 0.45) {
  screenFlash = { color, alpha };
}

function spawnBurst(x, y, col, count = 18, spdMul = 1) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (55 + Math.random() * 190) * spdMul;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 25,
      g: 145,
      r: 3.2 + Math.random() * 4.6,
      c: i % 4 === 0 ? '#fff7d6' : col,
      life: 1
    });
  }
}

function spawnRing(x, y, col, maxR = 85) {
  rings.push({ x, y, r: 10, maxR, c: col, life: 1 });
}

function spawnPopup(x, y, txt, col = '#ffe066', big = false) {
  popups.push({ x, y, txt, col, big, life: 1.35 });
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

/**
 * 100+ Level Skill & Spectacle Generator (Always Fair: >=42% Open Gap Guarantee!)
 */
function buildLevelSpec(lvl) {
  const wIdx = (lvl - 1) % WORLDS.length;
  const cycle = (lvl - 1) % 5; // Sawtooth 5-level pacing
  const isPinata = cycle === 4;
  const colorCount = lvl >= 4 ? 5 : 4;
  const layers = lvl === 1 ? 2 : Math.min(3, 2 + Math.floor(lvl / 3));
  const orbCount = lvl === 1 ? 15 : isPinata ? 23 : Math.min(25, 14 + lvl * 2);
  const maxMoves = isPinata ? 18 : 16 + Math.min(6, Math.floor(lvl / 3));

  // Orbiting settled ball cluster from Level 3+!
  const clusterSpin = lvl >= 3 ? (lvl % 2 === 0 ? -1 : 1) * Math.min(0.42, 0.18 + lvl * 0.03) : 0;

  // Moving Side Pong Bats from Level 2+!
  const hasPaddles = lvl >= 2 && !isPinata;

  // Floating mid-field deflector pegs on trick levels (Lv 4, 6, 8...)
  const hasFloatPegs = lvl >= 4 && lvl % 2 === 0;

  // Sky-drop falling reinforcement balls from Level 2+
  const dropEvery = lvl === 1 ? 4 : Math.max(2, 4 - Math.floor(lvl / 4));
  const dropCount = lvl >= 5 ? 2 : 1;

  // Guard Arms: scales speed & count smoothly, capped at <=58% circle coverage so NEVER impossible!
  const baseSpd = Math.min(1.62, 0.88 + lvl * 0.065);
  const wardDefs = [];

  if (lvl === 1 || isPinata) {
    wardDefs.push({ ringIdx: 0, arc: isPinata ? 0.28 : 0.42, spd: baseSpd, a: 1.57 });
  } else if (lvl === 2) {
    // Bank-shot showcase: bottom guard encourages banking off the side Pong Bats!
    wardDefs.push({ ringIdx: 0, arc: 0.56, spd: baseSpd * 0.55, a: 1.57 });
  } else if (lvl === 3 || cycle === 1) {
    wardDefs.push({ ringIdx: 0, arc: 0.38, spd: baseSpd, a: 0.7 });
    wardDefs.push({ ringIdx: 0, arc: 0.38, spd: baseSpd, a: 3.84 });
  } else {
    // Counter-rotating inner & outer guard rings -> rhythmic alignment windows!
    wardDefs.push({ ringIdx: 0, arc: 0.38, spd: baseSpd, a: 0.9 });
    wardDefs.push({ ringIdx: 0, arc: 0.34, spd: baseSpd, a: 4.04 });
    wardDefs.push({ ringIdx: 1, arc: 0.35, spd: -baseSpd * 0.82, a: 2.3 });
  }

  return {
    lvl,
    wIdx,
    colorCount,
    layers,
    orbCount,
    maxMoves,
    isPinata,
    clusterSpin,
    hasPaddles,
    hasFloatPegs,
    dropEvery,
    dropCount,
    wardDefs,
    hasKey: lvl >= 3 && wardDefs.length > 1,
    iceCount: lvl >= 4 && !isPinata ? Math.min(4, Math.floor(lvl / 2)) : 0
  };
}

let spec = buildLevelSpec(1);

function syncHud() {
  uiMoves.textContent = `${moves}`;
  const world = WORLDS[worldIdx];
  uiStageLabel.textContent = spec.isPinata
    ? `LV ${level} • PINATA FEVER! ▸`
    : `LV ${level} • ${world.name} ▸`;
  uiShieldFill.style.width = `${Math.max(0, shield)}%`;
  uiShieldText.textContent = shield <= 0 ? 'SHATTERED!' : `BOSS ${Math.round(shield)}%`;
  uiCoins.textContent = `${coins}`;

  uiHearts.textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));

  const isFever = streak >= 3;
  sfx.feverActive = isFever;
  feverAura.classList.toggle('is-active', isFever);
  uiStreak.classList.toggle('is-fever', isFever);
  uiStreak.textContent = isFever ? `🔥 FEVER x${streak}!` : `STREAK x${streak}`;
  uiDropTimer.textContent = `☄️ DROP: ${shotsUntilDrop}`;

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

  bgLayer.style.backgroundImage = `url('${WORLDS[worldIdx].bg}')`;
  threeLayer.setWorld(worldIdx);
  winModal.classList.add('is-hidden');

  particles = [];
  rings = [];
  popups = [];
  fireworks = [];
  lightningArcs = [];
  fallingOrbs = [];
  shake = 0;
  hitStop = 0;
  moves = spec.maxMoves;
  lives = 3;
  shield = 100;
  streak = 0;
  orbs = [];
  shot = null;
  dragging = false;
  combo = 0;
  resolveT = 0;
  won = false;
  lost = false;
  winTimer = 0;
  shotsUntilDrop = spec.dropEvery;
  overloadTimer = 0;
  slowTimer = 0;
  phaseActive = false;
  wildActive = false;

  const c = corePos();
  const cR = coreR();
  const oR = orbR();

  // Seed Multi-Layer Cartoon-3D Balls + Special Event Orbs (Jackpot Star, Lightning, Key)!
  let placed = 0;
  let col = Math.floor(Math.random() * spec.colorCount);
  for (let layer = 0; layer < spec.layers && placed < spec.orbCount; layer++) {
    const ringR = cR + oR + layer * (oR * 1.84);
    const cap = layer === 0 ? 10 : 9;
    for (let i = 0; i < cap && placed < spec.orbCount; i++) {
      if (layer > 0 && i % 3 === 2) continue;
      if (placed % 2 === 0) col = (col + 1 + Math.floor(Math.random() * 2)) % spec.colorCount;
      const a = (i / cap) * Math.PI * 2 + layer * 0.28;

      const isJackpot = placed === 3 || (spec.isPinata && placed % 5 === 0);
      const isLightning = !isJackpot && lvl >= 2 && placed === spec.orbCount - 4;
      const isKey = !isJackpot && !isLightning && spec.hasKey && placed === spec.orbCount - 2;
      const hp = !isJackpot && !isLightning && !isKey && placed < spec.iceCount ? 2 : 1;

      orbs.push({
        x: c.x + Math.cos(a) * ringR,
        y: c.y + Math.sin(a) * ringR,
        vx: 0,
        vy: 0,
        col,
        nova: false,
        jackpot: isJackpot,
        lightning: isLightning,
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
    curR: outer + (14 + w.ringIdx * 17) * S
  }));

  // Side Moving Pong Bats
  paddles = [];
  if (spec.hasPaddles) {
    paddles.push(
      { side: -1, x: 18 * S, y: c.y, w: 13 * S, h: 78 * S, phase: 0, spd: 1.55 },
      { side: 1, x: W - 18 * S, y: c.y, w: 13 * S, h: 78 * S, phase: Math.PI, spd: 1.55 }
    );
  }

  // Floating Mid-Field Deflector Guards
  floatDeflectors = [];
  if (spec.hasFloatPegs) {
    floatDeflectors.push(
      { x: W * 0.27, baseX: W * 0.27, y: H * 0.62, r: 16 * S, phase: 0 },
      { x: W * 0.73, baseX: W * 0.73, y: H * 0.62, r: 16 * S, phase: Math.PI }
    );
  }

  pickSmartColors(true);
  syncHud();

  if (spec.hasPaddles && level === 2) {
    spawnPopup(W / 2, c.y + 115 * S, '🏓 BANK SHOTS OFF SIDE BATS = 2x DMG!', '#ffe066', true);
  } else if (spec.clusterSpin !== 0) {
    spawnPopup(W / 2, c.y + 115 * S, '🌀 ORBITING CLUSTER STAGE!', '#85f2ff', true);
  }
}

function pickSmartColors(both = false) {
  const c = corePos();
  const sorted = [...orbs]
    .filter((o) => !o.nova && !o.jackpot)
    .sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y));
  const outerPool = sorted.slice(0, Math.max(4, Math.ceil(sorted.length * 0.65))).map((o) => o.col);
  const pool = outerPool.length ? outerPool : [0, 1, 2, 3];
  if (both) curCol = pool[Math.floor(Math.random() * pool.length)];
  nxtCol = pool[Math.floor(Math.random() * pool.length)];
}

function spawnSkyDropBalls(count = 1) {
  const c = corePos();
  for (let i = 0; i < count; i++) {
    const col = Math.floor(Math.random() * spec.colorCount);
    const isJackpot = Math.random() < 0.18;
    fallingOrbs.push({
      x: c.x + (Math.random() - 0.5) * 90 * S,
      y: 65,
      vx: (Math.random() - 0.5) * 30,
      vy: 135 * S,
      col,
      jackpot: isJackpot,
      lightning: !isJackpot && Math.random() < 0.14
    });
  }
  spawnPopup(c.x, 112, `☄️ +${count} SKY REINFORCEMENT!`, '#85f2ff');
}

function loseHeart(reasonText) {
  if (won || lost) return;
  lives = Math.max(0, lives - 1);
  streak = 0;
  sfx.playLifeLost();
  triggerFlash('#ff1e42', 0.42);
  shake = 14;
  syncHud();
  spawnPopup(W / 2, slingPos().y - 48, `💔 ${reasonText} (-1 ❤️)`, '#ff6b81', true);

  if (lives <= 0) {
    lost = true;
    setTimeout(() => {
      winStars.textContent = '💔 💔 💔';
      winHeading.textContent = 'STAGE FAILED!';
      winSub.textContent = reasonText;
      winScoreVal.textContent = score.toLocaleString();
      btnNextLevel.textContent = 'RETRY LEVEL ↻';
      winModal.classList.remove('is-hidden');
    }, 650);
  }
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

function checkPaddleHit(x, y, rad) {
  for (const p of paddles) {
    if (
      Math.abs(x - p.x) <= p.w / 2 + rad &&
      Math.abs(y - p.y) <= p.h / 2 + rad
    ) {
      return { nx: p.side === -1 ? 1 : -1, ny: -0.18, paddle: p };
    }
  }
  return null;
}

function checkFloatDeflectorHit(x, y, rad) {
  for (const fd of floatDeflectors) {
    const dx = x - fd.x;
    const dy = y - fd.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.1 && d <= fd.r + rad) {
      return { nx: dx / d, ny: dy / d };
    }
  }
  return null;
}

function triggerJackpotSpectacle(originX, originY) {
  sfx.playJackpot();
  hitStop = 0.085;
  triggerFlash('#ffe066', 0.55);
  shake = 18;
  coins += 50;

  spawnPopup(W / 2, corePos().y - 30, '🌟 MEGA JACKPOT FRENZY! +50 🪙', '#ffe066', true);
  spawnRing(originX, originY, '#ffe066', 175 * S);
  spawnBurst(originX, originY, '#ffeb3b', 36, 1.45);

  // Zap up to 5 random balls with golden chain-lightning!
  const candidates = [...orbs];
  for (let k = 0; k < 5 && candidates.length > 0; k++) {
    const idx = Math.floor(Math.random() * candidates.length);
    const target = candidates.splice(idx, 1)[0];
    lightningArcs.push({
      x1: originX,
      y1: originY,
      x2: target.x,
      y2: target.y,
      color: '#ffe066',
      life: 1.0
    });
    spawnBurst(target.x, target.y, BALL_STYLES[target.col % BALL_STYLES.length].hi, 14, 1.1);
    const oIdx = orbs.indexOf(target);
    if (oIdx >= 0) orbs.splice(oIdx, 1);
  }

  shield = Math.max(0, shield - 30);
  score += 1500;
}

function triggerLightningWipe(originX, originY, targetColor) {
  sfx.playExplosion();
  triggerFlash('#6ee7ff', 0.45);
  shake = 15;
  spawnPopup(W / 2, corePos().y - 10, '⚡ LIGHTNING COLOR WIPE!', '#85f2ff', true);

  let wiped = 0;
  orbs = orbs.filter((o) => {
    if (o.col === targetColor) {
      wiped++;
      lightningArcs.push({
        x1: originX,
        y1: originY,
        x2: o.x,
        y2: o.y,
        color: '#6ee7ff',
        life: 1.0
      });
      spawnBurst(o.x, o.y, '#85f2ff', 12, 1.0);
      return false;
    }
    return true;
  });

  const dmg = Math.max(18, wiped * 7);
  shield = Math.max(0, shield - dmg);
  score += wiped * 250;
}

function resolveMatches() {
  if (won || lost) return;
  const oR = orbR();
  const launcher = LAUNCHERS[launcherIdx];
  const vis = new Set();
  const groups = [];

  for (let i = 0; i < orbs.length; i++) {
    if (vis.has(i) || orbs[i].nova || orbs[i].wild || orbs[i].jackpot) continue;
    const targetCol = orbs[i].col;
    const q = [i];
    const grp = [];
    vis.add(i);

    while (q.length) {
      const u = q.pop();
      grp.push(u);
      for (let j = 0; j < orbs.length; j++) {
        if (vis.has(j)) continue;
        const matchable =
          orbs[j].col === targetCol ||
          orbs[j].nova ||
          orbs[j].wild ||
          orbs[j].jackpot ||
          orbs[j].lightning;
        if (!matchable) continue;
        if (Math.hypot(orbs[u].x - orbs[j].x, orbs[u].y - orbs[j].y) <= oR * 2.48) {
          vis.add(j);
          q.push(j);
        }
      }
    }
    if (grp.length >= 3) groups.push({ grp, col: targetCol });
  }

  if (!groups.length) {
    // End of turn evaluation: update streak & sky-drop timer!
    if (!shotScoredMatch) {
      streak = 0;
    }
    shotsUntilDrop--;
    if (shotsUntilDrop <= 0 && shield > 0) {
      shotsUntilDrop = spec.dropEvery;
      spawnSkyDropBalls(spec.dropCount);
    }
    syncHud();

    if (moves <= 0 && shield > 0 && fallingOrbs.length === 0) {
      if (shield <= 28) {
        moves = 3;
        syncHud();
        spawnPopup(W / 2, corePos().y, '🎁 SECOND WIND! +3 MOVES!', '#ffe066', true);
      } else {
        loseHeart('Out of Moves!');
      }
    }
    return;
  }

  if (!shotScoredMatch) {
    shotScoredMatch = true;
    streak++;
    if (streak === 3) {
      spawnPopup(W / 2, H * 0.22, '🔥🔥 FEVER STREAK ACTIVATED! +50% DMG!', '#ffb703', true);
    }
  }

  combo++;
  sfx.playCombo(combo - 1);
  threeLayer.triggerBossHit();
  hitStop = 0.045;

  if (launcher.chillOnHit) {
    slowTimer = Math.max(slowTimer, 2.4);
  }

  const rem = new Set();
  const novas = [];
  let brokeKey = false;
  let jackpotTriggered = null;
  let lightningTriggered = null;

  const feverMul = streak >= 3 ? 1.5 : 1.0;

  groups.forEach(({ grp, col }) => {
    let cx = 0;
    let cy = 0;
    let hitNova = false;

    grp.forEach((idx) => {
      const item = orbs[idx];
      cx += item.x;
      cy += item.y;
      if (item.nova) hitNova = true;
      if (item.isKey) brokeKey = true;
      if (item.jackpot) jackpotTriggered = { x: item.x, y: item.y };
      if (item.lightning) lightningTriggered = { x: item.x, y: item.y, col };
      if (item.hp > 1) item.hp--;
      else rem.add(idx);
    });
    cx /= grp.length;
    cy /= grp.length;

    if (hitNova) {
      orbs.forEach((o, idx) => {
        if (Math.hypot(o.x - cx, o.y - cy) < 76 * S) rem.add(idx);
      });
    } else if (grp.length >= 4) {
      novas.push({ x: cx, y: cy, col });
    }

    const style = BALL_STYLES[col % BALL_STYLES.length];
    spawnBurst(cx, cy, style.hi, 22, combo > 1 ? 1.3 : 1);
    spawnRing(cx, cy, style.hi, 85 * S * launcher.powerMul);
    shake = Math.min(15, 5 + combo * 3);

    const bankMul = lastShotWasBanked ? 2.0 : 1.0;
    const dmg = Math.round(
      (grp.length * 9 * combo + (hitNova ? 22 : 0)) * launcher.powerMul * feverMul * bankMul
    );
    shield = Math.max(0, shield - dmg);
    score += dmg * 40;

    spawnPopup(
      cx,
      cy - 14,
      bankMul > 1
        ? `🏓 2x BANK SMASH! -${dmg}%`
        : combo > 1
          ? `🔥 ${combo}x COMBO! -${dmg}%`
          : `💥 -${dmg}%`,
      combo > 1 || bankMul > 1 ? '#ffe066' : '#ffffff',
      combo > 1 || bankMul > 1
    );

    orbs.forEach((o, idx) => {
      if (rem.has(idx)) return;
      const d = Math.hypot(o.x - cx, o.y - cy);
      if (d < 108 * S && d > 1) {
        const f = ((108 * S - d) / (108 * S)) * 190;
        o.vx += ((o.x - cx) / d) * f;
        o.vy += ((o.y - cy) / d) * f;
        o.jelly = 0.8;
      }
    });
  });

  orbs = orbs.filter((_, i) => !rem.has(i));

  if (jackpotTriggered) {
    triggerJackpotSpectacle(jackpotTriggered.x, jackpotTriggered.y);
  }
  if (lightningTriggered) {
    triggerLightningWipe(lightningTriggered.x, lightningTriggered.y, lightningTriggered.col);
  }

  if (brokeKey && wards.length > 0) {
    const w = wards.pop();
    sfx.playExplosion();
    const c = corePos();
    spawnBurst(c.x + Math.cos(w.a) * w.curR, c.y + Math.sin(w.a) * w.curR, '#85f2ff', 28, 1.3);
    spawnPopup(c.x, c.y - 52, '🗝️ KEY SHATTERED GUARD ARM!', '#85f2ff', true);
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

  if (shield <= 0 || (orbs.length === 0 && fallingOrbs.length === 0)) {
    triggerVictory();
  } else {
    resolveT = 0.34;
  }
}

let lastShotWasBanked = false;

function triggerVictory() {
  won = true;
  shield = 0;
  winTimer = 0.01;
  const stars = lives === 3 && moves >= 5 ? 3 : lives >= 2 ? 2 : 1;
  const coinReward = 45 + stars * 25 + streak * 10;
  coins += coinReward;
  score += moves * 300;
  syncHud();

  sfx.playVictory();
  triggerFlash('#fff5cc', 0.5);
  const c = corePos();
  spawnBurst(c.x, c.y, '#ffd84d', 58, 1.55);
  spawnRing(c.x, c.y, '#ffffff', 200);
  shake = 16;

  for (let k = 0; k < 5; k++) {
    fireworks.push({
      delay: 0.2 + k * 0.22,
      x: W * (0.2 + Math.random() * 0.6),
      y: H * (0.18 + Math.random() * 0.28),
      col: BALL_STYLES[k % BALL_STYLES.length].hi
    });
  }

  setTimeout(() => {
    winStars.textContent =
      '★ '.repeat(stars).trim() + (stars < 3 ? ' ' + '☆ '.repeat(3 - stars).trim() : '');
    winHeading.textContent = `LEVEL ${level} CLEAR!`;
    winSub.textContent = `${WORLDS[worldIdx].name} • +${coinReward} Coins`;
    winScoreVal.textContent = score.toLocaleString();
    btnNextLevel.textContent = 'NEXT LEVEL ▸';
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
  if (won || lost || shot || moves <= 0) return;
  const p = ptFromEvent(e);
  const s = slingPos();

  if (Math.hypot(p.x - (s.x + 52 * S), p.y - (s.y + 10)) < 25 * S) {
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

  if (p.y < s.y - 24) {
    dx = (p.x - s.x) * 0.58;
    dy = (p.y - s.y) * 0.58;
  }

  const len = Math.hypot(dx, dy);
  const maxP = 86;
  if (len > maxP) {
    dx = (dx / len) * maxP;
    dy = (dy / len) * maxP;
  }
  if (dy > -16) dy = -16;
  aimVel = { x: dx * launcher.speed * S, y: dy * launcher.speed * S };
}

canvas.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (Math.hypot(aimVel.x, aimVel.y) < 65 * S) return;

  const s = slingPos();
  const launcher = LAUNCHERS[launcherIdx];
  shotScoredMatch = false;
  lastShotWasBanked = false;

  shot = {
    x: s.x,
    y: s.y,
    vx: aimVel.x,
    vy: aimVel.y,
    col: curCol,
    wild: wildActive,
    phase: phaseActive,
    smashesLeft: launcher.smashLayers,
    bouncedGuard: false,
    banked: false,
    leftSafeZone: false,
    age: 0,
    trail: []
  };

  wildActive = false;
  moves--;
  combo = 0;
  recoil = 11;
  curCol = nxtCol;
  pickSmartColors(false);
  sfx.playLaunch(launcher.powerMul > 1.2);
  spawnBurst(s.x, s.y - 14, '#ffe082', 8, 0.65);
  syncHud();
});

canvas.addEventListener('pointercancel', () => {
  dragging = false;
});

// --- Controls ---
function swapColors() {
  if (won || lost || shot) return;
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
  spawnPopup(W / 2, slingPos().y - 56, `${l.icon} ${l.name}: ${l.perk}`, '#ffe066', true);
});

btnSlow.addEventListener('click', () => {
  sfx.unlock();
  if (won || lost) return;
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
  if (won || lost) return;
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
  if (won || lost) return;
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
  initLevel(lost ? level : level + 1);
});

// ============================================================================
// CARTOON-3D RENDERING (10% Larger Balls + Special Jackpot/Lightning Balls!)
// ============================================================================
function drawCartoon3DBall(x, y, r, o, now, sx = 1, sy = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(2, 10, 28, 0.48)';
  ctx.beginPath();
  ctx.ellipse(1.6, 3.4, r * sx * 0.96, r * sy * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  if (o.jackpot) {
    // 🌟 Special Jackpot Star Pinata Ball!
    const pulse = 1 + Math.sin(now * 0.008) * 0.07;
    ctx.scale(pulse, pulse);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.42, '#ffdf38');
    g.addColorStop(0.82, '#e6399b');
    g.addColorStop(1, '#590838');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#fff599';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(r * 1.05)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();
    return;
  }

  if (o.wild) {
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
    const g = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, r * 0.08, r * 1.05);
    g.addColorStop(0, st.hi);
    g.addColorStop(0.46, st.mid);
    g.addColorStop(0.84, st.dark);
    g.addColorStop(1, st.stroke);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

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

    ctx.lineWidth = 1.8;
    ctx.strokeStyle = st.stroke;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp Cartoon Gloss Crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.3, r * 0.16, -0.62, 0, Math.PI * 2);
  ctx.fill();

  if (o.lightning) {
    ctx.strokeStyle = '#99f6ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(r * 0.95)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 0, 1);
  } else if (o.hp > 1) {
    ctx.strokeStyle = '#bdf2ff';
    ctx.lineWidth = 3;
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

function drawPongPaddlesAndFloatPegs() {
  // Side Moving Pong Bats
  paddles.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(-p.w / 2 + 2, -p.h / 2 + 3, p.w, p.h, 7);
    ctx.fill();

    const g = ctx.createLinearGradient(-p.w / 2, 0, p.w / 2, 0);
    g.addColorStop(0, '#ffb703');
    g.addColorStop(0.5, '#fff099');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#4a2500';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 7);
    ctx.fill();
    ctx.stroke();

    // Neon Cyan Bounce Cushion Strip on inner face!
    const innerX = p.side === -1 ? p.w / 2 - 3 : -p.w / 2;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(innerX, -p.h * 0.36, 3, p.h * 0.72);
    ctx.restore();
  });

  // Floating Mid-Field Diamond Deflectors
  floatDeflectors.forEach((fd) => {
    ctx.save();
    ctx.translate(fd.x, fd.y);
    ctx.rotate(Math.PI / 4);
    const s = fd.r * 1.25;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#4a2500';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-s / 2, -s / 2, s, s, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, fd.r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawCartoonLauncher(s, aimAngle, pullX, pullY, now) {
  const l = LAUNCHERS[launcherIdx];
  const oR = orbR();

  if (l.use3D) {
    if (!shot && !won && !lost && moves > 0) {
      ctx.save();
      ctx.translate(s.x, s.y + 4 + recoil);
      ctx.rotate(aimAngle);
      drawCartoon3DBall(0, -15 * S, oR * 0.94, { col: curCol, wild: wildActive }, now);
      ctx.restore();
    }
    return;
  }

  if (l.id === 'sling') {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3d1c05';
    ctx.lineWidth = 13 * S;
    ctx.beginPath();
    ctx.moveTo(0, 28 * S);
    ctx.lineTo(0, 6 * S);
    ctx.moveTo(-23 * S, -8 * S);
    ctx.quadraticCurveTo(0, 12 * S, 23 * S, -8 * S);
    ctx.stroke();

    ctx.strokeStyle = '#9c4f1a';
    ctx.lineWidth = 9 * S;
    ctx.stroke();

    [-23 * S, 23 * S].forEach((px) => {
      ctx.fillStyle = '#ffb703';
      ctx.strokeStyle = '#5c3300';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, -9 * S, 6.5 * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    const bx = dragging ? pullX : s.x;
    const by = dragging ? pullY : s.y - 4 * S;
    ctx.strokeStyle = '#592808';
    ctx.lineWidth = 4.5 * S;
    ctx.beginPath();
    ctx.moveTo(s.x - 23 * S, s.y - 9 * S);
    ctx.lineTo(bx, by);
    ctx.lineTo(s.x + 23 * S, s.y - 9 * S);
    ctx.stroke();

    if (!shot && !won && !lost && moves > 0) {
      drawCartoon3DBall(bx, by, oR, { col: curCol, wild: wildActive }, now);
    }
  } else if (l.id === 'crossbow') {
    ctx.save();
    ctx.translate(s.x, s.y + recoil * 0.7);
    ctx.rotate(aimAngle);

    [-27 * S, 27 * S].forEach((gx, idx) => {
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

    ctx.strokeStyle = '#4a2500';
    ctx.lineWidth = 11 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-31 * S, 4 * S);
    ctx.quadraticCurveTo(0, -14 * S, 31 * S, 4 * S);
    ctx.moveTo(0, -12 * S);
    ctx.lineTo(0, 26 * S);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 6.5 * S;
    ctx.stroke();

    const pullOff = dragging ? 14 * S : 2 * S;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-30 * S, 4 * S);
    ctx.lineTo(0, pullOff);
    ctx.lineTo(30 * S, 4 * S);
    ctx.stroke();

    if (!shot && !won && !lost && moves > 0) {
      drawCartoon3DBall(0, pullOff - 6 * S, oR, { col: curCol, wild: wildActive }, now);
    }
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(s.x, s.y + 6 * S + recoil);
    ctx.rotate(aimAngle);

    const bg = ctx.createLinearGradient(-18 * S, 0, 18 * S, 0);
    bg.addColorStop(0, '#0f367a');
    bg.addColorStop(0.45, '#2b7fff');
    bg.addColorStop(1, '#08204d');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#041230';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18 * S, -25 * S, 36 * S, 44 * S, 10 * S);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(-21 * S, -27 * S, 42 * S, 8 * S, 4 * S);
    ctx.fill();
    ctx.stroke();

    if (!shot && !won && !lost && moves > 0) {
      drawCartoon3DBall(0, -25 * S, oR * 0.92, { col: curCol, wild: wildActive }, now);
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

  const c = corePos();
  const s = slingPos();
  const cR = coreR();
  const oR = orbR();
  const GM = 240000 * S * S;

  if (hitStop > 0) {
    hitStop -= dt;
  } else if (!lost) {
    gearSpin += dt * 2.2;
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 38);
    if (screenFlash.alpha > 0) screenFlash.alpha = Math.max(0, screenFlash.alpha - dt * 2.1);
    if (slowTimer > 0) {
      slowTimer = Math.max(0, slowTimer - dt);
      if (slowTimer === 0) syncHud();
    }
    if (won) winTimer += dt;

    // Animate Moving Side Pong Bats & Floating Mid-Field Deflectors
    paddles.forEach((p) => {
      p.x = p.side === -1 ? 18 * S : W - 18 * S;
      p.y = c.y + 35 * S + Math.sin(elapsed * p.spd + p.phase) * (105 * S);
    });
    floatDeflectors.forEach((fd) => {
      fd.x = fd.baseX + Math.sin(elapsed * 1.4 + fd.phase) * (26 * S);
    });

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

    // Dynamic Expanding Guard Orbits
    const outerEdge = getOutermostOrbEdge();
    const spdMul = slowTimer > 0 ? 0.2 : 1.0;
    wards.forEach((w) => {
      w.a += w.spd * spdMul * dt;
      const targetR = outerEdge + (14 + w.ringIdx * 17) * S;
      const minSafeR = outerEdge + (8 + w.ringIdx * 16) * S;
      w.curR = Math.max(minSafeR, w.curR + (targetR - w.curR) * Math.min(1, dt * 10));
    });

    // Check Cluster Max-Size Overload Penalty!
    if (!won && outerEdge > dangerR()) {
      overloadTimer += dt;
      if (overloadTimer >= 2.1) {
        overloadTimer = 0;
        // Vent 4 outermost balls & cost 1 Heart!
        orbs.sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y));
        const vented = orbs.splice(0, Math.min(4, orbs.length));
        vented.forEach((vo) => spawnBurst(vo.x, vo.y, '#ff4d6a', 10, 0.9));
        loseHeart('Cluster Exceeded Max Orbit!');
      }
    } else {
      overloadTimer = Math.max(0, overloadTimer - dt * 2);
    }

    // Falling Sky-Drop Reinforcements
    for (let i = fallingOrbs.length - 1; i >= 0; i--) {
      const fo = fallingOrbs[i];
      const dx = c.x - fo.x;
      const dy = c.y - fo.y;
      const d = Math.max(20, Math.hypot(dx, dy));
      fo.vx += (dx / d) * 480 * S * dt;
      fo.vy += (dy / d) * 480 * S * dt;
      fo.x += fo.vx * dt;
      fo.y += fo.vy * dt;

      let landed = d <= cR + oR + 2;
      if (!landed) {
        for (const o of orbs) {
          if (Math.hypot(o.x - fo.x, o.y - fo.y) <= oR * 2.02) {
            landed = true;
            o.jelly = 0.65;
            break;
          }
        }
      }
      if (landed) {
        orbs.push({
          x: fo.x,
          y: fo.y,
          vx: fo.vx * 0.1,
          vy: fo.vy * 0.1,
          col: fo.col,
          jackpot: fo.jackpot,
          lightning: fo.lightning,
          nova: false,
          wild: false,
          hp: 1,
          jelly: 0.9
        });
        sfx.playBounce();
        fallingOrbs.splice(i, 1);
      }
    }

    // Active Shot Physics
    if (shot) {
      shot.age += dt;
      if (shot.y < s.y - 55 * S) shot.leftSafeZone = true;

      const dx = c.x - shot.x;
      const dy = c.y - shot.y;
      const d2 = Math.max(900, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      shot.vx += (dx / d) * (GM / d2) * dt;
      shot.vy += (dy / d) * (GM / d2) * dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.trail.push({ x: shot.x, y: shot.y });
      if (shot.trail.length > 15) shot.trail.shift();

      // 1. Side Pong Bat Bounce (Supercharges shot with 2x Bank Damage!)
      const padHit = checkPaddleHit(shot.x, shot.y, oR);
      if (padHit) {
        shot.vx = Math.abs(shot.vx) * padHit.nx * 1.08;
        shot.vy -= 38 * S;
        shot.x += padHit.nx * 6;
        shot.banked = true;
        lastShotWasBanked = true;
        sfx.playPaddleBank();
        spawnBurst(shot.x, shot.y, '#38bdf8', 12, 0.85);
        spawnPopup(shot.x - padHit.nx * 36, shot.y, '🏓 BANK 2x!', '#85f2ff', true);
      }

      // 2. Floating Mid-Field Deflector Bounce
      const fdHit = checkFloatDeflectorHit(shot.x, shot.y, oR);
      if (fdHit) {
        const dot = shot.vx * fdHit.nx + shot.vy * fdHit.ny;
        shot.vx -= 1.9 * dot * fdHit.nx;
        shot.vy -= 1.9 * dot * fdHit.ny;
        shot.x += fdHit.nx * 5;
        shot.y += fdHit.ny * 5;
        sfx.playBounce();
        spawnBurst(shot.x, shot.y, '#ffe066', 8, 0.7);
      }

      // 3. Spinning Guard Arm Deflection
      if (!shot.phase) {
        const wn = checkWardHit(shot.x, shot.y, oR);
        if (wn) {
          const dot = shot.vx * wn.nx + shot.vy * wn.ny;
          shot.vx -= 1.88 * dot * wn.nx;
          shot.vy -= 1.88 * dot * wn.ny;
          shot.x += wn.nx * 5;
          shot.y += wn.ny * 5;
          shot.bouncedGuard = true;
          sfx.playBounce();
          spawnBurst(shot.x, shot.y, WORLDS[worldIdx].bumperHi, 7, 0.6);
        }
      }

      // 4. Check Deflected-Back Penalty Crossing Bottom Danger Line!
      if (shot.leftSafeZone && shot.bouncedGuard && shot.y > s.y - 12 * S && shot.vy > 35) {
        phaseActive = false;
        shot = null;
        loseHeart('Shot Deflected Back!');
        resolveT = 0.05;
      } else {
        // 5. Check Capture OR Super-Launcher Smash-Through!
        let cap = d <= cR + oR + 2;
        let hitCol = shot.col;
        let hitSpecialJackpot = false;
        let hitSpecialLightning = null;

        if (!cap) {
          for (let k = 0; k < orbs.length; k++) {
            const o = orbs[k];
            if (Math.hypot(o.x - shot.x, o.y - shot.y) <= oR * 2.02) {
              if (o.jackpot) {
                hitSpecialJackpot = true;
                orbs.splice(k, 1);
                cap = true;
                break;
              }
              if (o.lightning) {
                hitSpecialLightning = o.col;
                orbs.splice(k, 1);
                cap = true;
                break;
              }

              // SUPER DRAGON PERK: Smash straight through 1st outer blocker ball!
              if (shot.smashesLeft > 0 && o.col !== shot.col && !shot.wild) {
                shot.smashesLeft--;
                sfx.playSmashThrough();
                spawnBurst(o.x, o.y, BALL_STYLES[o.col % BALL_STYLES.length].hi, 16, 1.15);
                spawnPopup(o.x, o.y - 10, '🐉 LAYER SMASH!', '#ffb703');
                orbs.splice(k, 1);
                shot.vx *= 0.82;
                shot.vy *= 0.82;
                shield = Math.max(0, shield - 6);
                break;
              }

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
          const sx = shot.x;
          const sy = shot.y;
          orbs.push({
            x: sx,
            y: sy,
            vx: shot.vx * 0.12,
            vy: shot.vy * 0.12,
            col: hitCol,
            wild: shot.wild,
            nova: false,
            hp: 1,
            jelly: 1.0
          });
          shot = null;
          if (hitSpecialJackpot) {
            shotScoredMatch = true;
            streak++;
            triggerJackpotSpectacle(sx, sy);
          }
          if (hitSpecialLightning !== null) {
            shotScoredMatch = true;
            streak++;
            triggerLightningWipe(sx, sy, hitSpecialLightning);
          }
          syncHud();
          resolveT = 0.08;
        } else if (shot.age > 4.6 || shot.x < -70 || shot.x > W + 70 || shot.y < -95 || shot.y > H + 70) {
          phaseActive = false;
          shot = null;
          resolveT = 0.04;
        }
      }
    }

    // Settled Orbs: Orbiting Cluster Rotation + Spherical Gravity + 4-Pass Rigid Packing
    const spinRate = spec.clusterSpin * (slowTimer > 0 ? 0.25 : 1.0);
    for (const o of orbs) {
      if (spinRate !== 0) {
        const rx = o.x - c.x;
        const ry = o.y - c.y;
        const cosA = Math.cos(spinRate * dt);
        const sinA = Math.sin(spinRate * dt);
        o.x = c.x + rx * cosA - ry * sinA;
        o.y = c.y + rx * sinA + ry * cosA;
      }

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
    lightningArcs.forEach((la) => (la.life -= dt * 3.2));
    lightningArcs = lightningArcs.filter((la) => la.life > 0);
    popups.forEach((p) => {
      p.y -= 28 * dt;
      p.life -= dt;
    });
    popups = popups.filter((p) => p.life > 0);
  }

  // --- Render Frame ---
  const launcher = LAUNCHERS[launcherIdx];
  const world = WORLDS[worldIdx];

  let aimAngle = 0;
  if (dragging && !shot && !won && !lost) {
    aimAngle = Math.atan2(aimVel.x, -aimVel.y) * 0.58;
  }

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

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // Playfield Arena Contrast Backdrop
  const boardGrad = ctx.createRadialGradient(c.x, c.y, cR * 0.5, c.x, c.y, dangerR() + 16);
  boardGrad.addColorStop(0, 'rgba(7, 18, 42, 0.55)');
  boardGrad.addColorStop(0.82, 'rgba(7, 18, 42, 0.36)');
  boardGrad.addColorStop(1, 'rgba(7, 18, 42, 0)');
  ctx.fillStyle = boardGrad;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR() + 16, 0, Math.PI * 2);
  ctx.fill();

  // Max Cluster Overload Ring
  const isOverloaded = overloadTimer > 0;
  ctx.strokeStyle = isOverloaded ? '#ff294d' : 'rgba(255, 255, 255, 0.16)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = isOverloaded ? 3 : 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR(), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bottom Deflection Danger Line Warning (when shot has bounced off guard!)
  if (shot && shot.bouncedGuard) {
    ctx.strokeStyle = 'rgba(255, 59, 92, 0.65)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(24, s.y - 12 * S);
    ctx.lineTo(W - 24, s.y - 12 * S);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!won) {
    ctx.strokeStyle = 'rgba(255, 208, 88, 0.55)';
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.arc(c.x, c.y, cR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Side Pong Bats & Floating Deflectors
  drawPongPaddlesAndFloatPegs();

  // Cartoon-3D Beveled Expanding Guard Bumpers
  if (!won) {
    wards.forEach((w) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(c.x, c.y, w.curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = phaseActive ? 0.35 : 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = world.bumperStroke;
      ctx.lineWidth = 11 * S;
      ctx.beginPath();
      ctx.arc(c.x, c.y, w.curR, w.a - w.arc, w.a + w.arc);
      ctx.stroke();
      ctx.strokeStyle = world.bumperMid;
      ctx.lineWidth = 7 * S;
      ctx.stroke();
      ctx.strokeStyle = world.bumperHi;
      ctx.lineWidth = 2.6 * S;
      ctx.stroke();
      ctx.restore();
    });
  }

  // Settled Multi-Layer Cartoon-3D Balls + Falling Sky-Drop Balls
  for (const o of orbs) {
    const wave = o.jelly > 0 ? Math.sin(o.jelly * 18) * o.jelly * 0.22 : 0;
    drawCartoon3DBall(o.x, o.y, oR, o, now, 1 + wave, 1 - wave * 0.85, 0);
  }
  for (const fo of fallingOrbs) {
    drawCartoon3DBall(fo.x, fo.y, oR, fo, now, 0.94, 1.06, 0);
  }

  // Curved Orbital Trajectory Dots (Previews Pong Bat & Peg Bank Shots too!)
  let pullX = s.x;
  let pullY = s.y;
  if (dragging && !shot && !won && !lost) {
    pullX = s.x - (aimVel.x / (launcher.speed * S)) * 0.36;
    pullY = s.y - (aimVel.y / (launcher.speed * S)) * 0.36;

    let px = s.x;
    let py = s.y;
    let vx = aimVel.x;
    let vy = aimVel.y;
    let previewBanked = false;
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

      const pad = checkPaddleHit(px, py, oR * 0.8);
      if (pad) {
        vx = Math.abs(vx) * pad.nx * 1.08;
        vy -= 38 * S;
        px += pad.nx * 6;
        previewBanked = true;
      }

      const fd = checkFloatDeflectorHit(px, py, oR * 0.8);
      if (fd) {
        const dot = vx * fd.nx + vy * fd.ny;
        vx -= 1.9 * dot * fd.nx;
        vy -= 1.9 * dot * fd.ny;
      }

      const blocked = checkWardHit(px, py, oR * 0.72);
      if (i % 2 === 0) {
        const dotR = blocked ? 5.5 * S : (4.5 - (i / launcher.aimSteps) * 2.0) * S;
        ctx.globalAlpha = (1 - i / launcher.aimSteps) * 0.95;
        ctx.fillStyle = blocked ? '#ff3b5c' : previewBanked ? '#38bdf8' : '#ffffff';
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

  // Launcher + Next Ball Preview
  drawCartoonLauncher(s, aimAngle, pullX, pullY, now);

  if (!won && !lost && moves > 0) {
    ctx.fillStyle = 'rgba(8, 22, 52, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(s.x + 52 * S, s.y + 10, 15 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCartoon3DBall(s.x + 52 * S, s.y + 10, 9.6 * S, { col: nxtCol }, now);
  }

  // Active Flying Shot
  if (shot) {
    const st = BALL_STYLES[shot.col % BALL_STYLES.length];
    const isFever = streak >= 3 || shot.banked;
    shot.trail.forEach((t, i) => {
      ctx.fillStyle = isFever ? '#ffd166' : shot.wild ? '#fff099' : st.hi;
      ctx.globalAlpha = (i / shot.trail.length) * (isFever ? 0.58 : 0.38);
      ctx.beginPath();
      ctx.arc(t.x, t.y, oR * (i / shot.trail.length) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const flightAng = Math.atan2(shot.vy, shot.vx) + Math.PI / 2;
    drawCartoon3DBall(shot.x, shot.y, oR, shot, now, 0.9, 1.13, flightAng);
  }

  // Jagged Lightning Arcs (Jackpot & Lightning Wipes!)
  lightningArcs.forEach((la) => {
    ctx.save();
    ctx.strokeStyle = la.color;
    ctx.globalAlpha = la.life;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(la.x1, la.y1);
    const mx = (la.x1 + la.x2) / 2 + (Math.random() - 0.5) * 26;
    const my = (la.y1 + la.y2) / 2 + (Math.random() - 0.5) * 26;
    ctx.lineTo(mx, my);
    ctx.lineTo(la.x2, la.y2);
    ctx.stroke();
    ctx.restore();
  });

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

  // Outlined Cartoon Popups
  popups.forEach((p) => {
    ctx.font = p.big
      ? `900 ${Math.round(17 * S)}px 'Fredoka', system-ui, sans-serif`
      : `800 ${Math.round(14 * S)}px 'Nunito', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = 'rgba(8, 16, 38, 0.94)';
    ctx.strokeText(p.txt, p.x, p.y);
    ctx.fillStyle = p.col;
    ctx.fillText(p.txt, p.x, p.y);
  });
  ctx.globalAlpha = 1;

  if (screenFlash.alpha > 0) {
    ctx.fillStyle = screenFlash.color;
    ctx.globalAlpha = screenFlash.alpha;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
