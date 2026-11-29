import * as THREE from 'three';
import {
  ELEMENT_PALETTE,
  MATERIALS,
  createDragonRelicCore,
  createElementalSpiritMesh
} from '../engine/sculptures.js';
import { VFXManager } from '../engine/vfx.js';
import { loadGLBFromURL } from '../services/meshy.js';
import { sfx } from '../audio/synth.js';

const CORE_POS = new THREE.Vector3(0, 1.25, 0);
const SLING_POS = new THREE.Vector3(0, -3.45, 0);
const CORE_RADIUS = 1.48;
const ORB_RADIUS = 0.37;
const GM_GRAVITY = 34.0;

const BIOME_TINTS = [
  null, // Stage 0 uses full PBR refined texture from Meshy!
  new THREE.MeshPhysicalMaterial({
    color: 0x26b8a8,
    emissive: 0x063d3a,
    emissiveIntensity: 0.45,
    metalness: 0.78,
    roughness: 0.2,
    clearcoat: 1.0
  }),
  new THREE.MeshPhysicalMaterial({
    color: 0x241d2e,
    emissive: 0x6e0d2c,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.18,
    clearcoat: 1.0
  })
];

const STAGES = [
  {
    name: 'Clockwork Drake Core',
    modelUrl: './models/core_clockwork_drake.glb',
    moves: 14,
    orbCount: 16,
    shields: [{ radius: 2.35, arc: 0.42, speed: 0.95, phase: Math.PI * 1.5 }]
  },
  {
    name: 'Abyssal Kraken Core',
    modelUrl: './models/core_abyssal_kraken.glb',
    moves: 15,
    orbCount: 20,
    shields: [
      { radius: 2.35, arc: 0.38, speed: 1.1, phase: Math.PI * 1.25 },
      { radius: 2.85, arc: 0.34, speed: -0.85, phase: Math.PI * 1.75 }
    ]
  },
  {
    name: 'Obsidian Kitsune Core',
    modelUrl: './models/core_obsidian_kitsune.glb',
    moves: 16,
    orbCount: 22,
    shields: [
      { radius: 2.4, arc: 0.34, speed: 1.15, phase: 0 },
      { radius: 2.4, arc: 0.34, speed: 1.15, phase: (Math.PI * 2) / 3 },
      { radius: 2.4, arc: 0.34, speed: 1.15, phase: (Math.PI * 4) / 3 }
    ]
  }
];

export class AstraSlingGame {
  constructor({ scene, camera, callbacks }) {
    this.scene = scene;
    this.camera = camera;
    this.callbacks = callbacks;

    this.root = new THREE.Group();
    this.vfx = new VFXManager(this.root);
    this.customRelicTemplate = null;
    this.preloadedCores = new Map();
    this.dragonCannonMesh = null;
    this.useDragonCannon = true;

    this.stageIndex = 0;
    this.moves = 14;
    this.score = 0;
    this.shieldHp = 100;
    this.comboChain = 0;

    // Boosters
    this.slowTimer = 0;
    this.phaseActive = false;
    this.wildActive = false;

    this.orbs = [];
    this.shields = [];
    this.activeShot = null;
    this.currentColor = 0;
    this.nextColor = 1;
    this.pendingResolve = 0;
    this.won = false;

    this.isDragging = false;
    this.launchVel = new THREE.Vector2(0, 0);
    this.pointerPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.raycaster = new THREE.Raycaster();

    this.buildStaticRig();
    this.preloadMeshyAssets();
  }

  preloadMeshyAssets() {
    STAGES.forEach((st, idx) => {
      loadGLBFromURL(st.modelUrl, CORE_RADIUS * 0.98)
        .then((group) => {
          // Apply custom luxury PBR shader on untextured preview meshes while keeping full PBR textures intact
          const tintMat = BIOME_TINTS[idx];
          if (tintMat) {
            group.traverse((ch) => {
              if (ch.isMesh && !ch.material?.map) {
                ch.material = tintMat;
              }
            });
          }
          this.preloadedCores.set(idx, group);
          if (this.stageIndex === idx && !this.customRelicTemplate) {
            this.rebuildRelicMesh();
          }
        })
        .catch(() => {});
    });

    loadGLBFromURL('./models/launcher_dragon_cannon.glb', 0.85)
      .then((cannon) => {
        this.dragonCannonMesh = cannon;
        this.refreshLauncherMesh();
      })
      .catch(() => {});
  }

