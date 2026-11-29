import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadGLBFromURL } from '../services/meshy.js';

const MODEL_URLS = {
  drake: './models/core_clockwork_drake.glb',
  kraken: './models/core_abyssal_kraken.glb',
  kitsune: './models/core_obsidian_kitsune.glb'
};

// 10 World-Matched 3D Boss Relic Configurations (reusing 3 cached GLBs for instant mobile performance!)
const WORLD_BOSS_THEMES = [
  // 0: Olympus Clouds — Ivory & Gold Marble Relic
  { model: 'drake', color: 0xffe49c, metalness: 0.62, roughness: 0.24 },
  // 1: Celestial Fresco — Renaissance Gilt Bronze Relic
  { model: 'kitsune', color: 0xe89b3c, metalness: 0.68, roughness: 0.26 },
  // 2: Sunken Atlantis — Bioluminescent Sea-Glass Kraken
  { model: 'kraken', color: 0x22d3ee, metalness: 0.52, roughness: 0.2 },
  // 3: Coral Lagoon — Tropical Emerald Kraken
  { model: 'kraken', color: 0x16b8a6, metalness: 0.55, roughness: 0.24 },
  // 4: Nebula Cosmos — Astral Amethyst Relic
  { model: 'kitsune', color: 0xc084fc, metalness: 0.6, roughness: 0.18 },
  // 5: Starforge Eclipse — Original Brass Clockwork Drake
  { model: 'drake', color: null, metalness: 0.7, roughness: 0.22 },
  // 6: Hades Underworld — Obsidian & Crimson Kitsune
  { model: 'kitsune', color: 0xe11d48, metalness: 0.52, roughness: 0.24 },
  // 7: Dragon Treasury — Molten Gold Dragon Core
  { model: 'drake', color: 0xfbbf24, metalness: 0.8, roughness: 0.18 },
  // 8: Sky Citadel — Original Clockwork Drake
  { model: 'drake', color: null, metalness: 0.7, roughness: 0.22 },
  // 9: Sakura Shrine — Rose-Jade Kitsune
  { model: 'kitsune', color: 0xf472b6, metalness: 0.46, roughness: 0.26 }
];

export class ThreeTouchLayer {
  constructor(container) {
    this.container = container;
    this.w = container.clientWidth || 380;
    this.h = container.clientHeight || 720;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.w, this.h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.OrthographicCamera(
      -this.w / 2,
      this.w / 2,
      this.h / 2,
      -this.h / 2,
      -600,
      600
    );
    this.camera.position.set(0, 0, 300);

    const key = new THREE.DirectionalLight(0xfff5db, 2.2);
    key.position.set(-120, 180, 260);
    const fill = new THREE.DirectionalLight(0x8cd6ff, 1.1);
    fill.position.set(140, -80, 180);
    const amb = new THREE.AmbientLight(0xffffff, 0.75);
    this.scene.add(key, fill, amb);

    this.bossAnchor = new THREE.Group();
    this.cannonAnchor = new THREE.Group();
    this.scene.add(this.bossAnchor, this.cannonAnchor);

    const fallbackCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshPhysicalMaterial({ color: 0xf5a623, metalness: 0.75, roughness: 0.22 })
    );
    this.bossAnchor.add(fallbackCore);

    this.baseModels = new Map();
    this.dragonCannon = null;
    this.currentWorldIdx = 0;
    this.hitPulse = 0;

    this.preload();
  }

  preload() {
    Object.entries(MODEL_URLS).forEach(([key, url]) => {
      loadGLBFromURL(url, 1.0)
        .then((group) => {
          this.baseModels.set(key, group);
          this.setWorld(this.currentWorldIdx);
        })
        .catch(() => {});
    });

    loadGLBFromURL('./models/launcher_dragon_cannon.glb', 1.0)
      .then((group) => {
        this.dragonCannon = group;
        this.cannonAnchor.clear();
        this.cannonAnchor.add(group);
      })
      .catch(() => {});
  }

  setWorld(worldIdx) {
    this.currentWorldIdx = worldIdx % WORLD_BOSS_THEMES.length;
    const cfg = WORLD_BOSS_THEMES[this.currentWorldIdx];
    const base = this.baseModels.get(cfg.model);
    if (!base) return;

    const inst = base.clone(true);
    if (cfg.color !== null) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: cfg.color,
        metalness: cfg.metalness,
        roughness: cfg.roughness,
        clearcoat: 0.88
      });
      inst.traverse((ch) => {
        if (ch.isMesh) ch.material = mat;
      });
    }
    this.bossAnchor.clear();
    this.bossAnchor.add(inst);
  }

  triggerBossHit() {
    this.hitPulse = 1.0;
  }

  resize(w, h) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.renderer.setSize(this.w, this.h);
    this.camera.left = -this.w / 2;
    this.camera.right = this.w / 2;
    this.camera.top = this.h / 2;
    this.camera.bottom = -this.h / 2;
    this.camera.updateProjectionMatrix();
  }

  render({
    dt,
    elapsed,
    coreX,
    coreY,
    coreRadius,
    won,
    slingX,
    slingY,
    show3DCannon,
    aimAngle,
    recoil,
    scaleFactor
  }) {
    if (this.hitPulse > 0) this.hitPulse = Math.max(0, this.hitPulse - dt * 4.5);

    this.bossAnchor.visible = !won;
    this.bossAnchor.position.set(coreX - this.w / 2, this.h / 2 - coreY, 0);
    const pulseScale = 1 + this.hitPulse * 0.14;
    this.bossAnchor.scale.setScalar(coreRadius * 1.02 * pulseScale);
    this.bossAnchor.rotation.y = elapsed * 0.65;
    this.bossAnchor.rotation.x = Math.sin(elapsed * 1.1) * 0.16;

    this.cannonAnchor.visible = Boolean(show3DCannon && this.dragonCannon && !won);
    if (this.cannonAnchor.visible) {
      this.cannonAnchor.position.set(
        slingX - this.w / 2,
        this.h / 2 - (slingY + 4 + recoil),
        40
      );
      this.cannonAnchor.scale.setScalar(34 * scaleFactor);
      this.cannonAnchor.rotation.set(0.22, Math.sin(elapsed * 2) * 0.08, -aimAngle);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
