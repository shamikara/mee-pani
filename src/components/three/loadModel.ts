/*
 * Shared glTF loading for the concept sites. Models live in /public/models
 * and are compressed with meshopt and WebP textures (see CREDITS.md).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

export type Model = { scene: THREE.Object3D; animations: THREE.AnimationClip[] };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<Model>>();

/** Loads a model once; every call returns an independent copy (skinned meshes included). */
export async function loadModel(name: string): Promise<Model> {
  const url = `/models/${name}.glb`;
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then((g) => ({ scene: g.scene, animations: g.animations })));
  const m = await cache.get(url)!;
  return { scene: SkeletonUtils.clone(m.scene), animations: m.animations };
}

/**
 * Wraps a model in a group that is centred on the origin and scaled so its
 * largest side equals `size`. Returns the wrapper; rotate or move that.
 */
export function fit(obj: THREE.Object3D, size: number, opts: { rotate?: [number, number, number]; floor?: boolean } = {}) {
  if (opts.rotate) obj.rotation.set(...opts.rotate);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const s = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z || 1e-6);
  const inner = new THREE.Group();
  inner.add(obj);
  obj.position.sub(c);
  if (opts.floor) obj.position.y += s.y / 2;
  inner.scale.setScalar(k);
  const outer = new THREE.Group();
  outer.add(inner);
  return outer;
}

/** Plays every clip of a model on a new mixer, optionally at a different speed. */
export function playAll(root: THREE.Object3D, clips: THREE.AnimationClip[], speed = 1) {
  const mixer = new THREE.AnimationMixer(root);
  for (const c of clips) {
    const a = mixer.clipAction(c);
    a.timeScale = speed;
    a.play();
  }
  return mixer;
}

/** A soft radial glow sprite for additive halos behind glowing creatures. */
export function glowSprite(color: THREE.ColorRepresentation, size: number, opacity = 0.6) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}

/** Frees every geometry, material and texture under an object. */
export function disposeDeep(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
}

/** Grows an object in from nothing over `ms`, so models ease in instead of popping. */
export function popIn(obj: THREE.Object3D, ms = 700) {
  const end = obj.scale.clone();
  obj.scale.setScalar(0.0001);
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    obj.scale.copy(end).multiplyScalar(Math.max(e, 0.0001));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return obj;
}
