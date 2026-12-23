// npm test            content rules
// LINKS=1 npm test    also requests every link on the site
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AWARDS, LINKS, MORE, RESEARCH, STOPS } from "../src/content.ts";

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("stops run from small to large, and the title's 31 orders of magnitude is right", () => {
  STOPS.slice(1).forEach((s, i) => assert.ok(s.exp > STOPS[i].exp, `${s.id} is out of order`));
  assert.equal(Math.round(STOPS.at(-1).exp - STOPS[0].exp), 31);
});
test("every stop has a scene to draw", () => {
  const src = readFileSync(new URL("../src/scenes.ts", import.meta.url), "utf8").split("export const SCENES")[1];
  for (const s of STOPS) assert.match(src, new RegExp(`\\b${s.id}\\b`));
});
test("text is readable on every background", () => {
  for (const s of STOPS) assert.ok(contrast(s.ink, s.bg) >= 4.5, `${s.id}: ${contrast(s.ink, s.bg).toFixed(2)}`);
});
test("no em dashes anywhere in the words", () => assert.doesNotMatch(JSON.stringify([STOPS, MORE, RESEARCH, AWARDS]), /\u2014/));
test("the baked data is present", () => {
  for (const f of ["portrait", "kras", "akwatia", "pitch", "land", "ghana"]) assert.ok(existsSync(new URL(`../public/data/${f}.json`, import.meta.url)), f);
});
test("the research count on the site matches the list", () => {
  const line = STOPS.find((s) => s.id === "edmund").projects.find((p) => p.name === "Research").line;
  assert.equal(Number(line.match(/^\d+/)[0]), RESEARCH.length);
});
test("every link answers", { skip: !process.env.LINKS }, async () => {
  const urls = [...new Set([...STOPS.flatMap((s) => s.projects), ...MORE, ...RESEARCH].flatMap((p) => [p.live, p.repo, p.url]).concat(LINKS.github, LINKS.credentials, LINKS.nexora).filter((u) => u?.startsWith("http")))];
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
