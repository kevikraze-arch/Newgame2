import './style.css';
import { ThreeTouchLayer } from './engine/threeTouchLayer.js';
import { sfx } from './audio/synth.js';
import { RetentionNotifier } from './services/notifications.js';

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
const btnNotify = document.getElementById('btn-notify');
const uiNotifyDot = document.getElementById('ui-notify-dot');
const btnAudio = document.getElementById('btn-audio');
const btnTune = document.getElementById('btn-tune');
const btnDragonFury = document.getElementById('btn-dragon-fury');
const uiDragonStatus = document.getElementById('ui-dragon-status');
const uiDragonFill = document.getElementById('ui-dragon-fill');
const uiDragonSub = document.getElementById('ui-dragon-sub');
const btnLauncher = document.getElementById('btn-launcher');
const uiLauncherIcon = document.getElementById('ui-launcher-icon');
const uiLauncherName = document.getElementById('ui-launcher-name');
const badgeLauncher = document.getElementById('badge-launcher');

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
const btnContinueMoves = document.getElementById('btn-continue-moves');
const btnNextLevel = document.getElementById('btn-next-level');

// --- Rich Cartoon-3D Candy/Toy Ball Palette (Spot-On Look Preserved!) ---
const BALL_STYLES = [
  { name: 'Royal Blue', hi: '#47a3ff', mid: '#0d6efd', dark: '#042c7a', stroke: '#021745', mold: 'seam' },
  { name: 'Candy Green', hi: '#5ce346', mid: '#1fa828', dark: '#094d0e', stroke: '#042907', mold: 'cushion' },
  { name: 'Cherry Red', hi: '#ff5e6c', mid: '#dc1c2c', dark: '#690610', stroke: '#3d0207', mold: 'dimple' },
  { name: 'Tangerine', hi: '#ffb038', mid: '#f06d00', dark: '#823000', stroke: '#4a1900', mold: 'ring' },
  { name: 'Grape Berry', hi: '#d975ff', mid: '#9917e6', dark: '#470473', stroke: '#270142', mold: 'seam' }
];

// --- 10 Illustrated Mobile Worlds across 5 Mythic Realms (2 per Realm for fast mobile footprint!) ---
const WORLDS = [
  // Realm 1: Olympus & Classical Frescoes
  { name: 'OLYMPUS CLOUDS', realm: 'olympus', bg: './backgrounds/bg_olympus_clouds.jpg', bumperHi: '#fff099', bumperMid: '#eab308', bumperStroke: '#713f12' },
  { name: 'CELESTIAL FRESCO', realm: 'olympus', bg: './backgrounds/bg_renaissance_fresco.jpg', bumperHi: '#fed7aa', bumperMid: '#ea580c', bumperStroke: '#7c2d12' },
  // Realm 2: Deep Undersea Kingdoms
  { name: 'SUNKEN ATLANTIS', realm: 'undersea', bg: './backgrounds/bg_sunken_atlantis.jpg', bumperHi: '#67e8f9', bumperMid: '#0891b2', bumperStroke: '#164e63' },
  { name: 'CORAL LAGOON', realm: 'undersea', bg: './backgrounds/bg_coral_kingdom.jpg', bumperHi: '#ffe680', bumperMid: '#f59e0b', bumperStroke: '#693600' },
  // Realm 3: Cosmic Outer Space
  { name: 'NEBULA COSMOS', realm: 'space', bg: './backgrounds/bg_nebula_cosmos.jpg', bumperHi: '#e879f9', bumperMid: '#9333ea', bumperStroke: '#3b0764' },
  { name: 'STARFORGE ECLIPSE', realm: 'space', bg: './backgrounds/bg_starforge_station.jpg', bumperHi: '#fde047', bumperMid: '#ca8a04', bumperStroke: '#422006' },
  // Realm 4: Mythic Underworld
  { name: 'HADES UNDERWORLD', realm: 'underworld', bg: './backgrounds/bg_hades_underworld.jpg', bumperHi: '#5eead4', bumperMid: '#0d9488', bumperStroke: '#134e4a' },
  { name: 'DRAGON TREASURY', realm: 'underworld', bg: './backgrounds/bg_dragon_treasury.jpg', bumperHi: '#fda4af', bumperMid: '#e11d48', bumperStroke: '#881337' },
  // Realm 5: Enchanted Skies
  { name: 'SKY CITADEL', realm: 'sky', bg: './backgrounds/bg_sky_citadel.jpg', bumperHi: '#85f2ff', bumperMid: '#15b2d3', bumperStroke: '#05445e' },
  { name: 'SAKURA SHRINE', realm: 'sky', bg: './backgrounds/bg_sakura_shrine.jpg', bumperHi: '#ffc2dc', bumperMid: '#ec4899', bumperStroke: '#660d39' }
];

const preloadedBgs = new Set();
function preloadWorldAssets(wIdx) {
  [wIdx, (wIdx + 1) % WORLDS.length, (wIdx + 2) % WORLDS.length].forEach((idx) => {
    const url = WORLDS[idx].bg;
    if (!preloadedBgs.has(url)) {
      preloadedBgs.add(url);
      const img = new Image();
      img.src = url;
    }
  });
}
preloadWorldAssets(0);

// --- Tactical Base Launchers (Unlock by Level OR Early Coin Purchase!) ---
const BASE_LAUNCHERS = [
  {
    id: 'sling',
    icon: '🏹',
    name: 'Slingshot',
    perk: 'Speed 1.0x • Tight Gravity Curves',
    unlockLvl: 1,
    unlockCoins: 0,
    speed: 4.55,
    aimSteps: 58,
    powerMul: 1.0,
    smashLayers: 0,
    chillOnHit: false,
    use3D: false
  },
  {
    id: 'crossbow',
    icon: '⚙️',
    name: 'Crossbow',
    perk: 'Speed 1.28x • Long Bank-Shot Sight!',
    unlockLvl: 7,
    unlockCoins: 250,
    speed: 5.8,
    aimSteps: 102,
    powerMul: 1.08,
    smashLayers: 0,
    chillOnHit: false,
    use3D: false
  },
  {
    id: 'mortar',
    icon: '🔮',
    name: 'Frost Mortar',
    perk: 'Power 1.16x • Matches Chill Guards 2s!',
    unlockLvl: 14,
    unlockCoins: 450,
    speed: 5.05,
    aimSteps: 70,
    powerMul: 1.16,
    smashLayers: 0,
    chillOnHit: true,
    use3D: false
  }
];

// --- 3D Super Dragon Ultimate (3-Shot Heavy Transformation + Purchasable Ammo Packs!) ---
const DRAGON_ULTIMATE = {
  id: 'dragon3d',
  icon: '🐉',
  name: 'Super Dragon',
  perk: 'ULTIMATE! 1.3x DMG + SMASHES 1 LAYER!',
  speed: 5.5,
  aimSteps: 82,
  powerMul: 1.3,
  smashLayers: 1,
  chillOnHit: false,
  use3D: true
};

const DRAGON_FURY_MAX = 5;

const threeLayer = new ThreeTouchLayer(threeContainer);

let W = 390;
let H = 760;
let S = 1;
let boardReady = false;
let relayouting = false;

function resizeViewport() {
  const prevW = W;
  const prevH = H;
  const rect = shell.getBoundingClientRect();
  W = Math.max(300, rect.width);
  H = Math.max(520, rect.height);
  S = Math.min(1.14, Math.max(0.84, Math.min(W / 390, H / 750)));

  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  threeLayer.resize(W, H);

  // Android fullscreen and the system "swipe to exit" hint change the WebView
  // size after the first layout. Rebuild an unstarted level so the cluster is
  // measured against the real board instead of immediately overflowing.
  const resized = Math.abs(W - prevW) > 2 || Math.abs(H - prevH) > 2;
  if (boardReady && !relayouting && resized && !hasFiredThisStage && !shot) {
    relayouting = true;
    initLevel(level);
    relayouting = false;
  }
}
resizeViewport();
window.addEventListener('resize', resizeViewport);

// --- Core Layout Coordinates ---
const corePos = () => ({ x: W / 2, y: H * 0.4 });
const slingPos = () => ({ x: W / 2, y: H - 134 });
const coreR = () => 35 * S;
const orbR = () => 14.1 * S;
const dangerR = () => Math.min((slingPos().y - corePos().y) - 50 * S, 150 * S);

// --- Game State & Persistent Mobile Save ---
const SAVE_KEY = 'astra_sling_save_v2';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const saved = loadSavedState();

let level = saved?.level >= 1 ? saved.level : 1;
let highestLevel = Math.max(saved?.highestLevel || 1, level);
let unlockedLaunchers = Array.isArray(saved?.unlockedLaunchers) ? saved.unlockedLaunchers : ['sling'];
let worldIdx = 0;
let launcherIdx =
  saved?.launcherIdx >= 0 && saved?.launcherIdx < BASE_LAUNCHERS.length ? saved.launcherIdx : 0;
let dragonCharge = typeof saved?.dragonCharge === 'number' ? saved.dragonCharge : 0;
let dragonShots = typeof saved?.dragonShots === 'number' ? saved.dragonShots : 0;
let lastFiredLauncher = BASE_LAUNCHERS[0];
let pendingUnlockIdx = -1;
let pendingUnlockUntil = 0;

function isLauncherUnlocked(idx) {
  const l = BASE_LAUNCHERS[idx];
  if (!l) return false;
  return highestLevel >= l.unlockLvl || unlockedLaunchers.includes(l.id);
}
if (!isLauncherUnlocked(launcherIdx)) launcherIdx = 0;

function getActiveLauncher() {
  return dragonShots > 0 ? DRAGON_ULTIMATE : BASE_LAUNCHERS[launcherIdx];
}

let coins = typeof saved?.coins === 'number' ? saved.coins : 250;
let notifBonusClaimed = Boolean(saved?.notifBonusClaimed);
let manualTuneOverride = false;
let score = 0;
let moves = 16;
let lives = 3;
let maxBossHp = 100;
let bossHp = 100;
let streak = 0;
let shotScoredMatch = false;
let shotHitCoreDirect = false;
let lastShotWasBanked = false;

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
let orbitGrace = 0;
let hasFiredThisStage = false;
let turnPendingEnd = false;
let turnSettleTimer = 0;
let slideCheckTimer = 0;
let zeroMovesTimer = 0;
let autoDropTimer = 0;

