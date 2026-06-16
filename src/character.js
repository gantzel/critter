import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const HEIGHT = 1.8;
const loader = new GLTFLoader();

function loadClip(url) {
  return new Promise((resolve) => {
    loader.load(url, (gltf) => resolve(gltf.animations?.[0] || null), undefined, () => resolve(null));
  });
}

// Build a placeholder critter: round head + capsule body, tinted to critter color.
// Used for critters that don't have Meshy assets yet.
function buildPlaceholder(critter) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: critter.color, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(critter.color).multiplyScalar(0.7),
    roughness: 0.6,
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.5, 6, 12), mat);
  body.position.y = 0.7;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), mat);
  head.position.y = 1.45;
  head.castShadow = true;
  group.add(head);

  // little ears
  const earGeo = new THREE.SphereGeometry(0.18, 12, 10);
  for (const x of [-0.3, 0.3]) {
    const ear = new THREE.Mesh(earGeo, darkMat);
    ear.position.set(x, 1.8, 0);
    ear.castShadow = true;
    group.add(ear);
  }

  // legs
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.3, 4, 8);
  for (const x of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(x, 0.2, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  // tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), darkMat);
  tail.position.set(0, 0.65, -0.45);
  tail.castShadow = true;
  group.add(tail);

  group.userData.parts = { body, head, tail };
  return group;
}

// Animate the placeholder by bouncing the body + wagging the tail in the tick loop.
function tickPlaceholder(group, t, isRunning, isAirborne) {
  const p = group.userData.parts;
  if (!p) return;
  if (isAirborne) {
    p.body.position.y = 0.7;
    p.head.position.y = 1.45;
    return;
  }
  if (isRunning) {
    const bounce = Math.sin(t * 12) * 0.08;
    p.body.position.y = 0.7 + bounce;
    p.head.position.y = 1.45 + bounce * 1.2;
    p.tail.rotation.z = Math.sin(t * 18) * 0.4;
  } else {
    const idle = Math.sin(t * 2) * 0.03;
    p.body.position.y = 0.7 + idle;
    p.head.position.y = 1.45 + idle;
    p.tail.rotation.z = Math.sin(t * 3) * 0.15;
  }
}

async function buildGlbCharacter(critter) {
  const gltf = await new Promise((resolve, reject) => {
    loader.load(critter.assets.run, resolve, undefined, reject);
  });
  const model = gltf.scene;
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });

  // normalise to ~HEIGHT m tall, feet at y=0
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  model.scale.setScalar(HEIGHT / (size.y || 1));
  const grounded = new THREE.Box3().setFromObject(model);
  model.position.y -= grounded.min.y;
  model.rotation.y = Math.PI; // face away from camera

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  if (gltf.animations?.[0]) actions.run = mixer.clipAction(gltf.animations[0]);

  const [jumpClip, walkClip] = await Promise.all([
    critter.assets.jump ? loadClip(critter.assets.jump) : null,
    critter.assets.walk ? loadClip(critter.assets.walk) : null,
  ]);
  if (jumpClip) {
    const a = mixer.clipAction(jumpClip);
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    actions.jump = a;
  }
  if (walkClip) {
    actions.idle = mixer.clipAction(walkClip);
    actions.idle.timeScale = 0.5;
  }

  const group = new THREE.Group();
  group.add(model);
  return { group, mixer, actions, isPlaceholder: false };
}

function buildPlaceholderCharacter(critter) {
  return {
    group: buildPlaceholder(critter),
    mixer: null,
    actions: {}, // tickPlaceholder handles animation
    isPlaceholder: true,
  };
}

export async function buildCharacter(critter) {
  if (critter.placeholder || !critter.assets) {
    return buildPlaceholderCharacter(critter);
  }
  try {
    return await buildGlbCharacter(critter);
  } catch {
    // fall back to placeholder if assets fail to load
    return buildPlaceholderCharacter(critter);
  }
}

export { tickPlaceholder };
