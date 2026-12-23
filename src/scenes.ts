import * as THREE from "three";
import { Cloud, lines, mix, rgb } from "./points";
import { STOPS } from "./content";
import self from "./main.ts?raw";

export interface Ctx {
  t: number;
  dt: number;
  /** pointer on the scene's own plane, in scene units; far away when there is no pointer */
  px: number;
  py: number;
  active: boolean;
}
export interface Scene {
  group: THREE.Group;
  update?(c: Ctx): void;
  tap?(): void;
}

const pal = (id: string) => {
  const s = STOPS.find((x) => x.id === id)!;
  return { bg: rgb(s.bg), ink: rgb(s.ink), acc: rgb(s.accent) };
};
const data = async <T>(f: string): Promise<T> => (await fetch(`${import.meta.env.BASE_URL}data/${f}`)).json();
const G = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
const R = Math.random;
const TAU = Math.PI * 2;

/* ---------- 10^-10  hydrogen: points sampled from |psi|^2 ---------- */
function atom(): Scene {
  const { ink, acc } = pal("atom");
  const N = 15000, c = new Cloud(N, { depth: false });
  const violet = rgb("#8f6bff");
  // n l m orbitals: radial part times angular part, unnormalised (radius in Bohr radii)
  const orbs = [
    { rmax: 25, f: (r: number, ct: number) => r * r * Math.exp(-r / 3) * (3 * ct * ct - 1), zoom: 0.125 }, // 3d z2
    { rmax: 16, f: (r: number, ct: number) => r * Math.exp(-r / 2) * ct, zoom: 0.2 }, // 2p z
    { rmax: 38, f: (r: number, ct: number) => r ** 3 * Math.exp(-r / 4) * (5 * ct ** 3 - 3 * ct), zoom: 0.082 }, // 4f z3
  ];
  const targets = orbs.map((o) => {
    const p = new Float32Array(N * 3), sign = new Float32Array(N);
    let peak = 0;
    for (let i = 0; i < 6000; i++) { const r = R() * o.rmax; peak = Math.max(peak, (o.f(r, R() * 2 - 1) * r) ** 2); }
    for (let i = 0; i < N; ) {
      const r = R() * o.rmax, ct = R() * 2 - 1, v = o.f(r, ct);
      if (R() * peak > (v * r) ** 2) continue;
      const ph = R() * TAU, st = Math.sqrt(1 - ct * ct), k = r * o.zoom;
      p.set([k * st * Math.cos(ph), k * ct, k * st * Math.sin(ph)], i * 3);
      sign[i++] = v > 0 ? 1 : 0;
    }
    return { p, sign };
  });
  let cur = 0, pull = 0, hold = 0;
  const spot = new THREE.Vector3(9, 9, 9);
  const paint = () => {
    for (let i = 0; i < N; i++) {
      const k = targets[cur].sign[i] ? acc : violet;
      const j = i * 3, m = R() * 0.45;
      c.col[j] = k.r + (ink.r - k.r) * m; c.col[j + 1] = k.g + (ink.g - k.g) * m; c.col[j + 2] = k.b + (ink.b - k.b) * m;
      c.size[i] = 0.025 + R() * 0.035;
    }
    c.dirty("color"); c.dirty("size");
  };
  c.pos.set(targets[0].p); paint();
  const g = G(c.obj);
  g.rotation.z = 0.35;
  return {
    group: g,
    tap() {
      if (hold > 0) return;
      const i = (R() * N) | 0; // a measurement finds the electron in one place, by these same odds
      spot.fromArray(targets[cur].p, i * 3);
      hold = 1.5;
    },
    update({ dt }) {
      g.rotation.y += dt * 0.16;
      if (hold <= 0 && pull < 0.002) return;
      hold -= dt;
      if (hold < 0.35 && hold + dt >= 0.35) { cur = (cur + 1) % targets.length; paint(); }
      const goal = hold > 0.35 ? 1 : 0;
      pull += (goal - pull) * Math.min(1, dt * (goal ? 9 : 3));
      const p = targets[cur].p;
      for (let j = 0; j < N * 3; j++) {
        const to = p[j] + (spot.getComponent(j % 3) - p[j]) * pull;
        c.pos[j] += (to - c.pos[j]) * 0.35;
      }
      c.dirty();
    },
  };
}

/* ---------- 10^-8.2  KRAS G12D backbone, PDB entry 4DSN ---------- */
async function protein(): Promise<Scene> {
  const { ink, acc } = pal("protein");
  const { ca, mut } = await data<{ ca: number[][]; mut: number }>("kras.json");
  const curve = new THREE.CatmullRomCurve3(ca.map((p) => new THREE.Vector3(...(p as [number, number, number])).multiplyScalar(2.35)));
  const N = 15000, c = new Cloud(N + 260);
  const a = rgb("#2bb3ff"), b = rgb("#62f0c8"), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const t = i / N, th = R() * TAU, ph = Math.acos(R() * 2 - 1), r = 0.085;
    curve.getPoint(t, v);
    c.set(i, v.x + r * Math.sin(ph) * Math.cos(th), v.y + r * Math.sin(ph) * Math.sin(th), v.z + r * Math.cos(ph), mix(mix(a, b, t), ink, R() * 0.35), 0.04 + R() * 0.02);
  }
  const m = new THREE.Vector3(...(ca[mut] as [number, number, number])).multiplyScalar(2.35);
  const g = G(c.obj);
  return {
    group: g,
    update({ t, dt }) {
      g.rotation.y += dt * 0.22; g.rotation.x = Math.sin(t * 0.2) * 0.25;
      const r = 0.24 + 0.07 * Math.sin(t * 3);
      for (let i = 0; i < 260; i++) {
        const y = 1 - (2 * (i + 0.5)) / 260, q = Math.sqrt(1 - y * y), th = i * 2.39996;
        c.set(N + i, m.x + r * q * Math.cos(th), m.y + r * y, m.z + r * q * Math.sin(th), acc, 0.06);
      }
      c.dirty(); c.dirty("color"); c.dirty("size");
    },
  };
}

