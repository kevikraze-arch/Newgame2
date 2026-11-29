import * as THREE from 'three';

export const ELEMENT_PALETTE = [
  {
    id: 0,
    name: 'Ruby',
    hex: 0xff1744,
    topHex: 0xff7799,
    deepHex: 0x8f002c,
    rimHex: 0xff6e8e,
    emissive: 0xb80028
  },
  {
    id: 1,
    name: 'Cyan',
    hex: 0x00b0ff,
    topHex: 0x80e5ff,
    deepHex: 0x003eb3,
    rimHex: 0x70ecff,
    emissive: 0x005ecb
  },
  {
    id: 2,
    name: 'Emerald',
    hex: 0x00e65b,
    topHex: 0x8aff9e,
    deepHex: 0x006e2e,
    rimHex: 0x7dffaa,
    emissive: 0x008f39
  },
  {
    id: 3,
    name: 'Solar',
    hex: 0xffb700,
    topHex: 0xfff078,
    deepHex: 0xb84a00,
    rimHex: 0xffe46b,
    emissive: 0xc76b00
  }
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
    color: 0x5ce6ff,
    emissive: 0x0e7899,
    emissiveIntensity: 0.65,
    metalness: 0.1,
    roughness: 0.08,
    transmission: 0.45,
    transparent: true,
    opacity: 0.9,
    clearcoat: 1.0
  })
};

const gemMaterialCache = new Map();
export function getElementMaterial(colorId, boostEmissive = 0.52) {
  const key = `${colorId}_${boostEmissive}`;
  if (gemMaterialCache.has(key)) return gemMaterialCache.get(key);
  const entry = ELEMENT_PALETTE[colorId % ELEMENT_PALETTE.length];
  const mat = new THREE.MeshPhysicalMaterial({
    color: entry.hex,
    emissive: entry.emissive,
    emissiveIntensity: boostEmissive,
    metalness: 0.06,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  gemMaterialCache.set(key, mat);
  return mat;
}

const CANDY_VERT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDirW = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CANDY_FRAG = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMainColor;
  uniform vec3 uDeepColor;
  uniform vec3 uRimColor;
  uniform float uRainbow;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec2 vUv;

  vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDirW);
    vec3 L = normalize(vec3(-0.45, 0.68, 0.88));

    float ndl = dot(N, L) * 0.5 + 0.5;
    vec3 mainC = uMainColor;
    vec3 deepC = uDeepColor;
    vec3 topC = uTopColor;
    vec3 rimC = uRimColor;

    if (uRainbow > 0.5) {
      float hue = fract(vUv.x * 1.4 + vUv.y * 0.9);
      vec3 rb = pow(hsv2rgb(vec3(hue, 0.88, 1.0)), vec3(2.2));
      mainC = rb * 1.25;
      deepC = rb * 0.35;
      topC = vec3(1.2);
      rimC = vec3(1.3);
    }

    // Bold 3-stop mobile candy color ramp (never muddy grey!)
    vec3 col = mix(deepC, mainC, smoothstep(0.16, 0.56, ndl));
    col = mix(col, topC, smoothstep(0.68, 0.95, ndl) * 0.55);

    // Subsurface inner gummy bounce glow at bottom-right
    float bounce = max(0.0, dot(N, normalize(vec3(0.4, -0.75, 0.55))));
    col += topC * pow(bounce, 2.4) * 0.28;

    // Crisp cartoon Fresnel rim outline so stacked balls pop cleanly
    float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.6);
    col = mix(col, rimC * 1.25, fresnel * 0.68);

    // Signature glossy jellybean window highlight + mini secondary sparkle dot
    vec3 H1 = normalize(L + V);
    float spec1 = smoothstep(0.952, 0.978, max(0.0, dot(N, H1)));
    vec3 H2 = normalize(normalize(vec3(-0.72, 0.25, 0.82)) + V);
    float spec2 = smoothstep(0.982, 0.993, max(0.0, dot(N, H2)));
    col = mix(col, vec3(1.55), clamp(spec1 * 0.95 + spec2 * 0.78, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const candyShaderCache = new Map();
const sharedSphereGeo = new THREE.SphereGeometry(0.38, 32, 32);
const sharedEmblemMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });

