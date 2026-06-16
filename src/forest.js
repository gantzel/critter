import * as THREE from 'three';

const PINE_DARK = 0x1f5f3a;
const PINE_MED  = 0x2e7d4f;
const LEAF      = 0x4a9d5a;
const LEAF_LIGHT = 0x66bb6a;
const LEAF_DARK = 0x357a45;
const TRUNK     = 0x5a3a1e;
const TRUNK_LIGHT = 0x7a4d28;
const ROCK      = 0x7d7d7d;
const ROCK_DARK = 0x595959;
const FLOWER_COLORS = [0xff6b9d, 0xffd93d, 0xfff4e6, 0xb47af2, 0xff5e3a, 0xffffff];

// reuse materials across instances — much cheaper than per-mesh
const M = {
  trunk: new THREE.MeshStandardMaterial({ color: TRUNK, roughness: 0.95, flatShading: true }),
  trunkLight: new THREE.MeshStandardMaterial({ color: TRUNK_LIGHT, roughness: 0.95, flatShading: true }),
  pineDark: new THREE.MeshStandardMaterial({ color: PINE_DARK, roughness: 0.9, flatShading: true }),
  pineMed: new THREE.MeshStandardMaterial({ color: PINE_MED, roughness: 0.9, flatShading: true }),
  leaf: new THREE.MeshStandardMaterial({ color: LEAF, roughness: 0.85, flatShading: true }),
  leafLight: new THREE.MeshStandardMaterial({ color: LEAF_LIGHT, roughness: 0.85, flatShading: true }),
  leafDark: new THREE.MeshStandardMaterial({ color: LEAF_DARK, roughness: 0.85, flatShading: true }),
  rock: new THREE.MeshStandardMaterial({ color: ROCK, roughness: 0.95, flatShading: true }),
  rockDark: new THREE.MeshStandardMaterial({ color: ROCK_DARK, roughness: 0.95, flatShading: true }),
  stem: new THREE.MeshStandardMaterial({ color: 0x4a9d5a, roughness: 0.8 }),
};

function buildPine() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.7, 6), M.trunk);
  trunk.position.y = 0.35;
  g.add(trunk);
  // three stacked cones, narrowing upward
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.0 - i * 0.22, 1.1, 7),
      i % 2 === 0 ? M.pineDark : M.pineMed
    );
    cone.position.y = 0.95 + i * 0.7;
    g.add(cone);
  }
  return g;
}

function buildLeafy() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 6), M.trunk);
  trunk.position.y = 0.55;
  g.add(trunk);
  // big foliage clump
  const big = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), M.leaf);
  big.position.y = 1.7;
  g.add(big);
  // smaller foliage accents around
  for (let i = 0; i < 4; i++) {
    const small = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.45 + Math.random() * 0.15, 0),
      i % 2 === 0 ? M.leafLight : M.leafDark
    );
    const a = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
    small.position.set(Math.cos(a) * 0.85, 1.5 + (Math.random() - 0.5) * 0.6, Math.sin(a) * 0.85);
    g.add(small);
  }
  return g;
}

function buildBirch() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 6), M.trunkLight);
  trunk.position.y = 0.8;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55 + Math.random() * 0.2, 0),
      i === 0 ? M.leafLight : M.leaf
    );
    const a = (i / 3) * Math.PI * 2;
    ball.position.set(Math.cos(a) * 0.4, 1.7 + Math.random() * 0.3, Math.sin(a) * 0.4);
    g.add(ball);
  }
  return g;
}

function buildBush() {
  const g = new THREE.Group();
  const count = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < count; i++) {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32 + Math.random() * 0.18, 0),
      Math.random() < 0.5 ? M.leafDark : M.leaf
    );
    blob.position.set((Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.15, (Math.random() - 0.5) * 0.7);
    g.add(blob);
  }
  return g;
}

function buildRock() {
  const g = new THREE.Group();
  const big = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.25, 0),
    Math.random() < 0.5 ? M.rock : M.rockDark
  );
  big.position.y = 0.22;
  big.rotation.set(Math.random() * 0.5, Math.random() * Math.PI * 2, Math.random() * 0.5);
  big.scale.y = 0.55 + Math.random() * 0.3;
  g.add(big);
  // occasional baby pebble next to it
  if (Math.random() < 0.4) {
    const small = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), M.rock);
    small.position.set(0.5, 0.1, 0.2);
    g.add(small);
  }
  return g;
}

function buildFlower() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 5), M.stem);
  stem.position.y = 0.22;
  g.add(stem);
  const color = FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)];
  const headMat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.25, roughness: 0.5, flatShading: true,
  });
  // little flat flower head: 4-5 petal spheres around a center
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), headMat);
  center.position.y = 0.48;
  g.add(center);
  for (let i = 0; i < 5; i++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), headMat);
    const a = (i / 5) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.1, 0.48, Math.sin(a) * 0.1);
    g.add(petal);
  }
  return g;
}

function buildMushroom() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.25, 7),
    new THREE.MeshStandardMaterial({ color: 0xf5e6c9, roughness: 0.85 })
  );
  stem.position.y = 0.13;
  g.add(stem);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd64545, roughness: 0.7, flatShading: true });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
  cap.position.y = 0.28;
  cap.scale.y = 0.7;
  g.add(cap);
  return g;
}

