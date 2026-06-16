import * as THREE from 'three';
import { getCritter } from './critters.js';

// Each part type has a distinct silhouette so players can read what they're picking up.
function buildPartMesh(critterId, partId) {
  const critter = getCritter(critterId);
  const color = critter ? critter.color : 0xffffff;

  let geo;
  switch (partId) {
    case 'head':  geo = new THREE.SphereGeometry(0.35, 16, 12); break;
    case 'ears':  geo = new THREE.ConeGeometry(0.3, 0.6, 12); break;
    case 'body':  geo = new THREE.CapsuleGeometry(0.25, 0.4, 6, 12); break;
    case 'legs':  geo = new THREE.CylinderGeometry(0.18, 0.18, 0.55, 12); break;
    case 'tail':  geo = new THREE.TorusGeometry(0.28, 0.1, 10, 20); break;
    default:      geo = new THREE.SphereGeometry(0.3, 12, 10);
  }

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.6,
    roughness: 0.4,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;

  // halo so it pops against the ground
  const haloMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.25,
    side: THREE.BackSide,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), haloMat);
  mesh.add(halo);

  return mesh;
}

export function createPart(critterId, partId, x, z) {
  const mesh = buildPartMesh(critterId, partId);
  mesh.position.set(x, 1.1, z);
  return {
    mesh,
    critterId,
    partId,
    radius: 0.5,
    spinPhase: Math.random() * Math.PI * 2,
  };
}

export function tickPart(part, t, dt, scrollSpeed) {
  part.mesh.position.z += scrollSpeed * dt;
  part.mesh.rotation.y += dt * 2;
  part.mesh.position.y = 1.1 + Math.sin(t * 3 + part.spinPhase) * 0.15;
}
