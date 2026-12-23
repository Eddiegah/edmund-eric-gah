import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./style.css";
import * as THREE from "three";
import { AWARDS, LINKS, MORE, RESEARCH, STOPS, type Project } from "./content";
import { rgb, shared } from "./points";
import { SCENES, type Scene } from "./scenes";
import { Drone } from "./sound";

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const LAST = STOPS.length - 1;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* ------------------------------------------------------------------ words */
const UNITS: [number, string][] = [[9.461e15, "light-years"], [1.496e11, "times the distance to the Sun"], [1e3, "kilometres"], [1, "metres"], [1e-2, "centimetres"], [1e-3, "millimetres"], [1e-6, "micrometres"], [1e-9, "nanometres"]];
const human = (e: number) => {
  const m = 10 ** e, [u, name] = UNITS.find(([k]) => m >= k) ?? UNITS[UNITS.length - 1], v = m / u;
  return `${v >= 100 ? Math.round(+v.toPrecision(2)).toLocaleString("en") : v.toPrecision(2)} ${name}`;
};
const minus = (n: number, d = 1) => n.toFixed(d).replace("-", "−").replace(/^−0\.0$/, "0.0");

const link = (href: string, text: string, cls = "") => {
  const inside = href.startsWith("#");
  return `<a class="${cls}" href="${href}"${inside ? "" : ' target="_blank" rel="noopener"'}>${text}</a>`;
};
const row = (p: Project) => `<li>${link(p.live ?? p.repo!, esc(p.name), "name")}<span class="line">${esc(p.line)}</span>${p.live && p.repo ? link(p.repo, `Code<span class="sr"> for ${esc(p.name)}</span>`, "code") : ""}</li>`;

$("#stops").innerHTML = STOPS.map((s, i) => `
<section id="${s.id}" aria-label="${esc(s.thing)}, ${esc(s.size)}"><div class="panel" data-i="${i}" style="--w:${Math.round(62 + (i / LAST) * 76)}%">
  ${i ? `<h2>${esc(s.title)}</h2>` : `<h1><span>Edmund Eric Gah</span> <span class="tag">${esc(s.title)}</span></h1>`}
  <p class="body">${esc(s.body)}</p>
  <ul class="work">${s.projects.map(row).join("")}</ul>
  ${s.hint ? `<p class="hint">${esc(s.hint)}</p>` : ""}
  ${i === LAST ? `<p class="contact">${link(`mailto:${LINKS.email}`, "Email me", "big")}${link(LINKS.linkedin, "LinkedIn", "big")}${link(LINKS.github, "GitHub", "big")}</p>` : ""}
</div></section>`).join("");

const all = [...STOPS.flatMap((s) => (s.id === "edmund" ? [] : s.projects.map((p) => ({ ...p, exp: s.exp })))), ...MORE].sort((a, b) => a.exp - b.exp);
$("#work-list").innerHTML = all.map((p) => `<li data-q="${esc(`${p.name} ${p.line}`.toLowerCase())}"><span class="exp">10<sup>${minus(Math.round(p.exp), 0)}</sup> m</span>${link(p.live ?? p.repo!, esc(p.name), "name")}<span class="line">${esc(p.line)}</span><span class="links">${p.live ? link(p.live, "Open") : ""}${p.repo ? link(p.repo, "Code") : ""}</span></li>`).join("");
$("#research-list").innerHTML = RESEARCH.map((r) => `<li>${r.url ? link(r.url, esc(r.title), "name") : `<span class="name">${esc(r.title)}</span>`}<span class="line">${esc(r.where)}</span></li>`).join("");
$("#award-list").innerHTML = AWARDS.map((r) => `<li><span class="name">${esc(r.title)}</span><span class="line">${esc(r.where)}</span></li>`).join("");
$("#work-count").textContent = String(all.length);
$("#ruler").innerHTML = Array.from({ length: 32 }, (_, k) => `<i style="--y:${(k / 31) * 100}%"${k % 10 === 0 ? ' class="ten"' : ""}></i>`).join("") +
  STOPS.map((s, i) => `<a href="#${s.id}" data-i="${i}" style="--y:${((s.exp + 10) / 31) * 100}%"><span>${esc(s.thing)}</span></a>`).join("") + '<b id="caret"></b>';

