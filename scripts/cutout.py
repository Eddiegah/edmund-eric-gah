"""Cut the person out of scripts/portrait-source.jpg and write a sharp transparent portrait."""
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
src = cv2.imread(str(ROOT / "scripts" / "portrait-source.jpg"))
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
# smooth the outline into a clean curve, pull it in slightly so no background rim survives
a = cv2.GaussianBlur(a, (0, 0), 5.5)
a = np.clip((a - 0.56) / 0.2, 0, 1)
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
