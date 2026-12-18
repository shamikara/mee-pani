/*
 * Honey that reads as honey: deep amber where it's thick, glowing gold where
 * light passes through thin edges, wet highlights, and a drizzle that behaves
 * like a thread of honey: it thins as it falls, sways a little, and folds into
 * a soft coil where it lands before sinking in.
 */
import * as THREE from "three";

/**
 * Shared honey look. `thin` is for threads and drips (glows more, since light passes through them).
 * The rim glow is kept off upward-facing surfaces, so the top of a jar of honey stays deep and glossy.
 */
export function honeyMaterial(hex: THREE.ColorRepresentation, o: { thin?: boolean; map?: THREE.Texture; opacity?: number } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: hex,
    map: o.map ?? null,
    roughness: 0.16,
    clearcoat: o.thin ? 0.8 : 0.35,
    clearcoatRoughness: 0.06,
    specularIntensity: o.thin ? 1 : 0.45,
    envMapIntensity: o.thin ? 0.55 : 0.35,
    emissive: hex,
    emissiveIntensity: 1,
    transparent: (o.opacity ?? 1) < 1,
    opacity: o.opacity ?? 1,
  });
  const thin = o.thin ? 1 : 0;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vUpness;")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvUpness = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz).y;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vUpness;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float facing = abs(dot(normal, normalize(vViewPosition)));
        float rim = pow(1.0 - facing, 2.0);
        // Light only travels through the sides and threads, not the flat top.
        float side = 1.0 - smoothstep(0.55, 0.9, max(vUpness, 0.0));
        float glow = mix(rim * side, 0.55 + rim * 0.45, ${thin.toFixed(1)});
        vec3 deep = totalEmissiveRadiance * ${thin ? "0.12" : "0.03"};
        vec3 lit = min(totalEmissiveRadiance * ${thin ? "2.6" : "2.1"} + vec3(${thin ? "0.22, 0.13" : "0.16, 0.09"}, 0.0), vec3(1.0));
        totalEmissiveRadiance = mix(deep, lit, glow);
        diffuseColor.rgb *= mix(0.55, 1.0, glow);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `${thin ? "" : "outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.78, 0.46, 0.16), smoothstep(0.6, 0.95, vUpness) * 0.75);"}
        #include <opaque_fragment>`,
      );
  };
  return m;
}

/* ------------------------------ drizzle ------------------------------ */

const RINGS = 48; // along the thread
const SIDES = 10;

/** A falling thread of honey from a dipper tip to a surface, with a folding coil where it lands. */
export class Drizzle {
  readonly group = new THREE.Group();
  private geo: THREE.BufferGeometry;
  private coil: THREE.Mesh;
  private pool: THREE.Mesh;
  constructor(mat: THREE.Material, private thick = 1, surfaceMat: THREE.Material = mat) {
    this.geo = new THREE.BufferGeometry();
    const pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
    this.geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    const idx: number[] = [];
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j < SIDES; j++) {
        const a = i * (SIDES + 1) + j;
        const b = a + SIDES + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    this.geo.setIndex(idx);
    const thread = new THREE.Mesh(this.geo, mat);
    thread.frustumCulled = false;
    thread.castShadow = true;
    // The folding coil: a short spiral rope that slowly turns and sinks.
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 60; k++) {
      const a = (k / 60) * Math.PI * 3.2;
      const r = 0.075 * thick * (1 - k / 90);
      pts.push(new THREE.Vector3(Math.cos(a) * r, (k / 60) * 0.05 * thick, Math.sin(a) * r));
    }
    this.coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.02 * thick, 8), surfaceMat);
    this.pool = new THREE.Mesh(new THREE.SphereGeometry(0.13 * thick, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), surfaceMat);
    this.pool.scale.y = 0.22;
    this.group.add(thread, this.coil, this.pool);
  }

  /** `tip` and `surface` are in the drizzle group's parent space. */
  update(tip: THREE.Vector3, surfaceY: number, t: number, flow = 1) {
    this.group.visible = flow > 0.01;
    if (!this.group.visible) return;
    const pos = this.geo.attributes.position as THREE.BufferAttribute;
    const nor = this.geo.attributes.normal as THREE.BufferAttribute;
    const len = Math.max(0.05, tip.y - surfaceY);
    const r0 = 0.05 * this.thick * flow;
    const r1 = 0.014 * this.thick * Math.max(0.4, flow);
    let n = 0;
    for (let i = 0; i <= RINGS; i++) {
      const k = i / RINGS; // 0 at the tip, 1 at the surface
      // Honey necks quickly below the tip, then falls as a thin thread.
      const r = r1 + (r0 - r1) * Math.exp(-k * 9) + Math.sin(k * 40 - t * 9) * 0.0016 * this.thick;
      // Slight sway, growing with distance from the tip.
      const sway = Math.pow(k, 1.4) * 0.045 * this.thick;
      const cx = tip.x + Math.sin(t * 1.3 + k * 2.4) * sway;
      const cz = tip.z + Math.cos(t * 1.1 + k * 2.0) * sway;
      const cy = tip.y - k * len;
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const nx = Math.cos(a);
        const nz = Math.sin(a);
        pos.setXYZ(n, cx + nx * r, cy, cz + nz * r);
        nor.setXYZ(n, nx, 0, nz);
        n++;
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    // Coil and pool sit where the thread lands.
    const endX = tip.x + Math.sin(t * 1.3 + 2.4) * 0.045 * this.thick;
    const endZ = tip.z + Math.cos(t * 1.1 + 2.0) * 0.045 * this.thick;
    this.coil.position.set(endX, surfaceY - 0.012, endZ);
    this.coil.rotation.y = -t * 0.9;
    const pulse = 0.85 + Math.sin(t * 1.7) * 0.08;
    this.coil.scale.set(pulse * flow, flow, pulse * flow);
    this.pool.position.set(endX, surfaceY - 0.004, endZ);
    this.pool.scale.set(flow * (1.05 + Math.sin(t * 0.8) * 0.05), 0.22 * flow, flow * (1.05 + Math.cos(t * 0.8) * 0.05));
  }
}

/** The honey clinging to the dipper's grooved head: a glossy coat that gathers into a drip at the bottom. */
export function dipperCoat(mat: THREE.Material, headRadius: number, headLength: number) {
  const R = headRadius * 1.08;
  const L = headLength;
  const prof = [
    new THREE.Vector2(0, -0.2 * L),
    new THREE.Vector2(R * 0.18, -0.17 * L),
    new THREE.Vector2(R * 0.42, -0.06 * L),
    new THREE.Vector2(R * 0.85, 0.08 * L),
    new THREE.Vector2(R * 1.02, 0.25 * L),
    new THREE.Vector2(R * 1.0, 0.5 * L),
    new THREE.Vector2(R * 0.93, 0.68 * L),
    new THREE.Vector2(R * 0.6, 0.76 * L),
    new THREE.Vector2(0, 0.78 * L),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mat);
  coat.castShadow = true;
  return coat;
}