/* ------------------------------------------------------------------ index */
const dlg = $<HTMLDialogElement>("#index");
const openIndex = (to?: string) => { if (!dlg.open) dlg.showModal(); const el = to ? document.getElementById(to) : null; if (el) el.scrollIntoView(); else dlg.scrollTop = 0; };
$("#open-index").onclick = () => openIndex();
$("#close-index").onclick = () => dlg.close();
$<HTMLInputElement>("#filter").oninput = (e) => {
  const q = (e.target as HTMLInputElement).value.trim().toLowerCase(); let n = 0;
  document.querySelectorAll<HTMLElement>("#work-list li").forEach((li) => { li.hidden = !li.dataset.q!.includes(q); if (!li.hidden) n++; });
  $("#none").hidden = n > 0;
};

/* ------------------------------------------------------------------ stage */
const canvas = $<HTMLCanvasElement>("#stage");
let gl: THREE.WebGLRenderer | null = null;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" }); gl.outputColorSpace = THREE.LinearSRGBColorSpace; } catch { document.body.classList.add("flat"); }
const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
cam.position.z = 10;
let W = 1, H = 1, narrow = false, dpr = Math.min(devicePixelRatio, 1.75);
const K = 9; // how much bigger each stop is than the one before, on screen
const scenes: (Scene | null)[] = STOPS.map(() => null);
const bgs = STOPS.map((s) => rgb(s.bg)), inks = STOPS.map((s) => rgb(s.ink));

function resize() {
  W = innerWidth; H = innerHeight; narrow = W < 860;
  shared.uAspect.value = W / H;
  if (!gl) return;
  gl.setPixelRatio(dpr); gl.setSize(W, H, false);
  cam.aspect = W / H;
  // slide the picture so the subject sits beside the words, or above them on a phone
  cam.setViewOffset(W, H, narrow ? 0 : -W * 0.19, narrow ? H * 0.105 : 0, W, H);
  cam.position.z = narrow ? 10 * Math.max(1, (0.95 * H) / W / 0.92) : 10 * Math.max(1, 1.62 / (W / H));
  cam.updateProjectionMatrix();
  shared.uPx.value = (H * dpr) / (2 * Math.tan((35 * Math.PI) / 360));
}
addEventListener("resize", resize); resize();

/* dust that streams past as you zoom, so the speed is felt between stops */
const DUST = 700, dustGeo = new THREE.BufferGeometry(), dir = new Float32Array(DUST * 3), ph = new Float32Array(DUST);
for (let i = 0; i < DUST; i++) { const a = Math.random() * 6.283; dir.set([Math.cos(a), Math.sin(a), (Math.random() - 0.5) * 0.5], i * 3); ph[i] = Math.random(); }
dustGeo.setAttribute("position", new THREE.BufferAttribute(dir, 3)); dustGeo.setAttribute("ph", new THREE.BufferAttribute(ph, 1));
const dustMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uP: { value: 0 }, uC: { value: new THREE.Color() }, uD: { value: 1 }, uA: { value: 0.3 } },
  vertexShader: `attribute float ph;uniform float uP,uD;varying float a;void main(){float k=fract(ph-uP*.8);float r=.9*exp(k*2.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position*r,1.);gl_PointSize=uD*(1.+k*2.2);a=smoothstep(0.,.25,k)*smoothstep(1.,.7,k);}`,
  fragmentShader: `uniform vec3 uC;uniform float uA;varying float a;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(uC,a*uA);}`,
});
const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; world.add(dust);

async function load(i: number) {
  if (scenes[i] || !gl) return;
  const s = await SCENES[STOPS[i].id]();
  s.group.visible = false;
  const holder = new THREE.Group(); holder.add(s.group); world.add(holder);
  s.group = holder; scenes[i] = s;
}

/* ------------------------------------------------------------------ scroll to zoom */
const step = () => H * 1.15;
let target = 0, p = 0, shown = -1, intro = 0; // intro counts 1 to 0 during the opening shot
const readScroll = () => { const y = clamp(scrollY / step(), 0, LAST), i = Math.floor(y); target = i + smooth(0.2, 0.8, y - i); };
const goto = (i: number) => scrollTo({ top: clamp(i, 0, LAST) * step(), behavior: calm.matches ? "auto" : "smooth" });
addEventListener("scroll", () => { readScroll(); if (scrollY > 4) { intro = 0; waiting = false; } }, { passive: true });

