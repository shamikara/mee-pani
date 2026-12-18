/*
 * The garden opening of the story: a real photograph of a flower garden placed
 * in the 3D scene as a flat plane, always seen straight on so it never
 * distorts. The camera glides from the whole garden into one flower that faces
 * us, where the 3D bee lands.
 */
import * as THREE from "three";

export type GardenPhoto = {
  src: string;
  /** Centre of the flower we zoom into, as fractions of the photo (0,0 top-left). */
  focus: [number, number];
  /** That flower's radius as a fraction of the photo's width. */
  radius: number;
};

const FOV = 32;
const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

export function createGarden(scene: THREE.Scene, photo: GardenPhoto, centre: THREE.Vector3) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  plane.position.copy(centre);
  plane.renderOrder = -1;
  plane.visible = false;
  scene.add(plane);

  let aspect = 1.5; // photo width / height, known once loaded
  const H = 12; // plane height in world units
  const focus = new THREE.Vector3();
  let flowerR = 0.5;

  const place = () => {
    plane.scale.set(H * aspect, H, 1);
    focus.set(centre.x + (photo.focus[0] - 0.5) * H * aspect, centre.y + (0.5 - photo.focus[1]) * H, centre.z);
    flowerR = photo.radius * H * aspect;
  };
  place();

  const loaded = new Promise<boolean>((resolve) => {
    new THREE.TextureLoader().load(
      photo.src,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        mat.map = t;
        mat.needsUpdate = true;
        const img = t.image as { width: number; height: number };
        aspect = img.width / img.height;
        place();
        plane.visible = true;
        resolve(true);
      },
      undefined,
      () => resolve(false),
    );
  });

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();

  /**
   * Camera pose for a zoom amount `z` (0 whole garden … 1 close on the flower).
   * The camera always looks straight at the photo; on wide screens the flower
   * sits right of centre so it clears the chapter text.
   */
  function pose(z: number, viewAspect: number, narrow: boolean) {
    // Distance at which the photo just covers the view (with a little margin).
    const coverH = H / (2 * tanHalf);
    const coverW = (H * aspect) / (2 * tanHalf * viewAspect);
    const far = Math.min(coverH, coverW) * 0.92;
    // Close: the flower fills ~60% of the view's height, but never more than ~75% of its width.
    const near = Math.max(flowerR / (0.6 * tanHalf), flowerR / (0.75 * tanHalf * viewAspect));
    // Zoom in log space: feels like a steady push in, not a slow start and a rush.
    const d = Math.exp(Math.log(far) + (Math.log(near) - Math.log(far)) * z);
    const viewW = 2 * d * tanHalf * viewAspect;
    const viewH = 2 * d * tanHalf;
    // Where the frame centre sits: photo centre when wide, offset from the flower when close.
    const sideShift = narrow ? 0 : viewW * 0.16;
    const upShift = narrow ? -viewH * 0.16 : 0;
    const cx = THREE.MathUtils.lerp(centre.x, focus.x - sideShift, z);
    const cy = THREE.MathUtils.lerp(centre.y, focus.y + upShift, z);
    // Keep the frame inside the photo.
    const halfW = (H * aspect) / 2 - viewW / 2;
    const halfH = H / 2 - viewH / 2;
    pos.set(
      THREE.MathUtils.clamp(cx, centre.x - Math.max(0, halfW), centre.x + Math.max(0, halfW)),
      THREE.MathUtils.clamp(cy, centre.y - Math.max(0, halfH), centre.y + Math.max(0, halfH)),
      centre.z + d,
    );
    look.set(pos.x, pos.y, centre.z);
    return { pos, look, distance: d };
  }

  /** The bee's orientation when sitting on the flower: back to the camera, head up and a little turned. */
  const landedQ = new THREE.Quaternion().setFromRotationMatrix(
    (() => {
      const a = 0.35;
      const fwd = new THREE.Vector3(Math.sin(a), Math.cos(a), 0); // model +Z → head toward the top of the photo
      const up = new THREE.Vector3(0, 0, 1); // model +Y → toward the camera
      const right = new THREE.Vector3().crossVectors(up, fwd);
      return new THREE.Matrix4().makeBasis(right, up, fwd);
    })(),
  );

  return {
    plane,
    loaded,
    pose,
    focus,
    get flowerR() {
      return flowerR;
    },
    landedQ,
    setOpacity(o: number) {
      mat.opacity = o;
      plane.visible = o > 0.001 && !!mat.map;
    },
  };
}
