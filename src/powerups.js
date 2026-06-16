import * as THREE from 'three';

// Three flavors: pick up on the track to activate.
//   shield  — protects from the next collision
//   boost   — 6s of +50% run speed
//   slowmo  — 5s of −40% run speed (lets you weave through tight gaps)

// 3 base power-ups available in every biome, plus a biome-specific one
// that has a 30% chance of being chosen when a power-up spawns.
export const BASE_POWERUPS = ['shield', 'boost', 'slowmo'];
export const BIOME_POWERUP = {
  forest: 'honey',     // magnet — pulls nearby body parts toward you
  ice:    'frost',     // auto-jumps over short obstacles
  lava:   'magma',     // invincibility — plough through obstacles
  moon:   'moonjump',  // bigger jump + lower gravity
};
export const POWERUP_TYPES = [
  ...BASE_POWERUPS,
  ...Object.values(BIOME_POWERUP),
];

export const POWERUP_COLORS = {
  shield: 0x06b6d4,  // cyan
  boost:  0xfb923c,  // orange
  slowmo: 0xa78bfa,  // purple
  honey:    0xfacc15,  // honey yellow
  frost:    0x60a5fa,  // ice blue
  magma:    0xef4444,  // lava red
  moonjump: 0xe0e7ff,  // moon silver
};

export const POWERUP_LABELS = {
  shield: '🛡️ Skjold',
  boost:  '⚡ Fart',
  slowmo: '🐢 Slow-mo',
  honey:    '🍯 Honning',
  frost:    '❄️ Frost',
  magma:    '🌋 Magma',
  moonjump: '🌙 Månehop',
};

export const POWERUP_DURATION = {
  shield: Infinity, // until consumed by a collision
  boost:  6,
  slowmo: 5,
  honey:    10,
  frost:    8,
  magma:    5,
  moonjump: 8,
};

export const SPEED_MULTIPLIER = {
  boost:  1.5,
  slowmo: 0.55,
};

// Returns one power-up id, biased toward the active biome's specialty.
export function pickPowerupTypeForBiome(biomeId) {
  const special = BIOME_POWERUP[biomeId];
  if (special && Math.random() < 0.3) return special;
  return BASE_POWERUPS[Math.floor(Math.random() * BASE_POWERUPS.length)];
}

function makeHalo(color) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 16, 12),
    new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.22, side: THREE.BackSide,
    })
  );
}

function buildShield() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.shield;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.1,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 12, 24), mat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mat);
  g.add(orb);
  g.add(makeHalo(color));
  return g;
}

function buildBoost() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.boost;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.85, roughness: 0.4,
  });
  // forward-pointing arrow (cone) toward the player
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 8), mat);
  tip.rotation.x = Math.PI / 2; // point along +Z toward camera
  g.add(tip);
  // little fins
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 6), mat);
    fin.position.set(0.22 * s, 0, 0.1);
    fin.rotation.set(Math.PI / 2, 0, s * 0.55);
    g.add(fin);
  }
  g.add(makeHalo(color));
  return g;
}

function buildSlowmo() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.slowmo;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.75, roughness: 0.4,
  });
  // hourglass — two cones tip-to-tip
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 8), mat);
  top.position.y = 0.16;
  g.add(top);
  const bot = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 8), mat);
  bot.position.y = -0.16;
  bot.rotation.x = Math.PI;
  g.add(bot);
  g.add(makeHalo(color));
  return g;
}

function buildHoney() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.honey;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.7, roughness: 0.4,
  });
  // honeycomb hexagonal prism
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 6), mat);
  hex.rotation.x = Math.PI / 2;
  g.add(hex);
  // inner bright honeydrop
  const drop = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfde047, emissive: 0xfde047, emissiveIntensity: 0.9, roughness: 0.4,
    })
  );
  g.add(drop);
  g.add(makeHalo(color));
  return g;
}

function buildFrost() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.frost;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.8, roughness: 0.3,
  });
  // snowflake arms
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), mat);
    arm.rotation.y = (i / 6) * Math.PI;
    g.add(arm);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mat);
  g.add(center);
  g.add(makeHalo(color));
  return g;
}

function buildMagma() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.magma;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.85, roughness: 0.4, flatShading: true,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c, emissive: 0xfb923c, emissiveIntensity: 0.9, roughness: 0.4,
  });
  // main flame
  const tall = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), mat);
  tall.position.y = 0.05;
  g.add(tall);
  // small surrounding flames
  for (let i = 0; i < 4; i++) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 5), flameMat);
    const a = (i / 4) * Math.PI * 2;
    flame.position.set(Math.cos(a) * 0.2, -0.08, Math.sin(a) * 0.2);
    flame.rotation.z = (Math.random() - 0.5) * 0.3;
    g.add(flame);
  }
  g.add(makeHalo(color));
  return g;
}