const KINDS = [
  { kind: 'leafy',    build: buildLeafy,    weight: 4, scale: [0.85, 1.4] },
  { kind: 'pine',     build: buildPine,     weight: 3.5, scale: [0.9, 1.5] },
  { kind: 'birch',    build: buildBirch,    weight: 2, scale: [0.9, 1.3] },
  { kind: 'bush',     build: buildBush,     weight: 3, scale: [0.8, 1.4] },
  { kind: 'rock',     build: buildRock,     weight: 1.5, scale: [0.7, 1.4] },
  { kind: 'flower',   build: buildFlower,   weight: 2.5, scale: [0.8, 1.4] },
  { kind: 'mushroom', build: buildMushroom, weight: 0.8, scale: [0.8, 1.6] },
];

const TOTAL_WEIGHT = KINDS.reduce((s, k) => s + k.weight, 0);

function pickKind() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const k of KINDS) {
    if ((r -= k.weight) <= 0) return k;
  }
  return KINDS[0];
}

export function buildForestProp() {
  const k = pickKind();
  const group = k.build();
  group.rotation.y = Math.random() * Math.PI * 2;
  const s = k.scale[0] + Math.random() * (k.scale[1] - k.scale[0]);
  group.scale.setScalar(s);
  group.userData.kind = k.kind;
  return group;
}

// ---------- obstacles (stumps + boulders) ----------
// Built as Groups standing at y=0. userData.collision provides the AABB
// (w/h/d) the existing collision check expects.

const M_STUMP_TOP = new THREE.MeshStandardMaterial({ color: 0xc89a6b, roughness: 0.9, flatShading: true });
const M_STUMP_TOP_DARK = new THREE.MeshStandardMaterial({ color: 0xa07a48, roughness: 0.9, flatShading: true });
const M_MUSHROOM_STEM = new THREE.MeshStandardMaterial({ color: 0xf5e6c9, roughness: 0.85 });
const M_MUSHROOM_CAP = new THREE.MeshStandardMaterial({ color: 0xd64545, roughness: 0.7, flatShading: true });
const M_MOSS = new THREE.MeshStandardMaterial({ color: 0x4a8f3e, roughness: 0.9, flatShading: true });

function buildStump() {
  const g = new THREE.Group();
  const r = 0.48 + Math.random() * 0.28;
  const h = 0.6 + Math.random() * 0.4;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.95, r, h, 12),
    M.trunk
  );
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);

  // lighter top face — "wood rings"
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 14), M_STUMP_TOP);
  top.rotation.x = -Math.PI / 2;
  top.position.y = h + 0.005;
  g.add(top);
  // smaller inner ring
  const innerRing = new THREE.Mesh(new THREE.CircleGeometry(r * 0.55, 14), M_STUMP_TOP_DARK);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = h + 0.008;
  g.add(innerRing);

  // moss patch on the side
  if (Math.random() < 0.55) {
    const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.45, 0), M_MOSS);
    const a = Math.random() * Math.PI * 2;
    moss.position.set(Math.cos(a) * r * 0.9, h * 0.6 + Math.random() * 0.15, Math.sin(a) * r * 0.9);
    moss.scale.set(1, 0.4, 1);
    moss.castShadow = true;
    g.add(moss);
  }

  // sometimes a mushroom growing on top
  if (Math.random() < 0.4) {
    const ox = (Math.random() - 0.5) * r * 0.6;
    const oz = (Math.random() - 0.5) * r * 0.6;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6), M_MUSHROOM_STEM);
    stem.position.set(ox, h + 0.09, oz);
    stem.castShadow = true;
    g.add(stem);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
      M_MUSHROOM_CAP
    );
    cap.position.set(ox, h + 0.19, oz);
    cap.scale.y = 0.6;
    cap.castShadow = true;
    g.add(cap);
  }

  g.userData.collision = { w: r * 2, h, d: r * 2 };
  return g;
}

function buildBoulder() {
  const g = new THREE.Group();
  const baseSize = 0.5 + Math.random() * 0.55;
  const big = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M.rock : M.rockDark
  );
  big.position.y = baseSize * 0.6;
  big.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  big.scale.set(1 + Math.random() * 0.25, 0.85 + Math.random() * 0.25, 1 + Math.random() * 0.25);
  big.castShadow = true;
  g.add(big);

  // sometimes a smaller rock stacked alongside
  if (Math.random() < 0.5) {
    const smallSize = baseSize * (0.4 + Math.random() * 0.25);
    const small = new THREE.Mesh(
      new THREE.DodecahedronGeometry(smallSize, 0),
      M.rockDark
    );
    const a = Math.random() * Math.PI * 2;
    small.position.set(Math.cos(a) * baseSize * 0.8, smallSize * 0.6, Math.sin(a) * baseSize * 0.8);
    small.rotation.set(Math.random(), Math.random() * 6, Math.random());
    small.castShadow = true;
    g.add(small);
  }

  // moss tuft on top sometimes
  if (Math.random() < 0.35) {
    const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(baseSize * 0.4, 0), M_MOSS);
    moss.position.set(0, baseSize * 1.15, 0);
    moss.scale.set(1, 0.35, 1);
    g.add(moss);
  }

  // collision box wraps the whole cluster
  g.userData.collision = { w: baseSize * 2.1, h: baseSize * 1.4, d: baseSize * 2.1 };
  return g;
}

export function buildForestObstacle() {
  return Math.random() < 0.5 ? buildStump() : buildBoulder();
}

// ---------------- ICE BIOME ----------------

const ICE_SNOW = 0xf2f7fb;
const ICE_SNOW_DARK = 0xc7d9e6;
const ICE_BLUE = 0xa0d8ef;
const ICE_BLUE_DEEP = 0x6cb9e2;
const ICE_BLUE_DARK = 0x4a8aae;
const FROZEN_TRUNK = 0x4a3225;

