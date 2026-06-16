import * as THREE from 'three';
import {
  CRITTERS, PARTS, PART_LABELS_DA,
  getCritter, loadProgress, saveProgress,
  isUnlocked, partsCollected, collectPart, pickRandomMissing,
} from './critters.js';
import { buildCharacter, tickPlaceholder } from './character.js';
import { createPart, tickPart } from './parts.js';
import {
  createPowerup, tickPowerup, pickPowerupTypeForBiome, buildPlayerAura,
  POWERUP_LABELS, POWERUP_DURATION, SPEED_MULTIPLIER, POWERUP_COLORS,
  BIOME_POWERUP,
} from './powerups.js';
import {
  unlockAudio, isMuted, toggleMute,
  sfxJump, sfxPickupPart, sfxPowerup, sfxUnlock, sfxCrash, sfxShieldBreak,
  setBiomeMusic, stopMusic,
} from './audio.js';
import {
  buildForestProp, buildForestObstacle,
  buildIceProp, buildIceObstacle,
  buildLavaProp, buildLavaObstacle,
  buildMoonProp, buildMoonObstacle,
  buildBiomeBoss,
  BIOMES,
} from './forest.js';
import { generateAllAvatars } from './avatar.js';

// ---------- constants ----------
const LANE_WIDTH = 6;
const GROUND_LENGTH = 200;
const SIDE_SPEED = 9;
const GRAVITY = -55;
const JUMP_VELOCITY = 18;
const SPAWN_AHEAD = 80;
const DESPAWN_BEHIND = 20;
const PART_SPAWN_CHANCE = 0.55;
const POWERUP_SPAWN_CHANCE = 0.18;
const BOSS_MIN_DISTANCE = 200;       // first boss can't appear earlier
const BOSS_COOLDOWN = 240;            // distance between bosses
const BOSS_SPAWN_CHANCE = 0.16;       // chance per obstacle slot, once eligible
const ICE_BIOME_DISTANCE = 1000;
const LAVA_BIOME_DISTANCE = 2000;
const MOON_BIOME_DISTANCE = 3000;
const BIOME_LERP_RATE = 0.6;  // 1/seconds — full transition ~1.7s

// Progressive difficulty — ramps over distance
const SPEED_BASE = 14;
const SPEED_MAX = 26;
const SPEED_RAMP_DISTANCE = 2500;
const GAP_MIN_BASE = 12;
const GAP_MIN_MIN = 5.5;
const GAP_MAX_BASE = 22;
const GAP_MAX_MIN = 11;
const GAP_RAMP_DISTANCE = 2200;

function currentSpeed() {
  const t = Math.min(1, distance / SPEED_RAMP_DISTANCE);
  const base = SPEED_BASE + (SPEED_MAX - SPEED_BASE) * t;
  return base * powerSpeedMultiplier();
}
function nextObstacleGap() {
  const t = Math.min(1, distance / GAP_RAMP_DISTANCE);
  const min = GAP_MIN_BASE + (GAP_MIN_MIN - GAP_MIN_BASE) * t;
  const max = GAP_MAX_BASE + (GAP_MAX_MIN - GAP_MAX_BASE) * t;
  return min + Math.random() * (max - min);
}

// ---------- scene ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BIOMES.forest.sky);
scene.fog = new THREE.Fog(BIOMES.forest.fog, BIOMES.forest.fogNear, BIOMES.forest.fogFar);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
camera.position.set(0, 5, 9);
camera.lookAt(0, 1.5, 0);

const hemi = new THREE.HemisphereLight(BIOMES.forest.hemiSky, BIOMES.forest.hemiGround, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(BIOMES.forest.sunColor, 1.05);
sun.position.set(10, 18, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
scene.add(sun);

// ---------- ground (two tiled strips for endless effect) ----------
const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a8f3e, roughness: 0.95 });
const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x3d7a32, roughness: 0.95 });
const pathMat = new THREE.MeshStandardMaterial({ color: 0x7d5a3a, roughness: 0.95 });
const pathDarkMat = new THREE.MeshStandardMaterial({ color: 0x644731, roughness: 0.95 });
const groundGroup = new THREE.Group();
scene.add(groundGroup);

