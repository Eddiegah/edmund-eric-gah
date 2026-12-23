import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import self from "./main.ts?raw";

/** Solid, studio-lit objects. Each one fits in a sphere of radius about 2 around the origin. */
export interface Tick {
  t: number;
  dt: number;
  /** pointer in the object's own plane, or null when there is no pointer */
  at: THREE.Vector2 | null;
}
export interface Model {
  object: THREE.Group;
  update?(k: Tick): void;
  /** someone tapped it */
  poke?(): void;
}
export interface Data {
  kras: { ca: [number, number, number][]; mut: number };
  geo: { land: [number, number][][]; ghana: [number, number][] };
  pitch: { fps: number; players: { t: number; x: (number | null)[]; y: (number | null)[] }[]; ball: (number | null)[][] };
}

const clay = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, ...o });
const matte = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...o });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
};
const group = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); return g; };
const box = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const tau = Math.PI * 2;
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const sheet = (w: number, h: number) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { g: c.getContext("2d")!, t };
};
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/* The backbone of KRAS G12D, from its measured coordinates (Protein Data Bank 4DSN). */
export function protein(d: Data, fine = true): Model {
  const S = 2.05, pts = d.kras.ca.map((p) => new THREE.Vector3(...p).multiplyScalar(S));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), fine ? 1300 : 620, 0.105, fine ? 12 : 8);
  const n = g.attributes.position.count, ring = (fine ? 12 : 8) + 1, col = new Float32Array(n * 3), c = new THREE.Color();
  const stops = ["#ffffff", "#9fd0ff", "#58e0d0", "#ffffff"].map((x) => new THREE.Color(x));
  for (let i = 0; i < n; i++) {
    const u = (Math.floor(i / ring) / (n / ring)) * (stops.length - 1.001), k = Math.floor(u);
    c.copy(stops[k]).lerp(stops[k + 1], u - k).toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const bead = mesh(new THREE.SphereGeometry(0.27, 40, 28), clay("#ff6a13", { roughness: 0.2, clearcoat: 1 }), ...pts[d.kras.mut].toArray());
  const o = group(mesh(g, clay("#ffffff", { vertexColors: true, roughness: 0.3 })), bead);
  return { object: o, update({ t, dt }) { o.rotation.y += dt * 0.25; o.rotation.x = Math.sin(t * 0.25) * 0.18; bead.scale.setScalar(1 + 0.09 * Math.sin(t * 2.6)); } };
}

