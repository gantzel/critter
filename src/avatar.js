import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const SIZE = 192;
const loader = new GLTFLoader();

// Render a critter's run.glb to a transparent PNG data URL we can use as a tile thumbnail.
export async function generateAvatar(critter) {
  const url = critter.assets?.run;
  if (!url) return null;

  let gltf;
  try {
    gltf = await new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  } catch {
    return null;
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(SIZE, SIZE);
  renderer.setPixelRatio(2);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2, 4, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6);
  fill.position.set(-3, 2, 2);
  scene.add(fill);

  const model = gltf.scene;

  // normalize so the longest side fits in a 2-unit cube
  let box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  model.scale.setScalar(2 / maxDim);

  // center
  box.setFromObject(model);
  const center = new THREE.Vector3();
  box.getCenter(center);
  model.position.sub(center);

  // face camera (in-game we flip 180; here we want the front)
  model.rotation.y = 0;

  scene.add(model);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.2, 5.5);
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);

  const dataUrl = renderer.domElement.toDataURL('image/png');

  // dispose to keep memory bounded — we generate avatars sequentially
  renderer.dispose();
  model.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });

  return dataUrl;
}

// Generate one at a time so memory stays bounded for 8+ critters with 5-17MB glb files.
export async function generateAllAvatars(critters, onEach) {
  for (const c of critters) {
    c.avatarUrl = await generateAvatar(c);
    if (onEach) onEach(c);
  }
}