function makeGroundStrip() {
  const g = new THREE.Group();
  // wide grass base
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(LANE_WIDTH * 6, GROUND_LENGTH), grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  g.add(grass);
  // dirt path down the middle
  const path = new THREE.Mesh(new THREE.PlaneGeometry(LANE_WIDTH + 0.4, GROUND_LENGTH), pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  path.receiveShadow = true;
  g.add(path);
  // scattered darker grass patches + darker dirt spots for motion sense
  for (let i = -GROUND_LENGTH / 2; i < GROUND_LENGTH / 2; i += 6) {
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(0.6 + Math.random() * 0.5, 6),
      Math.random() < 0.5 ? grassDarkMat : pathDarkMat
    );
    patch.rotation.x = -Math.PI / 2;
    const onPath = Math.random() < 0.5;
    const x = onPath
      ? (Math.random() - 0.5) * (LANE_WIDTH - 0.5)
      : (Math.random() < 0.5 ? -1 : 1) * (LANE_WIDTH / 2 + 1 + Math.random() * 4);
    patch.position.set(x, onPath ? 0.012 : 0.011, i + Math.random() * 4);
    patch.material = onPath ? pathDarkMat : grassDarkMat;
    patch.receiveShadow = true;
    g.add(patch);
  }
  return g;
}
const strips = [makeGroundStrip(), makeGroundStrip()];
strips[0].position.z = 0;
strips[1].position.z = -GROUND_LENGTH;
strips.forEach((s) => groundGroup.add(s));

// ---------- player ----------
const player = {
  group: new THREE.Group(),
  inner: null,        // current character group (swapped on critter change)
  velocityY: 0,
  onGround: true,
  mixer: null,
  actions: {},
  current: null,
  isPlaceholder: false,
  radius: 0.6,
  height: 1.8,
};
scene.add(player.group);

function crossfadeTo(action, duration = 0.25) {
  if (!action || action === player.current) return;
  action.reset().fadeIn(duration).play();
  if (player.current) player.current.fadeOut(duration);
  player.current = action;
}

async function setCharacter(critterId) {
  const critter = getCritter(critterId);
  if (!critter) return;
  // tear down old
  if (player.inner) player.group.remove(player.inner);
  if (aura.group.parent) aura.group.parent.remove(aura.group);
  player.mixer = null;
  player.actions = {};
  player.current = null;

  const built = await buildCharacter(critter);
  player.inner = built.group;
  player.mixer = built.mixer;
  player.actions = built.actions;
  player.isPlaceholder = built.isPlaceholder;
  player.group.add(player.inner);
  player.group.add(aura.group);
  updateAuraVisibility();

  // start in idle/walk pose; switch to run when game starts
  crossfadeTo(player.actions.idle || player.actions.run);
}

// ---------- biome (forest -> ice at 1000m) ----------
let activeBiomeId = 'forest';      // which biome new props spawn as
let targetBiomeId = 'forest';      // which biome we're lerping color toward

// live color objects we lerp every tick toward the target biome
const liveColors = {
  sky:       new THREE.Color(BIOMES.forest.sky),
  fog:       new THREE.Color(BIOMES.forest.fog),
  grass:     new THREE.Color(BIOMES.forest.grass),
  grassDark: new THREE.Color(BIOMES.forest.grassDark),
  path:      new THREE.Color(BIOMES.forest.path),
  pathDark:  new THREE.Color(BIOMES.forest.pathDark),
  hemiSky:   new THREE.Color(BIOMES.forest.hemiSky),
  hemiGround:new THREE.Color(BIOMES.forest.hemiGround),
  sunColor:  new THREE.Color(BIOMES.forest.sunColor),
};
let liveFogNear = BIOMES.forest.fogNear;
let liveFogFar  = BIOMES.forest.fogFar;

