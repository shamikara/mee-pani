/*
 * A photo-style 3D honey jar: turned glass with a shoulder and threaded neck,
 * refracting amber honey, a brushed gold lid and a printed paper label.
 * Used for the hero (lid off, dipper drizzling, bee flying), the product pages
 * (lid on, turntable) and the stills rendered for the shop grid.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { canopy, contactShadow, fallenLeaves, setForest, stump, sunDirection } from "./forest";
import { BeeFlight, playHover } from "./bee";
import { Drizzle, dipperCoat, honeyMaterial } from "./honey";
import { fit, loadModel, popIn } from "./loadModel";
import { ageLabel, glassWear, honeyInclusions, rippleTop } from "./wear";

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
  ageLabel(c, W, H, product.length);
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
  lidShade: THREE.Mesh;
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
  // Smudges, fingerprints and a little dust make the glass read as handled glass.
  const wear = glassWear();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 1,
    roughnessMap: wear.roughnessMap,
    alphaMap: wear.alphaMap,
    metalness: 0,
    transparent: true,
    opacity: opts.rich ? 0.2 : 0.22,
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
  // Honey: deep amber in the middle, glowing gold where it's thin (see honey.ts).
  const honeyMat = honeyMaterial(opts.honey, { map: honeyGradient() });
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
    return rippleTop(new THREE.LatheGeometry(prof, 96), top);
  };
  const honey = new THREE.Mesh(honeyGeo(level), honeyMat);
  group.add(honey);
  // Air bubbles against the glass and specks of wax on top: it's raw honey.
  const bits = honeyInclusions(R);
  bits.place(H * 0.8 * level);
  group.add(bits.group);

  // Label, slightly proud of the glass.
  let labelTex = labelTexture(opts.serif, opts.sans, opts.product, opts.weight);
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.85, side: THREE.FrontSide });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, H * 0.41, 128, 1, true, -Math.PI * 0.5, Math.PI), labelMat);
  label.position.y = H * 0.37;
  // Applied by hand: a touch crooked.
  label.rotation.set(0, 0.05, 0.012);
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
  const inner = new THREE.Mesh(new THREE.CircleGeometry(R * 0.84, 64), new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.75, side: THREE.DoubleSide }));
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.2;
  lid.add(side, top, rim, inner);
  lid.traverse((o) => (o.castShadow = true));
  lid.position.y = H * 0.93;
  group.add(lid);

  // Soft contact shadow so the jar sits on whatever it stands on.
  const shade = contactShadow(R * 1.5, 0.55);
  shade.position.y = 0.004;
  group.add(shade);
  // And one that travels with the lid.
  const lidShade = contactShadow(R * 1.2, 0.4);
  lidShade.name = "lidShade";

  return {
    group,
    lid,
    lidShade,
    setHoney(hex) {
      honeyMat.color.set(hex);
      honeyMat.emissive.set(hex);
    },
    setLevel(k) {
      if (Math.abs(k - level) < 0.004) return;
      level = k;
      honey.geometry.dispose();
      honey.geometry = honeyGeo(k);
      bits.place(H * 0.8 * k);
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
  // Sun from where it really is in the forest photo, through a canopy of leaves.
  const turn = opts.turn ?? 1.75;
  const sun = sunDirection(turn);
  const key = new THREE.DirectionalLight(0xffe2b0, 2.6);
  key.position.copy(sun).multiplyScalar(12);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera;
  sc.left = -5;
  sc.right = 5;
  sc.top = 5;
  sc.bottom = -5;
  sc.near = 1;
  sc.far = 30;
  scene.add(key);
  const leaves = canopy(sun);
  scene.add(leaves.plane);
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
  return { r, scene, pm, key, back, ready, leaves };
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
  // Shop photos are framed tighter than the live product view.
  if (o.still) cam.position.set(0, 1.55, 8.9);
  else cam.position.set(0, 1.6, 10);
  const target = new THREE.Vector3(0, o.still ? 1.02 : 1.0, 0);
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
    scene,
    camera: cam,
    renderer: r,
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
  const { r, scene, pm, ready, leaves } = studio(canvas, { exposure: 1.05, preserve: o.preserve, stumpR: 3.3, leaves: 12, turn: 1.6, blur: 0.06 });
  if (o.preserve) r.setPixelRatio(2);
  const jar = buildJar({ serif: o.serif, sans: o.sans, product: "Wild Forest Honey", weight: "500 g", rich, honey: "#b8610a" });
  scene.add(jar.group);
  // Lid set down on the stump, leaning on its edge.
  jar.lid.position.set(-1.55, 0.62, 0.85);
  jar.lid.rotation.set(-0.2, 0.6, -1.25);
  jar.lidShade.position.set(-1.3, 0.004, 0.75);
  jar.lidShade.scale.set(0.8, 1, 0.55);
  scene.add(jar.lidShade);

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

  // Honey dipper held above the jar, grooved head down, drizzling.
  const HEAD_R = 0.165;
  const HEAD_L = 0.54;
  const dipper = new THREE.Group();
  dipper.position.set(0.12, JAR.H + 0.42, 0.05);
  dipper.rotation.z = -0.28;
  scene.add(dipper);
  // Thread and coat share one translucent honey so they match.
  const threadMat = honeyMaterial("#b8610a", { thin: true, opacity: 0.88 });
  const coatMat = threadMat;
  loadModel("honey-dipper").then((m) => {
    m.scene.traverse((x) => ((x as THREE.Mesh).isMesh ? (x.castShadow = true) : null));
    const d = fit(m.scene, 1.9);
    d.rotation.x = Math.PI; // the model is built head-up
    d.position.y = 0.95;
    dipper.add(popIn(d));
  });
  dipper.add(dipperCoat(coatMat, HEAD_R, HEAD_L));
  const drizzle = new Drizzle(threadMat, 1, honeyMaterial("#b8610a"));
  scene.add(drizzle.group);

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

  // The bee: hovers about, visits the flower and the comb, and comes to see your pointer.
  const bee = new THREE.Group();
  scene.add(bee);
  bee.position.set(2.4, 2.4, 1.2);
  const flight = new BeeFlight(bee, { maxSpeed: 2.4, agility: 2.6, seed: 3 });
  let mixer: THREE.AnimationMixer | null = null;
  loadModel("bee").then((m) => {
    m.scene.traverse((x) => ((x as THREE.Mesh).isMesh ? (x.castShadow = true) : null));
    bee.add(popIn(fit(m.scene, 0.62)));
    mixer = playHover(m.scene, m.animations, 1);
  });
  // Places she likes to visit when nobody is pointing: the flower, the comb, the honey.
  const visits = [
    { at: new THREE.Vector3(1.85, 1.55, -0.25), face: new THREE.Vector3(1.75, 1.2, -0.7) },
    { at: new THREE.Vector3(-0.9, 1.75, -0.3), face: new THREE.Vector3(-1.45, 1.2, -1.3) },
    { at: new THREE.Vector3(0.55, JAR.H + 0.55, 0.9), face: new THREE.Vector3(0, JAR.H * 0.75, 0) },
    { at: new THREE.Vector3(2.2, 2.6, 1.4), face: new THREE.Vector3(0, 2.2, 9) },
  ];

  const pointer = new THREE.Vector3();
  const target = new THREE.Vector3();
  const camFace = new THREE.Vector3();
  let pointerSeen = -10;
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.1);
  // Listen on the window so the bee keeps following over the text too.
  const onMove = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom) return;
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(plane, pointer)) return;
    pointerSeen = timer.getElapsed();
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const tip = new THREE.Vector3();
  const timer = new THREE.Timer();
  const frame = () => {
    timer.update();
    const t = o.reduce ? 1.5 : timer.getElapsed();
    const dt = o.reduce ? 0 : Math.min(timer.getDelta(), 0.05);
    // Gentle camera breathing.
    const narrow = cam.aspect < 1.05;
    cam.position.set(Math.sin(t * 0.15) * 0.4, (narrow ? 2.6 : 1.95) + Math.sin(t * 0.2) * 0.08, narrow ? 15 : 8.8);
    cam.lookAt(look);
    camFace.copy(cam.position);

    leaves.sway(t);
    // Dipper turns slowly, the way you'd hold it to keep the honey from running off.
    dipper.rotation.z = -0.28 + Math.sin(t * 0.6) * 0.03;
    dipper.rotation.y = Math.sin(t * 0.45) * 0.9;
    dipper.updateMatrixWorld();
    tip.set(0, -0.2 * HEAD_L, 0).applyMatrix4(dipper.matrixWorld);
    drizzle.update(tip, JAR.H * 0.8 * 0.94 + 0.01, t);

    // Bee: follow the pointer for a while after it moves, otherwise make the rounds.
    const following = t - pointerSeen < 2.5;
    let face: THREE.Vector3 | undefined;
    if (following) {
      // Hover just beside the pointer rather than on it, and stay out of the jar and the stump.
      target.copy(pointer).add(new THREE.Vector3(0.28, 0.12, 0));
      target.x = THREE.MathUtils.clamp(target.x, -3.2, 3.6);
      target.y = THREE.MathUtils.clamp(target.y, 0.55, 3.6);
      face = camFace;
    } else {
      const v = visits[Math.floor(t / 4.5) % visits.length];
      target.copy(v.at);
      face = v.face;
    }
    const rr = Math.hypot(target.x, target.z);
    if (rr < 1.4 && target.y < JAR.H + 0.45) {
      const k = 1.4 / Math.max(rr, 0.01);
      target.x *= k;
      target.z = rr < 0.05 ? 1.4 : target.z * k;
    }
    flight.step(target, dt, t, face);
    // Never fly through the jar.
    const br = Math.hypot(bee.position.x, bee.position.z);
    if (br < 1.25 && bee.position.y < JAR.H + 0.35) {
      bee.position.x *= 1.25 / Math.max(br, 0.01);
      bee.position.z *= 1.25 / Math.max(br, 0.01);
    }
    mixer?.update(dt);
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
      window.removeEventListener("pointermove", onMove);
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