/* ---------- 10^-6  a transistor: electrons cross only while the gate is on ---------- */
function transistor(): Scene {
  const { ink, acc } = pal("transistor");
  const F = 900, parts: [number[], number[], THREE.Color, number][] = [
    [[-2.1, -1.1, -1.0], [2.1, -0.35, 1.0], rgb("#a2542a"), 5200], // silicon
    [[-2.0, -0.35, -0.9], [-0.95, -0.12, 0.9], rgb("#e8d2b8"), 1900], // source
    [[0.95, -0.35, -0.9], [2.0, -0.12, 0.9], rgb("#e8d2b8"), 1900], // drain
    [[-0.8, 0.02, -0.95], [0.8, 0.62, 0.95], acc, 3600], // gate
    [[-1.62, -0.1, -0.2], [-1.32, 1.15, 0.2], ink, 900], [[1.32, -0.1, -0.2], [1.62, 1.15, 0.2], ink, 900], [[-0.15, 0.62, -0.2], [0.15, 1.35, 0.2], ink, 700],
  ];
  const N = parts.reduce((s, p) => s + p[3], 0);
  const c = new Cloud(N), e = new Cloud(F, { depth: false, push: 0.03 });
  let i = 0;
  const gate: number[] = [];
  for (const [lo, hi, col, n] of parts)
    for (let k = 0; k < n; k++, i++) {
      const p = lo.map((l, a) => l + R() * (hi[a] - l)), ax = (R() * 3) | 0; // on a face of the box
      p[ax] = R() < 0.5 ? lo[ax] : hi[ax];
      if (col === acc) gate.push(i);
      c.set(i, p[0], p[1], p[2], mix(col, ink, R() * 0.25), 0.045);
    }
  const x = Float32Array.from({ length: F }, () => R() * 3 - 1.5), white = rgb("#fff6c9");
  for (let k = 0; k < F; k++) e.set(k, x[k], -0.24 - R() * 0.12, (R() - 0.5) * 1.5, white, 0.075);
  let on = 1, flow = 1;
  const g = G(c.obj, e.obj);
  return {
    group: g,
    tap() { on = 1 - on; for (const j of gate) { const q = mix(on ? acc : rgb("#7a5a48"), ink, R() * 0.2); c.col.set([q.r, q.g, q.b], j * 3); } c.dirty("color"); },
    update({ t, dt }) {
      g.rotation.set(0.42, -0.55 + Math.sin(t * 0.25) * 0.28, 0);
      flow += (on - flow) * Math.min(1, dt * 4);
      for (let k = 0; k < F; k++) {
        const speed = (0.6 + (k % 7) * 0.14) * dt;
        x[k] += speed * flow; if (x[k] > 1.5) x[k] = -1.5;
        // with the gate off, the channel empties and electrons wait at the source
        if (flow < 0.5 && x[k] > -0.85 && x[k] < 0.9) x[k] += speed * 2.5;
        e.pos[k * 3] = x[k];
      }
      e.dirty();
    },
  };
}

/* ---------- 10^-4.3  retina: vessels grow from the optic disc by branching ---------- */
function retina(): Scene {
  const { acc } = pal("retina");
  const pts: [number, number, number, THREE.Color, number][] = [];
  const base = rgb("#ff7a2e"), deep = rgb("#7d1d05"), vein = rgb("#5a0a08"), od = new THREE.Vector2(0.95, 0.1), mac = new THREE.Vector2(-0.35, 0);
  for (let i = 0; i < 15000; i++) {
    const r = Math.sqrt(R()) * 2.3, a = R() * TAU, x = r * Math.cos(a), y = r * Math.sin(a);
    const m = Math.exp(-((x - mac.x) ** 2 + (y - mac.y) ** 2) / 0.13), o = Math.exp(-((x - od.x) ** 2 + (y - od.y) ** 2) / 0.045);
    pts.push([x, y, -r * r * 0.09, mix(mix(mix(base, deep, m * 0.75 + (r / 2.3) ** 4 * 0.6), acc, o * 1.6), deep, R() * 0.22), 0.05]);
  }
  const grow = (x: number, y: number, a: number, w: number, d: number) => {
    let len = 0.5 + R() * 0.35;
    if (!d) len = 0.9;
    for (let s = 0; s < len; s += 0.012) {
      a += (R() - 0.5) * 0.11 + Math.sin(a * 2) * -0.0035; x += Math.cos(a) * 0.012; y += Math.sin(a) * 0.012;
      if (x * x + y * y > 5.1 || (x - mac.x) ** 2 + (y - mac.y) ** 2 < 0.13) return;
      for (let k = 0; k < 3; k++) pts.push([x + (R() - 0.5) * w, y + (R() - 0.5) * w, 0.03 - (x * x + y * y) * 0.09, mix(vein, rgb("#c2230f"), R() * 0.7), 0.028 + w * 0.35]);
    }
    if (d < 5) { grow(x, y, a + 0.25 + R() * 0.4, w * 0.72, d + 1); grow(x, y, a - 0.25 - R() * 0.4, w * 0.72, d + 1); }
  };
  for (const a of [1.9, 2.35, -1.9, -2.35, 0.9, -0.9]) grow(od.x, od.y, a, 0.07, 0);
  const spots: number[] = [];
  for (let k = 0; k < 14; k++) {
    const a = R() * TAU, r = 0.55 + R() * 1.1, x = mac.x + r * Math.cos(a), y = mac.y + r * Math.sin(a) * 0.9;
    for (let q = 0; q < 16; q++) { spots.push(pts.length); pts.push([x + (R() - 0.5) * 0.055, y + (R() - 0.5) * 0.055, 0.08, rgb("#ffffff"), 0.05]); }
  }
  const c = new Cloud(pts.length);
  pts.forEach((p, i) => c.set(i, ...p));
  const g = G(c.obj);
  return {
    group: g,
    update({ t, px, py }) {
      g.rotation.y += ((Math.abs(px) < 5 ? px * 0.09 : 0) - g.rotation.y) * 0.05;
      g.rotation.x += ((Math.abs(py) < 5 ? -py * 0.09 : 0) - g.rotation.x) * 0.05;
      for (const i of spots) c.size[i] = 0.045 + 0.03 * Math.sin(t * 2.4 + i * 0.06);
      c.dirty("size");
    },
  };
}