let boosters = saved?.boosters || { slow: 2, phase: 2, wild: 2 };
let slowTimer = 0;
let phaseActive = false;
let wildActive = false;

function saveProgress(overrideLevel = level) {
  highestLevel = Math.max(highestLevel, overrideLevel);
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        level: overrideLevel,
        highestLevel,
        unlockedLaunchers,
        coins,
        boosters,
        launcherIdx,
        dragonCharge,
        dragonShots,
        notifBonusClaimed
      })
    );
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function addDragonFury(points = 1) {
  if (won || lost) return;
  dragonCharge += points;
  if (dragonCharge >= DRAGON_FURY_MAX) {
    dragonCharge -= DRAGON_FURY_MAX;
    dragonShots += 3;
    sfx.playJackpot();
    triggerFlash('#ffaa00', 0.36);
    const s = slingPos();
    spawnBurst(s.x, s.y - 10, '#ffb703', 28, 1.3);
    spawnPopup(W / 2, s.y - 68, '🐉 DRAGON FURY! 3 SUPER SHOTS!', '#ffe066', true);
  }
  saveProgress();
}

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

// Mobile Device Notifications & Come-Back Rewards
const notifier = new RetentionNotifier({
  onRewardClaimed: (rewardCoins) => {
    coins += rewardCoins;
    saveProgress();
    sfx.playJackpot();
    syncHud();
    spawnPopup(W / 2, corePos().y - 20, `🎁 WELCOME BACK! +${rewardCoins} 🪙`, '#ffe066', true);
  },
  onToast: (msg, col = '#ffe066') => {
    spawnPopup(W / 2, corePos().y + 56, msg, col, true);
  }
});

notifier.init().then(() => syncHud());

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    notifier.scheduleComebackReminder({ level, streak });
  }
});

function triggerFlash(color = '#ffffff', alpha = 0.42) {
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
 * 100-Level Sawtooth Mobile Progression Curve (+ 101+ Master League):
 * - Lv 1-3: Smooth onboarding (3-4 colors, 1-2 gentle guards, zero sky-drops/blockers, friendly Boss HP)
 * - Lv 4-10: Unlocks 1 mechanic at a time (Lv4 Sky-Drops, Lv5 Pinata Boss, Lv6 Frost, Lv7 Pong Bats, Lv8 Orbit, Lv9 Bank Puzzle, Lv10 Key Boss)
 * - Lv 11-100: 5-level Sawtooth wave (Flow -> Flow -> Skill -> Hard Spike / Bank Fortress -> Pinata Boss)
 */
const TOTAL_CAMPAIGN_LEVELS = 100;

function buildLevelSpec(lvl) {
  // Rotate across all 10 Mythic Worlds every 2 stages (Olympus -> Fresco -> Atlantis -> Coral -> Nebula -> Starforge -> Hades -> Dragon -> Sky -> Sakura!)
  const wIdx = Math.floor((lvl - 1) / 2) % WORLDS.length;
  const cycle = (lvl - 1) % 5; // 0:Flow, 1:Flow+, 2:Skill, 3:HardSpike, 4:PinataBoss

  const isPinata = cycle === 4 && lvl >= 5;
  // Friendly Pong Bats debut on Lv 7; Bank-Shot Iron Shield puzzles start at Lv 9 (every x4/x9 spike stage!)
  const isBankStage = lvl >= 9 && cycle === 3;
  const hasPaddles = isBankStage || lvl === 7 || (lvl >= 11 && cycle >= 2);
  const hasFloatPegs = lvl >= 16 && cycle === 2;

  // Colors: 3 colors on Lv 1-2 for instant readability, 4 colors Lv 3-11, 5 colors Lv 12+
  const colorCount = lvl <= 2 ? 3 : lvl < 12 ? 4 : 5;

  // Concentric ball layers: 1-2 early, 3 mid-game, 4 deep rings late-game
  const layers = lvl === 1 ? 1 : lvl <= 5 ? 2 : lvl <= 15 ? 3 : Math.min(4, 3 + Math.floor((lvl - 10) / 12));
  const orbCount =
    lvl === 1
      ? 11
      : lvl === 2
        ? 15
        : lvl === 3
          ? 18
          : Math.min(42, Math.round(17 + lvl * 0.85 + (cycle === 3 ? 3 : 0)));

  // Generous moves early (18-20), tightening gradually to 13-15 in late campaign
  const maxMoves = isPinata ? 18 : lvl <= 4 ? 18 : Math.max(13, 18 - Math.floor(lvl / 18));

  // Smooth Boss HP curve: ~2-3 matches/crits on Lv 1-2, scaling steadily across 100 levels
  let bossMaxHp;
  if (lvl === 1) bossMaxHp = 48;
  else if (lvl === 2) bossMaxHp = 68;
  else if (lvl === 3) bossMaxHp = 86;
  else if (lvl <= 10) bossMaxHp = 80 + lvl * 11;
  else bossMaxHp = Math.round(165 + (lvl - 10) * 6.5 + (cycle === 3 ? 25 : 0));

  // Orbiting settled cluster starts gently at Level 8+
  const clusterSpin =
    lvl >= 8 && (cycle === 2 || lvl >= 18)
      ? (lvl % 2 === 0 ? -1 : 1) * Math.min(0.52, 0.16 + (lvl - 8) * 0.008)
      : 0;

  // Sky-Drops: disabled Lv 1-3, turn-based Lv 4-8, PLUS accelerating real-time meteor waves from Lv 9+!
  const dropEvery = lvl <= 3 ? 0 : lvl <= 7 ? 4 : lvl <= 14 ? 3 : 2;
  const dropCount = lvl < 9 ? 1 : lvl < 24 ? 2 : 3;
  const autoDropSec = lvl < 9 ? 0 : Math.max(3.2, 10.8 - (lvl - 9) * 0.22);
  const dropSpeedMul = 1 + Math.min(1.25, lvl * 0.024);

  // Guard Arms: faster speed + evolving mechanical shapes (Arc -> V-Wing Chevron -> Catcher Scoop -> Sawtooth!)
  const baseSpd = Math.min(2.15, 0.72 + lvl * 0.025);
  const wardDefs = [];

  if (lvl <= 2) {
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: lvl === 1 ? 0.35 : 0.4, spd: baseSpd, a: 1.4, iron: false });
  } else if (lvl <= 5) {
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.38, spd: baseSpd, a: 0.9, iron: false });
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.36, spd: baseSpd, a: 4.04, iron: false });
  } else if (lvl <= 7) {
    // Lv 6-7: V-Wing Chevron Deflector Debut! Banks balls diagonally sideways around the orbit!
    wardDefs.push({ ringIdx: 0, shape: 'chevron', arc: 0.4, spd: baseSpd, a: 0.8, iron: false });
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.36, spd: baseSpd, a: 3.94, iron: false });
  } else if (lvl === 8) {
    // Lv 8: Spinning Catcher Scoop Debut! Catches balls & tips them onto the back of the Boss!
    wardDefs.push({ ringIdx: 0, shape: 'scoop', arc: 0.42, spd: baseSpd * 1.05, a: 1.2, iron: false });
    wardDefs.push({ ringIdx: 0, shape: 'scoop', arc: 0.42, spd: baseSpd * 1.05, a: 4.34, iron: false });
  } else if (isBankStage) {
    // Bottom Iron Shield + Outer Spinning Catcher Scoop on Lv 14+ so you can either Pong-Bank OR Scoop-Tip!
    const ironArc = Math.min(0.64, 0.48 + (lvl - 9) * 0.004);
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: ironArc, spd: 0, a: Math.PI * 0.5, iron: true });
    if (lvl >= 14) {
      wardDefs.push({ ringIdx: 1, shape: 'scoop', arc: 0.4, spd: -baseSpd * 0.92, a: Math.PI * 1.5, iron: false });
    }
  } else if (lvl < 14) {
    const sA = cycle === 2 ? 'scoop' : 'chevron';
    const sB = cycle === 0 || cycle === 4 ? 'scoop' : 'arc';
    wardDefs.push({ ringIdx: 0, shape: sA, arc: 0.4, spd: baseSpd, a: 0.5, iron: false });
    wardDefs.push({ ringIdx: 0, shape: sB, arc: 0.4, spd: baseSpd, a: 2.6, iron: false });
    if (cycle >= 2) {
      wardDefs.push({ ringIdx: 0, shape: 'chevron', arc: 0.35, spd: baseSpd, a: 4.7, iron: false });
    }
  } else {
    // Lv 14+: High-Speed Multi-Ring Mix of Catcher Scoops, Sawtooth Pinball Bumpers & V-Wings!
    const innerShapeA = cycle % 2 === 0 ? 'sawtooth' : 'chevron';
    const innerShapeB = cycle === 2 ? 'scoop' : 'arc';
    wardDefs.push({ ringIdx: 0, shape: innerShapeA, arc: 0.42, spd: baseSpd, a: 0.8, iron: false });
    wardDefs.push({ ringIdx: 0, shape: innerShapeB, arc: 0.4, spd: baseSpd, a: 3.94, iron: false });
    wardDefs.push({ ringIdx: 1, shape: 'scoop', arc: 0.4, spd: -baseSpd * 0.94, a: 2.1, iron: false });
    if (lvl >= 24 && cycle >= 2) {
      wardDefs.push({ ringIdx: 1, shape: 'sawtooth', arc: 0.36, spd: -baseSpd * 0.94, a: 5.24, iron: false });
    }
  }

  return {
    lvl,
    wIdx,
    colorCount,
    layers,
    orbCount,
    maxMoves,
    bossMaxHp,
    isPinata,
    isBankStage,
    clusterSpin,
    hasPaddles,
    hasFloatPegs,
    dropEvery,
    dropCount,
    autoDropSec,
    dropSpeedMul,
    wardDefs,
    hasKey: lvl >= 10 && wardDefs.some((w) => !w.iron),
    iceCount: lvl >= 6 && !isPinata ? Math.min(10, 1 + Math.floor((lvl - 4) * 0.35)) : 0,
    stoneCount: lvl >= 16 && !isPinata ? Math.min(5, 1 + Math.floor((lvl - 16) / 8)) : 0
  };
}

