import './style.css';
import { MORE_GAMES } from './data/moreGames.js';
import { ThreeTouchLayer } from './engine/threeTouchLayer.js';
import { sfx } from './audio/synth.js';
import { RetentionNotifier } from './services/notifications.js';
import { TUTORIAL_SLIDES, TutorialDemoPlayer } from './tutorialDemos.js';
import * as monetization from './services/monetization.js';
import { recordWinAndMaybeAsk, openStoreListingForReview } from './services/review.js';
import { presentAstraShare } from './services/share.js';
import {
  getShareRewardState,
  grantShareReward,
  onShareRewardChange,
  refreshShareReward,
  shareStatusCopy
} from './services/shareReward.js';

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

const btnStagePrev = document.getElementById('btn-stage-prev');
const btnStageSelect = document.getElementById('btn-stage-select');
const btnStageCycle = document.getElementById('btn-stage-cycle');
const btnMenu = document.getElementById('btn-menu');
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
const badgeSwap = document.getElementById('badge-swap');

const objectiveBanner = document.getElementById('objective-banner');
const objectiveText = document.getElementById('objective-text');
const btnExitTutorial = document.getElementById('btn-exit-tutorial');

const mainMenu = document.getElementById('main-menu');
const btnMenuPlay = document.getElementById('btn-menu-play');
const btnMenuLevels = document.getElementById('btn-menu-levels');
const btnMenuTutorial = document.getElementById('btn-menu-tutorial');
const btnMenuPractice = document.getElementById('btn-menu-practice');

const levelSelectModal = document.getElementById('level-select-modal');
const lvlUnlockedPill = document.getElementById('lvl-unlocked-pill');
const btnLvlClose = document.getElementById('btn-lvl-close');
const btnJumpLatest = document.getElementById('btn-jump-latest');
const levelGrid = document.getElementById('level-grid');

const tutorialModal = document.getElementById('tutorial-modal');
const tutStepPill = document.getElementById('tut-step-pill');
const tutTitle = document.getElementById('tut-title');
const tutDemoCanvas = document.getElementById('tutorial-demo-canvas');
const tutDesc = document.getElementById('tut-desc');
const tutDots = document.getElementById('tut-dots');
const btnTutClose = document.getElementById('btn-tut-close');
const btnTutPrev = document.getElementById('btn-tut-prev');
const btnTutNext = document.getElementById('btn-tut-next');
const btnTutTry = document.getElementById('btn-tut-try');

const winModal = document.getElementById('win-modal');
const winStars = document.getElementById('win-stars');
const winHeading = document.getElementById('win-heading');
const winSub = document.getElementById('win-sub');
const winScoreVal = document.getElementById('win-score-val');
const btnContinueMoves = document.getElementById('btn-continue-moves');
const btnNextLevel = document.getElementById('btn-next-level');
const btnRevive = document.getElementById('btn-revive');
const btnRemoveAds = document.getElementById('btn-remove-ads');
const btnRemoveAdsFail = document.getElementById('btn-remove-ads-fail');
const shareAdFreeCard = document.getElementById('share-adfree-card');
const btnShareAdFree = document.getElementById('btn-share-adfree');
const shareAdFreeStatus = document.getElementById('share-adfree-status');
const btnShareAdFreeFail = document.getElementById('btn-share-adfree-fail');
const shareAdFreeStatusFail = document.getElementById('share-adfree-status-fail');
const storeLinks = document.getElementById('store-links');
const btnRestorePurchases = document.getElementById('btn-restore-purchases');
const btnPrivacyOptions = document.getElementById('btn-privacy-options');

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
    unlockCoins: 400,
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
    unlockCoins: 800,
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

let coins = typeof saved?.coins === 'number' ? saved.coins : 100;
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

const MAX_SWAPS_PER_STAGE = 3;
let swapsLeft = MAX_SWAPS_PER_STAGE;
let menuOpen = true;
let lostByLives = false;
let reviveUsedThisStage = false;
// Extra moves: +3 per rescue, and the price doubles each time within one attempt.
const CONTINUE_MOVES = 3;
const CONTINUE_BASE_COST = 150;
// Coin economy. A win pays roughly 15-35, so one booster is several levels of saving.
const COST_FREEZE = 100;
const COST_PIERCE = 120;
const COST_RAINBOW = 120;
const COST_DRAGON = 200;
const JACKPOT_COINS = 15;
const NOTIFY_BONUS_COINS = 50;
const winCoins = (stars, streakNow) => 10 + stars * 5 + Math.min(streakNow, 5) * 2;
let continuesThisAttempt = 0;
const continueCost = () => CONTINUE_BASE_COST * 2 ** continuesThisAttempt;
let tutorialModalOpen = false;
let levelSelectOpen = false;
let isTrainingMode = false;
let trainingPhase = 0;
let savedCampaignLevel = level;

let orbs = [];
let fallingOrbs = [];
let wards = [];
let paddles = [];
let floatDeflectors = [];
let warpPipes = [];
let spirals = [];
let linkPulses = [];
let shieldOpenTimer = 0;
let guardStunTimer = 0;
let scoopMagnetTimer = 0;
let paddleSuperTimer = 0;
let guardReverseSign = 1;
let lightningArcs = [];
let shot = null;

let curCol = 0;
let nxtCol = 1;
let dragging = false;
let aimCancelled = false;
let dragMovedEnough = false;
let dragStartedAbove = false;
let aimPowerFrac = 0;
let aimVel = { x: 0, y: 0 };
let combo = 0;
let resolveT = 0;
let playerMatchWindow = 0;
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

