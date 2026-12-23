import "@fontsource-variable/funnel-display";
import "@fontsource-variable/funnel-sans";
import "./style.css";
import { ABOUT, AWARDS, FEATURES, LINKS, MORE, RESEARCH, TAGLINE, type Project } from "./content";
import type { Data } from "./models";
import type { Stage, View } from "./stage";

const $ = <T extends HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "\u2019");
const out = (href: string, text: string, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${href}"${/^http/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
const find = (name: string) => MORE.find((p) => p.name === name)!;

/* ---------------------------------------------------------------- words */
$("#tag").textContent = TAGLINE;
$("#stack").insertAdjacentHTML("beforeend", FEATURES.map((f, i) => `
<section id="${f.id}" class="panel ${i % 2 ? "flip" : ""}" style="--bg:${f.bg};--ink:${f.ink};--fit:${Math.max(...f.name.split(" ").map((w) => w.length))}" aria-label="${esc(f.name)}">
  ${i ? "" : '<span id="work"></span>'}
  <div class="inner"><canvas aria-hidden="true"></canvas>
    <p class="size">${esc(f.size)}</p>
    <div class="copy">
      <h2>${esc(f.name)}</h2>
      <p class="line">${esc(f.line)}</p>
      <p class="body">${esc(f.body)}</p>
      ${f.hint ? `<p class="hint${f.model === "robot" ? " mouse" : ""}">${esc(f.hint)}</p>` : ""}
      <p class="acts">${f.live ? out(f.live, `Open ${esc(f.name)}`, "btn") + out(f.repo!, "Code", "btn ghost") : out(f.repo!, "See the code", "btn")}</p>
      ${f.also.length ? `<p class="also">Also: ${f.also.map(find).map((p) => out(p.live ?? p.repo!, esc(p.name))).join(", ")}</p>` : ""}
    </div>
  </div>
</section>`).join(""));

$("#about").innerHTML = `<p class="lead">${esc(ABOUT[0])}</p><p>${esc(ABOUT[1])}</p><p>${out(LINKS.nexora, "Visit Nexora")}</p>`;
const item = (p: Project) => `<li data-q="${esc(`${p.name} ${p.line}`.toLowerCase())}">${out(p.live ?? p.repo!, esc(p.name), "name")}<span>${esc(p.line)}</span><span class="links">${p.live ? out(p.live, `Open<span class="sr"> ${esc(p.name)}</span>`) : ""}${p.repo ? out(p.repo, `Code<span class="sr"> for ${esc(p.name)}</span>`) : ""}</span></li>`;
$("#list").innerHTML = MORE.map(item).join("");
$("#papers").innerHTML = RESEARCH.map((r) => `<li>${r.url ? out(r.url, esc(r.title)) : `<b>${esc(r.title)}</b>`}<span>${esc(r.where)}</span></li>`).join("");
$("#awards").innerHTML = AWARDS.map((r) => `<li><b>${esc(r.title)}</b><span>${esc(r.where)}</span></li>`).join("");
$("#ways").innerHTML = out(`mailto:${LINKS.email}`, LINKS.email, "mail") + `<span>${out(LINKS.linkedin, "LinkedIn", "btn")}${out(LINKS.github, "GitHub", "btn ghost")}</span>`;
$<HTMLInputElement>("#filter").oninput = (e) => {
  const q = (e.target as HTMLInputElement).value.trim().toLowerCase(); let n = 0;
  document.querySelectorAll<HTMLElement>("#list li").forEach((li) => { li.hidden = !li.dataset.q!.includes(q); if (!li.hidden) n++; });
  $("#none").hidden = n > 0;
};
document.addEventListener("quakes", (e) => {
  const d = (e as CustomEvent<{ n: number; max: number }>).detail;
  $("#pulseglobe .body").textContent = `The red rings are the last 24 hours of earthquakes above magnitude 2.5, live from the US Geological Survey: ${d.n} of them, the strongest a ${d.max.toFixed(1)}.`;
});

/* ---------------------------------------------------------------- titles rise letter by letter; screen readers get the plain words */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (!calm.matches) {
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in"); else if (e.boundingClientRect.top > 0) e.target.classList.remove("in"); }), { threshold: 0.25 });
  document.querySelectorAll<HTMLElement>("h1, h2").forEach((h) => {
    const words = h.textContent!.trim(), hero = h.tagName === "H1"; let i = 0;
    const cut = (w: string) => `<span class="word">${[...w].map((c) => `<i style="--i:${i++}">${esc(c)}</i>`).join("")}</span>`;
    const rows = hero ? ["Edmund", "Eric Gah"] : [words];
    h.innerHTML = `<span class="sr">${esc(words)}</span>` + rows.map((r) => `<span class="row" aria-hidden="true">${r.split(" ").map(cut).join(" ")}</span>`).join(" ");
    h.classList.add("rise"); seen.observe(h.closest<HTMLElement>(".copy") ?? h); if (h.closest(".copy")) h.closest(".copy")!.classList.add("rise-all");
  });
}

/* ---------------------------------------------------------------- scrolling: each page slides over the last */
const panels = [...document.querySelectorAll<HTMLElement>(".panel")], inners = panels.map((p) => $(".inner", p)), stack = $("#stack"), header = $("#top"), contact = $("#contact");
let H = panels[0].offsetHeight, W = document.documentElement.clientWidth;
/** -1 fully below the screen, 0 filling it, 1 fully covered by the next page */
const where = [...panels.map(() => 1), -1];
const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const jump = (id: string, smooth = true) => {
  const i = id === "work" ? 1 : panels.findIndex((p) => p.id === id), el = document.getElementById(id);
  if (!el) return false;
  // sticky pages all report the same position, so go by their order instead
  const top = i >= 0 ? stack.offsetTop + i * H : el.getBoundingClientRect().top + scrollY;
  scrollTo({ top, behavior: smooth && !calm.matches ? "smooth" : "instant" });
  return true;
};
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (a && jump(a.hash.slice(1))) { e.preventDefault(); history.replaceState(null, "", a.hash === "#home" ? location.pathname : a.hash); }
});
function layout() {
  const y = scrollY - stack.offsetTop;
  panels.forEach((p, i) => {
    const s = Math.max(-1, Math.min(1, (y - i * H) / H)); where[i] = s;
    const c = Math.max(0, s); inners[i].style.transform = c > 0 && c < 1 && !calm.matches ? `scale(${1 - c * 0.07})` : ""; p.style.setProperty("--dim", String(c * 0.55));
    const edge = s < 0 && !calm.matches ? Math.min(1, -s * 2.5) * 3 : 0; p.style.borderRadius = edge ? `${edge.toFixed(2)}rem ${edge.toFixed(2)}rem 0 0` : ""; // arrives as a rounded card
    p.style.visibility = s >= 1 && i < panels.length - 1 ? "hidden" : ""; // nothing hidden behind can take focus
  });
  where[panels.length] = Math.max(-1, Math.min(0, -contact.getBoundingClientRect().top / H));
  const at = y + 40, i = Math.floor(at / H);
  header.style.color = at < panels.length * H ? getComputedStyle(panels[Math.min(panels.length - 1, Math.max(0, i))]).getPropertyValue("--ink") : "";
  theme.content = at < panels.length * H ? getComputedStyle(panels[Math.min(panels.length - 1, Math.max(0, i))]).backgroundColor : "#fffdf8";
  header.classList.toggle("first", at < H * 0.6); header.classList.toggle("solid", at >= panels.length * H); header.classList.toggle("gold", contact.getBoundingClientRect().top < 40);
}
addEventListener("scroll", layout, { passive: true });