document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a) return;
  const id = a.hash.slice(1), i = STOPS.findIndex((s) => s.id === id);
  if (i >= 0) { e.preventDefault(); intro = 0; history.replaceState(null, "", i ? `#${id}` : location.pathname); goto(i); }
  else if (id.startsWith("index-")) { e.preventDefault(); openIndex(id); }
});
addEventListener("keydown", (e) => {
  if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input")) return;
  const on = (e.target as HTMLElement).closest("a,button"), now = Math.round(target);
  const d = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey && !on) ? 1 : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) || (e.key === " " && !on) ? -1 : 0;
  if (d) { e.preventDefault(); intro = 0; goto(now + d); }
});

/* pointer, and a tap on the picture */
const ptr = { x: 9, y: 9, on: false };
addEventListener("pointermove", (e) => { ptr.x = (e.clientX / W) * 2 - 1; ptr.y = 1 - (e.clientY / H) * 2; ptr.on = true; }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { ptr.on = false; });
addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") ptr.on = false; });
addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest("a,button,dialog,input,.panel")) scenes[Math.round(p)]?.tap?.(); });

document.addEventListener("quakes", (e) => {
  const d = (e as CustomEvent<{ n: number; max: number } | null>).detail;
  $("#earth .body").textContent = d
    ? `The pulses are the last 24 hours of earthquakes above magnitude 2.5, straight from the US Geological Survey: ${d.n} of them, the strongest a ${d.max.toFixed(1)}.`
    : "This globe shows the last 24 hours of earthquakes. The live feed isn't answering right now, so it's quiet. Reload to try again.";
});

/* ------------------------------------------------------------------ frame */
const panels = [...document.querySelectorAll<HTMLElement>(".panel")], marks = [...document.querySelectorAll<HTMLElement>("#ruler a")];
const num = $("#num"), label = $("#label"), caret = $("#caret"), title = $("#title-card"), root = document.documentElement.style;
const bg = bgs[0].clone(), ink = inks[0].clone(), v = new THREE.Vector3(), want = new THREE.Color();
const drone = new Drone();
const lum = (c: THREE.Color) => 0.2126 * c.r ** 2.2 + 0.7152 * c.g ** 2.2 + 0.0722 * c.b ** 2.2;
const css = (c: THREE.Color) => `rgb(${(c.r * 255) | 0} ${(c.g * 255) | 0} ${(c.b * 255) | 0})`;
let last = performance.now(), slow = 0, introFrom = 0, ready = false, waiting = false; // waiting: hold at the galaxy until every scene is built