const M_ICE_SNOW = new THREE.MeshStandardMaterial({ color: ICE_SNOW, roughness: 0.85, flatShading: true });
const M_ICE_SNOW_DARK = new THREE.MeshStandardMaterial({ color: ICE_SNOW_DARK, roughness: 0.85, flatShading: true });
const M_ICE_BLUE = new THREE.MeshStandardMaterial({
  color: ICE_BLUE, roughness: 0.3, metalness: 0.15, flatShading: true,
  transparent: true, opacity: 0.85,
});
const M_ICE_BLUE_DEEP = new THREE.MeshStandardMaterial({
  color: ICE_BLUE_DEEP, roughness: 0.25, metalness: 0.2, flatShading: true,
  transparent: true, opacity: 0.85,
});
const M_FROZEN_TRUNK = new THREE.MeshStandardMaterial({ color: FROZEN_TRUNK, roughness: 0.95, flatShading: true });
const M_PINE_FROST = new THREE.MeshStandardMaterial({ color: 0x1a4a2e, roughness: 0.9, flatShading: true });

function buildSnowPine() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.7, 6), M_FROZEN_TRUNK);
  trunk.position.y = 0.35;
  g.add(trunk);
  // dark pine cones underneath
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.0 - i * 0.22, 1.1, 7),
      M_PINE_FROST
    );
    cone.position.y = 0.95 + i * 0.7;
    g.add(cone);
  }
  // snow caps on top of each cone tier
  for (let i = 0; i < 3; i++) {
    const r = 1.0 - i * 0.22;
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.95, 0.35, 7),
      M_ICE_SNOW
    );
    cap.position.y = 0.95 + i * 0.7 + 0.4;
    g.add(cap);
  }
  return g;
}

function buildIceCrystal() {
  const g = new THREE.Group();
  const tall = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 1.1 + Math.random() * 0.5, 5),
    M_ICE_BLUE
  );
  tall.position.y = 0.5;
  tall.rotation.z = (Math.random() - 0.5) * 0.3;
  g.add(tall);
  // smaller spires around base
  for (let i = 0; i < 3; i++) {
    const small = new THREE.Mesh(
      new THREE.ConeGeometry(0.12 + Math.random() * 0.08, 0.4 + Math.random() * 0.4, 5),
      i % 2 === 0 ? M_ICE_BLUE : M_ICE_BLUE_DEEP
    );
    const a = (i / 3) * Math.PI * 2;
    small.position.set(Math.cos(a) * 0.3, 0.2 + Math.random() * 0.2, Math.sin(a) * 0.3);
    small.rotation.z = (Math.random() - 0.5) * 0.4;
    small.rotation.x = (Math.random() - 0.5) * 0.4;
    g.add(small);
  }
  return g;
}

function buildSnowBush() {
  const g = new THREE.Group();
  const count = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < count; i++) {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32 + Math.random() * 0.18, 0),
      Math.random() < 0.5 ? M_ICE_SNOW_DARK : M_ICE_SNOW
    );
    blob.position.set((Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.15, (Math.random() - 0.5) * 0.7);
    g.add(blob);
  }
  return g;
}

function buildSnowRock() {
  const g = new THREE.Group();
  const baseSize = 0.4 + Math.random() * 0.25;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M.rock : M.rockDark
  );
  rock.position.y = baseSize * 0.55;
  rock.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  rock.scale.y = 0.55 + Math.random() * 0.3;
  g.add(rock);
  // snow cap on top
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(baseSize * 0.7, 0), M_ICE_SNOW);
  cap.position.y = baseSize * 1.05;
  cap.scale.y = 0.4;
  g.add(cap);
  return g;
}

function buildIcicle() {
  const g = new THREE.Group();
  const ic = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.6 + Math.random() * 0.3, 6),
    M_ICE_BLUE
  );
  ic.position.y = 0.3;
  ic.rotation.x = Math.PI; // point down... actually point up looks better here
  ic.rotation.x = 0;
  g.add(ic);
  return g;
}

const ICE_KINDS = [
  { kind: 'snowPine',    build: buildSnowPine,    weight: 5, scale: [0.9, 1.5] },
  { kind: 'iceCrystal',  build: buildIceCrystal,  weight: 2.5, scale: [0.85, 1.4] },
  { kind: 'snowBush',    build: buildSnowBush,    weight: 3, scale: [0.85, 1.3] },
  { kind: 'snowRock',    build: buildSnowRock,    weight: 2, scale: [0.8, 1.4] },
  { kind: 'icicle',      build: buildIcicle,      weight: 1.5, scale: [0.8, 1.6] },
];
const ICE_TOTAL = ICE_KINDS.reduce((s, k) => s + k.weight, 0);

function pickIceKind() {
  let r = Math.random() * ICE_TOTAL;
  for (const k of ICE_KINDS) {
    if ((r -= k.weight) <= 0) return k;
  }
  return ICE_KINDS[0];
}

export function buildIceProp() {
  const k = pickIceKind();
  const group = k.build();
  group.rotation.y = Math.random() * Math.PI * 2;
  const s = k.scale[0] + Math.random() * (k.scale[1] - k.scale[0]);
  group.scale.setScalar(s);
  group.userData.kind = k.kind;
  return group;
}

