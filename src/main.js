import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { AstraSlingGame } from './games/AstraSlingGame.js';
import { ClockworkCubedGame } from './games/ClockworkCubedGame.js';
import { PrismForgeGame } from './games/PrismForgeGame.js';
import { generateMeshy3DModel, loadGLBFromFile } from './services/meshy.js';
import { sfx } from './audio/synth.js';

// --- DOM Elements ---
const stageContainer = document.getElementById('canvas-stage');
const labelPrimaryStat = document.getElementById('label-primary-stat');
const valMoves = document.getElementById('val-moves');
const labelProgress = document.getElementById('label-progress');
const valProgress = document.getElementById('val-progress');
const valScore = document.getElementById('val-score');
const calloutLayer = document.getElementById('callout-layer');
const controlsSlot = document.getElementById('game-controls-slot');
const hintText = document.getElementById('game-hint-text');

const victoryModal = document.getElementById('victory-modal');
const victoryEyebrow = document.getElementById('victory-eyebrow');
const victoryTitle = document.getElementById('victory-title');
const victorySummary = document.getElementById('victory-summary');
const btnReplayStage = document.getElementById('btn-replay-stage');
const btnNextStage = document.getElementById('btn-next-stage');

const btnAudio = document.getElementById('btn-audio');
const audioLabel = document.getElementById('audio-label');
const btnReset = document.getElementById('btn-reset');

// Meshy Drawer Elements
const btnMeshy = document.getElementById('btn-meshy');
const btnCloseMeshy = document.getElementById('btn-close-meshy');
const meshyDrawer = document.getElementById('meshy-drawer');
const meshyApiKeyInput = document.getElementById('meshy-api-key');
const meshyTargetSelect = document.getElementById('meshy-target-game');
const meshyPromptInput = document.getElementById('meshy-prompt');
const btnGenerateMeshy = document.getElementById('btn-generate-meshy');
const meshyStatusBox = document.getElementById('meshy-status-box');
const meshyStatusText = document.getElementById('meshy-status-text');
const meshyProgressPct = document.getElementById('meshy-progress-pct');
const meshyProgressFill = document.getElementById('meshy-progress-fill');
const customGlbInput = document.getElementById('custom-glb-file');

// --- Three.js Core Engine Setup ---
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
stageContainer.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07090f);
scene.fog = new THREE.FogExp2(0x07090f, 0.028);

// Studio PBR Image-Based Lighting
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);

// Vibrant Mobile Studio Lighting (Front Key + Warm Top + Rim)
const keyLight = new THREE.DirectionalLight(0xfff0cc, 2.3);
keyLight.position.set(-3, 7, 9);
const frontLight = new THREE.DirectionalLight(0xffffff, 1.35);
frontLight.position.set(1.5, 1.5, 12);
const rimLight = new THREE.DirectionalLight(0x5ac8ff, 1.3);
rimLight.position.set(-6, 4, -5);
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x2d3856, 1.15);
scene.add(keyLight, frontLight, rimLight, hemiLight);

// Subtle Floating Golden & Starlight Dust Motes in 3D Space
const dustCount = 160;
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 24;
  dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
  dustPositions[i * 3 + 2] = -3 - Math.random() * 14;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xf5c869,
  size: 0.065,
  transparent: true,
  opacity: 0.45
});
const dustPoints = new THREE.Points(dustGeo, dustMat);
scene.add(dustPoints);

// Post-Processing Composer with UnrealBloomPass (high threshold preserves rich candy saturation!)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.48, // strength
  0.38, // radius
  0.88  // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// --- Toast & HUD Callbacks ---
function showToast(text) {
  const el = document.createElement('div');
  el.className = 'combo-toast';
  el.textContent = text;
  calloutLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

function updateHud({ primaryLabel, moves, progressLabel, progress, score, stageIndex }) {
  if (primaryLabel) labelPrimaryStat.textContent = primaryLabel;
  valMoves.textContent = `${moves}`;
  if (progressLabel) labelProgress.textContent = progressLabel;
  valProgress.textContent = progress;
  valScore.textContent = Number(score || 0).toLocaleString();

  document.querySelectorAll('.lvl-btn').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.level) === stageIndex);
  });
}

function showVictory({ eyebrow, title, summary }) {
  victoryEyebrow.textContent = eyebrow;
  victoryTitle.textContent = title;
  victorySummary.textContent = summary;
  victoryModal.classList.remove('is-hidden');
}

const sharedCallbacks = {
  onHudUpdate: updateHud,
  onToast: showToast,
  onVictory: showVictory
};

// --- Instantiate All 3 Original 3D Games ---
const games = {
  astra: new AstraSlingGame({ scene, camera, callbacks: sharedCallbacks }),
  cubed: new ClockworkCubedGame({ scene, camera, callbacks: sharedCallbacks }),
  prism: new PrismForgeGame({ scene, camera, callbacks: sharedCallbacks })
};

let activeKey = 'astra';
let activeGame = games.astra;

function adaptCameraFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  // Widen vertical FOV automatically on portrait mobile screens so full 3D board fits cleanly
  camera.fov = aspect < 0.8 ? 62 : aspect < 1.1 ? 52 : 45;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