function frame(now: number) { requestAnimationFrame(frame); tick(now); }
function tick(now: number, force = false) {
  const dt = clamp((now - last) / 1000, 0, 0.05), t = now / 1000, before = p;
  if (ready && !intro && now - last > 38) slow++; else slow = Math.max(0, slow - 0.25);
  if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); slow = 0; resize(); } // keep weak machines smooth
  last = now;

  if (intro) {
    const k = clamp((now - introFrom) / 5200);
    p = LAST * (1 - (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2));
    intro = k < 1 ? 1 - k : 0;
  } else if (!waiting) p += (target - p) * (calm.matches ? 1 : 1 - Math.exp(-dt * 7));
  const settle = title.classList.contains("gone");
  if (!settle && ready && (!intro || intro < 0.2)) { title.classList.add("gone"); document.body.classList.add("open"); }
  title.style.setProperty("--w", `${50 + (p / LAST) * 100}%`);

  const i = clamp(Math.floor(p), 0, LAST), j = Math.min(LAST, i + 1), f = p - i, near = Math.round(p), rest = Math.abs(p - near);
  // colours follow slowly, so a fast zoom is a wash and never a strobe
  want.copy(bgs[i]).lerp(bgs[j], smooth(0.3, 0.7, f)); if (intro) want.lerp(bgs[0], 0.72);
  bg.lerp(want, 1 - Math.exp(-dt * 5));
  const light = lum(bg) > 0.3; want.copy(inks[near]); if (lum(want) > 0.3 === light) want.set(light ? 0x140f0a : 0xffffff);
  ink.lerp(want, 1 - Math.exp(-dt * 12));
  root.setProperty("--bg", css(bg)); root.setProperty("--ink", css(ink)); root.setProperty("--accent", STOPS[near].accent);

  const e = STOPS[i].exp + (STOPS[j].exp - STOPS[i].exp) * f;
  num.textContent = minus(rest < 0.02 ? STOPS[near].exp : e);
  label.textContent = rest < 0.12 ? `${STOPS[near].thing}, ${STOPS[near].size}` : human(e);
  caret.style.setProperty("--y", `${((e + 10) / 31) * 100}%`);
  drone.set(p);

  const vis = !intro && settle && rest < 0.3 ? near : -1;
  if (vis !== shown) {
    panels[shown]?.classList.remove("on"); marks[shown]?.removeAttribute("aria-current");
    if (vis >= 0) { panels[vis].classList.add("on"); marks[vis].setAttribute("aria-current", "true"); history.replaceState(null, "", vis ? `#${STOPS[vis].id}` : location.pathname); $("#live").textContent = `${STOPS[vis].thing}, ${STOPS[vis].size}. ${STOPS[vis].title}`; }
    shown = vis;
  }
  if (!gl || (document.hidden && !force)) return;

  shared.uTime.value = t;
  const far = !ptr.on || intro > 0;
  shared.uMouse.value.set(far ? 9 : ptr.x, far ? 9 : ptr.y);
  v.set(ptr.x, ptr.y, 0.5).unproject(cam).sub(cam.position); const m = -cam.position.z / v.z, px = far ? 99 : cam.position.x + v.x * m, py = far ? 99 : cam.position.y + v.y * m;
  scenes.forEach((s, n) => {
    if (!s) return;
    const rel = n - p, a = rel > 0 ? 1 - smooth(0.3, 0.72, rel) : smooth(-0.96, -0.42, rel);
    s.group.visible = a > 0.01; s.group.children[0].visible = true;
    if (!s.group.visible) return;
    const k = K ** rel; s.group.scale.setScalar(k);
    s.update?.({ t, dt: calm.matches ? dt * 0.25 : dt, px, py, active: Math.abs(rel) < 0.5 });
    s.group.traverse((o) => { const u = ((o as THREE.Points).material as THREE.ShaderMaterial)?.uniforms; if (u?.uAlpha) { u.uAlpha.value = a; if (u.uScatter) { u.uScatter.value = rel > 0 ? rel * 0.8 : 0; u.uScale.value = k; } } });
  });
  dustMat.uniforms.uP.value = p; dustMat.uniforms.uC.value.copy(ink); dustMat.uniforms.uD.value = dpr;
  dustMat.uniforms.uA.value = 0.16 + Math.min(0.6, Math.abs(p - before) / Math.max(dt, 0.001) * 0.35);
  gl.render(world, cam);
}

/* ------------------------------------------------------------------ start */
const soundBtn = $("#sound");
soundBtn.onclick = () => { const on = drone.toggle(); soundBtn.setAttribute("aria-pressed", String(on)); soundBtn.textContent = on ? "Sound on" : "Sound off"; };

history.scrollRestoration = "manual"; // the address says where to start, so a reload or a shared link lands on the right stop
async function start() {
  const deep = STOPS.findIndex((s) => `#${s.id}` === location.hash);
  let seen = false; try { seen = sessionStorage.getItem("seen") === "1"; sessionStorage.setItem("seen", "1"); } catch { /* private window */ }
  const play = !!gl && deep < 0 && !seen && !calm.matches && scrollY < 4;
  if (deep > 0) { scrollTo({ top: deep * step(), behavior: "instant" }); }
  waiting = play; readScroll(); p = play ? LAST : target; bg.copy(bgs[play ? 0 : Math.round(p)]); ink.copy(inks[play ? 0 : Math.round(p)]);
  requestAnimationFrame(frame);
  const order = STOPS.map((_, i) => i).sort((a, b) => Math.abs(a - p) - Math.abs(b - p));
  for (const i of order) { // one scene per frame keeps the page responsive while it builds
    await load(i).catch(() => undefined);
    await new Promise(requestAnimationFrame);
    if (!play) ready = true;
  }
  if (play && scrollY < 4) { introFrom = performance.now(); intro = 1; }
  waiting = false; ready = true;
}
start();
if (import.meta.env.DEV) Object.assign(window, { oom: { get p() { return p; }, get scenes() { return scenes; }, get dpr() { return dpr; }, gl, jump(i: number) { intro = 0; scrollTo(0, i * step()); readScroll(); p = target; if (i % 1) p = target = i; for (let k = 0; k < 90; k++) { last -= 40; tick(last + 40, true); } } } });