/* A processor in its package, with signals crossing between blocks. */
export function chip(): Model {
  const rnd = seeded(11), blocks: number[][] = [];
  const split = (x: number, y: number, w: number, h: number, d: number) => {
    if (!d || (d < 3 && rnd() < 0.2) || Math.min(w, h) < 0.42) { blocks.push([x + w / 2, y + h / 2, w - 0.06, h - 0.06]); return; }
    const k = 0.36 + rnd() * 0.28;
    if (w > h) { split(x, y, w * k, h, d - 1); split(x + w * k, y, w * (1 - k), h, d - 1); } else { split(x, y, w, h * k, d - 1); split(x, y + h * k, w, h * (1 - k), d - 1); }
  };
  split(-1.02, -1.02, 2.04, 2.04, 4);
  const tones = ["#19a974", "#0f7d57", "#5fd3a0", "#d8f7e4", "#0c5c42", "#f2c14e"], o = group(mesh(box(3, 0.2, 3, 0.09), clay("#12352b", { roughness: 0.5 })), mesh(box(2.24, 0.12, 2.24, 0.04), clay("#0a241d"), 0, 0.13));
  for (const [x, z, w, h] of blocks) { const y = 0.1 + rnd() * 0.12; o.add(mesh(box(w, y, h, 0.03), clay(tones[Math.floor(rnd() * tones.length)], { roughness: 0.3 }), x, 0.19 + y / 2, z)); }
  const PINS = 13, leg = new THREE.InstancedMesh(box(0.1, 0.07, 0.46, 0.03), new THREE.MeshStandardMaterial({ color: "#ffc94d", metalness: 0.85, roughness: 0.28 }), PINS * 4), m = new THREE.Object3D();
  leg.castShadow = true;
  for (let s = 0; s < 4; s++) for (let i = 0; i < PINS; i++) { const a = (s * Math.PI) / 2, u = (i / (PINS - 1) - 0.5) * 2.6; m.position.set(u, -0.05, 1.64).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); m.rotation.set(0, a, 0); m.updateMatrix(); leg.setMatrixAt(s * PINS + i, m.matrix); }
  const N = 9, sig = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff6cf" }), N), run = Array.from({ length: N }, () => ({ s: 9, p: [0, 0, 0, 0] }));
  sig.frustumCulled = false; o.add(leg, sig);
  return {
    object: o,
    update({ t, dt }) {
      o.rotation.y = 0.6 + Math.sin(t * 0.25) * 0.35;
      run.forEach((r, i) => {
        const l1 = Math.abs(r.p[2] - r.p[0]), l2 = Math.abs(r.p[3] - r.p[1]);
        r.s += dt * 1.5; if (r.s > l1 + l2) { const a = blocks[Math.floor(Math.random() * blocks.length)], b = blocks[Math.floor(Math.random() * blocks.length)]; r.s = 0; r.p = [a[0], a[1], b[0], b[1]]; }
        const h = r.s < l1; m.rotation.set(0, 0, 0); m.position.set(h ? r.p[0] + Math.sign(r.p[2] - r.p[0]) * r.s : r.p[2], 0.45, h ? r.p[1] : r.p[1] + Math.sign(r.p[3] - r.p[1]) * (r.s - l1)); m.updateMatrix(); sig.setMatrixAt(i, m.matrix);
      });
      sig.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Four beats of a heart, made from two falling tones and timed to the model's own pulse. */
let audio: AudioContext | undefined;
function lubDub() {
  audio ??= new AudioContext(); void audio.resume();
  const thump = (at: number, hz: number, loud: number) => {
    const o = audio!.createOscillator(), g = audio!.createGain(); o.type = "triangle";
    o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(hz * 0.45, at + 0.13);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    o.connect(g).connect(audio!.destination); o.start(at); o.stop(at + 0.22);
  };
  for (let n = 0; n < 4; n++) { thump(audio.currentTime + (n + 0.27) / 1.1, 120, 0.75); thump(audio.currentTime + (n + 0.52) / 1.1, 155, 0.5); }
}

/* A heart, beating lub-dub at 66 a minute. Tap it to hear it. */
export function heart(fine = true): Model {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, fine ? 40 : 20); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, v = new THREE.Vector3(), f = (x: number, y: number, z: number) => (x * x + 2.25 * y * y + z * z - 1) ** 3 - x * x * z ** 3 - 0.1125 * y * y * z ** 3;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let a = 0, b = 2;
    for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (f(v.x * m, v.z * m, v.y * m) < 0) a = m; else b = m; }
    p.setXYZ(i, v.x * a * 1.5, v.y * a * 1.5, v.z * a * 1.65);
  }
  g.computeVertexNormals();
  const body = mesh(g, clay("#d3122a", { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12 })), o = group(body);
  let zero = 0, now = 0, loud = 0;
  return {
    object: o,
    poke() { zero = now; loud = 1; lubDub(); },
    update({ t, dt }) {
      now = t; loud = Math.max(0, loud - dt / 4);
      const q = (((t - zero) * 1.1) % 1 + 1) % 1, k = 1 + (0.075 + loud * 0.07) * Math.exp(-(((q - 0.3) / 0.05) ** 2)) + 0.045 * Math.exp(-(((q - 0.55) / 0.055) ** 2));
      body.scale.setScalar(k); o.rotation.y = Math.sin(t * 0.5) * 0.4;
    },
  };
}