function updateBiomeColors(dt) {
  const t = Math.min(1, BIOME_LERP_RATE * dt);
  const target = BIOMES[targetBiomeId];
  const tmp = new THREE.Color();

  liveColors.sky.lerp(tmp.set(target.sky), t);
  liveColors.fog.lerp(tmp.set(target.fog), t);
  liveColors.grass.lerp(tmp.set(target.grass), t);
  liveColors.grassDark.lerp(tmp.set(target.grassDark), t);
  liveColors.path.lerp(tmp.set(target.path), t);
  liveColors.pathDark.lerp(tmp.set(target.pathDark), t);
  liveColors.hemiSky.lerp(tmp.set(target.hemiSky), t);
  liveColors.hemiGround.lerp(tmp.set(target.hemiGround), t);
  liveColors.sunColor.lerp(tmp.set(target.sunColor), t);
  liveFogNear = THREE.MathUtils.lerp(liveFogNear, target.fogNear, t);
  liveFogFar  = THREE.MathUtils.lerp(liveFogFar,  target.fogFar,  t);

  scene.background.copy(liveColors.sky);
  scene.fog.color.copy(liveColors.fog);
  scene.fog.near = liveFogNear;
  scene.fog.far  = liveFogFar;
  grassMat.color.copy(liveColors.grass);
  grassDarkMat.color.copy(liveColors.grassDark);
  pathMat.color.copy(liveColors.path);
  pathDarkMat.color.copy(liveColors.pathDark);
  hemi.color.copy(liveColors.hemiSky);
  hemi.groundColor.copy(liveColors.hemiGround);
  sun.color.copy(liveColors.sunColor);
}

// ---------- progress ----------
const progress = loadProgress();

// ---------- forest props (trees, bushes, rocks, flowers) ----------
const FOREST_SIDE_MIN = LANE_WIDTH / 2 + 1.0;   // just past the path edge
const FOREST_SIDE_MAX = LANE_WIDTH * 2.8;       // out toward the fog
const FOREST_AHEAD = 100;
const FOREST_DESPAWN = 12;
const forestProps = [];

function placeForestProp(prop, z) {
  const side = Math.random() < 0.5 ? -1 : 1;
  const x = side * (FOREST_SIDE_MIN + Math.random() * (FOREST_SIDE_MAX - FOREST_SIDE_MIN));
  // flowers / mushrooms / small bushes can be closer to the path
  if (prop.userData.kind === 'flower' || prop.userData.kind === 'mushroom') {
    prop.position.set(side * (FOREST_SIDE_MIN - 0.4 + Math.random() * 2.5), 0, z);
  } else {
    prop.position.set(x, 0, z);
  }
}

function spawnForestProp(z) {
  let prop;
  if (activeBiomeId === 'moon') prop = buildMoonProp();
  else if (activeBiomeId === 'lava') prop = buildLavaProp();
  else if (activeBiomeId === 'ice') prop = buildIceProp();
  else prop = buildForestProp();
  placeForestProp(prop, z);
  scene.add(prop);
  forestProps.push(prop);
}

function initForest() {
  let z = 10;
  while (z > -FOREST_AHEAD - 30) {
    spawnForestProp(z);
    z -= 1.4 + Math.random() * 1.8;
  }
}

// ---------- obstacles + parts + power-ups ----------
const obstacles = [];
const parts = [];
const powerups = [];

// Active power-up state.
// shield is a flag (consumed on hit). All others have an expiry timestamp.
const TIMED_POWERUPS = ['boost', 'slowmo', 'honey', 'frost', 'magma', 'moonjump'];
const power = {
  shield: false,
  expiries: Object.fromEntries(TIMED_POWERUPS.map((t) => [t, 0])),
};

function isPowerActive(type) {
  if (type === 'shield') return power.shield;
  return power.expiries[type] > totalT;
}

function powerSpeedMultiplier() {
  // boost and slowmo cancel each other; otherwise apply whichever is active
  if (isPowerActive('boost') && !isPowerActive('slowmo')) return SPEED_MULTIPLIER.boost;
  if (isPowerActive('slowmo') && !isPowerActive('boost')) return SPEED_MULTIPLIER.slowmo;
  return 1;
}

// Moon-jump bends physics while active.
function currentJumpVelocity() { return JUMP_VELOCITY * (isPowerActive('moonjump') ? 1.55 : 1); }
function currentGravity()      { return GRAVITY      * (isPowerActive('moonjump') ? 0.5  : 1); }

// Player aura visuals (shield bubble, boost ring, slowmo ring) — attached once
// to the player group so they follow the character.
const aura = buildPlayerAura();
// We'll add aura.group to player.group after setCharacter completes (see boot).