function saveProgress(overrideLevel = isTrainingMode ? savedCampaignLevel : level) {
  const safeLvl = isTrainingMode ? savedCampaignLevel : overrideLevel;
  highestLevel = Math.max(highestLevel, safeLvl);
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        level: safeLvl,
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
  // Rotate across all 10 Mythic Worlds every 2 stages
  const wIdx = Math.floor((lvl - 1) / 2) % WORLDS.length;
  const cycle = (lvl - 1) % 5; // 0:Flow, 1:Flow+, 2:Skill, 3:HardSpike/Bank, 4:PinataBoss

  const isPinata = cycle === 4 && lvl >= 5;
  const isBankStage = lvl >= 9 && cycle === 3;

  // Pong Bats on dedicated skill/bank stages; Tunnels & Spirals only on select non-bat feature levels!
  const hasPaddles = lvl === 3 || isBankStage || (lvl >= 7 && (cycle === 1 || cycle === 3));
  const hasPipes = !hasPaddles && (lvl === 5 || (lvl >= 11 && lvl % 6 === 5));
  const hasSpirals = !hasPaddles && !hasPipes && (lvl === 8 || (lvl >= 15 && lvl % 7 === 1));
  const hasFloatPegs = !hasPaddles && (lvl === 6 || (lvl >= 12 && lvl % 5 === 2));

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
          ? 17
          : Math.min(42, Math.round(17 + lvl * 0.85 + (cycle === 3 ? 3 : 0)));

  const maxMoves = isPinata ? 18 : lvl <= 4 ? 18 : Math.max(13, 18 - Math.floor(lvl / 18));

  let bossMaxHp;
  if (lvl === 1) bossMaxHp = 48;
  else if (lvl === 2) bossMaxHp = 68;
  else if (lvl === 3) bossMaxHp = 84;
  else if (lvl <= 10) bossMaxHp = 80 + lvl * 11;
  else bossMaxHp = Math.round(165 + (lvl - 10) * 6.5 + (cycle === 3 ? 25 : 0));

  const clusterSpin =
    lvl >= 8 && (cycle === 2 || lvl >= 18)
      ? (lvl % 2 === 0 ? -1 : 1) * Math.min(0.52, 0.16 + (lvl - 8) * 0.008)
      : 0;

  const dropEvery = lvl <= 4 ? 0 : lvl <= 8 ? 4 : lvl <= 14 ? 3 : 2;
  const dropCount = lvl < 9 ? 1 : lvl < 24 ? 2 : 3;
  const autoDropSec = lvl < 10 ? 0 : Math.max(3.4, 11.2 - (lvl - 10) * 0.22);
  const dropSpeedMul = 1 + Math.min(1.25, lvl * 0.024);

  const baseSpd = Math.min(2.05, 0.72 + lvl * 0.024);
  const wardDefs = [];

  if (lvl === 1) {
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.34, spd: baseSpd, a: 1.4, iron: false });
  } else if (lvl === 2) {
    // Lv 2: Catcher Scoop Debut! Catch & drop onto the top of the round!
    wardDefs.push({ ringIdx: 0, shape: 'scoop', arc: 0.44, spd: -0.92, a: 1.15, iron: false });
  } else if (lvl === 3) {
    // Lv 3: Linked Pong Bats + Bottom Guard Arc (hitting Bat retracts/stuns Guard!)
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.44, spd: baseSpd * 0.85, a: Math.PI * 0.5, iron: false });
  } else if (lvl <= 5) {
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: 0.38, spd: baseSpd, a: 0.9, iron: false });
    wardDefs.push({ ringIdx: 0, shape: 'scoop', arc: 0.42, spd: -baseSpd * 0.95, a: 3.9, iron: false });
  } else if (lvl <= 8) {
    wardDefs.push({ ringIdx: 0, shape: 'chevron', arc: 0.4, spd: baseSpd, a: 0.8, iron: false });
    wardDefs.push({ ringIdx: 0, shape: 'scoop', arc: 0.42, spd: -baseSpd, a: 3.94, iron: false });
  } else if (isBankStage) {
    const ironArc = Math.min(0.62, 0.46 + (lvl - 9) * 0.004);
    wardDefs.push({ ringIdx: 0, shape: 'arc', arc: ironArc, spd: 0, a: Math.PI * 0.5, iron: true });
    wardDefs.push({ ringIdx: 1, shape: 'scoop', arc: 0.42, spd: -baseSpd * 0.92, a: 1.1, iron: false });
  } else if (lvl < 14) {
    const sA = cycle === 2 ? 'chevron' : 'scoop';
    const sB = cycle === 0 || cycle === 4 ? 'arc' : 'chevron';
    wardDefs.push({ ringIdx: 0, shape: sA, arc: 0.4, spd: -baseSpd, a: 0.8, iron: false });
    wardDefs.push({ ringIdx: 0, shape: sB, arc: 0.38, spd: baseSpd, a: 3.6, iron: false });
  } else {
    const innerShapeA = cycle % 2 === 0 ? 'sawtooth' : 'chevron';
    const innerShapeB = cycle === 2 ? 'arc' : 'chevron';
    wardDefs.push({ ringIdx: 0, shape: innerShapeA, arc: 0.4, spd: baseSpd, a: 0.8, iron: false });
    wardDefs.push({ ringIdx: 0, shape: innerShapeB, arc: 0.38, spd: baseSpd, a: 3.94, iron: false });
    wardDefs.push({ ringIdx: 1, shape: 'scoop', arc: 0.42, spd: -baseSpd * 0.94, a: 1.6, iron: false });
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
    hasPipes,
    hasSpirals,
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

function updateObjectiveBanner() {
  if (!objectiveBanner || !objectiveText) return;
  if (isTrainingMode) {
    objectiveBanner.classList.remove('is-hidden');
    btnExitTutorial.classList.remove('is-hidden');
    if (trainingPhase === 0) {
      objectiveText.textContent = '🎓 STEP 1/3: Match 3 orbs (use ⇄ Swap if needed) & hit the golden Boss Core!';
    } else if (trainingPhase === 1) {
      objectiveText.textContent = '🥄 STEP 2/3: Shoot into the glowing Scoop cup when open—it carries & drops on top!';
    } else {
      objectiveText.textContent = '🏓🎺 STEP 3/3: Aim at Pong Bats (watch 🎯 LOCK!), Warp Pipe, or Spiral to finish Boss!';
    }
    return;
  }

  btnExitTutorial.classList.add('is-hidden');
  let tip = '';
  if (level === 1) {
    tip = '🎯 GOAL: Match 3+ orbs to carve a gap, then hit the golden 3D Boss Core!';
  } else if (level === 2) {
    tip = '🥄 CATCHER SCOOP: Shoot into the open cup—it catches & drops on top of the round!';
  } else if (level === 3) {
    tip = '🏓 PONG BATS: Aim at a moving bat—fire when 🎯 TARGET LOCK lights up!';
  } else if (level === 5) {
    tip = '🎺 WARP PIPE: Shoot into the upper IN pipe to pop out behind guards!';
  } else if (level === 6) {
    tip = '⚙️ GEAR SWITCH: Bounce off switches to stun guards & magnetize scoops!';
  } else if (level === 8) {
    tip = '🌀 SPIRAL VORTEX: Shoot into the swirl to slingshot out & flip guard spin!';
  } else if (spec.isBankStage) {
    tip = '🛡️ IRON SHIELD: Hit Linked Pong Bats (cracks shield!) or use the Scoop!';
  }

  if (tip) {
    objectiveText.textContent = tip;
    objectiveBanner.classList.remove('is-hidden');
  } else {
    objectiveBanner.classList.add('is-hidden');
  }
}

function syncHud() {
  uiMoves.textContent = `${moves}`;
  const world = WORLDS[worldIdx];
  const pct = getShieldPct();
  // The banner is only ~60px wide on a phone, so the label stays short;
  // the full stage name lives in the tooltip and the level picker.
  const stageName = isTrainingMode
    ? 'PRACTICE'
    : spec.isBankStage
      ? 'BANK SHOT'
      : spec.isPinata
        ? 'PINATA BOSS'
        : world.name.toUpperCase();
  uiStageLabel.textContent = isTrainingMode
    ? `🎓 ${trainingPhase + 1}/3`
    : level <= TOTAL_CAMPAIGN_LEVELS
      ? `LV ${level}`
      : `LV ${level}★`;
  btnStageSelect.title = `${stageName} • Tap to choose any Level`;
  uiShieldFill.style.width = `${pct}%`;
  const shieldRoomy = uiShieldText.clientWidth === 0 || uiShieldText.clientWidth >= 76;
  uiShieldText.textContent =
    bossHp <= 0 ? (shieldRoomy ? 'SHATTERED!' : 'DONE!') : shieldRoomy ? `BOSS ${pct}%` : `${pct}%`;
  uiCoins.textContent = `${coins}`;

  if (btnMenuPlay) {
    btnMenuPlay.textContent = `PLAY LEVEL ${isTrainingMode ? savedCampaignLevel : level} ▸`;
  }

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
  if (badgeSwap) badgeSwap.textContent = `${swapsLeft}`;

  btnSlow.classList.toggle('is-armed', slowTimer > 0);
  btnPhase.classList.toggle('is-armed', phaseActive);
  btnWild.classList.toggle('is-armed', wildActive);
  btnSwap.classList.toggle('is-depleted', swapsLeft <= 0);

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
    uiDragonSub.textContent = `ACTIVE! +3 (${COST_DRAGON}🪙)`;
  } else {
    badgeLauncher.classList.add('is-hidden');
    btnDragonFury.classList.remove('is-active');
    uiDragonStatus.textContent = `${dragonCharge}/${DRAGON_FURY_MAX}`;
    uiDragonFill.style.width = `${Math.min(100, (dragonCharge / DRAGON_FURY_MAX) * 100)}%`;
    uiDragonSub.textContent = `+3 (${COST_DRAGON}🪙)`;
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

/**
 * Picks a disruptive, non-matching armor color for enemy Sky-Drop balls so they ALWAYS
 * thicken/block the Boss shield ("adding to the problem") and NEVER auto-match or cause wins!
 */
function pickDisruptiveArmorColor(x, y, oR, colorCount, existingOrbs, ignoreOrb = null) {
  const touchReach = oR * 2.55;
  const nearReach = oR * 3.2;
  const directCounts = new Array(colorCount).fill(0);
  const chainRisk = new Array(colorCount).fill(0);

  for (const other of existingOrbs) {
    if (other === ignoreOrb || other.stone || other.jackpot || other.lightning || other.col < 0) continue;
    const d = Math.hypot(other.x - x, other.y - y);
    if (d <= nearReach) {
      const c = other.col % colorCount;
      if (d <= touchReach) directCounts[c]++;
      chainRisk[c]++;
      for (const third of existingOrbs) {
        if (third === ignoreOrb || third === other || third.col !== other.col) continue;
        if (Math.hypot(third.x - other.x, third.y - other.y) <= touchReach) {
          chainRisk[c] += 3; // Strictly forbid completing any 3-match!
        }
      }
    }
  }

  // Strongly prefer colors with ZERO touching neighbors so dropped balls block existing pairs!
  const blockerColors = [];
  const safeColors = [];
  for (let c = 0; c < colorCount; c++) {
    if (directCounts[c] === 0 && chainRisk[c] < 2) {
      blockerColors.push(c);
    }
    if (chainRisk[c] < 2 && directCounts[c] < 2) {
      safeColors.push(c);
    }
  }

  if (blockerColors.length > 0) {
    return blockerColors[Math.floor(Math.random() * blockerColors.length)];
  }
  if (safeColors.length > 0) {
    return safeColors[Math.floor(Math.random() * safeColors.length)];
  }
  let bestCol = 0;
  for (let c = 1; c < colorCount; c++) {
    if (chainRisk[c] < chainRisk[bestCol]) bestCol = c;
  }
  return bestCol;
}

function setupBoardContraptions(c, outer) {
  wards = spec.wardDefs.map((w) => ({
    ...w,
    curR: outer + (15 + w.ringIdx * 22) * S,
    carryingShot: false,
    tipAnim: 0
  }));

  paddles = [];
  if (spec.hasPaddles) {
    const padSpeed = Math.min(2.05, 1.35 + level * 0.04);
    paddles.push(
      { side: -1, x: 18 * S, y: c.y, w: 13 * S, h: 76 * S, baseH: 76 * S, phase: 0, spd: padSpeed },
      { side: 1, x: W - 18 * S, y: c.y, w: 13 * S, h: 76 * S, baseH: 76 * S, phase: Math.PI, spd: padSpeed }
    );
  }

  warpPipes = [];
  if (spec.hasPipes) {
    // Placed high in the upper-shoulder pocket so it NEVER blocks any firing path to Side Pong Bats!
    const pSide = level % 2 === 0 ? -1 : 1;
    const inX = pSide < 0 ? 54 * S : W - 54 * S;
    const inY = c.y - 72 * S;
    const outDist = outer + 18 * S;
    const outX = c.x - pSide * outDist * 0.56;
    const outY = c.y - outDist * 0.86;
    const outAng = Math.atan2(c.y - outY, c.x - outX);
    warpPipes.push({
      side: pSide,
      inX,
      inY,
      outX,
      outY,
      outAng,
      baseOutAng: outAng,
      r: 16.5 * S,
      pulse: 0,
      lockedTimer: 0
    });
  }

  spirals = [];
  if (spec.hasSpirals) {
    // Also positioned high in the upper-shoulder pocket completely clear of Pong Bat lanes!
    const spSide = spec.hasPipes ? warpPipes[0].side * -1 : level % 2 === 0 ? 1 : -1;
    const inX = spSide < 0 ? 54 * S : W - 54 * S;
    const inY = c.y - 72 * S;
    const outDist = outer + 20 * S;
    const outX = c.x - spSide * outDist * 0.62;
    const outY = c.y - outDist * 0.82;
    spirals.push({
      side: spSide,
      inX,
      inY,
      outX,
      outY,
      r: 17.5 * S,
      spin: 0,
      pulse: 0
    });
  }

  floatDeflectors = [];
  if (spec.hasFloatPegs) {
    floatDeflectors.push(
      { x: W * 0.31, baseX: W * 0.31, y: c.y + 166 * S, r: 15.5 * S, phase: 0, linkType: 'guard', hitAnim: 0 },
      { x: W * 0.69, baseX: W * 0.69, y: c.y + 166 * S, r: 15.5 * S, phase: Math.PI, linkType: 'pipe_scoop', hitAnim: 0 }
    );
  }
}

function initLevel(lvl) {
  isTrainingMode = false;
  lostByLives = false;
  reviveUsedThisStage = false;
  btnRevive.classList.add('is-hidden');
  btnRemoveAdsFail.classList.add('is-hidden');
  btnShareAdFreeFail.classList.add('is-hidden');
  shareAdFreeStatusFail.classList.add('is-hidden');
  continuesThisAttempt = 0;
  const prevHighest = highestLevel;
  level = Math.max(1, lvl);
  savedCampaignLevel = level;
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
  linkPulses = [];
  fallingOrbs = [];
  shake = 0;
  hitStop = 0;
  moves = spec.maxMoves;
  swapsLeft = MAX_SWAPS_PER_STAGE;
  lives = 3;
  maxBossHp = spec.bossMaxHp;
  bossHp = maxBossHp;
  streak = 0;
  orbs = [];
  shot = null;
  dragging = false;
  aimCancelled = false;
  dragMovedEnough = false;
  combo = 0;
  resolveT = 0;
  playerMatchWindow = 0;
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
  shieldOpenTimer = 0;
  guardStunTimer = 0;
  scoopMagnetTimer = 0;
  paddleSuperTimer = 0;
  guardReverseSign = 1;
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
  setupBoardContraptions(c, outer);

  pickSmartColors(true);
  updateObjectiveBanner();
  syncHud();

  if (!menuOpen) {
    if (spec.isBankStage) {
      spawnPopup(W / 2, c.y + 115 * S, '🛡️ IRON SHIELD! HIT PONG BATS OR SCOOP!', '#ffe066', true);
    } else if (level === 1) {
      spawnPopup(W / 2, c.y + 115 * S, '🎯 MATCH 3 ORBS & HIT THE 3D BOSS CORE!', '#85f2ff', true);
    } else if (level === 2) {
      spawnPopup(W / 2, c.y + 115 * S, '🥄 TIMED SCOOP! CATCH & DROP ON TOP!', '#fde047', true);
    } else if (level === 3) {
      spawnPopup(W / 2, c.y + 115 * S, '🏓 PONG BATS! WATCH FOR 🎯 TARGET LOCK!', '#85f2ff', true);
    } else if (level === 5) {
      spawnPopup(W / 2, c.y + 115 * S, '🎺 WARP PIPE! SHOOT IN TO POP OUT TOP!', '#6ee7b7', true);
    } else if (level === 8) {
      spawnPopup(W / 2, c.y + 115 * S, '🌀 SPIRAL VORTEX! WARP & FLIP GUARDS!', '#f0abfc', true);
    }
  }
}

/**
 * Interactive 3-Step Hands-On Training Playground (accessible from Main Menu & Tutorial Demos!)
 * Lets players physically try Core Matching/Swaps, Scoop Catch-and-Top-Drop, and Linked Bats/Pipes/Spirals!
 */
function initTrainingStage(phase = 0) {
  lostByLives = false;
  btnRevive.classList.add('is-hidden');
  btnRemoveAdsFail.classList.add('is-hidden');
  btnShareAdFreeFail.classList.add('is-hidden');
  shareAdFreeStatusFail.classList.add('is-hidden');
  if (!isTrainingMode) {
    savedCampaignLevel = level;
  }
  isTrainingMode = true;
  trainingPhase = Math.max(0, Math.min(2, phase));
  worldIdx = 0;
  bgLayer.style.backgroundImage = `url('${WORLDS[0].bg}')`;
  threeLayer.setWorld(0);
  winModal.classList.add('is-hidden');
  btnContinueMoves.classList.add('is-hidden');

  particles = [];
  rings = [];
  popups = [];
  fireworks = [];
  lightningArcs = [];
  linkPulses = [];
  fallingOrbs = [];
  shake = 0;
  hitStop = 0;
  moves = 25;
  swapsLeft = MAX_SWAPS_PER_STAGE;
  lives = 3;
  maxBossHp = trainingPhase === 0 ? 42 : trainingPhase === 1 ? 52 : 65;
  bossHp = maxBossHp;
  streak = 0;
  orbs = [];
  shot = null;
  dragging = false;
  aimCancelled = false;
  dragMovedEnough = false;
  combo = 0;
  resolveT = 0;
  playerMatchWindow = 0;
  won = false;
  lost = false;
  shotsUntilDrop = 0;
  overloadTimer = 0;
  hasFiredThisStage = false;
  turnPendingEnd = false;
  turnSettleTimer = 0;
  slideCheckTimer = 0;
  zeroMovesTimer = 0;
  autoDropTimer = 0;
  slowTimer = 0;
  shieldOpenTimer = 0;
  guardStunTimer = 0;
  scoopMagnetTimer = 0;
  paddleSuperTimer = 0;
  guardReverseSign = 1;
  phaseActive = false;
  wildActive = false;

  spec = {
    lvl: 1,
    wIdx: 0,
    colorCount: 3,
    layers: 1,
    orbCount: 9,
    maxMoves: 25,
    bossMaxHp: maxBossHp,
    isPinata: false,
    isBankStage: trainingPhase >= 1,
    clusterSpin: 0,
    hasPaddles: trainingPhase === 2,
    hasPipes: trainingPhase === 2,
    hasSpirals: trainingPhase === 2,
    hasFloatPegs: trainingPhase === 2,
    dropEvery: 0,
    dropCount: 0,
    autoDropSec: 0,
    dropSpeedMul: 1,
    wardDefs:
      trainingPhase === 0
        ? [{ ringIdx: 0, shape: 'arc', arc: 0.3, spd: 0.65, a: -1.5, iron: false }]
        : trainingPhase === 1
          ? [
              { ringIdx: 0, shape: 'arc', arc: 0.44, spd: 0, a: Math.PI * 0.5, iron: true },
              { ringIdx: 1, shape: 'scoop', arc: 0.46, spd: -0.95, a: 1.0, iron: false }
            ]
          : [
              { ringIdx: 0, shape: 'arc', arc: 0.48, spd: 0, a: Math.PI * 0.5, iron: true },
              { ringIdx: 1, shape: 'scoop', arc: 0.44, spd: -0.92, a: 1.35, iron: false }
            ],
    hasKey: false,
    iceCount: 0,
    stoneCount: 0
  };

  const c = corePos();
  const ringR = coreR() + orbR() + 1;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    // Top orbs (i=0,1,8) are Candy Green (1) for Scoop Top-Drop; bottom orbs are Royal Blue (0) for Step 1!
    const col = i === 0 || i === 1 || i === 8 ? 1 : i >= 4 && i <= 5 ? 0 : 2;
    orbs.push({
      x: c.x + Math.cos(a) * ringR,
      y: c.y + Math.sin(a) * ringR,
      vx: 0,
      vy: 0,
      col,
      nova: false,
      jackpot: i === 2,
      lightning: false,
      stone: false,
      wild: false,
      isKey: false,
      hp: 1,
      jelly: 0
    });
  }

  const outer = getOutermostOrbEdge();
  setupBoardContraptions(c, outer);

  curCol = trainingPhase === 1 ? 1 : 0;
  nxtCol = trainingPhase === 1 ? 0 : 1;
  updateObjectiveBanner();
  syncHud();

  const msg =
    trainingPhase === 0
      ? '🎓 STEP 1: MATCH BLUE ORBS & HIT CORE!'
      : trainingPhase === 1
        ? '🥄 STEP 2: SHOOT INTO THE GLOWING SCOOP!'
        : '🏓🎺 STEP 3: TRY BATS, WARP PIPE & SPIRAL!';
  spawnPopup(W / 2, c.y + 112 * S, msg, '#ffe066', true);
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
  const virtualOrbs = [...orbs, ...fallingOrbs];
  for (let i = 0; i < count; i++) {
    const spreadX = c.x + (Math.random() - 0.5) * 116 * S;
    const estY = c.y - getOutermostOrbEdge();
    const col = pickDisruptiveArmorColor(spreadX, estY, orbR(), spec.colorCount, virtualOrbs);
    const fo = {
      x: spreadX,
      y: 62,
      vx: (Math.random() - 0.5) * 32 * spdMul,
      vy: 155 * S * spdMul,
      col,
      jackpot: false,
      lightning: false
    };
    fallingOrbs.push(fo);
    virtualOrbs.push(fo);
  }
  spawnPopup(c.x, 110, `☄️ +${count} ARMOR DROP!`, '#ff8fa3');
}

// --- Ads & "Remove Ads" purchase (Android app only; hidden on the web build) ---
let storeBusy = false;

function syncShareUi() {
  const st = monetization.getState();
  const copy = shareStatusCopy(getShareRewardState(), { native: st.native, adsRemoved: st.adsRemoved });
  btnShareAdFree.textContent = copy.button;
  btnShareAdFreeFail.textContent = copy.button;
  shareAdFreeStatus.textContent = copy.detail;
  shareAdFreeStatusFail.textContent = copy.detail;
  shareAdFreeCard.classList.remove('is-hidden');
  const showFailShare = Boolean(lost);
  btnShareAdFreeFail.classList.toggle('is-hidden', !showFailShare);
  shareAdFreeStatusFail.classList.toggle('is-hidden', !showFailShare);
}

function showShareFeedback(message) {
  shareAdFreeStatus.textContent = message;
  if (lost) shareAdFreeStatusFail.textContent = message;
}

// More Games list + Rate link
const moreGamesModal = document.getElementById('more-games-modal');
const moreGamesList = document.getElementById('more-games-list');
const btnMoreGames = document.getElementById('btn-more-games');
const btnRateApp = document.getElementById('btn-rate-app');

function renderMoreGames() {
  moreGamesList.replaceChildren(
    ...MORE_GAMES.map((g) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'more-game';
      a.href = g.url;
      a.target = '_blank';
      a.rel = 'noopener';
      const img = document.createElement('img');
      img.src = g.image;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 480;
      img.height = 270;
      const info = document.createElement('div');
      info.className = 'more-game-info';
      const tag = document.createElement('span');
      tag.className = 'more-game-tag';
      tag.textContent = g.tag;
      const name = document.createElement('strong');
      name.textContent = g.name;
      const blurb = document.createElement('p');
      blurb.textContent = g.blurb;
      const cta = document.createElement('span');
      cta.className = 'more-game-cta';
      cta.textContent = `${g.cta} ▸`;
      info.append(tag, name, blurb, cta);
      a.append(img, info);
      li.append(a);
      return li;
    })
  );
}

