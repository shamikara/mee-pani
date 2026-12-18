/*
 * The forest set: real sunlit-forest lighting and a soft, out-of-focus forest
 * behind everything (a CC0 Poly Haven HDRI), a sawn tree stump to stand things
 * on, and a few fallen leaves.
 */
import * as THREE from "three";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

let forestTex: Promise<THREE.DataTexture> | null = null;
function forestTexture() {
  forestTex ??= new EXRLoader().loadAsync("/env/forest.exr").then((t) => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  });
  return forestTex;
}

/**
 * Puts the scene in the forest. `blur` is the depth of field of the backdrop (0 sharp … 1 very soft),
 * `turn` rotates the forest around the viewer so each scene can face a different part of it.
 */
export function setForest(r: THREE.WebGLRenderer, scene: THREE.Scene, o: { blur?: number; bg?: number; light?: number; turn?: number } = {}) {
  scene.backgroundBlurriness = o.blur ?? 0.05;
  scene.backgroundIntensity = o.bg ?? 0.85;
  scene.environmentIntensity = o.light ?? 1;
  scene.backgroundRotation.set(0, o.turn ?? 1.75, 0);
  scene.environmentRotation.set(0, o.turn ?? 1.75, 0);
  // A green-gold placeholder while the forest loads, so it never flashes white.
  scene.background = new THREE.Color(0x4f5a34);
  return forestTexture().then((t) => {
    scene.background = t;
    scene.environment = t;
    r.compile(scene, new THREE.PerspectiveCamera());
    return t;
  });
}

/* ----------------------------- textures ----------------------------- */

function noisy(c: CanvasRenderingContext2D, w: number, h: number, amt: number) {
  const img = c.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amt;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}