function spawnObstacle(z) {
  // Boss spawn: rare, centered, with a "look out!" toast
  const bossEligible =
    distance >= BOSS_MIN_DISTANCE &&
    distance - lastBossDistance >= BOSS_COOLDOWN;
  const isBoss = bossEligible && Math.random() < BOSS_SPAWN_CHANCE;

  let prop;
  if (isBoss) {
    prop = buildBiomeBoss(activeBiomeId);
    lastBossDistance = distance;
    showToast('👹 <strong>Boss!</strong>', false);
    sfxShieldBreak(); // a quick alert tone
  } else if (activeBiomeId === 'moon') prop = buildMoonObstacle();
  else if (activeBiomeId === 'lava') prop = buildLavaObstacle();
  else if (activeBiomeId === 'ice') prop = buildIceObstacle();
  else prop = buildForestObstacle();

  const { w, h, d } = prop.userData.collision;
  // bosses sit centred; normal obstacles randomise across the lane
  const x = isBoss ? 0 : (Math.random() - 0.5) * (LANE_WIDTH - w);
  prop.position.set(x, 0, z);
  prop.rotation.y = isBoss ? 0 : Math.random() * Math.PI * 2;
  scene.add(prop);
  obstacles.push({ mesh: prop, w, h, d, boss: !!prop.userData.boss });
}

function trySpawnPart(z) {
  const missing = pickRandomMissing(progress);
  if (!missing) return;
  const x = (Math.random() - 0.5) * (LANE_WIDTH - 1.2);
  const part = createPart(missing.critterId, missing.partId, x, z);
  scene.add(part.mesh);
  parts.push(part);
}

function spawnPowerup(z) {
  const type = pickPowerupTypeForBiome(activeBiomeId);
  const x = (Math.random() - 0.5) * (LANE_WIDTH - 1.2);
  const pu = createPowerup(type, x, z);
  scene.add(pu.mesh);
  powerups.push(pu);
}

function activatePowerup(type) {
  if (type === 'shield') {
    power.shield = true;
  } else {
    power.expiries[type] = totalT + POWERUP_DURATION[type];
    // boost and slowmo cancel each other out
    if (type === 'boost') power.expiries.slowmo = 0;
    if (type === 'slowmo') power.expiries.boost = 0;
  }
  updateAuraVisibility();
  renderPowerHud();
  sfxPowerup();
  showToast(`${POWERUP_LABELS[type]} aktiv!`);
}

function updateAuraVisibility() {
  aura.shieldOuter.visible = power.shield;
  aura.shieldInner.visible = power.shield;
  aura.boostRing.visible = isPowerActive('boost');
  aura.slowRing.visible  = isPowerActive('slowmo');
  aura.honeyHalo.visible = isPowerActive('honey');
  aura.frostRing.visible = isPowerActive('frost');
  aura.magmaGlow.visible = isPowerActive('magma');
  aura.moonRing.visible  = isPowerActive('moonjump');
}

// ---------- input ----------
const keys = { left: false, right: false };

function jump() {
  if (!running) return;
  if (player.onGround) {
    player.velocityY = currentJumpVelocity();
    player.onGround = false;
    if (player.actions.jump) crossfadeTo(player.actions.jump, 0.1);
    sfxJump();
  }
}
window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (!running && !gameOver) startRun();
    else jump();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    keys.left = true;
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    keys.right = true;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});
canvas.addEventListener('pointerdown', () => {
  unlockAudio();
  if (!running && !gameOver) startRun();
  else jump();
});

// ---------- game state ----------
let running = false;
let gameOver = false;
let distance = 0;
let lastBossDistance = -Infinity;
let best = Number(localStorage.getItem('runner.best') || 0);

const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const pickerEl = document.getElementById('picker');
const toastEl = document.getElementById('toast');
const powerHudEl = document.getElementById('power-hud');
const muteBtn = document.getElementById('mute');
const critterOverlay = document.getElementById('critter-overlay');
const selectedCritterBtn = document.getElementById('selected-critter');
const critterCloseBtn = document.getElementById('critter-close');