// Ice obstacles: snowy stump + ice block boulder
function buildSnowStump() {
  const g = new THREE.Group();
  const r = 0.48 + Math.random() * 0.28;
  const h = 0.6 + Math.random() * 0.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h, 12), M_FROZEN_TRUNK);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  // snow cap on top
  const snowCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.12, 12), M_ICE_SNOW);
  snowCap.position.y = h + 0.06;
  snowCap.castShadow = true;
  g.add(snowCap);
  // icicle hanging from side
  if (Math.random() < 0.5) {
    const ic = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), M_ICE_BLUE);
    const a = Math.random() * Math.PI * 2;
    ic.position.set(Math.cos(a) * r * 0.85, h * 0.5, Math.sin(a) * r * 0.85);
    ic.rotation.x = Math.PI;
    g.add(ic);
  }
  g.userData.collision = { w: r * 2, h: h + 0.12, d: r * 2 };
  return g;
}

function buildIceBoulder() {
  const g = new THREE.Group();
  const baseSize = 0.55 + Math.random() * 0.5;
  // crystalline ice chunk: dodecahedron in icy blue
  const big = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.6 ? M_ICE_BLUE_DEEP : M_ICE_BLUE
  );
  big.position.y = baseSize * 0.6;
  big.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  big.scale.set(1 + Math.random() * 0.2, 0.85 + Math.random() * 0.25, 1 + Math.random() * 0.2);
  big.castShadow = true;
  g.add(big);
  // smaller shard alongside
  if (Math.random() < 0.5) {
    const small = new THREE.Mesh(
      new THREE.DodecahedronGeometry(baseSize * 0.5, 0),
      M_ICE_BLUE
    );
    const a = Math.random() * Math.PI * 2;
    small.position.set(Math.cos(a) * baseSize * 0.8, baseSize * 0.35, Math.sin(a) * baseSize * 0.8);
    small.rotation.set(Math.random(), Math.random() * 6, Math.random());
    small.castShadow = true;
    g.add(small);
  }
  // snow cap
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(baseSize * 0.6, 0), M_ICE_SNOW);
  cap.position.y = baseSize * 1.1;
  cap.scale.y = 0.35;
  g.add(cap);
  g.userData.collision = { w: baseSize * 2.1, h: baseSize * 1.4, d: baseSize * 2.1 };
  return g;
}

export function buildIceObstacle() {
  return Math.random() < 0.5 ? buildSnowStump() : buildIceBoulder();
}

// ---------------- LAVA BIOME ----------------

const CHARRED_DARK = 0x1a0f0a;
const CHARRED_MED  = 0x2e1a14;
const ASH = 0x4a3f3a;
const LAVA_GLOW = 0xff5a1a;
const LAVA_GLOW_BRIGHT = 0xff8a3a;
const EMBER = 0xffae5a;

const M_CHARRED = new THREE.MeshStandardMaterial({ color: CHARRED_DARK, roughness: 0.95, flatShading: true });
const M_CHARRED_MED = new THREE.MeshStandardMaterial({ color: CHARRED_MED, roughness: 0.95, flatShading: true });
const M_ASH = new THREE.MeshStandardMaterial({ color: ASH, roughness: 0.95, flatShading: true });
const M_LAVA = new THREE.MeshStandardMaterial({
  color: LAVA_GLOW, emissive: LAVA_GLOW, emissiveIntensity: 0.7,
  roughness: 0.6, flatShading: true,
});
const M_LAVA_BRIGHT = new THREE.MeshStandardMaterial({
  color: LAVA_GLOW_BRIGHT, emissive: LAVA_GLOW_BRIGHT, emissiveIntensity: 0.9,
  roughness: 0.5, flatShading: true,
});
const M_EMBER = new THREE.MeshStandardMaterial({
  color: EMBER, emissive: EMBER, emissiveIntensity: 0.8,
  roughness: 0.6, flatShading: true,
});

function buildDeadTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), M_CHARRED);
  trunk.position.y = 0.8;
  trunk.rotation.z = (Math.random() - 0.5) * 0.15;
  g.add(trunk);
  // sparse twisted branches
  for (let i = 0; i < 3; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.6 + Math.random() * 0.4, 5), M_CHARRED);
    const a = (i / 3) * Math.PI * 2 + Math.random() * 0.5;
    branch.position.set(Math.cos(a) * 0.2, 1.2 + i * 0.15, Math.sin(a) * 0.2);
    branch.rotation.z = Math.cos(a) * (0.7 + Math.random() * 0.4);
    branch.rotation.x = Math.sin(a) * (0.7 + Math.random() * 0.4);
    g.add(branch);
  }
  return g;
}

function buildCharredPine() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.7, 6), M_CHARRED);
  trunk.position.y = 0.35;
  g.add(trunk);
  // dark scorched cones, sparser
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.85 - i * 0.22, 1.0, 7),
      i % 2 === 0 ? M_CHARRED : M_CHARRED_MED
    );
    cone.position.y = 0.9 + i * 0.65;
    g.add(cone);
  }
  // smoldering ember near top
  if (Math.random() < 0.6) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M_EMBER);
    ember.position.set((Math.random() - 0.5) * 0.4, 1.6 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4);
    g.add(ember);
  }
  return g;
}

function buildLavaRock() {
  const g = new THREE.Group();
  const baseSize = 0.4 + Math.random() * 0.3;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M_CHARRED : M_CHARRED_MED
  );
  rock.position.y = baseSize * 0.55;
  rock.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  rock.scale.y = 0.55 + Math.random() * 0.3;
  g.add(rock);
  // glowing crack: small bright sphere inset
  const crack = new THREE.Mesh(new THREE.SphereGeometry(baseSize * 0.45, 10, 8), M_LAVA);
  crack.position.y = baseSize * 0.55;
  crack.scale.set(1.05, 0.6, 1.05);
  g.add(crack);
  return g;
}