function renderFooterControls(gameInstance) {
  const cfg = gameInstance.getFooterConfig();
  hintText.textContent = cfg.hint;
  controlsSlot.innerHTML = '';

  cfg.buttons.forEach((b) => {
    const btn = document.createElement('button');
    btn.id = b.id;
    btn.type = 'button';
    btn.className = `tactile-pill-btn${b.gold ? ' is-gold' : ''}`;
    btn.textContent = b.label;
    btn.addEventListener('click', () => {
      sfx.unlock();
      b.onClick();
    });
    controlsSlot.appendChild(btn);
  });
}

function switchGame(key) {
  if (!games[key]) return;
  victoryModal.classList.add('is-hidden');
  activeGame.unmount();

  activeKey = key;
  activeGame = games[key];
  adaptCameraFov();
  activeGame.mount();
  renderFooterControls(activeGame);

  document.querySelectorAll('.game-tab').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.game === key);
  });
  meshyTargetSelect.value = key;
}

// Initial Mount
adaptCameraFov();
activeGame.mount();
renderFooterControls(activeGame);

// --- Pointer Input Forwarding ---
function toNDC(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
    y: -((e.clientY - rect.top) / rect.height) * 2 + 1
  };
}

stageContainer.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  stageContainer.setPointerCapture(e.pointerId);
  const { x, y } = toNDC(e);
  activeGame.onPointerDown?.(x, y);
});

stageContainer.addEventListener('pointermove', (e) => {
  const { x, y } = toNDC(e);
  activeGame.onPointerMove?.(x, y);
});

stageContainer.addEventListener('pointerup', () => {
  activeGame.onPointerUp?.();
});

stageContainer.addEventListener('pointercancel', () => {
  activeGame.onPointerUp?.();
});

// --- UI Event Wiring ---
document.querySelectorAll('.game-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    sfx.unlock();
    sfx.playSwap();
    switchGame(tab.dataset.game);
  });
});

document.querySelectorAll('.lvl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.unlock();
    victoryModal.classList.add('is-hidden');
    activeGame.loadStage(Number(btn.dataset.level));
  });
});

btnReset.addEventListener('click', () => {
  sfx.unlock();
  victoryModal.classList.add('is-hidden');
  activeGame.loadStage(activeGame.stageIndex);
  showToast('Stage Reset');
});

btnReplayStage.addEventListener('click', () => {
  victoryModal.classList.add('is-hidden');
  activeGame.loadStage(activeGame.stageIndex);
});

btnNextStage.addEventListener('click', () => {
  victoryModal.classList.add('is-hidden');
  activeGame.loadStage((activeGame.stageIndex + 1) % 3);
});

btnAudio.addEventListener('click', () => {
  const on = sfx.toggle();
  audioLabel.textContent = on ? 'SFX ON' : 'SFX MUTED';
});

// --- Meshy 3D Asset Forge Wiring ---
const savedMeshyKey = localStorage.getItem('meshy_api_key') || import.meta.env.VITE_MESHY_API_KEY || '';
meshyApiKeyInput.value = savedMeshyKey;

btnMeshy.addEventListener('click', () => {
  meshyDrawer.classList.toggle('is-hidden');
});

btnCloseMeshy.addEventListener('click', () => {
  meshyDrawer.classList.add('is-hidden');
});

document.querySelectorAll('.chip-btn').forEach((chip) => {
  chip.addEventListener('click', () => {
    meshyPromptInput.value = chip.dataset.prompt;
    if (chip.dataset.target) {
      meshyTargetSelect.value = chip.dataset.target;
    }
  });
});

btnGenerateMeshy.addEventListener('click', async () => {
  const apiKey = meshyApiKeyInput.value.trim();
  const prompt = meshyPromptInput.value.trim();
  const targetGameKey = meshyTargetSelect.value;

  if (apiKey) localStorage.setItem('meshy_api_key', apiKey);

  meshyStatusBox.classList.remove('is-hidden');
  btnGenerateMeshy.disabled = true;

  try {
    const radiusByGame = { astra: 1.62, cubed: 0.9, prism: 1.35 };
    const modelGroup = await generateMeshy3DModel({
      apiKey,
      prompt,
      targetRadius: radiusByGame[targetGameKey] || 1.6,
      onProgress: ({ status, progress }) => {
        meshyStatusText.textContent = status;
        meshyProgressPct.textContent = `${Math.round(progress)}%`;
        meshyProgressFill.style.width = `${progress}%`;
      }
    });

    if (activeKey !== targetGameKey) switchGame(targetGameKey);
    games[targetGameKey].setCustomModel(modelGroup);
    meshyDrawer.classList.add('is-hidden');
  } catch (err) {
    meshyStatusText.textContent = err.message || 'Meshy generation failed.';
    meshyProgressPct.textContent = 'ERR';
  } finally {
    btnGenerateMeshy.disabled = false;
  }
});

customGlbInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const targetGameKey = meshyTargetSelect.value;
  const radiusByGame = { astra: 1.62, cubed: 0.9, prism: 1.35 };

  try {
    const modelGroup = await loadGLBFromFile(file, radiusByGame[targetGameKey] || 1.6);
    if (activeKey !== targetGameKey) switchGame(targetGameKey);
    games[targetGameKey].setCustomModel(modelGroup);
    meshyDrawer.classList.add('is-hidden');
  } catch (err) {
    showToast(`Failed to load GLB: ${err.message}`);
  }
});

// --- Resize Handling ---
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
  adaptCameraFov();
});

// --- Main 60fps Render Loop ---
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.033, clock.getDelta());
  const elapsed = clock.elapsedTime;

  dustPoints.rotation.y = elapsed * 0.025;
  activeGame.update(dt, elapsed);
  composer.render();
}

animate();