let spec = buildLevelSpec(level);

function getShieldPct() {
  return Math.max(0, Math.min(100, Math.round((bossHp / maxBossHp) * 100)));
}

function syncHud() {
  uiMoves.textContent = `${moves}`;
  const world = WORLDS[worldIdx];
  const pct = getShieldPct();
  const lvlTag = level <= TOTAL_CAMPAIGN_LEVELS ? `LV ${level}/${TOTAL_CAMPAIGN_LEVELS}` : `LV ${level}★`;
  uiStageLabel.textContent = spec.isBankStage
    ? `${lvlTag} • BANK SHOT ▸`
    : spec.isPinata
      ? `${lvlTag} • PINATA BOSS ▸`
      : `${lvlTag} • ${world.name.toUpperCase()} ▸`;
  uiShieldFill.style.width = `${pct}%`;
  uiShieldText.textContent = bossHp <= 0 ? 'SHATTERED!' : `BOSS ${pct}% (${orbs.length} ORBS)`;
  uiCoins.textContent = `${coins}`;

  const alertsActive = notifier.isGranted();
  btnNotify.classList.toggle('is-enabled', alertsActive);
  uiNotifyDot.classList.toggle('is-hidden', alertsActive || notifBonusClaimed);

  uiHearts.textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));

  const isFever = streak >= 3;
  sfx.feverActive = isFever;
  feverAura.classList.toggle('is-active', isFever);
  uiStreak.classList.toggle('is-fever', isFever);
  uiStreak.textContent = isFever ? `🔥 FEVER x${streak}!` : `STREAK x${streak}`;

  const curTrack = sfx.getCurrentTrack();
  const shortTune = curTrack.name.split(' ').slice(0, 2).join(' ');
  btnTune.textContent = `🎵 ${shortTune.replace(/^[^\w]+/, '')}`;

  if (spec.autoDropSec > 0) {
    uiDropTimer.textContent = `☄️ ${Math.max(0.1, autoDropTimer).toFixed(1)}s`;
  } else {
    uiDropTimer.textContent = spec.dropEvery > 0 ? `☄️ DROP: ${shotsUntilDrop}` : '🎯 WARMUP';
  }

  badgeSlow.textContent = `${boosters.slow}`;
  badgePhase.textContent = `${boosters.phase}`;
  badgeWild.textContent = `${boosters.wild}`;

  btnSlow.classList.toggle('is-armed', slowTimer > 0);
  btnPhase.classList.toggle('is-armed', phaseActive);
  btnWild.classList.toggle('is-armed', wildActive);

  const l = getActiveLauncher();
  uiLauncherIcon.textContent = l.icon;
  uiLauncherName.textContent = dragonShots > 0 ? 'Dragon!' : l.name;
  btnLauncher.classList.toggle('is-dragon-active', dragonShots > 0);

  if (dragonShots > 0) {
    badgeLauncher.textContent = `${dragonShots}`;
    badgeLauncher.classList.remove('is-hidden');
    btnDragonFury.classList.add('is-active');
    uiDragonStatus.textContent = `x${dragonShots}`;
    uiDragonFill.style.width = '100%';
    uiDragonSub.textContent = 'ACTIVE! +3 (60🪙)';
  } else {
    badgeLauncher.classList.add('is-hidden');
    btnDragonFury.classList.remove('is-active');
    uiDragonStatus.textContent = `${dragonCharge}/${DRAGON_FURY_MAX}`;
    uiDragonFill.style.width = `${Math.min(100, (dragonCharge / DRAGON_FURY_MAX) * 100)}%`;
    uiDragonSub.textContent = '+3 (60🪙)';
  }
}

/**
 * Picks a color for a newly seeded ball at (x, y) that NEVER creates a pre-existing 3-match,
 * while encouraging inviting 2-ball target pairs on early levels so good aim feels rewarding!
 */
function pickSafeSeedColor(x, y, oR, colorCount, existingOrbs) {
  const neighborReach = oR * 3.15;
  const counts = new Array(colorCount).fill(0);

  for (const other of existingOrbs) {
    if (other.stone || other.jackpot || other.lightning || other.col < 0) continue;
    if (Math.hypot(other.x - x, other.y - y) <= neighborReach) {
      counts[other.col] = (counts[other.col] || 0) + 1;
      for (const third of existingOrbs) {
        if (third === other || third.col !== other.col) continue;
        if (Math.hypot(third.x - other.x, third.y - other.y) <= neighborReach) {
          counts[other.col] += 2; // Strictly forbid completing a 3-chain!
        }
      }
    }
  }

  const pairColors = [];
  const safeColors = [];
  for (let c = 0; c < colorCount; c++) {
    if (counts[c] < 2) {
      safeColors.push(c);
      if (counts[c] === 1) pairColors.push(c);
    }
  }

  const pairChance = level <= 5 ? 0.65 : level <= 15 ? 0.45 : 0.28;
  if (pairColors.length > 0 && Math.random() < pairChance) {
    return pairColors[Math.floor(Math.random() * pairColors.length)];
  }
  if (safeColors.length > 0) {
    return safeColors[Math.floor(Math.random() * safeColors.length)];
  }
  return Math.floor(Math.random() * colorCount);
}

function initLevel(lvl) {
  const prevHighest = highestLevel;
  level = Math.max(1, lvl);
  spec = buildLevelSpec(level);
  worldIdx = spec.wIdx;

  preloadWorldAssets(worldIdx);
  bgLayer.style.backgroundImage = `url('${WORLDS[worldIdx].bg}')`;
  threeLayer.setWorld(worldIdx);
  if (!manualTuneOverride) {
    sfx.setRealm(WORLDS[worldIdx].realm);
  }
  saveProgress(level);
  winModal.classList.add('is-hidden');
  btnContinueMoves.classList.add('is-hidden');

  // Auto-unlock celebration when reaching Level 7 (Crossbow) or Level 14 (Frost Mortar)!
  if (prevHighest < 7 && highestLevel >= 7 && !unlockedLaunchers.includes('crossbow')) {
    unlockedLaunchers.push('crossbow');
    saveProgress(level);
    setTimeout(() => spawnPopup(W / 2, corePos().y - 38, '🔓 CROSSBOW UNLOCKED!', '#ffe066', true), 350);
  } else if (prevHighest < 14 && highestLevel >= 14 && !unlockedLaunchers.includes('mortar')) {
    unlockedLaunchers.push('mortar');
    saveProgress(level);
    setTimeout(() => spawnPopup(W / 2, corePos().y - 38, '🔓 FROST MORTAR UNLOCKED!', '#85f2ff', true), 350);
  }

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
  maxBossHp = spec.bossMaxHp;
  bossHp = maxBossHp;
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
  orbitGrace = 0.9;
  hasFiredThisStage = false;
  turnPendingEnd = false;
  turnSettleTimer = 0;
  slideCheckTimer = 0;
  zeroMovesTimer = 0;
  autoDropTimer = spec.autoDropSec;
  slowTimer = 0;
  phaseActive = false;
  wildActive = false;

  const c = corePos();
  const cR = coreR();
  const oR = orbR();

  // 1. Place uncolored orbs around Core
  let placed = 0;
  for (let layer = 0; layer < spec.layers && placed < spec.orbCount; layer++) {
    const ringR = cR + oR + layer * (oR * 1.84);
    const circumference = 2 * Math.PI * ringR;
    const cap = Math.min(18, Math.max(9, Math.floor(circumference / (oR * 2.08))));

    for (let i = 0; i < cap && placed < spec.orbCount; i++) {
      const a = (i / cap) * Math.PI * 2 + layer * 0.31;
      const ox = c.x + Math.cos(a) * ringR;
      const oy = c.y + Math.sin(a) * ringR;

      const isJackpot = level >= 2 && layer === 0 && (i === 2 || (spec.isPinata && i % 4 === 0));
      const isLightning = !isJackpot && layer === 0 && level >= 3 && i === Math.floor(cap / 2);
      const isKey = !isJackpot && !isLightning && spec.hasKey && layer === 1 && i === 3;
      const isStone =
        !isJackpot && !isLightning && !isKey && layer >= 1 && placed < spec.stoneCount * 3 && i % 4 === 1;
      const hp =
        !isJackpot && !isLightning && !isKey && !isStone && layer >= 1 && i < spec.iceCount ? 2 : 1;

      orbs.push({
        x: ox,
        y: oy,
        vx: 0,
        vy: 0,
        col: -1,
        nova: false,
        jackpot: isJackpot,
        lightning: isLightning,
        stone: isStone,
        wild: false,
        isKey,
        hp,
        jelly: 0
      });
      placed++;
    }
  }

  // 2. Synchronously settle all orbs into their exact physical valleys BEFORE coloring!
  for (let step = 0; step < 40; step++) {
    for (const o of orbs) {
      const dx = c.x - o.x;
      const dy = c.y - o.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      o.vx = (o.vx + (dx / d) * 8.5 * S) * 0.82;
      o.vy = (o.vy + (dy / d) * 8.5 * S) * 0.82;
      o.x += o.vx * 0.016;
      o.y += o.vy * 0.016;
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
  }

  // 3. Assign safe non-pre-matched colors to the settled positions!
  const coloredSoFar = [];
  for (const o of orbs) {
    o.vx = 0;
    o.vy = 0;
    o.col = pickSafeSeedColor(o.x, o.y, oR, spec.colorCount, coloredSoFar);
    coloredSoFar.push(o);
  }

  const outer = getOutermostOrbEdge();
  wards = spec.wardDefs.map((w) => ({
    ...w,
    curR: outer + (15 + w.ringIdx * 22) * S
  }));

  paddles = [];
  if (spec.hasPaddles) {
    const padSpeed = Math.min(2.2, 1.45 + level * 0.05);
    paddles.push(
      { side: -1, x: 18 * S, y: c.y, w: 13 * S, h: 74 * S, phase: 0, spd: padSpeed },
      { side: 1, x: W - 18 * S, y: c.y, w: 13 * S, h: 74 * S, phase: Math.PI, spd: padSpeed }
    );
  }

  floatDeflectors = [];
  if (spec.hasFloatPegs) {
    floatDeflectors.push(
      { x: W * 0.27, baseX: W * 0.27, y: H * 0.61, r: 16 * S, phase: 0 },
      { x: W * 0.73, baseX: W * 0.73, y: H * 0.61, r: 16 * S, phase: Math.PI }
    );
  }

  pickSmartColors(true);
  syncHud();

  if (spec.isBankStage) {
    spawnPopup(W / 2, c.y + 120 * S, '🛡️ IRON SHIELD! BANK OFF SIDE PADDLES!', '#ffe066', true);
  } else if (level === 1) {
    spawnPopup(W / 2, c.y + 120 * S, '🎯 CARVE A GAP & SHOOT THE 3D BOSS CORE!', '#85f2ff', true);
  } else if (level === 6) {
    spawnPopup(W / 2, c.y + 120 * S, '⚡ V-WING GUARDS! BANK SHOTS SIDEWAYS!', '#9be8ff', true);
  } else if (level === 8) {
    spawnPopup(W / 2, c.y + 120 * S, '🥄 CATCHER SCOOPS! SHOOT IN TO RIDE & TIP!', '#ffe066', true);
  }
}

function pickSmartColors(both = false) {
  const c = corePos();
  const sorted = [...orbs]
    .filter((o) => !o.nova && !o.jackpot && !o.stone && o.col >= 0)
    .sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y));
  const outerPool = sorted.slice(0, Math.max(5, Math.ceil(sorted.length * 0.6))).map((o) => o.col);
  const fallback = Array.from({ length: spec.colorCount }, (_, k) => k);
  const pool = outerPool.length ? outerPool : fallback;
  if (both) curCol = pool[Math.floor(Math.random() * pool.length)];
  nxtCol = pool[Math.floor(Math.random() * pool.length)];
}