/* ---------- 10^-2  a processor die with signals running through it ---------- */
function chip(): Scene {
  const { ink, acc } = pal("chip");
  const blocks: number[][] = [];
  const split = (x: number, y: number, w: number, h: number, d: number) => {
    if (d === 0 || (d < 3 && R() < 0.22) || Math.min(w, h) < 0.4) { blocks.push([x + 0.035, y + 0.035, w - 0.07, h - 0.07]); return; }
    const k = 0.35 + R() * 0.3;
    if (w > h) { split(x, y, w * k, h, d - 1); split(x + w * k, y, w * (1 - k), h, d - 1); }
    else { split(x, y, w, h * k, d - 1); split(x, y + h * k, w, h * (1 - k), d - 1); }
  };
  split(-1.7, -1.7, 3.4, 3.4, 5);
  const area = blocks.reduce((s, b) => s + b[2] * b[3], 0), N = 15000, PULSE = 420;
  const c = new Cloud(N + 1100), tones = ["#0f8f68", "#17b583", "#7fd8a8", "#d3f5dc", "#0b6b51"].map(rgb);
  let i = 0;
  for (const [x, y, w, h] of blocks) {
    const n = Math.floor((N * w * h) / area), step = Math.sqrt((w * h) / n), tone = tones[(R() * 5) | 0], z = R() * 0.1;
    for (let a = 0; a < w && i < N; a += step) for (let b = 0; b < h && i < N; b += step) c.set(i++, x + a, y + b, z, mix(tone, ink, R() * 0.18), step * 1.15);
  }
  for (let k = 0; k < 1100; k++) { // gold pads and bond wires round the edge
    const s = k % 4, u = (((k / 4) | 0) % 25) / 24 * 3.7 - 1.85, o = 1.86 + ((k * 7) % 11) * 0.045, q = [[u, o], [u, -o], [o, u], [-o, u]][s];
    c.set(i++, q[0], q[1], -Math.max(0, o - 1.95) * 0.5, mix(acc, ink, R() * 0.3), 0.055);
  }
  while (i < N + 1100) c.set(i++, 99, 99, 99);
  const p = new Cloud(PULSE, { depth: false });
  const runs = Array.from({ length: PULSE / 14 }, () => ({ s: R() * 9, v: 1.1 + R() * 2, path: null as number[][] | null }));
  const route = () => { const a = blocks[(R() * blocks.length) | 0], b = blocks[(R() * blocks.length) | 0]; const A = [a[0] + a[2] / 2, a[1] + a[3] / 2], B = [b[0] + b[2] / 2, b[1] + b[3] / 2]; return [A, [B[0], A[1]], B]; };
  const g = G(c.obj, p.obj);
  const hot = rgb("#fff3b8");
  return {
    group: g,
    update({ t, dt }) {
      g.scale.setScalar(0.86);
      g.rotation.set(-0.72, 0, 0.5 + Math.sin(t * 0.16) * 0.3, "XYZ");
      runs.forEach((r, k) => {
        r.path ??= route();
        const [A, B, C] = r.path, l1 = Math.abs(B[0] - A[0]), L = l1 + Math.abs(C[1] - B[1]);
        r.s += r.v * dt; if (r.s > L + 0.5) { r.s = 0; r.path = null; return; }
        for (let q = 0; q < 14; q++) {
          const s = Math.max(0, Math.min(L, r.s - q * 0.035)), h = s < l1;
          p.set(k * 14 + q, h ? A[0] + Math.sign(B[0] - A[0]) * s : B[0], h ? A[1] : B[1] + Math.sign(C[1] - B[1]) * (s - l1), 0.17, mix(hot, acc, q / 14), r.s > L ? 0 : 0.1 - q * 0.005);
        }
      });
      p.dirty(); p.dirty("color"); p.dirty("size");
    },
  };
}

