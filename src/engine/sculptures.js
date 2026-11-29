import * as THREE from 'three';

export const ELEMENT_PALETTE = [
  { id: 0, name: 'Ruby', hex: 0xff2e55, emissive: 0x990a26 },
  { id: 1, name: 'Cyan', hex: 0x18c4ff, emissive: 0x065580 },
  { id: 2, name: 'Emerald', hex: 0x1ee688, emissive: 0x076638 },
  { id: 3, name: 'Solar', hex: 0xffb321, emissive: 0x8a4d00 }
];

export const MATERIALS = {
  gold: new THREE.MeshPhysicalMaterial({
    color: 0xe6b34c,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15
  }),
  darkBronze: new THREE.MeshPhysicalMaterial({
    color: 0x594227,
    metalness: 0.86,
    roughness: 0.34
  }),
  obsidian: new THREE.MeshPhysicalMaterial({
    color: 0x151924,
    metalness: 0.35,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  }),
  obsidianTile: new THREE.MeshPhysicalMaterial({
    color: 0x1f2533,
    metalness: 0.45,
    roughness: 0.24,
    clearcoat: 0.85
  }),
  crystalShield: new THREE.MeshPhysicalMaterial({
    color: 0x7ae8ff,
    emissive: 0x166d8c,
    emissiveIntensity: 0.55,
    metalness: 0.1,
    roughness: 0.08,
    transmission: 0.55,
    transparent: true,
    opacity: 0.88,
    clearcoat: 1.0
  })
};

const gemMaterialCache = new Map();
export function getElementMaterial(colorId, boostEmissive = 0.42) {
  const key = `${colorId}_${boostEmissive}`;
  if (gemMaterialCache.has(key)) return gemMaterialCache.get(key);
  const entry = ELEMENT_PALETTE[colorId % ELEMENT_PALETTE.length];
  const mat = new THREE.MeshPhysicalMaterial({
    color: entry.hex,
    emissive: entry.emissive,
    emissiveIntensity: boostEmissive,
    metalness: 0.12,
    roughness: 0.09,
    transmission: 0.42,
    thickness: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  gemMaterialCache.set(key, mat);
  return mat;
}

/**
 * Creates an ornate 3D Clockwork Dragon / Astrolabe Relic Core for Astra Sling.
 */
export function createDragonRelicCore(stageIndex = 0) {
  const group = new THREE.Group();

  // Inner carved obsidian planetoid shell
  const shellGeo = new THREE.IcosahedronGeometry(1.52, 2);
  const shell = new THREE.Mesh(shellGeo, MATERIALS.obsidian);
  group.add(shell);

  // Glowing molten crystal heart peeking through filigree
  const heartColors = [0xff9d1c, 0x18e0b5, 0xff335f];
  const heartMat = new THREE.MeshStandardMaterial({
    color: heartColors[stageIndex % 3],
    emissive: heartColors[stageIndex % 3],
    emissiveIntensity: 1.8,
    roughness: 0.15
  });
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), heartMat);
  heart.name = 'relicHeart';
  group.add(heart);

  // Gilded Equatorial & Meridian Astrolabe Rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.075, 16, 64), MATERIALS.gold);
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 16, 64), MATERIALS.gold);
  ring2.rotation.x = Math.PI / 2;
  group.add(ring2);

  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.05, 16, 64), MATERIALS.darkBronze);
  ring3.rotation.y = Math.PI / 2;
  group.add(ring3);

  // Clockwork Gear Teeth & Dragon Crest Horns around shell
  const gearGroup = new THREE.Group();
  gearGroup.name = 'clockworkGears';
  const toothGeo = new THREE.BoxGeometry(0.18, 0.28, 0.18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, MATERIALS.gold);
    tooth.position.set(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0);
    tooth.rotation.z = a;
    gearGroup.add(tooth);
  }

  // Sculpted Golden Dragon Crest / Crown Spires
  const hornGeo = new THREE.ConeGeometry(0.16, 0.62, 6);
  for (let i = 0; i < 6; i++) {
    const phi = (i / 6) * Math.PI * 2;
    const horn = new THREE.Mesh(hornGeo, MATERIALS.gold);
    horn.position.set(0, Math.cos(phi) * 1.66, Math.sin(phi) * 1.66);
    horn.rotation.x = phi;
    gearGroup.add(horn);
  }
  group.add(gearGroup);

  return group;
}

/**
 * Creates a 3D Elemental Spirit / Critter Orb with faceted jewel body, inner spark, and golden crown ring.
 */
export function createElementalSpiritMesh(colorId, isNovaBooster = false) {
  const group = new THREE.Group();

  if (isNovaBooster) {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffc83d,
        emissiveIntensity: 2.2,
        roughness: 0.1
      })
    );
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.05, 12, 32), MATERIALS.gold);
    halo.rotation.x = Math.PI * 0.35;
    group.add(core, halo);
    return group;
  }

  const gem = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.37, 1),
    getElementMaterial(colorId, 0.48)
  );
  const cap = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.038, 10, 24),
    MATERIALS.gold
  );
  cap.rotation.x = Math.PI / 2;
  group.add(gem, cap);
  return group;
}

/**
 * Creates 3D Tabletop Dungeon Figurines for Clockwork Cubed:
 * 'knight' | 'golem' | 'bomb' | 'gem_0' | 'gem_1' | 'gem_2'
 */