function spawnSkyDropBalls(count = 1) {
  const c = corePos();
  const spdMul = spec.dropSpeedMul || 1;
  for (let i = 0; i < count; i++) {
    const spreadX = c.x + (Math.random() - 0.5) * 116 * S;
    const col = pickSafeSeedColor(spreadX, c.y - coreR() - 30, orbR(), spec.colorCount, orbs);
    fallingOrbs.push({
      x: spreadX,
      y: 62,
      vx: (Math.random() - 0.5) * 32 * spdMul,
      vy: 155 * S * spdMul,
      col,
      jackpot: false,
      lightning: false
    });
  }
  spawnPopup(c.x, 110, `☄️ +${count} ARMOR DROP!`, '#ff8fa3');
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
      btnContinueMoves.classList.add('is-hidden');
      winStars.textContent = '💔 💔 💔';
      winHeading.textContent = `LEVEL ${level} FAILED`;
      winSub.textContent = reasonText;
      winScoreVal.textContent = score.toLocaleString();
      btnNextLevel.textContent = 'RETRY LEVEL ↻';
      winModal.classList.remove('is-hidden');
    }, 650);
  }
}

function showOutOfMovesModal() {
  if (won || lost) return;
  lost = true;
  sfx.playLifeLost();

  const cost = coins >= 50 ? 50 : 0;
  btnContinueMoves.textContent = cost > 0 ? '+5 MOVES (50 🪙)' : '🎁 FREE +3 MOVES!';
  btnContinueMoves.classList.remove('is-hidden');

  winStars.textContent = '⏳ 0 MOVES';
  winHeading.textContent = 'OUT OF MOVES!';
  winSub.textContent = `So close! Boss is down to ${getShieldPct()}%!`;
  winScoreVal.textContent = score.toLocaleString();
  btnNextLevel.textContent = 'RETRY LEVEL ↻';
  winModal.classList.remove('is-hidden');
}

function finishPlayerTurn() {
  turnPendingEnd = false;
  if (won || lost) return;

  if (!shotScoredMatch && !shotHitCoreDirect) {
    streak = 0;
    if (spec.dropEvery > 0) shotsUntilDrop -= 2;
  } else if (spec.dropEvery > 0) {
    shotsUntilDrop -= 1;
  }

  if (spec.dropEvery > 0 && shotsUntilDrop <= 0 && bossHp > 0 && moves > 0 && orbs.length < 44) {
    shotsUntilDrop = spec.dropEvery;
    spawnSkyDropBalls(spec.dropCount);
  }
  syncHud();
}

/**
 * Builds world-space polyline points for shaped guards ('chevron', 'scoop', 'sawtooth')
 * so visual rendering & capsule physics match to the exact pixel!
 */
function getWardPolyline(w, c) {
  const R = w.curR;
  const ux = Math.cos(w.a);
  const uy = Math.sin(w.a);
  const dir = w.spd < 0 ? -1 : 1;
  // Forward tangent unit vector (points in direction of guard's spin!)
  const tx = -Math.sin(w.a) * dir;
  const ty = Math.cos(w.a) * dir;

  const pt = (rOff, tOff) => ({
    x: c.x + ux * (R + rOff) + tx * tOff,
    y: c.y + uy * (R + rOff) + ty * tOff
  });

  const span = Math.min(42 * S, Math.max(24 * S, R * w.arc));

  if (w.shape === 'chevron') {
    // Outward V-Wing Wedge: banks incoming balls sharply sideways around the orbit!
    return [pt(-2 * S, -span), pt(16 * S, 0), pt(-2 * S, span)];
  }

  if (w.shape === 'scoop') {
    // Rotating J-Ladle Catcher Cup:
    // Open outer mouth catches your shot, trailing hook carries it around the orbit,
    // and open leading edge lets Core Gravity tip the ball inward onto the back of the Boss!
    return [
      pt(30 * S, -13 * S),
      pt(24 * S, -24 * S),
      pt(2 * S, -20 * S),
      pt(0 * S, 15 * S)
    ];
  }

  if (w.shape === 'sawtooth') {
    // Multi-faceted Zig-Zag Pinball Bumper!
    return [
      pt(0, -span),
      pt(13 * S, -span * 0.5),
      pt(0, 0),
      pt(13 * S, span * 0.5),
      pt(0, span)
    ];
  }

  return null;
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy;
  if (len2 < 0.001) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  return { x: x1 + t * vx, y: y1 + t * vy };
}

