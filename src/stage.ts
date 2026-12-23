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
  /** what is under this point, in pixels: a name to show, "" for something to grab, or null */
  over(x: number, y: number): string | null;
  down(x: number, y: number): boolean;
  drag(x: number, y: number): void;
  /** let go; a tap on a first-page object answers with the page to open */
  up(tap: boolean): string | void;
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
    const holder = new THREE.Group(), turn = new THREE.Group(); turn.add(model.object); holder.add(turn); s.add(holder);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.26 })); ground.rotation.x = -Math.PI / 2; ground.position.y = floor; ground.receiveShadow = true; holder.add(ground);
    let ox = 0, oy = 0, k = 1, tx = 0, ty = 0;
    cam.position.z = DIST;
    let W = 1, H = 1, yaw = 0, vy = 0, tip = 0, vt = 0, pop = 0, vp = 0, held = false, px = 0, py = 0, ax = 0, ay = 0;
    const spot = new THREE.Vector3();
    const over = (x: number, y: number) => { if (name === "robot") return null; spot.copy(holder.position).project(cam); return Math.hypot(x - ((spot.x + 1) / 2) * W, y - ((1 - spot.y) / 2) * H) < (1.95 * k * H) / TALL ? "" : null; };
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), at = new THREE.Vector2();
    return {
      over,
      down: (x, y) => { held = over(x, y) !== null; px = x; py = y; return held; },
      drag: (x, y) => { ax += x - px; ay += y - py; px = x; py = y; },
      up: (tap) => { held = false; if (tap) { vp += 3.4; if (name !== "heart") vy += 4.5; model.poke?.(); } },
      resize: (w, h) => {
        W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix();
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
        // follows the hand while held, then swings back like a pendulum
        if (f.dt > 0) {
          if (held) { const dy = ax * 0.009, dp = ay * 0.006; yaw += dy; tip = Math.max(-0.6, Math.min(0.6, tip + dp)); vy += (Math.max(-14, Math.min(14, dy / f.dt)) - vy) * 0.35; vt = 0; }
          else { vy += (-2.4 * Math.sin(yaw) - vy * 1.25) * f.dt; yaw += vy * f.dt; vt += (-tip * 30 - vt * 7) * f.dt; tip += vt * f.dt; }
          ax = ay = 0; vp += (-pop * 260 - vp * 11) * f.dt; pop += vp * f.dt;
        }
        turn.rotation.set(tip, yaw, 0); turn.scale.setScalar(1 + pop);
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
    const cast: [M.Model, [number, number, number], [number, number, number], boolean, [number, number], string, string][] = [
      [M.earth(data), [-0.8, 0.63, 0.35], [-0.72, -0.02, 0.2], false, [0, 0], "pulseglobe", "PulseGlobe"],
      [M.protein(data, false), [-0.36, 0.7, 0.29], [0.8, 0.27, 0.115], false, [0, 0], "proteinlens", "ProteinLens"],
      [M.heart(false), [0.31, 0.7, 0.29], [0.74, 0.06, 0.2], false, [0, 0], "murmur", "Murmur"],
      [M.chip(), [0.81, 0.62, 0.32], [0.74, -0.31, 0.17], false, [0.75, 0.15], "hart", "Hart"],
      [M.ball(), [-0.6, -0.22, 0.38], [-0.76, -0.42, 0.2], true, [0, 0], "touchline", "Touchline"],
      [M.laptop(), [0.7, -0.2, 0.46], [0.72, -0.72, 0.17], true, [0.1, 0], "loom", "Loom"],
    ];
    const layers = [this.world(false).s, this.world(false).s], bits = cast.map(([model, wide, phone, near, tilt, id, label], i) => {
      const g = new THREE.Group(); model.object.traverse((o) => { o.castShadow = o.receiveShadow = false; }); g.add(model.object); g.rotation.set(tilt[0], 0, tilt[1]); layers[near ? 1 : 0].add(g);
      return { g, model, wide, phone, i, id, label, home: new THREE.Vector3(), r: 1, big: 1, grow: 0, spin: 0 };
    });
    let born = -1, tx = 0, ty = 0, W = 1, H = 1, hot: (typeof bits)[number] | undefined;
    const under = (x: number, y: number) => { const wx = (x / W - 0.5) * TALL * cam.aspect, wy = (0.5 - y / H) * TALL; return bits.find((b) => Math.hypot(b.g.position.x - wx, b.g.position.y - wy) < b.r * 2.05); };
    return {
      over: (x, y) => { hot = under(x, y); return hot ? hot.label : null; },
      down: (x, y) => !!(hot = under(x, y)),
      drag: () => undefined,
      up: (tap) => { const id = hot?.id; return tap ? id : undefined; },
      resize: (w, h) => {
        W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix();
        for (const b of bits) { const [u, v, r] = w < 860 ? b.phone : b.wide; b.home.set((u * TALL * cam.aspect) / 2, (v * TALL) / 2, 0); b.r = r * (w < 860 ? 1 : Math.min(1.15, cam.aspect / 1.7)); }
      },
      draw: (f) => {
        if (born < 0) born = f.t;
        tx += ((f.pointer.on ? f.pointer.x : 0) - tx) * 0.07; ty += ((f.pointer.on ? f.pointer.y : 0) - ty) * 0.07;
        face.style.transform = `translate3d(calc(-50% + ${(-tx * 9).toFixed(1)}px), ${(4 + ty * 5).toFixed(1)}px, 0)`;
        for (const b of bits) {
          const e = f.dt === 0 ? 1 : spring((f.t - born - 0.25 - b.i * 0.11) / 0.9);
          // the one under the pointer swells and turns
          const on = f.pointer.on && hot === b ? 1 : 0; b.grow += ((on * 0.2 - (b.big - 1)) * 240 - b.grow * 15) * f.dt; b.big += b.grow * f.dt; b.spin += (on * 0.9 - b.spin) * 0.08;
          const s = 1 + b.i * 0.35;
          b.g.position.set((b.home.x + tx * 0.12 * s) * e, (b.home.y + ty * 0.08 * s + Math.sin(f.t * 0.9 + b.i * 1.7) * 0.07) * e - (1 - e) * 1.2, 0);
          b.g.scale.setScalar(Math.max(0.001, b.r * e * b.big)); b.g.rotation.y += b.spin * f.dt * 6; b.g.rotation.y *= 1 - f.dt * 0.6;
          b.model.update?.({ t: f.t, dt: f.dt, at: null });
        }
        this.paint(layers[0], cam, back); this.paint(layers[1], cam, front);
      },
      warm: () => Promise.all(layers.map((l) => this.gl.compileAsync(l, cam))),
    };
  }

  /** The last page: everything falls in, piles up, and can be thrown about. Circles with gravity, no library. */
  pile(canvas: HTMLCanvasElement, data: M.Data): View {
    const { s } = this.world(false), cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60); cam.position.z = DIST;
    // the model, its size on screen, how far it reaches from its middle, a resting tilt, whether it moves by itself
    const cast: [() => M.Model, number, number, [number, number], boolean][] = [
      [() => M.earth(data), 0.56, 1.93, [0, 0], true], [M.laptop, 0.46, 1.85, [0.12, 0], true], [() => M.heart(false), 0.52, 1.72, [0, 0], true],
      [M.chip, 0.44, 1.95, [0.95, 0], true], [M.ball, 0.52, 1.56, [0.4, 0.3], false], [() => M.ghana(data), 0.44, 1.7, [0, 0], true],
      [() => M.protein(data, false), 0.44, 1.85, [0, 0], true], [M.ball, 0.34, 1.56, [1, 0.8], false], [() => M.heart(false), 0.32, 1.72, [0, 0], true],
    ];
    const make = (i: number) => {
      const [build, size, reach, tilt, alive] = cast[i], model = build();
      const roll = new THREE.Group(), lean = new THREE.Group(); model.object.traverse((o) => { o.castShadow = o.receiveShadow = false; });
      lean.rotation.set(tilt[0], tilt[1], 0); lean.add(model.object); roll.add(lean); s.add(roll);
      return { roll, model, size, reach, alive, i, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, r: 1, k: 1 };
    };
    type Bit = ReturnType<typeof make>;
    const bits: Bit[] = [];
    let W = 1, H = 1, wide = 1, k = 0, held: Bit | undefined, gx = 0, gy = 0, left = 0;
    const wx = (x: number) => (x / W - 0.5) * wide, wy = (y: number) => (0.5 - y / H) * TALL;
    const under = (x: number, y: number) => bits.find((b) => Math.hypot(b.x - wx(x), b.y - wy(y)) < b.r * 1.05);
    const fit = (b: Bit) => { b.k = b.size * k; b.r = b.k * b.reach; };
    const drop = (b: Bit) => { const i = b.i; fit(b); b.x = (((i * 0.618) % 1) - 0.5) * (wide - 2 * b.r); b.y = TALL / 2 + 1 + i * 0.85; b.vx = ((i % 3) - 1) * 0.8; b.vy = -1; b.a = (i % 2 ? 1 : -1) * 0.35; b.w = 0; };
    const step = (dt: number) => {
      const X = wide / 2, floor = -TALL / 2;
      for (const b of bits) {
        if (b === held) { b.vx = (gx - b.x) * 16; b.vy = (gy - b.y) * 16; } else b.vy -= 15 * dt;
        const v = Math.hypot(b.vx, b.vy); const most = b === held ? 26 : 13; if (v > most) { b.vx *= most / v; b.vy *= most / v; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.w *= 1 - 0.5 * dt;
        if (b.y < floor + b.r) { b.y = floor + b.r; b.vy = b.vy < -0.7 ? -b.vy * 0.42 : 0; b.vx *= 1 - 1.4 * dt; b.w += (-b.vx / b.r - b.w) * 0.12; }
        if (b !== held && b.y > TALL / 2 - b.r && b.vy > 0) b.vy *= -0.35; // thrown things stay in the room
        if (Math.abs(b.x) > X - b.r) { const d = Math.sign(b.x); b.x = d * (X - b.r); if (b.vx * d > 0) b.vx *= -0.5; }
      }
      for (let i = 0; i < bits.length; i++) for (let j = i + 1; j < bits.length; j++) {
        const a = bits[i], b = bits[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, gap = a.r + b.r - d; if (gap <= 0) continue;
        const nx = dx / d, ny = dy / d, ma = a === held ? 0 : 1 / (a.r * a.r), mb = b === held ? 0 : 1 / (b.r * b.r), m = ma + mb; if (!m) continue;
        a.x -= (nx * gap * 0.5 * ma) / m; a.y -= (ny * gap * 0.5 * ma) / m; b.x += (nx * gap * 0.5 * mb) / m; b.y += (ny * gap * 0.5 * mb) / m;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel >= 0) continue;
        const q = (-(rel < -0.7 ? 1.35 : 1) * rel) / m; a.vx -= q * ma * nx; a.vy -= q * ma * ny; b.vx += q * mb * nx; b.vy += q * mb * ny;
        const slide = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx; a.w += (slide / a.r - a.w) * 0.02; b.w += (slide / b.r - b.w) * 0.02;
      }
    };
    return {
      over: (x, y) => (under(x, y) ? "" : null),
      down: (x, y) => { held = under(x, y); gx = wx(x); gy = wy(y); return !!held; },
      drag: (x, y) => { gx = wx(x); gy = Math.max(wy(y), -TALL / 2 + (held?.r ?? 0)); },
      up: (tap) => { if (tap && held) { held.vy = 8.5; held.vx += (Math.random() - 0.5) * 3; held.w = (Math.random() - 0.5) * 9; held.model.poke?.(); } held = undefined; },
      resize: (w, h) => {
        W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix(); wide = TALL * cam.aspect; k = Math.max(0.5, Math.min(1.12, wide / 11));
        bits.forEach(fit);
      },
      draw: (f) => {
        if (f.enter > -0.45) { left += Math.min(f.dt, 0.034); while (left > 1 / 180) { step(1 / 180); left -= 1 / 180; } }
        for (const b of bits) { b.roll.position.set(b.x, b.y, 0); b.roll.rotation.z = b.a; b.roll.scale.setScalar(b.k); if (b.alive) b.model.update?.({ t: f.t, dt: f.dt, at: null }); }
        this.paint(s, cam, canvas);
      },
      // one object at a time, so building them never holds up a scroll
      warm: async () => { for (let i = 0; i < cast.length; i++) { const b = make(i); drop(b); bits.push(b); await this.gl.compileAsync(s, cam); await new Promise((r) => setTimeout(r, 60)); } },
    };
  }
}
