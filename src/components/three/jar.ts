/*
 * A photo-style 3D honey jar: turned glass with a shoulder and threaded neck,
 * refracting amber honey, a brushed gold lid and a printed paper label.
 * Used for the hero (lid off, dipper drizzling, bee flying), the product pages
 * (lid on, turntable) and the stills rendered for the shop grid.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { fallenLeaves, stump, setForest } from "./forest";
import { fit, loadModel, playAll, popIn } from "./loadModel";

export const JAR = { R: 0.95, H: 2.05 };

/* ---------------------------- textures ---------------------------- */

function paperNoise(c: CanvasRenderingContext2D, w: number, h: number, base: string) {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  const img = c.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}

/** The wrap-around label: cream paper, serif wordmark, product name. */
export function labelTexture(serif: string, sans: string, product: string, weight: string) {
  const W = 2048;
  const H = 600;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  paperNoise(c, W, H, "#f4ecda");
  c.strokeStyle = "#2a1a08";
  c.lineWidth = 3;
  c.strokeRect(34, 34, W - 68, H - 68);
  c.lineWidth = 1.5;
  c.strokeRect(48, 48, W - 96, H - 96);
  // Front panel is centred at u = 0.5 (facing the camera).
  const cx = W / 2;
  c.textAlign = "center";
  c.fillStyle = "#b8610a";
  // Small hexagon mark.
  for (const [dx, dy] of [
    [-28, 0],
    [28, 0],
    [0, -25],
  ]) {
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      c.lineTo(cx + dx + Math.cos(a) * 18, 105 + dy + Math.sin(a) * 18);
    }
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#24170a";
  c.font = `500 124px ${serif}`;
  c.fillText("Mee Pani", cx, 262);
  c.font = `italic 400 54px ${serif}`;
  c.fillText(product, cx, 345);
  c.font = `600 30px ${sans}`;
  c.fillStyle = "#6b4a22";
  const tag = "RAW  ·  WILD  ·  SRI LANKA";
  c.fillText(tag.split("").join(String.fromCharCode(8202)), cx, 412);
  c.strokeStyle = "#b8610a";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - 160, 448);
  c.lineTo(cx + 160, 448);
  c.stroke();
  c.fillStyle = "#24170a";
  c.font = `500 34px ${sans}`;
  c.fillText(`NET WT ${weight.toUpperCase()}`, cx, 512);
  // Side panels: small print.
  c.font = `400 26px ${sans}`;
  c.fillStyle = "#6b4a22";
  for (const x of [W * 0.14, W * 0.86]) {
    ["Strained once.", "Never heated.", "Jarred by hand", "in Sri Lanka."].forEach((l, i) => c.fillText(l, x, 232 + i * 40));
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Fine vertical grooves for the lid's knurled edge (used as a bump map). */
function knurlTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 16;
  const c = cv.getContext("2d")!;
  for (let x = 0; x < 512; x += 4) {
    c.fillStyle = x % 8 ? "#777" : "#fff";
    c.fillRect(x, 0, 4, 16);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Vertical shading for the honey: deep at the base, glowing toward the top edge like backlit honey. */
let honeyRamp: THREE.CanvasTexture | null = null;
function honeyGradient() {
  if (honeyRamp) return honeyRamp;
  const cv = document.createElement("canvas");
  cv.width = 4;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, "#5c5c5c");
  g.addColorStop(0.25, "#8a8a8a");
  g.addColorStop(0.75, "#e0e0e0");
  g.addColorStop(0.9, "#ffffff");
  g.addColorStop(1, "#9a9a9a");
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 256);
  honeyRamp = new THREE.CanvasTexture(cv);
  honeyRamp.colorSpace = THREE.SRGBColorSpace;
  return honeyRamp;
}

/* ---------------------------- the jar ---------------------------- */

export type Jar = {
  group: THREE.Group;
  lid: THREE.Group;
  setHoney: (hex: string) => void;
  setLevel: (k: number) => void;
  setLabel: (product: string, weight: string) => void;
};