/* ---------------------------------------------------------------- 3D, loaded after the words */
const pointer = { x: 0, y: 0, on: false };
addEventListener("pointermove", (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2; pointer.on = true; }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { pointer.on = false; });
addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") pointer.on = false; });

/** which page is under the pointer, and where on it */
const surfaces = [...panels, contact];
let views: (View | null)[] = [], held: { v: View; c: HTMLElement; x: number; y: number; far: boolean } | null = null;
const tip = $("#tip");
const spot = (e: { target: EventTarget | null; clientX: number; clientY: number }) => {
  const el = (e.target as HTMLElement).closest?.<HTMLElement>(".panel, .contact"), v = el && views[surfaces.indexOf(el)];
  if (!el || !v || (e.target as HTMLElement).closest("a, button, input")) return null;
  const c = $("canvas", el), r = c.getBoundingClientRect(); return { v, c, x: e.clientX - r.left, y: e.clientY - r.top };
};
addEventListener("pointermove", (e) => {
  if (held) { const r = held.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (Math.hypot(x - held.x, y - held.y) > 6) held.far = true; held.v.drag(x, y); return; }
  if (e.pointerType !== "mouse") return;
  const s = spot(e), what = s ? s.v.over(s.x, s.y) : null; document.documentElement.style.cursor = what === null ? "" : what ? "pointer" : "grab";
  tip.textContent = what || tip.textContent; tip.classList.toggle("on", !!what); tip.style.translate = `${e.clientX}px ${e.clientY}px`;
}, { passive: true });
addEventListener("pointerdown", (e) => { if (e.button) return; const s = spot(e); if (s?.v.down(s.x, s.y)) { held = { ...s, far: false }; document.documentElement.classList.add("holding"); } });
const drop = (tap: boolean) => { if (!held) return; const id = held.v.up(tap && !held.far); held = null; document.documentElement.classList.remove("holding"); if (id) { jump(id); history.replaceState(null, "", `#${id}`); tip.classList.remove("on"); } };
addEventListener("pointerup", () => drop(true)); addEventListener("pointercancel", () => drop(false));
// on phones, a finger on a fallen object throws it; anywhere else it scrolls as usual
contact.addEventListener("touchstart", (e) => { const t = e.touches[0], s = spot({ target: e.target, clientX: t.clientX, clientY: t.clientY }); if (s && s.v.over(s.x, s.y) !== null) e.preventDefault(); }, { passive: false });