/* ---------- 10^-0.9  a heart, beating lub-dub at 66 a minute ---------- */
function heart(): Scene {
  const { ink, acc } = pal("heart");
  const N = 16000, W = 700, c = new Cloud(N, { push: 0.12 }), ecg = new Cloud(W, { depth: false });
  const f = (x: number, y: number, z: number) => (x * x + 2.25 * y * y + z * z - 1) ** 3 - x * x * z ** 3 - 0.1125 * y * y * z ** 3;
  const lo = rgb("#5a0019"), hi = rgb("#ff4a5f");
  for (let i = 0; i < N; i++) {
    const u = R() * 2 - 1, th = R() * TAU, s = Math.sqrt(1 - u * u), d = [s * Math.cos(th), s * Math.sin(th), u];
    let a = 0, b = 2;
    for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (f(d[0] * m, d[1] * m, d[2] * m) < 0) a = m; else b = m; }
    const r = a * 1.62 * (R() < 0.8 ? 1 : 0.6 + R() * 0.4), lit = 0.5 + 0.5 * (d[1] * 0.7 + d[2] * 0.5 - d[0] * 0.3);
    c.set(i, d[0] * r, d[2] * r - 0.05, d[1] * r, mix(mix(lo, hi, lit), acc, R() * 0.35), 0.045 + R() * 0.02);
  }
  const wave = (p: number) => { const q = (m: number, w: number, a: number) => a * Math.exp(-(((p - m) / w) ** 2)); return q(0.16, 0.025, 0.12) + q(0.245, 0.008, -0.14) + q(0.27, 0.01, 1) + q(0.297, 0.009, -0.28) + q(0.5, 0.045, 0.24); };
  for (let i = 0; i < W; i++) ecg.set(i, 0, 0, 0, ink, 0.045);
  const body = G(c.obj), g = G(body, ecg.obj);
  return {
    group: g,
    update({ t }) {
      const beat = t * 1.1, p = beat % 1;
      const k = 1 + 0.085 * Math.exp(-(((p - 0.3) / 0.05) ** 2)) + 0.05 * Math.exp(-(((p - 0.55) / 0.055) ** 2));
      body.scale.set(k, k, k); body.rotation.y = Math.sin(t * 0.4) * 0.45;
      for (let i = 0; i < W; i++) { // the trace scrolls so its newest point is the current moment
        const back = 1 - i / W, w = wave((((beat - back * 2.6) % 1) + 1) % 1);
        ecg.pos[i * 3] = (i / W) * 4.4 - 2.1; ecg.pos[i * 3 + 1] = -2.35 + w * 0.62; ecg.pos[i * 3 + 2] = 0.4;
        ecg.size[i] = 0.02 + 0.05 * (i / W) ** 2 + (i === W - 1 ? 0.12 : 0);
      }
      ecg.dirty(); ecg.dirty("size");
    },
  };
}

/* ---------- 10^-0.45  a laptop whose screen shows this site's own source ---------- */
function laptop(): Scene {
  const { ink, acc } = pal("laptop");
  const N = 5200, C = 5200, body = new Cloud(N), code = new Cloud(C, { push: 0.1 });
  const shell = rgb("#c9d3ff"), keyc = rgb("#0c1a86"), dark = rgb("#0a1466");
  let i = 0;
  for (; i < 2600; i++) { const x = (R() - 0.5) * 4.1, z = R() * 2.5; const k = Math.abs(x) < 1.8 && z > 0.3 && z < 1.45; body.set(i, x, -1.2, z, mix(k ? keyc : shell, ink, R() * 0.3), 0.065); }
  for (; i < N; i++) { // screen back, then bezel
    const edge = i % 3 === 0, u = R(), v = R(), s = (R() * 4) | 0;
    const x = edge ? (s < 2 ? (u - 0.5) * 4.1 : s === 2 ? -2.05 : 2.05) : (u - 0.5) * 4, y = edge ? (s === 0 ? 0 : s === 1 ? 2.6 : v * 2.6) : v * 2.5 + 0.05;
    body.set(i, x, y - 1.15, edge ? 0 : -0.05, edge ? shell : mix(dark, keyc, R()), edge ? 0.06 : 0.1);
  }
  const src = self.split("\n").filter((l) => l.trim()), cols = 78, rows = 27;
  const tones = { word: rgb("#ffffff"), str: rgb("#7ff5c4"), sym: rgb("#8fb0ff"), key: acc };
  let top = 0, clock = 0;
  const draw = () => {
    let k = 0;
    for (let r = 0; r < rows; r++) {
      const line = src[(top + r) % src.length].replace(/\t/g, "  ").slice(0, cols), keys = [...line.matchAll(/\b(const|let|function|return|if|for|import|from|new|export|else)\b/g)];
      for (let q = 0; q < line.length && k < C; q++) {
        if (line[q] === " ") continue;
        const kw = keys.some((m) => q >= m.index && q < m.index + m[0].length), before = line.slice(0, q).split('"').length % 2 === 0;
        code.set(k++, -1.88 + q * 0.0487, 1.3 - r * 0.0885, 0.05, kw ? tones.key : before ? tones.str : /\w/.test(line[q]) ? tones.word : tones.sym, 0.047);
      }
    }
    while (k < C) code.set(k++, 0, -50, 0);
    code.dirty(); code.dirty("color"); code.dirty("size");
  };
  draw();
  const g = G(body.obj, code.obj);
  g.scale.setScalar(0.92); g.position.x = 0.25;
  return {
    group: g,
    update({ t, dt, px, active }) {
      g.rotation.set(0.2, -0.32 + Math.sin(t * 0.3) * 0.1 + (Math.abs(px) < 5 ? px * 0.05 : 0), 0);
      clock += dt; if (active && clock > 0.42) { clock = 0; top = (top + 1) % src.length; draw(); }
    },
  };
}

