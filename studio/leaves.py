"""Real leaves for the 3D plants, cut from the product pictures the client sent.

    python studio/leaves.py <photos> <out>

Each leaf is given by its outline and midrib as seen in a picture. It is straightened,
so the midrib runs up the middle of its cell and the outline touches the cell's sides.
Writes leaves.webp (colour and shape), leaves-n.webp (relief) and leaves.json (true outline).
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

CW, CH, COLS, ROWS = 128, 256, 8, 2

# kind, picture, (offset, scale) the points were read at, midrib from base to tip, left side, right side, cut the shape by colour?
C1, B4 = ('c03/C03-1.jpg', (270, 1000), 2.2), ('c03/C03-4.jpg', (480, 460), 2.4)
P8 = ('c08/C08-8.jpg', (620, 600), 2)
M5 = ('c03/C03-5.jpg', (440, 480), 2)
T6, T7, L7 = ('c08/C08-6.jpg', (330, 380), 2), ('c03/C03-7.jpg', (420, 820), 2.2), ('c08/C08-7.jpg', (1040, 640), 2)
LEAVES = [
    ('chili', C1, [(302, 80), (312, 180), (340, 270), (376, 351)], [(250, 85), (210, 130), (200, 180), (225, 235), (275, 280), (330, 320), (360, 343)], [(345, 80), (370, 120), (380, 180), (384, 250), (384, 310)], 0),
    ('chili', C1, [(684, 182), (760, 235), (850, 300), (918, 347)], [(652, 235), (648, 265), (682, 303), (760, 322), (850, 338)], [(722, 134), (770, 132), (820, 167), (860, 217), (895, 277)], 0),
    ('chili', C1, [(582, 392), (550, 480), (515, 580), (475, 703)], [(532, 402), (493, 440), (487, 500), (480, 560), (476, 630)], [(610, 397), (631, 425), (627, 490), (604, 560), (560, 608), (510, 658)], 0),
    ('chili', C1, [(484, 318), (400, 400), (290, 520), (189, 631)], [(400, 324), (330, 352), (262, 420), (230, 490), (210, 560)], [(494, 332), (479, 400), (430, 458), (350, 528), (280, 578), (225, 618)], 0),
    ('basil', P8, [(672, 415), (668, 500), (668, 580), (678, 655)], [(700, 420), (722, 455), (726, 500), (718, 550), (703, 600), (688, 640)], [(640, 425), (615, 465), (606, 510), (612, 560), (632, 605), (655, 635)], 0),
    ('basil', P8, [(1312, 752), (1270, 860), (1200, 960), (1152, 1012)], [(1328, 768), (1341, 800), (1338, 850), (1322, 903), (1292, 957), (1248, 996), (1196, 1014)], [(1250, 755), (1203, 772), (1169, 813), (1151, 862), (1143, 922), (1141, 968), (1143, 998)], 0),
    ('basil', B4, [(707, 487), (770, 530), (830, 570), (869, 599)], [(717, 520), (745, 563), (790, 592), (840, 605)], [(740, 473), (790, 478), (838, 507), (869, 545), (873, 580)], 0),
    ('basil', P8, [(268, 655), (262, 750), (270, 843)], [(293, 682), (305, 720), (300, 770), (288, 813)], [(244, 692), (233, 740), (240, 790), (258, 828)], 0),
    ('mint', M5, [(208, 607), (180, 690), (150, 770), (125, 850)], [(250, 612), (282, 648), (294, 700), (277, 757), (232, 802), (177, 843)], [(165, 576), (110, 578), (63, 613), (46, 670), (48, 730), (56, 790), (73, 837)], 0),
    ('mint', M5, [(392, 225), (370, 130), (365, 50), (368, -12)], [(326, 202), (281, 150), (264, 105), (274, 60), (306, 18), (338, -12)], [(428, 218), (434, 180), (444, 130), (454, 75), (444, 28), (412, -4)], 1),
    ('mint', M5, [(790, 487), (870, 540), (940, 600), (1002, 660)], [(765, 512), (760, 542), (783, 573), (818, 604), (868, 630), (910, 645), (960, 660)], [(800, 452), (830, 436), (882, 436), (910, 466), (940, 496), (966, 536), (996, 576), (1012, 620)], 1),
    ('tomato', T6, [(174, 856), (168, 930), (164, 1000), (160, 1070)], [(200, 858), (218, 880), (222, 935), (219, 972), (194, 994), (190, 1032), (176, 1062)], [(140, 870), (108, 883), (95, 920), (102, 962), (109, 992), (122, 1032), (143, 1062)], 1),
    ('tomato', T7, [(235, 602), (240, 660), (250, 715), (262, 766)], [(264, 618), (278, 655), (283, 700), (275, 740)], [(208, 604), (192, 640), (197, 690), (222, 737), (252, 765)], 1),
    ('tomato', T7, [(1198, 806), (1203, 860), (1208, 915), (1215, 968)], [(1222, 818), (1243, 860), (1253, 915), (1238, 962)], [(1163, 818), (1142, 850), (1147, 892), (1172, 932), (1197, 966)], 1),
    ('lettuce', L7, [(1085, 1122), (1086, 1220), (1080, 1330), (1074, 1428)], [(1146, 1124), (1168, 1165), (1150, 1230), (1139, 1300), (1134, 1380), (1126, 1426)], [(1034, 1126), (996, 1165), (989, 1250), (985, 1330), (990, 1400), (1006, 1426)], 0),
    ('red', L7, [(843, 978), (848, 1050), (850, 1125), (851, 1200)], [(876, 982), (902, 975), (909, 1030), (911, 1090), (901, 1150), (878, 1188)], [(804, 966), (779, 988), (780, 1030), (771, 1085), (780, 1135), (804, 1173), (832, 1196)], 0),
]


TONE = {'chili': (52, 92, 62), 'basil': (84, 138, 34), 'mint': (92, 134, 52), 'tomato': (66, 96, 44), 'lettuce': (104, 158, 38), 'red': (112, 78, 44)}


def along(pts, n):
    """Smooth line through the points, n steps of even length."""
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    q = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        q.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(q + [p[-2][None]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1)


def reach(origin, direction, poly):
    """How far from the midrib the outline is, looking sideways."""
    best = 0.0
    a, b = poly[:-1], poly[1:]
    e = b - a
    den = direction[0] * e[:, 1] - direction[1] * e[:, 0]
    ok = np.abs(den) > 1e-9
    w = a - origin
    t = np.where(ok, (w[:, 0] * e[:, 1] - w[:, 1] * e[:, 0]) / np.where(ok, den, 1), -1)
    s = np.where(ok, (w[:, 0] * direction[1] - w[:, 1] * direction[0]) / np.where(ok, den, 1), -1)
    hit = ok & (s >= 0) & (s <= 1) & (t > 0)
    if hit.any():
        best = float(t[hit].max())
    return best


def pick(im, xy):
    """Bicubic-ish sampling: enlarge once, then bilinear."""
    h, w, _ = im.shape
    x, y = np.clip(xy[..., 0], 0, w - 1.001), np.clip(xy[..., 1], 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    a, b = (x - i)[..., None], (y - j)[..., None]
    return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b


def blur(a, r):
    if a.ndim == 2:
        return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), float)
    return np.stack([blur(a[..., k], r) for k in range(a.shape[2])], -1)


def main(photos, out):
    sheet = np.zeros((ROWS * CH, COLS * CW, 4), np.float32)
    relief = np.full((ROWS * CH, COLS * CW, 3), 128, np.float32)
    info, cache = [], {}
    for n, (kind, (pic, (ox, oy), k), mid, left, right, cut) in enumerate(LEAVES):
        if pic not in cache:
            im = Image.open(os.path.join(photos, pic)).convert('RGB')
            cache[pic] = np.asarray(im.resize((im.width * 2, im.height * 2), Image.LANCZOS), np.float32)
        im = cache[pic]
        at = lambda pts: [((x / k + ox) * 2, (y / k + oy) * 2) for x, y in pts]
        m = along(at(mid), CH)
        t = np.gradient(m, axis=0)
        t /= np.linalg.norm(t, axis=1)[:, None]
        side = np.stack([-t[:, 1], t[:, 0]], 1)
        edge = [along([at(mid)[0]] + at(s) + [at(mid)[-1]], 300) for s in (left, right)]
        # the side that lies along +side is the right half of the cell
        if np.mean((edge[1] - m[np.linspace(0, CH - 1, 300).astype(int)]) @ side[CH // 2]) < 0:
            edge = edge[::-1]
        W = np.zeros((2, CH))
        for i in range(CH):
            W[1, i] = reach(m[i], side[i], edge[1])
            W[0, i] = reach(m[i], -side[i], edge[0])
        for h in (0, 1):
            w = W[h]
            w[0], w[-1] = min(w[0], w[2]), min(w[-1], w[-3])
            w[:] = np.convolve(np.pad(w, 6, mode='edge'), np.ones(13) / 13, 'valid')
        v = np.linspace(-1, 1, CW)
        for turn in (0, 1):
            xy = m[:, None] + side[:, None] * np.where(v[None] < 0, v[None] * W[0][:, None], v[None] * W[1][:, None])[..., None]
            px = pick(im, xy)
            if turn:
                break
            lum = px @ [0.3, 0.59, 0.11]
            ridge = blur(lum, 1.4) - blur(lum, 9)
            ridge = ridge / (ridge.std() + 1e-6) - (v[None] / 0.42) ** 4 * 2.2
            cost, back = ridge[0].copy(), []
            for i in range(1, CH):
                opts = np.stack([np.r_[-1e9, cost[:-1]] - 0.25, cost, np.r_[cost[1:], -1e9] - 0.25])
                k_ = opts.argmax(0)
                back.append(k_ - 1)
                cost = opts.max(0) + ridge[i]
            j = int(cost.argmax())
            path = [j]
            for bk in back[::-1]:
                j += int(bk[j])
                path.append(j)
            path = np.array(path[::-1], float)
            path = np.convolve(np.pad(path, 12, mode='edge'), np.ones(25) / 25, 'valid')
            q = np.interp(path, np.arange(CW), v)
            ends = np.clip(np.minimum(np.arange(CH), CH - 1 - np.arange(CH)) / 30, 0, 1)
            shift = np.where(q < 0, q * W[0], q * W[1]) * ends
            m = m + side * shift[:, None]
            W = np.stack([np.maximum(W[0] + shift, 0.5), np.maximum(W[1] - shift, 0.5)])
        alpha = np.full((CH, CW), 255.0)
        if cut:
            r, g, b = px[..., 0], px[..., 1], px[..., 2]
            green = g - np.maximum(b, r * 0.86)
            sat = px.max(-1) - px.min(-1)
            a = np.clip((green - 4) * 14, 0, 255) * (sat > 14)
            inner = np.clip((0.34 - np.abs(v)) * 12, 0, 1)[None] * 255
            alpha = blur(np.maximum(a, inner), 1.0)
            alpha = np.clip((alpha - 110) * 4.5, 0, 255)
        # what lies outside the leaf takes the leaf's own colour, so no background shines through at the edge
        solid = (alpha > 200).astype(float) * (np.abs(v)[None] < 0.94)
        fill, wgt = px * solid[..., None], solid.copy()
        for rad in (2, 4, 8, 16, 32):
            fb, wb = blur(fill * 1.0, rad), blur(wgt * 255.0, rad) / 255
            need = wgt < 0.5
            good = wb > 0.02
            fill = np.where((need & good)[..., None], fb / np.maximum(wb, 1e-3)[..., None], fill)
            wgt = np.where(need & good, 1.0, wgt)
        px = np.where(solid[..., None] > 0, px, fill)
        # even out the light the photo was taken in, keep the leaf's own markings
        lum = px @ [0.3, 0.59, 0.11]
        soft = blur(lum, 26)
        px = px * np.clip((lum.mean() * 0.72 + soft * 0.28) / np.maximum(soft, 6), 0.55, 1.9)[..., None]
        # glare belongs to the light of that day, not to the leaf: fill it from beside
        mx, mn = px.max(-1), px.min(-1)
        glare = np.clip((mx - np.median(mx) * 1.5) / 40, 0, 1) * np.clip((0.55 - (mx - mn) / np.maximum(mx, 1)) * 5, 0, 1)
        glare = blur(glare * 255, 1.5) / 255
        body = np.stack([blur(px[..., q] * (1 - glare), 9) for q in range(3)], -1) / np.maximum(blur((1 - glare) * 255, 9) / 255, 0.05)[..., None]
        px = px * (1 - glare[..., None]) + body * glare[..., None]
        # leaves of one plant share a colour
        want, have = np.array(TONE[kind], float), px[solid > 0].mean(0)
        gain = want / np.maximum(have, 4)
        light = gain @ [0.3, 0.59, 0.11]
        px = px * np.clip(gain / light, 0.72, 1.35) ** 0.8 * light ** 0.75
        lum = np.clip(px, 0, 255) @ [0.3, 0.59, 0.11]
        # veins are paler and lie lower; the blade between them bulges
        hgt = -(blur(lum, 1.2) - blur(lum, 9)) * 1.0
        across = np.cos(v * np.pi / 2)[None] ** 0.35 * 10
        hgt = blur(hgt + 128, 0.8) - 128 + across - np.exp(-(v / 0.04) ** 2)[None] * 8
        gy, gx = np.gradient(hgt)
        rough = np.clip(128 - (lum - blur(lum, 6)) * 1.2, 60, 200)
        c, r0 = n % COLS, n // COLS
        # the base sits at the bottom of the cell
        sl = (slice(r0 * CH, (r0 + 1) * CH), slice(c * CW, (c + 1) * CW))
        sheet[sl] = np.dstack([np.clip(px, 0, 255), alpha])
        relief[sl] = np.dstack([np.clip(128 - gx * 9, 0, 255), np.clip(128 - gy * 9, 0, 255), rough])
        length = float(np.linalg.norm(np.diff(m, axis=0), axis=1).sum())
        half = (W[0] + W[1]) / 2 / length
        info.append({'kind': kind, 'cell': n, 'w': [round(float(x), 4) for x in half[np.linspace(0, CH - 1, 17).astype(int)]]})
    os.makedirs(out, exist_ok=True)
    a = Image.fromarray(sheet.astype(np.uint8), 'RGBA')
    a.save(os.path.join(out, 'leaves.png'))
    Image.fromarray(relief.astype(np.uint8)).save(os.path.join(out, 'leaves-n.webp'), lossless=True, method=2)
    json.dump({'cols': COLS, 'rows': ROWS, 'leaves': info}, open(os.path.join(out, 'leaves.json'), 'w'))
    # contact sheet
    bg = Image.new('RGB', a.size, (236, 236, 230))
    bg.paste(a, (0, 0), a)
    both = Image.new('RGB', (a.width, a.height * 2))
    both.paste(bg, (0, 0))
    both.paste(Image.fromarray(relief.astype(np.uint8)), (0, a.height))
    both.save(os.path.join(out, 'leaves-check.jpg'), quality=90)
    print(len(info), 'leaves', {f: os.path.getsize(os.path.join(out, f)) // 1024 for f in ('leaves.webp', 'leaves-n.webp')}, 'KB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
