// Coastlines and Ghana's border (Natural Earth, public domain, via world-atlas), trimmed for drawing.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
const load = (f) => JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${f}`, import.meta.url)));
const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const r = (d) => ([x, y]) => [+x.toFixed(d), +y.toFixed(d)];
const w = load("land-110m.json"), c = load("countries-50m.json");
const land = feature(w, w.objects.land).features.flatMap((f) => polys(f.geometry).map((p) => p[0].map(r(1))));
const ghana = polys(feature(c, c.objects.countries).features.find((f) => f.id === "288").geometry).sort((a, b) => b[0].length - a[0].length)[0][0].map(r(3));
const s = JSON.stringify({ land, ghana });
writeFileSync(new URL("../public/data/geo.json", import.meta.url), s);
console.log("geo.json", (s.length / 1024).toFixed(0), "KB,", land.length, "coastlines,", ghana.length, "border points");
