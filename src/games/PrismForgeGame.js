import * as THREE from 'three';
import { MATERIALS, createShatteredPhoenixStatue } from '../engine/sculptures.js';
import { VFXManager } from '../engine/vfx.js';
import { sfx } from '../audio/synth.js';

const CELL = 1.18;

// 8-Compass Directions: 0:E, 1:NE, 2:N, 3:NW, 4:W, 5:SW, 6:S, 7:SE
const DIRS = [
  { dx: 1, dz: 0 },
  { dx: 1, dz: -1 },
  { dx: 0, dz: -1 },
  { dx: -1, dz: -1 },
  { dx: -1, dz: 0 },
  { dx: -1, dz: 1 },
  { dx: 0, dz: 1 },
  { dx: 1, dz: 1 }
];

// Color Bitmasks: 1=Ruby, 2=Cyan, 4=Solar, 5=Amber(1|4), 6=Emerald(2|4), 3=Astral(1|2), 7=PureWhite
const COLOR_HEX = {
  1: 0xff2e55, // Ruby
  2: 0x18c4ff, // Cyan
  3: 0xff7ae5, // Ruby + Cyan
  4: 0xffb321, // Solar
  5: 0xff6a1a, // Amber (Ruby + Solar)
  6: 0x1ee688, // Emerald (Cyan + Solar)
  7: 0xffffff  // Pure White
};

const COLOR_NAMES = {
  1: 'Ruby',
  2: 'Cyan',
  4: 'Solar',
  5: 'Amber (Ruby+Solar)',
  6: 'Emerald (Cyan+Solar)',
  7: 'Astral White'
};

const STAGES = [
  {
    name: 'Sanctuary Awakening',
    nodes: [
      { gx: -3, gz: 2, kind: 'emitter', dir: 0, colorMask: 4 },
      { gx: 0, gz: 2, kind: 'prism', dir: 6, solutionDir: 1 },
      { gx: 2, gz: 0, kind: 'splitter', dir: 0, solutionDir: 2 },
      { gx: 0, gz: -2, kind: 'receptor', requiredMask: 4 },
      { gx: 3, gz: -1, kind: 'receptor', requiredMask: 4 }
    ]
  },
  {
    name: 'Emerald Alchemy',
    nodes: [
      { gx: -3, gz: -2, kind: 'emitter', dir: 0, colorMask: 2 },
      { gx: -1, gz: -2, kind: 'prism', dir: 2, solutionDir: 7 },
      { gx: -3, gz: 2, kind: 'emitter', dir: 0, colorMask: 4 },
      { gx: -1, gz: 2, kind: 'prism', dir: 6, solutionDir: 1 },
      { gx: 1, gz: 0, kind: 'combiner', dir: 2, solutionDir: 0 },
      { gx: 3, gz: 0, kind: 'splitter', dir: 0, solutionDir: 4 },
      { gx: 1, gz: -2, kind: 'receptor', requiredMask: 6 },
      { gx: 1, gz: 2, kind: 'receptor', requiredMask: 6 }
    ]
  },
  {
    name: 'Grand Trinity Forge',
    nodes: [
      { gx: -3, gz: 0, kind: 'emitter', dir: 2, colorMask: 1 },
      { gx: -3, gz: -2, kind: 'prism', dir: 6, solutionDir: 0 },
      { gx: 3, gz: -2, kind: 'emitter', dir: 4, colorMask: 4 },
      { gx: 2, gz: -2, kind: 'splitter', dir: 1, solutionDir: 5 },
      { gx: 0, gz: -2, kind: 'combiner', dir: 2, solutionDir: 5 },
      { gx: -2, gz: 0, kind: 'receptor', requiredMask: 5 },
      { gx: -2, gz: 3, kind: 'emitter', dir: 2, colorMask: 2 },
      { gx: -2, gz: 2, kind: 'prism', dir: 4, solutionDir: 0 },
      { gx: 2, gz: 2, kind: 'combiner', dir: 0, solutionDir: 5 },
      { gx: 1, gz: 3, kind: 'receptor', requiredMask: 6 }
    ]
  }
];

export class PrismForgeGame {
  constructor({ scene, camera, callbacks }) {
    this.scene = scene;
    this.camera = camera;
    this.callbacks = callbacks;

    this.root = new THREE.Group();
    this.beamGroup = new THREE.Group();
    this.nodeGroup = new THREE.Group();
    this.root.add(this.nodeGroup, this.beamGroup);

    this.vfx = new VFXManager(this.root);
    this.customStatueTemplate = null;

    this.stageIndex = 0;
    this.rotationsUsed = 0;
    this.score = 0;
    this.won = false;
    this.nodes = [];
    this.awakenedRatio = 0;
    this.displayedAwakened = 0;

    this.raycaster = new THREE.Raycaster();
    this.buildSanctuaryPlatform();
  }