/** Builds the jar. `rich` turns on real refraction (heavier; desktop only). */
export function buildJar(opts: { serif: string; sans: string; product: string; weight: string; rich: boolean; honey: string }): Jar {
  const { R, H } = JAR;
  const group = new THREE.Group();

  // Turned glass profile: rounded heel, straight body, soft shoulder, threaded neck.
  const outer: THREE.Vector2[] = [];
  const pts: [number, number][] = [
    [0, 0],
    [R * 0.82, 0],
    [R * 0.96, 0.04],
    [R, 0.14],
    [R, H * 0.8],
    [R * 0.97, H * 0.86],
    [R * 0.86, H * 0.91],
    [R * 0.78, H * 0.93],
    [R * 0.78, H * 0.95],
    [R * 0.8, H * 0.955],
    [R * 0.78, H * 0.965],
    [R * 0.78, H * 0.975],
    [R * 0.8, H * 0.98],
    [R * 0.78, H * 0.99],
    [R * 0.78, H],
  ];
  for (const [r, y] of pts) outer.push(new THREE.Vector2(r, y));
  // Clear glass drawn as a thin reflective shell (transmission turns milky over a
  // transparent canvas, so the "see-through" comes from low opacity + env reflections).
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: opts.rich ? 0.13 : 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    specularIntensity: 1,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(outer, 128), glassMat);
  glass.castShadow = true;
  group.add(glass);

  // Honey: a slightly smaller solid that follows the inside of the glass.
  // Honey: light passes through the thin edges (bright gold) and gets absorbed in the
  // thick middle (deep amber), like real honey in a jar. Done with a view-angle term
  // in the shader rather than costly transmission.
  const honeyMat = new THREE.MeshPhysicalMaterial({
    color: opts.honey,
    map: honeyGradient(),
    roughness: 0.18,
    clearcoat: 0.5,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.45,
    emissive: opts.honey,
    emissiveIntensity: 1,
  });
  honeyMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      float rim = pow(edge, 2.2);
      totalEmissiveRadiance = mix(totalEmissiveRadiance * 0.05, min(totalEmissiveRadiance * 2.2 + vec3(0.18, 0.1, 0.0), vec3(1.0)), rim);
      diffuseColor.rgb *= mix(0.62, 1.0, rim);`,
    );
  };
  let level = 0.94;
  const honeyGeo = (k: number) => {
    const top = Math.max(0.05, H * 0.8 * k);
    const prof = [
      new THREE.Vector2(0, 0.035),
      new THREE.Vector2(R * 0.8, 0.035),
      new THREE.Vector2(R * 0.93, 0.12),
      new THREE.Vector2(R * 0.955, 0.2),
      new THREE.Vector2(R * 0.955, top + 0.025),
      new THREE.Vector2(R * 0.9, top + 0.004),
      new THREE.Vector2(R * 0.6, top - 0.006),
      new THREE.Vector2(0, top - 0.008),
    ];
    return new THREE.LatheGeometry(prof, 96);
  };
  const honey = new THREE.Mesh(honeyGeo(level), honeyMat);
  group.add(honey);

  // Label, slightly proud of the glass.
  let labelTex = labelTexture(opts.serif, opts.sans, opts.product, opts.weight);
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.85, side: THREE.FrontSide });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, H * 0.41, 128, 1, true, -Math.PI * 0.5, Math.PI), labelMat);
  label.position.y = H * 0.37;
  group.add(label);

  // Brushed gold lid with a knurled edge.
  const lid = new THREE.Group();
  const knurl = knurlTexture();
  knurl.repeat.set(1, 1);
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: 0.32, bumpMap: knurl, bumpScale: 0.6, side: THREE.DoubleSide });
  const lidTopMat = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: 0.22, side: THREE.DoubleSide });
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.84, R * 0.84, 0.26, 128, 1, true), lidMat);
  side.position.y = 0.13;
  const top = new THREE.Mesh(new THREE.CircleGeometry(R * 0.84, 96), lidTopMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.26;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.84, 0.02, 12, 128), lidTopMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.26;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(R * 0.84, 64), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.6, side: THREE.DoubleSide }));
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.2;
  lid.add(side, top, rim, inner);
  lid.traverse((o) => (o.castShadow = true));
  lid.position.y = H * 0.93;
  group.add(lid);

  return {
    group,
    lid,
    setHoney(hex) {
      honeyMat.color.set(hex);
      honeyMat.emissive.set(hex);
    },
    setLevel(k) {
      if (Math.abs(k - level) < 0.004) return;
      level = k;
      honey.geometry.dispose();
      honey.geometry = honeyGeo(k);
    },
    setLabel(product, weight) {
      labelTex.dispose();
      labelTex = labelTexture(opts.serif, opts.sans, product, weight);
      labelMat.map = labelTex;
      labelMat.needsUpdate = true;
    },
  };
}

/* ------------------------- studio scene ------------------------- */

export function studio(canvas: HTMLCanvasElement, opts: { exposure?: number; preserve?: boolean; turn?: number; blur?: number; stumpR?: number; leaves?: number } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.preserve });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = opts.exposure ?? 1;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  // Forest light and a soft, out-of-focus forest behind.
  const ready = setForest(r, scene, { turn: opts.turn, blur: opts.blur, light: 0.95, bg: 0.95 });
  // Sun slanting through the canopy from behind-left: warm rim light and long soft shadows.
  const key = new THREE.DirectionalLight(0xffe2b0, 2.4);
  key.position.set(-5, 7, -2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera;
  sc.left = -4;
  sc.right = 4;
  sc.top = 4;
  sc.bottom = -4;
  scene.add(key);
  // Soft fill from the camera side so the label reads.
  const fill = new THREE.DirectionalLight(0xfff4e0, 0.7);
  fill.position.set(3, 3, 8);
  scene.add(fill);
  const back = new THREE.PointLight(0xffb347, 10, 8, 2);
  back.position.set(1.5, 2.2, -2.4);
  scene.add(back);
  const ground = stump(opts.stumpR ?? 2.7);
  scene.add(ground);
  if (opts.leaves) ground.add(fallenLeaves(opts.leaves, opts.stumpR ?? 2.7, JAR.R + 0.35, 7));
  return { r, scene, pm, key, back, ready };
}

function sizeTo(canvas: HTMLCanvasElement, r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  r.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}

/* ------------------------- product view ------------------------- */

/** A closed jar on a turntable; drag to turn. `still` renders one frame for screenshots. */
export function createProductView(canvas: HTMLCanvasElement, o: { serif: string; sans: string; product: string; weight: string; honey: string; reduce: boolean; still?: boolean }) {
  const rich = o.still || window.innerWidth > 900;
  const { r, scene, pm, ready } = studio(canvas, { preserve: o.still, stumpR: 2.5, leaves: 9, turn: 4.8 });
  if (o.still) r.setPixelRatio(2);
  const jar = buildJar({ ...o, rich });
  jar.group.position.y = 0;
  scene.add(jar.group);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  cam.position.set(0, 1.6, 10);
  const target = new THREE.Vector3(0, 1.0, 0);
  cam.lookAt(target);
  const controls = o.still ? null : new OrbitControls(cam, canvas);
  if (controls) {
    controls.target.copy(target);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minPolarAngle = 1.0;
    controls.maxPolarAngle = 1.7;
    controls.autoRotate = !o.reduce;
    controls.autoRotateSpeed = 0.8;
  }
  const tick = () => {
    controls?.update();
    r.render(scene, cam);
  };
  const ro = new ResizeObserver(() => {
    sizeTo(canvas, r, cam);
    tick();
  });
  ro.observe(canvas);
  sizeTo(canvas, r, cam);
  if (!o.still && !o.reduce) r.setAnimationLoop(tick);
  else tick();
  const loaded = ready.then(() => tick());
  return {
    jar,
    ready: loaded,
    render: tick,
    dispose() {
      r.setAnimationLoop(null);
      ro.disconnect();
      controls?.dispose();
      pm.dispose();
      r.dispose();
    },
  };
}

/* --------------------------- hero view --------------------------- */

/** Lid off, honey drizzling from a dipper, a bee that follows the pointer, a piece of comb behind. */
export function createHeroView(canvas: HTMLCanvasElement, o: { serif: string; sans: string; reduce: boolean; preserve?: boolean }) {
  const rich = !!o.preserve || window.innerWidth > 900;
  const { r, scene, pm, ready } = studio(canvas, { exposure: 1.05, preserve: o.preserve, stumpR: 3.3, leaves: 12, turn: 1.6, blur: 0.06 });
  if (o.preserve) r.setPixelRatio(2);
  const jar = buildJar({ serif: o.serif, sans: o.sans, product: "Wild Forest Honey", weight: "500 g", rich, honey: "#b8610a" });
  scene.add(jar.group);
  // Lid set down on the stump, leaning on its edge.
  jar.lid.position.set(-1.55, 0.62, 0.85);
  jar.lid.rotation.set(-0.2, 0.6, -1.25);

  // A fresh hibiscus picked on the way, lying behind the jar.
  const bloom = new THREE.Group();
  bloom.position.set(1.75, 0, -0.7);
  bloom.rotation.y = -0.6;
  scene.add(bloom);
  loadModel("hibiscus").then((m) => {
    const stray: THREE.Object3D[] = [];
    m.scene.traverse((x) => {
      const mesh = x as THREE.Mesh;
      const g = mesh.geometry;
      if (g && (g.index ? g.index.count : g.attributes.position.count) < 100) stray.push(x);
      else if (mesh.isMesh) mesh.castShadow = true;
    });
    stray.forEach((x) => x.removeFromParent());
    bloom.add(popIn(fit(m.scene, 1.9, { floor: true })));
  });

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const look = new THREE.Vector3(0, 1.3, 0);

  // Honey dipper held above the jar, drizzling.
  const dipper = new THREE.Group();
  dipper.position.set(0.1, JAR.H + 0.55, 0.05);
  dipper.rotation.z = -0.32;
  scene.add(dipper);
  const honeyMat = new THREE.MeshPhysicalMaterial({ color: "#c46c0c", roughness: 0.06, clearcoat: 1, emissive: "#b8610a", emissiveIntensity: 0.25 });
  loadModel("honey-dipper").then((m) => {
    m.scene.traverse((x) => ((x as THREE.Mesh).isMesh ? (x.castShadow = true) : null));
    const d = fit(m.scene, 1.9);
    d.position.y = 0.95;
    dipper.add(popIn(d));
  });
  const coat = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), honeyMat);
  coat.scale.set(1, 1.6, 1);
  coat.position.y = 0.16;
  dipper.add(coat);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.045, 1, 20, 1, true), honeyMat);
  scene.add(stream);
  const drops = Array.from({ length: 3 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), honeyMat);
    d.scale.y = 1.6;
    scene.add(d);
    return { d, off: i / 3 };
  });

  // Wild comb leaning behind.
  const comb = new THREE.Group();
  comb.position.set(-1.45, 0, -1.3);
  comb.rotation.set(-0.12, 0.55, -0.08);
  scene.add(comb);
  loadModel("honeycomb").then((m) => {
    m.scene.traverse((x) => {
      const mesh = x as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      mat.color.set(0xe0a54e);
      mat.emissive.set(0x7a3e00);
      mat.emissiveIntensity = 0.3;
      mat.roughness = 0.4;
      mesh.material = mat;
    });
    comb.add(popIn(fit(m.scene, 2, { floor: true })));
  });

  // The bee.
  const bee = new THREE.Group();
  scene.add(bee);
  bee.position.set(1.6, 2.6, 0.8);
  let mixer: THREE.AnimationMixer | null = null;
  loadModel("bee").then((m) => {
    m.scene.traverse((x) => ((x as THREE.Mesh).isMesh ? (x.castShadow = true) : null));
    bee.add(popIn(fit(m.scene, 0.62)));
    mixer = playAll(m.scene, m.animations, 1.3);
  });

  const pointer = new THREE.Vector3(1.6, 2.6, 0.8);
  let pointerOn = false;
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.8);
  const onMove = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    ray.ray.intersectPlane(plane, pointer);
    pointerOn = true;
  };
  const onLeave = () => (pointerOn = false);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);

  const tip = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const loop = new THREE.Vector3();
  const timer = new THREE.Timer();
  const frame = () => {
    timer.update();
    const t = o.reduce ? 1.5 : timer.getElapsed();
    const dt = Math.min(timer.getDelta(), 0.05);
    // Gentle camera breathing.
    const narrow = cam.aspect < 1.05;
    cam.position.set(Math.sin(t * 0.15) * 0.4, (narrow ? 2.6 : 1.95) + Math.sin(t * 0.2) * 0.08, narrow ? 15 : 8.8);
    cam.lookAt(look);

    dipper.rotation.z = -0.32 + Math.sin(t * 0.7) * 0.04;
    dipper.rotation.y = t * 0.5;
    dipper.updateMatrixWorld();
    tip.set(0, 0.06, 0).applyMatrix4(dipper.matrixWorld);
    const surface = JAR.H * 0.8 * 0.94;
    const len = Math.max(0.05, tip.y - surface);
    stream.position.set(tip.x, surface + len / 2, tip.z);
    const wob = 1 + Math.sin(t * 5) * 0.12;
    stream.scale.set(wob, len, wob);
    drops.forEach((d) => {
      const k = (t * 0.7 + d.off) % 1;
      d.d.position.set(tip.x, tip.y - k * len, tip.z);
      d.d.visible = !o.reduce;
    });

    prev.copy(bee.position);
    loop.set(Math.cos(t * 0.7) * 2, 2.1 + Math.sin(t * 1.4) * 0.45, Math.sin(t * 0.7) * 1.3 + 0.3);
    bee.position.lerp(pointerOn ? pointer : loop, pointerOn ? 0.045 : 0.06);
    bee.position.y += Math.sin(t * 9) * 0.008;
    const rr = Math.hypot(bee.position.x, bee.position.z);
    if (rr < 1.35 && bee.position.y < JAR.H + 0.4) {
      bee.position.x *= 1.35 / Math.max(rr, 0.01);
      bee.position.z *= 1.35 / Math.max(rr, 0.01);
    }
    const dir = bee.position.clone().sub(prev);
    if (dir.lengthSq() > 1e-7) bee.lookAt(bee.position.clone().add(dir));
    mixer?.update(o.reduce ? 0 : dt);
    r.render(scene, cam);
  };
  const fitHero = () => {
    sizeTo(canvas, r, cam);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // On wide screens the text sits left, so slide the picture right.
    if (w / h > 1.05) cam.setViewOffset(w, h, -w * 0.27, h * 0.02, w, h);
    else cam.setViewOffset(w, h, w * 0.04, h * 0.22, w, h);
  };
  const ro = new ResizeObserver(() => {
    fitHero();
    frame();
  });
  ro.observe(canvas);
  fitHero();
  ready.then(() => frame());
  const io = new IntersectionObserver(([e]) => {
    if (o.reduce) return frame();
    r.setAnimationLoop(e.isIntersecting ? frame : null);
  });
  io.observe(canvas);
  return {
    render: frame,
    dispose() {
      r.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      timer.dispose();
      pm.dispose();
      r.dispose();
    },
  };
}

/* --------------------------- trio still --------------------------- */

/** Three closed jars side by side, for the editorial stills. Renders once. */
export async function renderTrio(canvas: HTMLCanvasElement, fonts: { serif: string; sans: string }, items: { product: string; weight: string; honey: string }[]) {
  const { r, scene, pm, ready } = studio(canvas, { preserve: true, stumpR: 4.4, leaves: 14, turn: 5.6 });
  r.setPixelRatio(2);
  const xs = [-2.15, 0, 2.15];
  const zs = [-0.5, 0.35, -0.5];
  items.slice(0, 3).forEach((it, i) => {
    const jar = buildJar({ ...fonts, ...it, rich: true });
    jar.group.position.set(xs[i], 0, zs[i]);
    jar.group.rotation.y = -xs[i] * 0.12;
    if (i !== 1) jar.group.scale.setScalar(0.86);
    scene.add(jar.group);
  });
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  cam.position.set(0, 1.8, 10.2);
  sizeTo(canvas, r, cam);
  cam.lookAt(0, 1.05, 0);
  await ready;
  r.render(scene, cam);
  return () => {
    pm.dispose();
    r.dispose();
  };
}
