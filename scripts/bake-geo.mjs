// Bakes coastlines and Ghana's border (Natural Earth, public domain, via world-atlas) into points.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
const load = (f) => JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${f}`, import.meta.url)));
const out = (f, o) => { const s = JSON.stringify(o); writeFileSync(new URL(`../public/data/${f}`, import.meta.url), s); console.log(f, (s.length / 1024).toFixed(0) + " KB"); };
const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const boxed = (g) => polys(g).map((p) => ({ p, x0: Math.min(...p[0].map((q) => q[0])), x1: Math.max(...p[0].map((q) => q[0])), y0: Math.min(...p[0].map((q) => q[1])), y1: Math.max(...p[0].map((q) => q[1])) }));
const hit = (x, y, bs) => bs.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && inRing(x, y, b.p[0]) && !b.p.slice(1).some((h) => inRing(x, y, h)));

const w = load("land-110m.json");
// drop slivers that straddle the date line (Fiji), which would otherwise wrap round the globe
const land = feature(w, w.objects.land).features.flatMap((f) => boxed(f.geometry)).filter((b) => !(b.x1 - b.x0 > 300 && b.y1 - b.y0 < 6));
const N = 34000, pts = [];
for (let i = 0; i < N; i++) {
  const lat = (Math.asin(1 - (2 * (i + 0.5)) / N) * 180) / Math.PI, lon = ((i * 137.50776405) % 360) - 180;
  if (hit(lon, lat, land)) pts.push(Math.round(lon * 10), Math.round(lat * 10));
}
out("land.json", pts); console.log(pts.length / 2, "land points");

const c = load("countries-50m.json");
const fs = feature(c, c.objects.countries).features;
const gh = boxed(fs.find((f) => f.id === "288").geometry);
const near = ["288", "384", "854", "768", "204"];
const inside = [], around = [];
for (let y = 4.2; y < 11.8; y += 0.055) for (let x = -4.4; x < 2.6; x += 0.055) {
  const X = x + (Math.sin(x * 91 + y * 47) * 0.02), Y = y + (Math.cos(x * 53 - y * 71) * 0.02);
  if (hit(X, Y, gh)) inside.push(+X.toFixed(3), +Y.toFixed(3));
}
for (let y = 4.0; y < 12.6; y += 0.13) for (let x = -4.9; x < 5; x += 0.13)
  if (!hit(x, y, gh) && fs.some((f) => near.includes(f.id) && f.id !== "288" && hit(x, y, boxed(f.geometry)))) around.push(+x.toFixed(2), +y.toFixed(2));
const border = gh.sort((a, b) => b.p[0].length - a.p[0].length)[0].p[0].map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]);
out("ghana.json", { inside, around, border }); console.log(inside.length / 2, "inside", around.length / 2, "around", border.length, "border");