/* A laptop. Its screen really is this site's source code. */
export function laptop(): Model {
  const shell = clay("#f4f2fb", { roughness: 0.32 }), W = 3.3, D = 2.15, H = 2.1, o = group(mesh(box(W, 0.13, D, 0.06), shell, 0, 0, 0));
  const keys = new THREE.InstancedMesh(box(0.185, 0.05, 0.155, 0.025), matte("#2a2250"), 70), m = new THREE.Object3D();
  for (let r = 0, i = 0; r < 5; r++) for (let c = 0; c < 14; c++, i++) { m.position.set((c - 6.5) * 0.215, 0.075, -0.72 + r * 0.19); m.updateMatrix(); keys.setMatrixAt(i, m.matrix); }
  o.add(keys, mesh(box(1.1, 0.02, 0.62, 0.01), matte("#dcd7f0"), 0, 0.066, 0.6));
  const { g, t: tex } = sheet(1056, 656), lid = group(mesh(box(W, H, 0.09, 0.045), shell, 0, H / 2, 0), mesh(new THREE.PlaneGeometry(W - 0.16, H - 0.16), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, H / 2, 0.047));
  lid.children[1].castShadow = false; lid.position.set(0, 0.04, -D / 2 + 0.05); lid.rotation.x = -0.24; o.add(lid);
  const src = self.split("\n").filter((l) => l.trim().length > 3); let top = 0, clock = 9;
  const draw = () => {
    g.fillStyle = "#1a1238"; g.fillRect(0, 0, 1056, 656); g.font = "600 19px Consolas, Menlo, monospace"; g.textBaseline = "top";
    for (let r = 0; r < 23; r++) {
      const line = src[(top + r) % src.length].slice(0, 96); let x = 58;
      g.fillStyle = "#6d5fae"; g.fillText(String(((top + r) % src.length) + 1).padStart(3), 14, 18 + r * 27.4);
      for (const w of line.split(/(\s+|"[^"]*"|\b)/)) {
        if (!w) continue;
        g.fillStyle = /^"/.test(w) ? "#7ff0c0" : /^(const|let|function|return|if|for|import|from|new|export|else|await|async|type)$/.test(w) ? "#ff9ad5" : /^\d/.test(w) ? "#ffd36b" : /^\w/.test(w) ? "#f4f0ff" : "#a99bf0";
        g.fillText(w, x, 18 + r * 27.4); x += g.measureText(w).width;
      }
    }
    tex.needsUpdate = true;
  };
  o.position.y = -0.75;
  const w = group(o);
  return { object: w, update({ t, dt }) { w.rotation.y = -0.42 + Math.sin(t * 0.35) * 0.16; clock += dt; if (clock > 0.55) { clock = 0; top = (top + 1) % src.length; draw(); } } };
}

/* A robot arm. Two-link inverse kinematics keeps its hand on your pointer. */
export function robot(): Model {
  const white = clay("#fff8ee"), orange = clay("#ff5a1f"), dark = clay("#16282b"), A = 1.55, B = 1.4;
  const cyl = (r0: number, r1: number, h: number, m: THREE.Material, y = 0) => mesh(new THREE.LatheGeometry([[0, 0], [r0 - 0.04, 0], [r0, 0.04], [r1, h - 0.04], [r1 - 0.04, h], [0, h]].map(([x, z]) => new THREE.Vector2(x, z)), 56), m, 0, y);
  const joint = (r: number, w: number) => { const j = cyl(r, r, w, dark); j.rotation.x = Math.PI / 2; j.position.z = -w / 2; const c = cyl(r * 0.55, r * 0.55, w + 0.05, orange); c.rotation.x = Math.PI / 2; c.position.z = -w / 2 - 0.025; return group(j, c); };
  const finger = (s: number) => { const f = mesh(box(0.08, 0.36, 0.13, 0.03), orange, s * 0.13, 0.36); return f; };
  const l = finger(-1), r = finger(1), hand = group(cyl(0.11, 0.11, 0.16, dark), mesh(box(0.42, 0.1, 0.2, 0.03), dark, 0, 0.19), l, r); hand.position.y = B;
  const fore = group(mesh(box(0.27, B, 0.27, 0.1), white, 0, B / 2), mesh(box(0.285, 0.16, 0.285, 0.05), orange, 0, B * 0.62), joint(0.25, 0.46), hand); fore.position.y = A;
  const upper = group(mesh(box(0.36, A, 0.34, 0.12), white, 0, A / 2), mesh(box(0.375, 0.18, 0.355, 0.05), orange, 0, A * 0.5), joint(0.34, 0.6), fore); upper.position.y = -0.62;
  const o = group(cyl(0.98, 0.92, 0.18, dark, -1.98), cyl(0.56, 0.42, 1.05, orange, -1.8), cyl(0.44, 0.44, 0.16, dark, -0.92), upper);
  let tx = 1.2, ty = 0.9, a = 0, b = 0;
  return {
    object: o,
    update({ t, dt, at }) {
      tx = damp(tx, at ? at.x : 1.6 * Math.cos(t * 0.7), 5, dt); ty = damp(ty, at ? at.y : 0.8 + 0.8 * Math.sin(t), 5, dt);
      const y = ty + 0.62, reach = A + B + 0.45, L2 = B + 0.45, D = Math.max(0.55, Math.min(Math.hypot(tx, y), reach - 0.03)), ac = (v: number) => Math.acos(Math.max(-1, Math.min(1, v))), s = tx >= 0 ? 1 : -1;
      const wantA = -(Math.atan2(tx, y) - s * ac((A * A + D * D - L2 * L2) / (2 * A * D))), wantB = -s * (Math.PI - ac((A * A + L2 * L2 - D * D) / (2 * A * L2)));
      a = damp(a, Math.max(-1.75, Math.min(1.75, wantA)), 8, dt); b = damp(b, wantB, 8, dt); upper.rotation.z = a; fore.rotation.z = b;
      const grip = 0.1 + 0.05 * Math.sin(t * 2.2); l.position.x = -grip; r.position.x = grip; o.rotation.y = -0.28 + Math.sin(t * 0.3) * 0.1;
    },
  };
}

/* Touchline's own output: player tracks from a simulated match, with live pitch control. */
export function pitch(d: Data): Model {
  const p = d.pitch, S = 4.5 / 105, X = (x: number) => (x - 52.5) * S, Z = (y: number) => (y - 34) * S, PX = 8, { g, t: tex } = sheet(105 * PX, 68 * PX);
  const base = mesh(box(105 * S + 0.34, 0.26, 68 * S + 0.34, 0.1), clay("#0d6b35"), 0, -0.13), top = mesh(new THREE.PlaneGeometry(105 * S, 68 * S), matte("#ffffff", { map: tex, roughness: 0.8 }), 0, 0.004);
  top.rotation.x = -Math.PI / 2; top.castShadow = false;
  const n = p.players.length, kit = [new THREE.Color("#c8102e"), new THREE.Color("#0a35c9"), new THREE.Color("#15181c")];
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.062, 0.12, 6, 16), clay("#ffffff"), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 18, 14), clay("#8a5638"), n), ball = mesh(new THREE.SphereGeometry(0.045, 20, 16), clay("#ffffff"));
  body.castShadow = head.castShadow = true; body.frustumCulled = head.frustumCulled = false;
  p.players.forEach((q, i) => body.setColorAt(i, kit[q.t < 0 ? 2 : q.t]));
  const o = group(base, top, body, head, ball), T = p.ball[0].length, m = new THREE.Object3D(), heat = document.createElement("canvas"), hw = 53, hh = 34; heat.width = hw; heat.height = hh;
  const hg = heat.getContext("2d")!, img = hg.createImageData(hw, hh);
  const at = (a: (number | null)[], f: number) => { const i = Math.floor(f) % T, u = a[i], v = a[(i + 1) % T]; return u == null || v == null || i === T - 1 ? u : u + (v - u) * (f % 1); };
  const paint = (now: number[][]) => {
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      let a = 1e9, b = 1e9; for (const q of now) { const e = (q[0] - (i + 0.5) * 1.98) ** 2 + (q[1] - (j + 0.5) * 2) ** 2; if (q[2]) b = Math.min(b, e); else a = Math.min(a, e); }
      const own = 1 / (1 + Math.exp(Math.max(-9, Math.min(9, (Math.sqrt(a) - Math.sqrt(b)) / 2.4)))), c = own > 0.5 ? [255, 138, 112] : [104, 176, 255], k = (j * hw + i) * 4;
      img.data.set([c[0], c[1], c[2], 232 * Math.min(1, Math.abs(own - 0.5) * 2.6)], k);
    }
    hg.putImageData(img, 0, 0);
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#35a857" : "#2f9c4f"; g.fillRect((i * 105 * PX) / 14, 0, (105 * PX) / 14 + 1, 68 * PX); }
    g.imageSmoothingQuality = "high"; g.drawImage(heat, 0, 0, 105 * PX, 68 * PX);
    g.strokeStyle = "#ffffff"; g.lineWidth = 3; const R = (x: number, y: number, w: number, h: number) => g.strokeRect(x * PX, y * PX, w * PX, h * PX), C = (x: number, y: number, a = 0, b = tau) => { g.beginPath(); g.arc(x * PX, y * PX, 9.15 * PX, a, b); g.stroke(); };
    R(0.4, 0.4, 104.2, 67.2); R(52.5, 0, 0, 68); C(52.5, 34); C(11, 34, -0.926, 0.926); C(94, 34, Math.PI - 0.926, Math.PI + 0.926); R(0, 13.84, 16.5, 40.32); R(88.5, 13.84, 16.5, 40.32); R(0, 24.84, 5.5, 18.32); R(99.5, 24.84, 5.5, 18.32);
    tex.needsUpdate = true;
  };
  // the stretch where both teams are in shot
  const FROM = 98; let clock = 9; o.position.y = -0.2;
  const w = group(o);
  return {
    object: w,
    update({ t, dt }) {
      const f = FROM + ((t * p.fps) % (T - 1 - FROM)), now: number[][] = [];
      p.players.forEach((q, i) => { const x = at(q.x, f), y = at(q.y, f), ok = x != null && y != null; m.scale.setScalar(ok ? 1.25 : 0.0001); m.position.set(ok ? X(x) : 0, 0.155, ok ? Z(y) : 0); m.updateMatrix(); body.setMatrixAt(i, m.matrix); m.position.y = 0.32; m.updateMatrix(); head.setMatrixAt(i, m.matrix); if (ok && q.t >= 0) now.push([x, y, q.t]); });
      body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
      const bx = at(p.ball[0], f), by = at(p.ball[1], f); ball.visible = bx != null && by != null; if (bx != null && by != null) ball.position.set(X(bx), 0.05, Z(by));
      clock += dt; if (clock > 0.14 && now.length) { clock = 0; paint(now); }
      w.rotation.y = -0.32 + Math.sin(t * 0.22) * 0.16;
    },
  };
}