function renderSelectedCritter() {
  if (!selectedCritterBtn) return;
  const critter = getCritter(progress.selected);
  if (!critter) return;
  const colorHex = '#' + critter.color.toString(16).padStart(6, '0');
  const slot = selectedCritterBtn.querySelector('.avatar-slot');
  const nameEl = selectedCritterBtn.querySelector('.name');
  if (critter.avatarUrl) {
    slot.innerHTML = `<img src="${critter.avatarUrl}" alt="${critter.name}">`;
    slot.style.background = `${colorHex}22`;
  } else {
    slot.innerHTML = `<span class="swatch-big" style="background:${colorHex}"></span>`;
    slot.style.background = 'rgba(255,255,255,.15)';
  }
  if (nameEl) nameEl.textContent = critter.name;
  selectedCritterBtn.style.borderColor = `${colorHex}aa`;
}

function openCritterPicker() {
  critterOverlay.classList.add('visible');
}
function closeCritterPicker() {
  critterOverlay.classList.remove('visible');
}

if (selectedCritterBtn) {
  selectedCritterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockAudio();
    openCritterPicker();
  });
}
if (critterCloseBtn) {
  critterCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeCritterPicker();
  });
}
if (critterOverlay) {
  // click backdrop closes
  critterOverlay.addEventListener('click', (e) => {
    if (e.target === critterOverlay) closeCritterPicker();
  });
}

function renderPowerHud() {
  if (!powerHudEl) return;
  const items = [];
  if (power.shield) items.push({ type: 'shield', remaining: null });
  for (const type of TIMED_POWERUPS) {
    if (power.expiries[type] > totalT) {
      items.push({ type, remaining: power.expiries[type] - totalT });
    }
  }
  powerHudEl.innerHTML = items.map(({ type, remaining }) => {
    const colorHex = '#' + POWERUP_COLORS[type].toString(16).padStart(6, '0');
    const tail = remaining == null ? '' : `<span class="time">${Math.ceil(remaining)}s</span>`;
    return `<span class="pu" style="border-color:${colorHex}">${POWERUP_LABELS[type]}${tail}</span>`;
  }).join('');
}

bestEl.textContent = `Bedst: ${Math.floor(best)} m`;

function startRun() {
  for (const o of obstacles) scene.remove(o.mesh);
  obstacles.length = 0;
  for (const p of parts) scene.remove(p.mesh);
  parts.length = 0;
  for (const p of powerups) scene.remove(p.mesh);
  powerups.length = 0;
  power.shield = false;
  for (const t of TIMED_POWERUPS) power.expiries[t] = 0;
  updateAuraVisibility();
  renderPowerHud();
  distance = 0;
  lastBossDistance = -Infinity;
  player.group.position.set(0, 0, 0);
  player.group.rotation.z = 0;
  player.velocityY = 0;
  player.onGround = true;
  keys.left = false;
  keys.right = false;
  // reset biome — every run starts in the forest
  activeBiomeId = 'forest';
  targetBiomeId = 'forest';
  document.body.dataset.biome = 'forest';
  running = true;
  gameOver = false;
  overlay.classList.remove('visible');
  overlay.classList.remove('game-over');
  if (player.actions.run) crossfadeTo(player.actions.run);
  setBiomeMusic('forest');
}

function endRun() {
  running = false;
  gameOver = true;
  sfxCrash();
  stopMusic();
  if (distance > best) {
    best = distance;
    localStorage.setItem('runner.best', String(Math.floor(best)));
  }
  bestEl.textContent = `Bedst: ${Math.floor(best)} m`;
  overlayTitle.textContent = 'Du døde 💥';
  overlayDesc.innerHTML = `${Math.floor(distance)} meter.<br/>Tryk for at prøve igen.`;
  startBtn.textContent = 'Prøv igen';
  renderPicker();
  overlay.classList.add('visible');
  overlay.classList.add('game-over');
  if (player.actions.idle) crossfadeTo(player.actions.idle);
}

startBtn.addEventListener('click', startRun);

