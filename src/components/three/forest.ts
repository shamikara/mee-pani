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

/** Smooth 1D value noise for wobbly rings and fissures (deterministic). */
function wobble(seed: number) {
  const k = Array.from({ length: 64 }, (_, i) => Math.abs((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1));
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = k[((i % 64) + 64) % 64];
    const b = k[(((i + 1) % 64) + 64) % 64];
    return a + (b - a) * (f * f * (3 - 2 * f));
  };
}

/** Sawn end grain: irregular growth rings, a few thin checks, a weathered rim. */
function ringsTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  const cx = S / 2 + 26;
  const cy = S / 2 - 14;
  const base = c.createRadialGradient(cx, cy, 0, cx, cy, S * 0.52);
  base.addColorStop(0, "#b07a40");
  base.addColorStop(0.5, "#a56f38");
  base.addColorStop(1, "#8a5a2c");
  c.fillStyle = base;
  c.fillRect(0, 0, S, S);
  // Rings: wobbly, unevenly spaced (wet and dry years), soft rather than inked.
  const nA = wobble(3);
  const nB = wobble(11);
  let rr = 5;
  for (let k = 0; rr < S * 0.5; k++) {
    rr += 4 + nB(k * 0.37) * 9 + (k % 7 === 0 ? 5 : 0);
    c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.02; a += 0.03) {
      const w = 1 + (nA(a * 2.2 + k * 0.05) - 0.5) * 0.05 + Math.sin(a * 2 + 0.6) * 0.025;
      const x = cx + Math.cos(a) * rr * w;
      const y = cy + Math.sin(a) * rr * w * 0.96;
      if (a === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    const dark = 0.16 + nB(k * 0.9 + 4) * 0.3;
    c.strokeStyle = `rgba(78, 42, 12, ${dark})`;
    c.lineWidth = 1 + nA(k * 1.3) * 3;
    c.stroke();
  }
  // Darker heartwood toward the middle.
  const heart = c.createRadialGradient(cx, cy, 0, cx, cy, S * 0.22);
  heart.addColorStop(0, "rgba(96,54,22,0.4)");
  heart.addColorStop(1, "rgba(96,54,22,0)");
  c.fillStyle = heart;
  c.fillRect(0, 0, S, S);
  // Two or three thin drying checks: jagged, tapering, from the heart outward.
  for (const [ang, len] of [
    [0.4, 0.33],
    [2.6, 0.22],
    [4.3, 0.28],
  ]) {
    let x = cx + Math.cos(ang) * 20;
    let y = cy + Math.sin(ang) * 20;
    const steps = 40;
    for (let i = 0; i < steps; i++) {
      const a = ang + (Math.random() - 0.5) * 0.25;
      const nx = x + Math.cos(a) * ((S * len) / steps);
      const ny = y + Math.sin(a) * ((S * len) / steps);
      c.strokeStyle = `rgba(30, 16, 6, ${0.75 * (1 - i / steps)})`;
      c.lineWidth = 2.6 * (1 - i / steps) + 0.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(nx, ny);
      c.stroke();
      x = nx;
      y = ny;
    }
  }
  // Weathering: soft grey and dark patches.
  for (let k = 0; k < 45; k++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const rad = 30 + Math.random() * 110;
    const g2 = c.createRadialGradient(x, y, 0, x, y, rad);
    const grey = Math.random() > 0.55;
    g2.addColorStop(0, grey ? "rgba(160,150,130,0.12)" : "rgba(50,30,14,0.14)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g2;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Medullary rays: faint fine lines across the rings.
  for (let k = 0; k < 160; k++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = 30 + Math.random() * S * 0.3;
    const r1 = r0 + 20 + Math.random() * 70;
    c.strokeStyle = `rgba(${Math.random() > 0.5 ? "190,150,100" : "70,40,16"},0.12)`;
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    c.stroke();
  }
  // Pores and saw-scuffed fibres: tiny dark flecks everywhere.
  for (let k = 0; k < 9000; k++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * S * 0.5;
    c.fillStyle = `rgba(40,22,8,${0.12 + Math.random() * 0.25})`;
    c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + Math.random(), 1 + Math.random());
  }
  // A damp, darker patch (rain on one side) and moss creeping in over the edge.
  const damp = c.createRadialGradient(cx - S * 0.25, cy + S * 0.22, 0, cx - S * 0.25, cy + S * 0.22, S * 0.26);
  damp.addColorStop(0, "rgba(40,24,10,0.32)");
  damp.addColorStop(1, "rgba(40,24,10,0)");
  c.fillStyle = damp;
  c.fillRect(0, 0, S, S);
  for (let k = 0; k < 220; k++) {
    const a = 3.6 + (Math.random() - 0.5) * 0.9;
    const r = S * (0.42 + Math.random() * 0.08);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const rad = 3 + Math.random() * 12;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const l = Math.random();
    g.addColorStop(0, `rgba(${80 + l * 40},${110 + l * 40},${36 + l * 10},0.85)`);
    g.addColorStop(1, "rgba(70,100,30,0)");
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Weathered rim where the bark meets the cut.
  const rim = c.createRadialGradient(cx, cy, S * 0.4, cx, cy, S * 0.5);
  rim.addColorStop(0, "rgba(70,44,22,0)");
  rim.addColorStop(0.75, "rgba(64,40,20,0.5)");
  rim.addColorStop(1, "rgba(36,24,12,0.95)");
  c.fillStyle = rim;
  c.fillRect(0, 0, S, S);
  noisy(c, S, S, 16);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Bark: deep wavy fissures between raised plates, with clumps of moss near the ground. */
function barkTexture() {
  const W = 1024;
  const H = 384;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#4e3b29";
  c.fillRect(0, 0, W, H);
  // Raised plates catch light.
  for (let k = 0; k < 320; k++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const w = 8 + Math.random() * 20;
    const h = 30 + Math.random() * 90;
    c.fillStyle = `rgba(${120 + Math.random() * 30}, ${100 + Math.random() * 20}, ${80 + Math.random() * 16}, ${0.12 + Math.random() * 0.18})`;
    c.beginPath();
    c.ellipse(x, y, w / 2, h / 2, (Math.random() - 0.5) * 0.2, 0, Math.PI * 2);
    c.fill();
  }
  // Fissures: dark, wavy, vertical.
  const n = wobble(7);
  for (let k = 0; k < 190; k++) {
    const x0 = (k / 190) * W + (Math.random() - 0.5) * 8;
    c.strokeStyle = `rgba(24, 15, 8, ${0.18 + Math.random() * 0.35})`;
    c.lineWidth = 0.8 + Math.random() * 3.2;
    c.beginPath();
    for (let y = -10; y <= H + 10; y += 8) {
      const x = x0 + (n(y * 0.02 + k * 3.1) - 0.5) * 22;
      if (y === -10) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  // Moss: soft clumps, thickest at the base, a few creeping up.
  for (let k = 0; k < 260; k++) {
    const x = Math.random() * W;
    const y = H - Math.pow(Math.random(), 2.2) * H * 0.9;
    const rad = 6 + Math.random() * 22;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const lum = Math.random();
    g.addColorStop(0, `rgba(${84 + lum * 40}, ${112 + lum * 40}, ${38 + lum * 14}, 0.85)`);
    g.addColorStop(0.6, `rgba(${70 + lum * 30}, ${96 + lum * 30}, ${32}, 0.45)`);
    g.addColorStop(1, "rgba(60,80,30,0)");
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  noisy(c, W, H, 20);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

let shadowTex: THREE.CanvasTexture | null = null;
/** A soft dark disc laid flat under an object so it sits on the surface. */
export function contactShadow(radius: number, opacity: number) {
  if (!shadowTex) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const c = cv.getContext("2d")!;
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.55, "rgba(0,0,0,0.75)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x1a0f05, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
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
  const top = new THREE.MeshStandardMaterial({ map: rings, bumpMap: rings, bumpScale: 1.6, roughness: 0.92, color: 0xf0dcc0 });
  const bark = barkTexture();
  const side = new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: 3, roughness: 1 });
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

  // Bark lip: stands a little proud of the cut, ragged and chipped.
  const lipProfile = [
    new THREE.Vector2(radius * 0.965, -0.02),
    new THREE.Vector2(radius * 0.975, 0.03),
    new THREE.Vector2(radius * 1.0, 0.045),
    new THREE.Vector2(radius * 1.03, 0.0),
    new THREE.Vector2(radius * 1.035, -0.08),
  ];
  const lip = new THREE.LatheGeometry(lipProfile, 160);
  const lp = lip.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    v.fromBufferAttribute(lp, i);
    const a = Math.atan2(v.z, v.x);
    const bump = 1 + Math.sin(a * 5) * 0.025 + Math.sin(a * 11 + 1) * 0.015;
    // Chips: some stretches broken down, others jagged.
    const chip = Math.max(0, Math.sin(a * 23 + 0.7) * Math.sin(a * 3.1)) * 0.035 + Math.abs(Math.sin(a * 61)) * 0.012;
    v.x *= bump;
    v.z *= bump;
    if (v.y > 0) v.y -= chip;
    lp.setXYZ(i, v.x, v.y, v.z);
  }
  lip.computeVertexNormals();
  const lipMesh = new THREE.Mesh(lip, side);
  lipMesh.castShadow = true;
  lipMesh.receiveShadow = true;
  g.add(lipMesh);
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


/** Where the sun is in the forest photo (from its brightest pixel), before turning. */
const SUN_TEX = (() => {
  const el = (44.3 * Math.PI) / 180;
  const az = (0.574 - 0.5) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
})();

/** Direction toward the forest's sun once the forest is turned by `turn`, so lights and shadows agree with the backdrop. */
export function sunDirection(turn: number, flip = 1) {
  return SUN_TEX.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), flip * turn);
}

/**
 * An invisible canopy between the sun and the scene: it only casts shadows, breaking
 * the sunlight into soft dapples like light through leaves. Call `sway(t)` to stir it.
 */
export function canopy(sun: THREE.Vector3, distance = 5, size = 16, seed = 4) {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  c.fillStyle = "rgba(0,0,0,0)";
  c.fillRect(0, 0, S, S);
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  // Leaf clusters: many overlapping ovals leave sunny gaps between them.
  c.fillStyle = "#fff";
  for (let k = 0; k < 520; k++) {
    const x = rnd() * S;
    const y = rnd() * S;
    c.beginPath();
    c.ellipse(x, y, 6 + rnd() * 16, 4 + rnd() * 10, rnd() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({ alphaMap: tex, alphaTest: 0.5, transparent: true, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  plane.castShadow = true;
  plane.position.copy(sun).multiplyScalar(distance);
  plane.lookAt(0, 0, 0);
  // Sun leaks through: the depth pass needs to know about the holes.
  plane.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: tex, alphaTest: 0.5 });
  const base = plane.position.clone();
  return {
    plane,
    sway(t: number) {
      tex.offset.set(Math.sin(t * 0.13) * 0.012, Math.cos(t * 0.11) * 0.01);
      plane.position.copy(base);
    },
  };
}
