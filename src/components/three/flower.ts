/*
 * Frangipani (araliya), Sri Lanka's temple flower, built in code.
 *
 * Each petal is a real curved surface: narrow where it joins the throat,
 * widest past the middle with a rounded tip, cupped across, rolled back at
 * the tip, twisted, and offset so the five petals overlap like a pinwheel.
 * Waxy cream with a golden centre, fine veins, and a little glow where light
 * comes through. Also a long veined leaf and a twisted bud.
 */
import * as THREE from "three";
import { seeded } from "./wear";

/* ------------------------------ textures ------------------------------ */

let petalTex: THREE.CanvasTexture | null = null;
function petalTexture() {
  if (petalTex) return petalTex;
  const W = 256;
  const H = 512;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  // v (across) maps to x, u (base → tip) maps to y from the bottom.
  const g = c.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, "#dc8f05");
  g.addColorStop(0.2, "#f0ad16");
  g.addColorStop(0.4, "#f9d670");
  g.addColorStop(0.6, "#fdf1d2");
  g.addColorStop(1, "#fffaf0");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // The yellow throat colour bleeds up one side (frangipani petals are asymmetric).
  const s = c.createRadialGradient(W * 0.25, H, 0, W * 0.25, H, H * 0.5);
  s.addColorStop(0, "rgba(245,180,30,0.55)");
  s.addColorStop(1, "rgba(245,180,30,0)");
  c.fillStyle = s;
  c.fillRect(0, 0, W, H);
  // Fine veins fanning from the base.
  c.strokeStyle = "rgba(200,170,110,0.16)";
  c.lineWidth = 1;
  for (let k = 0; k < 22; k++) {
    const x0 = W * (0.42 + (k / 21) * 0.16);
    const x1 = W * (0.05 + (k / 21) * 0.9);
    c.beginPath();
    c.moveTo(x0, H);
    c.quadraticCurveTo((x0 + x1) / 2, H * 0.45, x1, H * 0.04);
    c.stroke();
  }
  // Soft blush at the very edge of the tip.
  const tip = c.createLinearGradient(0, H * 0.06, 0, 0);
  tip.addColorStop(0, "rgba(255,230,210,0)");
  tip.addColorStop(1, "rgba(250,210,190,0.25)");
  c.fillStyle = tip;
  c.fillRect(0, 0, W, H * 0.06);
  petalTex = new THREE.CanvasTexture(cv);
  petalTex.colorSpace = THREE.SRGBColorSpace;
  return petalTex;
}

let leafTex: THREE.CanvasTexture | null = null;
function leafTexture() {
  if (leafTex) return leafTex;
  const W = 256;
  const H = 1024;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#2f5a1e");
  g.addColorStop(0.5, "#3f7327");
  g.addColorStop(1, "#2c541c");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // Pale midrib and the frangipani's parallel side veins meeting a marginal vein.
  c.strokeStyle = "rgba(205,220,150,0.8)";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(W / 2, H);
  c.lineTo(W / 2, 0);
  c.stroke();
  c.strokeStyle = "rgba(180,205,130,0.45)";
  c.lineWidth = 2;
  for (let y = H - 40; y > 30; y -= 34) {
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(W / 2, y);
      c.quadraticCurveTo(W / 2 + side * W * 0.25, y - 10, W / 2 + side * W * 0.47, y - 40);
      c.stroke();
    }
  }
  leafTex = new THREE.CanvasTexture(cv);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  return leafTex;
}

/* ------------------------------ geometry ------------------------------ */

/**
 * A surface swept along u (0 base … 1 tip) and across v (-1 … 1).
 * `shape(u, v)` returns the point; UVs are ((v+1)/2, u).
 */
function sheet(nu: number, nv: number, shape: (u: number, v: number, out: THREE.Vector3) => void) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = i / nu;
      const v = (j / nv) * 2 - 1;
      shape(u, v, p);
      pos.push(p.x, p.y, p.z);
      uv.push((v + 1) / 2, u);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** One frangipani petal, lying along +Y with its face toward +Z. */
