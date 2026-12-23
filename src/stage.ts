import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as M from "./models";

/** One WebGL renderer draws every page and copies the picture into that page's own canvas, so pages
 *  can slide over each other like paper while words sit above and below the objects. */
export interface Frame {
  t: number;
  dt: number;
  /** -1 while the page is still below the screen, 0 once it has arrived */
  enter: number;
  pointer: { x: number; y: number; on: boolean };
}
export interface View {
  resize(w: number, h: number): void;
  draw(f: Frame): void;
  /** compile this page's shaders in the background, so arriving at it never stutters */
  warm(): Promise<unknown>;
}

const FOV = 26, DIST = 14, TALL = 2 * DIST * Math.tan((FOV * Math.PI) / 360);
const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);

export class Stage {
  private gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  private env: THREE.Texture;
  private dpr = Math.min(devicePixelRatio, 1.75);

  constructor() {
    this.gl.toneMapping = THREE.NeutralToneMapping;
    this.gl.toneMappingExposure = 1.02;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.env = new THREE.PMREMGenerator(this.gl).fromScene(new RoomEnvironment(), 0.03).texture;
  }

  resize(w: number, h: number) { this.gl.setPixelRatio(this.dpr); this.gl.setSize(w, h, false); }

  /** Drop the resolution a step on machines that cannot keep up. */
  coarser() { if (this.dpr <= 0.8) return false; this.dpr = Math.max(0.8, this.dpr - 0.3); return true; }