/* ---------- 10^0  me ---------- */
async function edmund(): Promise<Scene> {
  const d = await data<number[]>("portrait.json"), n = d.length / 5, c = new Cloud(n, { push: 0.2 });
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [x, y, r, g, b] = d.slice(i * 5, i * 5 + 5), X = (x / 1000) * 2.35, Y = (y / 1000) * 2.35, face = y > -200;
    col.setRGB(r / 255, g / 255, b / 255, THREE.LinearSRGBColorSpace);
    // a gentle head-and-shoulders relief, so the portrait has depth when it turns
    const relief = face ? 0.75 * Math.sqrt(Math.max(0, 1 - ((x + 10) / 380) ** 2 - ((y - 480) / 640) ** 2)) : 0.3 * Math.cos(X * 0.6);
    const fade = Math.max(0, Math.min(1, (y + 1020) / 220));
    c.set(i, X, Y - 0.15, relief, col, (face ? 0.047 : 0.072) * (0.35 + 0.65 * fade) * (fade < 1 && R() > fade ? 0 : 1));
  }
  const g = G(c.obj);
  return {
    group: g,
    update({ t, px, py }) {
      const on = Math.abs(px) < 6;
      g.rotation.y += ((on ? px * 0.1 : Math.sin(t * 0.5) * 0.18) - g.rotation.y) * 0.06;
      g.rotation.x += ((on ? -py * 0.05 : 0) - g.rotation.x) * 0.06;
    },
  };
}

/* ---------- 10^0.3  a robot arm solving for your pointer ---------- */
function robot(): Scene {
  const { ink, acc } = pal("robot");
  const L1 = 1.55, L2 = 1.5;
  const tube = (n: number, len: number, r0: number, r1: number, col: THREE.Color) => {
    const c = new Cloud(n);
    for (let i = 0; i < n; i++) {
      const u = R(), a = R() * TAU, cap = R() < 0.16, r = (r0 + (r1 - r0) * u) * (cap ? Math.sqrt(R()) : 1), stripe = !cap && u > 0.42 && u < 0.56;
      c.set(i, r * Math.cos(a), cap ? (R() < 0.5 ? 0 : len) : u * len, r * Math.sin(a), mix(stripe ? ink : col, ink, R() * 0.22), 0.055);
    }
    return c.obj;
  };
  const ball = (r: number, n: number) => { const c = new Cloud(n); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; c.set(i, r * q * Math.cos(a), r * y, r * q * Math.sin(a), mix(ink, acc, R() * 0.3), 0.05); } return c.obj; };
  const metal = rgb("#fff4d0"), finger = (s: number) => { const f = tube(180, 0.32, 0.045, 0.03, acc); f.position.set(s * 0.13, 0.06, 0); return f; };
  const hand = G(ball(0.13, 260), finger(1), finger(-1));
  hand.position.y = L2;
  const fore = G(tube(2400, L2, 0.17, 0.1, metal), ball(0.24, 800), hand), upper = G(tube(2800, L1, 0.25, 0.18, metal), ball(0.33, 1100), fore);
  fore.position.y = L1;
  const yaw = G(upper), post = tube(3000, 1.25, 0.42, 0.33, acc), floor = tube(1800, 0.16, 0.85, 0.85, ink);
  yaw.position.y = -0.85; post.position.y = -2.1; floor.position.y = -2.25;
  const g = G(yaw, post, floor);
  let tx = 1.4, ty = 1;
  return {
    group: g,
    update({ t, px, py, dt }) {
      const on = Math.abs(px) < 6, gx = on ? px : 1.7 * Math.cos(t * 0.8), gy = on ? py : 0.7 + 0.9 * Math.sin(t * 1.1);
      const k = Math.min(1, dt * 5); tx += (gx - tx) * k; ty += (gy - ty) * k;
      // two-link inverse kinematics from the shoulder, by the law of cosines
      const y = ty + 0.85, d = Math.min(Math.hypot(tx, y), L1 + L2 - 0.02), D = Math.max(d, 0.25);
      const elbow = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2))));
      const lift = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), side = tx >= 0 ? 1 : -1;
      const aim = Math.atan2(tx, y);
      const A = -(aim - side * lift), B = -side * (Math.PI - elbow);
      upper.rotation.z += (A - upper.rotation.z) * Math.min(1, dt * 9);
      fore.rotation.z += (B - fore.rotation.z) * Math.min(1, dt * 9);
      hand.rotation.z = Math.sin(t * 2) * 0.12;
      g.rotation.y = Math.sin(t * 0.35) * 0.16;
    },
  };
}