function petalGeometry(len: number, wid: number, rnd: () => number) {
  const cup = 0.22 + rnd() * 0.08;
  const roll = 0.18 + rnd() * 0.1;
  const twist = 0.5 + rnd() * 0.25;
  const asym = 0.22 + rnd() * 0.1;
  return sheet(28, 16, (u, v, out) => {
    // Obovate outline: a narrow claw, widest past the middle, a rounded tip.
    const w = wid * (0.07 + 0.93 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.55)), 0.72));
    let x = v * w + asym * w * u;
    let z = -cup * v * v * w; // cupped across
    const y = len * u;
    z += -roll * Math.pow(u, 3) * len; // tip rolls back
    z += Math.sin(Math.PI * u) * 0.04 * len; // gentle lift from the throat
    // Twist the cross-section about the length axis, more toward the tip.
    const a = twist * u * u;
    const xr = x * Math.cos(a) - z * Math.sin(a);
    const zr = x * Math.sin(a) + z * Math.cos(a);
    x = xr;
    z = zr;
    // A slight wave along the edge.
    z += Math.abs(v) > 0.7 ? Math.sin(u * 14 + v * 3) * 0.008 * len : 0;
    out.set(x, y, z);
  });
}

const petalMat = () =>
  new THREE.MeshPhysicalMaterial({
    map: petalTexture(),
    roughness: 0.42,
    sheen: 0.7,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xfff2d8),
    side: THREE.DoubleSide,
    // Petals are thin: a faint warm glow stands in for light coming through them.
    emissive: new THREE.Color(0xffe2a8),
    emissiveIntensity: 0.12,
    emissiveMap: petalTexture(),
  });

/** A frangipani bloom. Origin at the throat, opening toward +Y. `size` ≈ flower diameter. */
export function frangipani(size = 1, seed = 1, open = 1) {
  const rnd = seeded(seed * 97 + 13);
  const g = new THREE.Group();
  const mat = petalMat();
  const len = size * 0.5;
  for (let k = 0; k < 5; k++) {
    const petal = new THREE.Mesh(petalGeometry(len, len * 0.42, rnd), mat);
    petal.castShadow = true;
    petal.receiveShadow = true;
    // Each petal leans out from the throat; a pinwheel offset makes them overlap.
    const holder = new THREE.Group();
    holder.rotation.y = (k / 5) * Math.PI * 2 + (rnd() - 0.5) * 0.12;
    petal.rotation.x = -(0.35 + open * (0.95 + (rnd() - 0.5) * 0.15));
    petal.rotation.y = 0.28;
    petal.position.y = 0.01 * size;
    holder.add(petal);
    g.add(holder);
  }
  // The throat: a short golden tube.
  const throat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035 * size, 0.022 * size, 0.12 * size, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe8a516, roughness: 0.5, side: THREE.DoubleSide }),
  );
  throat.position.y = -0.04 * size;
  g.add(throat);
  return g;
}

/** A closed, twisted frangipani bud. Origin at its base, pointing +Y. */
export function frangipaniBud(size = 1, seed = 2) {
  const rnd = seeded(seed * 31 + 7);
  const geo = sheet(24, 20, (u, v, out) => {
    const a = v * Math.PI + u * 2.4; // spiral twist
    const r = size * 0.07 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), 0.8) * (1 - u * 0.35);
    out.set(Math.cos(a) * r, u * size * 0.42, Math.sin(a) * r);
  });
  const m = new THREE.Mesh(geo, petalMat());
  m.rotation.z = (rnd() - 0.5) * 0.3;
  m.castShadow = true;
  return m;
}

/** A long frangipani leaf with midrib and side veins. Origin at the stalk, pointing +Y, face +Z. */
export function frangipaniLeaf(length = 1.4, seed = 3) {
  const rnd = seeded(seed * 53 + 1);
  const fold = 0.12 + rnd() * 0.08;
  const arch = 0.12 + rnd() * 0.1;
  const geo = sheet(30, 10, (u, v, out) => {
    const w = length * 0.18 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 0.85) + length * 0.01;
    const x = v * w;
    const y = u * length;
    const z = -fold * Math.abs(v) * w * 2 + Math.sin(Math.PI * u) * arch * length * 0.3 - u * u * arch * length * 0.5;
    out.set(x, y, z);
  });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: leafTexture(), roughness: 0.55, side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** A small cut sprig: two blooms, a bud and two leaves, lying on a surface (origin on the surface). */
