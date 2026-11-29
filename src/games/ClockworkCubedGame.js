import * as THREE from 'three';
import { MATERIALS, createDungeonFigurine } from '../engine/sculptures.js';
import { VFXManager } from '../engine/vfx.js';
import { sfx } from '../audio/synth.js';

const SPACING = 1.06;
const CUBIE_SIZE = 0.98;
const SURFACE_OFFSET = 0.5;

const STAGES = [
  {
    name: 'Bastion Gate',
    parMoves: 7,
    pieces: [
      // Front face (+Z): Two Golems & a Powder Keg waiting for a Knight!
      { pos: [0, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [1, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [1, 0, 1], normal: [0, 0, 1], type: 'bomb' },
      { pos: [-1, 0, 1], normal: [0, 0, 1], type: 'gem_2' },
      // Right face (+X): Top Knight ready to twist onto Front face + another Golem!
      { pos: [1, 1, 0], normal: [1, 0, 0], type: 'knight' },
      { pos: [1, -1, -1], normal: [1, 0, 0], type: 'golem' },
      // Top face (+Y): Knight ready to flip down Right/Left wall!
      { pos: [1, 1, 1], normal: [0, 1, 0], type: 'knight' },
      { pos: [-1, 1, 1], normal: [0, 1, 0], type: 'gem_3' }
    ]
  },
  {
    name: 'Alchemist Vault',
    parMoves: 9,
    pieces: [
      // Front face (+Z)
      { pos: [-1, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [1, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [0, 0, 1], normal: [0, 0, 1], type: 'bomb' },
      { pos: [-1, 1, 1], normal: [0, 0, 1], type: 'gem_2' },
      // Right face (+X)
      { pos: [1, -1, 0], normal: [1, 0, 0], type: 'golem' },
      { pos: [1, 0, -1], normal: [1, 0, 0], type: 'golem' },
      { pos: [1, 0, 0], normal: [1, 0, 0], type: 'bomb' },
      // Top face (+Y) & Left face (-X) Knights
      { pos: [0, 1, 1], normal: [0, 1, 0], type: 'knight' },
      { pos: [1, 1, 0], normal: [0, 1, 0], type: 'knight' },
      { pos: [-1, 1, 0], normal: [-1, 0, 0], type: 'knight' }
    ]
  },
  {
    name: 'Grand Clockwork Citadel',
    parMoves: 11,
    pieces: [
      // Front (+Z)
      { pos: [-1, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [0, -1, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [1, 0, 1], normal: [0, 0, 1], type: 'golem' },
      { pos: [0, 1, 1], normal: [0, 0, 1], type: 'gem_3' },
      // Right (+X)
      { pos: [1, -1, 1], normal: [1, 0, 0], type: 'golem' },
      { pos: [1, -1, -1], normal: [1, 0, 0], type: 'golem' },
      { pos: [1, 1, 0], normal: [1, 0, 0], type: 'bomb' },
      // Left (-X)
      { pos: [-1, 0, 1], normal: [-1, 0, 0], type: 'bomb' },
      { pos: [-1, -1, 0], normal: [-1, 0, 0], type: 'golem' },
      // Champions on Top (+Y)
      { pos: [-1, 1, 1], normal: [0, 1, 0], type: 'knight' },
      { pos: [1, 1, 1], normal: [0, 1, 0], type: 'knight' },
      { pos: [0, 1, -1], normal: [0, 1, 0], type: 'knight' }
    ]
  }
];

export class ClockworkCubedGame {
  constructor({ scene, camera, callbacks }) {
    this.scene = scene;
    this.camera = camera;
    this.callbacks = callbacks;

    this.root = new THREE.Group();
    this.cubeWorld = new THREE.Group();
    this.pivotGroup = new THREE.Group();
    this.cubeWorld.add(this.pivotGroup);
    this.root.add(this.cubeWorld);

    this.vfx = new VFXManager(this.cubeWorld);
    this.customHeroTemplate = null;

    this.cubies = [];
    this.pieces = [];
    this.stageIndex = 0;
    this.movesLeft = 8;
    this.score = 0;
    this.won = false;

    // Orbit inspection state
    this.orbitYaw = 0.68;
    this.orbitPitch = 0.52;
    this.isOrbiting = false;
    this.lastPointer = { x: 0, y: 0 };

    // Active 90-degree slice animation
    this.activeTwist = null;
    this.cascadeTimer = 0;
    this.comboStep = 0;

    this.buildCubies();
  }

  buildCubies() {
    const bodyGeo = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);
    const trimGeo = new THREE.BoxGeometry(CUBIE_SIZE * 0.84, CUBIE_SIZE * 0.84, CUBIE_SIZE * 1.01);

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubieGroup = new THREE.Group();
          const core = new THREE.Mesh(bodyGeo, MATERIALS.gold);
          const insetZ = new THREE.Mesh(trimGeo, MATERIALS.obsidianTile);
          const insetX = new THREE.Mesh(trimGeo, MATERIALS.obsidianTile);
          insetX.rotation.y = Math.PI / 2;
          const insetY = new THREE.Mesh(trimGeo, MATERIALS.obsidianTile);
          insetY.rotation.x = Math.PI / 2;

          cubieGroup.add(core, insetZ, insetX, insetY);
          cubieGroup.position.set(x * SPACING, y * SPACING, z * SPACING);
          this.cubeWorld.add(cubieGroup);

          this.cubies.push({
            gridPos: new THREE.Vector3(x, y, z),
            mesh: cubieGroup
          });
        }
      }
    }
  }

  mount() {
    this.scene.add(this.root);
    this.orbitYaw = 0.66;
    this.orbitPitch = 0.48;
    this.updateCameraOrbit();
    this.loadStage(this.stageIndex);
  }

  unmount() {
    this.vfx.clear();
    this.scene.remove(this.root);
  }

  updateCameraOrbit() {
    const dist = 9.4;
    const x = Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * dist;
    const y = Math.sin(this.orbitPitch) * dist;
    const z = Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * dist;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, -0.15, 0);
  }

  getFooterConfig() {
    return {
      hint: 'Twist 3D slices so Golden Knights drop onto Crimson Golems & Powder Kegs! Drag anywhere to inspect all 6 faces.',
      buttons: [
        { id: 'twist-top', label: 'Top Slice ↻', gold: true, onClick: () => this.triggerTwist('y', 1, -1) },
        { id: 'twist-mid', label: 'Mid Slice ↻', onClick: () => this.triggerTwist('y', 0, -1) },
        { id: 'twist-bot', label: 'Base Slice ↻', onClick: () => this.triggerTwist('y', -1, -1) },
        { id: 'twist-left', label: 'Left Wall ↓', onClick: () => this.triggerTwist('x', -1, 1) },
        { id: 'twist-right', label: 'Right Wall ↓', gold: true, onClick: () => this.triggerTwist('x', 1, 1) },
        { id: 'twist-front', label: 'Front Face ↻', onClick: () => this.triggerTwist('z', 1, -1) }
      ]
    };
  }

  setCustomModel(modelGroup) {
    this.customHeroTemplate = modelGroup;
    this.loadStage(this.stageIndex);
    this.callbacks.onToast?.('Custom 3D Hero Figurine Equipped on Knights!');
  }

  createPieceMesh(type) {
    if (type === 'knight' && this.customHeroTemplate) {
      const clone = this.customHeroTemplate.clone(true);
      clone.scale.multiplyScalar(0.32);
      clone.position.y = 0.28;
      const wrap = new THREE.Group();
      wrap.add(clone);
      return wrap;
    }
    return createDungeonFigurine(type);
  }

  placePieceTransform(piece) {
    const worldPos = piece.pos
      .clone()
      .multiplyScalar(SPACING)
      .addScaledVector(piece.normal, SURFACE_OFFSET);
    piece.mesh.position.copy(worldPos);

    // Orient figurine's +Y up vector along outward face normal
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      piece.normal.clone().normalize()
    );
    piece.mesh.quaternion.copy(quat);
  }

  loadStage(index = 0) {
    this.stageIndex = index % STAGES.length;
    const cfg = STAGES[this.stageIndex];

    this.vfx.clear();
    this.activeTwist = null;
    this.pivotGroup.rotation.set(0, 0, 0);

    // Reset cubies cleanly
    this.cubies.forEach((c) => {
      this.cubeWorld.attach(c.mesh);
      c.mesh.position.copy(c.gridPos.clone().multiplyScalar(SPACING));
      c.mesh.rotation.set(0, 0, 0);
    });

    this.pieces.forEach((p) => this.cubeWorld.remove(p.mesh));
    this.pieces = [];

    this.movesLeft = cfg.parMoves;
    this.won = false;
    this.cascadeTimer = 0;

    cfg.pieces.forEach((pDef) => {
      const mesh = this.createPieceMesh(pDef.type);
      const piece = {
        pos: new THREE.Vector3(...pDef.pos),
        normal: new THREE.Vector3(...pDef.normal),
        type: pDef.type,
        mesh
      };
      this.placePieceTransform(piece);
      this.cubeWorld.add(mesh);
      this.pieces.push(piece);
    });

    this.emitHud();
  }

  countGolems() {
    return this.pieces.filter((p) => p.type === 'golem').length;
  }

  emitHud() {
    const golems = this.countGolems();
    this.callbacks.onHudUpdate?.({
      primaryLabel: 'TWISTS LEFT',
      moves: this.movesLeft,
      progressLabel: 'GOLEMS LEFT',
      progress: `${golems}`,
      score: this.score,
      stageIndex: this.stageIndex
    });
  }

  triggerTwist(axis, layerCoord, dir = 1) {
    if (this.activeTwist || this.cascadeTimer > 0 || this.won || this.movesLeft <= 0) return;

    const targetAngle = dir * (Math.PI / 2);
    const affectedCubies = this.cubies.filter((c) => Math.round(c.gridPos[axis]) === layerCoord);
    const affectedPieces = this.pieces.filter((p) => Math.round(p.pos[axis]) === layerCoord);

    this.pivotGroup.rotation.set(0, 0, 0);
    affectedCubies.forEach((c) => this.pivotGroup.attach(c.mesh));
    affectedPieces.forEach((p) => this.pivotGroup.attach(p.mesh));

    sfx.playRatchet();
    this.movesLeft--;
    this.comboStep = 0;
    this.emitHud();

    this.activeTwist = {
      axis,
      targetAngle,
      progress: 0,
      duration: 0.28,
      affectedCubies,
      affectedPieces
    };
  }

  finishTwist() {
    const t = this.activeTwist;
    this.pivotGroup.rotation[t.axis] = t.targetAngle;
    this.pivotGroup.updateMatrixWorld(true);

    const rotMatrix = new THREE.Matrix4();
    if (t.axis === 'x') rotMatrix.makeRotationX(t.targetAngle);
    if (t.axis === 'y') rotMatrix.makeRotationY(t.targetAngle);
    if (t.axis === 'z') rotMatrix.makeRotationZ(t.targetAngle);

    t.affectedCubies.forEach((c) => {
      this.cubeWorld.attach(c.mesh);
      c.gridPos.applyMatrix4(rotMatrix);
      c.gridPos.set(Math.round(c.gridPos.x), Math.round(c.gridPos.y), Math.round(c.gridPos.z));
      c.mesh.position.copy(c.gridPos.clone().multiplyScalar(SPACING));
    });

    t.affectedPieces.forEach((p) => {
      this.cubeWorld.attach(p.mesh);
      p.pos.applyMatrix4(rotMatrix);
      p.pos.set(Math.round(p.pos.x), Math.round(p.pos.y), Math.round(p.pos.z));
      p.normal.applyMatrix4(rotMatrix);
      p.normal.set(Math.round(p.normal.x), Math.round(p.normal.y), Math.round(p.normal.z));
      this.placePieceTransform(p);
    });

    this.pivotGroup.rotation.set(0, 0, 0);
    this.activeTwist = null;
    this.cascadeTimer = 0.14;
  }

  findPieceAt(pos, normal) {
    return this.pieces.find(
      (p) =>
        p.pos.x === pos.x &&
        p.pos.y === pos.y &&
        p.pos.z === pos.z &&
        p.normal.x === normal.x &&
        p.normal.y === normal.y &&
        p.normal.z === normal.z
    );
  }

  removePiece(piece, burstHex = 0xff3b5c) {
    const idx = this.pieces.indexOf(piece);
    if (idx === -1) return;
    this.vfx.spawnBurst(piece.mesh.position, burstHex, 14, 4.8);
    this.cubeWorld.remove(piece.mesh);
    this.pieces.splice(idx, 1);
  }

  detonateBomb(bombPiece) {
    const faceNormal = bombPiece.normal.clone();
    const bombWorld = bombPiece.mesh.position.clone();
    this.removePiece(bombPiece, 0xffaa2b);

    sfx.playExplosion();
    this.vfx.spawnShockwave(bombWorld, 0xffaa2b, 2.7);
    this.vfx.triggerShake(0.35);
    this.comboStep++;
    this.callbacks.onToast?.('POWDER KEG DETONATION!');

    // Destroy all Golems, collect all Gems, and chain-detonate other Bombs on the same face!
    const sameFace = this.pieces.filter((p) => p.normal.equals(faceNormal));
    const secondaryBombs = [];

    sameFace.forEach((target) => {
      if (target.type === 'golem') {
        this.score += 350 * this.comboStep;
        this.removePiece(target, 0xff2e55);
      } else if (target.type.startsWith('gem')) {
        this.score += 250 * this.comboStep;
        this.removePiece(target, 0x1ee688);
      } else if (target.type === 'bomb') {
        secondaryBombs.push(target);
      }
    });

    secondaryBombs.forEach((b) => this.detonateBomb(b));
  }

  stepGravityAndCombat() {
    if (this.won) return;
    let changed = false;

    // 1. Gravity Slide on all 4 vertical walls (where normal.y === 0)
    // Process from bottom-up so pieces fall cleanly downward (y: 0 -> -1, then 1 -> 0)
    const wallPieces = this.pieces
      .filter((p) => p.normal.y === 0 && p.pos.y > -1)
      .sort((a, b) => a.pos.y - b.pos.y);

    for (const p of wallPieces) {
      if (!this.pieces.includes(p)) continue;
      const belowPos = new THREE.Vector3(p.pos.x, p.pos.y - 1, p.pos.z);
      const occupant = this.findPieceAt(belowPos, p.normal);

      if (!occupant) {
        p.pos.copy(belowPos);
        this.placePieceTransform(p);
        changed = true;
      } else if (p.type === 'knight') {
        // Golden Knight drops onto Golem, Gem, or Powder Keg!
        if (occupant.type === 'golem') {
          this.comboStep++;
          sfx.playCombo(this.comboStep - 1);
          this.score += 300 * this.comboStep;
          this.removePiece(occupant, 0xff2e55);
          p.pos.copy(belowPos);
          this.placePieceTransform(p);
          this.callbacks.onToast?.(`KNIGHT SLASH! +${300 * this.comboStep}`);
          changed = true;
        } else if (occupant.type.startsWith('gem')) {
          this.comboStep++;
          sfx.playCombo(this.comboStep - 1);
          this.score += 250 * this.comboStep;
          this.removePiece(occupant, 0x1ee688);
          p.pos.copy(belowPos);
          this.placePieceTransform(p);
          changed = true;
        } else if (occupant.type === 'bomb') {
          this.detonateBomb(occupant);
          p.pos.copy(belowPos);
          this.placePieceTransform(p);
          changed = true;
        }
      } else if (p.type === 'bomb' && (occupant.type === 'knight' || occupant.type === 'golem')) {
        this.detonateBomb(p);
        changed = true;
      }
    }

    // 2. Adjacent Knight Melee Sweep on same face (orthogonal neighbors)
    const knights = this.pieces.filter((p) => p.type === 'knight');
    for (const k of knights) {
      const neighbors = this.pieces.filter(
        (other) =>
          other !== k &&
          other.normal.equals(k.normal) &&
          Math.abs(other.pos.x - k.pos.x) +
            Math.abs(other.pos.y - k.pos.y) +
            Math.abs(other.pos.z - k.pos.z) ===
            1
      );

      for (const n of neighbors) {
        if (!this.pieces.includes(n)) continue;
        if (n.type === 'golem') {
          this.comboStep++;
          sfx.playCombo(this.comboStep - 1);
          this.score += 300 * this.comboStep;
          this.vfx.spawnShockwave(n.mesh.position, 0x3cf0ff, 1.4);
          this.removePiece(n, 0xff2e55);
          this.callbacks.onToast?.(`GOLEM VANQUISHED! (${this.comboStep}x)`);
          changed = true;
        } else if (n.type === 'bomb') {
          this.detonateBomb(n);
          changed = true;
        } else if (n.type.startsWith('gem')) {
          this.comboStep++;
          sfx.playCombo(this.comboStep - 1);
          this.score += 200 * this.comboStep;
          this.removePiece(n, 0xffb321);
          changed = true;
        }
      }
    }

    this.emitHud();

    if (this.countGolems() === 0) {
      this.won = true;
      this.score += this.movesLeft * 300;
      this.emitHud();
      sfx.playVictory();
      this.vfx.spawnShockwave(new THREE.Vector3(0, 0, 0), 0xffc83d, 4.2);

      setTimeout(() => {
        this.callbacks.onVictory?.({
          eyebrow: `CLOCKWORK CUBED — STAGE ${this.stageIndex + 1} CLEARED`,
          title: `${STAGES[this.stageIndex].name} Purged!`,
          summary: `All Cursed Golems defeated with ${this.movesLeft} twists to spare. Score: ${this.score.toLocaleString()}.`
        });
      }, 620);
      return;
    }

    if (changed) {
      this.cascadeTimer = 0.22;
    } else if (this.movesLeft <= 0) {
      this.callbacks.onToast?.('Out of Twists — Rewinding Clockwork!');
      setTimeout(() => this.loadStage(this.stageIndex), 1100);
    }
  }

  onPointerDown(ndcX, ndcY) {
    this.isOrbiting = true;
    this.lastPointer = { x: ndcX, y: ndcY };
  }

  onPointerMove(ndcX, ndcY) {
    if (!this.isOrbiting) return;
    const dx = ndcX - this.lastPointer.x;
    const dy = ndcY - this.lastPointer.y;
    this.lastPointer = { x: ndcX, y: ndcY };

    this.orbitYaw -= dx * 2.4;
    this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch - dy * 1.8, -0.55, 1.05);
    this.updateCameraOrbit();
  }

  onPointerUp() {
    this.isOrbiting = false;
  }

  update(dt, elapsed) {
    // Animate active 90-degree slice twist
    if (this.activeTwist) {
      const t = this.activeTwist;
      t.progress = Math.min(1, t.progress + dt / t.duration);
      const eased = 1 - Math.pow(1 - t.progress, 3);
      this.pivotGroup.rotation[t.axis] = t.targetAngle * eased;
      if (t.progress >= 1) this.finishTwist();
    } else if (this.cascadeTimer > 0) {
      this.cascadeTimer -= dt;
      if (this.cascadeTimer <= 0) this.stepGravityAndCombat();
    }

    // Subtle idle float & bomb fuse flicker
    this.cubeWorld.position.y = Math.sin(elapsed * 1.4) * 0.08;
    this.pieces.forEach((p) => {
      const spark = p.mesh.getObjectByName('bombSpark');
      if (spark) {
        spark.rotation.y += dt * 6;
        spark.scale.setScalar(0.85 + Math.sin(elapsed * 14) * 0.25);
      }
    });

    const shakeVec = new THREE.Vector3();
    this.vfx.update(dt, shakeVec);
    this.root.position.copy(shakeVec);
  }
}