/* ---------- 10^2  Touchline's own output, with live pitch control ---------- */
async function pitch(): Promise<Scene> {
  const d = await data<{ fps: number; players: { t: number; x: (number | null)[]; y: (number | null)[] }[]; ball: (number | null)[][] }>("pitch.json");
  const S = 5.1 / 105, X = (x: number) => (x - 52.5) * S, Y = (y: number) => (34 - y) * S;
  const nx = 84, ny = 54, grid = new Cloud(nx * ny, { push: 0.05 }), dots = new Cloud(d.players.length + 1, { depth: false, push: 0 });
  const red = rgb("#ff5b4d"), blue = rgb("#58b7ff"), grass = rgb("#2fa35b"), white = rgb("#ffffff"), redDot = rgb("#ff2a1a"), blueDot = rgb("#0f5fff"), dark = rgb("#10241a");
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid.set(j * nx + i, X(((i + 0.5) / nx) * 105), Y(((j + 0.5) / ny) * 68), 0, grass, 0.06);
  dots.obj.renderOrder = 2; dots.mat.depthTest = false;
  const seg: number[] = [], add = (p: number[][]) => { for (let i = 1; i < p.length; i++) seg.push(X(p[i - 1][0]), Y(p[i - 1][1]), 0.03, X(p[i][0]), Y(p[i][1]), 0.03); };
  const arc = (cx: number, a0: number, a1: number) => Array.from({ length: 41 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 40; return [cx + 9.15 * Math.cos(a), 34 + 9.15 * Math.sin(a)]; });
  add([[0, 0], [105, 0], [105, 68], [0, 68], [0, 0]]); add([[52.5, 0], [52.5, 68]]); add(arc(52.5, 0, TAU)); add(arc(11, -0.926, 0.926)); add(arc(94, Math.PI - 0.926, Math.PI + 0.926));
  for (const [x, s] of [[0, 1], [105, -1]]) { add([[x, 13.84], [x + 16.5 * s, 13.84], [x + 16.5 * s, 54.16], [x, 54.16]]); add([[x, 24.84], [x + 5.5 * s, 24.84], [x + 5.5 * s, 43.16], [x, 43.16]]); }
  const g = G(grid.obj, lines(seg, white, 0.85), dots.obj), T = d.ball[0].length;
  let last = -1;
  const at = (a: (number | null)[], f: number) => { const i = Math.floor(f) % T, p = a[i], q = a[(i + 1) % T]; return p == null || q == null || i === T - 1 ? p : p + (q - p) * (f % 1); };
  return {
    group: g,
    update({ t, active }) {
      g.rotation.set(-0.75, 0, Math.sin(t * 0.15) * 0.16);
      const f = (t * d.fps) % T, now: number[][] = [];
      d.players.forEach((p, i) => { const x = at(p.x, f), y = at(p.y, f); if (x == null || y == null) dots.set(i, 0, 0, -90); else { dots.set(i, X(x), Y(y), 0.12, p.t === 0 ? redDot : p.t === 1 ? blueDot : dark, 0.23); if (p.t >= 0) now.push([x, y, p.t]); } });
      const bx = at(d.ball[0], f), by = at(d.ball[1], f);
      dots.set(d.players.length, bx == null ? 0 : X(bx), by == null ? 0 : Y(by), bx == null ? -90 : 0.18, white, 0.13);
      dots.dirty(); dots.dirty("color"); dots.dirty("size");
      if (!active || t - last < 0.12) return;
      last = t;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = ((i + 0.5) / nx) * 105, y = ((j + 0.5) / ny) * 68; let a = 1e9, b = 1e9;
        for (const p of now) { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (p[2] === 0) a = Math.min(a, q); else b = Math.min(b, q); }
        const own = 1 / (1 + Math.exp(Math.max(-9, Math.min(9, (Math.sqrt(a) - Math.sqrt(b)) / 3)))), k = (j * nx + i) * 3, s = Math.min(1, Math.abs(own - 0.5) * 1.7), c = own > 0.5 ? red : blue;
        grid.col[k] = grass.r + (c.r - grass.r) * s; grid.col[k + 1] = grass.g + (c.g - grass.g) * s; grid.col[k + 2] = grass.b + (c.b - grass.b) * s;
      }
      grid.dirty("color");
    },
  };
}

/* ---------- 10^4.2  measured ground around Akwatia ---------- */
async function akwatia(): Promise<Scene> {
  const { ink, acc } = pal("akwatia");
  const { n, z } = await data<{ n: number; z: number[] }>("akwatia.json");
  const rank = [...z].sort((a, b) => a - b), lo = rank[2], hi = rank[Math.floor(z.length * 0.985)], M = 128, c = new Cloud(M * M, { push: 0.12 });
  const cr = (a: number, b: number, d: number, e: number, t: number) => b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
  const at = (i: number, j: number) => z[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))];
  const low = rgb("#3f7d3a"), mid = rgb("#d9622b"), hot = rgb("#ffb35c"), base: THREE.Color[] = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const u = (i / (M - 1)) * (n - 1), v = (j / (M - 1)) * (n - 1), a = Math.floor(u), b = Math.floor(v);
    const row = [-1, 0, 1, 2].map((k) => cr(at(a - 1, b + k), at(a, b + k), at(a + 1, b + k), at(a + 2, b + k), u - a));
    const h = Math.max(0, Math.min(1.15, (cr(row[0], row[1], row[2], row[3], v - b) - lo) / (hi - lo)));
    const col = h < 0.25 ? mix(low, mid, h * 4) : mix(mid, h > 0.6 ? ink : hot, (h - 0.25) * 1.3);
    base.push(mix(col, ink, R() * 0.12));
    c.set(j * M + i, (i / (M - 1) - 0.5) * 4.4, (h ** 0.8) * 1.5 - 0.4, (j / (M - 1) - 0.5) * 4.4, base[base.length - 1], 0.048);
  }
  const g = G(c.obj);
  return {
    group: g,
    update({ t }) {
      g.rotation.set(0.62, t * 0.08, 0);
      const s = ((t * 0.16) % 1.3) - 0.15; // a satellite pass
      for (let j = 0; j < M; j++) { const k = Math.max(0, 1 - Math.abs(j / M - s) * 26); for (let i = 0; i < M; i++) { const q = j * M + i, b = base[q]; c.col[q * 3] = b.r + (acc.r - b.r) * k; c.col[q * 3 + 1] = b.g + (acc.g - b.g) * k; c.col[q * 3 + 2] = b.b + (acc.b - b.b) * k; } }
      c.dirty("color");
    },
  };
}

