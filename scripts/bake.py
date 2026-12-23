"""Bake the real data the scenes are drawn from into small JSON files in public/data.

    python scripts/bake.py portrait | kras | akwatia | pitch

portrait  the photo, cut out from its background, as coloured points
kras      alpha-carbon coordinates of KRAS G12D from the Protein Data Bank (entry 4DSN)
akwatia   ground elevation around Akwatia, Ghana, from the Open-Meteo elevation API
pitch     the player tracks Touchline produced from its simulated match
"""

import json
import re
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
OUT.mkdir(parents=True, exist_ok=True)


def get(url: str) -> str:
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read().decode()


def save(name: str, obj) -> None:
    p = OUT / name
    p.write_text(json.dumps(obj, separators=(",", ":")), encoding="utf-8")
    print(f"{name}: {p.stat().st_size / 1024:.0f} KB")


def portrait() -> None:
    import cv2

    img = cv2.imread(str(ROOT / "scripts" / "portrait-source.jpg"))
    h, w = img.shape[:2]
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    # Rough guess of where the person is; GrabCut finds the real outline.
    cv2.ellipse(mask, (325, 170), (78, 105), 0, 0, 360, cv2.GC_FGD, -1)
    cv2.rectangle(mask, (110, 430), (520, 960), cv2.GC_FGD, -1)
    cv2.ellipse(mask, (320, 190), (125, 160), 0, 0, 360, cv2.GC_PR_FGD, 6)
    mask[(mask != cv2.GC_FGD) & (np.arange(h)[:, None] > 330)] = cv2.GC_PR_FGD
    mask[:, :18] = mask[:, -40:] = cv2.GC_BGD
    mask[:40] = cv2.GC_BGD
    # The jaw and neck are certain; the street light glowing beside them is certainly not him.
    jaw = np.array([[238, 190], [243, 262], [256, 300], [262, 345], [262, 372], [390, 372], [392, 300], [408, 250], [412, 190]])
    cv2.fillPoly(mask, [jaw], cv2.GC_FGD)
    light = np.zeros_like(mask)
    cv2.circle(light, (234, 312), 24, 1, -1)
    cv2.fillPoly(light, [jaw], 0)
    light[338:] = 0
    mask[light > 0] = cv2.GC_BGD
    cv2.grabCut(img, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    fg = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
    fg = (lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    cv2.imwrite(str(ROOT / "scripts" / "portrait-mask.png"), fg * 255)

    # Bust crop, then one point per grid cell, denser on the face than on the suit.
    img = cv2.convertScaleAbs(img, alpha=1.12, beta=10)
    pts = []
    rng = np.random.default_rng(4)
    for step, y0, y1 in ((2.15, 40, 385), (3.3, 385, 640)):
        for y in np.arange(y0, y1, step):
            for x in np.arange(20, w - 30, step):
                if fg[int(y), int(x)]:
                    jx, jy = rng.normal(0, 0.35, 2)
                    b, g, r = img[int(y), int(x)]
                    pts.append([x + jx, y + jy, r, g, b])
    p = np.array(pts, float)
    p[:, 0] = (p[:, 0] - 322) / 300
    p[:, 1] = -(p[:, 1] - 330) / 300
    flat = np.column_stack([np.round(p[:, :2] * 1000), p[:, 2:]]).astype(int)
    save("portrait.json", flat.ravel().tolist())
    print(len(flat), "points")


def kras() -> None:
    cif = get("https://models.rcsb.org/v1/4dsn/atoms?label_atom_id=CA&encoding=cif")
    cols = re.findall(r"^_atom_site\.(\w+)", cif, re.M)
    rows = [ln.split() for ln in cif.splitlines() if ln.startswith("ATOM")]
    ix = {c: i for i, c in enumerate(cols)}
    seen, xyz, nums, names = set(), [], [], []
    for r in rows:
        n = int(r[ix["auth_seq_id"]])
        if n in seen:
            continue
        seen.add(n)
        nums.append(n)
        names.append(r[ix["label_comp_id"]])
        xyz.append([float(r[ix[f"Cartn_{a}"]]) for a in "xyz"])
    a = np.array(xyz)
    a -= a.mean(0)
    extent = np.linalg.norm(a, axis=1).max() * 2
    i12 = nums.index(12)
    print(f"{len(a)} residues, about {extent / 10:.1f} nm across, residue 12 is {names[i12]}")
    assert names[i12] == "ASP", "expected the G12D mutation"
    save("kras.json", {"ca": np.round(a / np.abs(a).max(), 3).tolist(), "mut": i12})


def akwatia() -> None:
    n, half = 22, 0.075  # about 16.6 km across
    lats = np.linspace(6.05 + half, 6.05 - half, n)
    lons = np.linspace(-0.80 - half, -0.80 + half, n)
    pairs = [(la, lo) for la in lats for lo in lons]
    out = []
    for k in range(0, len(pairs), 100):
        part = pairs[k : k + 100]
        q = ",".join(f"{p[0]:.4f}" for p in part), ",".join(f"{p[1]:.4f}" for p in part)
        url = f"https://api.open-meteo.com/v1/elevation?latitude={q[0]}&longitude={q[1]}"
        out += json.loads(get(url))["elevation"]
        time.sleep(1)
    print(f"elevation {min(out):.0f} to {max(out):.0f} m")
    save("akwatia.json", {"n": n, "z": [round(v) for v in out]})


def pitch() -> None:
    html = Path(r"C:\Projects\Touchline\out\demo\replay.html").read_text(encoding="utf-8")
    d = json.loads(re.search(r"const D = (\{.*?\});\n", html, re.S).group(1).replace("<\\/", "</"))
    step = 5  # 25 fps to 5 fps; the page interpolates
    frames = range(0, d["frames"], step)
    r = lambda v: None if v is None else round(v, 1)  # noqa: E731
    players = [
        {"t": p["team"], "x": [r(p["x"][f]) for f in frames], "y": [r(p["y"][f]) for f in frames]}
        for p in d["players"]
    ]
    ball = [[r(d["ball"][a][f]) for f in frames] for a in (0, 1)]
    save("pitch.json", {"fps": d["fps"] / step, "players": players, "ball": ball})


if __name__ == "__main__":
    {"portrait": portrait, "kras": kras, "akwatia": akwatia, "pitch": pitch}[sys.argv[1]]()