/* Ghana, cut from its real border in the colours of its flag. The pin is Akwatia. */
export function ghana(d: Data): Model {
  const K = 0.545, X = (x: number) => (x + 1.0) * K * 0.99, Y = (y: number) => (y - 7.95) * K;
  const clip = (pts: number[][], lat: number, above: boolean) => {
    const out: number[][] = [], ok = (p: number[]) => (above ? p[1] >= lat : p[1] <= lat);
    pts.forEach((c, i) => { const q = pts[(i + pts.length - 1) % pts.length]; if (ok(c) !== ok(q)) out.push([q[0] + ((c[0] - q[0]) * (lat - q[1])) / (c[1] - q[1]), lat]); if (ok(c)) out.push(c); });
    return out;
  };
  const ring = d.geo.ghana.slice(0, -1) as number[][], lo = 6.95, hi = 8.82;
  const slab = (pts: number[][], color: string) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(X(x), Y(y)))); return mesh(new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 3, bevelOffset: -0.022 }), clay(color, { roughness: 0.5, clearcoat: 0.25 })); };
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.17 : 0.43; return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)); }));
  const st = mesh(new THREE.ExtrudeGeometry(star, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 2 }), clay("#141414"), X(-1.25), Y(7.86), 0.45);
  const pin = group(mesh(new THREE.SphereGeometry(0.13, 32, 24), clay("#ffffff", { roughness: 0.15, clearcoat: 1 }), 0, 0, 0.42), (() => { const c = mesh(new THREE.ConeGeometry(0.075, 0.36, 24), clay("#ffffff"), 0, 0, 0.17); c.rotation.x = -Math.PI / 2; return c; })());
  pin.position.set(X(-0.8), Y(6.05), 0.45);
  const o = group(slab(clip(ring, hi, true), "#d8152c"), slab(clip(clip(ring, hi, false), lo, true), "#ffc914"), slab(clip(ring, lo, false), "#0b8a4b"), st, pin); o.position.z = -0.2;
  const w = group(o);
  return { object: w, update({ t }) { w.rotation.set(-0.12, Math.sin(t * 0.4) * 0.42, 0); pin.position.z = 0.45 + 0.09 * Math.abs(Math.sin(t * 2)); } };
}