  private world(shadow: boolean) {
    const s = new THREE.Scene(); s.environment = this.env; s.environmentIntensity = 0.62;
    const key = new THREE.DirectionalLight("#fff4e2", 2.5); key.position.set(-3.5, 7, 6);
    if (shadow) {
      key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.03; key.shadow.bias = -0.0004;
      Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 20 });
    }
    const rim = new THREE.DirectionalLight("#dfe9ff", 1.1); rim.position.set(5, 2, -4);
    s.add(key, key.target, rim);
    return { s, key };
  }

  private paint(s: THREE.Scene, cam: THREE.Camera, to: HTMLCanvasElement) {
    this.gl.render(s, cam);
    const W = this.gl.domElement.width, H = this.gl.domElement.height, g = to.getContext("2d")!;
    if (to.width !== W || to.height !== H) { to.width = W; to.height = H; } else g.clearRect(0, 0, W, H);
    g.drawImage(this.gl.domElement, 0, 0);
  }

  /** A flagship page: one object, resting on a soft shadow, beside its words. */
  feature(canvas: HTMLCanvasElement, name: "protein" | "chip" | "heart" | "laptop" | "robot" | "pitch" | "ghana" | "earth", data: M.Data, left: boolean): View {
    const { s, key } = this.world(true), cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
    const model = { protein: () => M.protein(data), chip: M.chip, heart: () => M.heart(), laptop: M.laptop, robot: M.robot, pitch: () => M.pitch(data), ghana: () => M.ghana(data), earth: () => M.earth(data, true) }[name]();
    // how high the camera looks from, where the floor is, and how large the object sits
    const [lift, floor, size] = ({ protein: [0.12, -2.25, 1], chip: [0.72, -0.42, 0.88], heart: [0.08, -2.05, 1.05], laptop: [0.3, -0.82, 1.04], robot: [0.14, -1.98, 1.02], pitch: [0.78, -0.5, 0.86], ghana: [0.04, -2.3, 1.05], earth: [0.08, -2.35, 1.08] } as const)[name];
    const holder = new THREE.Group(); holder.add(model.object); s.add(holder);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.26 })); ground.rotation.x = -Math.PI / 2; ground.position.y = floor; ground.receiveShadow = true; holder.add(ground);
    let ox = 0, oy = 0, k = 1, tx = 0, ty = 0;
    cam.position.z = DIST;
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), at = new THREE.Vector2();
    return {
      resize: (w, h) => {
        cam.aspect = w / h; cam.updateProjectionMatrix();
        const wide = TALL * cam.aspect, phone = w < 860;
        ox = phone ? 0 : (left ? -1 : 1) * wide * 0.24; oy = phone ? TALL * 0.215 : -0.08;
        k = size * Math.min(1.12, phone ? Math.min(wide / 5.1, 0.62) : wide / 9.6);
      },
      draw: (f) => {
        tx += ((f.pointer.on ? f.pointer.x : 0) - tx) * 0.06; ty += ((f.pointer.on ? f.pointer.y : 0) - ty) * 0.06;
        cam.position.set(tx * 0.7, Math.sin(lift) * DIST - ty * 0.4, Math.cos(lift) * DIST); cam.lookAt(0, 0, 0);
        const e = f.enter; // rises into place and turns to face you
        holder.position.set(ox, oy * Math.cos(lift) + e * 1.1, 0).applyQuaternion(cam.quaternion); holder.scale.setScalar(k * (1 + e * 0.18)); holder.rotation.y = e * -0.9 * (left ? -1 : 1);
        key.target.position.copy(holder.position); key.position.set(left ? 3.5 : -3.5, 7, 6).add(holder.position);
        let p: THREE.Vector2 | null = null;
        if (f.pointer.on && name === "robot") { cam.updateMatrixWorld(); ray.setFromCamera(at.set(f.pointer.x, f.pointer.y), cam); plane.constant = -holder.position.z; if (ray.ray.intersectPlane(plane, hit)) p = at.set((hit.x - holder.position.x) / k, (hit.y - holder.position.y) / k); }
        model.update?.({ t: f.t, dt: f.dt, at: p });
        this.paint(s, cam, canvas);
      },
      warm: () => this.gl.compileAsync(s, cam),
    };
  }

  /** The first page: the portrait, with small versions of the work floating behind and in front of it. */
  hero(back: HTMLCanvasElement, front: HTMLCanvasElement, face: HTMLImageElement, data: M.Data): View {
    const cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60); cam.position.z = DIST;
    // u, v: place on screen from -1 to 1 (wide), then the same for phones; size; spin; in front of the portrait?
    const cast: [M.Model, [number, number, number], [number, number, number], boolean, [number, number]][] = [
      [M.earth(data), [-0.8, 0.63, 0.35], [-0.72, -0.02, 0.2], false, [0, 0]],
      [M.protein(data, false), [-0.36, 0.7, 0.29], [0.8, 0.27, 0.115], false, [0, 0]],
      [M.heart(false), [0.31, 0.7, 0.29], [0.74, 0.06, 0.2], false, [0, 0]],
      [M.chip(), [0.81, 0.62, 0.32], [0.74, -0.31, 0.17], false, [0.75, 0.15]],
      [M.ball(), [-0.6, -0.22, 0.38], [-0.76, -0.42, 0.2], true, [0, 0]],
      [M.laptop(), [0.7, -0.2, 0.46], [0.72, -0.72, 0.17], true, [0.1, 0]],
    ];
    const layers = [this.world(false).s, this.world(false).s], bits = cast.map(([model, wide, phone, near, tilt], i) => {
      const g = new THREE.Group(); model.object.traverse((o) => { o.castShadow = o.receiveShadow = false; }); g.add(model.object); g.rotation.set(tilt[0], 0, tilt[1]); layers[near ? 1 : 0].add(g);
      return { g, model, wide, phone, i, home: new THREE.Vector3(), r: 1, off: new THREE.Vector2(), vel: new THREE.Vector2(), spin: 0 };
    });
    let born = -1, tx = 0, ty = 0;
    return {
      resize: (w, h) => {
        cam.aspect = w / h; cam.updateProjectionMatrix();
        for (const b of bits) { const [u, v, r] = w < 860 ? b.phone : b.wide; b.home.set((u * TALL * cam.aspect) / 2, (v * TALL) / 2, 0); b.r = r * (w < 860 ? 1 : Math.min(1.15, cam.aspect / 1.7)); }
      },
      draw: (f) => {
        if (born < 0) born = f.t;
        const px = ((f.pointer.on ? f.pointer.x : 0) * TALL * cam.aspect) / 2, py = ((f.pointer.on ? f.pointer.y : 0) * TALL) / 2;
        tx += ((f.pointer.on ? f.pointer.x : 0) - tx) * 0.07; ty += ((f.pointer.on ? f.pointer.y : 0) - ty) * 0.07;
        face.style.transform = `translate3d(calc(-50% + ${(-tx * 9).toFixed(1)}px), ${(4 + ty * 5).toFixed(1)}px, 0)`;
        for (const b of bits) {
          const e = f.dt === 0 ? 1 : spring((f.t - born - 0.25 - b.i * 0.11) / 0.9);
          // they shy away from the pointer and swing back
          const dx = b.home.x + b.off.x - px, dy = b.home.y + b.off.y - py, d = Math.hypot(dx, dy) + 0.01, push = f.pointer.on ? Math.max(0, 1.35 - d) * 26 : 0;
          b.vel.x += ((dx / d) * push - b.off.x * 22 - b.vel.x * 3.6) * f.dt; b.vel.y += ((dy / d) * push - b.off.y * 22 - b.vel.y * 3.6) * f.dt; b.off.addScaledVector(b.vel, f.dt);
          b.spin += (push * 0.16 - b.spin) * 0.05;
          const s = 1 + b.i * 0.35;
          b.g.position.set((b.home.x + b.off.x + tx * 0.12 * s) * e, (b.home.y + b.off.y + ty * 0.08 * s + Math.sin(f.t * 0.9 + b.i * 1.7) * 0.07) * e - (1 - e) * 1.2, 0);
          b.g.scale.setScalar(Math.max(0.001, b.r * e)); b.g.rotation.y += b.spin * f.dt * 6; b.g.rotation.y *= 1 - f.dt * 0.6;
          b.model.update?.({ t: f.t, dt: f.dt, at: null });
        }
        this.paint(layers[0], cam, back); this.paint(layers[1], cam, front);
      },
      warm: () => Promise.all(layers.map((l) => this.gl.compileAsync(l, cam))),
    };
  }
}