function buildMoonjump() {
  const g = new THREE.Group();
  const color = POWERUP_COLORS.moonjump;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.2,
  });
  // small moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), mat);
  g.add(moon);
  // craters
  const craterMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b3, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const crater = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), craterMat);
    const a = Math.random() * Math.PI * 2;
    const b = (Math.random() - 0.5) * Math.PI * 0.8;
    crater.position.set(
      Math.cos(a) * Math.cos(b) * 0.23,
      Math.sin(b) * 0.23,
      Math.sin(a) * Math.cos(b) * 0.23
    );
    g.add(crater);
  }
  // orbit ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.03, 8, 24),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.add(makeHalo(color));
  return g;
}

const BUILDERS = {
  shield: buildShield,
  boost:  buildBoost,
  slowmo: buildSlowmo,
  honey:  buildHoney,
  frost:  buildFrost,
  magma:  buildMagma,
  moonjump: buildMoonjump,
};

export function createPowerup(type, x, z) {
  const mesh = BUILDERS[type]();
  mesh.position.set(x, 1.1, z);
  return {
    mesh, type,
    radius: 0.55,
    spinPhase: Math.random() * Math.PI * 2,
  };
}

export function pickRandomPowerupType() {
  return POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
}

export function tickPowerup(pu, t, dt, speed) {
  pu.mesh.position.z += speed * dt;
  pu.mesh.rotation.y += dt * 2.5;
  pu.mesh.position.y = 1.1 + Math.sin(t * 3 + pu.spinPhase) * 0.15;
}

// Visual aura around the player when a power-up is active.
// Returns an object with sphere meshes the main loop can show/hide.
export function buildPlayerAura() {
  const group = new THREE.Group();

  // Shield: cyan double-sphere
  const shieldOuter = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 24, 18),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.shield, transparent: true, opacity: 0.25, side: THREE.BackSide,
    })
  );
  shieldOuter.position.y = 1.0;
  shieldOuter.visible = false;
  group.add(shieldOuter);
  const shieldInner = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 18),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.shield, transparent: true, opacity: 0.12, wireframe: true,
    })
  );
  shieldInner.position.y = 1.0;
  shieldInner.visible = false;
  group.add(shieldInner);

  // Boost: orange ring trailing
  const boostRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.08, 10, 20),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.boost, transparent: true, opacity: 0.7,
    })
  );
  boostRing.position.y = 0.4;
  boostRing.rotation.x = Math.PI / 2;
  boostRing.visible = false;
  group.add(boostRing);

  // Slowmo: purple ring above
  const slowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.05, 10, 20),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.slowmo, transparent: true, opacity: 0.6,
    })
  );
  slowRing.position.y = 1.7;
  slowRing.rotation.x = Math.PI / 2;
  slowRing.visible = false;
  group.add(slowRing);

  // Honey: warm yellow halo around player
  const honeyHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 20, 14),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.honey, transparent: true, opacity: 0.18, side: THREE.BackSide,
    })
  );
  honeyHalo.position.y = 1.0;
  honeyHalo.visible = false;
  group.add(honeyHalo);

  // Frost: pale blue ring at feet
  const frostRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.06, 10, 20),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.frost, transparent: true, opacity: 0.75,
    })
  );
  frostRing.position.y = 0.05;
  frostRing.rotation.x = Math.PI / 2;
  frostRing.visible = false;
  group.add(frostRing);

  // Magma: red aura with flicker
  const magmaGlow = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 22, 16),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.magma, transparent: true, opacity: 0.3, side: THREE.BackSide,
    })
  );
  magmaGlow.position.y = 1.0;
  magmaGlow.visible = false;
  group.add(magmaGlow);

  // Moonjump: white ring above head
  const moonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.045, 10, 22),
    new THREE.MeshBasicMaterial({
      color: POWERUP_COLORS.moonjump, transparent: true, opacity: 0.8,
    })
  );
  moonRing.position.y = 2.2;
  moonRing.rotation.x = Math.PI / 2;
  moonRing.visible = false;
  group.add(moonRing);

  return {
    group,
    shieldOuter, shieldInner, boostRing, slowRing,
    honeyHalo, frostRing, magmaGlow, moonRing,
  };
}