/* The Earth, with the last day of earthquakes from the USGS. */
export function earth(d: Data, live = false): Model {
  const { g, t: tex } = sheet(2048, 1024), path = (r: number[][]) => {
    // rings that cross the date line are unrolled, then drawn once per side; one that circles the pole is closed through it
    const u = r.map((p) => [...p]); for (let i = 1; i < u.length; i++) u[i][0] += Math.round((u[i - 1][0] - u[i][0]) / 360) * 360;
    if (Math.abs(u[u.length - 1][0] - u[0][0]) > 180) u.push([u[u.length - 1][0], -90], [u[0][0], -90]);
    g.beginPath(); for (const o of [-360, 0, 360]) { u.forEach(([x, y], i) => { const a = ((x + o + 180) / 360) * 2048, b = ((90 - y) / 180) * 1024; if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); }
  };
  g.fillStyle = "#1668e3"; g.fillRect(0, 0, 2048, 1024); g.lineJoin = "round"; g.strokeStyle = "#3f8cf5"; g.lineWidth = 14; for (const r of d.geo.land) { path(r); g.stroke(); }
  const land = g.createLinearGradient(0, 0, 0, 1024); for (const [k, c] of [[0, "#ffffff"], [0.13, "#f4fbff"], [0.2, "#8fd6a0"], [0.36, "#f1dca0"], [0.5, "#57b86d"], [0.63, "#e9cf8e"], [0.74, "#6cc07c"], [0.86, "#ffffff"]] as [number, string][]) land.addColorStop(k, c);
  g.fillStyle = land; for (const r of d.geo.land) { path(r); g.fill(); } g.fillStyle = "#ff2d1a"; path(d.geo.ghana); g.fill();
  const R = 1.85, globe = mesh(new THREE.SphereGeometry(R, 96, 64), clay("#ffffff", { map: tex, roughness: 0.38 })); globe.receiveShadow = false;
  const N = 70, rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.72, 1, 40), new THREE.MeshBasicMaterial({ color: "#ff3b1f", side: THREE.DoubleSide, toneMapped: false }), N), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: "#ff3b1f", toneMapped: false }), N);
  rings.frustumCulled = dots.frustumCulled = false; rings.count = dots.count = 0;
  let q: { v: THREE.Vector3; m: number }[] = [];
  if (live) fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson").then((r) => r.json()).then((j: { features: { geometry: { coordinates: number[] }; properties: { mag: number } }[] }) => {
    q = j.features.slice(0, N).map((f) => { const [lon, lat] = f.geometry.coordinates.map((x) => (x * Math.PI) / 180); return { v: new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)), m: f.properties.mag }; });
    rings.count = dots.count = q.length; document.dispatchEvent(new CustomEvent("quakes", { detail: { n: q.length, max: Math.max(...q.map((e) => e.m)) } }));
  }).catch(() => undefined);
  const o = group(globe, rings, dots), w = group(o), m = new THREE.Object3D(); w.rotation.z = 0.2; o.rotation.y = -1.3;
  return {
    object: w,
    update({ t, dt }) {
      o.rotation.y += dt * 0.14;
      q.forEach((e, i) => { const f = (t * 0.5 + i * 0.37) % 1; m.position.copy(e.v).multiplyScalar(R + 0.012); m.lookAt(m.position.clone().multiplyScalar(2)); m.scale.setScalar(0.03 + f * 0.05 * e.m * (1 - f * 0.3)); m.updateMatrix(); rings.setMatrixAt(i, m.matrix); m.scale.setScalar(0.012 + e.m * 0.0045); m.updateMatrix(); dots.setMatrixAt(i, m.matrix); });
      rings.instanceMatrix.needsUpdate = dots.instanceMatrix.needsUpdate = true;
    },
  };
}