// ---------- character picker UI ----------
function renderPicker() {
  pickerEl.innerHTML = '';
  for (const c of CRITTERS) {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.dataset.id = c.id;
    const unlocked = isUnlocked(progress, c.id);
    const selected = progress.selected === c.id;
    if (selected) tile.classList.add('selected');
    if (!unlocked) tile.classList.add('locked');

    const colorHex = '#' + c.color.toString(16).padStart(6, '0');
    const avatar = c.avatarUrl
      ? `<img class="avatar" src="${c.avatarUrl}" alt="${c.name}" style="background:${colorHex}33" />`
      : `<span class="swatch" style="background:${colorHex}"></span>`;
    const name = unlocked ? c.name : '???';
    const progressText = unlocked
      ? '<span class="status">Klar</span>'
      : `<span class="status">${partsCollected(progress, c.id)}/${PARTS.length}</span>`;
    tile.innerHTML = `${avatar}<span class="name">${name}</span>${progressText}`;

    tile.disabled = !unlocked;
    tile.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!unlocked) return;
      progress.selected = c.id;
      saveProgress(progress);
      setCharacter(c.id);
      renderPicker();
      renderSelectedCritter();
      closeCritterPicker();
    });
    pickerEl.appendChild(tile);
  }
}

// ---------- toast ----------
let toastTimer = null;
function showToast(html, big = false) {
  toastEl.innerHTML = html;
  toastEl.classList.toggle('big', big);
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), big ? 2500 : 1400);
}