function buildFireCrystal() {
  const g = new THREE.Group();
  const tall = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 1.0 + Math.random() * 0.4, 5),
    M_LAVA_BRIGHT
  );
  tall.position.y = 0.5;
  tall.rotation.z = (Math.random() - 0.5) * 0.25;
  g.add(tall);
  // small ember spires around
  for (let i = 0; i < 3; i++) {
    const small = new THREE.Mesh(
      new THREE.ConeGeometry(0.1 + Math.random() * 0.08, 0.35 + Math.random() * 0.3, 5),
      M_LAVA
    );
    const a = (i / 3) * Math.PI * 2;
    small.position.set(Math.cos(a) * 0.3, 0.18 + Math.random() * 0.15, Math.sin(a) * 0.3);
    small.rotation.z = (Math.random() - 0.5) * 0.4;
    g.add(small);
  }
  return g;
}

function buildAshMound() {
  const g = new THREE.Group();
  const count = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < count; i++) {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.3 + Math.random() * 0.18, 0),
      Math.random() < 0.5 ? M_ASH : M_CHARRED_MED
    );
    blob.position.set((Math.random() - 0.5) * 0.7, 0.25 + Math.random() * 0.1, (Math.random() - 0.5) * 0.7);
    g.add(blob);
  }
  // occasional ember poking out
  if (Math.random() < 0.4) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M_EMBER);
    ember.position.set((Math.random() - 0.5) * 0.4, 0.35, (Math.random() - 0.5) * 0.4);
    g.add(ember);
  }
  return g;
}

const LAVA_KINDS = [
  { kind: 'deadTree',     build: buildDeadTree,     weight: 3.5, scale: [0.9, 1.5] },
  { kind: 'charredPine',  build: buildCharredPine,  weight: 3, scale: [0.9, 1.4] },
  { kind: 'lavaRock',     build: buildLavaRock,     weight: 3, scale: [0.85, 1.4] },
  { kind: 'fireCrystal',  build: buildFireCrystal,  weight: 2.5, scale: [0.85, 1.5] },
  { kind: 'ashMound',     build: buildAshMound,     weight: 2, scale: [0.85, 1.3] },
];
const LAVA_TOTAL = LAVA_KINDS.reduce((s, k) => s + k.weight, 0);

function pickLavaKind() {
  let r = Math.random() * LAVA_TOTAL;
  for (const k of LAVA_KINDS) {
    if ((r -= k.weight) <= 0) return k;
  }
  return LAVA_KINDS[0];
}

export function buildLavaProp() {
  const k = pickLavaKind();
  const group = k.build();
  group.rotation.y = Math.random() * Math.PI * 2;
  const s = k.scale[0] + Math.random() * (k.scale[1] - k.scale[0]);
  group.scale.setScalar(s);
  group.userData.kind = k.kind;
  return group;
}

// Lava obstacles
function buildCharredStump() {
  const g = new THREE.Group();
  const r = 0.48 + Math.random() * 0.28;
  const h = 0.6 + Math.random() * 0.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h, 12), M_CHARRED);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  // glowing top — like the core is on fire
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 14), M_LAVA);
  top.rotation.x = -Math.PI / 2;
  top.position.y = h + 0.005;
  g.add(top);
  const innerRing = new THREE.Mesh(new THREE.CircleGeometry(r * 0.5, 14), M_LAVA_BRIGHT);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = h + 0.008;
  g.add(innerRing);
  // ember on top
  if (Math.random() < 0.5) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M_EMBER);
    ember.position.set((Math.random() - 0.5) * r * 0.4, h + 0.1, (Math.random() - 0.5) * r * 0.4);
    g.add(ember);
  }
  g.userData.collision = { w: r * 2, h, d: r * 2 };
  return g;
}

function buildLavaBoulder() {
  const g = new THREE.Group();
  const baseSize = 0.5 + Math.random() * 0.55;
  const big = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M_CHARRED : M_CHARRED_MED
  );
  big.position.y = baseSize * 0.6;
  big.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  big.scale.set(1 + Math.random() * 0.25, 0.85 + Math.random() * 0.25, 1 + Math.random() * 0.25);
  big.castShadow = true;
  g.add(big);
  // glowing core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(baseSize * 0.7, 0), M_LAVA);
  core.position.y = baseSize * 0.6;
  core.scale.set(1.05, 0.65, 1.05);
  g.add(core);
  // sometimes ember on top
  if (Math.random() < 0.5) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(baseSize * 0.18, 8, 6), M_EMBER);
    ember.position.y = baseSize * 1.15;
    g.add(ember);
  }
  g.userData.collision = { w: baseSize * 2.1, h: baseSize * 1.4, d: baseSize * 2.1 };
  return g;
}

export function buildLavaObstacle() {
  return Math.random() < 0.5 ? buildCharredStump() : buildLavaBoulder();
}

// ---------------- MOON BIOME ----------------

const MOON_LIGHT = 0xc4ccd8;
const MOON_MID = 0x98a0ad;
const MOON_DARK = 0x5a6271;
const MOON_DEEP = 0x383f4d;
const ALIEN_CYAN = 0x67e8f9;
const ALIEN_PURPLE = 0xa78bfa;

