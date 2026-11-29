import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadGLBFromURL } from '../services/meshy.js';

const BOSS_MODELS = [
  { url: './models/core_clockwork_drake.glb', mat: null },
  {
    url: './models/core_abyssal_kraken.glb',
    mat: new THREE.MeshPhysicalMaterial({
      color: 0x16b8a6,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.9
    })
  },
  {
    url: './models/core_obsidian_kitsune.glb',
    mat: new THREE.MeshPhysicalMaterial({
      color: 0xd9385a,
      metalness: 0.48,
      roughness: 0.25,
      clearcoat: 0.9
    })
  },
  { url: './models/core_clockwork_drake.glb', mat: null }
];

export class ThreeTouchLayer {
  constructor(container) {
    this.container = container;
    this.w = container.clientWidth || 380;
    this.h = container.clientHeight || 720;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.w, this.h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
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

    // Crisp Cartoon-3D Toy Lighting
    const key = new THREE.DirectionalLight(0xfff5db, 2.2);
    key.position.set(-120, 180, 260);
    const fill = new THREE.DirectionalLight(0x8cd6ff, 1.1);
    fill.position.set(140, -80, 180);
    const amb = new THREE.AmbientLight(0xffffff, 0.75);
    this.scene.add(key, fill, amb);

    this.bossAnchor = new THREE.Group();
    this.cannonAnchor = new THREE.Group();
    this.scene.add(this.bossAnchor, this.cannonAnchor);

    // Procedural toy fallback while GLB streams in
    const fallbackCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshPhysicalMaterial({ color: 0xf5a623, metalness: 0.75, roughness: 0.22 })
    );
    this.bossAnchor.add(fallbackCore);

    this.loadedBosses = new Map();
    this.dragonCannon = null;
    this.currentWorldIdx = 0;
    this.hitPulse = 0;

    this.preload();
  }

  preload() {
    BOSS_MODELS.forEach((cfg, idx) => {
      loadGLBFromURL(cfg.url, 1.0)
        .then((group) => {
          if (cfg.mat) {
            group.traverse((ch) => {
              if (ch.isMesh) ch.material = cfg.mat;
            });
          }
          this.loadedBosses.set(idx, group);
          if (this.currentWorldIdx === idx) this.setWorld(idx);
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
    this.currentWorldIdx = worldIdx % BOSS_MODELS.length;
    if (this.loadedBosses.has(this.currentWorldIdx)) {
      this.bossAnchor.clear();
      this.bossAnchor.add(this.loadedBosses.get(this.currentWorldIdx).clone(true));
    }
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

    // Sync 3D Boss Core to exact pixel center of 2D arena
    this.bossAnchor.visible = !won;
    this.bossAnchor.position.set(coreX - this.w / 2, this.h / 2 - coreY, 0);
    const pulseScale = 1 + this.hitPulse * 0.14;
    this.bossAnchor.scale.setScalar(coreRadius * 1.02 * pulseScale);
    this.bossAnchor.rotation.y = elapsed * 0.65;
    this.bossAnchor.rotation.x = Math.sin(elapsed * 1.1) * 0.16;

    // Sync 3D Dragonmaw Cannon when selected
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