/* ---------- 10^5.8  Ghana ---------- */
async function ghana(): Promise<Scene> {
  const { acc } = pal("ghana");
  const d = await data<{ inside: number[]; around: number[]; border: number[][] }>("ghana.json");
  const S = 0.6, X = (x: number) => (x + 1.0) * S * Math.cos(0.137), Y = (y: number) => (y - 7.95) * S;
  const a = d.inside.length / 2, b = d.around.length / 2, c = new Cloud(a + b + 60, { push: 0.11 });
  const red = rgb("#ce1126"), gold = rgb("#fcd116"), green = rgb("#17a35e"), dim = rgb("#1c7070"), white = rgb("#ffffff");
  for (let i = 0; i < a; i++) { const x = d.inside[i * 2], y = d.inside[i * 2 + 1]; c.set(i, X(x), Y(y), 0, mix(y > 8.75 ? red : y > 7.1 ? gold : green, white, R() * 0.16), 0.052); }
  for (let i = 0; i < b; i++) c.set(a + i, X(d.around[i * 2]), Y(d.around[i * 2 + 1]), -0.15, dim, 0.045);
  const seg: number[] = [];
  d.border.forEach((p, i) => { const q = d.border[(i + 1) % d.border.length]; seg.push(X(p[0]), Y(p[1]), 0.02, X(q[0]), Y(q[1]), 0.02); });
  const g = G(c.obj, lines(seg, white, 0.7));
  return {
    group: g,
    update({ t, px }) {
      g.rotation.set(-0.35, (Math.abs(px) < 5 ? px * 0.06 : 0) + Math.sin(t * 0.3) * 0.12, 0);
      for (let i = 0; i < a; i++) c.pos[i * 3 + 2] = 0.06 * Math.sin(t * 1.4 + c.pos[i * 3] * 2.4 + c.pos[i * 3 + 1] * 1.3); // it waves
      for (let i = 0; i < 60; i++) { const r = 0.08 + 0.32 * ((t * 0.5 + (i % 2) * 0.5) % 1), q = (i / 60) * TAU; c.set(a + b + i, X(-0.8) + r * Math.cos(q), Y(6.05) + r * Math.sin(q), 0.16, i % 2 ? white : acc, 0.035); }
      c.dirty(); c.dirty("color"); c.dirty("size");
    },
  };
}

/* ---------- 10^7.1  Earth, with the last day of earthquakes ---------- */
async function earth(): Promise<Scene> {
  const { acc } = pal("earth");
  const d = await data<number[]>("land.json"), n = d.length / 2, SEA = 5200, Q = 160, RING = 14;
  const c = new Cloud(n + SEA, { globe: true, push: 0.06 }), q = new Cloud(Q * RING, { globe: true, depth: false, push: 0 });
  const at = (lon: number, lat: number, r: number) => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return [r * Math.cos(b) * Math.sin(a), r * Math.sin(b), r * Math.cos(b) * Math.cos(a)] as const; };
  const land = rgb("#8fe3b0"), sand = rgb("#f4d9a0"), ice = rgb("#ffffff"), sea = rgb("#2b63c9"), gold = rgb("#fcd116"), Rr = 2.15;
  for (let i = 0; i < n; i++) {
    const lon = d[i * 2] / 10, lat = d[i * 2 + 1] / 10, home = lon > -3.3 && lon < 1.2 && lat > 4.7 && lat < 11.2, dry = Math.exp(-(((Math.abs(lat) - 24) / 9) ** 2));
    c.set(i, ...at(lon, lat, Rr), home ? gold : mix(mix(land, sand, dry), ice, Math.abs(lat) > 66 ? 0.8 : R() * 0.2), home ? 0.11 : 0.058);
  }
  for (let i = 0; i < SEA; i++) { const y = 1 - (2 * (i + 0.5)) / SEA, r = Math.sqrt(1 - y * y), a = i * 2.39996; c.set(n + i, Rr * 0.985 * r * Math.cos(a), Rr * 0.985 * y, Rr * 0.985 * r * Math.sin(a), sea, 0.034); }
  let quakes: { lon: number; lat: number; m: number }[] = [];
  fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson").then((r) => r.json())
    .then((j: { features: { geometry: { coordinates: number[] }; properties: { mag: number } }[] }) => {
      quakes = j.features.slice(0, Q).map((f) => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], m: f.properties.mag }));
      document.dispatchEvent(new CustomEvent("quakes", { detail: { n: quakes.length, max: Math.max(...quakes.map((x) => x.m)) } }));
    }).catch(() => document.dispatchEvent(new CustomEvent("quakes", { detail: null })));
  const g = G(c.obj, q.obj), P = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
  let spin = 0.35;
  return {
    group: g,
    update({ t, dt, px }) {
      spin += dt * (Math.abs(px) < 5 ? 0.1 - px * 0.14 : 0.1);
      g.rotation.set(0.22, spin, 0);
      for (let i = 0; i < Q; i++) {
        const e = quakes[i], f = (t * 0.45 + i * 0.37) % 1;
        if (e) { P.set(...at(e.lon, e.lat, Rr * 1.01)); U.set(P.z, 0, -P.x).normalize(); V.crossVectors(P, U).normalize(); }
        for (let k = 0; k < RING; k++) {
          const j = i * RING + k; if (!e) { q.set(j, 0, -90, 0); continue; }
          const r = k ? f * 0.045 * e.m : 0, a = (k / (RING - 1)) * TAU;
          q.set(j, P.x + r * (U.x * Math.cos(a) + V.x * Math.sin(a)), P.y + r * (U.y * Math.cos(a) + V.y * Math.sin(a)), P.z + r * (U.z * Math.cos(a) + V.z * Math.sin(a)), acc, k ? 0.05 * (1 - f) : 0.09);
        }
      }
      q.dirty(); q.dirty("color"); q.dirty("size");
    },
  };
}