const M_MOON_LIGHT = new THREE.MeshStandardMaterial({ color: MOON_LIGHT, roughness: 0.92, flatShading: true });
const M_MOON_MID = new THREE.MeshStandardMaterial({ color: MOON_MID, roughness: 0.93, flatShading: true });
const M_MOON_DARK = new THREE.MeshStandardMaterial({ color: MOON_DARK, roughness: 0.95, flatShading: true });
const M_MOON_DEEP = new THREE.MeshStandardMaterial({ color: MOON_DEEP, roughness: 0.95, flatShading: true });
const M_ALIEN_CYAN = new THREE.MeshStandardMaterial({
  color: ALIEN_CYAN, emissive: ALIEN_CYAN, emissiveIntensity: 0.8,
  roughness: 0.3, metalness: 0.1, flatShading: true,
  transparent: true, opacity: 0.85,
});
const M_ALIEN_PURPLE = new THREE.MeshStandardMaterial({
  color: ALIEN_PURPLE, emissive: ALIEN_PURPLE, emissiveIntensity: 0.7,
  roughness: 0.3, flatShading: true,
});

function buildAlienCrystal() {
  const g = new THREE.Group();
  const mat = Math.random() < 0.5 ? M_ALIEN_CYAN : M_ALIEN_PURPLE;
  const tall = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1 + Math.random() * 0.6, 5), mat);
  tall.position.y = 0.55;
  tall.rotation.z = (Math.random() - 0.5) * 0.25;
  g.add(tall);
  // smaller spires around base
  for (let i = 0; i < 4; i++) {
    const small = new THREE.Mesh(
      new THREE.ConeGeometry(0.1 + Math.random() * 0.08, 0.35 + Math.random() * 0.4, 5),
      mat
    );
    const a = (i / 4) * Math.PI * 2 + Math.random() * 0.3;
    small.position.set(Math.cos(a) * 0.32, 0.18 + Math.random() * 0.2, Math.sin(a) * 0.32);
    small.rotation.z = (Math.random() - 0.5) * 0.4;
    small.rotation.x = (Math.random() - 0.5) * 0.4;
    g.add(small);
  }
  return g;
}

function buildMoonRock() {
  const g = new THREE.Group();
  const baseSize = 0.4 + Math.random() * 0.3;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M_MOON_MID : M_MOON_DARK
  );
  rock.position.y = baseSize * 0.55;
  rock.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  rock.scale.y = 0.55 + Math.random() * 0.3;
  g.add(rock);
  if (Math.random() < 0.4) {
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(baseSize * 0.4, 0), M_MOON_LIGHT);
    pebble.position.set(baseSize * 0.7, baseSize * 0.2, 0.1);
    g.add(pebble);
  }
  return g;
}

function buildCraterRing() {
  // a circle of small rocks marking a crater
  const g = new THREE.Group();
  const radius = 0.6 + Math.random() * 0.3;
  const count = 6 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const r = 0.13 + Math.random() * 0.1;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      Math.random() < 0.5 ? M_MOON_MID : M_MOON_DARK
    );
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    rock.position.set(Math.cos(a) * radius, r * 0.55, Math.sin(a) * radius);
    rock.rotation.set(Math.random(), Math.random() * 6, Math.random());
    g.add(rock);
  }
  // dark center (the crater)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.85, 16),
    M_MOON_DEEP
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  g.add(floor);
  return g;
}

function buildLunarShard() {
  // angular spike with faceted shading
  const g = new THREE.Group();
  const tall = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.4 + Math.random() * 0.2, 0),
    M_MOON_LIGHT
  );
  tall.position.y = 0.5;
  tall.scale.y = 1.5;
  tall.rotation.y = Math.random() * Math.PI;
  g.add(tall);
  // base nubs
  for (let i = 0; i < 2; i++) {
    const nub = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), M_MOON_MID);
    nub.position.set((i ? 0.3 : -0.3), 0.1, 0);
    nub.scale.y = 0.6;
    g.add(nub);
  }
  return g;
}

function buildGlowMushroom() {
  // alien-style mushroom: gray stem + glowing cyan or purple cap
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 0.3, 6),
    M_MOON_LIGHT
  );
  stem.position.y = 0.15;
  g.add(stem);
  const capMat = Math.random() < 0.5 ? M_ALIEN_CYAN : M_ALIEN_PURPLE;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    capMat
  );
  cap.position.y = 0.3;
  cap.scale.y = 0.65;
  g.add(cap);
  return g;
}

const MOON_KINDS = [
  { kind: 'alienCrystal',  build: buildAlienCrystal,  weight: 3, scale: [0.85, 1.5] },
  { kind: 'moonRock',      build: buildMoonRock,      weight: 4, scale: [0.85, 1.4] },
  { kind: 'craterRing',    build: buildCraterRing,    weight: 1.5, scale: [0.9, 1.4] },
  { kind: 'lunarShard',    build: buildLunarShard,    weight: 2.5, scale: [0.85, 1.5] },
  { kind: 'glowMushroom',  build: buildGlowMushroom,  weight: 2, scale: [0.85, 1.5] },
];
const MOON_TOTAL = MOON_KINDS.reduce((s, k) => s + k.weight, 0);

function pickMoonKind() {
  let r = Math.random() * MOON_TOTAL;
  for (const k of MOON_KINDS) {
    if ((r -= k.weight) <= 0) return k;
  }
  return MOON_KINDS[0];
}

export function buildMoonProp() {
  const k = pickMoonKind();
  const group = k.build();
  group.rotation.y = Math.random() * Math.PI * 2;
  const s = k.scale[0] + Math.random() * (k.scale[1] - k.scale[0]);
  group.scale.setScalar(s);
  group.userData.kind = k.kind;
  return group;
}