function checkWardHit(x, y, rad) {
  if (phaseActive) return null;
  const c = corePos();
  const dx = x - c.x;
  const dy = y - c.y;
  const d = Math.max(0.1, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const spdMul = slowTimer > 0 ? 0.2 : 1.0;
  const tubeR = 5.4 * S;

  for (const w of wards) {
    const omega = w.iron ? 0 : w.spd * spdMul;

    if (!w.shape || w.shape === 'arc') {
      if (Math.abs(d - w.curR) < rad + tubeR) {
        const diff = Math.atan2(Math.sin(ang - w.a), Math.cos(ang - w.a));
        if (Math.abs(diff) < w.arc) {
          const sign = d >= w.curR ? 1 : -1;
          const nx = (dx / d) * sign;
          const ny = (dy / d) * sign;
          const cx = c.x + (dx / d) * w.curR;
          const cy = c.y + (dy / d) * w.curR;
          return {
            nx,
            ny,
            cx,
            cy,
            pen: rad + tubeR - Math.abs(d - w.curR),
            wallVx: -omega * (cy - c.y),
            wallVy: omega * (cx - c.x),
            shape: 'arc',
            isScoopCradle: false,
            iron: w.iron
          };
        }
      }
      continue;
    }

    // Quick bounding-ring reject before checking polyline segments
    if (Math.abs(d - (w.curR + 12 * S)) > rad + 48 * S) continue;

    const pts = getWardPolyline(w, c);
    if (!pts) continue;

    for (let k = 0; k < pts.length - 1; k++) {
      const cp = closestPointOnSegment(x, y, pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
      const sdx = x - cp.x;
      const sdy = y - cp.y;
      const sdist = Math.hypot(sdx, sdy);
      if (sdist < rad + tubeR && sdist > 0.001) {
        const nx = sdx / sdist;
        const ny = sdy / sdist;
        // Detect if ball is inside the outer J-Scoop cradle (radial distance >= w.curR - 2*S)
        const isScoopCradle = w.shape === 'scoop' && d >= w.curR - 2 * S;
        return {
          nx,
          ny,
          cx: cp.x,
          cy: cp.y,
          pen: rad + tubeR - sdist,
          wallVx: -omega * (cp.y - c.y),
          wallVy: omega * (cp.x - c.x),
          shape: w.shape,
          isScoopCradle,
          iron: w.iron
        };
      }
    }
  }
  return null;
}

function checkPaddleHit(x, y, rad) {
  for (const p of paddles) {
    if (Math.abs(x - p.x) <= p.w / 2 + rad && Math.abs(y - p.y) <= p.h / 2 + rad) {
      return { nx: p.side === -1 ? 1 : -1, ny: -0.2, paddle: p };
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
  triggerFlash('#ffe066', 0.52);
  shake = 18;
  coins += 50;

  spawnPopup(W / 2, corePos().y - 32, '🌟 JACKPOT FRENZY! +50 🪙', '#ffe066', true);
  spawnRing(originX, originY, '#ffe066', 175 * S);
  spawnBurst(originX, originY, '#ffeb3b', 36, 1.45);

  const candidates = [...orbs];
  for (let k = 0; k < 5 && candidates.length > 0; k++) {
    const idx = Math.floor(Math.random() * candidates.length);
    const target = candidates.splice(idx, 1)[0];
    lightningArcs.push({ x1: originX, y1: originY, x2: target.x, y2: target.y, color: '#ffe066', life: 1.0 });
    spawnBurst(target.x, target.y, BALL_STYLES[target.col % BALL_STYLES.length].hi, 14, 1.1);
    const oIdx = orbs.indexOf(target);
    if (oIdx >= 0) orbs.splice(oIdx, 1);
  }

  bossHp = Math.max(0, bossHp - Math.round(maxBossHp * 0.22));
  score += 1500;
}

function triggerLightningWipe(originX, originY, targetColor) {
  sfx.playExplosion();
  triggerFlash('#6ee7ff', 0.42);
  shake = 15;
  spawnPopup(W / 2, corePos().y - 10, '⚡ LIGHTNING COLOR WIPE!', '#85f2ff', true);

  let wiped = 0;
  orbs = orbs.filter((o) => {
    if (!o.stone && o.col === targetColor) {
      wiped++;
      lightningArcs.push({ x1: originX, y1: originY, x2: o.x, y2: o.y, color: '#6ee7ff', life: 1.0 });
      spawnBurst(o.x, o.y, '#85f2ff', 12, 1.0);
      return false;
    }
    return true;
  });

  bossHp = Math.max(0, bossHp - wiped * 5);
  score += wiped * 220;
}

/**
 * Guaranteed Rainbow Prism Burst if a Rainbow Ball lands on an isolated single orb
 * (so spending a Rainbow Booster NEVER duds!)
 */
function triggerRainbowPrismPop(wildIdx) {
  const wOrb = orbs[wildIdx];
  if (!wOrb) return false;
  const oR = orbR();
  const launcher = lastFiredLauncher || getActiveLauncher();

  // Find nearest neighbor orb(s) touching the Rainbow Ball
  const touching = [];
  orbs.forEach((o, idx) => {
    if (idx !== wildIdx && Math.hypot(o.x - wOrb.x, o.y - wOrb.y) <= oR * 2.5) {
      touching.push({ o, idx });
    }
  });

  const targetCol = touching.find((t) => !t.o.stone && t.o.col >= 0)?.o.col ?? wOrb.col;
  const rem = new Set([wildIdx]);
  touching.forEach((t) => rem.add(t.idx));

  // Also zap up to 2 matching-color orbs on the ring so Rainbow always feels magical!
  let zapped = 0;
  orbs.forEach((o, idx) => {
    if (!rem.has(idx) && !o.stone && o.col === targetCol && zapped < 2) {
      rem.add(idx);
      zapped++;
      lightningArcs.push({ x1: wOrb.x, y1: wOrb.y, x2: o.x, y2: o.y, color: '#ff85f2', life: 1.0 });
      spawnBurst(o.x, o.y, BALL_STYLES[targetCol % BALL_STYLES.length].hi, 14, 1.05);
    }
  });

  if (!shotScoredMatch) {
    shotScoredMatch = true;
    streak++;
  }
  zeroMovesTimer = 0;
  if (turnPendingEnd) turnSettleTimer = 0.5;

  combo++;
  sfx.playCombo(combo);
  threeLayer.triggerBossHit();
  spawnBurst(wOrb.x, wOrb.y, '#ffb3ff', 24, 1.2);
  spawnRing(wOrb.x, wOrb.y, '#ffb3ff', 88 * S);

  const dmg = Math.round(rem.size * 5.2 * launcher.powerMul * (lastShotWasBanked ? 1.5 : 1));
  bossHp = Math.max(0, bossHp - dmg);
  score += dmg * 50;
  spawnPopup(wOrb.x, wOrb.y - 14, `🌈 RAINBOW PRISM! -${dmg} HP`, '#ffb3ff', true);

  if (launcher.id !== 'dragon3d') {
    addDragonFury(1);
  }

  orbs = orbs.filter((_, i) => !rem.has(i));
  syncHud();

  if (bossHp <= 0 || (orbs.length === 0 && fallingOrbs.length === 0)) {
    triggerVictory();
  } else {
    resolveT = 0.28;
  }
  return true;
}

/**
 * Pure Match Resolver — called both right after impacts AND continuously whenever balls slide together!
 * Uses per-component localVis for wild/Rainbow orbs so a Rainbow ball is NEVER blocked by an adjacent
 * singleton color AND can bridge multiple color matches simultaneously!
 */
function resolveMatches() {
  if (won || lost) return false;
  const oR = orbR();
  const launcher = lastFiredLauncher || getActiveLauncher();
  const colorVis = new Set();
  const groups = [];

  for (let i = 0; i < orbs.length; i++) {
    const startOrb = orbs[i];
    if (
      colorVis.has(i) ||
      startOrb.stone ||
      startOrb.jackpot ||
      startOrb.lightning ||
      startOrb.nova ||
      startOrb.wild
    ) {
      continue;
    }
    const targetCol = startOrb.col;
    const localVis = new Set([i]);
    const q = [i];
    const grp = [];
    colorVis.add(i);

    while (q.length) {
      const u = q.pop();
      grp.push(u);
      for (let j = 0; j < orbs.length; j++) {
        if (localVis.has(j) || orbs[j].stone || orbs[j].jackpot || orbs[j].lightning) continue;
        const isSameCol = !orbs[j].wild && orbs[j].col === targetCol;
        const isWild = Boolean(orbs[j].wild);
        if (!isSameCol && !isWild) continue;
        if (isSameCol && colorVis.has(j)) continue;

        if (Math.hypot(orbs[u].x - orbs[j].x, orbs[u].y - orbs[j].y) <= oR * 2.34) {
          localVis.add(j);
          if (isSameCol) colorVis.add(j);
          q.push(j);
        }
      }
    }
    if (grp.length >= 3) groups.push({ grp, col: targetCol });
  }

  // Also handle rare case of 2+ Rainbow balls touching 1 colored ball or 3 Rainbow balls together
  if (!groups.length) {
    const freshWildIdx = orbs.findIndex((o) => o.wild && o.freshWild);
    if (freshWildIdx >= 0) {
      orbs[freshWildIdx].freshWild = false;
      return triggerRainbowPrismPop(freshWildIdx);
    }
    if (bossHp <= 0 || (orbs.length === 0 && fallingOrbs.length === 0)) {
      triggerVictory();
    }
    return false;
  }

  orbs.forEach((o) => {
    if (o.freshWild) o.freshWild = false;
  });

  if (!shotScoredMatch) {
    shotScoredMatch = true;
    streak++;
    if (streak === 3) {
      spawnPopup(W / 2, H * 0.22, '🔥🔥 FEVER STREAK! +40% DMG!', '#ffb703', true);
    }
  }

  // Extend settle timers whenever a delayed slide-match pops!
  zeroMovesTimer = 0;
  if (turnPendingEnd) turnSettleTimer = 0.5;

  combo++;
  sfx.playCombo(combo - 1);
  threeLayer.triggerBossHit();
  hitStop = 0.045;

  // Charge Super Dragon Fury (+2 on Trick Shots or Multi-Combos, +1 on normal matches!)
  if (launcher.id !== 'dragon3d') {
    addDragonFury(combo > 1 || lastShotWasBanked ? 2 : 1);
  }

  if (launcher.chillOnHit) {
    slowTimer = Math.max(slowTimer, 2.2);
  }

  const rem = new Set();
  const novas = [];
  let brokeKey = false;
  let jackpotTriggered = null;
  let lightningTriggered = null;

  const feverMul = streak >= 3 ? 1.4 : 1.0;
  const bankMul = lastShotWasBanked ? 1.75 : 1.0;

  groups.forEach(({ grp, col }) => {
    let cx = 0;
    let cy = 0;
    let hitNova = false;

    grp.forEach((idx) => {
      const item = orbs[idx];
      cx += item.x;
      cy += item.y;
      if (item.isKey) brokeKey = true;
      if (item.hp > 1) item.hp--;
      else rem.add(idx);
    });
    cx /= grp.length;
    cy /= grp.length;

    orbs.forEach((o, idx) => {
      if (rem.has(idx)) return;
      const nearMatch = grp.some((gIdx) => Math.hypot(orbs[gIdx].x - o.x, orbs[gIdx].y - o.y) <= oR * 2.55);
      if (!nearMatch) return;
      if (o.nova) {
        hitNova = true;
        rem.add(idx);
      } else if (o.jackpot) {
        jackpotTriggered = { x: o.x, y: o.y };
        rem.add(idx);
      } else if (o.lightning) {
        lightningTriggered = { x: o.x, y: o.y, col };
        rem.add(idx);
      } else if (o.stone) {
        rem.add(idx);
        spawnBurst(o.x, o.y, '#94a3b8', 10, 0.8);
      }
    });

    if (hitNova) {
      orbs.forEach((o, idx) => {
        if (Math.hypot(o.x - cx, o.y - cy) < 68 * S) rem.add(idx);
      });
    } else if (grp.length >= 4) {
      novas.push({ x: cx, y: cy, col });
    }

    const style = BALL_STYLES[col % BALL_STYLES.length];
    spawnBurst(cx, cy, style.hi, 22, combo > 1 ? 1.3 : 1);
    spawnRing(cx, cy, style.hi, 80 * S * launcher.powerMul);
    shake = Math.min(15, 5 + combo * 3);

    const rawDmg = Math.round(
      (grp.length * 3.8 * combo + (hitNova ? 18 : 0)) * launcher.powerMul * feverMul * bankMul
    );
    bossHp = Math.max(0, bossHp - rawDmg);
    score += rawDmg * 45;

    spawnPopup(
      cx,
      cy - 14,
      bankMul > 1
        ? `🏓 BANK COMBO! -${rawDmg} HP`
        : combo > 1
          ? `🔥 ${combo}x CHAIN! -${rawDmg} HP`
          : `💥 -${rawDmg} HP`,
      combo > 1 || bankMul > 1 ? '#ffe066' : '#ffffff',
      combo > 1 || bankMul > 1
    );

    orbs.forEach((o, idx) => {
      if (rem.has(idx)) return;
      const d = Math.hypot(o.x - cx, o.y - cy);
      if (d < 98 * S && d > 1) {
        const f = ((98 * S - d) / (98 * S)) * 165;
        o.vx += ((o.x - cx) / d) * f;
        o.vy += ((o.y - cy) / d) * f;
        o.jelly = 0.8;
      }
    });
  });

  orbs = orbs.filter((_, i) => !rem.has(i));

  if (jackpotTriggered) triggerJackpotSpectacle(jackpotTriggered.x, jackpotTriggered.y);
  if (lightningTriggered) {
    triggerLightningWipe(lightningTriggered.x, lightningTriggered.y, lightningTriggered.col);
  }

  if (brokeKey) {
    const breakableIdx = wards.findIndex((w) => !w.iron);
    if (breakableIdx >= 0) {
      const w = wards.splice(breakableIdx, 1)[0];
      sfx.playExplosion();
      const c = corePos();
      spawnBurst(c.x + Math.cos(w.a) * w.curR, c.y + Math.sin(w.a) * w.curR, '#85f2ff', 28, 1.3);
      spawnPopup(c.x, c.y - 52, '🗝️ KEY SHATTERED GUARD ARM!', '#85f2ff', true);
    }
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

  if (bossHp <= 0 || (orbs.length === 0 && fallingOrbs.length === 0)) {
    triggerVictory();
  } else {
    resolveT = 0.34;
  }
  return true;
}

function triggerVictory() {
  won = true;
  turnPendingEnd = false;
  bossHp = 0;
  winTimer = 0.01;
  const stars = lives === 3 && moves >= 4 ? 3 : lives >= 2 ? 2 : 1;
  const coinReward = 45 + stars * 25 + streak * 10;
  coins += coinReward;
  score += moves * 350;
  saveProgress(level + 1);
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
    btnContinueMoves.classList.add('is-hidden');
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
  const launcher = getActiveLauncher();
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
  const launcher = getActiveLauncher();
  lastFiredLauncher = launcher;
  shotScoredMatch = false;
  shotHitCoreDirect = false;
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
    powerMul: launcher.powerMul,
    isDragonShot: launcher.id === 'dragon3d',
    guardHits: 0,
    banked: false,
    leftSafeZone: false,
    age: 0,
    trail: []
  };

  if (dragonShots > 0) {
    dragonShots--;
  }

  wildActive = false;
  hasFiredThisStage = true;
  turnPendingEnd = true;
  turnSettleTimer = 0.55;
  zeroMovesTimer = 0;
  moves--;
  combo = 0;
  recoil = 11;
  curCol = nxtCol;
  pickSmartColors(false);
  sfx.playLaunch(launcher.powerMul > 1.18);
  spawnBurst(s.x, s.y - 14, launcher.id === 'dragon3d' ? '#ff9900' : '#ffe082', 10, 0.75);
  saveProgress();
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
  manualTuneOverride = false;
  initLevel(level + 1);
});

btnNotify.addEventListener('click', async () => {
  sfx.unlock();
  const res = await notifier.requestAndEnable(level);
  if ((res.granted || res.reason === 'unsupported') && !notifBonusClaimed) {
    notifBonusClaimed = true;
    coins += 100;
    saveProgress();
    sfx.playJackpot();
    spawnPopup(W / 2, corePos().y - 16, '🔔 ALERTS ON! +100 🪙 BONUS!', '#ffe066', true);
  } else if (res.alreadyGranted) {
    sfx.playBooster();
    spawnPopup(W / 2, corePos().y - 16, '📲 Test Alert Sent to Phone!', '#85f2ff', true);
  }
  syncHud();
});

btnTune.addEventListener('click', () => {
  sfx.unlock();
  manualTuneOverride = true;
  const trk = sfx.cycleTrack();
  sfx.playSwap();
  syncHud();
  spawnPopup(W / 2, corePos().y + 52, `🎵 Tune: ${trk.name}`, '#9be8ff', true);
});

btnAudio.addEventListener('click', () => {
  const on = sfx.toggle();
  uiAudioIcon.textContent = on ? '🔊' : '🔇';
});

btnDragonFury.addEventListener('click', () => {
  sfx.unlock();
  if (won || lost) return;
  if (coins >= 60) {
    coins -= 60;
    dragonShots += 3;
    saveProgress();
    sfx.playJackpot();
    triggerFlash('#ffaa00', 0.3);
    spawnBurst(slingPos().x, slingPos().y - 10, '#ffb703', 24, 1.2);
    spawnPopup(W / 2, slingPos().y - 64, '🐉 +3 DRAGON AMMO LOADED!', '#ffe066', true);
    syncHud();
  } else {
    sfx.playSwap();
    spawnPopup(
      W / 2,
      slingPos().y - 56,
      `Need 60 🪙 for +3 Dragon! (Fury ${dragonCharge}/${DRAGON_FURY_MAX})`,
      '#ff8fa3'
    );
  }
});

btnLauncher.addEventListener('click', () => {
  sfx.unlock();
  if (dragonShots > 0) {
    sfx.playSwap();
    spawnPopup(W / 2, slingPos().y - 56, `🐉 SUPER DRAGON ACTIVE (${dragonShots} shots left)!`, '#ffe066', true);
    return;
  }

  const nowMs = performance.now();
  // Confirm 2nd-tap early Coin unlock if user just previewed a locked weapon!
  if (pendingUnlockIdx >= 0 && nowMs < pendingUnlockUntil) {
    const target = BASE_LAUNCHERS[pendingUnlockIdx];
    if (coins >= target.unlockCoins) {
      coins -= target.unlockCoins;
      unlockedLaunchers.push(target.id);
      launcherIdx = pendingUnlockIdx;
      pendingUnlockIdx = -1;
      saveProgress();
      sfx.playJackpot();
      syncHud();
      spawnPopup(W / 2, slingPos().y - 58, `🔓 ${target.name.toUpperCase()} UNLOCKED!`, '#ffe066', true);
      return;
    }
    // Not enough coins — advance past locked weapon back to next unlocked weapon
    const nextIdx = (pendingUnlockIdx + 1) % BASE_LAUNCHERS.length;
    pendingUnlockIdx = -1;
    if (isLauncherUnlocked(nextIdx)) {
      launcherIdx = nextIdx;
      saveProgress();
      sfx.playSwap();
      syncHud();
      const eq = BASE_LAUNCHERS[launcherIdx];
      spawnPopup(W / 2, slingPos().y - 56, `${eq.icon} ${eq.name}: ${eq.perk}`, '#ffe066', true);
      return;
    }
  }

  const candidateIdx = (launcherIdx + 1) % BASE_LAUNCHERS.length;
  if (isLauncherUnlocked(candidateIdx)) {
    pendingUnlockIdx = -1;
    launcherIdx = candidateIdx;
    saveProgress();
    sfx.playSwap();
    syncHud();
    const l = BASE_LAUNCHERS[launcherIdx];
    spawnPopup(W / 2, slingPos().y - 56, `${l.icon} ${l.name}: ${l.perk}`, '#ffe066', true);
  } else {
    const locked = BASE_LAUNCHERS[candidateIdx];
    pendingUnlockIdx = candidateIdx;
    pendingUnlockUntil = nowMs + 3600;
    sfx.playSwap();
    if (coins >= locked.unlockCoins) {
      spawnPopup(
        W / 2,
        slingPos().y - 58,
        `🔒 ${locked.name} (Lv ${locked.unlockLvl}) • Tap again: Buy ${locked.unlockCoins} 🪙!`,
        '#ffe066',
        true
      );
    } else {
      spawnPopup(
        W / 2,
        slingPos().y - 58,
        `🔒 ${locked.name}: Unlocks Free at Lv ${locked.unlockLvl} (or ${locked.unlockCoins} 🪙)`,
        '#9be8ff',
        true
      );
    }
  }
});

btnSlow.addEventListener('click', () => {
  sfx.unlock();
  if (won || lost) return;
  if (boosters.slow <= 0) {
    if (coins >= 40) {
      coins -= 40;
      boosters.slow = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, 'Need 40 🪙 for Freeze!', '#ff8fa3');
      return;
    }
  }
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
  if (boosters.phase <= 0) {
    if (coins >= 50) {
      coins -= 50;
      boosters.phase = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, 'Need 50 🪙 for Pierce!', '#ff8fa3');
      return;
    }
  }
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
  if (boosters.wild <= 0) {
    if (coins >= 50) {
      coins -= 50;
      boosters.wild = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, 'Need 50 🪙 for Rainbow!', '#ff8fa3');
      return;
    }
  }
  if (!wildActive) {
    boosters.wild--;
    wildActive = true;
    sfx.playBooster();
    syncHud();
    spawnPopup(W / 2, corePos().y + 70, '🌈 RAINBOW BALL LOADED!', '#ffb3ff', true);
  }
});