/* ---------- 10^13  planets where they are today (JPL mean elements, J2000) ---------- */
function solar(): Scene {
  const { ink, acc } = pal("solar");
  // a (au), e, I, L, long. of perihelion, long. of node, L rate per century, colour, dot size
  const P: [number, number, number, number, number, number, number, string, number][] = [
    [0.387, 0.2056, 7.005, 252.25, 77.458, 48.331, 149472.674, "#c9b8a8", 0.05], [0.723, 0.0068, 3.395, 181.98, 131.603, 76.68, 58517.816, "#ffe3a3", 0.07],
    [1.0, 0.0167, 0, 100.464, 102.938, 0, 35999.373, "#5fb4ff", 0.08], [1.524, 0.0934, 1.85, -4.553, -23.944, 49.56, 19140.303, "#ff6b45", 0.07],
    [5.203, 0.0484, 1.304, 34.396, 14.728, 100.474, 3034.746, "#f0c090", 0.2], [9.537, 0.0539, 2.486, 49.954, 92.599, 113.662, 1222.494, "#f5dfa0", 0.18],
    [19.189, 0.0473, 0.773, 313.238, 170.954, 74.017, 428.482, "#9ff0ee", 0.14], [30.07, 0.0086, 1.77, -55.12, 44.965, 131.784, 218.459, "#6d8dff", 0.14],
  ];
  const D = Math.PI / 180, S = 2.5 / 30.07;
  const where = (p: (typeof P)[0], M: number) => {
    let E = M; for (let k = 0; k < 8; k++) E -= (E - p[1] * Math.sin(E) - M) / (1 - p[1] * Math.cos(E));
    const x = p[0] * (Math.cos(E) - p[1]), y = p[0] * Math.sqrt(1 - p[1] ** 2) * Math.sin(E), w = (p[4] - p[5]) * D, o = p[5] * D, i = p[2] * D;
    const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(o), so = Math.sin(o), ci = Math.cos(i);
    return [((cw * co - sw * so * ci) * x + (-sw * co - cw * so * ci) * y) * S, ((cw * so + sw * co * ci) * x + (-sw * so + cw * co * ci) * y) * S, (sw * Math.sin(i) * x + cw * Math.sin(i) * y) * S];
  };
  const T = (Date.now() / 86400000 + 2440587.5 - 2451545) / 36525, c = new Cloud(8 * 90 + 700, { depth: false, push: 0.05 }), seg: number[] = [];
  let i = 0;
  for (const p of P) {
    let prev = where(p, 0);
    for (let k = 1; k <= 160; k++) { const q = where(p, (k / 160) * TAU); seg.push(...prev, ...q); prev = q; }
    const now = where(p, (((p[3] + p[6] * T - p[4]) % 360) * D)), col = rgb(p[7]);
    for (let k = 0; k < 90; k++) { const a = k * 2.39996, d = p[0] < 2 ? 0.018 : p[8] * 0.42, r = d * Math.sqrt(k / 90); c.set(i++, now[0] + r * Math.cos(a), now[1] + r * Math.sin(a), now[2], mix(col, ink, (1 - k / 90) * 0.35), Math.max(0.012, d * 0.75)); }
  }
  for (let k = 0; k < 700; k++) { const a = R() * TAU, r = 0.026 * Math.sqrt(R()); c.set(i++, r * Math.cos(a), r * Math.sin(a), 0, mix(acc, ink, R() * 0.5), 0.016); }
  const g = G(lines(seg, ink, 0.34), c.obj);
  return { group: g, update({ t, px }) { g.rotation.set(-0.95, (Math.abs(px) < 5 ? px * 0.05 : 0), t * 0.035, "XYZ"); } };
}

/* ---------- 10^21  the Milky Way ---------- */
function galaxy(): Scene {
  const { ink, acc } = pal("galaxy");
  const N = 24000, c = new Cloud(N + 90, { depth: false, push: 0.1 }), core = rgb("#ffe2b0"), arm = rgb("#9d8cff"), pink = rgb("#ff8fd0");
  const n = () => (R() + R() + R() - 1.5) / 1.5;
  for (let i = 0; i < N; i++) {
    const bulge = i < N * 0.22, loose = !bulge && R() < 0.24, r = bulge ? Math.abs(n()) * 0.75 : 0.3 + 2.3 * R() ** 0.75, a = bulge || loose ? R() * TAU : (Math.floor(R() * 4) * TAU) / 4 + Math.log(r / 0.3) * 3.1 + n() * (0.62 - r * 0.1);
    c.set(i, r * Math.cos(a), r * Math.sin(a), n() * (bulge ? 0.32 * (1 - r) : 0.055), mix(mix(core, R() < 0.12 ? pink : arm, r / 1.3), ink, R() * 0.45), 0.018 + R() ** 5 * 0.07);
  }
  const g = G(c.obj), sr = 2.6 * 0.52, sa = 1.05;
  return {
    group: g,
    update({ t }) {
      g.rotation.set(-1.02, 0.12, t * 0.05, "XYZ");
      for (let k = 0; k < 90; k++) { const q = k * 2.39996, r = k < 40 ? 0.045 * Math.sqrt(k / 40) : 0.13 + 0.05 * Math.sin(t * 3); c.set(N + k, sr * Math.cos(sa) + r * Math.cos(q), sr * Math.sin(sa) + r * Math.sin(q), 0.09, acc, k < 40 ? 0.05 : 0.026); }
      c.dirty(); c.dirty("color"); c.dirty("size");
    },
  };
}

export const SCENES: Record<string, () => Scene | Promise<Scene>> = { atom, protein, transistor, retina, chip, heart, laptop, edmund, robot, pitch, akwatia, ghana, earth, solar, galaxy };
