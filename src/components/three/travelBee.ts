/*
 * The travelling bee: one 3D bee on a see-through layer over the whole page.
 *
 * Landing spots are ordinary page elements marked data-bee (their box is where
 * and how big the bee should be). As you scroll, the bee rests at one spot,
 * lifts off, flies an arc to the next spot coming up the page, and lands there.
 * While resting it moves with the page, so it stays on its flower or jar lid.
 * Because the bee never leaves the screen, sections change underneath it
 * without the eye noticing a cut.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { beeActions } from "./bee";
import { fit, loadModel } from "./loadModel";

type Pose = "hover" | "top" | "side";
type Spot = { x: number; y: number; size: number; pose: Pose; focus: number; turn: number };

const FOV = 30;
const DIST = 10;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Orientation for each pose. The bee model faces +Z with its back up (+Y). */
function poseQuaternion(pose: Pose, turn: number) {
  const m = new THREE.Matrix4();
  let fwd: THREE.Vector3;
  let up: THREE.Vector3;
  if (pose === "top") {
    // Sitting on a surface that faces us (a flower, the comb): back to the camera, head up.
    fwd = new THREE.Vector3(Math.sin(turn), Math.cos(turn), 0);
    up = new THREE.Vector3(0, 0, 1);
  } else if (pose === "side") {
    // Standing on a lid seen from the side: in profile, facing left toward the text.
    fwd = new THREE.Vector3(-Math.cos(turn), 0, Math.sin(turn)).normalize();
    up = new THREE.Vector3(0, 1, 0.25).normalize();
  } else {
    // Hovering: three-quarter view toward the camera and the text.
    fwd = new THREE.Vector3(-0.65, 0.05, 0.75).normalize();
    up = new THREE.Vector3(0, 1, 0);
  }
  const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
  up = new THREE.Vector3().crossVectors(fwd, right).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(right, up, fwd));
}