/* A football: a sphere with the twelve black pentagons of an icosahedron. */
export function ball(): Model {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1.5, 56); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-5); g.computeVertexNormals();
  const ph = (1 + Math.sqrt(5)) / 2, V: THREE.Vector3[] = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) V.push(new THREE.Vector3(0, a, b).normalize(), new THREE.Vector3(a, b, 0).normalize(), new THREE.Vector3(b, 0, a).normalize());
  const axes = V.map((c) => { const n = V.filter((o) => o !== c).sort((x, y) => x.distanceTo(c) - y.distanceTo(c))[0], u = n.clone().addScaledVector(c, -n.dot(c)).normalize(); return { c, u, w: new THREE.Vector3().crossVectors(c, u) }; });
  const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), ink = new THREE.Color("#15171c"), white = new THREE.Color("#ffffff"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); const x = axes.reduce((a, b) => (b.c.dot(v) > a.c.dot(v) ? b : a)), r = Math.acos(Math.min(1, x.c.dot(v))), th = Math.atan2(v.dot(x.w), v.dot(x.u)), s = tau / 5, k = ((((th + s / 2) % s) + s) % s) - s / 2;
    c.copy(white).lerp(ink, THREE.MathUtils.smoothstep(0.31 - r * Math.cos(k), -0.012, 0.012)).toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const o = group(mesh(g, clay("#ffffff", { vertexColors: true, roughness: 0.28 })));
  return { object: o, update({ dt }) { o.rotation.x += dt * 0.5; o.rotation.y += dt * 0.35; } };
}
