/*
 * Scroll story for Mee Pani: a bee sips nectar from a hibiscus, flies home to a
 * wild hive, the comb fills with honey and the honey is poured into a jar.
 * One continuous scene; `setProgress(0..1)` moves the camera and the bee along it.
 * Models (CC BY / CC0, see public/lab/models/CREDITS.md): hibiscus, wild hive,
 * honeycomb, bee, honey dipper. The jar and honey are built in code.
 */
import * as THREE from "three";
import { BeeFlight, playHover } from "./bee";
import { setForest, stump, sunDirection } from "./forest";
import { Drizzle, dipperCoat, honeyMaterial } from "./honey";
import { fit, glowSprite, loadModel, popIn } from "../three/loadModel";
import { buildJar, JAR } from "./jar";

/** Where each chapter happens along the x axis. */
const STATION = [0, 13, 26, 39];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createStory(canvas: HTMLCanvasElement, fonts: { serif: string; sans: string }, reduce: boolean) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  const ready = setForest(r, scene, { blur: 0.09, bg: 0.85, light: 0.9, turn: 0.6 });
  scene.add(new THREE.HemisphereLight(0xfff2d6, 0x3a5a2a, 0.6));
  const sun = new THREE.DirectionalLight(0xffe7b8, 2.2);
  sun.position.set(4, 8, 6);
  sun.target = new THREE.Object3D();
  scene.add(sun, sun.target);

  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  /* ---------- 1. hibiscus ---------- */
  const flower = new THREE.Group();
  flower.position.set(STATION[0], -0.4, 0);
  scene.add(flower);
  const nectar = new THREE.Group();
  scene.add(nectar);
  const nectarDots = Array.from({ length: 24 }, (_, i) => {
    const s = glowSprite("#ffd36b", 0.16, 0.9);
    s.userData.seed = i * 0.37;
    nectar.add(s);
    return s;
  });
  loadModel("hibiscus").then((m) => {
    // Drop the tiny colour-chart card that came with the scan.
    const stray: THREE.Object3D[] = [];
    m.scene.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (g && (g.index ? g.index.count : g.attributes.position.count) < 100) stray.push(o);
    });
    stray.forEach((o) => o.removeFromParent());
    const main = fit(m.scene, 3.2);
    flower.add(popIn(main, 900));
    for (const [x, y, z, s, ry] of [
      [-2.2, -0.6, -1.6, 0.7, 1.2],
      [2.4, -0.3, -2.2, 0.6, -0.8],
    ]) {
      const c = fit(m.scene.clone(), 3.2 * s);
      c.position.set(x, y, z);
      c.rotation.y = ry;
      flower.add(popIn(c, 900));
    }
    render();
  });

  /* ---------- 2. wild hive on a branch ---------- */
  const hive = new THREE.Group();
  hive.position.set(STATION[1], 0.6, -1);
  scene.add(hive);
  // A gnarled branch: a bent tube with a slight taper, so it doesn't read as a pole.
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.95 });
  const limb = new THREE.CatmullRomCurve3([new THREE.Vector3(-5, 2.9, -1.2), new THREE.Vector3(-1.5, 2.25, -0.4), new THREE.Vector3(0.4, 2.05, -0.2), new THREE.Vector3(3.5, 2.4, -0.8), new THREE.Vector3(6, 3.1, -1.6)]);
  const branch = new THREE.Mesh(new THREE.TubeGeometry(limb, 64, 0.11, 10), bark);
  hive.add(branch);
  const twig = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(2.2, 2.25, -0.5), new THREE.Vector3(2.9, 2.9, -0.4), new THREE.Vector3(3.3, 3.6, -0.6)]), 24, 0.05, 8), bark);
  hive.add(twig);
  loadModel("wild-hive").then((m) => {
    const h = fit(m.scene, 3.4);
    h.position.y = 0.2;
    hive.add(popIn(h, 900));
    render();
  });

  /* ---------- 3. honeycomb filling with honey ---------- */
  const combStation = new THREE.Group();
  combStation.position.set(STATION[2], 0, 0);
  scene.add(combStation);
  const combMats: THREE.MeshStandardMaterial[] = [];
  loadModel("honeycomb").then((m) => {
    m.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Our own copy of the material, so the hero's comb isn't affected.
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      mat.color.set(0xd8a24a);
      mat.emissive.set(0xff9a10);
      mat.emissiveIntensity = 0;
      mesh.material = mat;
      combMats.push(mat);
    });
    const c = fit(m.scene, 3.6);
    c.rotation.set(0.1, -0.35, 0);
    combStation.add(popIn(c, 900));
    render();
  });
  const combGlow = glowSprite("#ffb43a", 7, 0);
  combGlow.position.z = -1;
  combStation.add(combGlow);

  /* ---------- 4. the jar ---------- */
  const jarStation = new THREE.Group();
  jarStation.position.set(STATION[3], -1.3, 0);
  scene.add(jarStation);
  const Hh = JAR.H * 0.8;
  const jar = buildJar({ ...fonts, product: "Wild Forest Honey", weight: "500 g", rich: window.innerWidth > 900, honey: "#b8610a" });
  jar.lid.position.set(1.35, 0.5, 0.4);
  jar.lid.rotation.set(0.1, 0.4, 1.2);
  jar.lidShade.position.set(1.15, 0.004, 0.35);
  jar.lidShade.scale.set(0.8, 1, 0.55);
  jarStation.add(jar.lidShade);
  jarStation.add(jar.group);
  jarStation.add(stump(2.6));
  // Thread and coat share one translucent honey so they match.
  const threadMat = honeyMaterial("#b8610a", { thin: true, opacity: 0.88 });
  const coatMat = threadMat;
  const drizzle = new Drizzle(threadMat, 1, honeyMaterial("#b8610a"));
  jarStation.add(drizzle.group);
  const dipper = new THREE.Group();
  dipper.position.set(0.15, JAR.H + 0.45, 0);
  dipper.rotation.z = -0.4;
  jarStation.add(dipper);
  loadModel("honey-dipper").then((m) => {
    const d = fit(m.scene, 1.9);
    d.rotation.x = Math.PI; // the model is built head-up
    d.position.y = 0.95;
    dipper.add(popIn(d, 900));
    render();
  });
  dipper.add(dipperCoat(coatMat, 0.165, 0.54));

  /* ---------- the bee ---------- */
  const bee = new THREE.Group();
  scene.add(bee);
  let beeMixer: THREE.AnimationMixer | null = null;
  const helpers: { g: THREE.Group; mixer: THREE.AnimationMixer; seed: number; flight: BeeFlight }[] = [];
  const beeFlight = new BeeFlight(bee, { maxSpeed: 9, agility: 5, seed: 1 });
  const pathPoint = new THREE.Vector3();
  const helperTarget = new THREE.Vector3();
  loadModel("bee").then((m) => {
    bee.add(popIn(fit(m.scene, 0.7), 700));
    beeMixer = playHover(m.scene, m.animations, 1);
    // A few house bees buzzing around the hive and the comb.
    for (let i = 0; i < 5; i++) {
      loadModel("bee").then((h) => {
        const g = fit(h.scene, 0.45);
        const wrap = new THREE.Group();
        wrap.add(g);
        scene.add(wrap);
        helpers.push({ g: wrap, mixer: playHover(h.scene, h.animations, 0.9 + i * 0.07, i * 0.7), seed: i * 1.7, flight: new BeeFlight(wrap, { maxSpeed: 1.8, agility: 2, seed: i * 5 }) });
      });
    }
    render();
  });
  // Flight path: flower → hive → comb → jar.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(STATION[0] + 0.3, 0.9, 0.6),
    new THREE.Vector3(STATION[0] + 3, 2.4, 1),
    new THREE.Vector3(STATION[1] - 2.5, 1.8, 1.2),
    new THREE.Vector3(STATION[1] + 0.9, 0.3, 0.9),
    new THREE.Vector3(STATION[2] - 2.6, 1.5, 1.4),
    new THREE.Vector3(STATION[2] + 1.6, 1.4, 1.3),
    new THREE.Vector3(STATION[3] - 2, 2.4, 1.2),
    new THREE.Vector3(STATION[3] + 1.9, 1.3, 1.4),
  ]);

  /* ---------- progress → scene ---------- */
  let progress = 0;
  const camTarget = new THREE.Vector3();
  const look = new THREE.Vector3();
  const prevBee = new THREE.Vector3();
  const tip = new THREE.Vector3();

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };

  const update = (t: number, dt: number) => {
    const p = progress;
    // Camera glides between the four stations, pausing at each.
    const seg = p * 3;
    const i = Math.min(2, Math.floor(seg));
    const k = smooth(0.35, 0.95, seg - i);
    const x = STATION[i] + (STATION[i + 1] - STATION[i]) * k;
    const narrow = cam.aspect < 0.9;
    const offset = narrow ? 0 : -1.6; // keep the subject right of the text on wide screens
    camTarget.set(x + offset, 1.2, narrow ? 13 : 10);
    cam.position.lerp(camTarget, reduce ? 1 : Math.min(1, dt * 4));
    look.set(cam.position.x, narrow ? -0.9 : 0.6, 0);
    cam.lookAt(look);
    // Walk through the forest: the trees behind turn slowly as the story moves on.
    const turn = 0.6 + (cam.position.x / STATION[3]) * 1.6;
    scene.backgroundRotation.y = turn;
    scene.environmentRotation.y = turn;
    sun.target.position.set(cam.position.x, 0, 0);
    sun.position.copy(sunDirection(turn)).multiplyScalar(10).add(sun.target.position);

    // Bee follows the path (steered, so she eases and banks instead of snapping).
    const bp = Math.min(1, Math.max(0, p * 1.02));
    path.getPointAt(bp, pathPoint);
    let faceAt: THREE.Vector3 | undefined;
    if (p < 0.12) {
      // Chapter 1: hover at the flower and sip.
      pathPoint.lerp(new THREE.Vector3(STATION[0] + 0.25, 0.8, 0.55), 1 - p / 0.12);
      faceAt = new THREE.Vector3(STATION[0], 0.4, 0);
    }
    if (reduce || dt >= 1) {
      bee.position.copy(pathPoint);
    } else beeFlight.step(pathPoint, dt, t, faceAt);
    prevBee.copy(bee.position);
    beeMixer?.update(dt);

    // Nectar rises from the flower into the bee while she sips.
    const sip = 1 - smooth(0.1, 0.2, p);
    nectarDots.forEach((s) => {
      const life = (t * 0.6 + s.userData.seed) % 1;
      s.position.set(STATION[0] + 0.2 + Math.sin(s.userData.seed * 9) * 0.15 * (1 - life), 0.1 + life * 0.65, 0.5);
      s.material.opacity = sip * Math.sin(life * Math.PI) * 0.9;
    });

    // Comb lights up with honey in chapter 3.
    const fill = smooth(0.55, 0.72, p);
    for (const m of combMats) m.emissiveIntensity = fill * 0.55;
    combGlow.material.opacity = fill * 0.45;

    // Jar fills in chapter 4.
    const pour = smooth(0.8, 0.98, p);
    const fillK = 0.06 + pour * 0.88;
    jar.setLevel(fillK);
    const level = Hh * fillK;
    dipper.updateMatrixWorld();
    tip.set(0, -0.11, 0).applyMatrix4(dipper.matrixWorld);
    jarStation.worldToLocal(tip);
    drizzle.update(tip, level + 0.01, t, smooth(0.76, 0.82, p));

    // House bees circle the hive and the comb.
    helpers.forEach((h, n) => {
      h.mixer.update(dt);
      const home = n < 3 ? hive.position : combStation.position;
      const a = t * (0.35 + n * 0.06) + h.seed;
      helperTarget.set(home.x + Math.cos(a) * 1.7, home.y + 0.3 + Math.sin(a * 1.3) * 0.5, home.z + 1 + Math.sin(a) * 1.0);
      if (dt >= 1) h.g.position.copy(helperTarget);
      else h.flight.step(helperTarget, dt, t);
    });

    // Only draw the stations near the camera, so the last one never peeks in.
    for (const g of [flower, hive, combStation, jarStation]) g.visible = Math.abs(g.position.x - cam.position.x) < 9;
    nectar.visible = flower.visible;

    r.render(scene, cam);
  };

  const timer = new THREE.Timer();
  let running = false;
  const loop = () => {
    timer.update();
    update(timer.getElapsed(), Math.min(timer.getDelta(), 0.05));
  };
  const render = () => {
    if (!running) update(reduce ? 0 : timer.getElapsed(), 1);
  };
  const ro = new ResizeObserver(() => {
    resize();
    render();
  });
  ro.observe(canvas);
  resize();
  const io = new IntersectionObserver(([e]) => {
    running = e.isIntersecting && !reduce;
    if (running) {
      timer.update();
      r.setAnimationLoop(loop);
    } else r.setAnimationLoop(null);
  });
  io.observe(canvas);
  cam.position.set(STATION[0] - 1.6, 1.2, 10);
  ready.then(() => render());

  return {
    setProgress(p: number) {
      progress = p;
      render();
    },
    dispose() {
      r.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      timer.dispose();
      pm.dispose();
      r.dispose();
    },
  };
}