btnMoreGames.classList.toggle('is-hidden', MORE_GAMES.length === 0);
btnMoreGames.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  if (!moreGamesList.childElementCount) renderMoreGames();
  moreGamesModal.classList.remove('is-hidden');
});
document.getElementById('btn-more-games-close').addEventListener('click', () => {
  sfx.playSwap();
  moreGamesModal.classList.add('is-hidden');
});
btnRateApp.addEventListener('click', () => {
  sfx.unlock();
  openStoreListingForReview();
});

function syncStoreUi() {
  const st = monetization.getState();
  const canSell = st.native && st.billingAvailable && !st.adsRemoved;
  const label = `🚫 REMOVE ADS (${st.priceLabel})`;
  btnRemoveAds.textContent = label;
  btnRemoveAdsFail.textContent = label;
  btnRemoveAds.classList.toggle('is-hidden', !canSell);
  btnRemoveAdsFail.classList.toggle('is-hidden', !(canSell && lost));
  storeLinks.classList.toggle('is-hidden', !st.native);
  btnRestorePurchases.classList.toggle('is-hidden', !(st.billingAvailable && !st.adsRemoved));
  btnPrivacyOptions.classList.toggle('is-hidden', !st.privacyOptionsRequired);

  // One revive per stage attempt after losing all hearts: free for Remove Ads owners, a rewarded video otherwise.
  const reviveOffered = lost && lostByLives && !isTrainingMode && !reviveUsedThisStage && (st.adsRemoved || st.rewardedReady);
  btnRevive.textContent = st.adsRemoved ? '❤️ FREE REVIVE (+1 ❤️)' : '▶ WATCH AD: REVIVE +1 ❤️';
  btnRevive.classList.toggle('is-hidden', !reviveOffered);
  syncShareUi();
}

monetization.onChange(syncStoreUi);
onShareRewardChange(() => {
  monetization.syncShareAdFree();
  syncStoreUi();
});
monetization.init().then(syncStoreUi);
syncStoreUi();
setInterval(() => {
  refreshShareReward();
}, 30_000);

async function buyRemoveAds() {
  if (storeBusy) return;
  storeBusy = true;
  sfx.unlock();
  const result = await monetization.purchaseRemoveAds();
  storeBusy = false;
  const y = corePos().y + 56;
  if (result === 'purchased') {
    sfx.playJackpot();
    spawnPopup(W / 2, y, '🎉 ADS REMOVED! THANK YOU!', '#6ee7b7', true);
  } else if (result === 'pending') {
    spawnPopup(W / 2, y, '⏳ Purchase pending approval', '#ffe066', true);
  } else if (result === 'unavailable') {
    spawnPopup(W / 2, y, 'Store unavailable. Try again later', '#ff8fa3', true);
  }
  syncStoreUi();
}

btnRemoveAds.addEventListener('click', buyRemoveAds);
btnRemoveAdsFail.addEventListener('click', buyRemoveAds);

btnRestorePurchases.addEventListener('click', async () => {
  if (storeBusy) return;
  storeBusy = true;
  sfx.unlock();
  const result = await monetization.restorePurchases();
  storeBusy = false;
  const y = corePos().y + 56;
  if (result === 'restored') spawnPopup(W / 2, y, '✅ REMOVE ADS RESTORED!', '#6ee7b7', true);
  else if (result === 'none') spawnPopup(W / 2, y, 'No purchases to restore', '#cbd5e1', true);
  else spawnPopup(W / 2, y, 'Store unavailable. Try again later', '#ff8fa3', true);
  syncStoreUi();
});

btnPrivacyOptions.addEventListener('click', () => monetization.showPrivacyOptions());

let shareBusy = false;
async function shareAstraSling() {
  if (shareBusy) return;
  shareBusy = true;
  btnShareAdFree.disabled = true;
  btnShareAdFreeFail.disabled = true;
  sfx.unlock();
  const outcome = await presentAstraShare();
  const y = corePos().y + 56;
  const st = monetization.getState();
  if (outcome === 'cancelled') {
    shareBusy = false;
    btnShareAdFree.disabled = false;
    btnShareAdFreeFail.disabled = false;
    return;
  }
  if (outcome === 'unavailable') {
    showShareFeedback('Sharing unavailable on this device');
    spawnPopup(W / 2, y, 'Sharing unavailable on this device', '#ff8fa3', true);
  } else if (outcome === 'copied') {
    showShareFeedback('Play Store link copied!');
    spawnPopup(W / 2, y, 'Play Store link copied!', '#6ee7b7', true);
  }

  if (st.native && !st.adsRemoved && (outcome === 'shared' || outcome === 'copied')) {
    const reward = grantShareReward();
    if (reward.granted) {
      monetization.syncShareAdFree();
      sfx.playJackpot();
      showShareFeedback('24h ad-free unlocked!');
      spawnPopup(W / 2, y, '24H AD-FREE UNLOCKED!', '#6ee7b7', true);
    } else if (outcome === 'shared') {
      showShareFeedback('Thanks for sharing Astra Sling!');
      spawnPopup(W / 2, y, 'Thanks for sharing Astra Sling!', '#ffe066', true);
    }
  } else if (outcome === 'shared') {
    showShareFeedback('Thanks for sharing Astra Sling!');
    spawnPopup(W / 2, y, 'Thanks for sharing Astra Sling!', '#ffe066', true);
  }

  shareBusy = false;
  btnShareAdFree.disabled = false;
  btnShareAdFreeFail.disabled = false;
  const feedback = shareAdFreeStatus.textContent;
  const failFeedback = shareAdFreeStatusFail.textContent;
  syncStoreUi();
  if (outcome !== 'cancelled') {
    shareAdFreeStatus.textContent = feedback;
    if (lost) shareAdFreeStatusFail.textContent = failFeedback;
  }
}

btnShareAdFree.addEventListener('click', shareAstraSling);
btnShareAdFreeFail.addEventListener('click', shareAstraSling);

btnRevive.addEventListener('click', async () => {
  if (storeBusy || !lost || !lostByLives || reviveUsedThisStage) return;
  storeBusy = true;
  sfx.unlock();
  const earned = monetization.getState().adsRemoved || (await monetization.showRewarded());
  storeBusy = false;
  if (!earned || !lost) {
    syncStoreUi();
    return;
  }
  reviveUsedThisStage = true;
  lives = 1;
  lost = false;
  lostByLives = false;
  zeroMovesTimer = 0;
  turnPendingEnd = false;
  if (moves <= 0) moves = 3;
  winModal.classList.add('is-hidden');
  pickSmartColors(true);
  sfx.playBooster();
  spawnPopup(W / 2, corePos().y + 64, '❤️ REVIVED! KEEP GOING!', '#6ee7b7', true);
  syncHud();
  syncStoreUi();
});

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
    lostByLives = true;
    setTimeout(() => {
      btnContinueMoves.classList.add('is-hidden');
      syncStoreUi();
      winStars.textContent = '💔 💔 💔';
      winHeading.textContent = isTrainingMode
        ? `TRAINING STEP ${trainingPhase + 1} FAILED`
        : `LEVEL ${level} FAILED`;
      winSub.textContent = reasonText;
      winScoreVal.textContent = isTrainingMode ? 'PRACTICE' : score.toLocaleString();
      btnNextLevel.textContent = isTrainingMode ? 'RETRY TRAINING ↻' : 'RETRY LEVEL ↻';
      winModal.classList.remove('is-hidden');
    }, 650);
  }
}