export function frangipaniSprig(size = 1, seed = 1) {
  const g = new THREE.Group();
  const leafA = frangipaniLeaf(size * 1.5, seed);
  leafA.rotation.set(-Math.PI / 2 + 0.06, 0, 0.5);
  leafA.position.set(-0.1 * size, 0.02 * size, 0.25 * size);
  const leafB = frangipaniLeaf(size * 1.25, seed + 1);
  leafB.rotation.set(-Math.PI / 2 + 0.05, 0, -0.9);
  leafB.position.set(0.15 * size, 0.015 * size, 0.1 * size);
  const a = frangipani(size * 0.95, seed);
  a.position.set(0, 0.13 * size, 0);
  a.rotation.set(-0.45, 0.4, 0.15);
  const b = frangipani(size * 0.8, seed + 5, 0.85);
  b.position.set(0.55 * size, 0.1 * size, -0.25 * size);
  b.rotation.set(-0.2, -0.7, -0.35);
  const bud = frangipaniBud(size, seed);
  bud.position.set(-0.45 * size, 0.06 * size, -0.2 * size);
  bud.rotation.set(0, 0, 1.3);
  g.add(leafA, leafB, a, b, bud);
  return g;
}

/**
 * A frangipani branch: a fat grey-green stem rising from below, a rosette of long
 * leaves at its tip and a cluster of blooms and buds above them, the way the
 * flowers grow on the tree. Origin at the cluster's centre; the stem runs down.
 * `face` is the main bloom (the one the bee visits), in branch space.
 */
export function frangipaniBranch(size = 1, seed = 1) {
  const g = new THREE.Group();
  const rnd = seeded(seed * 71 + 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x8a8a6a, roughness: 0.85 });
  // Stem: thick, a little crooked, ringed with old leaf scars.
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35 * size, -3.4 * size, -0.4 * size),
    new THREE.Vector3(-0.2 * size, -2.0 * size, -0.25 * size),
    new THREE.Vector3(0.05 * size, -0.9 * size, -0.1 * size),
    new THREE.Vector3(0, -0.15 * size, 0),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.11 * size, 14), stemMat);
  stem.castShadow = true;
  g.add(stem);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11 * size, 16, 12), stemMat);
  tip.position.set(0, -0.15 * size, 0);
  g.add(tip);
  // Leaf rosette spreading out and slightly down from the tip.
  for (let k = 0; k < 7; k++) {
    const leaf = frangipaniLeaf(size * (1.3 + rnd() * 0.5), seed + k);
    const holder = new THREE.Group();
    holder.position.set(0, -0.2 * size, 0);
    holder.rotation.y = (k / 7) * Math.PI * 2 + rnd() * 0.3;
    leaf.rotation.x = 1.15 + rnd() * 0.35; // lean outward
    holder.add(leaf);
    g.add(holder);
  }
  // Flower cluster: short stalks fanning up from the tip, blooms facing out.
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x9aa06a, roughness: 0.7 });
  const spots: [number, number, number, number][] = [
    [0, 0.85, 0.35, 1.0], // main bloom, toward the viewer
    [-0.55, 0.7, 0.05, 0.85],
    [0.6, 0.75, 0.1, 0.9],
    [-0.25, 0.95, -0.45, 0.8],
    [0.35, 1.0, -0.35, 0.75],
  ];
  let face = new THREE.Vector3();
  spots.forEach(([x, y, z, s], i) => {
    const at = new THREE.Vector3(x, y, z).multiplyScalar(size);
    const stalk = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.12 * size, 0), new THREE.Vector3(x * 0.3 * size, y * 0.6 * size, z * 0.3 * size), at), 12, 0.018 * size, 6),
      stalkMat,
    );
    g.add(stalk);
    const bloom = frangipani(size * 0.85 * s, seed * 10 + i);
    bloom.position.copy(at);
    // Face outward from the cluster centre, and a little up.
    const out = new THREE.Vector3(x, 0.6, z).normalize();
    bloom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    g.add(bloom);
    if (i === 0) face = at.clone().addScaledVector(out, 0.05 * size);
  });
  for (let k = 0; k < 3; k++) {
    const bud = frangipaniBud(size * 0.9, seed + k);
    const a = rnd() * Math.PI * 2;
    bud.position.set(Math.cos(a) * 0.25 * size, 0.45 * size, Math.sin(a) * 0.25 * size);
    bud.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    g.add(bud);
  }
  return { group: g, face };
}