  buildStaticRig() {
    // Danger Overload Horizon Ring
    const dangerRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.85, 0.02, 8, 80),
      new THREE.MeshBasicMaterial({ color: 0xff425e, transparent: true, opacity: 0.25 })
    );
    dangerRing.position.copy(CORE_POS);
    this.root.add(dangerRing);

    // 3D Launcher Group at bottom
    this.slingGroup = new THREE.Group();
    this.slingGroup.position.copy(SLING_POS);

    this.defaultFork = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.85, 16), MATERIALS.gold);
    handle.position.y = -0.58;
    const forkArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.085, 14, 32, Math.PI),
      MATERIALS.gold
    );
    forkArc.rotation.z = Math.PI;
    forkArc.position.y = 0.08;
    this.defaultFork.add(handle, forkArc);
    this.slingGroup.add(this.defaultFork);

    this.cannonHolder = new THREE.Group();
    this.cannonHolder.position.set(0, -0.22, 0);
    this.slingGroup.add(this.cannonHolder);

    const bandMat = new THREE.LineBasicMaterial({ color: 0xffdf8e, transparent: true, opacity: 0.85 });
    this.bandGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.52, 0.08, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.52, 0.08, 0)
    ]);
    this.bandLine = new THREE.Line(this.bandGeo, bandMat);
    this.slingGroup.add(this.bandLine);
    this.root.add(this.slingGroup);

    this.aimBeads = [];
    const beadGeo = new THREE.SphereGeometry(0.075, 10, 10);
    for (let i = 0; i < 48; i++) {
      const bead = new THREE.Mesh(
        beadGeo,
        new THREE.MeshBasicMaterial({ color: 0xffdf8e, transparent: true, opacity: 0.85 })
      );
      bead.visible = false;
      this.root.add(bead);
      this.aimBeads.push(bead);
    }

    this.loadedOrbHolder = new THREE.Group();
    this.nextOrbHolder = new THREE.Group();
    this.nextOrbHolder.position.set(SLING_POS.x + 1.25, SLING_POS.y - 0.3, 0);
    this.nextOrbHolder.scale.setScalar(0.62);
    this.root.add(this.loadedOrbHolder, this.nextOrbHolder);
  }

  refreshLauncherMesh() {
    this.cannonHolder.clear();
    if (this.useDragonCannon && this.dragonCannonMesh) {
      this.defaultFork.visible = false;
      const clone = this.dragonCannonMesh.clone(true);
      this.cannonHolder.add(clone);
    } else {
      this.defaultFork.visible = true;
    }
  }

  mount() {
    this.scene.add(this.root);
    this.camera.position.set(0, -0.55, 11.4);
    this.camera.lookAt(0, -0.35, 0);
    this.loadStage(this.stageIndex);
  }

  unmount() {
    this.vfx.clear();
    this.scene.remove(this.root);
  }

  getFooterConfig() {
    return {
      hint: 'Guards dynamically expand outside stacked orb layers! Use Chrono Slow, Phase Pierce, or Dragonmaw Cannon to shatter Boss Relics.',
      buttons: [
        {
          id: 'btn-chrono-slow',
          label: '❄️ Chrono Slow',
          onClick: () => {
            this.slowTimer = 7.0;
            sfx.playBooster();
            this.callbacks.onToast?.('❄️ CHRONO SLOW: Guard Arms -80% Speed!');
          }
        },
        {
          id: 'btn-phase-shot',
          label: '⚡ Phase Pierce',
          onClick: () => {
            this.phaseActive = true;
            sfx.playBooster();
            this.callbacks.onToast?.('⚡ PHASE PIERCER: Next Shot Ignores Guards!');
          }
        },
        {
          id: 'btn-wild-orb',
          label: '🌈 Rainbow Wild',
          onClick: () => {
            this.wildActive = true;
            sfx.playBooster();
            this.refreshSlingPreview();
            this.callbacks.onToast?.('🌈 RAINBOW OMNI-SPIRIT LOADED!');
          }
        },
        {
          id: 'btn-toggle-gun',
          label: '🐉 Toggle Cannon',
          gold: true,
          onClick: () => {
            this.useDragonCannon = !this.useDragonCannon;
            this.refreshLauncherMesh();
            sfx.playSwap();
            this.callbacks.onToast?.(
              this.useDragonCannon ? 'Equipped Meshy 3D Dragonmaw Cannon!' : 'Equipped Classic Crystal Sling!'
            );
          }
        },
        {
          id: 'btn-swap-spirit',
          label: '⇄ Swap Color',
          gold: true,
          onClick: () => this.swapColors()
        }
      ]
    };
  }

  setCustomModel(modelGroup) {
    this.customRelicTemplate = modelGroup;
    this.rebuildRelicMesh();
    this.callbacks.onToast?.('Custom Meshy 3D Boss Relic Equipped!');
  }

  rebuildRelicMesh() {
    if (this.relicMesh) {
      this.root.remove(this.relicMesh);
    }
    if (this.customRelicTemplate) {
      this.relicMesh = this.customRelicTemplate.clone(true);
    } else if (this.preloadedCores.has(this.stageIndex)) {
      this.relicMesh = this.preloadedCores.get(this.stageIndex).clone(true);
    } else {
      this.relicMesh = createDragonRelicCore(this.stageIndex);
    }
    this.relicMesh.position.copy(CORE_POS);
    this.root.add(this.relicMesh);
  }

  loadStage(index = 0) {
    this.stageIndex = index % STAGES.length;
    const cfg = STAGES[this.stageIndex];

    this.vfx.clear();
    this.orbs.forEach((o) => this.root.remove(o.mesh));
    this.orbs = [];
    this.shields.forEach((s) => this.root.remove(s.mesh));
    this.shields = [];
    if (this.activeShot) {
      this.root.remove(this.activeShot.mesh);
      this.activeShot = null;
    }

    this.moves = cfg.moves;
    this.shieldHp = 100;
    this.comboChain = 0;
    this.won = false;
    this.pendingResolve = 0;
    this.slowTimer = 0;
    this.phaseActive = false;
    this.wildActive = false;

    this.rebuildRelicMesh();
    this.refreshLauncherMesh();

    // Build 3D Crystal Deflector Arcs (unit radius = 1, dynamically scaled outside outermost Spirit layer)
    cfg.shields.forEach((sCfg, idx) => {
      const arcGeo = new THREE.TorusGeometry(1, 0.032, 12, 44, sCfg.arc * 2);
      const mesh = new THREE.Mesh(arcGeo, MATERIALS.crystalShield);
      mesh.position.copy(CORE_POS);
      mesh.scale.setScalar(sCfg.radius);
      this.root.add(mesh);
      this.shields.push({
        mesh,
        radius: sCfg.radius,
        ringOffset: sCfg.radius > 2.6 ? 0.48 : idx * 0.0,
        halfArc: sCfg.arc,
        speed: sCfg.speed,
        angle: sCfg.phase
      });
    });

    // Seed multi-layer clustered 3D Elemental Spirits around Core
    let color = Math.floor(Math.random() * 4);
    for (let i = 0; i < cfg.orbCount; i++) {
      if (i % 2 === 0) color = (color + 1 + Math.floor(Math.random() * 2)) % 4;
      const layer = i < 12 ? 0 : 1;
      const countInLayer = layer === 0 ? 12 : cfg.orbCount - 12;
      const idxInLayer = layer === 0 ? i : i - 12;
      const theta = (idxInLayer / Math.max(1, countInLayer)) * Math.PI * 2 + layer * 0.28;
      const r = CORE_RADIUS + ORB_RADIUS + layer * (ORB_RADIUS * 1.85);
      const isNova = i === 5 && this.stageIndex >= 1;
      const mesh = createElementalSpiritMesh(color, isNova);
      const pos = new THREE.Vector3(
        CORE_POS.x + Math.cos(theta) * r,
        CORE_POS.y + Math.sin(theta) * r,
        0
      );
      mesh.position.copy(pos);
      this.root.add(mesh);
      this.orbs.push({
        mesh,
        pos,
        vel: new THREE.Vector3(),
        color,
        isNova,
        isWild: false
      });
    }

    this.pickColors(true);
    this.refreshSlingPreview();
    this.emitHud();
  }

  pickColors(both = false) {
    const existing = [...new Set(this.orbs.filter((o) => !o.isNova).map((o) => o.color))];
    const pool = existing.length ? existing : [0, 1, 2, 3];
    if (both) this.currentColor = pool[Math.floor(Math.random() * pool.length)];
    this.nextColor = pool[Math.floor(Math.random() * pool.length)];
  }

  swapColors() {
    if (this.activeShot || this.won) return;
    const tmp = this.currentColor;
    this.currentColor = this.nextColor;
    this.nextColor = tmp;
    sfx.playSwap();
    this.refreshSlingPreview();
  }

  refreshSlingPreview() {
    this.loadedOrbHolder.clear();
    this.nextOrbHolder.clear();
    if (this.moves > 0 && !this.won) {
      this.loadedOrbHolder.add(createElementalSpiritMesh(this.currentColor, false, this.wildActive));
      this.loadedOrbHolder.position.copy(SLING_POS);
      this.nextOrbHolder.add(createElementalSpiritMesh(this.nextColor, false, false));
    }
  }

  emitHud() {
    this.callbacks.onHudUpdate?.({
      primaryLabel: 'MOVES',
      moves: this.moves,
      progressLabel: 'BOSS SHIELD',
      progress: `${Math.max(0, Math.round(this.shieldHp))}%`,
      score: this.score,
      stageIndex: this.stageIndex
    });
  }

  screenToWorld(ndcX, ndcY) {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const out = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.pointerPlane, out);
    return out;
  }

  onPointerDown(ndcX, ndcY) {
    if (this.activeShot || this.won || this.moves <= 0) return;
    const worldPt = this.screenToWorld(ndcX, ndcY);

    if (worldPt.distanceTo(this.nextOrbHolder.position) < 0.75) {
      this.swapColors();
      return;
    }

    this.isDragging = true;
    this.updateAimFromPoint(worldPt);
  }

  onPointerMove(ndcX, ndcY) {
    const worldPt = this.screenToWorld(ndcX, ndcY);
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, ndcX * 0.55, 0.12);
    if (!this.isDragging) return;
    this.updateAimFromPoint(worldPt);
  }

  updateAimFromPoint(worldPt) {
    let dx = SLING_POS.x - worldPt.x;
    let dy = SLING_POS.y - worldPt.y;

    if (worldPt.y > SLING_POS.y + 0.55) {
      dx = (worldPt.x - SLING_POS.x) * 0.65;
      dy = (worldPt.y - SLING_POS.y) * 0.65;
    }

    const len = Math.hypot(dx, dy);
    const maxPull = 1.65;
    if (len > maxPull) {
      dx = (dx / len) * maxPull;
      dy = (dy / len) * maxPull;
    }
    if (dy < 0.35) dy = 0.35;

    const speed = this.useDragonCannon ? 7.2 : 6.8;
    this.launchVel.set(dx * speed, dy * speed);

    const pullPos = new THREE.Vector3(SLING_POS.x - dx * 0.42, SLING_POS.y - dy * 0.42, 0);
    this.loadedOrbHolder.position.copy(pullPos);
    this.cannonHolder.rotation.z = Math.atan2(-dx, dy) * 0.45;
    this.bandGeo.setFromPoints([
      new THREE.Vector3(-0.52, 0.08, 0),
      new THREE.Vector3(-dx * 0.42, -dy * 0.42, 0),
      new THREE.Vector3(0.52, 0.08, 0)
    ]);
  }

  onPointerUp() {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.aimBeads.forEach((b) => (b.visible = false));
    this.cannonHolder.rotation.z = 0;
    this.bandGeo.setFromPoints([
      new THREE.Vector3(-0.52, 0.08, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.52, 0.08, 0)
    ]);

    if (this.launchVel.length() < 2.6) {
      this.loadedOrbHolder.position.copy(SLING_POS);
      return;
    }

    const shotMesh = createElementalSpiritMesh(this.currentColor, false, this.wildActive);
    shotMesh.position.copy(SLING_POS);
    this.root.add(shotMesh);

    this.activeShot = {
      mesh: shotMesh,
      pos: SLING_POS.clone(),
      vel: new THREE.Vector3(this.launchVel.x, this.launchVel.y, 0),
      color: this.currentColor,
      isWild: this.wildActive,
      isPhase: this.phaseActive,
      age: 0
    };

    this.wildActive = false;
    this.moves--;
    this.comboChain = 0;
    this.currentColor = this.nextColor;
    this.pickColors(false);

    sfx.playLaunch(this.useDragonCannon);
    this.refreshSlingPreview();
    this.emitHud();
  }

  checkShieldCollision(pt, radius) {
    if (this.phaseActive) return null;
    const dx = pt.x - CORE_POS.x;
    const dy = pt.y - CORE_POS.y;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    for (const s of this.shields) {
      if (Math.abs(dist - s.radius) <= radius + 0.11) {
        const centerAng = s.angle + s.halfArc;
        const diff = Math.atan2(Math.sin(ang - centerAng), Math.cos(ang - centerAng));
        if (Math.abs(diff) <= s.halfArc + 0.05) {
          return new THREE.Vector3(dx / dist, dy / dist, 0);
        }
      }
    }
    return null;
  }

  updateTrajectoryBeads() {
    if (!this.isDragging || this.activeShot) {
      this.aimBeads.forEach((b) => (b.visible = false));
      return;
    }

    const pos = SLING_POS.clone();
    const vel = new THREE.Vector3(this.launchVel.x, this.launchVel.y, 0);
    const dt = 0.021;
    const hex = this.wildActive ? 0xffffff : ELEMENT_PALETTE[this.currentColor].hex;

    for (let i = 0; i < this.aimBeads.length; i++) {
      const bead = this.aimBeads[i];
      const toCore = new THREE.Vector3().subVectors(CORE_POS, pos);
      const distSq = Math.max(2.0, toCore.lengthSq());
      const dist = Math.sqrt(distSq);
      vel.addScaledVector(toCore.normalize(), (GM_GRAVITY / distSq) * dt);
      pos.addScaledVector(vel, dt);

      const shieldNormal = this.checkShieldCollision(pos, ORB_RADIUS * 0.7);
      if (shieldNormal) {
        bead.position.copy(pos);
        bead.material.color.setHex(0xff425b);
        bead.material.opacity = 0.95;
        bead.scale.setScalar(1.35);
        bead.visible = true;
        for (let j = i + 1; j < this.aimBeads.length; j++) this.aimBeads[j].visible = false;
        break;
      }

      let hitSurface = dist <= CORE_RADIUS + ORB_RADIUS;
      if (!hitSurface) {
        for (const o of this.orbs) {
          if (o.pos.distanceTo(pos) <= ORB_RADIUS * 1.95) {
            hitSurface = true;
            break;
          }
        }
      }

      bead.position.copy(pos);
      bead.material.color.setHex(hex);
      bead.material.opacity = (1 - i / this.aimBeads.length) * 0.9;
      bead.scale.setScalar(1 - (i / this.aimBeads.length) * 0.45);
      bead.visible = true;

      if (hitSurface) {
        for (let j = i + 1; j < this.aimBeads.length; j++) this.aimBeads[j].visible = false;
        break;
      }
    }
  }

  resolveMatches() {
    if (this.won || this.orbs.length === 0) return;

    const visited = new Set();
    const groups = [];

    for (let i = 0; i < this.orbs.length; i++) {
      if (visited.has(i) || this.orbs[i].isNova || this.orbs[i].isWild) continue;
      const targetColor = this.orbs[i].color;
      const queue = [i];
      const cluster = [];
      visited.add(i);

      while (queue.length) {
        const cur = queue.pop();
        cluster.push(cur);
        for (let j = 0; j < this.orbs.length; j++) {
          if (visited.has(j)) continue;
          const sameOrWild =
            this.orbs[j].color === targetColor || this.orbs[j].isNova || this.orbs[j].isWild;
          if (!sameOrWild) continue;
          if (this.orbs[cur].pos.distanceTo(this.orbs[j].pos) <= ORB_RADIUS * 2.52) {
            visited.add(j);
            queue.push(j);
          }
        }
      }

      if (cluster.length >= 3) groups.push({ cluster, color: targetColor });
    }

    if (groups.length === 0) {
      this.checkEndState();
      return;
    }

    this.comboChain++;
    sfx.playCombo(this.comboChain - 1);

    const removeIndices = new Set();
    const novasToSpawn = [];
    const cannonMul = this.useDragonCannon ? 1.35 : 1.0;

    groups.forEach(({ cluster, color }) => {
      const center = new THREE.Vector3();
      let triggeredNova = false;

      cluster.forEach((idx) => {
        center.add(this.orbs[idx].pos);
        if (this.orbs[idx].isNova) triggeredNova = true;
        removeIndices.add(idx);
      });
      center.divideScalar(cluster.length);

      if (triggeredNova) {
        sfx.playExplosion();
        this.orbs.forEach((o, idx) => {
          if (o.pos.distanceTo(center) < 2.3 * cannonMul) removeIndices.add(idx);
        });
      } else if (cluster.length >= 4) {
        novasToSpawn.push({ pos: center.clone(), color });
      }

      const hex = ELEMENT_PALETTE[color].hex;
      this.vfx.spawnBurst(center, hex, 22, 6.8 * cannonMul);
      this.vfx.spawnShockwave(center, hex, (triggeredNova ? 3.2 : 2.1) * cannonMul);
      this.vfx.triggerShake(0.2 + this.comboChain * 0.09);

      const dmg = Math.round((cluster.length * 10 * this.comboChain + (triggeredNova ? 22 : 0)) * cannonMul);
      this.shieldHp = Math.max(0, this.shieldHp - dmg);
      this.score += dmg * 30;

      this.callbacks.onToast?.(
        this.comboChain > 1
          ? `🔥 ${this.comboChain}x ORBITAL CHAIN! -${dmg}% SHIELD`
          : triggeredNova
            ? `☀️ SOLAR NOVA DETONATION! -${dmg}%`
            : `💥 SPIRIT BURST! -${dmg}%`
      );

      this.orbs.forEach((o, idx) => {
        if (removeIndices.has(idx)) return;
        const delta = new THREE.Vector3().subVectors(o.pos, center);
        const d = delta.length();
        if (d < 2.6 && d > 0.01) {
          o.vel.addScaledVector(delta.normalize(), ((2.6 - d) / 2.6) * 6.2 * cannonMul);
        }
      });
    });

    this.orbs = this.orbs.filter((o, idx) => {
      if (removeIndices.has(idx)) {
        this.root.remove(o.mesh);
        return false;
      }
      return true;
    });

    novasToSpawn.forEach(({ pos, color }) => {
      const mesh = createElementalSpiritMesh(color, true);
      mesh.position.copy(pos);
      this.root.add(mesh);
      this.orbs.push({ mesh, pos, vel: new THREE.Vector3(), color, isNova: true, isWild: false });
      this.callbacks.onToast?.('4-MATCH! SOLAR NOVA FORGED!');
    });

    this.emitHud();

    if (this.shieldHp <= 0 || this.orbs.length === 0) {
      this.triggerVictory();
    } else {
      this.pendingResolve = 0.36;
    }
  }

  triggerVictory() {
    this.won = true;
    this.shieldHp = 0;
    this.score += this.moves * 300;
    this.emitHud();
    sfx.playVictory();
    this.vfx.spawnBurst(CORE_POS, 0xffc83d, 52, 9.5);
    this.vfx.spawnShockwave(CORE_POS, 0xffc83d, 5.0);
    this.vfx.triggerShake(0.55);

    [220, 440, 660, 880].forEach((ms, i) => {
      setTimeout(() => {
        const fwPos = new THREE.Vector3((i - 1.5) * 1.6, CORE_POS.y + 0.6 + (i % 2) * 0.9, 0.3);
        const col = ELEMENT_PALETTE[i % ELEMENT_PALETTE.length].hex;
        this.vfx.spawnBurst(fwPos, col, 28, 7.0);
        this.vfx.spawnShockwave(fwPos, col, 2.3);
        sfx.playCombo(3 + i);
      }, ms);
    });

    setTimeout(() => {
      this.callbacks.onVictory?.({
        eyebrow: `ASTRA SLING — STAGE ${this.stageIndex + 1} CONQUERED`,
        title: `${STAGES[this.stageIndex].name} Shattered!`,
        summary: ` ★ ★ ★ Victory with ${this.moves} moves remaining! Final Score: ${this.score.toLocaleString()}.`
      });
    }, 980);
  }

  checkEndState() {
    if (!this.won && !this.activeShot && this.moves <= 0 && this.shieldHp > 0) {
      if (this.shieldHp <= 25) {
        this.moves = 3;
        this.refreshSlingPreview();
        this.emitHud();
        this.callbacks.onToast?.('🎁 SECOND WIND! +3 Bonus Spirits!');
      } else {
        this.callbacks.onToast?.('Out of Spirits — Stage Resetting!');
        setTimeout(() => this.loadStage(this.stageIndex), 1100);
      }
    }
  }

  update(dt, elapsed) {
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);

    if (this.relicMesh) {
      this.relicMesh.rotation.y += dt * (this.won ? 2.4 : 0.5);
      this.relicMesh.rotation.x = Math.sin(elapsed * 0.7) * 0.14;
      const gears = this.relicMesh.getObjectByName('clockworkGears');
      if (gears) gears.rotation.z -= dt * 0.75;
    }

    // Dynamic Expanding Guard Orbits: strictly outside outermost settled 3D Spirit layer!
    const outerOrbEdge = this.orbs.reduce(
      (maxD, o) => Math.max(maxD, o.pos.distanceTo(CORE_POS) + ORB_RADIUS),
      CORE_RADIUS
    );
    const speedFactor = this.slowTimer > 0 ? 0.2 : 1.0;

    this.shields.forEach((s) => {
      if (this.won) {
        s.mesh.visible = false;
        return;
      }
      s.mesh.visible = true;
      s.angle += s.speed * speedFactor * dt;
      const minSafe = outerOrbEdge + 0.24 + s.ringOffset;
      const desired = outerOrbEdge + 0.42 + s.ringOffset;
      s.radius = Math.max(minSafe, THREE.MathUtils.lerp(s.radius, desired, Math.min(1, dt * 10)));
      s.mesh.scale.setScalar(s.radius);
      s.mesh.rotation.z = s.angle;
    });

    this.updateTrajectoryBeads();

    if (this.activeShot) {
      const s = this.activeShot;
      s.age += dt;
      const toCore = new THREE.Vector3().subVectors(CORE_POS, s.pos);
      const distSq = Math.max(2.0, toCore.lengthSq());
      const dist = Math.sqrt(distSq);

      s.vel.addScaledVector(toCore.normalize(), (GM_GRAVITY / distSq) * dt);
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      // Tactile cartoon flight stretch along velocity vector!
      const flightAng = Math.atan2(s.vel.y, s.vel.x);
      s.mesh.rotation.set(0, 0, flightAng - Math.PI * 0.5);
      s.mesh.scale.set(0.9, 1.14, 0.95);

      if (!s.isPhase) {
        const normal = this.checkShieldCollision(s.pos, ORB_RADIUS);
        if (normal) {
          const dot = s.vel.dot(normal);
          s.vel.addScaledVector(normal, -1.88 * dot);
          s.pos.addScaledVector(normal, 0.12);
          sfx.playBounce();
          this.vfx.spawnBurst(s.pos, 0x7ae8ff, 6, 3.2);
        }
      }

      let captured = dist <= CORE_RADIUS + ORB_RADIUS + 0.05;
      let hitColor = s.color;
      if (!captured) {
        for (const o of this.orbs) {
          if (o.pos.distanceTo(s.pos) <= ORB_RADIUS * 2.02) {
            captured = true;
            o.vel.addScaledVector(s.vel, 0.25);
            o.jelly = 0.7;
            if (s.isWild || o.isNova) hitColor = o.color;
            break;
          }
        }
      }

      if (captured) {
        this.phaseActive = false;
        s.pos.z = 0;
        s.mesh.rotation.set(0, 0, 0);
        this.orbs.push({
          mesh: s.mesh,
          pos: s.pos.clone(),
          vel: s.vel.clone().multiplyScalar(0.15),
          color: hitColor,
          isNova: false,
          isWild: s.isWild,
          jelly: 1.0
        });
        this.activeShot = null;
        this.pendingResolve = 0.08;
      } else if (s.age > 4.2 || Math.abs(s.pos.x) > 9.5 || Math.abs(s.pos.y) > 9.5) {
        this.phaseActive = false;
        this.root.remove(s.mesh);
        this.activeShot = null;
        this.checkEndState();
      }
    }

    // Multi-Layer Radial Packing (4 relaxation passes for crisp stacked rings!)
    const targetShell = CORE_RADIUS + ORB_RADIUS;
    for (const o of this.orbs) {
      const toCenter = new THREE.Vector3().subVectors(CORE_POS, o.pos);
      const d = Math.max(0.01, toCenter.length());
      o.vel.addScaledVector(toCenter.divideScalar(d), 14.5 * dt);
      o.vel.multiplyScalar(0.89);
      o.pos.addScaledVector(o.vel, dt);
      o.pos.z *= 0.9;
    }

    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < this.orbs.length; i++) {
        for (let j = i + 1; j < this.orbs.length; j++) {
          const a = this.orbs[i];
          const b = this.orbs[j];
          const diff = new THREE.Vector3().subVectors(b.pos, a.pos);
          const dist = Math.max(0.01, diff.length());
          const minD = ORB_RADIUS * 2.02;
          if (dist < minD) {
            const push = (minD - dist) * 0.5;
            diff.divideScalar(dist);
            a.pos.addScaledVector(diff, -push);
            b.pos.addScaledVector(diff, push);
          }
        }
        const o = this.orbs[i];
        const radial = new THREE.Vector3().subVectors(o.pos, CORE_POS);
        const rLen = Math.max(0.01, radial.length());
        if (rLen < targetShell) {
          radial.divideScalar(rLen);
          o.pos.copy(CORE_POS).addScaledVector(radial, targetShell);
          const radVel = o.vel.dot(radial);
          if (radVel < 0) o.vel.addScaledVector(radial, -radVel);
        }
      }
    }

    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      o.mesh.position.copy(o.pos);
      if (o.isNova) {
        o.mesh.rotation.y += dt * 2.4;
        o.mesh.rotation.z += dt * 1.5;
      } else {
        // Keep glossy candy charm facing camera with playful mobile idle wobble
        o.mesh.rotation.y = 0;
        o.mesh.rotation.x = 0;
        o.mesh.rotation.z = Math.sin(elapsed * 2.4 + i * 1.1) * 0.08;
      }

      // Elastic Jelly Squash & Boing spring
      if (o.jelly > 0) {
        o.jelly = Math.max(0, o.jelly - dt * 3.2);
        const wave = Math.sin(o.jelly * 18) * o.jelly * 0.24;
        o.mesh.scale.set(1 + wave, 1 - wave * 0.85, 1);
      } else {
        o.mesh.scale.set(1, 1, 1);
      }
    }

    if (this.pendingResolve > 0) {
      this.pendingResolve -= dt;
      if (this.pendingResolve <= 0) this.resolveMatches();
    }

    const shakeVec = new THREE.Vector3();
    this.vfx.update(dt, shakeVec);
    this.root.position.copy(shakeVec);
  }
}