function showOutOfMovesModal() {
  if (won || lost) return;
  lost = true;
  lostByLives = false;
  syncStoreUi();
  sfx.playLifeLost();

  if (isTrainingMode) {
    btnContinueMoves.textContent = '🎁 FREE +5 PRACTICE MOVES!';
  } else {
    btnContinueMoves.textContent = `+${CONTINUE_MOVES} MOVES (${continueCost()} 🪙)`;
  }
  btnContinueMoves.classList.toggle('is-hidden', !isTrainingMode && coins < continueCost());

  winStars.textContent = '⏳ 0 MOVES';
  winHeading.textContent = isTrainingMode
    ? `TRAINING STEP ${trainingPhase + 1}: 0 MOVES`
    : 'OUT OF MOVES!';
  winSub.textContent = `So close! Boss is down to ${getShieldPct()}%!`;
  winScoreVal.textContent = isTrainingMode ? 'PRACTICE' : score.toLocaleString();
  btnNextLevel.textContent = isTrainingMode ? 'RETRY TRAINING ↻' : 'RETRY LEVEL ↻';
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
function getEffectiveWardOmega(w) {
  if (w.iron) return 0;
  let mul = slowTimer > 0 ? 0.2 : 1.0;
  if (guardStunTimer > 0) mul *= 0.22;
  return w.spd * guardReverseSign * mul;
}

function getWardPolylineAt(w, c, angOverride = w.a) {
  const R = w.curR + (guardStunTimer > 0 && !w.iron ? 8 * S : 0);
  const ux = Math.cos(angOverride);
  const uy = Math.sin(angOverride);
  const dir = w.spd * guardReverseSign < 0 ? -1 : 1;
  const tx = -Math.sin(angOverride) * dir;
  const ty = Math.cos(angOverride) * dir;

  const pt = (rOff, tOff) => ({
    x: c.x + ux * (R + rOff) + tx * tOff,
    y: c.y + uy * (R + rOff) + ty * tOff
  });

  const span = Math.min(42 * S, Math.max(24 * S, R * w.arc));

  if (w.shape === 'chevron') {
    return [pt(-2 * S, -span), pt(16 * S, 0), pt(-2 * S, span)];
  }

  if (w.shape === 'sawtooth') {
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

function getScoopCenterAt(w, c, angOverride = w.a) {
  const scR = w.curR + 10 * S;
  return {
    x: c.x + Math.cos(angOverride) * scR,
    y: c.y + Math.sin(angOverride) * scR,
    r: (scoopMagnetTimer > 0 ? 25 : 19.5) * S,
    ang: angOverride
  };
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy;
  if (len2 < 0.001) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  return { x: x1 + t * vx, y: y1 + t * vy };
}

function checkWardHit(x, y, rad, dtOffset = 0, ignoreGuards = false) {
  if (phaseActive || ignoreGuards) return null;
  const c = corePos();
  const dx = x - c.x;
  const dy = y - c.y;
  const d = Math.max(0.1, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const tubeR = 5.4 * S;

  for (const w of wards) {
    const omega = getEffectiveWardOmega(w);
    const wAng = w.a + omega * dtOffset;

    // 1. Outward Catcher Scoop Bucket: catches timed shots in its open cup!
    if (w.shape === 'scoop') {
      if (w.carryingShot && dtOffset === 0) continue;
      const sc = getScoopCenterAt(w, c, wAng);
      const sdist = Math.hypot(x - sc.x, y - sc.y);
      if (sdist <= sc.r + rad * 0.35 && d >= w.curR - 8 * S) {
        return {
          nx: (x - sc.x) / Math.max(0.1, sdist),
          ny: (y - sc.y) / Math.max(0.1, sdist),
          cx: sc.x,
          cy: sc.y,
          pen: 0,
          wallVx: 0,
          wallVy: 0,
          shape: 'scoop',
          isScoopCradle: true,
          ward: w,
          iron: false
        };
      }
      continue;
    }

    const effR = w.curR + (guardStunTimer > 0 && !w.iron ? 8 * S : 0);
    const effArc = w.iron && shieldOpenTimer > 0 ? w.arc * 0.38 : w.arc;

    if (!w.shape || w.shape === 'arc') {
      if (Math.abs(d - effR) < rad + tubeR) {
        const diff = Math.atan2(Math.sin(ang - wAng), Math.cos(ang - wAng));
        // When Iron Shield is cracked open by a Linked Bat, carve a central gate right at PI/2!
        const inOpenCenterGap = w.iron && shieldOpenTimer > 0 && Math.abs(diff) < w.arc * 0.44;
        if (!inOpenCenterGap && Math.abs(diff) < (w.iron && shieldOpenTimer > 0 ? w.arc : effArc)) {
          const sign = d >= effR ? 1 : -1;
          const nx = (dx / d) * sign;
          const ny = (dy / d) * sign;
          const cx = c.x + (dx / d) * effR;
          const cy = c.y + (dy / d) * effR;
          return {
            nx,
            ny,
            cx,
            cy,
            pen: rad + tubeR - Math.abs(d - effR),
            wallVx: -omega * (cy - c.y),
            wallVy: omega * (cx - c.x),
            shape: 'arc',
            isScoopCradle: false,
            ward: w,
            iron: w.iron
          };
        }
      }
      continue;
    }

    if (Math.abs(d - (effR + 12 * S)) > rad + 48 * S) continue;

    const pts = getWardPolylineAt(w, c, wAng);
    if (!pts) continue;

    for (let k = 0; k < pts.length - 1; k++) {
      const cp = closestPointOnSegment(x, y, pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
      const sdx = x - cp.x;
      const sdy = y - cp.y;
      const sdist = Math.hypot(sdx, sdy);
      if (sdist < rad + tubeR && sdist > 0.001) {
        const nx = sdx / sdist;
        const ny = sdy / sdist;
        return {
          nx,
          ny,
          cx: cp.x,
          cy: cp.y,
          pen: rad + tubeR - sdist,
          wallVx: -omega * (cp.y - c.y),
          wallVy: omega * (cp.x - c.x),
          shape: w.shape,
          isScoopCradle: false,
          ward: w,
          iron: w.iron
        };
      }
    }
  }
  return null;
}

function getPaddleYAt(p, timeSec) {
  const c = corePos();
  return c.y + 48 * S + Math.sin(timeSec * p.spd + p.phase) * (82 * S);
}

function getPaddleHeight(p) {
  return (p.baseH || p.h) * (paddleSuperTimer > 0 ? 1.38 : 1.0);
}

function computePaddleBounce(py, vx, vy, p, padY) {
  const ph = getPaddleHeight(p);
  const relY = Math.max(-1, Math.min(1, (py - padY) / (ph * 0.5)));
  const speed = Math.max(335 * S, Math.hypot(vx, vy) * 1.06);
  const baseAng = p.side === -1 ? -0.34 : Math.PI + 0.34;
  const steer = relY * 0.46 * (p.side === -1 ? 1 : -1);
  const outAng = baseAng + steer;
  return { vx: Math.cos(outAng) * speed, vy: Math.sin(outAng) * speed };
}

function checkPaddleHit(x, y, rad, timeSec = null) {
  for (const p of paddles) {
    const py = timeSec !== null ? getPaddleYAt(p, timeSec) : p.y;
    const ph = getPaddleHeight(p);
    if (Math.abs(x - p.x) <= p.w / 2 + rad && Math.abs(y - py) <= ph / 2 + rad) {
      return { nx: p.side === -1 ? 1 : -1, padY: py, paddle: p };
    }
  }
  return null;
}

function getFloatDeflectorXAt(fd, timeSec) {
  return fd.baseX + Math.sin(timeSec * 1.45 + fd.phase) * (28 * S);
}

function checkFloatDeflectorHit(x, y, rad, timeSec = null) {
  for (const fd of floatDeflectors) {
    const fx = timeSec !== null ? getFloatDeflectorXAt(fd, timeSec) : fd.x;
    const dx = x - fx;
    const dy = y - fd.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.1 && d <= fd.r + rad) {
      return { nx: dx / d, ny: dy / d, fd, fx };
    }
  }
  return null;
}

function checkWarpPipeHit(x, y, rad) {
  for (const pipe of warpPipes) {
    if (Math.hypot(x - pipe.inX, y - pipe.inY) <= pipe.r + rad * 0.52) {
      return pipe;
    }
  }
  return null;
}

function checkSpiralHit(x, y, rad) {
  for (const sp of spirals) {
    if (Math.hypot(x - sp.inX, y - sp.inY) <= sp.r + rad * 0.55) {
      return sp;
    }
  }
  return null;
}

function spawnLinkPulse(x1, y1, x2, y2, color = '#38bdf8') {
  linkPulses.push({ x1, y1, x2, y2, color, t: 0, dur: 0.42 });
}

function triggerToppleShockwave(tx, ty) {
  spawnRing(tx, ty, '#fde047', 74 * S);
  spawnBurst(tx, ty, '#fde047', 18, 1.15);
  let cracked = 0;
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    const d = Math.hypot(o.x - tx, o.y - ty);
    if (d <= 58 * S) {
      o.vy += 85 * S;
      o.jelly = 1.0;
      if (o.stone && cracked < 1) {
        cracked++;
        spawnBurst(o.x, o.y, '#94a3b8', 12, 0.9);
        orbs.splice(i, 1);
      } else if (o.hp > 1 && cracked < 2) {
        cracked++;
        o.hp--;
      }
    }
  }
}

function triggerJackpotSpectacle(originX, originY) {
  sfx.playJackpot();
  hitStop = 0.085;
  triggerFlash('#ffe066', 0.52);
  shake = 18;
  coins += JACKPOT_COINS;

  spawnPopup(W / 2, corePos().y - 32, `🌟 JACKPOT FRENZY! +${JACKPOT_COINS} 🪙`, '#ffe066', true);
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
  playerMatchWindow = 1.65;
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
  // Enemy Sky-Drops add armor to the problem and must NEVER auto-pop, damage Boss, or cause wins!
  if (playerMatchWindow <= 0) return false;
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
  playerMatchWindow = 1.65;
  if (turnPendingEnd) turnSettleTimer = 0.5;

  combo++;
  sfx.playCombo(combo - 1);
  threeLayer.triggerBossHit();
  hitStop = 0.045;

  // Charge Super Dragon Fury (+2 on Trick Shots or Multi-Combos, +1 on normal matches!)
  if (launcher.id !== 'dragon3d') {
    addDragonFury(combo > 1 || lastShotWasBanked ? 2 : 1);
  }

  // Reward +1 Swap on multi-combos (up to stage limit) so limited swaps reward skill!
  if (combo >= 2 && swapsLeft < MAX_SWAPS_PER_STAGE) {
    swapsLeft++;
    spawnPopup(slingPos().x + 48 * S, slingPos().y - 18 * S, '+1 ⇄ SWAP!', '#6ee7b7');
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

  sfx.playVictory();
  triggerFlash('#fff5cc', 0.5);
  const c = corePos();
  spawnBurst(c.x, c.y, '#ffd84d', 58, 1.55);
  spawnRing(c.x, c.y, '#ffffff', 200);
  shake = 16;

  // Hands-On Training Mode: seamlessly advance Step 1 -> Step 2 -> Step 3 -> Campaign!
  if (isTrainingMode) {
    syncHud();
    if (trainingPhase < 2) {
      setTimeout(() => {
        initTrainingStage(trainingPhase + 1);
      }, 950);
    } else {
      setTimeout(() => {
        btnContinueMoves.classList.add('is-hidden');
        winStars.textContent = '🎓 ★ ★ ★';
        winHeading.textContent = 'TRAINING COMPLETE!';
        winSub.textContent = 'You mastered Scoops, Target Bats, Pipes & Spirals!';
        winScoreVal.textContent = 'READY!';
        btnNextLevel.textContent = `PLAY LEVEL ${savedCampaignLevel} ▸`;
        syncStoreUi();
        winModal.classList.remove('is-hidden');
      }, 950);
    }
    return;
  }

  const stars = lives === 3 && moves >= 4 ? 3 : lives >= 2 ? 2 : 1;
  const coinReward = winCoins(stars, streak);
  coins += coinReward;
  score += moves * 350;
  saveProgress(level + 1);
  syncHud();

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
    // After a good win is the one moment we may ask for a Play review (rules in services/review.js).
    setTimeout(() => recordWinAndMaybeAsk({ stars }), 1400);
    winScoreVal.textContent = score.toLocaleString();
    btnNextLevel.textContent = 'NEXT LEVEL ▸';
    syncStoreUi();
    winModal.classList.remove('is-hidden');
  }, 1150);
}

// --- Pointer / Thumb Aiming (Slide Back Up to Ease Power Down & Release Without Firing!) ---
function ptFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function cancelPulledShot(showToast = false) {
  if (!dragging) return;
  const s = slingPos();
  dragging = false;
  aimCancelled = false;
  dragMovedEnough = false;
  aimPowerFrac = 0;
  aimVel = { x: 0, y: 0 };
  if (showToast) {
    sfx.playSwap();
    spawnPopup(s.x, s.y - 38 * S, 'Shot Cancelled', '#cbd5e1');
  }
}

canvas.addEventListener('contextmenu', (e) => {
  if (dragging) {
    e.preventDefault();
    cancelPulledShot(true);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && dragging) {
    cancelPulledShot(true);
  }
});

canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (e.button === 2 && dragging) {
    cancelPulledShot(true);
    return;
  }
  if (menuOpen || tutorialModalOpen || levelSelectOpen || won || lost || shot || moves <= 0) return;
  const p = ptFromEvent(e);
  const s = slingPos();

  if (Math.hypot(p.x - (s.x + 52 * S), p.y - (s.y + 10)) < 25 * S) {
    swapColors();
    return;
  }

  canvas.setPointerCapture(e.pointerId);
  dragging = true;
  aimCancelled = false;
  dragMovedEnough = false;
  dragStartedAbove = p.y < s.y - 28 * S;
  aimPowerFrac = 0;
  updateAim(p);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  updateAim(ptFromEvent(e));
});

function updateAim(p) {
  const s = slingPos();
  const launcher = getActiveLauncher();
  const maxP = 86;
  const minFirePull = 17;

  if (!dragStartedAbove) {
    // Standard Pull-Back Slingshot: pulling down stretches power; sliding back up eases power down to 0!
    const pullDown = p.y - s.y;
    if (pullDown <= 5 * S) {
      aimPowerFrac = 0;
      aimCancelled = true;
      aimVel = { x: 0, y: 0 };
      return;
    }

    const dx = s.x - p.x;
    const dy = s.y - p.y;
    const vGate = Math.min(1, Math.max(0, (pullDown - 5 * S) / (19 * S)));
    const rawLen = Math.min(maxP, Math.hypot(dx, dy));
    const effLen = rawLen * vGate;

    if (effLen > 20) dragMovedEnough = true;

    const dirDy = Math.min(dy, -14 * S);
    const uLen = Math.max(0.001, Math.hypot(dx, dirDy));
    aimPowerFrac = effLen / maxP;
    aimCancelled = effLen < minFirePull;
    aimVel = {
      x: (dx / uLen) * effLen * launcher.speed * S,
      y: (dirDy / uLen) * effLen * launcher.speed * S
    };
  } else {
    // Point-Above Mode (if drag started well above the slingshot): sliding down toward sling eases power to 0!
    const dx = (p.x - s.x) * 0.58;
    const dy = (p.y - s.y) * 0.58;
    if (dy >= -6 * S) {
      aimPowerFrac = 0;
      aimCancelled = true;
      aimVel = { x: 0, y: 0 };
      return;
    }

    const effLen = Math.min(maxP, Math.hypot(dx, dy));
    if (effLen > 20) dragMovedEnough = true;

    const dirDy = Math.min(dy, -12 * S);
    const uLen = Math.max(0.001, Math.hypot(dx, dirDy));
    aimPowerFrac = effLen / maxP;
    aimCancelled = effLen < minFirePull;
    aimVel = {
      x: (dx / uLen) * effLen * launcher.speed * S,
      y: (dirDy / uLen) * effLen * launcher.speed * S
    };
  }
}

canvas.addEventListener('pointerup', () => {
  if (!dragging) return;
  const tooLowToFire = aimCancelled || aimPowerFrac < 17 / 86;
  dragging = false;
  aimCancelled = false;
  dragMovedEnough = false;
  aimPowerFrac = 0;

  if (tooLowToFire || Math.hypot(aimVel.x, aimVel.y) < 60 * S) {
    aimVel = { x: 0, y: 0 };
    return;
  }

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
  aimCancelled = false;
  dragMovedEnough = false;
});

// --- Controls ---
function swapColors() {
  if (menuOpen || tutorialModalOpen || won || lost || shot) return;
  sfx.unlock();
  const s = slingPos();

  if (!wildActive && curCol === nxtCol) {
    sfx.playSwap();
    spawnPopup(s.x + 36 * S, s.y - 26 * S, 'Same Orb Color!', '#bae6fd');
    return;
  }

  if (swapsLeft <= 0) {
    sfx.playSwap();
    shake = 4;
    spawnPopup(W / 2, s.y - 48 * S, '🚫 0 SWAPS LEFT! (2x Chain = +1 ⇄)', '#ff8fa3', true);
    return;
  }

  swapsLeft--;
  const t = curCol;
  curCol = nxtCol;
  nxtCol = t;
  sfx.playSwap();
  syncHud();
  spawnPopup(s.x + 38 * S, s.y - 26 * S, `⇄ Swap (${swapsLeft} left)`, '#6ee7b7');
}

// --- Main Menu & Animated Tutorial Demo Modal ---
const demoPlayer = tutDemoCanvas ? new TutorialDemoPlayer(tutDemoCanvas) : null;
let curTutSlide = 0;

function syncTutorialSlide(idx) {
  curTutSlide = ((idx % TUTORIAL_SLIDES.length) + TUTORIAL_SLIDES.length) % TUTORIAL_SLIDES.length;
  const slide = TUTORIAL_SLIDES[curTutSlide];
  if (tutStepPill) tutStepPill.textContent = `DEMO ${curTutSlide + 1} / ${TUTORIAL_SLIDES.length}`;
  if (tutTitle) tutTitle.textContent = slide.title;
  if (tutDesc) tutDesc.textContent = slide.desc;
  if (demoPlayer) demoPlayer.setSlide(curTutSlide);

  if (tutDots) {
    tutDots.innerHTML = '';
    TUTORIAL_SLIDES.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `tut-dot${i === curTutSlide ? ' is-active' : ''}`;
      dot.setAttribute('aria-label', `Demo ${i + 1}`);
      dot.addEventListener('click', () => {
        sfx.unlock();
        sfx.playSwap();
        syncTutorialSlide(i);
      });
      tutDots.appendChild(dot);
    });
  }
}

function openMainMenu() {
  menuOpen = true;
  tutorialModalOpen = false;
  levelSelectOpen = false;
  dragging = false;
  if (demoPlayer) demoPlayer.stop();
  tutorialModal?.classList.add('is-hidden');
  levelSelectModal?.classList.add('is-hidden');
  mainMenu?.classList.remove('is-hidden');
  syncHud();
}

