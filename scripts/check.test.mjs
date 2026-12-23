// npm test            content rules
// LINKS=1 npm test    also requests every link on the site
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { ABOUT, AWARDS, FEATURES, LINKS, MORE, RESEARCH, TAGLINE } from "../src/content.ts";

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("every flagship has an object to draw", () => {
  const src = readFileSync(new URL("../src/models.ts", import.meta.url), "utf8");
  for (const f of FEATURES) assert.match(src, new RegExp(`export function ${f.model}\\(`));
});
test("related projects are all in the full list, and nothing is listed twice", () => {
  const names = [...FEATURES, ...MORE].map((p) => p.name);
  assert.equal(new Set(names).size, names.length);
  for (const f of FEATURES) for (const n of f.also) assert.ok(MORE.some((p) => p.name === n), `${f.name} mentions ${n}`);
});
test("every project links somewhere", () => { for (const p of [...FEATURES, ...MORE]) assert.ok(p.repo || p.live, p.name); });
test("text is readable on every background", () => {
  for (const f of FEATURES) assert.ok(contrast(f.ink, f.bg) >= 4.5, `${f.id}: ${contrast(f.ink, f.bg).toFixed(2)}`);
});
test("no em dashes anywhere in the words", () => assert.doesNotMatch(JSON.stringify([FEATURES, MORE, RESEARCH, AWARDS, ABOUT, TAGLINE]) + readFileSync(new URL("../index.html", import.meta.url), "utf8"), /\u2014/));
test("the data and pictures are present", () => {
  for (const f of ["data/kras.json", "data/pitch.json", "data/geo.json", "edmund.webp", "og.jpg"]) assert.ok(existsSync(new URL(`../public/${f}`, import.meta.url)), f);
});
test("every link answers", { skip: !process.env.LINKS }, async () => {
  const urls = [...new Set([...FEATURES, ...MORE, ...RESEARCH].flatMap((p) => [p.live, p.repo, p.url]).concat(LINKS.github, LINKS.credentials, LINKS.nexora).filter((u) => u?.startsWith("http")))];
  const bad = [], walled = [];
  await Promise.all(urls.map(async (u) => {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { "user-agent": "Mozilla/5.0" } });
      if ([403, 999, 429].includes(r.status)) walled.push(`${r.status} ${u}`); // sites that refuse scripts, not dead links
      else if (!r.ok || /vercel\.com\/login/.test(r.url)) bad.push(`${r.status} ${u}`);
    } catch (e) { bad.push(`${e.name} ${u}`); }
  }));
  console.log(`${urls.length} links checked${walled.length ? `, could not verify: ${walled.join(", ")}` : ""}`);
  assert.deepEqual(bad, []);
});