  buildSanctuaryPlatform() {
    // Luxury Octagonal Obsidian & Brushed Gold Alchemical Astrolabe Table
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(5.35, 5.65, 0.32, 8),
      MATERIALS.obsidian
    );
    platform.position.y = -0.22;
    this.root.add(platform);

    const outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(5.32, 0.08, 12, 64),
      MATERIALS.gold
    );
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = -0.04;
    this.root.add(outerRim);

    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.04, 10, 48),
      MATERIALS.darkBronze
    );
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = -0.04;
    this.root.add(innerRim);
  }

  mount() {
    this.scene.add(this.root);
    this.camera.position.set(0, 7.8, 7.6);
    this.camera.lookAt(0, -0.1, 0.25);
    this.loadStage(this.stageIndex);
  }

  unmount() {
    this.vfx.clear();
    this.scene.remove(this.root);
  }

  getFooterConfig() {
    return {
      hint: 'Tap any 3D Prism, Splitter, or Alchemy Combiner to rotate its beam 45°. Mix primary beams to awaken all Crystal Shards!',
      buttons: [
        {
          id: 'btn-prism-hint',
          label: 'Align 1 Crystal (Hint)',
          gold: true,
          onClick: () => this.applySmartHint()
        }
      ]
    };
  }

  setCustomModel(modelGroup) {
    this.customStatueTemplate = modelGroup;
    this.rebuildCenterStatue();
    this.callbacks.onToast?.('Custom 3D Centerpiece Statue Equipped!');
  }

  rebuildCenterStatue() {
    if (this.statueMesh) {
      this.root.remove(this.statueMesh);
    }
    if (this.customStatueTemplate) {
      this.statueMesh = this.customStatueTemplate.clone(true);
      this.statueMesh.position.set(0, 0.95, 0);
    } else {
      this.statueMesh = createShatteredPhoenixStatue();
      this.statueMesh.position.set(0, 0.72, 0);
    }
    this.root.add(this.statueMesh);
  }

  dirToYaw(dirIndex) {
    const d = DIRS[dirIndex % 8];
    return Math.atan2(d.dx, d.dz);
  }

  createNodeMesh(nDef) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.42, 0.14, 16),
       nDef.kind === 'emitter' || nDef.kind === 'receptor' ? MATERIALS.darkBronze : MATERIALS.gold
    );
    base.position.y = 0.07;
    g.add(base);

    const turret = new THREE.Group();
    turret.name = 'turret';
    g.add(turret);

    if (nDef.kind === 'emitter') {
      const hex = COLOR_HEX[nDef.colorMask];
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.26, 0.52, 8),
        MATERIALS.obsidian
      );
      lantern.position.y = 0.34;
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 14, 14),
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 2.2 })
      );
      lens.position.set(0, 0.36, 0.18);
      turret.add(lantern, lens);
    } else if (nDef.kind === 'prism') {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        MATERIALS.crystalShield.clone()
      );
      crystal.scale.set(0.85, 1.35, 0.85);
      crystal.position.y = 0.42;
      // Golden pointer fin showing exact outgoing beam direction (+Z in local turret space)
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), MATERIALS.gold);
      pointer.rotation.x = Math.PI / 2;
      pointer.position.set(0, 0.38, 0.3);
      turret.add(crystal, pointer);
    } else if (nDef.kind === 'splitter') {
      // Twin-pronged V-crystal showing +/-45 degree split!
      const core = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 0),
        MATERIALS.crystalShield.clone()
      );
      core.position.y = 0.38;
      for (const sign of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), MATERIALS.gold);
        prong.rotation.x = Math.PI / 2;
        const wrap = new THREE.Group();
        wrap.position.y = 0.38;
        prong.position.z = 0.3;
        wrap.rotation.y = sign * (Math.PI / 4);
        wrap.add(prong);
        turret.add(wrap);
      }
      turret.add(core);
    } else if (nDef.kind === 'combiner') {
      // Golden Alchemical Ring + Focusing Lens
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 12, 28), MATERIALS.gold);
      ring.position.y = 0.42;
      const gem = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x556688, emissiveIntensity: 0.9 })
      );
      gem.name = 'combinerGem';
      gem.position.y = 0.42;
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 8), MATERIALS.gold);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.42, 0.32);
      turret.add(ring, gem, nozzle);
    } else if (nDef.kind === 'receptor') {
      const reqHex = COLOR_HEX[nDef.requiredMask] || 0xffffff;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.045, 10, 32),
        new THREE.MeshStandardMaterial({ color: reqHex, emissive: reqHex, emissiveIntensity: 1.6 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.1;

      const spireMat = new THREE.MeshPhysicalMaterial({
        color: reqHex,
        emissive: reqHex,
        emissiveIntensity: 0.2,
        roughness: 0.12,
        transmission: 0.5,
        clearcoat: 1.0
      });
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), spireMat);
      spire.scale.set(0.75, 1.6, 0.75);
      spire.position.y = 0.48;
      spire.name = 'receptorSpire';
      g.add(halo, spire);
    }

    return g;
  }

  loadStage(index = 0) {
    this.stageIndex = index % STAGES.length;
    const cfg = STAGES[this.stageIndex];

    this.vfx.clear();
    this.nodeGroup.clear();
    this.beamGroup.clear();
    this.nodes = [];
    this.rotationsUsed = 0;
    this.won = false;
    this.awakenedRatio = 0;
    this.displayedAwakened = 0;

    this.rebuildCenterStatue();

    cfg.nodes.forEach((nDef, idx) => {
      const mesh = this.createNodeMesh(nDef);
      mesh.position.set(nDef.gx * CELL, 0, nDef.gz * CELL);
      const node = {
        id: idx,
        gx: nDef.gx,
        gz: nDef.gz,
        kind: nDef.kind,
        dir: nDef.dir ?? 0,
        solutionDir: nDef.solutionDir,
        colorMask: nDef.colorMask ?? 0,
        requiredMask: nDef.requiredMask ?? 0,
        receivedMask: 0,
        mesh,
        targetYaw: this.dirToYaw(nDef.dir ?? 0)
      };
      const turret = mesh.getObjectByName('turret');
      if (turret) turret.rotation.y = node.targetYaw;

      this.nodeGroup.add(mesh);
      this.nodes.push(node);
    });

    this.recomputeLaserNetwork();
  }

  applySmartHint() {
    if (this.won) return;
    const misaligned = this.nodes.find(
      (n) => typeof n.solutionDir === 'number' && n.dir !== n.solutionDir
    );
    if (!misaligned) return;

    misaligned.dir = misaligned.solutionDir;
    misaligned.targetYaw = this.dirToYaw(misaligned.dir);
    this.rotationsUsed++;
    sfx.playPrismTick(3);
    this.vfx.spawnShockwave(
      new THREE.Vector3(misaligned.gx * CELL, 0.35, misaligned.gz * CELL),
      0xffc83d,
      1.1
    );
    this.callbacks.onToast?.('Crystal Aligned to Resonant Angle!');
    this.recomputeLaserNetwork();
  }

  findNodeAtCell(gx, gz) {
    return this.nodes.find((n) => n.gx === gx && n.gz === gz);
  }

  recomputeLaserNetwork() {
    this.beamGroup.clear();
    this.nodes.forEach((n) => (n.receivedMask = 0));

    // Propagate beams iteratively so multi-input Combiners accumulate all incoming color masks cleanly!
    const segmentsMap = new Map();

    for (let pass = 0; pass < 6; pass++) {
      this.nodes.forEach((n) => {
        if (n.kind !== 'emitter') n.receivedMask = 0;
      });
      segmentsMap.clear();

      // Queue active emitters + energized optical relays from previous pass
      const traceFrom = (startGx, startGz, dirIdx, mask, depth = 0) => {
        if (depth > 14 || mask === 0) return;
        const d = DIRS[dirIdx % 8];
        let cx = startGx;
        let cz = startGz;

        for (let step = 1; step <= 9; step++) {
          const nx = startGx + d.dx * step;
          const nz = startGz + d.dz * step;

          // Center Phoenix Pedestal (0, 0) blocks straight shots!
          if (nx === 0 && nz === 0) {
            cx = nx;
            cz = nz;
            break;
          }

          if (Math.abs(nx) > 4 || Math.abs(nz) > 4) {
            cx = nx;
            cz = nz;
            break;
          }

          const hitNode = this.findNodeAtCell(nx, nz);
          cx = nx;
          cz = nz;

          if (hitNode) {
            const prevMask = hitNode.receivedMask;
            hitNode.receivedMask |= mask;

            if (hitNode.kind === 'prism') {
              traceFrom(nx, nz, hitNode.dir, hitNode.receivedMask, depth + 1);
            } else if (hitNode.kind === 'splitter') {
              traceFrom(nx, nz, (hitNode.dir + 7) % 8, hitNode.receivedMask, depth + 1);
              traceFrom(nx, nz, (hitNode.dir + 1) % 8, hitNode.receivedMask, depth + 1);
            } else if (hitNode.kind === 'combiner' && hitNode.receivedMask !== prevMask) {
              traceFrom(nx, nz, hitNode.dir, hitNode.receivedMask, depth + 1);
            }
            break;
          }
        }

        const segKey = `${startGx},${startGz}->${cx},${cz}`;
        const prevSegMask = segmentsMap.get(segKey)?.mask || 0;
        segmentsMap.set(segKey, {
          x1: startGx * CELL,
          z1: startGz * CELL,
          x2: cx * CELL,
          z2: cz * CELL,
          mask: prevSegMask | mask
        });
      };

      this.nodes
        .filter((n) => n.kind === 'emitter')
        .forEach((em) => traceFrom(em.gx, em.gz, em.dir, em.colorMask, 0));
    }

    // Build glowing 3D volumetric laser cylinders
    segmentsMap.forEach((seg) => {
      const start = new THREE.Vector3(seg.x1, 0.38, seg.z1);
      const end = new THREE.Vector3(seg.x2, 0.38, seg.z2);
      const diff = new THREE.Vector3().subVectors(end, start);
      const len = diff.length();
      if (len < 0.05) return;

      const hex = COLOR_HEX[seg.mask] || 0xffffff;
      const coreGeo = new THREE.CylinderGeometry(0.048, 0.048, len, 10);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const glowGeo = new THREE.CylinderGeometry(0.11, 0.11, len, 10);
      const glowMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.55
      });

      const beam = new THREE.Group();
      beam.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(glowGeo, glowMat));
      beam.position.copy(start).addScaledVector(diff, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());

      // Impact flare orb at endpoint
      const flare = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 10, 10),
        new THREE.MeshBasicMaterial({ color: hex })
      );
      flare.position.copy(end);

      this.beamGroup.add(beam, flare);
    });

    // Update Receptor & Combiner crystal glow states
    const receptors = this.nodes.filter((n) => n.kind === 'receptor');
    let satisfied = 0;

    this.nodes.forEach((n) => {
      if (n.kind === 'combiner') {
        const gem = n.mesh.getObjectByName('combinerGem');
        if (gem) {
          const hex = COLOR_HEX[n.receivedMask] || 0x667799;
          gem.material.color.setHex(hex);
          gem.material.emissive.setHex(hex);
          gem.material.emissiveIntensity = n.receivedMask ? 2.0 : 0.4;
        }
      } else if (n.kind === 'receptor') {
        const spire = n.mesh.getObjectByName('receptorSpire');
        const matched = n.receivedMask === n.requiredMask;
        if (matched) satisfied++;
        if (spire) {
          spire.material.emissiveIntensity = matched ? 2.4 : 0.22;
        }
      }
    });

    this.awakenedRatio = receptors.length ? satisfied / receptors.length : 0;
    this.emitHud(satisfied, receptors.length);

    if (satisfied === receptors.length && receptors.length > 0 && !this.won) {
      this.won = true;
      this.score += Math.max(400, 1400 - this.rotationsUsed * 40);
      this.emitHud(satisfied, receptors.length);
      sfx.playVictory();
      this.vfx.spawnBurst(new THREE.Vector3(0, 1.0, 0), 0xffd24c, 42, 7.5);
      this.vfx.spawnShockwave(new THREE.Vector3(0, 0.5, 0), 0xffd24c, 4.8);
      this.vfx.triggerShake(0.35);

      setTimeout(() => {
        this.callbacks.onVictory?.({
          eyebrow: `PRISM FORGE — STAGE ${this.stageIndex + 1} CLEARED`,
          title: `${STAGES[this.stageIndex].name} Reforged!`,
          summary: `Harmonized all ${receptors.length} Crystal Shards in ${this.rotationsUsed} rotations. Score: ${this.score.toLocaleString()}.`
        });
      }, 750);
    }
  }

  emitHud(satisfied = 0, total = 2) {
    this.callbacks.onHudUpdate?.({
      primaryLabel: 'ROTATIONS',
      moves: this.rotationsUsed,
      progressLabel: 'SHARDS LIT',
      progress: `${satisfied} / ${total}`,
      score: this.score,
      stageIndex: this.stageIndex
    });
  }

  onPointerDown(ndcX, ndcY) {
    if (this.won) return;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    // Find closest interactive crystal node to ray hit on y=0.35 plane
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.35);
    const hitPt = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(plane, hitPt)) return;

    let bestNode = null;
    let bestDist = 0.78;
    for (const n of this.nodes) {
      if (n.kind === 'emitter' || n.kind === 'receptor') {
        // If user taps a receptor, show a helpful toast naming its required color!
        const dRec = Math.hypot(n.gx * CELL - hitPt.x, n.gz * CELL - hitPt.z);
        if (n.kind === 'receptor' && dRec < 0.65) {
          this.callbacks.onToast?.(`Shard Needs: ${COLOR_NAMES[n.requiredMask] || 'Laser'} Beam`);
        }
        continue;
      }
      const dist = Math.hypot(n.gx * CELL - hitPt.x, n.gz * CELL - hitPt.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestNode = n;
      }
    }

    if (bestNode) {
      bestNode.dir = (bestNode.dir + 1) % 8;
      bestNode.targetYaw = this.dirToYaw(bestNode.dir);
      this.rotationsUsed++;
      sfx.playPrismTick(bestNode.dir);
      this.vfx.spawnBurst(
        new THREE.Vector3(bestNode.gx * CELL, 0.42, bestNode.gz * CELL),
        0xffdf8e,
        5,
        2.4
      );
      this.recomputeLaserNetwork();
    }
  }

  onPointerMove(ndcX) {
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, ndcX * 0.9, 0.08);
    this.camera.lookAt(0, -0.1, 0.25);
  }

  onPointerUp() {}

  update(dt, elapsed) {
    // Smoothly rotate prism turrets toward snapped compass yaw
    this.nodes.forEach((n) => {
      const turret = n.mesh.getObjectByName('turret');
      if (turret) {
        const diff = Math.atan2(
          Math.sin(n.targetYaw - turret.rotation.y),
          Math.cos(n.targetYaw - turret.rotation.y)
        );
        turret.rotation.y += diff * Math.min(1, dt * 16);
      }
      if (n.kind === 'receptor') {
        const spire = n.mesh.getObjectByName('receptorSpire');
        if (spire) {
          spire.rotation.y += dt * (n.receivedMask === n.requiredMask ? 3.2 : 0.7);
          spire.position.y = 0.48 + Math.sin(elapsed * 2.5 + n.id) * 0.05;
        }
      }
    });

    // Animate Centerpiece Shattered Crystal Phoenix Statue convergence & golden ignition!
    this.displayedAwakened = THREE.MathUtils.lerp(
      this.displayedAwakened,
      this.won ? 1.0 : this.awakenedRatio,
      dt * 4.5
    );

    if (this.statueMesh) {
      this.statueMesh.rotation.y += dt * (this.won ? 1.5 : 0.45);
      const shards = this.statueMesh.userData.shards;
      if (shards) {
        shards.forEach((s, idx) => {
          s.mesh.position.lerpVectors(s.fracturedPos, s.assembledPos, this.displayedAwakened);
          s.mesh.position.y += Math.sin(elapsed * 2.1 + idx) * 0.04 * (1 - this.displayedAwakened * 0.6);
          s.mesh.rotation.x = THREE.MathUtils.lerp(s.fracturedRot.x, s.assembledRot.x, this.displayedAwakened);
          s.mesh.rotation.y = THREE.MathUtils.lerp(s.fracturedRot.y, s.assembledRot.y, this.displayedAwakened);
          s.mesh.rotation.z = THREE.MathUtils.lerp(s.fracturedRot.z, s.assembledRot.z, this.displayedAwakened);

          if (this.won) {
            s.mesh.material.color.setHex(0xffd24c);
            s.mesh.material.emissive.setHex(0xff9d00);
            s.mesh.material.emissiveIntensity = 1.9;
          } else {
            s.mesh.material.color.setHex(0x6e8cb2);
            s.mesh.material.emissive.setHex(0x1b3252);
            s.mesh.material.emissiveIntensity = 0.25 + this.displayedAwakened * 0.9;
          }
        });
      }
    }

    const shakeVec = new THREE.Vector3();
    this.vfx.update(dt, shakeVec);
    this.root.position.copy(shakeVec);
  }
}