function closeMainMenuAndPlay() {
  sfx.unlock();
  sfx.playSwap();
  menuOpen = false;
  tutorialModalOpen = false;
  levelSelectOpen = false;
  if (demoPlayer) demoPlayer.stop();
  mainMenu?.classList.add('is-hidden');
  tutorialModal?.classList.add('is-hidden');
  levelSelectModal?.classList.add('is-hidden');
  if (isTrainingMode) {
    initLevel(savedCampaignLevel);
  } else {
    updateObjectiveBanner();
    syncHud();
  }
}

function openLevelSelect() {
  sfx.unlock();
  sfx.playSwap();
  levelSelectOpen = true;
  tutorialModalOpen = false;
  dragging = false;
  demoPlayer?.stop();
  mainMenu?.classList.add('is-hidden');
  tutorialModal?.classList.add('is-hidden');
  levelSelectModal?.classList.remove('is-hidden');

  const maxUnlocked = Math.max(highestLevel, level, 1);
  const totalShown = Math.max(TOTAL_CAMPAIGN_LEVELS, maxUnlocked + 5);
  if (lvlUnlockedPill) {
    lvlUnlockedPill.textContent = `UNLOCKED: LV 1 – ${maxUnlocked}`;
  }
  if (btnJumpLatest) {
    btnJumpLatest.textContent = `⚡ PLAY LATEST LEVEL (LV ${maxUnlocked}) ▸`;
    btnJumpLatest.classList.toggle('is-hidden', maxUnlocked <= 1);
  }

  if (levelGrid) {
    levelGrid.innerHTML = '';
    const activeLvl = isTrainingMode ? savedCampaignLevel : level;
    let scrollTargetEl = null;

    for (let lv = 1; lv <= totalShown; lv++) {
      const unlocked = lv <= maxUnlocked;
      const tile = document.createElement('button');
      tile.type = 'button';
      const isCur = !isTrainingMode && lv === activeLvl;
      const isHigh = lv === maxUnlocked;
      tile.className = `lvl-tile${isCur ? ' is-current' : ''}${isHigh ? ' is-highest' : ''}${!unlocked ? ' is-locked' : ''}`;

      const wName = WORLDS[Math.floor((lv - 1) / 2) % WORLDS.length].name.split(' ')[0];
      tile.innerHTML = unlocked
        ? `<span>${isHigh ? `${lv}★` : lv}</span><small>${isCur ? 'NOW' : wName}</small>`
        : `<span>🔒</span><small>LV ${lv}</small>`;

      if (unlocked) {
        tile.addEventListener('click', () => {
          sfx.unlock();
          sfx.playBooster();
          levelSelectOpen = false;
          menuOpen = false;
          levelSelectModal?.classList.add('is-hidden');
          mainMenu?.classList.add('is-hidden');
          manualTuneOverride = false;
          initLevel(lv);
        });
      }
      if (lv === activeLvl) scrollTargetEl = tile;
      levelGrid.appendChild(tile);
    }

    if (scrollTargetEl) {
      requestAnimationFrame(() => {
        scrollTargetEl.scrollIntoView({ block: 'center' });
      });
    }
  }
}

function openTutorialDemos(startIdx = 0) {
  sfx.unlock();
  sfx.playSwap();
  tutorialModalOpen = true;
  levelSelectOpen = false;
  dragging = false;
  mainMenu?.classList.add('is-hidden');
  levelSelectModal?.classList.add('is-hidden');
  tutorialModal?.classList.remove('is-hidden');
  syncTutorialSlide(startIdx);
  demoPlayer?.start();
}

btnMenu?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  openMainMenu();
});

btnMenuPlay?.addEventListener('click', closeMainMenuAndPlay);

btnMenuLevels?.addEventListener('click', openLevelSelect);

btnStageSelect?.addEventListener('click', openLevelSelect);

btnLvlClose?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  levelSelectOpen = false;
  levelSelectModal?.classList.add('is-hidden');
  if (menuOpen) {
    mainMenu?.classList.remove('is-hidden');
  }
});

btnJumpLatest?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playBooster();
  const maxUnlocked = Math.max(highestLevel, level, 1);
  levelSelectOpen = false;
  menuOpen = false;
  levelSelectModal?.classList.add('is-hidden');
  mainMenu?.classList.add('is-hidden');
  manualTuneOverride = false;
  initLevel(maxUnlocked);
});

btnMenuTutorial?.addEventListener('click', () => openTutorialDemos(0));

btnMenuPractice?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playBooster();
  menuOpen = false;
  tutorialModalOpen = false;
  demoPlayer?.stop();
  mainMenu?.classList.add('is-hidden');
  tutorialModal?.classList.add('is-hidden');
  initTrainingStage(0);
});

btnTutClose?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  tutorialModalOpen = false;
  demoPlayer?.stop();
  tutorialModal?.classList.add('is-hidden');
  if (menuOpen) {
    mainMenu?.classList.remove('is-hidden');
  }
});

btnTutPrev?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  syncTutorialSlide(curTutSlide - 1);
});

btnTutNext?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  syncTutorialSlide(curTutSlide + 1);
});

btnTutTry?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playBooster();
  menuOpen = false;
  tutorialModalOpen = false;
  demoPlayer?.stop();
  mainMenu?.classList.add('is-hidden');
  tutorialModal?.classList.add('is-hidden');
  // Map demo slide directly to matching training phase!
  const phaseMap = [0, 1, 2, 2, 0];
  initTrainingStage(phaseMap[curTutSlide] ?? 0);
});

btnExitTutorial?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  initLevel(savedCampaignLevel);
});

btnStagePrev?.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  if (isTrainingMode) {
    initTrainingStage((trainingPhase + 2) % 3);
    return;
  }
  if (level > 1) {
    manualTuneOverride = false;
    initLevel(level - 1);
  } else {
    spawnPopup(W / 2, corePos().y - 34, 'Already at Level 1!', '#bae6fd');
  }
});

btnStageCycle.addEventListener('click', () => {
  sfx.unlock();
  sfx.playSwap();
  if (isTrainingMode) {
    initTrainingStage((trainingPhase + 1) % 3);
    return;
  }
  manualTuneOverride = false;
  initLevel(level + 1);
});

