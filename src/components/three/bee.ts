/*
 * Natural bee flight.
 *
 * The bee model's single clip mixes flying, landing and resting. Looping all of
 * it made the bee drop, fold its wings and sit in mid-air. `hoverClip` keeps
 * only a clean four-second hover and removes the clip's own body movement, so
 * all travel comes from `BeeFlight`: a small steering model with momentum,
 * a little wander, banking into turns and a calm turn of the head.
 */
import * as THREE from "three";

const HOVER_FROM = 46;
const HOVER_TO = 50;

/** A piece of the bee's clip, with the clip's own travel removed (we move the bee ourselves). */
export function cutClip(clips: THREE.AnimationClip[], from: number, to: number, name: string) {
  const src = clips[0];
  if (!src) return null;
  const clip = src.clone();
  clip.name = name;
  clip.tracks = clip.tracks
    .filter((t) => !/^(root_jnt|body_jnt)[^.]*\.position$/.test(t.name))
    .map((t) => t.trim(from, to).shift(-from));
  clip.duration = to - from;
  return clip;
}

/** A seamless hovering loop cut from the bee's clip. */
export function hoverClip(clips: THREE.AnimationClip[]) {
  return cutClip(clips, HOVER_FROM, HOVER_TO, "hover");
}

export type BeeState = "hover" | "land" | "rest" | "takeoff";

/**
 * Hover, land, rest and take off, cut from the bee's own animation, cross-faded as
 * the bee's state changes (land: legs out and wings slowing; rest: still on the
 * flower; take-off: wings start and it lifts).
 */
export function beeActions(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
  const mixer = new THREE.AnimationMixer(root);
  const make = (from: number, to: number, name: BeeState, loop: boolean) => {
    const c = cutClip(clips, from, to, name);
    if (!c) return null;
    const a = mixer.clipAction(c);
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = !loop;
    return a;
  };
  const acts = {
    hover: make(HOVER_FROM, HOVER_TO, "hover", true),
    land: make(7, 9.5, "land", false),
    rest: make(14, 17.5, "rest", true),
    takeoff: make(19.4, 21.2, "takeoff", false),
  };
  let current: BeeState = "hover";
  acts.hover?.play();
  return {
    mixer,
    get state() {
      return current;
    },
    set(next: BeeState) {
      if (next === current) return;
      const from = acts[current];
      const to = acts[next];
      if (!to) return;
      to.reset().play();
      if (from) to.crossFadeFrom(from, 0.35, false);
      current = next;
    },
  };
}

/** Plays the hover loop on a bee model. */
export function playHover(root: THREE.Object3D, clips: THREE.AnimationClip[], speed = 1, offset = 0) {
  const mixer = new THREE.AnimationMixer(root);
  const clip = hoverClip(clips);
  if (clip) {
    const a = mixer.clipAction(clip);
    a.timeScale = speed;
    a.time = offset % clip.duration;
    a.play();
  }
  return mixer;
}

const up = new THREE.Vector3(0, 1, 0);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const roll = new THREE.Quaternion();
const fwd = new THREE.Vector3();
const desired = new THREE.Vector3();
const acc = new THREE.Vector3();
const side = new THREE.Vector3();

export class BeeFlight {
  readonly vel = new THREE.Vector3();
  private bank = 0;
  private seed: number;
  constructor(
    public readonly obj: THREE.Object3D,
    o: { maxSpeed?: number; agility?: number; seed?: number } = {},
  ) {
    this.maxSpeed = o.maxSpeed ?? 2.6;
    this.agility = o.agility ?? 3.2;
    this.seed = o.seed ?? Math.random() * 100;
  }
  maxSpeed: number;
  agility: number;

  /**
   * Fly toward `target`. Near the target the bee slows and hovers, drifting a little,
   * and turns to face `faceWhenHovering` (e.g. the camera or the flower) instead of its travel.
   */
  step(target: THREE.Vector3, dt: number, t: number, faceWhenHovering?: THREE.Vector3) {
    if (dt <= 0) return;
    const p = this.obj.position;
    // A slow figure-of-eight drift so hovering never looks frozen.
    const s = this.seed;
    desired.set(Math.sin(t * 1.3 + s) * 0.12, Math.sin(t * 2.1 + s * 2) * 0.07, Math.cos(t * 1.1 + s) * 0.1).add(target).sub(p);
    const dist = desired.length();
    // Arrive: full speed far away, easing to a stop near the target.
    const speed = this.maxSpeed * Math.min(1, dist / 1.2);
    desired.setLength(speed);
    acc.copy(desired).sub(this.vel).multiplyScalar(this.agility);
    this.vel.addScaledVector(acc, dt);
    p.addScaledVector(this.vel, dt);

    // Face travel when moving; face the point of interest when hovering. Turn smoothly.
    const v = this.vel.length();
    const moving = THREE.MathUtils.smoothstep(v, 0.25, 0.9);
    fwd.copy(this.vel).normalize();
    if (faceWhenHovering) {
      const look = faceWhenHovering.clone().sub(p);
      look.y *= 0.3;
      look.normalize();
      fwd.lerp(look, 1 - moving).normalize();
    }
    if (fwd.lengthSq() < 1e-6) return;
    fwd.y = THREE.MathUtils.clamp(fwd.y, -0.45, 0.45);
    fwd.normalize();
    // Bank into turns: sideways acceleration tips the bee.
    side.crossVectors(up, fwd).normalize();
    const lateral = acc.dot(side);
    this.bank += (THREE.MathUtils.clamp(-lateral * 0.05, -0.5, 0.5) - this.bank) * Math.min(1, dt * 4);
    tmpM.lookAt(fwd, new THREE.Vector3(), up);
    tmpQ.setFromRotationMatrix(tmpM);
    roll.setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.bank);
    tmpQ.multiply(roll);
    this.obj.quaternion.slerp(tmpQ, Math.min(1, dt * (2 + moving * 4)));
  }
}