export function createTravelBee(canvas: HTMLCanvasElement, reduce: boolean) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x4a5a2a, 0.9));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.4);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffc066, 1.6);
  rim.position.set(3, 2, -4);
  scene.add(rim);
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  cam.position.set(0, 0, DIST);

  const bee = new THREE.Group();
  bee.visible = false;
  scene.add(bee);
  let act: ReturnType<typeof beeActions> | null = null;
  loadModel("bee").then((m) => {
    bee.add(fit(m.scene, 1));
    act = beeActions(m.scene, m.animations);
    bee.visible = true;
  });

  let vw = 1;
  let vh = 1;
  let worldPerPx = 0.01;
  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    r.setSize(vw, vh, false);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
    worldPerPx = (2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / vh;
  };
  resize();
  window.addEventListener("resize", resize);

  // Pointer: in the hero the bee drifts a little toward it.
  const pointer = { x: -1, y: -1, t: -10 };
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.t = performance.now();
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const readSpots = (): Spot[] => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-bee]"));
    return els.map((el) => {
      const b = el.getBoundingClientRect();
      return {
        x: b.left + b.width / 2,
        y: b.top + b.height / 2,
        size: b.width,
        pose: (el.dataset.bee as Pose) || "hover",
        // The scroll position at which this spot sits at the "stage" height of the screen.
        focus: b.top + b.height / 2 + window.scrollY - vh * 0.5,
        turn: Number(el.dataset.beeTurn || 0.3),
      };
    });
  };

  const pos = new THREE.Vector2(vw * 0.7, vh * 0.3); // smoothed screen position
  const vel = new THREE.Vector2();
  let size = 80;
  const flyQ = new THREE.Quaternion();
  const tmpM = new THREE.Matrix4();
  const timer = new THREE.Timer();

  const frame = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    const spots = readSpots();
    if (!spots.length || !bee.children.length) {
      r.render(scene, cam);
      return;
    }
    // Which two spots are we between, and how far along?
    const y = window.scrollY;
    let i = 0;
    while (i < spots.length - 1 && y >= spots[i + 1].focus) i++;
    const a = spots[i];
    const b = spots[Math.min(i + 1, spots.length - 1)];
    const span = Math.max(1, b.focus - Math.max(0, a.focus));
    const along = a === b ? 0 : (y - Math.max(0, a.focus)) / span;
    // Rest at A for the first part, fly, arrive at B and settle before it reaches mid-screen.
    const k = reduce ? (along < 0.5 ? 0 : 1) : smooth(0.28, 0.82, along);

    // Target on screen: along a lifted arc, bigger in the middle as it flies nearer the lens.
    let tx = a.x + (b.x - a.x) * k;
    let ty = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * vh * 0.14;
    const ts = (a.size + (b.size - a.size) * k) * (1 + Math.sin(Math.PI * k) * 0.55);
    // Hovering spots breathe and lean toward the pointer.
    const at = k < 0.5 ? a : b;
    const restW = 1 - Math.min(1, Math.min(k, 1 - k) * 12); // 1 when resting at a spot
    if (at.pose === "hover") {
      tx += Math.sin(t * 1.1) * at.size * 0.25;
      ty += Math.sin(t * 1.7) * at.size * 0.15;
      if (performance.now() - pointer.t < 2500 && pointer.y >= 0) {
        const dx = THREE.MathUtils.clamp(pointer.x - tx, -vw * 0.12, vw * 0.12);
        const dy = THREE.MathUtils.clamp(pointer.y - ty, -vh * 0.12, vh * 0.12);
        tx += dx * 0.35 * restW;
        ty += dy * 0.35 * restW;
      }
    }
    // Landed: exact (it must sit on the flower/lid even while the page moves).
    // Flying: a soft spring for a natural, slightly lagging flight.
    const landed = at.pose !== "hover" && restW > 0.98;
    if (landed || reduce || dt === 0) {
      pos.set(tx, ty);
      vel.set(0, 0);
    } else {
      const stiff = 60;
      const damp = 2 * Math.sqrt(stiff);
      const ax = (tx - pos.x) * stiff - vel.x * damp;
      const ay = (ty - pos.y) * stiff - vel.y * damp;
      vel.x += ax * dt;
      vel.y += ay * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      // Never trail far behind fast scrolling.
      const lag = Math.hypot(tx - pos.x, ty - pos.y);
      if (lag > vh * 0.35) pos.set(tx, ty);
    }
    size += (ts - size) * (landed ? 1 : Math.min(1, dt * 10));

    // Animation state.
    if (act) {
      const leaving = a.pose !== "hover" && k > 0.005 && k < 0.18;
      const arriving = b.pose !== "hover" && k > 0.82 && k < 0.985;
      if (landed) act.set("rest");
      else if (arriving) act.set("land");
      else if (leaving) act.set("takeoff");
      else act.set("hover");
      act.mixer.update(reduce ? 0 : dt);
    }

    // Orientation: pose at a spot, otherwise face the direction of flight (banking into turns).
    const restQ = poseQuaternion(at.pose, at.turn);
    const dir = new THREE.Vector3(b.x - a.x, -(b.y - a.y) + Math.cos(Math.PI * k) * vh * 0.14 * Math.PI, 0);
    if (dir.lengthSq() < 1) dir.set(-1, 0, 0);
    dir.normalize();
    dir.z = 0.45; // three-quarter, so we see the bee, not just its profile
    dir.normalize();
    const bank = THREE.MathUtils.clamp(-vel.x * 0.0006, -0.4, 0.4);
    const up = new THREE.Vector3(Math.sin(bank), Math.cos(bank), 0);
    tmpM.lookAt(dir, new THREE.Vector3(), up);
    flyQ.setFromRotationMatrix(tmpM);
    const target = restW > 0.5 ? restQ : flyQ;
    if (landed || reduce) bee.quaternion.copy(target);
    else bee.quaternion.slerp(target, Math.min(1, dt * 7));

    // Screen → world on the plane the camera looks at.
    bee.position.set((pos.x - vw / 2) * worldPerPx, -(pos.y - vh / 2) * worldPerPx, 0);
    bee.scale.setScalar(Math.max(1, size) * worldPerPx);
    // Hide when its spots are all off screen (e.g. far down the page, after the jar).
    bee.visible = pos.y > -vh * 0.3 && pos.y < vh * 1.3;
    r.render(scene, cam);
  };

  let running = false;
  const start = () => {
    if (running) return;
    running = true;
    timer.update();
    r.setAnimationLoop(frame);
  };
  const stop = () => {
    running = false;
    r.setAnimationLoop(null);
  };
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVis);
  start();

  return {
    dispose() {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      timer.dispose();
      pm.dispose();
      r.dispose();
    },
  };
}