btnNotify.addEventListener('click', async () => {
  sfx.unlock();
  const res = await notifier.requestAndEnable(level);
  if ((res.granted || res.reason === 'unsupported') && !notifBonusClaimed) {
    notifBonusClaimed = true;
    coins += NOTIFY_BONUS_COINS;
    saveProgress();
    sfx.playJackpot();
    spawnPopup(W / 2, corePos().y - 16, `🔔 ALERTS ON! +${NOTIFY_BONUS_COINS} 🪙 BONUS!`, '#ffe066', true);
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
  if (coins >= COST_DRAGON) {
    coins -= COST_DRAGON;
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
      `Need ${COST_DRAGON} 🪙 for +3 Dragon! (Fury ${dragonCharge}/${DRAGON_FURY_MAX})`,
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
    if (coins >= COST_FREEZE) {
      coins -= COST_FREEZE;
      boosters.slow = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, `Need ${COST_FREEZE} 🪙 for Freeze!`, '#ff8fa3');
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
    if (coins >= COST_PIERCE) {
      coins -= COST_PIERCE;
      boosters.phase = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, `Need ${COST_PIERCE} 🪙 for Pierce!`, '#ff8fa3');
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
    if (coins >= COST_RAINBOW) {
      coins -= COST_RAINBOW;
      boosters.wild = 1;
    } else {
      spawnPopup(W / 2, slingPos().y - 45, `Need ${COST_RAINBOW} 🪙 for Rainbow!`, '#ff8fa3');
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
  if (isTrainingMode) {
    moves += 5;
    spawnPopup(W / 2, corePos().y + 64, '🎓 +5 FREE PRACTICE MOVES!', '#6ee7b7', true);
  } else {
    const cost = continueCost();
    if (coins < cost) return;
    coins -= cost;
    continuesThisAttempt++;
    moves += CONTINUE_MOVES;
    saveProgress();
    spawnPopup(W / 2, corePos().y + 64, `⏳ +${CONTINUE_MOVES} EXTRA MOVES!`, '#ffe066', true);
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

let retryInFlight = false;
btnNextLevel.addEventListener('click', async () => {
  sfx.unlock();
  if (retryInFlight) return;
  // Interstitial between a failed attempt and the retry (never in training, never for Remove Ads owners).
  if (lost && !isTrainingMode) {
    retryInFlight = true;
    try {
      await monetization.maybeShowInterstitial();
    } finally {
      retryInFlight = false;
    }
  }
  if (isTrainingMode) {
    if (lost) {
      initTrainingStage(trainingPhase);
    } else {
      initLevel(savedCampaignLevel);
    }
    return;
  }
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

function drawLinkedContraptions(c, now, lockedPaddle = null, activePipe = null, activeSpiral = null) {
  // 1. Subtle Mechanical Link Tethers (shows how Bats, Switches, Pipes & Spirals connect!)
  ctx.save();
  ctx.lineWidth = 2 * S;
  ctx.setLineDash([5, 5]);

  paddles.forEach((p) => {
    ctx.strokeStyle = shieldOpenTimer > 0 ? 'rgba(56, 189, 248, 0.68)' : 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.moveTo(p.x + (p.side === -1 ? p.w / 2 : -p.w / 2), p.y);
    ctx.lineTo(c.x + p.side * (coreR() + 26 * S), c.y + 24 * S);
    ctx.stroke();
  });

  floatDeflectors.forEach((fd) => {
    const targetPipe = warpPipes[0];
    const tx = fd.linkType === 'pipe_scoop' && targetPipe ? targetPipe.outX : c.x;
    const ty = fd.linkType === 'pipe_scoop' && targetPipe ? targetPipe.outY : c.y + 34 * S;
    ctx.strokeStyle = guardStunTimer > 0 || scoopMagnetTimer > 0 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(253, 224, 71, 0.2)';
    ctx.beginPath();
    ctx.moveTo(fd.x, fd.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.restore();

  // 2. Warp Pipes (Intake IN -> Curved Conduit -> Exit Spout OUT behind guards!)
  warpPipes.forEach((pipe) => {
    const isHighlighted = activePipe === pipe || pipe.pulse > 0 || pipe.lockedTimer > 0;
    const ctrlX = c.x;
    const ctrlY = c.y - 135 * S;

    ctx.save();
    // Curved Pipe Conduit
    ctx.strokeStyle = isHighlighted ? 'rgba(110, 231, 183, 0.78)' : 'rgba(16, 185, 129, 0.34)';
    ctx.lineWidth = 7 * S;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(pipe.inX, pipe.inY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, pipe.outX, pipe.outY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Intake Pipe Mouth (IN)
    const drawPipeMouth = (x, y, rad, ang, label, isOut) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);

      // Outer Brass/Emerald Flange
      ctx.fillStyle = isOut ? '#059669' : '#10b981';
      ctx.strokeStyle = isHighlighted ? '#fde047' : '#022c22';
      ctx.lineWidth = 2.6 * S;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Flange Collar Lip
      ctx.fillStyle = pipe.lockedTimer > 0 && isOut ? '#fde047' : '#6ee7b7';
      ctx.beginPath();
      ctx.roundRect(-rad * 0.95, -rad * 1.08, rad * 1.9, 6.5 * S, 3 * S);
      ctx.fill();
      ctx.stroke();

      // Dark Pipe Tunnel
      ctx.fillStyle = '#022c22';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#022c22';
      ctx.strokeText(label, x, y + rad + 8 * S);
      ctx.fillStyle = isHighlighted ? '#fde047' : '#a7f3d0';
      ctx.fillText(label, x, y + rad + 8 * S);
    };

    const inAng = Math.atan2(slingPos().y - pipe.inY, slingPos().x - pipe.inX) + Math.PI / 2;
    const effOutAng = pipe.lockedTimer > 0 ? Math.atan2(c.y - pipe.outY, c.x - pipe.outX) : pipe.outAng;
    drawPipeMouth(pipe.inX, pipe.inY, pipe.r, inAng, '🎺 IN', false);
    drawPipeMouth(pipe.outX, pipe.outY, pipe.r * 0.86, effOutAng + Math.PI / 2, pipe.lockedTimer > 0 ? '🎯 OUT' : 'OUT', true);
    ctx.restore();
  });

  // 3. Spiral Vortex Portals (Swirling Entry Spiral -> Twin Exit Spiral!)
  spirals.forEach((sp) => {
    const isHi = activeSpiral === sp || sp.pulse > 0;
    ctx.save();
    ctx.strokeStyle = isHi ? 'rgba(240, 171, 252, 0.78)' : 'rgba(192, 132, 252, 0.26)';
    ctx.lineWidth = 3 * S;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(sp.inX, sp.inY);
    ctx.quadraticCurveTo(c.x, c.y - 115 * S, sp.outX, sp.outY);
    ctx.stroke();
    ctx.setLineDash([]);

    const drawVortex = (x, y, rad, dir, label) => {
      ctx.save();
      ctx.translate(x, y);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, rad * 1.25);
      glow.addColorStop(0, '#fdf4ff');
      glow.addColorStop(0.5, 'rgba(217, 70, 239, 0.62)');
      glow.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(now * 0.0042 * dir);
      for (let arm = 0; arm < 3; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI * 2) / 3);
        ctx.strokeStyle = arm === 0 ? '#fde047' : '#f0abfc';
        ctx.lineWidth = 2.4 * S;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2.1; a += 0.25) {
          const rr = (a / (Math.PI * 2.1)) * rad * 0.95;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2e1065';
      ctx.strokeText(label, x, y + rad + 9 * S);
      ctx.fillStyle = isHi ? '#fde047' : '#f5d0fe';
      ctx.fillText(label, x, y + rad + 9 * S);
    };

    drawVortex(sp.inX, sp.inY, sp.r, 1, '🌀 IN');
    drawVortex(sp.outX, sp.outY, sp.r * 0.85, -1, 'OUT');
    ctx.restore();
  });

  // 4. Side Pong Bats (with Super-Bat Expansion & Green/Cyan Target-Lock Halo!)
  paddles.forEach((p) => {
    const ph = getPaddleHeight(p);
    const isLocked = lockedPaddle === p;
    const isSuper = paddleSuperTimer > 0;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (isLocked || isSuper) {
      ctx.shadowColor = isLocked ? '#4ade80' : '#38bdf8';
      ctx.shadowBlur = 16;
    }

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(-p.w / 2 + 2, -ph / 2 + 3, p.w, ph, 7);
    ctx.fill();

    const g = ctx.createLinearGradient(-p.w / 2, 0, p.w / 2, 0);
    if (isLocked) {
      g.addColorStop(0, '#22c55e');
      g.addColorStop(0.5, '#bbf7d0');
      g.addColorStop(1, '#15803d');
    } else if (isSuper) {
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.5, '#e0f2fe');
      g.addColorStop(1, '#0284c7');
    } else {
      g.addColorStop(0, '#ffb703');
      g.addColorStop(0.5, '#fff099');
      g.addColorStop(1, '#d97706');
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = isLocked ? '#ffffff' : '#4a2500';
    ctx.lineWidth = isLocked ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.roundRect(-p.w / 2, -ph / 2, p.w, ph, 7);
    ctx.fill();
    ctx.stroke();

    const innerX = p.side === -1 ? p.w / 2 - 3 : -p.w / 2;
    ctx.fillStyle = isLocked ? '#fde047' : '#38bdf8';
    ctx.fillRect(innerX, -ph * 0.38, 3, ph * 0.76);
    ctx.restore();
  });

  // 5. Linked Gear Switch Bumpers
  floatDeflectors.forEach((fd) => {
    ctx.save();
    ctx.translate(fd.x, fd.y);
    const scale = 1 + (fd.hitAnim || 0) * 0.25;
    ctx.scale(scale, scale);
    ctx.rotate(gearSpin * 0.8);

    // Gear teeth
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 3);
      ctx.beginPath();
      ctx.roundRect(-4 * S, -fd.r * 1.18, 8 * S, fd.r * 2.36, 2 * S);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, fd.r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, fd.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 6. Traveling Link Energy Pulses
  linkPulses.forEach((lp) => {
    const p = Math.min(1, lp.t / lp.dur);
    const lx = lp.x1 + (lp.x2 - lp.x1) * p;
    const ly = lp.y1 + (lp.y2 - lp.y1) * p;
    ctx.save();
    ctx.strokeStyle = lp.color;
    ctx.globalAlpha = 1 - p * 0.6;
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.moveTo(lp.x1, lp.y1);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx, ly, 5.5 * S, 0, Math.PI * 2);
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

    const activePull = dragging && !aimCancelled;
    const bx = activePull ? pullX : s.x;
    const by = activePull ? pullY : s.y - 4 * S;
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

    const pullOff = dragging && !aimCancelled ? 14 * S : 2 * S;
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

function computeAimPreview(c, s, cR, oR, GM, launcher, elapsed) {
  const maxSteps = 148;
  const sdt = 0.015;
  let px = s.x;
  let py = s.y;
  let vx = aimVel.x;
  let vy = aimVel.y;
  let simElapsed = 0;
  let simIgnoreGuards = 0;
  let simPipeCooldown = 0;
  let simSpiralCooldown = 0;
  let wardBounces = 0;

  let lockedPaddle = null;
  let activePipe = null;
  let activeSpiral = null;
  let ghostRailWait = null;
  let previewBanked = false;
  let previewScooped = false;
  let scoopArcWard = null;
  let targetReticle = null;
  const dots = [];

  for (let i = 0; i < maxSteps; i++) {
    simElapsed += sdt;
    const simTime = elapsed + simElapsed;
    if (simIgnoreGuards > 0) simIgnoreGuards -= sdt;
    if (simPipeCooldown > 0) simPipeCooldown -= sdt;
    if (simSpiralCooldown > 0) simSpiralCooldown -= sdt;

    const dx = c.x - px;
    const dy = c.y - py;
    const d2 = Math.max(900, dx * dx + dy * dy);
    const d = Math.sqrt(d2);
    vx += (dx / d) * (GM / d2) * sdt;
    vy += (dy / d) * (GM / d2) * sdt;
    px += vx * sdt;
    py += vy * sdt;

    // Detect if aim crosses a Pong Bat vertical rail while bat is still moving toward it!
    if (!lockedPaddle && !ghostRailWait && !previewBanked) {
      for (const p of paddles) {
        if (Math.abs(px - p.x) <= p.w / 2 + oR * 0.85 && py > c.y - 80 * S && py < c.y + 155 * S) {
          const futurePadY = getPaddleYAt(p, simTime);
          const ph = getPaddleHeight(p);
          if (Math.abs(py - futurePadY) > ph / 2 + oR * 0.85) {
            ghostRailWait = { x: p.x, y: py, paddle: p };
          }
        }
      }
    }

    // 1. Time-Accurate Pong Bat Bounce + Extended Target Sight!
    const pad = checkPaddleHit(px, py, oR * 0.85, simTime);
    if (pad) {
      const b = computePaddleBounce(py, vx, vy, pad.paddle, pad.padY);
      vx = b.vx;
      vy = b.vy;
      px = pad.paddle.x + pad.nx * (pad.paddle.w / 2 + oR + 3);
      previewBanked = true;
      lockedPaddle = pad.paddle;
      ghostRailWait = null;
    }

    // 2. Time-Accurate Gear Switch Bumper Bounce
    const fd = checkFloatDeflectorHit(px, py, oR * 0.8, simTime);
    if (fd) {
      const dot = vx * fd.nx + vy * fd.ny;
      if (dot < 0) {
        vx -= 1.9 * dot * fd.nx;
        vy -= 1.9 * dot * fd.ny;
      }
      px += fd.nx * 3;
      py += fd.ny * 3;
      previewBanked = true;
    }

    // 3. Warp Pipe Entry -> Pop Out Preview!
    if (simPipeCooldown <= 0) {
      const pipe = checkWarpPipeHit(px, py, oR * 0.8);
      if (pipe) {
        activePipe = pipe;
        previewBanked = true;
        simElapsed += 0.22;
        simPipeCooldown = 0.5;
        simIgnoreGuards = 0.32;
        px = pipe.outX;
        py = pipe.outY;
        const outA = pipe.lockedTimer > 0 ? Math.atan2(c.y - py, c.x - px) : pipe.outAng;
        const outSpd = 355 * S;
        vx = Math.cos(outA) * outSpd;
        vy = Math.sin(outA) * outSpd;
      }
    }

    // 4. Spiral Vortex Entry -> Twin Exit Slingshot Preview!
    if (simSpiralCooldown <= 0) {
      const sp = checkSpiralHit(px, py, oR * 0.8);
      if (sp) {
        activeSpiral = sp;
        previewBanked = true;
        simElapsed += 0.24;
        simSpiralCooldown = 0.55;
        simIgnoreGuards = 0.32;
        px = sp.outX;
        py = sp.outY;
        const outA = Math.atan2(c.y - py, c.x - px);
        const outSpd = 360 * S;
        vx = Math.cos(outA) * outSpd;
        vy = Math.sin(outA) * outSpd;
      }
    }

    // 5. Time-Accurate Guard & Catcher Scoop Preview!
    const wn = checkWardHit(px, py, oR * 0.72, simElapsed, simIgnoreGuards > 0);
    let stopHere = false;
    if (wn) {
      if (wn.isScoopCradle) {
        previewScooped = true;
        scoopArcWard = wn.ward;
        dots.push({ x: px, y: py, kind: 'scoop', frac: i / maxSteps });

        // Simulate the 12-o'clock Topple Drop onto the top of the round!
        let dropY = c.y - wn.ward.curR + 4 * S;
        const dropX = c.x;
        let hitTop = null;
        for (let stepD = 0; stepD < 40; stepD++) {
          dropY += 5.5 * S;
          if (stepD % 2 === 0) {
            dots.push({ x: dropX, y: dropY, kind: 'scoop', frac: 0.35 });
          }
          if (Math.hypot(dropX - c.x, dropY - c.y) <= cR + oR) {
            hitTop = { x: dropX, y: dropY, label: '🥄 TOP CORE CRIT!', color: '#fde047' };
            break;
          }
          const topOrb = orbs.find((o) => Math.hypot(o.x - dropX, o.y - dropY) <= oR * 1.95);
          if (topOrb) {
            const isMatch = wildActive || topOrb.col === curCol;
            hitTop = {
              x: topOrb.x,
              y: topOrb.y,
              label: isMatch ? '🥄 CATCH & MATCH!' : '🥄 CATCH & TOP DROP!',
              color: '#fde047'
            };
            break;
          }
        }
        targetReticle = hitTop || { x: c.x, y: c.y - cR - oR, label: '🥄 TOP DROP!', color: '#fde047' };
        break;
      } else if ((wn.shape === 'chevron' || wn.shape === 'sawtooth') && wardBounces < 1) {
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

    const scaledSteps = Math.max(3, Math.round((launcher.aimSteps + 12) * Math.pow(Math.max(0.05, aimPowerFrac), 1.2)));
    const maxNormalSteps = previewBanked && !aimCancelled ? Math.round(maxSteps * Math.max(0.35, aimPowerFrac)) : scaledSteps;
    if (i > maxNormalSteps) break;

    if (i % 2 === 0 || stopHere) {
      dots.push({
        x: px,
        y: py,
        kind: stopHere ? 'blocked' : lockedPaddle ? 'locked' : previewBanked ? 'banked' : 'normal',
        frac: i / maxNormalSteps
      });
    }

    if (stopHere) {
      targetReticle = { x: px, y: py, label: '✕ GUARD', color: '#ff3b5c', blocked: true };
      break;
    }

    const distCore = Math.hypot(px - c.x, py - c.y);
    if (distCore <= cR + oR) {
      targetReticle = {
        x: px,
        y: py,
        label: lockedPaddle ? '🏓 BAT CORE CRIT!' : '💥 CORE CRIT!',
        color: '#fde047'
      };
      break;
    }

    const hitO = orbs.find((o) => Math.hypot(o.x - px, o.y - py) <= oR * 1.94);
    if (hitO) {
      const isMatch = wildActive || (!hitO.stone && hitO.col === curCol) || hitO.jackpot || hitO.lightning;
      targetReticle = {
        x: hitO.x,
        y: hitO.y,
        label: lockedPaddle
          ? isMatch
            ? '🎯 BAT MATCH LOCK!'
            : '🎯 TARGET LOCK!'
          : activePipe
            ? '🎺 PIPE HIT!'
            : activeSpiral
              ? '🌀 SPIRAL HIT!'
              : isMatch
                ? '✨ MATCH!'
                : '',
        color: isMatch ? '#4ade80' : lockedPaddle || previewBanked ? '#38bdf8' : '#ffffff'
      };
      break;
    }
  }

  return {
    dots,
    lockedPaddle,
    activePipe,
    activeSpiral,
    ghostRailWait,
    previewScooped,
    scoopArcWard,
    targetReticle
  };
}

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
    if (shieldOpenTimer > 0) shieldOpenTimer = Math.max(0, shieldOpenTimer - dt);
    if (guardStunTimer > 0) guardStunTimer = Math.max(0, guardStunTimer - dt);
    if (scoopMagnetTimer > 0) scoopMagnetTimer = Math.max(0, scoopMagnetTimer - dt);
    if (paddleSuperTimer > 0) paddleSuperTimer = Math.max(0, paddleSuperTimer - dt);
    if (won) winTimer += dt;

    paddles.forEach((p) => {
      p.x = p.side === -1 ? 18 * S : W - 18 * S;
      p.y = getPaddleYAt(p, elapsed);
      p.h = getPaddleHeight(p);
    });
    floatDeflectors.forEach((fd) => {
      fd.x = getFloatDeflectorXAt(fd, elapsed);
      if (fd.hitAnim > 0) fd.hitAnim = Math.max(0, fd.hitAnim - dt * 3.2);
    });
    warpPipes.forEach((pipe) => {
      if (pipe.pulse > 0) pipe.pulse = Math.max(0, pipe.pulse - dt * 2.5);
      if (pipe.lockedTimer > 0) pipe.lockedTimer = Math.max(0, pipe.lockedTimer - dt);
    });
    spirals.forEach((sp) => {
      if (sp.pulse > 0) sp.pulse = Math.max(0, sp.pulse - dt * 2.5);
    });
    for (let i = linkPulses.length - 1; i >= 0; i--) {
      linkPulses[i].t += dt;
      if (linkPulses[i].t >= linkPulses[i].dur) linkPulses.splice(i, 1);
    }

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

    // Dynamic Expanding Guard Orbits + Scoop Carry-to-Top-Drop Drive!
    const outerEdge = getOutermostOrbEdge();
    wards.forEach((w) => {
      if (w.tipAnim > 0) w.tipAnim = Math.max(0, w.tipAnim - dt * 2.8);
      const targetR = outerEdge + (15 + w.ringIdx * 22) * S;
      const minSafeR = outerEdge + (9 + w.ringIdx * 20) * S;
      w.curR = Math.max(minSafeR, w.curR + (targetR - w.curR) * Math.min(1, dt * 10));

      if (w.carryingShot && shot && shot.caughtByWard === w) {
        // Carry the caught ball briskly around the ring to 12 o'clock (-PI/2), then drop onto top of the round!
        const carryDir = w.spd * guardReverseSign < 0 ? -1 : 1;
        const carryStep = 2.45 * dt;
        w.a += carryDir * carryStep;
        shot.carryTravel = (shot.carryTravel || 0) + carryStep;
        const sc = getScoopCenterAt(w, c);
        shot.x = sc.x;
        shot.y = sc.y;
        shot.age = 0;
        shot.trail.push({ x: shot.x, y: shot.y });
        if (shot.trail.length > 16) shot.trail.shift();

        const diffTop = Math.atan2(Math.sin(w.a - -Math.PI / 2), Math.cos(w.a - -Math.PI / 2));
        if (shot.carryTravel >= 0.2 && Math.abs(diffTop) <= 0.14) {
          w.a = -Math.PI / 2;
          w.carryingShot = false;
          w.tipAnim = 1.0;
          shot.caughtByWard = null;
          shot.toppleDrop = true;
          shot.ignoreGuardsTimer = 0.38;
          shot.x = c.x;
          shot.y = c.y - w.curR + 4 * S;
          shot.vx = 0;
          shot.vy = 325 * S;
          sfx.playPaddleBank();
          spawnBurst(shot.x, shot.y, '#fde047', 16, 1.05);
          spawnPopup(c.x, shot.y - 16 * S, '⬇ TOPPLE DROP!', '#fde047', true);
        }
      } else if (!w.iron) {
        w.a += getEffectiveWardOmega(w) * dt;
      }
    });

    // Real-Time Accelerating Sky-Drop Waves (paused while Menu/Tutorial open or Freeze active!)
    if (
      !menuOpen &&
      !tutorialModalOpen &&
      !levelSelectOpen &&
      spec.autoDropSec > 0 &&
      hasFiredThisStage &&
      !won &&
      !lost &&
      slowTimer <= 0 &&
      moves > 0
    ) {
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

    // Falling Sky-Drop Reinforcements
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
        const armorCol = pickDisruptiveArmorColor(fo.x, fo.y, oR, spec.colorCount, orbs);
        orbs.push({
          x: fo.x,
          y: fo.y,
          vx: fo.vx * 0.1,
          vy: fo.vy * 0.1,
          col: armorCol,
          skySettleTimer: 1.25,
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
      }
    }

    // Active Shot Physics (handles Pipe Warps, Spiral Teleports, Scoop Catch-Drop & Linked Contraptions!)
    if (shot && !shot.caughtByWard) {
      if (shot.ignoreGuardsTimer > 0) shot.ignoreGuardsTimer = Math.max(0, shot.ignoreGuardsTimer - dt);
      if (shot.pipeCooldown > 0) shot.pipeCooldown = Math.max(0, shot.pipeCooldown - dt);
      if (shot.spiralCooldown > 0) shot.spiralCooldown = Math.max(0, shot.spiralCooldown - dt);

      if (shot.inPipe) {
        // Traveling through Warp Pipe Conduit!
        const pw = shot.inPipe;
        pw.t += dt;
        const u = Math.min(1, pw.t / pw.dur);
        const ctrlX = c.x;
        const ctrlY = c.y - 135 * S;
        shot.x = (1 - u) * (1 - u) * pw.pipe.inX + 2 * (1 - u) * u * ctrlX + u * u * pw.pipe.outX;
        shot.y = (1 - u) * (1 - u) * pw.pipe.inY + 2 * (1 - u) * u * ctrlY + u * u * pw.pipe.outY;
        shot.trail.push({ x: shot.x, y: shot.y });
        if (shot.trail.length > 16) shot.trail.shift();

        if (u >= 1) {
          const pipe = pw.pipe;
          shot.inPipe = null;
          shot.x = pipe.outX;
          shot.y = pipe.outY;
          const outA = pipe.lockedTimer > 0 ? Math.atan2(c.y - pipe.outY, c.x - pipe.outX) : pipe.outAng;
          shot.vx = Math.cos(outA) * 355 * S;
          shot.vy = Math.sin(outA) * 355 * S;
          shot.ignoreGuardsTimer = 0.34;
          shot.pipeCooldown = 0.55;
          shot.banked = true;
          shot.guardHits = 0;
          shot.age = 0;
          lastShotWasBanked = true;

          // Linked Contraption Effect: Pipe exit supercharges Pong Bats & stuns Guards!
          paddleSuperTimer = Math.max(paddleSuperTimer, 5.0);
          guardStunTimer = Math.max(guardStunTimer, 2.2);
          paddles.forEach((p) => spawnLinkPulse(pipe.outX, pipe.outY, p.x, p.y, '#6ee7b7'));
          sfx.playPaddleBank();
          spawnBurst(pipe.outX, pipe.outY, '#6ee7b7', 16, 1.05);
          spawnPopup(pipe.outX, pipe.outY - 14 * S, '🎺 PIPE POP-OUT!', '#6ee7b7', true);
        }
      } else if (shot.inSpiral) {
        // Swirling through Spiral Vortex Portal!
        const sw = shot.inSpiral;
        sw.t += dt;
        const u = Math.min(1, sw.t / sw.dur);
        const sp = sw.sp;
        shot.x = (1 - u) * sp.inX + u * sp.outX;
        shot.y = (1 - u) * sp.inY + u * sp.outY - Math.sin(u * Math.PI) * 65 * S;
        shot.trail.push({ x: shot.x, y: shot.y });
        if (shot.trail.length > 16) shot.trail.shift();

        if (u >= 1) {
          shot.inSpiral = null;
          shot.x = sp.outX;
          shot.y = sp.outY;
          const outA = Math.atan2(c.y - sp.outY, c.x - sp.outX);
          shot.vx = Math.cos(outA) * 360 * S;
          shot.vy = Math.sin(outA) * 360 * S;
          shot.ignoreGuardsTimer = 0.34;
          shot.spiralCooldown = 0.55;
          shot.banked = true;
          shot.guardHits = 0;
          shot.age = 0;
          lastShotWasBanked = true;

          // Linked Contraption Effect: Spiral reverses Guard spin & magnetizes Scoops!
          guardReverseSign *= -1;
          scoopMagnetTimer = Math.max(scoopMagnetTimer, 5.0);
          spawnLinkPulse(sp.outX, sp.outY, c.x, c.y, '#f0abfc');
          sfx.playPaddleBank();
          spawnBurst(sp.outX, sp.outY, '#f0abfc', 18, 1.1);
          spawnPopup(sp.outX, sp.outY - 14 * S, '🌀 SPIRAL + GUARDS FLIPPED!', '#f0abfc', true);
        }
      } else {
        shot.age += dt;
        const subSteps = 3;
        const sdt = dt / subSteps;

        for (let sub = 0; sub < subSteps && shot && !shot.caughtByWard && !shot.inPipe && !shot.inSpiral; sub++) {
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

          // 1. Warp Pipe Intake Check
          if (!shot.pipeCooldown || shot.pipeCooldown <= 0) {
            const pipe = checkWarpPipeHit(shot.x, shot.y, oR);
            if (pipe) {
              pipe.pulse = 1.0;
              shot.inPipe = { pipe, t: 0, dur: 0.22 };
              sfx.playWarp();
              spawnBurst(pipe.inX, pipe.inY, '#6ee7b7', 14, 0.9);
              spawnPopup(pipe.inX, pipe.inY - 16 * S, '🎺 WARP IN!', '#6ee7b7', true);
              break;
            }
          }

          // 2. Spiral Vortex Intake Check
          if (!shot.spiralCooldown || shot.spiralCooldown <= 0) {
            const sp = checkSpiralHit(shot.x, shot.y, oR);
            if (sp) {
              sp.pulse = 1.0;
              shot.inSpiral = { sp, t: 0, dur: 0.24 };
              sfx.playWarp();
              spawnBurst(sp.inX, sp.inY, '#f0abfc', 14, 0.95);
              spawnPopup(sp.inX, sp.inY - 16 * S, '🌀 SPIRAL WARP!', '#f0abfc', true);
              break;
            }
          }

          // 3. Side Pong Bat Bounce + Linked Shield/Guard Trigger!
          const padHit = checkPaddleHit(shot.x, shot.y, oR);
          if (padHit) {
            const b = computePaddleBounce(shot.y, shot.vx, shot.vy, padHit.paddle, padHit.padY);
            shot.vx = b.vx;
            shot.vy = b.vy;
            shot.x = padHit.paddle.x + padHit.nx * (padHit.paddle.w / 2 + oR + 3);
            shot.banked = true;
            shot.guardHits = 0;
            lastShotWasBanked = true;

            // Linked Contraption Effect: Pong Bat cracks open Iron Shield & magnetizes Scoops!
            const hadIron = wards.some((w) => w.iron);
            shieldOpenTimer = Math.max(shieldOpenTimer, 4.8);
            guardStunTimer = Math.max(guardStunTimer, 2.6);
            scoopMagnetTimer = Math.max(scoopMagnetTimer, 4.5);
            spawnLinkPulse(shot.x, shot.y, c.x, c.y + 34 * S, '#38bdf8');

            sfx.playPaddleBank();
            spawnBurst(shot.x, shot.y, '#38bdf8', 14, 0.9);
            spawnPopup(
              shot.x - padHit.nx * 46 * S,
              shot.y - 8 * S,
              hadIron ? '🏓 BANK + 🔗 SHIELD OPEN!' : '🏓 BANK + 🔗 GUARD STUN!',
              '#85f2ff',
              true
            );
          }

          // 4. Linked Gear Switch Bumper Bounce
          const fdHit = checkFloatDeflectorHit(shot.x, shot.y, oR);
          if (fdHit) {
            const dot = shot.vx * fdHit.nx + shot.vy * fdHit.ny;
            if (dot < 0) {
              shot.vx -= 1.9 * dot * fdHit.nx;
              shot.vy -= 1.9 * dot * fdHit.ny;
            }
            shot.x += fdHit.nx * 4;
            shot.y += fdHit.ny * 4;
            shot.banked = true;
            shot.guardHits = 0;
            lastShotWasBanked = true;
            fdHit.fd.hitAnim = 1.0;

            // Linked Contraption Effect: Locks Warp Pipe onto Core & magnetizes Scoops!
            guardStunTimer = Math.max(guardStunTimer, 3.2);
            scoopMagnetTimer = Math.max(scoopMagnetTimer, 5.0);
            if (warpPipes.length > 0) {
              warpPipes.forEach((wp) => {
                wp.lockedTimer = 5.5;
                spawnLinkPulse(fdHit.fd.x, fdHit.fd.y, wp.outX, wp.outY, '#fde047');
              });
              spawnPopup(fdHit.fd.x, fdHit.fd.y - 16 * S, '⚙️ LINK: PIPE LOCKED ON CORE!', '#fde047', true);
            } else {
              spawnLinkPulse(fdHit.fd.x, fdHit.fd.y, c.x, c.y + 30 * S, '#fde047');
              spawnPopup(fdHit.fd.x, fdHit.fd.y - 16 * S, '⚙️ LINK: GUARDS STUNNED!', '#fde047', true);
            }
            sfx.playPaddleBank();
            spawnBurst(shot.x, shot.y, '#ffe066', 12, 0.8);
          }

          // 5. Shaped Guard Arm Deflection & True Scoop Catch-and-Carry!
          if (!shot.phase && (!shot.ignoreGuardsTimer || shot.ignoreGuardsTimer <= 0)) {
            const wn = checkWardHit(shot.x, shot.y, oR);
            if (wn) {
              if (wn.isScoopCradle && wn.ward) {
                // SNAP CATCH inside Catcher Scoop Cup!
                wn.ward.carryingShot = true;
                shot.caughtByWard = wn.ward;
                shot.carryTravel = 0;
                shot.scooped = true;
                shot.banked = true;
                shot.guardHits = 0;
                shot.vx = 0;
                shot.vy = 0;
                lastShotWasBanked = true;

                // Linked Effect: Scoop catch parts other guards briefly!
                guardStunTimer = Math.max(guardStunTimer, 2.5);
                sfx.playCatch();
                spawnBurst(wn.cx, wn.cy, '#fde047', 16, 0.95);
                spawnPopup(wn.cx, wn.cy - 16 * S, '🥄 CAUGHT! RIDING TO TOP!', '#fde047', true);
                break;
              } else {
                shot.x += wn.nx * (wn.pen + 0.6);
                shot.y += wn.ny * (wn.pen + 0.6);

                const relVx = shot.vx - wn.wallVx;
                const relVy = shot.vy - wn.wallVy;
                const relDot = relVx * wn.nx + relVy * wn.ny;
                if (relDot < 0) {
                  const isAngledBumper = wn.shape === 'chevron' || wn.shape === 'sawtooth';
                  const rest = isAngledBumper ? 0.92 : 0.88;
                  shot.vx = wn.wallVx + relVx - (1 + rest) * relDot * wn.nx;
                  shot.vy = wn.wallVy + relVy - (1 + rest) * relDot * wn.ny;
                  sfx.playBounce();
                  spawnBurst(shot.x, shot.y, wn.iron ? '#cbd5e1' : WORLDS[worldIdx].bumperHi, 7, 0.65);

                  // Linked Effect: Angled V-Wing / Sawtooth ricochet supercharges Side Pong Bats!
                  if (isAngledBumper && paddles.length > 0) {
                    paddleSuperTimer = Math.max(paddleSuperTimer, 5.0);
                    paddles.forEach((p) => spawnLinkPulse(shot.x, shot.y, p.x, p.y, '#38bdf8'));
                  }
                }
                if (!shot.scooped) shot.guardHits++;
              }
            }
          }

          // 6. Deflected-Back Penalty (bounced off Guard & knocked back below danger line!)
          if (shot.leftSafeZone && shot.guardHits > 0 && !shot.scooped && shot.y > s.y - 26 * S && shot.vy > 20) {
            phaseActive = false;
            shot = null;
            loseHeart('Deflected Back by Guard!');
            resolveT = 0.05;
            break;
          }

          // 7. Check Direct Core Weak-Spot Hit OR Ball Stack Impact!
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
            playerMatchWindow = 1.65;
            streak++;
            const trickMul = shot.toppleDrop ? 1.85 : shot.scooped ? 1.75 : shot.banked ? 1.65 : 1;
            const wildMul = shot.wild ? 1.35 : 1;
            const critDmg = Math.round(34 * (shot.powerMul || 1) * trickMul * wildMul * (streak >= 3 ? 1.35 : 1));
            bossHp = Math.max(0, bossHp - critDmg);
            score += critDmg * 60;
            if (!shot.isDragonShot) addDragonFury(2);

            if (shot.toppleDrop) triggerToppleShockwave(shot.x, shot.y);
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
              shot.toppleDrop
                ? `🥄 TOPPLE CORE CRIT! -${critDmg} HP!`
                : shot.banked
                  ? `⚡ TRICK CORE CRIT! -${critDmg} HP!`
                  : `🎯 DIRECT CORE CRIT! -${critDmg} HP!`,
              '#ffe066',
              true
            );

            shot = null;
            syncHud();
            resolveT = 0.08;
            break;
          } else if (hitOrb) {
            phaseActive = false;
            playerMatchWindow = 1.65;
            const sx = shot.x;
            const sy = shot.y;
            const wasTopple = Boolean(shot.toppleDrop);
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
            if (wasTopple) {
              triggerToppleShockwave(sx, sy);
              spawnPopup(sx, sy - 16 * S, '💥 TOPPLE SLAM!', '#fde047', true);
            }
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

    // Keep newly landed Sky-Drop armor balls disruptive as they settle into valleys so they NEVER form 3-matches!
    for (const o of orbs) {
      if (o.skySettleTimer > 0) {
        o.skySettleTimer = Math.max(0, o.skySettleTimer - dt);
        let sameNeighbors = 0;
        for (const other of orbs) {
          if (other === o || other.stone || other.jackpot || other.lightning || other.col !== o.col) continue;
          if (Math.hypot(other.x - o.x, other.y - o.y) <= oR * 2.45) {
            sameNeighbors++;
            for (const third of orbs) {
              if (third === o || third === other || third.col !== o.col) continue;
              if (Math.hypot(third.x - other.x, third.y - other.y) <= oR * 2.45) {
                sameNeighbors += 2;
              }
            }
          }
        }
        if (sameNeighbors >= 2) {
          o.col = pickDisruptiveArmorColor(o.x, o.y, oR, spec.colorCount, orbs, o);
        }
      }
    }

    if (playerMatchWindow > 0) {
      playerMatchWindow = Math.max(turnPendingEnd ? 0.25 : 0, playerMatchWindow - dt);
    }

    if (resolveT > 0) {
      resolveT -= dt;
      if (resolveT <= 0) resolveMatches();
    }

    if (hasFiredThisStage && playerMatchWindow > 0 && !won && !lost && resolveT <= 0) {
      slideCheckTimer -= dt;
      if (slideCheckTimer <= 0) {
        slideCheckTimer = 0.13;
        resolveMatches();
      }
    }

    if (turnPendingEnd && !shot && resolveT <= 0 && !won && !lost) {
      turnSettleTimer -= dt;
      if (turnSettleTimer <= 0) {
        resolveMatches();
        if (resolveT <= 0 && !won && !lost) {
          finishPlayerTurn();
        }
      }
    }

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
  let aimPreview = null;
  if (dragging && aimPowerFrac > 0.04 && !shot && !won && !lost && !menuOpen && !tutorialModalOpen && !levelSelectOpen) {
    aimAngle = Math.atan2(aimVel.x, -aimVel.y) * 0.58;
    aimPreview = computeAimPreview(c, s, cR, oR, GM, launcher, elapsed);
    if (aimCancelled) {
      // Below fire threshold: show only dim shrinking stub dots (no target lock reticle) so you feel it won't fire!
      aimPreview.targetReticle = null;
      aimPreview.ghostRailWait = null;
      aimPreview.scoopArcWard = null;
    }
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

  // Glowing Golden Weak-Spot Ring around 3D Boss Core
  if (!won) {
    ctx.strokeStyle = 'rgba(255, 214, 70, 0.75)';
    ctx.lineWidth = 3.2 * S;
    ctx.beginPath();
    ctx.arc(c.x, c.y, cR, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLinkedContraptions(
    c,
    now,
    aimPreview?.lockedPaddle || null,
    aimPreview?.activePipe || null,
    aimPreview?.activeSpiral || null
  );

  // Top 12-o'clock Drop Chute Indicator whenever a Catcher Scoop is on the board!
  const scoopWards = wards.filter((w) => w.shape === 'scoop');
  if (!won && scoopWards.length > 0) {
    const topDropR = Math.max(...scoopWards.map((w) => w.curR));
    const dropActive = scoopWards.some((w) => w.carryingShot) || aimPreview?.previewScooped;
    ctx.save();
    ctx.strokeStyle = dropActive ? '#fde047' : 'rgba(253, 224, 71, 0.48)';
    ctx.lineWidth = dropActive ? 2.4 * S : 1.5 * S;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(c.x, c.y - topDropR, 11 * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#07142e';
    ctx.strokeText('⬇ TOP DROP', c.x, c.y - topDropR - 14 * S);
    ctx.fillStyle = dropActive ? '#fde047' : 'rgba(254, 240, 138, 0.78)';
    ctx.fillText('⬇ TOP DROP', c.x, c.y - topDropR - 14 * S);
    ctx.restore();
  }

  // Cartoon-3D Beveled Expanding Guard Bumpers & Outward Catcher Scoop Cups!
  if (!won) {
    wards.forEach((w) => {
      const effR = w.curR + (guardStunTimer > 0 && !w.iron ? 8 * S : 0);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(c.x, c.y, effR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = phaseActive ? 0.35 : 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (w.shape === 'scoop') {
        const sc = getScoopCenterAt(w, c);
        const isMag = scoopMagnetTimer > 0;
        const isLit = w.carryingShot || aimPreview?.scoopArcWard === w || isMag;

        ctx.save();
        ctx.translate(sc.x, sc.y);
        // Open mouth faces radially outward (sc.ang); tips inward (+PI) right at 12-o'clock release!
        ctx.rotate(sc.ang + (w.tipAnim || 0) * Math.PI * 0.85);

        // Pulsing Catch Zone Pocket
        ctx.fillStyle = isLit ? 'rgba(253, 224, 71, 0.36)' : 'rgba(16, 185, 129, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, sc.r * 0.92, Math.PI * 0.36, Math.PI * 1.64);
        ctx.fill();

        // Outer U-Cup Rim (open on +X outward side, closed cradle on -X inner/side walls!)
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 10.5 * S;
        ctx.beginPath();
        ctx.arc(0, 0, sc.r * 0.85, Math.PI * 0.36, Math.PI * 1.64);
        ctx.stroke();

        ctx.strokeStyle = isMag ? '#38bdf8' : '#10b981';
        ctx.lineWidth = 6.6 * S;
        ctx.stroke();

        ctx.strokeStyle = isLit ? '#ffffff' : '#fde047';
        ctx.lineWidth = 2.4 * S;
        ctx.stroke();

        // Outward Lip Guides (shows exact open mouth entrance!)
        [Math.PI * 0.36, Math.PI * 1.64].forEach((lipA) => {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(Math.cos(lipA) * sc.r * 0.85, Math.sin(lipA) * sc.r * 0.85, 3.6 * S, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        if (!w.carryingShot && Math.sin(w.a) > -0.25) {
          ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#022c22';
          const lbl = isMag ? '🧲 CATCH' : '🥄 CATCH';
          ctx.strokeText(lbl, sc.x, sc.y + sc.r + 7 * S);
          ctx.fillStyle = '#fde047';
          ctx.fillText(lbl, sc.x, sc.y + sc.r + 7 * S);
        }
      } else if (!w.shape || w.shape === 'arc') {
        const drawArcSeg = (a1, a2) => {
          ctx.strokeStyle = w.iron ? '#0f172a' : world.bumperStroke;
          ctx.lineWidth = 11.5 * S;
          ctx.beginPath();
          ctx.arc(c.x, c.y, effR, a1, a2);
          ctx.stroke();

          ctx.strokeStyle = w.iron ? '#64748b' : guardStunTimer > 0 ? '#38bdf8' : world.bumperMid;
          ctx.lineWidth = 7.2 * S;
          ctx.stroke();

          ctx.strokeStyle = w.iron ? '#e2e8f0' : world.bumperHi;
          ctx.lineWidth = 2.5 * S;
          ctx.stroke();
        };

        if (w.iron && shieldOpenTimer > 0) {
          // Parted Iron Shield Gate (opened via Linked Pong Bat!)
          const gap = w.arc * 0.44;
          drawArcSeg(w.a - w.arc, w.a - gap);
          drawArcSeg(w.a + gap, w.a + w.arc);

          ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#07142e';
          ctx.strokeText('🔗 GATE OPEN!', c.x, c.y + effR + 13 * S);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('🔗 GATE OPEN!', c.x, c.y + effR + 13 * S);
        } else {
          drawArcSeg(w.a - w.arc, w.a + w.arc);
        }
      } else {
        const pts = getWardPolylineAt(w, c);
        if (pts && pts.length >= 2) {
          const isChevron = w.shape === 'chevron';
          const tracePoly = () => {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
            ctx.stroke();
          };

          ctx.strokeStyle = isChevron ? '#1e1b4b' : world.bumperStroke;
          ctx.lineWidth = 12 * S;
          tracePoly();

          ctx.strokeStyle = isChevron ? '#38bdf8' : world.bumperMid;
          ctx.lineWidth = 7.6 * S;
          tracePoly();

          ctx.strokeStyle = isChevron ? '#e0f2fe' : world.bumperHi;
          ctx.lineWidth = 2.6 * S;
          tracePoly();

          pts.forEach((pt, idx) => {
            if (idx === 0 || idx === pts.length - 1) return;
            ctx.fillStyle = '#ffffff';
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

  // Curved Orbital Trajectory Dots + Target-Lock Bullseye + Bat Timing Assist!
  let pullX = s.x;
  let pullY = s.y;
  if (aimPreview) {
    pullX = s.x - (aimVel.x / (launcher.speed * S)) * 0.36;
    pullY = s.y - (aimVel.y / (launcher.speed * S)) * 0.36;
    const st = BALL_STYLES[curCol % BALL_STYLES.length];

    // If Scoop Catch predicted, draw dashed orbital carry arc up to 12 o'clock!
    if (aimPreview.scoopArcWard) {
      const sw = aimPreview.scoopArcWard;
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2.6 * S;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, sw.curR + 8 * S, sw.a, -Math.PI / 2, sw.spd * guardReverseSign < 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Ghost Timing Indicator when aiming at a Pong Bat's rail before the bat arrives!
    if (aimPreview.ghostRailWait) {
      const gw = aimPreview.ghostRailWait;
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.roundRect(gw.x - 7 * S, gw.y - 24 * S, 14 * S, 48 * S, 6);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `900 ${Math.round(9.5 * S)}px 'Fredoka', sans-serif`;
      ctx.textAlign = gw.paddle.side === -1 ? 'left' : 'right';
      const lx = gw.x + (gw.paddle.side === -1 ? 14 * S : -14 * S);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#07142e';
      ctx.strokeText('⏳ WAIT FOR BAT...', lx, gw.y);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('⏳ WAIT FOR BAT...', lx, gw.y);
      ctx.restore();
    }

    aimPreview.dots.forEach((d, idx) => {
      const dotR = d.kind === 'blocked' ? 5.6 * S : Math.max(2.3, 4.5 - d.frac * 2.0) * S;
      const baseAlpha = aimCancelled ? 0.35 : 0.96;
      ctx.globalAlpha = Math.max(0.18, (1 - d.frac * 0.72) * baseAlpha);
      ctx.fillStyle = aimCancelled
        ? '#94a3b8'
        : d.kind === 'scoop'
          ? '#fde047'
          : d.kind === 'blocked'
            ? '#ff3b5c'
            : wildActive
              ? `hsl(${(idx * 24 + now * 0.25) % 360}, 95%, 68%)`
              : d.kind === 'locked'
                ? '#4ade80'
                : d.kind === 'banked'
                  ? '#38bdf8'
                  : '#ffffff';
      ctx.strokeStyle =
        d.kind === 'scoop' ? '#064e3b' : d.kind === 'blocked' ? '#590012' : d.kind === 'locked' ? '#052e16' : st.stroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Target-Lock Bullseye Reticle & Clear Impact Callout!
    if (aimPreview.targetReticle) {
      const tr = aimPreview.targetReticle;
      const pulseR = (15 + Math.sin(now * 0.014) * 2.5) * S;
      ctx.save();
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 2.6 * S;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      if (!tr.blocked) {
        ctx.beginPath();
        ctx.moveTo(tr.x - pulseR - 4 * S, tr.y);
        ctx.lineTo(tr.x - pulseR + 3 * S, tr.y);
        ctx.moveTo(tr.x + pulseR - 3 * S, tr.y);
        ctx.lineTo(tr.x + pulseR + 4 * S, tr.y);
        ctx.moveTo(tr.x, tr.y - pulseR - 4 * S);
        ctx.lineTo(tr.x, tr.y - pulseR + 3 * S);
        ctx.moveTo(tr.x, tr.y + pulseR - 3 * S);
        ctx.lineTo(tr.x, tr.y + pulseR + 4 * S);
        ctx.stroke();
      }

      if (tr.label) {
        const ly = Math.max(82 * S, tr.y - 22 * S);
        const lx = Math.max(66 * S, Math.min(W - 66 * S, tr.x));
        ctx.font = `900 ${Math.round(10.5 * S)}px 'Fredoka', sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(6, 14, 34, 0.95)';
        ctx.strokeText(tr.label, lx, ly);
        ctx.fillStyle = tr.color;
        ctx.fillText(tr.label, lx, ly);
      }
      ctx.restore();
    }
  }

  drawCartoonLauncher(s, aimAngle, pullX, pullY, now);

  // Next-Ball Preview + Remaining Limited Swaps Tag!
  if (!won && !lost && moves > 0) {
    const nx = s.x + 52 * S;
    const ny = s.y + 10;
    ctx.fillStyle = swapsLeft > 0 ? 'rgba(8, 22, 52, 0.82)' : 'rgba(30, 35, 52, 0.65)';
    ctx.strokeStyle = swapsLeft > 0 ? 'rgba(110, 231, 183, 0.55)' : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(nx, ny, 15 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCartoon3DBall(nx, ny, 9.6 * S, { col: nxtCol }, now);

    ctx.font = `900 ${Math.round(8.5 * S)}px 'Fredoka', sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#06122b';
    const swapTag = `⇄${swapsLeft}`;
    ctx.strokeText(swapTag, nx, ny + 22 * S);
    ctx.fillStyle = swapsLeft > 0 ? '#6ee7b7' : '#94a3b8';
    ctx.fillText(swapTag, nx, ny + 22 * S);
  }

  if (shot) {
    const st = BALL_STYLES[shot.col % BALL_STYLES.length];
    const isFever = streak >= 3 || shot.banked || shot.scooped;
    shot.trail.forEach((t, i) => {
      ctx.fillStyle = shot.scooped ? '#fde047' : isFever ? '#ffd166' : shot.wild ? '#fff099' : st.hi;
      ctx.globalAlpha = (i / shot.trail.length) * (isFever ? 0.58 : 0.38);
      ctx.beginPath();
      ctx.arc(t.x, t.y, oR * (i / shot.trail.length) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const flightAng = shot.caughtByWard ? 0 : Math.atan2(shot.vy, shot.vx) + Math.PI / 2;
    const squashX = shot.caughtByWard ? 1 : 0.9;
    const squashY = shot.caughtByWard ? 1 : 1.13;
    drawCartoon3DBall(shot.x, shot.y, oR, shot, now, squashX, squashY, flightAng);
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