function getCandyOrbMaterial(colorId, isWild = false) {
  const key = isWild ? 'wild' : `c_${colorId % ELEMENT_PALETTE.length}`;
  if (candyShaderCache.has(key)) return candyShaderCache.get(key);

  const p = ELEMENT_PALETTE[colorId % ELEMENT_PALETTE.length];
  const mat = new THREE.ShaderMaterial({
    vertexShader: CANDY_VERT,
    fragmentShader: CANDY_FRAG,
    uniforms: {
      uTopColor: { value: new THREE.Color(p.topHex).multiplyScalar(1.25) },
      uMainColor: { value: new THREE.Color(p.hex).multiplyScalar(1.22) },
      uDeepColor: { value: new THREE.Color(p.deepHex).multiplyScalar(1.05) },
      uRimColor: { value: new THREE.Color(p.rimHex).multiplyScalar(1.3) },
      uRainbow: { value: isWild ? 1.0 : 0.0 }
    }
  });
  candyShaderCache.set(key, mat);
  return mat;
}

/**
 * Creates a 3DClockwork Dragon / Astrolabe Relic Core fallback for Astra Sling.
 */
export function createDragonRelicCore(stageIndex = 0) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.52, 2), MATERIALS.obsidian);
  group.add(shell);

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

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.075, 16, 64), MATERIALS.gold);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 16, 64), MATERIALS.gold);
  ring2.rotation.x = Math.PI / 2;
  group.add(ring1, ring2);
  return group;
}

/**
 * Creates a Bold, Candy-Glossy Mobile Game 3D Orb with distinct front charm emblem.
 */
export function createElementalSpiritMesh(colorId, isSpecial = false, isWild = false) {
  const group = new THREE.Group();

  // Wild Rainbow Omni-Candy Orb
  if (isWild) {
    const orb = new THREE.Mesh(sharedSphereGeo, getCandyOrbMaterial(0, true));
    const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.038, 10, 32), MATERIALS.gold);
    group.add(orb, starRing);
    return group;
  }

  // Solar Nova Bomb Booster
  if (isSpecial) {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffe666,
        emissive: 0xff9900,
        emissiveIntensity: 2.1,
        roughness: 0.1
      })
    );
    const spikes = new THREE.Mesh(new THREE.OctahedronGeometry(0.49, 0), MATERIALS.gold);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 10, 32), MATERIALS.gold);
    halo.rotation.x = Math.PI * 0.32;
    group.add(core, spikes, halo);
    return group;
  }

  // Plump Glossy Candy Sphere
  const cid = colorId % 4;
  const sphere = new THREE.Mesh(sharedSphereGeo, getCandyOrbMaterial(cid, false));
  group.add(sphere);

  // Subtle Embossed Front Toy Charm Emblem (+Z facing camera for instant mobile readability!)
  let emblem;
  if (cid === 0) {
    // Ruby Diamond Charm
    emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), sharedEmblemMat);
    emblem.scale.set(0.9, 1.25, 0.35);
  } else if (cid === 1) {
    // Sky Ring Bubble Charm
    emblem = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 8, 20), sharedEmblemMat);
    emblem.scale.set(1, 1, 0.4);
  } else if (cid === 2) {
    // Lime Plus/Clover Charm
    emblem = new THREE.Group();
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.07, 0.05), sharedEmblemMat);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.21, 0.05), sharedEmblemMat);
    emblem.add(hBar, vBar);
  } else {
    // Solar Star Triangle/Crown Charm
    emblem = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.21, 3), sharedEmblemMat);
    emblem.rotation.x = Math.PI * 0.08;
    emblem.scale.set(1, 1, 0.35);
  }
  emblem.position.set(0.03, -0.03, 0.355);
  group.add(emblem);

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
