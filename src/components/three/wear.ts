/*
 * Small imperfections that make things read as real: smudges and dust on the
 * glass, an aged label, air bubbles and wax specks in raw honey, and a honey
 * surface that isn't perfectly flat.
 */
import * as THREE from "three";

/** Deterministic random so every jar gets the same "handmade" marks. */
export function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Glass wear maps (lathe UVs: u around, v up). Returns an alpha map (smudges and
 * fingerprints a little more visible) and a roughness map (they also scatter light).
 */
export function glassWear(seed = 5) {
  const W = 1024;
  const H = 512;
  const rnd = seeded(seed);
  const make = (base: number) => {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const c = cv.getContext("2d")!;
    c.fillStyle = `rgb(${base},${base},${base})`;
    c.fillRect(0, 0, W, H);
    return { cv, c };
  };
  const alpha = make(115);
  const rough = make(8);
  const blot = (x: number, y: number, rx: number, ry: number, a: number, r: number) => {
    for (const [c, v] of [
      [alpha.c, a],
      [rough.c, r],
    ] as const) {
      const g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      g.addColorStop(0, `rgba(${v},${v},${v},0.9)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.save();
      c.translate(x, y);
      c.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
      c.translate(-x, -y);
      c.fillStyle = g;
      c.fillRect(x - Math.max(rx, ry), y - Math.max(rx, ry), Math.max(rx, ry) * 2, Math.max(rx, ry) * 2);
      c.restore();
    }
  };
  // Broad hand smudges, mostly where a jar is held (lower-middle).
  for (let k = 0; k < 14; k++) blot(rnd() * W, H * (0.35 + rnd() * 0.45), 30 + rnd() * 90, 20 + rnd() * 60, 235, 70);
  // Fingerprints: little oval whorls.
  for (let k = 0; k < 5; k++) {
    const x = rnd() * W;
    const y = H * (0.3 + rnd() * 0.5);
    for (const [c, v] of [
      [alpha.c, 255],
      [rough.c, 110],
    ] as const) {
      c.strokeStyle = `rgba(${v},${v},${v},0.5)`;
      c.lineWidth = 1.4;
      for (let i = 1; i < 9; i++) {
        c.beginPath();
        c.ellipse(x, y, i * 2.6, i * 3.4, rnd() * 0.6, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  // Dust specks near the shoulder and base.
  for (let k = 0; k < 260; k++) {
    const x = rnd() * W;
    const y = rnd() < 0.5 ? H * (0.85 + rnd() * 0.15) : H * rnd() * 0.12;
    const r = 0.6 + rnd() * 1.6;
    alpha.c.fillStyle = "rgba(255,255,255,0.8)";
    alpha.c.fillRect(x, y, r, r);
    rough.c.fillStyle = "rgba(160,160,160,0.8)";
    rough.c.fillRect(x, y, r, r);
  }
  const tex = (cv: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  return { alphaMap: tex(alpha.cv), roughnessMap: tex(rough.cv) };
}

/** Ages a freshly drawn label: softly darkened edges, a faint sticky-finger smear, a tiny scuff. */
export function ageLabel(c: CanvasRenderingContext2D, W: number, H: number, seed = 9) {
  const rnd = seeded(seed);
  // Edges handled more than the middle.
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(120,86,40,0.22)");
    g.addColorStop(1, "rgba(120,86,40,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };
  edge(0, 0, 0, 40);
  edge(0, H, 0, H - 40);
  // A faint honey smear near the bottom edge, where the jar was held.
  const sx = W * (0.3 + rnd() * 0.4);
  const g = c.createRadialGradient(sx, H - 30, 0, sx, H - 30, 110);
  g.addColorStop(0, "rgba(190,120,30,0.16)");
  g.addColorStop(1, "rgba(190,120,30,0)");
  c.fillStyle = g;
  c.fillRect(sx - 110, H - 140, 220, 140);
  // A couple of tiny scuffs.
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.lineWidth = 1.2;
  for (let k = 0; k < 6; k++) {
    const x = rnd() * W;
    const y = 60 + rnd() * (H - 120);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 8 + rnd() * 20, y + (rnd() - 0.5) * 4);
    c.stroke();
  }
}

/**
 * Air bubbles caught against the glass (more near the top, as they rise) and a few
 * specks of wax floating on top. `place(level)` repositions them for a fill height.
 */
export function honeyInclusions(R: number, seed = 3) {
  const rnd = seeded(seed);
  const group = new THREE.Group();
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff3d8,
    roughness: 0.05,
    transparent: true,
    opacity: 0.4,
    clearcoat: 1,
    envMapIntensity: 1.2,
  });
  const N = 80;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubbleMat, N);
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xe9cf8a, roughness: 0.6 });
  const W = 9;
  const wax = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7), waxMat, W);
  group.add(bubbles, wax);
  // Fixed random layout, scaled to the fill level later.
  const b = Array.from({ length: N }, () => ({ a: rnd() * Math.PI * 2, h: Math.pow(rnd(), 0.45), s: 0.003 + Math.pow(rnd(), 4) * 0.016, top: rnd() < 0.3 }));
  const w = Array.from({ length: W }, () => ({ a: rnd() * Math.PI * 2, d: 0.3 + rnd() * 0.6, s: 0.01 + rnd() * 0.025, r: rnd() * Math.PI }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const place = (topY: number) => {
    b.forEach((o, i) => {
      if (o.top) {
        // Little bubbles gathered at the rim of the surface.
        const rr = R * (0.85 + o.h * 0.1);
        p.set(Math.cos(o.a) * rr, topY + 0.002, Math.sin(o.a) * rr);
      } else {
        const y = 0.22 + o.h * Math.max(0, topY - 0.3);
        const rr = R * 0.955 + o.s * 0.3;
        p.set(Math.cos(o.a) * rr, y, Math.sin(o.a) * rr);
      }
      sc.setScalar(topY > 0.3 ? o.s : 0);
      m.compose(p, q.identity(), sc);
      bubbles.setMatrixAt(i, m);
    });
    w.forEach((o, i) => {
      p.set(Math.cos(o.a) * R * o.d, topY + 0.003, Math.sin(o.a) * R * o.d);
      sc.set(o.s, o.s * 0.7, 1).multiplyScalar(topY > 0.3 ? 1 : 0);
      q.copy(flat).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), o.r));
      m.compose(p, q, sc);
      wax.setMatrixAt(i, m);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    wax.instanceMatrix.needsUpdate = true;
  };
  return { group, place };
}

/** Nudges the flat top of a lathe so the honey surface isn't perfectly level. */
export function rippleTop(geo: THREE.BufferGeometry, topY: number, amp = 0.006, seed = 2) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ph = seed * 1.7;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < topY - 0.03) continue;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    pos.setY(i, y + (Math.sin(a * 3 + ph) * 0.5 + Math.sin(a * 7 + r * 9 + ph) * 0.3 + Math.cos(r * 14) * 0.2) * amp * Math.min(1, r * 2));
  }
  geo.computeVertexNormals();
  return geo;
}
