"""Cut the person out of scripts/portrait-source.jpg and write a sharp transparent portrait."""
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
src = cv2.imread(str(ROOT / "scripts" / "portrait-source.jpg"))
SHADE = 0.6  # how brightly the shadowed ear is filled
S = 3  # work at 3x so the edge is smooth
img = cv2.resize(src, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4)
h, w = img.shape[:2]
P = lambda pts: (np.array(pts) * S).astype(np.int32)  # noqa: E731
small = cv2.resize(img, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
k = S / 2
Q = lambda pts: (np.array(pts) * k).astype(np.int32)  # noqa: E731
m = np.full(small.shape[:2], cv2.GC_BGD, np.uint8)
outer = [[222, 60], [262, 40], [330, 36], [400, 50], [436, 110], [436, 190], [428, 262], [412, 330], [470, 372], [560, 408], [600, 470], [618, 700], [612, 1000], [14, 1000], [18, 700], [46, 480], [80, 410], [190, 362], [252, 332], [230, 262], [212, 200], [212, 110]]
inner = [[250, 92], [330, 62], [400, 92], [410, 180], [404, 262], [382, 320], [388, 352], [460, 396], [540, 424], [575, 480], [590, 700], [585, 1000], [45, 1000], [45, 700], [72, 500], [100, 428], [200, 386], [262, 352], [262, 316], [246, 262], [238, 190], [240, 120]]
cv2.fillPoly(m, [Q(outer)], cv2.GC_PR_FGD)
cv2.fillPoly(m, [Q(inner)], cv2.GC_FGD)
cv2.circle(m, tuple(Q([[230, 311]])[0]), int(15 * k), cv2.GC_BGD, -1)
cv2.grabCut(small, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
fg = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
fg = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32)
a = cv2.resize(fg, (w, h), interpolation=cv2.INTER_CUBIC)
a = cv2.GaussianBlur(a, (0, 0), 5.5)
a = np.clip((a - 0.56) / 0.2, 0, 1)
# the dark corner of the left shoulder
corner = np.zeros((h, w), np.uint8)
cv2.fillPoly(corner, [P([[84, 412], [76, 414.5], [70, 418.5], [66.5, 424], [64.8, 431], [64.2, 446], [90, 446]])], 255, cv2.LINE_AA)
a = np.maximum(a, cv2.GaussianBlur(corner, (0, 0), 1.2).astype(np.float32) / 255)
# The hair is almost as dark as the night behind it, so no algorithm finds its edge. This outline was
# traced by hand on a brightened copy: jaw, ear, hair, ear, jaw, in pixels of the source photo.
HEAD = [[257, 328], [256, 320], [250.6, 300], [243.2, 280], [238, 262], [231, 253.5], [225, 243], [222.8, 230], [222.8, 217], [225, 204], [229.5, 195], [235, 188], [235, 178], [233, 166], [229, 154], [226, 143], [225.5, 130], [228, 117], [233, 103], [242, 90], [254, 77], [268, 66.5], [285, 57], [303, 50.5], [323, 47], [343, 47.5], [359, 52], [377, 60.5], [392, 73], [404, 87], [413.5, 101], [421.5, 117], [426, 133], [427, 150], [425, 167], [421, 184], [417, 197], [416.5, 210], [416.5, 227], [414.5, 247], [409, 260], [403, 268], [398.5, 283], [393.5, 300], [387.5, 317], [384, 330]]
q = np.array(HEAD, np.float32)
e = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]])
u = np.linspace(0, 1, 14, endpoint=False)[:, None]
curve = np.vstack([0.5 * (2 * e[i] + (e[i + 1] - e[i - 1]) * u + (2 * e[i - 1] - 5 * e[i] + 4 * e[i + 1] - e[i + 2]) * u**2 + (3 * e[i] - e[i - 1] - 3 * e[i + 1] + e[i + 2]) * u**3) for i in range(1, len(q))] + [q[-1:]])
head = np.zeros((h, w), np.uint8)
cv2.fillPoly(head, [np.round(curve * S * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
head = head.astype(np.float32) / 255
dist = cv2.distanceTransform((head > 0.5).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((head <= 0.5).astype(np.uint8), cv2.DIST_L2, 5)
# skin gets a crisp edge; hair gets a fine curly one, about a pixel deep in the source
rng = np.random.default_rng(42)
curl = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 1.9)
curl /= curl.std()
yy, xx = np.mgrid[0:h, 0:w] / S
hair = np.clip((192 - yy) / 12, 0, 1) * np.clip(np.maximum(150 - yy, np.abs(xx - 325) - 88) / 6 + 1, 0, 1)
crisp = np.clip(dist / 3.0 - 0.1, 0, 1)
curly = np.clip((dist + curl * 2.4) / 4.5 + 0.35, 0, 1)
headA = crisp * (1 - hair) + curly * hair
# the traced head replaces the automatic mask down to the jaw, then hands over at the collar
mix = np.clip((yy - 318) / 10, 0, 1).astype(np.float32)
a = headA * (1 - mix) + np.maximum(a, crisp * (yy < 330)) * mix
# The ear on the left is pure black in the photo (no detail survives there), which reads as a hole on a
# bright page. Fill it, inside its own outline, with the lit ear mirrored and dimmed to that side's shade.
Y = np.arange(h) / S
row = lambda pts: np.interp(Y, [q[0] for q in pts], [q[1] for q in pts])[:, None]  # noqa: E731
outer = row([(194, 231), (195, 229.5), (204, 225), (217, 222.8), (230, 222.8), (243, 225), (253.5, 231), (262, 238)])
inner = row([(194, 236.5), (205, 238), (220, 236.5), (232, 236.5), (244, 238), (252, 239.5), (262, 241)])
yr = np.interp(Y, [194, 262], [202.5, 267.5])
at = lambda pts: np.interp(yr, [q[0] for q in pts], [q[1] for q in pts])[:, None]  # noqa: E731
outer2 = at([(197, 416), (210, 415.8), (227, 415.8), (247, 413.6), (260, 408), (268, 402.5)])
inner2 = at([(203, 408), (215, 406.5), (230, 406), (245, 405), (255, 403.5), (262, 401.5), (268, 399)])
t = (xx - outer) / (inner - outer)
ear = cv2.remap(img, ((outer2 - t * (outer2 - inner2)) * S).astype(np.float32), (np.repeat(yr[:, None], w, 1) * S).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
ear *= (SHADE * (1 - 0.45 * np.clip(t, 0, 1) ** 2))[..., None]
inside = ((t > -0.4) & (t < 1) & (yy > 195) & (yy < 262)).astype(np.float32)
inside = cv2.GaussianBlur(inside, (0, 0), 2.6)[..., None]
lit = np.maximum(ear, img.astype(np.float32))  # keeps the real light along the rim
img = np.clip(img * (1 - inside) + lit * inside, 0, 255).astype(np.uint8)
soft = cv2.GaussianBlur(img, (0, 0), 2.2)
out = cv2.addWeighted(img, 1.45, soft, -0.45, 0).astype(np.float32)
# lift the shadows a little so the suit reads as navy rather than black
out = 255 * np.power(np.clip(out / 255, 0, 1), 0.86)
y0, y1, x0, x1 = 28 * S, 629 * S, 14 * S, 640 * S
rgba = np.dstack([out, a * 255])[y0:y1, x0:x1].astype(np.uint8)
rgba = cv2.resize(rgba, None, fx=0.62, fy=0.62, interpolation=cv2.INTER_AREA)
cv2.imwrite(str(ROOT / "public" / "edmund.webp"), rgba, [cv2.IMWRITE_WEBP_QUALITY, 90])
print(rgba.shape, (ROOT / "public" / "edmund.webp").stat().st_size // 1024, "KB")
bg = np.zeros((*rgba.shape[:2], 3), np.float32); bg[:] = (28, 184, 255)
al = rgba[..., 3:].astype(np.float32) / 255
cv2.imwrite(str(ROOT / "scripts" / "cut-preview.jpg"), rgba[..., :3] * al + bg * (1 - al))
# the outline over a brightened copy of the photo, to see anything that was cut off
check = (255 * np.power(img / 255.0, 0.42)).astype(np.uint8)
cv2.drawContours(check, cv2.findContours((a > 0.5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, (0, 255, 0), 2)
cv2.imwrite(str(ROOT / "scripts" / "_outline.jpg"), check[: y1 + 20])