async function start() {
  layout();
  if (location.hash) requestAnimationFrame(() => jump(location.hash.slice(1), false));
  const json = async (f: string) => (await fetch(`/data/${f}.json`)).json();
  let stage: Stage;
  try {
    const [m, kras, geo, pitch] = await Promise.all([import("./stage"), json("kras"), json("geo"), json("pitch")]);
    const data: Data = { kras, geo, pitch };
    stage = new m.Stage();
    const size = () => { H = panels[0].offsetHeight; W = document.documentElement.clientWidth; stage.resize(W, H); views.forEach((v) => v?.resize(W, H)); layout(); };
    stage.resize(W, H);
    const canvases = surfaces.map((p) => [...p.querySelectorAll("canvas")]);
    views = surfaces.map(() => null);
    const make = (i: number) => { views[i] ??= i === panels.length ? stage.pile(canvases[i][0], data) : i ? stage.feature(canvases[i][0], FEATURES[i - 1].model, data, i % 2 === 0) : stage.hero(canvases[0][0], canvases[0][1], $<HTMLImageElement>("#face"), data); views[i]!.resize(W, H); };
    addEventListener("resize", () => { if (panels[0].offsetHeight !== H || document.documentElement.clientWidth !== W) size(); });
    let last = performance.now(), slow = 0;
    const tick = (now: number) => {
      requestAnimationFrame(tick);
      const gap = now - last, dt = Math.max(0, Math.min(0.05, gap / 1000)); last = now;
      slow = gap > 34 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.2); if (slow > 45 && stage.coarser()) { slow = 0; size(); }
      where.forEach((s, i) => { if (s > -1 && s < 1) { make(i); views[i]!.draw({ t: now / 1000, dt: calm.matches ? dt * 0.2 : dt, enter: calm.matches ? 0 : Math.min(0, s), pointer }); } });
    };
    make(Math.max(0, where.findIndex((s) => s > -1 && s < 1)));
    await views.find((v) => v)!.warm();
    document.body.classList.add("ready"); performance.mark("first-ready");
    requestAnimationFrame(tick);
    // build the other pages while the visitor reads, one at a time
    const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (let i = 1; i < surfaces.length; i++) {
      await rest(60); make(i); await views[i]!.warm(); await rest(30);
      if (where[i] <= -1) views[i]!.draw({ t: 0, dt: 0, enter: -1, pointer }); // first draw uploads shapes and pictures
    }
    performance.mark("all-ready");
  } catch (e) { console.error(e); document.body.classList.add("ready"); }
}
void start();