// ---------- loop ----------
const clock = new THREE.Clock();
let totalT = 0;
let hudCooldown = 0;
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  totalT += dt;

  if (running) {
    const prevDistance = distance;
    const speed = currentSpeed();
    distance += speed * dt;
    scoreEl.textContent = `${Math.floor(distance)} m`;

    // biome switches by distance
    if (prevDistance < ICE_BIOME_DISTANCE && distance >= ICE_BIOME_DISTANCE) {
      activeBiomeId = 'ice';
      targetBiomeId = 'ice';
      document.body.dataset.biome = 'ice';
      showToast('❄️ <strong>Islandet!</strong>', true);
      setBiomeMusic('ice');
    }
    if (prevDistance < LAVA_BIOME_DISTANCE && distance >= LAVA_BIOME_DISTANCE) {
      activeBiomeId = 'lava';
      targetBiomeId = 'lava';
      document.body.dataset.biome = 'lava';
      showToast('🔥 <strong>Lavaland!</strong>', true);
      setBiomeMusic('lava');
    }
    if (prevDistance < MOON_BIOME_DISTANCE && distance >= MOON_BIOME_DISTANCE) {
      activeBiomeId = 'moon';
      targetBiomeId = 'moon';
      document.body.dataset.biome = 'moon';
      showToast('🌙 <strong>Måneoverfladen!</strong>', true);
      setBiomeMusic('moon');
    }

    for (const s of strips) {
      s.position.z += speed * dt;
      if (s.position.z > GROUND_LENGTH) s.position.z -= GROUND_LENGTH * 2;
    }

    // scroll forest props; when one drops behind the player, swap in a fresh
    // prop matching the current biome and place it far ahead
    for (let i = forestProps.length - 1; i >= 0; i--) {
      const p = forestProps[i];
      p.position.z += speed * dt;
      if (p.position.z > FOREST_DESPAWN) {
        scene.remove(p);
        forestProps.splice(i, 1);
        const farthest = forestProps.length
          ? forestProps.reduce((m, q) => Math.min(m, q.position.z), 0)
          : -10;
        spawnForestProp(farthest - (1.4 + Math.random() * 1.8));
      }
    }

    // spawn ahead — obstacles + occasional parts + occasional power-ups
    const farthest = obstacles.reduce((m, o) => Math.min(m, o.mesh.position.z), 0);
    if (farthest > -SPAWN_AHEAD) {
      const gap = nextObstacleGap();
      const z = farthest - gap;
      spawnObstacle(z);
      if (Math.random() < PART_SPAWN_CHANCE) {
        // place the part offset on Z so it isn't on top of the obstacle
        trySpawnPart(z + gap / 2);
      } else if (Math.random() < POWERUP_SPAWN_CHANCE) {
        // power-ups are a fallback so they don't crowd parts
        spawnPowerup(z + gap / 2);
      }
    }

    // sideways
    const sideInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (sideInput !== 0) {
      const halfTrack = LANE_WIDTH / 2 - player.radius;
      player.group.position.x = THREE.MathUtils.clamp(
        player.group.position.x + sideInput * SIDE_SPEED * dt,
        -halfTrack,
        halfTrack
      );
      player.group.rotation.z = -sideInput * 0.15;
    } else {
      player.group.rotation.z *= 0.85;
    }

    // gravity (moon-jump weakens it)
    player.velocityY += currentGravity() * dt;
    player.group.position.y += player.velocityY * dt;
    if (player.group.position.y <= 0) {
      player.group.position.y = 0;
      if (!player.onGround && player.velocityY < 0) {
        player.onGround = true;
        if (player.actions.run) crossfadeTo(player.actions.run, 0.15);
      }
      player.velocityY = 0;
    }

    // Frost auto-jump: when active, auto-jump over short obstacles before contact
    if (isPowerActive('frost') && player.onGround) {
      for (const o of obstacles) {
        const ahead = -o.mesh.position.z;
        if (ahead > 0 && ahead < 5 && o.h <= 1.1) {
          // jump high enough to clear it
          player.velocityY = currentJumpVelocity();
          player.onGround = false;
          if (player.actions.jump) crossfadeTo(player.actions.jump, 0.08);
          break;
        }
      }
    }

    // move + cull obstacles, check collision
    const px = player.group.position.x;
    const py = player.group.position.y + player.height / 2;
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.mesh.position.z += speed * dt;
      if (o.mesh.position.z > DESPAWN_BEHIND) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
        continue;
      }
      if (!window.__noCollide &&
          Math.abs(o.mesh.position.z) < (o.d / 2 + player.radius) &&
          Math.abs(o.mesh.position.x - px) < (o.w / 2 + player.radius) &&
          py - player.height / 2 < o.h) {
        if (isPowerActive('magma')) {
          // magma armor: plough through, removing the obstacle dramatically
          scene.remove(o.mesh);
          obstacles.splice(i, 1);
          sfxShieldBreak();
          continue;
        }
        if (power.shield) {
          // consume shield + remove the obstacle so we don't re-collide next tick
          power.shield = false;
          updateAuraVisibility();
          renderPowerHud();
          scene.remove(o.mesh);
          obstacles.splice(i, 1);
          sfxShieldBreak();
          showToast('🛡️ Skjoldet brød!');
          continue;
        }
        endRun();
        break;
      }
    }

    // power-ups: scroll + cull + pickup
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      tickPowerup(pu, totalT, dt, speed);
      if (pu.mesh.position.z > DESPAWN_BEHIND) {
        scene.remove(pu.mesh);
        powerups.splice(i, 1);
        continue;
      }
      const dx = pu.mesh.position.x - px;
      const dy = pu.mesh.position.y - (player.group.position.y + player.height / 2);
      const dz = pu.mesh.position.z - 0;
      if (Math.abs(dz) < pu.radius + player.radius &&
          Math.abs(dx) < pu.radius + player.radius &&
          Math.abs(dy) < 1.2) {
        scene.remove(pu.mesh);
        powerups.splice(i, 1);
        activatePowerup(pu.type);
      }
    }

    // Honey magnet: pull body parts toward player while active
    if (isPowerActive('honey')) {
      const RANGE = 6;
      const PULL = 16; // m/s toward player
      for (const part of parts) {
        const dx = px - part.mesh.position.x;
        const dz = 0 - part.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01 && dist < RANGE) {
          const step = Math.min(PULL * dt, dist);
          part.mesh.position.x += (dx / dist) * step;
          part.mesh.position.z += (dz / dist) * step;
        }
      }
    }

    // move + cull parts, check pickup
    for (let i = parts.length - 1; i >= 0; i--) {
      const part = parts[i];
      tickPart(part, totalT, dt, speed);
      if (part.mesh.position.z > DESPAWN_BEHIND) {
        scene.remove(part.mesh);
        parts.splice(i, 1);
        continue;
      }
      const dx = part.mesh.position.x - px;
      const dy = part.mesh.position.y - (player.group.position.y + player.height / 2);
      const dz = part.mesh.position.z - 0;
      if (Math.abs(dz) < part.radius + player.radius &&
          Math.abs(dx) < part.radius + player.radius &&
          Math.abs(dy) < 1.2) {
        scene.remove(part.mesh);
        parts.splice(i, 1);
        const critter = getCritter(part.critterId);
        const res = collectPart(progress, part.critterId, part.partId);
        if (!res.already) {
          const label = PART_LABELS_DA[part.partId] || part.partId;
          if (res.unlocked) {
            showToast(`🎉 <strong>${critter.name}</strong> er låst op!`, true);
            sfxUnlock();
          } else {
            showToast(`✨ ${critter.name}s ${label}`);
            sfxPickupPart();
          }
        }
      }
    }
  }

  // biome color lerp (runs always so transitions complete after game over)
  updateBiomeColors(dt);

  // tick down all timed power-ups; expire silently
  if (running) {
    let changed = false;
    let anyActive = power.shield;
    for (const t of TIMED_POWERUPS) {
      if (power.expiries[t] > 0 && power.expiries[t] <= totalT) {
        power.expiries[t] = 0;
        changed = true;
      }
      if (power.expiries[t] > totalT) anyActive = true;
    }
    if (changed) updateAuraVisibility();
    if (anyActive) {
      hudCooldown -= dt;
      if (hudCooldown <= 0) { renderPowerHud(); hudCooldown = 0.2; }
    }
  }

  // animation
  if (player.mixer) player.mixer.update(dt);
  if (player.isPlaceholder && player.inner) {
    tickPlaceholder(player.inner, totalT, running, !player.onGround);
  }

  camera.position.y = 5 + player.group.position.y * 0.25;
  camera.lookAt(0, 1.5 + player.group.position.y * 0.25, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---------- resize ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- mute button ----------
function refreshMuteBtn() {
  if (!muteBtn) return;
  muteBtn.textContent = isMuted() ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-label', isMuted() ? 'Slå lyd til' : 'Slå lyd fra');
}
if (muteBtn) {
  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockAudio();
    toggleMute();
    refreshMuteBtn();
  });
}
refreshMuteBtn();