btnSwap.addEventListener('click', swapColors);

btnContinueMoves.addEventListener('click', () => {
  sfx.unlock();
  if (coins >= 50) {
    coins -= 50;
    moves += 5;
    spawnPopup(W / 2, corePos().y + 64, '⏳ +5 EXTRA MOVES!', '#ffe066', true);
  } else {
    moves += 3;
    spawnPopup(W / 2, corePos().y + 64, '🎁 +3 BONUS MOVES!', '#ffe066', true);
  }
  lost = false;
  zeroMovesTimer = 0;
  turnPendingEnd = false;
  winModal.classList.add('is-hidden');
  btnContinueMoves.classList.add('is-hidden');
  pickSmartColors(true);
  sfx.playBooster();
  syncHud();
});

btnNextLevel.addEventListener('click', () => {
  sfx.unlock();
  if (!lost) manualTuneOverride = false;
  initLevel(lost ? level : level + 1);
});

// ============================================================================
// CARTOON-3D RENDERING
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

  if (o.stone) {
    // Dark-Iron Armored Blocker Ball (only destroyed by adjacent blasts or Super Dragon!)
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#94a3b8');
    g.addColorStop(0.5, '#475569');
    g.addColorStop(0.88, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Rivets
    ctx.fillStyle = '#cbd5e1';
    [[-0.45, -0.2], [0.45, -0.2], [0, 0.48]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx * r, ry * r, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (o.jackpot) {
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

    const innerX = p.side === -1 ? p.w / 2 - 3 : -p.w / 2;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(innerX, -p.h * 0.36, 3, p.h * 0.72);
    ctx.restore();
  });

  floatDeflectors.forEach((fd) => {
    ctx.save();
    ctx.translate(fd.x, fd.y);
    ctx.rotate(Math.PI / 4);
    const sz = fd.r * 1.25;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#4a2500';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-sz / 2, -sz / 2, sz, sz, 4);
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
  const l = getActiveLauncher();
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
let lastTime = performance.now();
let loopStarted = false;

function bootBoard() {
  const rect = shell.getBoundingClientRect();
  if (rect.width < 80 || rect.height < 80) {
    requestAnimationFrame(bootBoard);
    return;
  }
  resizeViewport();
  if (!boardReady) {
    relayouting = true;
    initLevel(level);
    relayouting = false;
    boardReady = true;
  }
  if (!loopStarted) {
    loopStarted = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }
}

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => {
    if (!boardReady) return;
    resizeViewport();
  }).observe(shell);
}

requestAnimationFrame(bootBoard);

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

    paddles.forEach((p) => {
      p.x = p.side === -1 ? 18 * S : W - 18 * S;
      p.y = c.y + 38 * S + Math.sin(elapsed * p.spd + p.phase) * (108 * S);
    });
    floatDeflectors.forEach((fd) => {
      fd.x = fd.baseX + Math.sin(elapsed * 1.45 + fd.phase) * (28 * S);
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
      if (!w.iron) w.a += w.spd * spdMul * dt;
      const targetR = outerEdge + (15 + w.ringIdx * 22) * S;
      const minSafeR = outerEdge + (9 + w.ringIdx * 20) * S;
      w.curR = Math.max(minSafeR, w.curR + (targetR - w.curR) * Math.min(1, dt * 10));
    });

    // Real-Time Accelerating Sky-Drop Waves (Lv 9+: drops faster & faster as levels climb; paused by Freeze!)
    if (spec.autoDropSec > 0 && hasFiredThisStage && !won && !lost && slowTimer <= 0 && moves > 0) {
      const prevTick = Math.floor(autoDropTimer * 5);
      autoDropTimer -= dt;
      if (autoDropTimer <= 0) {
        autoDropTimer = spec.autoDropSec;
        if (orbs.length < 44 && bossHp > 0) {
          spawnSkyDropBalls(spec.dropCount);
          sfx.playSwap();
        }
        syncHud();
      } else if (Math.floor(autoDropTimer * 5) !== prevTick) {
        syncHud();
      }
    }

    // Cluster Max-Size Overload Penalty. A short grace covers the frame where
    // Android applies fullscreen insets and the board is rebuilt.
    if (orbitGrace > 0) {
      orbitGrace = Math.max(0, orbitGrace - dt);
    } else if (!won && outerEdge > dangerR()) {
      overloadTimer += dt;
      if (overloadTimer >= 1.6) {
        overloadTimer = 0;
        orbs.sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y));
        const vented = orbs.splice(0, Math.min(4, orbs.length));
        vented.forEach((vo) => spawnBurst(vo.x, vo.y, '#ff4d6a', 10, 0.9));
        loseHeart('Cluster Exceeded Max Orbit!');
      }
    } else {
      overloadTimer = Math.max(0, overloadTimer - dt * 2);
    }

    // Falling Sky-Drop Reinforcements (accelerate with level dropSpeedMul!)
    const fallMul = spec.dropSpeedMul || 1;
    for (let i = fallingOrbs.length - 1; i >= 0; i--) {
      const fo = fallingOrbs[i];
      const dx = c.x - fo.x;
      const dy = c.y - fo.y;
      const d = Math.max(20, Math.hypot(dx, dy));
      fo.vx += (dx / d) * 520 * fallMul * S * dt;
      fo.vy += (dy / d) * 520 * fallMul * S * dt;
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
          jackpot: false,
          lightning: false,
          stone: false,
          nova: false,
          wild: false,
          hp: 1,
          jelly: 0.9
        });
        sfx.playBounce();
        fallingOrbs.splice(i, 1);
        resolveT = Math.max(resolveT, 0.14);
      }
    }

    // Active Shot Physics (3 sub-steps per frame for crisp Scoop cradle carry & angled V-Wing bounces!)
    if (shot) {
      shot.age += dt;
      const subSteps = 3;
      const sdt = dt / subSteps;

      for (let sub = 0; sub < subSteps && shot; sub++) {
        if (shot.y < s.y - 52 * S) shot.leftSafeZone = true;

        const dx = c.x - shot.x;
        const dy = c.y - shot.y;
        const d2 = Math.max(900, dx * dx + dy * dy);
        const d = Math.sqrt(d2);
        shot.vx += (dx / d) * (GM / d2) * sdt;
        shot.vy += (dy / d) * (GM / d2) * sdt;
        shot.x += shot.vx * sdt;
        shot.y += shot.vy * sdt;

        if (sub === subSteps - 1) {
          shot.trail.push({ x: shot.x, y: shot.y });
          if (shot.trail.length > 16) shot.trail.shift();
        }

        // 1. Side Pong Bat Bounce (Rewards Bank-Shot Skill with 1.75x Damage!)
        const padHit = checkPaddleHit(shot.x, shot.y, oR);
        if (padHit) {
          shot.vx = Math.abs(shot.vx) * padHit.nx * 1.1;
          shot.vy -= 42 * S;
          shot.x += padHit.nx * 6;
          shot.banked = true;
          shot.guardHits = 0;
          lastShotWasBanked = true;
          sfx.playPaddleBank();
          spawnBurst(shot.x, shot.y, '#38bdf8', 12, 0.85);
          spawnPopup(shot.x - padHit.nx * 36, shot.y, '🏓 BANK SHOT!', '#85f2ff', true);
        }

        // 2. Floating Mid-Field Deflector Bounce
        const fdHit = checkFloatDeflectorHit(shot.x, shot.y, oR);
        if (fdHit) {
          const dot = shot.vx * fdHit.nx + shot.vy * fdHit.ny;
          if (dot < 0) {
            shot.vx -= 1.9 * dot * fdHit.nx;
            shot.vy -= 1.9 * dot * fdHit.ny;
          }
          shot.x += fdHit.nx * 4;
          shot.y += fdHit.ny * 4;
          sfx.playBounce();
          spawnBurst(shot.x, shot.y, '#ffe066', 8, 0.7);
        }

        // 3. Shaped Guard Arm Deflection & Rotating Scoop Catch-and-Tip Physics!
        if (!shot.phase) {
          const wn = checkWardHit(shot.x, shot.y, oR);
          if (wn) {
            // Push cleanly out of guard tube surface
            shot.x += wn.nx * (wn.pen + 0.6);
            shot.y += wn.ny * (wn.pen + 0.6);

            const relVx = shot.vx - wn.wallVx;
            const relVy = shot.vy - wn.wallVy;
            const relDot = relVx * wn.nx + relVy * wn.ny;

            if (wn.isScoopCradle) {
              // Cushioned Catcher Scoop! Absorbs bounce & carries the ball around the orbit until it tips inward!
              if (relDot < 0) {
                const rest = 0.28;
                shot.vx = wn.wallVx + (relVx - (1 + rest) * relDot * wn.nx) * 0.92;
                shot.vy = wn.wallVy + (relVy - (1 + rest) * relDot * wn.ny) * 0.92;
              }
              shot.guardHits = 0;
              shot.banked = true;
              lastShotWasBanked = true;
              if (!shot.scooped) {
                shot.scooped = true;
                sfx.playPaddleBank();
                spawnBurst(shot.x, shot.y, '#fde047', 12, 0.85);
                spawnPopup(shot.x, shot.y - 12, '🥄 SCOOP CATCH!', '#fde047', true);
              }
            } else {
              if (relDot < 0) {
                const rest = wn.shape === 'chevron' || wn.shape === 'sawtooth' ? 0.92 : 0.88;
                shot.vx = wn.wallVx + relVx - (1 + rest) * relDot * wn.nx;
                shot.vy = wn.wallVy + relVy - (1 + rest) * relDot * wn.ny;
                sfx.playBounce();
                spawnBurst(shot.x, shot.y, wn.iron ? '#cbd5e1' : WORLDS[worldIdx].bumperHi, 7, 0.65);
              }
              if (!shot.scooped) shot.guardHits++;
            }
          }
        }

        // 4. Deflected-Back Penalty (bounced off Guard & knocked back below danger line!)
        if (shot.leftSafeZone && shot.guardHits > 0 && !shot.scooped && shot.y > s.y - 26 * S && shot.vy > 20) {
          phaseActive = false;
          shot = null;
          loseHeart('Deflected Back by Guard!');
          resolveT = 0.05;
          break;
        }

        // 5. Check Direct Core Weak-Spot Hit OR Ball Stack Impact!
        const hitBareCore = d <= cR + oR + 2;
        let hitOrb = false;
        let hitCol = shot.col;
        let snipedJackpot = false;
        let snipedLightning = null;

        if (!hitBareCore) {
          for (let k = 0; k < orbs.length; k++) {
            const o = orbs[k];
            if (Math.hypot(o.x - shot.x, o.y - shot.y) <= oR * 2.02) {
              if (o.jackpot) {
                snipedJackpot = true;
                orbs.splice(k, 1);
                hitOrb = true;
                break;
              }
              if (o.lightning) {
                snipedLightning = o.col;
                orbs.splice(k, 1);
                hitOrb = true;
                break;
              }

              // Super Dragon Launcher OR Rainbow Ball hitting Stone Blocker!
              if (shot.wild && o.stone) {
                sfx.playSmashThrough();
                spawnBurst(o.x, o.y, '#ffb3ff', 16, 1.15);
                orbs.splice(k, 1);
                break;
              }

              if (shot.smashesLeft > 0 && (o.stone || (o.col !== shot.col && !shot.wild))) {
                shot.smashesLeft--;
                sfx.playSmashThrough();
                spawnBurst(o.x, o.y, o.stone ? '#94a3b8' : BALL_STYLES[o.col % BALL_STYLES.length].hi, 16, 1.15);
                spawnPopup(o.x, o.y - 10, '🐉 LAYER SMASH!', '#ffb703');
                orbs.splice(k, 1);
                shot.vx *= 0.82;
                shot.vy *= 0.82;
                break;
              }

              hitOrb = true;
              o.vx += shot.vx * 0.22;
              o.vy += shot.vy * 0.22;
              o.jelly = 0.75;
              if (shot.wild || o.nova) hitCol = o.col >= 0 ? o.col : shot.col;
              break;
            }
          }
        }

        if (hitBareCore) {
          phaseActive = false;
          shotHitCoreDirect = true;
          streak++;
          const trickMul = shot.scooped ? 1.75 : shot.banked ? 1.65 : 1;
          const wildMul = shot.wild ? 1.35 : 1;
          const critDmg = Math.round(34 * (shot.powerMul || 1) * trickMul * wildMul * (streak >= 3 ? 1.35 : 1));
          bossHp = Math.max(0, bossHp - critDmg);
          score += critDmg * 60;
          if (!shot.isDragonShot) addDragonFury(2);

          threeLayer.triggerBossHit();
          sfx.playExplosion();
          hitStop = 0.06;
          shake = 14;
          triggerFlash('#ffe066', 0.35);
          spawnBurst(shot.x, shot.y, '#ffd84d', 26, 1.3);
          spawnRing(c.x, c.y, '#ffd84d', 95 * S);
          spawnPopup(
            c.x,
            c.y - 24,
            shot.scooped ? `🥄 SCOOP CORE CRIT! -${critDmg} HP!` : `🎯 DIRECT CORE CRIT! -${critDmg} HP!`,
            '#ffe066',
            true
          );

          shot = null;
          syncHud();
          resolveT = 0.08;
          break;
        } else if (hitOrb) {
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
            freshWild: Boolean(shot.wild),
            stone: false,
            nova: false,
            hp: 1,
            jelly: 1.0
          });
          shot = null;
          if (snipedJackpot) {
            shotScoredMatch = true;
            streak++;
            triggerJackpotSpectacle(sx, sy);
          }
          if (snipedLightning !== null) {
            shotScoredMatch = true;
            streak++;
            triggerLightningWipe(sx, sy, snipedLightning);
          }
          syncHud();
          resolveT = 0.08;
          break;
        } else if (shot.age > 5.4 || shot.x < -75 || shot.x > W + 75 || shot.y < -105 || shot.y > H + 75) {
          phaseActive = false;
          shot = null;
          resolveT = 0.04;
          break;
        }
      }
    }

    // Orbiting Cluster Rotation + Spherical Gravity + 4-Pass Packing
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

    // 1. Continuous Valley-Slide Match Detector:
    // Whenever 3+ same-color balls slowly roll or slide together into contact, pop them right away!
    if (hasFiredThisStage && !won && !lost && resolveT <= 0) {
      slideCheckTimer -= dt;
      if (slideCheckTimer <= 0) {
        slideCheckTimer = 0.13;
        resolveMatches();
      }
    }

    // 2. Turn-End Settle Handler:
    // Waits until shot impacts + delayed valley slides finish before ticking sky-drop counter
    if (turnPendingEnd && !shot && resolveT <= 0 && !won && !lost) {
      turnSettleTimer -= dt;
      if (turnSettleTimer <= 0) {
        resolveMatches();
        if (resolveT <= 0 && !won && !lost) {
          finishPlayerTurn();
        }
      }
    }

    // 3. Bulletproof 0-Moves Watchdog:
    // Guarantees Out-of-Moves modal always triggers cleanly once shots, slides & cascades finish!
    if (moves <= 0 && !shot && fallingOrbs.length === 0 && !turnPendingEnd && resolveT <= 0 && !won && !lost) {
      zeroMovesTimer += dt;
      if (zeroMovesTimer >= 0.85) {
        resolveMatches();
        if (!won && !lost && resolveT <= 0) {
          if (bossHp <= 0 || orbs.length === 0) {
            triggerVictory();
          } else {
            showOutOfMovesModal();
          }
        }
      }
    } else {
      zeroMovesTimer = 0;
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
  const launcher = getActiveLauncher();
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

  const boardGrad = ctx.createRadialGradient(c.x, c.y, cR * 0.5, c.x, c.y, dangerR() + 16);
  boardGrad.addColorStop(0, 'rgba(7, 18, 42, 0.55)');
  boardGrad.addColorStop(0.82, 'rgba(7, 18, 42, 0.36)');
  boardGrad.addColorStop(1, 'rgba(7, 18, 42, 0)');
  ctx.fillStyle = boardGrad;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR() + 16, 0, Math.PI * 2);
  ctx.fill();

  const isOverloaded = overloadTimer > 0;
  ctx.strokeStyle = isOverloaded ? '#ff294d' : 'rgba(255, 255, 255, 0.16)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = isOverloaded ? 3.2 : 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, dangerR(), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (shot && shot.guardHits > 0) {
    ctx.strokeStyle = 'rgba(255, 59, 92, 0.72)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(24, s.y - 26 * S);
    ctx.lineTo(W - 24, s.y - 26 * S);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Glowing Golden Weak-Spot Ring around 3D Boss Core (signals direct Core Crits!)
  if (!won) {
    ctx.strokeStyle = 'rgba(255, 214, 70, 0.72)';
    ctx.lineWidth = 3.2 * S;
    ctx.beginPath();
    ctx.arc(c.x, c.y, cR, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPongPaddlesAndFloatPegs();

  // Cartoon-3D Beveled Expanding Guard Bumpers (Arcs, V-Wings, Catcher Scoops & Sawtooth Bumpers!)
  if (!won) {
    wards.forEach((w) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(c.x, c.y, w.curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = phaseActive ? 0.35 : 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (!w.shape || w.shape === 'arc') {
        ctx.strokeStyle = w.iron ? '#0f172a' : world.bumperStroke;
        ctx.lineWidth = 11.5 * S;
        ctx.beginPath();
        ctx.arc(c.x, c.y, w.curR, w.a - w.arc, w.a + w.arc);
        ctx.stroke();

        ctx.strokeStyle = w.iron ? '#64748b' : world.bumperMid;
        ctx.lineWidth = 7.2 * S;
        ctx.stroke();

        ctx.strokeStyle = w.iron ? '#e2e8f0' : world.bumperHi;
        ctx.lineWidth = 2.5 * S;
        ctx.stroke();
      } else {
        const pts = getWardPolyline(w, c);
        if (pts && pts.length >= 2) {
          const isScoop = w.shape === 'scoop';
          const isChevron = w.shape === 'chevron';

          // Soft golden catch-zone glow inside Catcher Scoops so players spot the pocket immediately!
          if (isScoop) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.17)';
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
            ctx.closePath();
            ctx.fill();
          }

          const tracePoly = () => {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
            ctx.stroke();
          };

          ctx.strokeStyle = isScoop ? '#064e3b' : isChevron ? '#1e1b4b' : world.bumperStroke;
          ctx.lineWidth = 12 * S;
          tracePoly();

          ctx.strokeStyle = isScoop ? '#10b981' : isChevron ? '#38bdf8' : world.bumperMid;
          ctx.lineWidth = 7.6 * S;
          tracePoly();

          ctx.strokeStyle = isScoop ? '#fef08a' : isChevron ? '#e0f2fe' : world.bumperHi;
          ctx.lineWidth = 2.6 * S;
          tracePoly();

          // Cartoon-3D corner rivets on V-Wings, Scoops & Sawtooth Bumpers
          pts.forEach((pt, idx) => {
            if (idx === 0 || idx === pts.length - 1) return;
            ctx.fillStyle = isScoop ? '#fde047' : '#ffffff';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.8 * S, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }
      ctx.restore();
    });
  }

  for (const o of orbs) {
    const wave = o.jelly > 0 ? Math.sin(o.jelly * 18) * o.jelly * 0.22 : 0;
    drawCartoon3DBall(o.x, o.y, oR, o, now, 1 + wave, 1 - wave * 0.85, 0);
  }
  for (const fo of fallingOrbs) {
    drawCartoon3DBall(fo.x, fo.y, oR, fo, now, 0.94, 1.06, 0);
  }

  // Curved Orbital Trajectory Dots (with V-Wing Ricochet & Golden Scoop Catch Previews!)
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
    let previewScooped = false;
    let wardBounces = 0;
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
        vx = Math.abs(vx) * pad.nx * 1.1;
        vy -= 42 * S;
        px += pad.nx * 6;
        previewBanked = true;
      }

      const fd = checkFloatDeflectorHit(px, py, oR * 0.8);
      if (fd) {
        const dot = vx * fd.nx + vy * fd.ny;
        vx -= 1.9 * dot * fd.nx;
        vy -= 1.9 * dot * fd.ny;
      }

      const wn = checkWardHit(px, py, oR * 0.72);
      let stopHere = false;
      if (wn) {
        if (wn.isScoopCradle) {
          previewScooped = true;
          stopHere = true;
        } else if ((wn.shape === 'chevron' || wn.shape === 'sawtooth') && wardBounces < 1) {
          // Preview angled bank ricochet off V-Wing / Sawtooth guard!
          const dot = vx * wn.nx + vy * wn.ny;
          if (dot < 0) {
            vx -= 1.9 * dot * wn.nx;
            vy -= 1.9 * dot * wn.ny;
          }
          px += wn.nx * (wn.pen + 2);
          py += wn.ny * (wn.pen + 2);
          previewBanked = true;
          wardBounces++;
        } else {
          stopHere = true;
        }
      }

      if (i % 2 === 0) {
        const dotR = stopHere ? 5.6 * S : (4.5 - (i / launcher.aimSteps) * 2.0) * S;
        ctx.globalAlpha = (1 - i / launcher.aimSteps) * 0.95;
        ctx.fillStyle = previewScooped
          ? '#fde047'
          : stopHere
            ? '#ff3b5c'
            : wildActive
              ? `hsl(${(i * 22 + now * 0.25) % 360}, 95%, 68%)`
              : previewBanked
                ? '#38bdf8'
                : '#ffffff';
        ctx.strokeStyle = previewScooped ? '#064e3b' : stopHere ? '#590012' : st.stroke;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (stopHere || d < cR + oR || orbs.some((o) => Math.hypot(o.x - px, o.y - py) < oR * 1.92)) {
        break;
      }
    }
    ctx.globalAlpha = 1;
  }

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
