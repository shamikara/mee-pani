/*
 * Scroll story for Mee Pani: a bee flies over a garden photo, lands on a cosmos flower and sips, flies home to a
 * wild hive, the comb fills with honey and the honey is poured into a jar.
 * One continuous scene; `setProgress(0..1)` moves the camera and the bee along it.
 * Models (CC BY, see public/models/CREDITS.md): wild hive,
 * honeycomb, bee, honey dipper. The jar and honey are built in code.
 */
import * as THREE from "three";
import { BeeFlight, beeActions, playHover } from "./bee";
import { frangipaniBranch } from "./flower";
import { createGarden } from "./garden";
import { gardenPhoto } from "@/lib/story";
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

  /* ---------- 1. frangipani ---------- */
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
  // A frangipani branch in flower: the bee visits its front bloom.
  const fBranch = frangipaniBranch(1.25, 2);
  fBranch.group.position.set(0, 0.15, 0);
  fBranch.group.rotation.y = 0.25;
  flower.add(fBranch.group);
  // Two more branches further back, softer in the distance.
  for (const [x, y, z, s, ry, seed] of [
    [-3.0, -0.3, -2.4, 0.95, 1.1, 5],
    [3.2, 0.1, -2.8, 0.9, -0.7, 8],
  ]) {
    const b2 = frangipaniBranch(s, seed);
    b2.group.position.set(x, y, z);
    b2.group.rotation.y = ry;
    flower.add(b2.group);
  }
  flower.updateMatrixWorld(true);
  const bloomFace = fBranch.face.clone().applyMatrix4(fBranch.group.matrixWorld);
  // Where the bee hovers to sip: just in front of and above the bloom.
  const sipAt = bloomFace.clone().add(new THREE.Vector3(0.1, 0.35, 0.4));

  // The garden photograph (if it's there): replaces the branch for chapter 1.
  const garden = createGarden(scene, gardenPhoto, new THREE.Vector3(STATION[0], 1.2, -3));
  let gardenOn = false;
  garden.loaded.then((ok) => {
    gardenOn = ok;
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
  let beeAct: ReturnType<typeof beeActions> | null = null;
  const helpers: { g: THREE.Group; mixer: THREE.AnimationMixer; seed: number; flight: BeeFlight }[] = [];
  const beeFlight = new BeeFlight(bee, { maxSpeed: 9, agility: 5, seed: 1 });
  const pathPoint = new THREE.Vector3();
  const wander = new THREE.Vector3();
  const hoverAt = new THREE.Vector3();
  const landAt = new THREE.Vector3();
  const liftAt = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const helperTarget = new THREE.Vector3();
  loadModel("bee").then((m) => {
    bee.add(popIn(fit(m.scene, 0.7), 700));
    beeAct = beeActions(m.scene, m.animations);
    // A few house bees buzzing around the hive and the comb.
    for (let i = 0; i < 5; i++) {
      loadModel("bee").then((h) => {
        const g = fit(h.scene, 0.45);
        const wrap = new THREE.Group();
        wrap.add(g);
        // Start each house bee at its post by the hive or the comb, not at the scene origin.
        const home = i < 3 ? hive.position : combStation.position;
        wrap.position.set(home.x + Math.cos(i * 1.7) * 1.7, home.y + 0.3, home.z + 1);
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
  const lookNow = new THREE.Vector3(STATION[0], 0.6, 0);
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
    // Camera: chapter 1 in the garden (or at the branch), then it glides from
    // station to station, pausing at each while its chapter is read.
    const narrow = cam.aspect < 0.9;
    const stationX = (() => {
      const stops: [number, number][] = [
        [0.25, 0],
        [0.4, 1],
        [0.52, 1],
        [0.66, 2],
        [0.78, 2],
        [0.92, 3],
      ];
      if (p <= stops[0][0]) return STATION[0];
      for (let n = 1; n < stops.length; n++) {
        const [p0, s0] = stops[n - 1];
        const [p1, s1] = stops[n];
        if (p <= p1) return STATION[s0] + (STATION[s1] - STATION[s0]) * smooth(p0, p1, p);
      }
      return STATION[3];
    })();
    const offset = narrow ? 0 : -1.6; // keep the subject right of the text on wide screens
    camTarget.set(stationX + offset, 1.2, narrow ? 13 : 10);
    look.set(camTarget.x, narrow ? -0.9 : 0.6, 0);
    // In the garden the camera looks straight at the photo and pushes in on one flower,
    // then hands over to the forest once the bee has taken off.
    const zoom = smooth(0.03, 0.15, p);
    const leave = gardenOn ? smooth(0.23, 0.33, p) : 1;
    if (gardenOn && leave < 1) {
      const g = garden.pose(zoom, cam.aspect, narrow);
      camTarget.lerpVectors(g.pos, camTarget, leave);
      look.lerpVectors(g.look, look, leave);
    }
    garden.setOpacity(gardenOn ? 1 - smooth(0.235, 0.3, p) : 0);
    cam.position.lerp(camTarget, reduce ? 1 : Math.min(1, dt * 4));
    lookNow.lerp(look, reduce ? 1 : Math.min(1, dt * 4));
    cam.lookAt(lookNow);
    // Walk through the forest: the trees behind turn slowly as the story moves on.
    const turn = 0.6 + (cam.position.x / STATION[3]) * 1.6;
    scene.backgroundRotation.y = turn;
    scene.environmentRotation.y = turn;
    sun.target.position.set(cam.position.x, 0, 0);
    sun.position.copy(sunDirection(turn)).multiplyScalar(10).add(sun.target.position);

    // Bee: follows the flight path through the stations, steered so she eases and banks.
    const camProgress = (stationX - STATION[0]) / (STATION[3] - STATION[0]);
    path.getPointAt(Math.min(1, camProgress + 0.015), pathPoint);
    let faceAt: THREE.Vector3 | undefined;
    let scale = 1;
    let pinned = false; // true while the bee is placed directly (landing, sitting, lifting off)
    if (gardenOn && p < 0.3) {
      // Chapter 1, garden: fly over the flowers, come to the chosen one, land, sip, lift off.
      const fR = garden.flowerR;
      const f = garden.focus;
      const sitScale = (fR * 0.55) / 0.7; // a bee is about a quarter of a cosmos flower across
      const approach = smooth(0.05, 0.15, p);
      // Drift over the flowers, close to the photo so she never fills the lens.
      wander.set(f.x + Math.sin(t * 0.45) * 2.6 + 1.2, f.y + 1.6 + Math.sin(t * 0.8) * 0.8, f.z + 2.6 + Math.cos(t * 0.35) * 0.8);
      hoverAt.copy(f).add(tmpV.set(fR * 0.15, fR * 0.25, fR * 1.8));
      landAt.copy(f).add(tmpV.set(0, -fR * 0.05, fR * 0.12));
      liftAt.copy(f).add(tmpV.set(fR * 2.5, fR * 2, fR * 4));
      scale = THREE.MathUtils.lerp(1, sitScale, approach);
      const land = smooth(0.155, 0.17, p);
      const lift = smooth(0.225, 0.26, p);
      if (p < 0.155) {
        pathPoint.lerpVectors(wander, hoverAt, approach);
        faceAt = f;
        beeAct?.set("hover");
      } else if (p < 0.225) {
        pinned = true;
        bee.position.lerpVectors(hoverAt, landAt, land);
        bee.quaternion.slerp(garden.landedQ, reduce || dt >= 1 ? 1 : Math.min(1, dt * 6));
        if (land >= 1) bee.quaternion.copy(garden.landedQ);
        beeAct?.set(land < 1 ? "land" : "rest");
      } else if (p < 0.26) {
        pinned = true;
        bee.position.lerpVectors(landAt, liftAt, lift * lift);
        beeAct?.set("takeoff");
      } else {
        // Off toward the hive, growing back to normal size as she leaves the photo.
        pathPoint.lerp(liftAt, 1 - smooth(0.26, 0.3, p));
        scale = THREE.MathUtils.lerp(sitScale, 1, smooth(0.26, 0.3, p));
        beeAct?.set("hover");
      }
    } else if (!gardenOn && p < 0.12) {
      // Chapter 1 without the photo: hover at the frangipani and sip.
      pathPoint.lerp(sipAt, 1 - p / 0.12);
      faceAt = bloomFace;
      beeAct?.set("hover");
    } else beeAct?.set("hover");
    bee.scale.setScalar(scale);
    if (pinned) beeFlight.vel.set(0, 0, 0);
    else if (reduce || dt >= 1) bee.position.copy(pathPoint);
    else beeFlight.step(pathPoint, dt, t, faceAt);
    prevBee.copy(bee.position);
    beeAct?.mixer.update(dt >= 1 ? 0 : dt);

    // Nectar rises from the flower into the bee while she sips.
    if (!gardenOn) {
      const sip = 1 - smooth(0.1, 0.2, p);
      nectarDots.forEach((s) => {
        const life = (t * 0.6 + s.userData.seed) % 1;
        s.position.set(bloomFace.x + Math.sin(s.userData.seed * 9) * 0.12 * (1 - life), bloomFace.y + life * (sipAt.y - bloomFace.y), bloomFace.z + life * (sipAt.z - bloomFace.z));
        s.material.opacity = sip * Math.sin(life * Math.PI) * 0.9;
        s.scale.setScalar(0.16);
      });
    } else {
      // A few glints of pollen around the bee while she sips.
      const sip = smooth(0.17, 0.18, p) * (1 - smooth(0.22, 0.235, p));
      const fR = garden.flowerR;
      nectarDots.forEach((s) => {
        const life = (t * 0.5 + s.userData.seed) % 1;
        const a = s.userData.seed * 17;
        s.position.set(landAt.x + Math.cos(a) * fR * (0.25 + life * 0.5), landAt.y + Math.sin(a) * fR * (0.25 + life * 0.5), landAt.z + fR * 0.1 + life * fR * 0.4);
        s.material.opacity = sip * Math.sin(life * Math.PI) * 0.7;
        s.scale.setScalar(fR * 0.1);
      });
    }

    // Comb lights up with honey in chapter 3.
    const fill = smooth(0.62, 0.76, p);
    for (const m of combMats) m.emissiveIntensity = fill * 0.55;
    combGlow.material.opacity = fill * 0.45;

    // Jar fills in chapter 4.
    const pour = smooth(0.88, 0.99, p);
    const fillK = 0.06 + pour * 0.88;
    jar.setLevel(fillK);
    const level = Hh * fillK;
    dipper.updateMatrixWorld();
    tip.set(0, -0.11, 0).applyMatrix4(dipper.matrixWorld);
    jarStation.worldToLocal(tip);
    drizzle.update(tip, level + 0.01, t, smooth(0.84, 0.89, p));

    // House bees circle the hive and the comb.
    helpers.forEach((h, n) => {
      h.mixer.update(dt);
      const home = n < 3 ? hive.position : combStation.position;
      const a = t * (0.35 + n * 0.06) + h.seed;
      helperTarget.set(home.x + Math.cos(a) * 1.7, home.y + 0.3 + Math.sin(a * 1.3) * 0.5, home.z + 1 + Math.sin(a) * 1.0);
      if (dt >= 1) h.g.position.copy(helperTarget);
      else h.flight.step(helperTarget, dt, t);
      h.g.visible = Math.abs(h.g.position.x - cam.position.x) < 9;
    });

    // Only draw the stations near the camera, so the last one never peeks in.
    for (const g of [flower, hive, combStation, jarStation]) g.visible = Math.abs(g.position.x - cam.position.x) < 9;
    if (gardenOn) flower.visible = false;
    nectar.visible = gardenOn ? p < 0.25 : flower.visible;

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