/** Sawn end grain: growth rings, a few radial cracks, a darker weathered rim. */
function ringsTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  const cx = S / 2 + 18;
  const cy = S / 2 - 10;
  const base = c.createRadialGradient(cx, cy, 0, cx, cy, S * 0.5);
  base.addColorStop(0, "#a8794a");
  base.addColorStop(0.6, "#97693d");
  base.addColorStop(1, "#7a5532");
  c.fillStyle = base;
  c.fillRect(0, 0, S, S);
  // Rings: slightly wobbly ellipses, alternating early/late wood.
  for (let k = 0; k < 64; k++) {
    const rr = 6 + k * 7.6 + Math.random() * 3;
    c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
      const wob = 1 + Math.sin(a * 3 + k * 0.7) * 0.018 + Math.sin(a * 7 + k) * 0.008;
      const x = cx + Math.cos(a) * rr * wob;
      const y = cy + Math.sin(a) * rr * wob * 0.97;
      if (a === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.strokeStyle = `rgba(${70 + Math.random() * 20}, ${40 + Math.random() * 12}, 18, ${0.35 + Math.random() * 0.4})`;
    c.lineWidth = 1.5 + Math.random() * 3.5;
    c.stroke();
  }
  // Heart and cracks.
  const heart = c.createRadialGradient(cx, cy, 0, cx, cy, 60);
  heart.addColorStop(0, "rgba(110,62,26,0.55)");
  heart.addColorStop(1, "rgba(110,62,26,0)");
  c.fillStyle = heart;
  c.fillRect(0, 0, S, S);
  c.strokeStyle = "rgba(52,28,10,0.75)";
  for (let k = 0; k < 5; k++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = 40 + Math.random() * 120;
    const r1 = r0 + 90 + Math.random() * 260;
    c.lineWidth = 1.5 + Math.random() * 2.5;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    c.lineTo(cx + Math.cos(a + 0.04) * r1, cy + Math.sin(a + 0.04) * r1);
    c.stroke();
  }
  // Weathering: grey patches, damp dark spots, faint saw marks.
  for (let k = 0; k < 60; k++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const rad = 20 + Math.random() * 90;
    const g2 = c.createRadialGradient(x, y, 0, x, y, rad);
    const grey = Math.random() > 0.5;
    g2.addColorStop(0, grey ? "rgba(150,140,120,0.18)" : "rgba(50,30,14,0.18)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g2;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.strokeStyle = "rgba(60,36,16,0.12)";
  c.lineWidth = 2;
  for (let k = 0; k < 40; k++) {
    const y = Math.random() * S;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(S, y + (Math.random() - 0.5) * 40);
    c.stroke();
  }
  // Weathered grey-brown rim where the bark meets the cut.
  const rim = c.createRadialGradient(cx, cy, S * 0.4, cx, cy, S * 0.5);
  rim.addColorStop(0, "rgba(70,44,22,0)");
  rim.addColorStop(0.8, "rgba(70,44,22,0.55)");
  rim.addColorStop(1, "rgba(40,26,14,0.95)");
  c.fillStyle = rim;
  c.fillRect(0, 0, S, S);
  noisy(c, S, S, 22);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Bark around the stump: deep vertical furrows with patches of moss. */
function barkTexture() {
  const W = 1024;
  const H = 256;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#4a3624";
  c.fillRect(0, 0, W, H);
  for (let k = 0; k < 420; k++) {
    const x = Math.random() * W;
    const w = 2 + Math.random() * 9;
    const l = Math.random() * 0.4;
    c.fillStyle = `rgba(${l > 0.25 ? 120 : 26}, ${l > 0.25 ? 98 : 18}, ${l > 0.25 ? 76 : 10}, ${0.35 + Math.random() * 0.4})`;
    c.fillRect(x, Math.random() * H * 0.3 - 20, w, H * (0.6 + Math.random() * 0.6));
  }
  // Moss creeping up from the ground.
  for (let k = 0; k < 900; k++) {
    const x = Math.random() * W;
    const y = H - Math.pow(Math.random(), 1.8) * H * 0.85;
    c.fillStyle = `rgba(${70 + Math.random() * 40}, ${100 + Math.random() * 50}, ${28 + Math.random() * 20}, ${0.4 + Math.random() * 0.5})`;
    c.beginPath();
    c.arc(x, y, 2 + Math.random() * 7, 0, Math.PI * 2);
    c.fill();
  }
  noisy(c, W, H, 26);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

/** A single leaf on transparent canvas (fresh green or dried gold). */
function leafTexture(fresh: boolean) {
  const W = 128;
  const H = 256;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, W, H);
  if (fresh) {
    g.addColorStop(0, "#5a7a2c");
    g.addColorStop(1, "#2c4a18");
  } else {
    g.addColorStop(0, "#a8732e");
    g.addColorStop(1, "#6b3f17");
  }
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(W / 2, 8);
  c.bezierCurveTo(W * 1.02, H * 0.3, W * 0.88, H * 0.78, W / 2, H - 22);
  c.bezierCurveTo(W * 0.12, H * 0.78, -W * 0.02, H * 0.3, W / 2, 8);
  c.fill();
  c.strokeStyle = fresh ? "rgba(190,210,140,0.4)" : "rgba(220,180,120,0.4)";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(W / 2, 12);
  c.lineTo(W / 2, H - 4);
  c.stroke();
  c.lineWidth = 1.2;
  for (let k = 1; k < 7; k++) {
    const y = 20 + k * 30;
    c.beginPath();
    c.moveTo(W / 2, y + 14);
    c.quadraticCurveTo(W * 0.32, y + 4, W * 0.2, y - 6);
    c.moveTo(W / 2, y + 14);
    c.quadraticCurveTo(W * 0.68, y + 4, W * 0.8, y - 6);
    c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------ props ------------------------------ */

/** A sawn stump whose cut face sits at y = 0. */
export function stump(radius = 2.7, height = 1.6) {
  const g = new THREE.Group();
  const rings = ringsTexture();
  const top = new THREE.MeshStandardMaterial({ map: rings, bumpMap: rings, bumpScale: 2.5, roughness: 0.95, color: 0xd8c8b0 });
  const side = new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 });
  // Slightly flared, irregular trunk.
  const geo = new THREE.CylinderGeometry(radius, radius * 1.12, height, 96, 6, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.z, v.x);
    const bump = 1 + Math.sin(a * 5) * 0.025 + Math.sin(a * 11 + 1) * 0.015;
    if (Math.abs(v.y - height / 2) > 1e-4 || Math.hypot(v.x, v.z) > radius * 0.98) {
      v.x *= bump;
      v.z *= bump;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, [side, top, side]);
  mesh.position.y = -height / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}

/** A handful of leaves lying on the stump top, avoiding a clear circle where the jar stands. */
export function fallenLeaves(count: number, radius: number, keepOut: number, seed = 1) {
  const g = new THREE.Group();
  const mats = [true, true, false].map(
    (fresh) => new THREE.MeshStandardMaterial({ map: leafTexture(fresh), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: 0xd0d0d0 }),
  );
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const geo = new THREE.PlaneGeometry(0.42, 0.84, 1, 4);
  // Curl each leaf a little along its length.
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getY(i) / 0.42, 2) * 0.06);
  geo.computeVertexNormals();
  for (let n = 0; n < count; n++) {
    const a = rnd() * Math.PI * 2;
    const d = keepOut + rnd() * (radius - keepOut - 0.3);
    const leaf = new THREE.Mesh(geo, mats[n % 3]);
    leaf.position.set(Math.cos(a) * d, 0.012 + n * 0.002, Math.sin(a) * d);
    leaf.rotation.set(-Math.PI / 2 + (rnd() - 0.5) * 0.2, 0, rnd() * Math.PI * 2);
    leaf.scale.setScalar(0.7 + rnd() * 0.6);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    g.add(leaf);
  }
  return g;
}