// Moon obstacles — big moon boulder + crater stone cluster
function buildMoonBoulder() {
  const g = new THREE.Group();
  const baseSize = 0.55 + Math.random() * 0.5;
  const big = new THREE.Mesh(
    new THREE.DodecahedronGeometry(baseSize, 0),
    Math.random() < 0.5 ? M_MOON_MID : M_MOON_DARK
  );
  big.position.y = baseSize * 0.6;
  big.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
  big.scale.set(1 + Math.random() * 0.25, 0.85 + Math.random() * 0.25, 1 + Math.random() * 0.25);
  big.castShadow = true;
  g.add(big);
  // crystal accent
  if (Math.random() < 0.5) {
    const crystal = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.4, 5),
      Math.random() < 0.5 ? M_ALIEN_CYAN : M_ALIEN_PURPLE
    );
    crystal.position.set(baseSize * 0.4, baseSize * 1.1, baseSize * 0.2);
    crystal.castShadow = true;
    g.add(crystal);
  } else {
    // little lighter rock cap
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(baseSize * 0.5, 0), M_MOON_LIGHT);
    cap.position.y = baseSize * 1.1;
    cap.scale.y = 0.4;
    g.add(cap);
  }
  g.userData.collision = { w: baseSize * 2.1, h: baseSize * 1.4, d: baseSize * 2.1 };
  return g;
}

function buildCraterStump() {
  // a low crater rim — like a stump-height obstacle with rocks
  const g = new THREE.Group();
  const r = 0.5 + Math.random() * 0.25;
  const h = 0.45 + Math.random() * 0.25;
  // base ring
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), M_MOON_DARK);
  base.position.y = h / 2;
  base.castShadow = true;
  g.add(base);
  // crater interior — darker
  const inside = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 14), M_MOON_DEEP);
  inside.rotation.x = -Math.PI / 2;
  inside.position.y = h + 0.005;
  g.add(inside);
  // rim rocks
  for (let i = 0; i < 4; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), M_MOON_MID);
    const a = (i / 4) * Math.PI * 2;
    rock.position.set(Math.cos(a) * r * 0.95, h + 0.05, Math.sin(a) * r * 0.95);
    rock.rotation.set(Math.random(), Math.random() * 6, Math.random());
    g.add(rock);
  }
  // glowing crystal poking up from center
  if (Math.random() < 0.6) {
    const crystal = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.45, 5),
      Math.random() < 0.5 ? M_ALIEN_CYAN : M_ALIEN_PURPLE
    );
    crystal.position.y = h + 0.25;
    g.add(crystal);
  }
  g.userData.collision = { w: r * 2, h: h + 0.3, d: r * 2 };
  return g;
}

export function buildMoonObstacle() {
  return Math.random() < 0.5 ? buildMoonBoulder() : buildCraterStump();
}

// ---------------- BOSSES ----------------
// One per biome. Larger than normal obstacles — taller (forces tight jump
// timing) and wider (forces sidestep). Mark with userData.boss for HUD cues.

const M_EYE_YELLOW = new THREE.MeshStandardMaterial({
  color: 0xfde047, emissive: 0xfde047, emissiveIntensity: 1.0,
});
const M_EYE_CYAN = new THREE.MeshStandardMaterial({
  color: 0x67e8f9, emissive: 0x67e8f9, emissiveIntensity: 1.0,
});
const M_EYE_WHITE = new THREE.MeshStandardMaterial({
  color: 0xffffff, emissive: 0xfff8cc, emissiveIntensity: 1.5,
});

function buildForestBoss() {
  const g = new THREE.Group();
  // body: 3 stacked stumps
  const heights = [0.55, 0.5, 0.45];
  const radii = [0.85, 0.72, 0.6];
  let y = 0;
  for (let i = 0; i < 3; i++) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(radii[i], radii[i] * 1.06, heights[i], 12),
      M.trunk
    );
    trunk.position.y = y + heights[i] / 2;
    trunk.castShadow = true;
    g.add(trunk);
    y += heights[i];
  }
  // leafy head
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), M.leafDark);
  head.position.y = y + 0.6;
  head.castShadow = true;
  g.add(head);
  // smaller leaf accents
  for (let i = 0; i < 3; i++) {
    const accent = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), M.leaf);
    const a = (i / 3) * Math.PI * 2;
    accent.position.set(Math.cos(a) * 0.55, y + 0.5 + Math.sin(i) * 0.2, Math.sin(a) * 0.55);
    g.add(accent);
  }
  // glowing eyes (camera-facing)
  for (const x of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), M_EYE_YELLOW);
    eye.position.set(x, y + 0.6, 0.6);
    g.add(eye);
  }
  // stub arms sticking out the sides
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.7, 8), M.trunk);
    arm.position.set(s * 0.95, heights[0] + heights[1] / 2, 0);
    arm.rotation.z = s * Math.PI / 2;
    arm.castShadow = true;
    g.add(arm);
  }
  g.userData.collision = { w: 2.6, h: 2.2, d: 1.7 };
  g.userData.boss = true;
  return g;
}