// ---------- boot ----------
initForest();
setCharacter(progress.selected).then(() => {
  renderPicker();
  renderSelectedCritter();
  // Lazily generate critter thumbnails after the main character is ready —
  // re-render the picker AND the selected-critter button as each lands.
  generateAllAvatars(CRITTERS, () => {
    renderPicker();
    renderSelectedCritter();
  });
});
tick();

// expose for debugging in console
window.__progress = progress;
window.__saveProgress = () => saveProgress(progress);
window.__warpDistance = (d) => {
  distance = d;
  let nextBiome = 'forest';
  if (d >= MOON_BIOME_DISTANCE) nextBiome = 'moon';
  else if (d >= LAVA_BIOME_DISTANCE) nextBiome = 'lava';
  else if (d >= ICE_BIOME_DISTANCE) nextBiome = 'ice';
  if (activeBiomeId !== nextBiome) {
    activeBiomeId = nextBiome;
    targetBiomeId = nextBiome;
    document.body.dataset.biome = nextBiome;
  }
};
window.__noCollide = false;
window.__givePowerup = (type) => activatePowerup(type);
window.__forceBoss = (zOffset = -15) => {
  // spawn a boss for the current biome at given Z offset (negative = ahead of player)
  const prop = buildBiomeBoss(activeBiomeId);
  const { w, h, d } = prop.userData.collision;
  prop.position.set(0, 0, zOffset);
  scene.add(prop);
  obstacles.push({ mesh: prop, w, h, d, boss: true });
  showToast('👹 <strong>Boss!</strong>', false);
};
window.__obstacleZs = () => obstacles.map((o) => ({ z: +o.mesh.position.z.toFixed(1), boss: !!o.boss, w: o.w, h: o.h }));
window.__simulatePickup = (critterId, partId) => {
  const critter = getCritter(critterId);
  const res = collectPart(progress, critterId, partId);
  if (res.already) return 'already had it';
  const label = PART_LABELS_DA[partId] || partId;
  if (res.unlocked) showToast(`🎉 <strong>${critter.name}</strong> er låst op!`, true);
  else showToast(`✨ ${critter.name}s ${label}`);
  renderPicker();
  return res;
};
