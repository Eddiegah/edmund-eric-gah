import * as THREE from "three";

/** Every scene is made of the same thing: round points that scatter, regroup and shy from the pointer. */

const vert = /* glsl */ `
attribute vec3 color; attribute float size; attribute float seed;
uniform float uScatter, uPx, uAspect, uPush, uGlobe, uTime, uScale;
uniform vec2 uMouse;
varying vec3 vC; varying float vA;
void main() {
  vec3 p = position;
  vec3 d = vec3(fract(seed * 13.17), fract(seed * 71.93), fract(seed * 37.71)) - .5;
  p += normalize(d + 1e-4) * uScatter * (.25 + seed * 1.9);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vec4 clip = projectionMatrix * mv;
  vec2 dm = (clip.xy / clip.w - uMouse) * vec2(uAspect, 1.);
  float push = uPush * exp(-dot(dm, dm) * 34.);
  clip.xy += normalize(dm + 1e-5) / vec2(uAspect, 1.) * push * (.5 + seed) * clip.w;
  gl_Position = size > 0. ? clip : vec4(9., 9., 9., 1.);
  gl_PointSize = clamp(size * uScale * uPx / -mv.z, 1.2, 46.);
  vC = color;
  vA = 1.;
  if (uGlobe > .5) {
    vec3 n = normalize(normalMatrix * position), v = normalize(-mv.xyz);
    vA = smoothstep(-.02, .22, dot(n, v));
  }
}`;

const frag = /* glsl */ `
uniform float uAlpha;
varying vec3 vC; varying float vA;
void main() {
  float r = length(gl_PointCoord - .5);
  float a = uAlpha * vA * smoothstep(.5, .4, r);
  if (a < .02) discard;
  gl_FragColor = vec4(vC, a);
}`;

export const shared = {
  uPx: { value: 1 },
  uAspect: { value: 1 },
  uMouse: { value: new THREE.Vector2(9, 9) },
  uTime: { value: 0 },
};

export class Cloud {
  readonly mat: THREE.ShaderMaterial;
  readonly obj: THREE.Points;
  readonly pos: Float32Array;
  readonly col: Float32Array;
  readonly size: Float32Array;
  private geo = new THREE.BufferGeometry();

  constructor(readonly n: number, opt: { push?: number; globe?: boolean; depth?: boolean } = {}) {
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3).fill(1);
    this.size = new Float32Array(n).fill(0.05);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) seed[i] = Math.random();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.geo.setAttribute("size", new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: opt.depth ?? true,
      uniforms: {
        ...shared, uAlpha: { value: 0 }, uScatter: { value: 0 }, uScale: { value: 1 },
        uPush: { value: opt.push ?? 0.07 }, uGlobe: { value: opt.globe ? 1 : 0 },
      },
    });
    this.obj = new THREE.Points(this.geo, this.mat);
    this.obj.frustumCulled = false;
  }

  set(i: number, x: number, y: number, z: number, c?: THREE.Color, s?: number) {
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    if (c) { this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b; }
    if (s !== undefined) this.size[i] = s;
  }

  dirty(what: "position" | "color" | "size" = "position") {
    this.geo.getAttribute(what).needsUpdate = true;
  }
}

/** Colours are written straight to the screen, so keep them in sRGB rather than linear light. */
export const rgb = (hex: string | number) => {
  const c = new THREE.Color();
  c.setHex(typeof hex === "string" ? parseInt(hex.slice(1), 16) : hex, THREE.LinearSRGBColorSpace);
  return c;
};
export const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

export function lines(pts: number[], color: THREE.Color, opacity = 0.6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uAlpha: { value: 0 }, uC: { value: color }, uO: { value: opacity } },
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform float uAlpha,uO;uniform vec3 uC;void main(){gl_FragColor=vec4(uC,uAlpha*uO);}",
  });
  const o = new THREE.LineSegments(g, m);
  o.frustumCulled = false;
  return o;
}