export function createDungeonFigurine(type) {
  const group = new THREE.Group();

  // Pedestal base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.09, 20), MATERIALS.darkBronze);
  base.position.y = 0.045;
  group.add(base);

  if (type === 'knight') {
    // Golden Paladin Knight with armored torso, visored helm, crest & shield
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 12), MATERIALS.gold);
    body.position.y = 0.26;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), MATERIALS.gold);
    head.position.y = 0.52;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.07, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x3cf0ff, emissive: 0x16a8ff, emissiveIntensity: 1.5 })
    );
    visor.position.set(0, 0.52, 0.08);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), getElementMaterial(1, 0.7));
    plume.position.set(0, 0.72, -0.03);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.08), MATERIALS.crystalShield);
    blade.position.set(0.24, 0.42, 0.08);
    blade.rotation.z = -0.2;
    group.add(body, head, visor, plume, blade);
  } else if (type === 'golem') {
    // Crimson Cursed Horned Golem Monster
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), getElementMaterial(0, 0.65));
    torso.position.y = 0.31;
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffe66d,
      emissive: 0xffb700,
      emissiveIntensity: 2.0
    });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    const eyeR = eyeL.clone();
    eyeL.position.set(-0.08, 0.36, 0.21);
    eyeR.position.set(0.08, 0.36, 0.21);

    const hornGeo = new THREE.ConeGeometry(0.065, 0.24, 6);
    const hornL = new THREE.Mesh(hornGeo, MATERIALS.gold);
    const hornR = new THREE.Mesh(hornGeo, MATERIALS.gold);
    hornL.position.set(-0.16, 0.54, 0);
    hornL.rotation.z = 0.38;
    hornR.position.set(0.16, 0.54, 0);
    hornR.rotation.z = -0.38;
    group.add(torso, eyeL, eyeR, hornL, hornR);
  } else if (type === 'bomb') {
    // Alchemical Powder Keg Sphere with Brass Bands & Sparking Fuse
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 20), MATERIALS.obsidian);
    sphere.position.y = 0.29;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.03, 10, 24), MATERIALS.gold);
    band.position.y = 0.29;
    band.rotation.x = Math.PI / 2;
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshStandardMaterial({ color: 0xffd24c, emissive: 0xff7b00, emissiveIntensity: 2.4 })
    );
    spark.position.y = 0.58;
    spark.name = 'bombSpark';
    group.add(sphere, band, spark);
  } else {
    // Collectible Elemental Crystal Cluster ('gem_2' emerald / 'gem_3' solar)
    const cId = type === 'gem_3' ? 3 : 2;
    const spire1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), getElementMaterial(cId, 0.6));
    spire1.scale.set(0.85, 1.45, 0.85);
    spire1.position.y = 0.34;
    const spire2 = spire1.clone();
    spire2.scale.set(0.55, 0.95, 0.55);
    spire2.position.set(0.13, 0.24, 0.06);
    spire2.rotation.z = -0.32;
    group.add(spire1, spire2);
  }

  return group;
}

/**
 * Creates a Multi-Shard Levitating Crystal Phoenix / Astral Lotus Statue for Prism Forge.
 * When awakenedRatio approaches 1, shards converge and ignite in golden crystal light!
 */
export function createShatteredPhoenixStatue() {
  const root = new THREE.Group();
  const shards = [];

  const shardMat = new THREE.MeshPhysicalMaterial({
    color: 0x5a708f,
    emissive: 0x101a29,
    emissiveIntensity: 0.3,
    metalness: 0.15,
    roughness: 0.08,
    transmission: 0.55,
    thickness: 1.0,
    clearcoat: 1.0
  });

  // Central Phoenix Heart Spire
  const centerSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), shardMat.clone());
  centerSpire.scale.set(0.75, 1.65, 0.75);
  shards.push({
    mesh: centerSpire,
    assembledPos: new THREE.Vector3(0, 0.2, 0),
    fracturedPos: new THREE.Vector3(0, 0.65, 0),
    assembledRot: new THREE.Euler(0, 0, 0),
    fracturedRot: new THREE.Euler(0.35, 0.5, 0.2)
  });
  root.add(centerSpire);

  // 6 Symmetrical Crystal Wing Feathers
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.05 - i * 0.14, 5), shardMat.clone());
      const assembledPos = new THREE.Vector3(side * (0.48 + i * 0.28), 0.25 + i * 0.12, -0.08 * i);
      const fracturedPos = assembledPos.clone().add(
        new THREE.Vector3(side * (0.55 + i * 0.22), 0.38 - i * 0.24, (i - 1) * 0.45)
      );
      const assembledRot = new THREE.Euler(0.12, 0, -side * (0.65 + i * 0.26));
      const fracturedRot = new THREE.Euler(0.8 * side, 0.6 * i, -side * 1.35);

      shards.push({ mesh: feather, assembledPos, fracturedPos, assembledRot, fracturedRot });
      root.add(feather);
    }
  }

  // Gilded Base Pedestal Ring
  const pedestal = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.055, 14, 48), MATERIALS.gold);
  pedestal.rotation.x = Math.PI / 2;
  pedestal.position.y = -0.68;
  root.add(pedestal);

  root.userData.shards = shards;
  return root;
}