function buildIceBoss() {
  const g = new THREE.Group();
  // 3 stacked snowballs
  const radii = [0.85, 0.7, 0.55];
  let y = 0;
  for (let i = 0; i < 3; i++) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radii[i], 18, 14), M_ICE_SNOW);
    ball.position.y = y + radii[i];
    ball.castShadow = true;
    g.add(ball);
    y += radii[i] * 1.8;
  }
  // glowing icy eyes
  for (const x of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M_EYE_CYAN);
    eye.position.set(x, y - radii[2] * 0.5, radii[2] * 0.8);
    g.add(eye);
  }
  // icicle horns
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 6), M_ICE_BLUE);
    horn.position.set(s * 0.28, y + 0.05, 0);
    horn.rotation.z = s * 0.18;
    g.add(horn);
  }
  // icicle teeth
  for (let i = 0; i < 3; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), M_ICE_BLUE);
    tooth.position.set((i - 1) * 0.12, y - radii[2] * 0.95, radii[2] * 0.78);
    tooth.rotation.x = Math.PI;
    g.add(tooth);
  }
  // icicle arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 6), M_ICE_BLUE);
    arm.position.set(s * 0.95, radii[0] * 1.6, 0);
    arm.rotation.z = -s * Math.PI / 2;
    arm.castShadow = true;
    g.add(arm);
  }
  g.userData.collision = { w: 2.4, h: 2.5, d: 1.7 };
  g.userData.boss = true;
  return g;
}

function buildLavaBoss() {
  const g = new THREE.Group();
  // glowing magma core (visible through cracked shell)
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), M_LAVA_BRIGHT);
  core.position.y = 1.0;
  g.add(core);
  // charred outer body
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), M_CHARRED);
  body.position.y = 1.0;
  body.castShadow = true;
  g.add(body);
  // head
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), M_CHARRED);
  head.position.y = 2.0;
  head.castShadow = true;
  g.add(head);
  // glowing inner eye (single cyclops-style)
  const eyeCore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), M_LAVA_BRIGHT);
  eyeCore.position.set(0, 2.0, 0.45);
  g.add(eyeCore);
  // small eye highlights
  for (const x of [-0.12, 0.12]) {
    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M_EYE_WHITE);
    sparkle.position.set(x, 2.05, 0.55);
    g.add(sparkle);
  }
  // ember crown
  for (let i = 0; i < 5; i++) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M_EMBER);
    const a = (i / 5) * Math.PI * 2;
    ember.position.set(Math.cos(a) * 0.5, 2.5 + Math.random() * 0.15, Math.sin(a) * 0.5);
    g.add(ember);
  }
  // arms with glowing knuckles
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 6, 8), M_CHARRED);
    arm.position.set(s * 1.0, 1.0, 0);
    arm.rotation.z = s * Math.PI / 2.5;
    arm.castShadow = true;
    g.add(arm);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), M_LAVA);
    fist.position.set(s * 1.35, 0.55, 0);
    g.add(fist);
  }
  g.userData.collision = { w: 2.5, h: 2.5, d: 1.8 };
  g.userData.boss = true;
  return g;
}

function buildMoonBoss() {
  const g = new THREE.Group();
  // central monolith — tall alien crystal
  const central = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), M_ALIEN_PURPLE);
  central.position.y = 1.5;
  central.scale.y = 2.6;
  central.castShadow = true;
  g.add(central);
  // satellite crystals around base
  for (let i = 0; i < 4; i++) {
    const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), M_ALIEN_CYAN);
    sat.scale.y = 2;
    const a = (i / 4) * Math.PI * 2;
    sat.position.set(Math.cos(a) * 0.85, 0.85, Math.sin(a) * 0.85);
    sat.rotation.y = Math.random() * Math.PI;
    sat.castShadow = true;
    g.add(sat);
  }
  // glowing pulsing core inside
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0e7ff, emissiveIntensity: 2.0,
    })
  );
  core.position.y = 1.5;
  g.add(core);
  // upper accent crystal
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), M_ALIEN_PURPLE);
  cap.position.y = 3.0;
  cap.scale.y = 1.3;
  g.add(cap);
  g.userData.collision = { w: 2.4, h: 2.6, d: 1.9 };
  g.userData.boss = true;
  return g;
}

export function buildBiomeBoss(biomeId) {
  switch (biomeId) {
    case 'ice':  return buildIceBoss();
    case 'lava': return buildLavaBoss();
    case 'moon': return buildMoonBoss();
    default:     return buildForestBoss();
  }
}

// Biome color palette — used by main.js to lerp the world.
export const BIOMES = {
  forest: {
    sky:    0xa6d8e0,
    fog:    0xa6d8e0,
    fogNear: 35,
    fogFar:  95,
    grass:  0x4a8f3e,
    grassDark: 0x3d7a32,
    path:   0x7d5a3a,
    pathDark: 0x644731,
    hemiSky: 0xfff3d4,
    hemiGround: 0x3a5d3a,
    sunColor: 0xfff1d0,
  },
  ice: {
    sky:    0xd8eaf2,
    fog:    0xc6dfe9,
    fogNear: 22,
    fogFar:  72,
    grass:  0xe8f2f8,
    grassDark: 0xc8dce8,
    path:   0xb6cdd9,
    pathDark: 0x90b0c1,
    hemiSky: 0xe6f0ff,
    hemiGround: 0xa5b9c9,
    sunColor: 0xf0f5ff,
  },
  lava: {
    sky:    0x4a1a14,
    fog:    0x2a1010,
    fogNear: 18,
    fogFar:  60,
    grass:  0x2a1a14,
    grassDark: 0x1a0f0a,
    path:   0xc94a1a,
    pathDark: 0x6e2510,
    hemiSky: 0xffaa66,
    hemiGround: 0x501818,
    sunColor: 0xff7a3a,
  },
  moon: {
    sky:    0x0c1224,
    fog:    0x1a223a,
    fogNear: 22,
    fogFar:  82,
    grass:  0xa6aebb,
    grassDark: 0x848d9c,
    path:   0xbac2cf,
    pathDark: 0x8a93a2,
    hemiSky: 0x5b6c8a,
    hemiGround: 0x424a58,
    sunColor: 0xd0deff,
  },
};

