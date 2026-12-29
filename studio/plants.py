"""Plants for both products. Every leaf wears a real leaf cut from the client's pictures (leaves.py).

A plant grows upwards from (0, 0, 0), the top of its sponge, and leans a little towards -Y, the
outside of the machine. Each corner also remembers where on the stem it sits and when it appears,
so the site can let the same plant grow from a seedling.
"""
import json
import math
import os

import numpy as np

STEM, LEAF, FRUIT, CALYX = 5, 1, 6, 7
HERE = os.path.dirname(os.path.abspath(__file__))
Z = np.array([0.0, 0.0, 1.0])


def unit(a):
    a = np.asarray(a, float)
    return a / (np.linalg.norm(a) + 1e-12)


def spin(v, axis, a):
    axis = unit(axis)
    return v * math.cos(a) + np.cross(axis, v) * math.sin(a) + axis * (axis @ v) * (1 - math.cos(a))


class Plant:
    def __init__(self, seed, sheet):
        self.rng = np.random.default_rng(seed)
        self.sheet = sheet
        self.cells = {}
        for c in sheet['leaves']:
            self.cells.setdefault(c['kind'], []).append(c)
        self.P, self.N, self.UV, self.Q, self.B, self.K, self.C, self.T, self.n = [], [], [], [], [], [], [], [], 0

    def put(self, P, N, UV, T, pivot, birth, kind, col):
        m = len(P)
        self.P.append(P)
        self.N.append(N)
        self.UV.append(UV)
        self.Q.append(np.broadcast_to(np.asarray(pivot, float), (m, 3)))
        self.B.append(np.broadcast_to(np.asarray(birth, float), (m,)))
        self.K.append(np.full(m, kind))
        self.C.append(np.broadcast_to(np.asarray(col, float), (m, 3)))
        self.T.append(np.asarray(T, int) + self.n)
        self.n += m

    # ------------------------------------------------ one leaf
    def leaf(self, at, D, up, length, kind, birth, droop=0.6, fold=0.15, wave=0.03, twist=0.0, wide=1.0, nu=6, nv=4, cell=None, tint=1.0, curl=0.0, shape=None):
        r = self.rng
        c = cell if cell is not None else self.cells[kind][r.integers(len(self.cells[kind]))]
        prof = np.array(c['w']) if shape is None else shape(np.linspace(0, 1, 17))
        flip = -1 if r.random() < 0.5 else 1
        D, p = unit(D), np.asarray(at, float)
        us = np.linspace(0, 1, nu + 1)
        vs = np.linspace(-1, 1, nv + 1)
        P, UV = [], []
        ph = r.uniform(0, 6.28)
        d = D
        for i, u in enumerate(us):
            if i:
                d = unit(D - Z * droop * u ** 1.25 + np.asarray(up) * curl * u ** 2)
                p = p + d * length / nu
            n = unit(np.asarray(up, float) - d * (np.asarray(up, float) @ d))
            s = np.cross(d, n)
            if twist:
                n, s = spin(n, d, twist * u), spin(s, d, twist * u)
            w = float(np.interp(u, np.linspace(0, 1, len(prof)), prof)) * length * wide
            for v in vs:
                lift = -abs(v) ** 1.4 * w * fold + math.sin(u * 11 + ph + v) * wave * w * abs(v)
                P.append(p + s * v * w * math.cos(min(abs(fold), 1.2) * 0.5) + n * lift)
                UV.append(((c['cell'] % self.sheet['cols'] + 0.5 + v * flip * 0.485) / self.sheet['cols'], (c['cell'] // self.sheet['cols'] + 0.012 + u * 0.976) / self.sheet['rows']))
        P = np.array(P)
        g = P.reshape(nu + 1, nv + 1, 3)
        du, dv = np.gradient(g, axis=0), np.gradient(g, axis=1)
        nn = np.cross(dv, du).reshape(-1, 3)
        nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-12
        if (nn.mean(0) @ np.asarray(up, float)) < 0:
            nn = -nn
        T = []
        for i in range(nu):
            for j in range(nv):
                a = i * (nv + 1) + j
                T += [(a, a + 1, a + nv + 2), (a, a + nv + 2, a + nv + 1)]
        t = tint * r.uniform(0.88, 1.10)
        self.put(P, nn, np.array(UV), T, at, birth, LEAF, (t, t, t))

    # ------------------------------------------------ stems
    def tube(self, pts, r0, r1, b0, b1, col=(0.10, 0.20, 0.045), sides=5, kind=STEM):
        pts = np.asarray(pts, float)
        m = len(pts)
        t = np.gradient(pts, axis=0)
        t /= np.linalg.norm(t, axis=1)[:, None]
        ref = np.array([0.31, 0.94, 0.12])
        a = np.cross(t, ref)
        a /= np.linalg.norm(a, axis=1)[:, None]
        b = np.cross(t, a)
        th = np.linspace(0, 2 * math.pi, sides, endpoint=False)
        rad = np.linspace(r0, r1, m)
        nrm = np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]
        P = (pts[:, None] + nrm * rad[:, None, None]).reshape(-1, 3)
        T = []
        for i in range(m - 1):
            for j in range(sides):
                x, y = i * sides + j, i * sides + (j + 1) % sides
                T += [(x, y, y + sides), (x, y + sides, x + sides)]
        q = np.repeat(pts, sides, 0)
        self.put(P, nrm.reshape(-1, 3), np.zeros((len(P), 2)), T, q, np.repeat(np.linspace(b0, b1, m), sides), kind, col)

    def branch(self, a, D, length, bend=0.0, n=5, wob=0.004):
        """A soft curve; `bend` turns it upwards."""
        d, p, out = unit(D), np.asarray(a, float), [np.asarray(a, float)]
        for i in range(n):
            d = unit(d + Z * bend / n + self.rng.normal(0, wob * 8, 3) / n)
            p = p + d * length / n
            out.append(p)
        return np.array(out)

    # ------------------------------------------------ round things
    def lathe(self, base, axis, prof, col, birth, kind=FRUIT, seg=9, ripe=0.0, pivot=None):
        axis = unit(axis)
        a = unit(np.cross(axis, [0.3, 0.9, 0.2]))
        b = np.cross(axis, a)
        th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        prof = np.asarray(prof, float)
        P, N = [], []
        dr, dz = np.gradient(prof[:, 0]), np.gradient(prof[:, 1])
        for (r, z), x, y in zip(prof, dr, dz):
            for t in th:
                o = a * math.cos(t) + b * math.sin(t)
                P.append(np.asarray(base) + axis * z + o * r)
                N.append(unit(o * y - axis * x))
        T = []
        for i in range(len(prof) - 1):
            for j in range(seg):
                x, y = i * seg + j, i * seg + (j + 1) % seg
                T += [(x, y, y + seg), (x, y + seg, x + seg)]
        # u carries how ripe this fruit gets, v how far up the fruit we are
        uv = np.column_stack([np.full(len(P), ripe), np.repeat(np.linspace(0, 1, len(prof)), seg)])
        self.put(np.array(P), np.array(N), uv, T, base if pivot is None else pivot, birth, kind, col)

    def pepper(self, at, D, length, kind, ripe, birth):
        r = length * self.rng.uniform(0.20, 0.25)
        s = np.array([0, 0.03, 0.12, 0.27, 0.45, 0.64, 0.82, 0.94, 1.0])
        w = np.array([0.30, 0.66, 0.95, 1.0, 0.88, 0.66, 0.38, 0.16, 0.02])
        col = {'red': (0.62, 0.012, 0.010), 'orange': (0.80, 0.16, 0.008), 'yellow': (0.80, 0.46, 0.015)}[kind]
        self.lathe(at, D, np.column_stack([w * r, s * length]), col, birth, FRUIT, 9, ripe)
        self.lathe(at - unit(D) * 0.0015, D, [(0.0011, -0.006), (0.0013, 0.0), (r * 0.72, 0.0022), (r * 0.60, 0.0040)], (0.07, 0.16, 0.03), birth, CALYX, 7)

    def tomato(self, at, hang, r, ripe, birth):
        a = np.linspace(0.02, math.pi - 0.02, 8)
        prof = np.column_stack([np.sin(a) * r, (1 - np.cos(a)) * r * 0.94])
        self.lathe(at, hang, prof, (0.66, 0.030, 0.010), birth, FRUIT, 12, ripe)
        # five small green blades on top
        h = unit(hang)
        x = unit(np.cross(h, [0.4, 0.8, 0.3]))
        y = np.cross(h, x)
        for i in range(5):
            t = i * 1.2566 + self.rng.uniform(-0.2, 0.2)
            o = x * math.cos(t) + y * math.sin(t)
            s = np.cross(h, o)
            P = np.array([at - h * 0.0008 + s * 0.0013, at - h * 0.0008 - s * 0.0013, at + o * r * 0.62 - h * 0.0012 + s * 0.0011, at + o * r * 0.62 - h * 0.0012 - s * 0.0011, at + o * r * 1.05 + h * 0.0012])
            self.put(P, np.tile(-h, (5, 1)), np.zeros((5, 2)), [(0, 1, 3), (0, 3, 2), (2, 3, 4)], at, birth, CALYX, (0.08, 0.19, 0.035))

    def arrays(self):
        c = np.concatenate
        return {'P': c(self.P), 'N': c(self.N), 'UV': c(self.UV), 'Q': c(self.Q), 'B': c(self.B), 'K': c(self.K), 'C': c(self.C), 'T': c(self.T)}


OUT = np.array([0.0, -1.0, 0.0])


def chili(p, size=1.0):
    r = p.rng
    trunk = p.branch((0, 0, -0.004), OUT * 0.10 + Z, 0.050 * size, 0.1, 4)
    p.tube(trunk, 0.0027, 0.0022, 0.0, 0.16, (0.12, 0.19, 0.05))
    leaf_n = [0]

    def put_leaf(at, b, big, up, side):
        leaf_n[0] += 1
        out = unit(np.array([at[0], at[1] - 0.012, 0]) + side * 0.030 + r.normal(0, 0.006, 3))
        D = unit(out + Z * up)
        pet = 0.016 * size * r.uniform(0.7, 1.4)
        q = np.array([at, at + D * pet * 0.5 + Z * 0.0012, at + D * pet])
        p.tube(q, 0.00075, 0.0006, b, b + 0.02, (0.11, 0.23, 0.05), 4)
        n = unit(Z + out * (0.35 - 0.5 * up) + r.normal(0, 0.18, 3))
        p.leaf(q[-1], D, n, big * size, 'chili', b + 0.01, droop=r.uniform(0.55, 1.05) * (1.15 - 0.55 * max(0, up)), fold=r.uniform(-0.28, -0.08), wave=r.uniform(0.02, 0.06), twist=r.uniform(-0.35, 0.35), wide=r.uniform(0.92, 1.08))

    tips = []
    a0 = r.uniform(0, 6.28)
    for i in range(3):
        a = a0 + i * 2.094 + r.uniform(-0.25, 0.25)
        d = np.array([math.cos(a), math.sin(a), 0])
        first = p.branch(trunk[-1], d * 0.80 + OUT * 0.16 + Z * r.uniform(0.75, 1.05), 0.050 * size * r.uniform(0.85, 1.15), 0.35)
        p.tube(first, 0.0020, 0.0016, 0.16, 0.36, (0.11, 0.22, 0.05))
        for k, side in ((1, 1), (3, -1)):
            put_leaf(first[k], 0.16 + 0.05 * k, r.uniform(0.066, 0.088), r.uniform(-0.05, 0.25), np.cross(d, Z) * side)
        for j in (-1, 1):
            e = spin(d, Z, j * r.uniform(0.45, 0.75))
            sec = p.branch(first[-1], e * 0.62 + Z * r.uniform(0.85, 1.15), 0.048 * size * r.uniform(0.8, 1.25), 0.45)
            p.tube(sec, 0.0015, 0.0011, 0.36, 0.60, (0.11, 0.24, 0.05))
            for k, side in ((1, 1), (2, -1), (4, 1)):
                put_leaf(sec[k], 0.37 + 0.055 * k, r.uniform(0.050, 0.074), r.uniform(0.0, 0.45), np.cross(e, Z) * side)
            tips.append((sec[-1], e))
    for at, e in tips:
        for k in range(3):
            put_leaf(at, 0.62 + 0.02 * k, r.uniform(0.032, 0.052), r.uniform(0.25, 0.7), spin(e, Z, k * 2.2 + r.uniform(-0.3, 0.3)))
        kind = ['red', 'orange', 'red', 'orange', 'red'][r.integers(5)]
        for k in range(r.integers(2, 5)):
            a = r.uniform(0, 6.28)
            lean = np.array([math.cos(a), math.sin(a), 0]) * r.uniform(0.15, 0.55)
            D = unit(Z + lean)
            foot = at + D * 0.010 + lean * 0.006
            p.tube(np.array([at, foot]), 0.0009, 0.0011, 0.66, 0.70, (0.09, 0.20, 0.04), 4)
            p.pepper(foot, D, r.uniform(0.021, 0.032) * size, kind, float(np.clip(r.normal(0.92, 0.35), 0.1, 1.4)), 0.72 + r.uniform(0, 0.08))


def paired(p, kind, stems, height, leaf_len, gap, size=1.0, dome=0.35, droop=(0.5, 1.0), stemcol=(0.16, 0.30, 0.06), tilt=(0.10, 0.42)):
    """Herbs with leaves in pairs, each pair a quarter turn from the last: basil and mint."""
    r = p.rng
    a0 = r.uniform(0, 6.28)
    for i in range(stems):
        a = a0 + i * 2.39996
        d = np.array([math.cos(a), math.sin(a), 0]) + OUT * 0.25
        h = height * size * r.uniform(0.72, 1.08) * (1.0 if i else 1.08)
        n = max(5, int(h / 0.018))
        st = p.branch(np.array([math.cos(a) * 0.006, math.sin(a) * 0.006, -0.004]), d * r.uniform(*tilt) * (0.3 + 0.7 * min(1, i / 2)) + Z, h, 0.25, n)
        p.tube(st, 0.0018, 0.0010, 0.0, 0.80, stemcol, 4)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(st, axis=0), axis=1))]
        at, turn = 0.020 * size, r.uniform(0, 3.14)
        while at < h * 0.97:
            q = at / h
            pos = np.array([np.interp(at, s, st[:, k]) for k in range(3)])
            ax = unit(st[min(n, int(q * n) + 1)] - st[int(q * n)])
            x = unit(np.cross(ax, [0.2, 0.9, 0.1]))
            ln = leaf_len * size * (0.55 + 0.75 * math.sin(math.pi * min(1.0, q * 0.92 + 0.10)) ** 0.8) * r.uniform(0.88, 1.12)
            if q > 0.86:
                ln *= 0.62
            for sd in (0, math.pi):
                o = spin(x, ax, turn + sd)
                D = unit(o + ax * (0.10 + 0.75 * q ** 2))
                pet = 0.007 * size
                p.tube(np.array([pos, pos + D * pet]), 0.0007, 0.0006, 0.8 * q, 0.8 * q + 0.02, stemcol, 3)
                p.leaf(pos + D * pet, D, unit(ax + Z * 0.6 - o * 0.1), ln, kind, 0.8 * q + 0.02, droop=r.uniform(*droop) * (1.1 - 0.6 * q), fold=dome * r.uniform(0.6, 1.3), wave=0.03, twist=r.uniform(-0.3, 0.3), nu=5, nv=4 if ln > 0.028 else 2)
                # small shoot in the corner between leaf and stem
                if 0.15 < q < 0.8 and r.random() < 0.55:
                    for w in (-1, 1):
                        D2 = unit(o * 0.55 + ax + np.cross(ax, o) * w * 0.8)
                        p.leaf(pos + ax * 0.004, D2, unit(ax - D2 * 0.2 + o * 0.2), ln * r.uniform(0.34, 0.52), kind, 0.8 * q + 0.12, droop=0.3, fold=dome, nu=3, nv=2, tint=1.12)
            turn += math.pi / 2 + r.uniform(-0.15, 0.15)
            at += gap * size * r.uniform(0.85, 1.15)
        for k in range(4):
            o = spin(unit(np.cross(st[-1] - st[-2], [0.2, 0.9, 0.1])), unit(st[-1] - st[-2]), k * math.pi / 2 + 0.4)
            p.leaf(st[-1], unit(o * (0.55 if k < 2 else 0.3) + Z), unit(Z * 0.4 - o), leaf_len * size * (0.42 if k < 2 else 0.28), kind, 0.84, droop=0.2, fold=dome, nu=3, nv=2, tint=1.15)


def basil(p, size=1.0):
    paired(p, 'basil', 5, 0.150, 0.046, 0.027, size, 0.42)


def mint(p, size=1.0):
    paired(p, 'mint', 6, 0.150, 0.043, 0.024, size, 0.16, (0.4, 1.0), (0.17, 0.27, 0.07), (0.15, 0.55))


def tomatoes(p, size=1.0):
    r = p.rng
    main = p.branch((0, 0, -0.004), OUT * 0.12 + Z, 0.150 * size, 0.12, 9)
    p.tube(main, 0.0031, 0.0016, 0.0, 0.72, (0.12, 0.22, 0.055), 6)
    a = r.uniform(0, 6.28)
    for i in range(9):
        q = 0.16 + 0.80 * i / 8
        pos = main[int(round(q * 9))]
        a += 2.39996 + r.uniform(-0.2, 0.2)
        d = np.array([math.cos(a), math.sin(a), 0]) + OUT * 0.15
        ln = (0.105 - 0.050 * q) * size * r.uniform(0.9, 1.12)
        rib = p.branch(pos, d + Z * (0.35 + 0.5 * q), ln, -0.75, 6, 0.002)
        b = 0.72 * q
        p.tube(rib, 0.0013, 0.0006, b, b + 0.10, (0.11, 0.21, 0.05), 4)
        for k in range(1, 7):
            t = unit(rib[k] - rib[k - 1])
            s = unit(np.cross(t, Z))
            up = unit(np.cross(s, t))
            if k == 6:
                p.leaf(rib[k], t, up, 0.046 * size * (1.15 - 0.4 * q), 'tomato', b + 0.12, droop=0.6, fold=0.12, nu=5, nv=4)
                continue
            if k in (1,):
                continue
            z = 0.040 * size * (1.1 - 0.4 * q) * (0.72 if k % 2 else 1.0) * r.uniform(0.85, 1.1)
            for sd in (-1, 1):
                p.leaf(rib[k], unit(s * sd + t * 0.45 + up * 0.12), unit(up + s * sd * -0.25), z, 'tomato', b + 0.04 + 0.015 * k, droop=r.uniform(0.35, 0.8), fold=0.10, twist=r.uniform(-0.3, 0.3), nu=4, nv=4)
    for i, (q, aa) in enumerate(((0.42, -1.9), (0.62, -1.1), (0.80, -2.5))):
        pos = main[int(q * 9)]
        d = np.array([math.cos(aa), math.sin(aa), 0])
        rib = p.branch(pos, d + Z * 0.25, 0.082 * size, -1.9, 7, 0.001)
        p.tube(rib, 0.0013, 0.0009, 0.60, 0.70, (0.11, 0.22, 0.05), 4)
        for k in range(2, 8):
            s = unit(np.cross(rib[k] - rib[k - 1], Z)) * (1 if k % 2 else -1)
            hang = unit(s * 0.55 - Z + r.normal(0, 0.12, 3))
            foot = rib[k] + s * 0.007 - Z * 0.003
            p.tube(np.array([rib[k], foot]), 0.0007, 0.0007, 0.68, 0.70, (0.10, 0.21, 0.045), 3)
            p.tomato(foot, hang, 0.0102 * size * r.uniform(0.82, 1.12), float(np.clip(1.25 - 0.13 * k - 0.16 * i + r.normal(0, 0.12), 0.05, 1.3)), 0.74 + 0.01 * k)


def spoon(u):
    """Narrow foot, broad round top."""
    return 0.30 * (0.20 + 0.80 * np.sin(np.pi * np.clip(u * 0.78 + 0.02, 0, 1)) ** 1.5) * np.sqrt(np.clip(1 - np.clip((u - 0.70) / 0.305, 0, 1) ** 2.4, 0, 1))


def head(p, kind, size=1.0, n=24):
    r = p.rng
    a = r.uniform(0, 6.28)
    p.tube(np.array([[0, 0, -0.006], [0, 0, 0.012]]), 0.0060, 0.0050, 0.0, 0.05, (0.30, 0.42, 0.16), 6)
    for i in range(n):
        q = i / (n - 1)                       # 0 outside, 1 the heart
        a += 2.39996
        o = np.array([math.cos(a), math.sin(a), 0]) + OUT * 0.10
        ln = (0.098 - 0.036 * q) * size * r.uniform(0.88, 1.12)
        rise = 0.38 + 2.1 * q ** 1.15
        D = unit(o + Z * rise)
        n0 = unit(Z - o * (0.25 + rise * 0.55))
        k = 'red' if kind == 'red' and r.random() < 0.72 else 'lettuce'
        p.leaf(o * 0.004 + Z * 0.004, D, n0, ln, k, 0.05 + 0.55 * q, droop=r.uniform(0.35, 0.85) * (1.0 - 0.8 * q), fold=r.uniform(-0.60, -0.30), wave=r.uniform(0.20, 0.42), wide=r.uniform(0.95, 1.25), nu=7, nv=6, tint=1.0 + 0.18 * q, shape=spoon)


def sprout(p, size=1.0):
    """Three seedlings, as they stand under the clear dome."""
    r = p.rng
    for i in range(3):
        a = i * 2.1 + r.uniform(-0.3, 0.3)
        st = p.branch(np.array([math.cos(a) * 0.0045, math.sin(a) * 0.0045, -0.003]), np.array([math.cos(a), math.sin(a), 0]) * 0.22 + Z, 0.0125 * r.uniform(0.85, 1.15), 0.2, 3)
        p.tube(st, 0.00065, 0.0005, 0.0, 0.5, (0.32, 0.46, 0.17), 4)
        for w in (0, math.pi):
            o = np.array([math.cos(a + w + 0.9), math.sin(a + w + 0.9), 0])
            p.leaf(st[-1], unit(o + Z * 0.55), unit(Z - o * 0.4), 0.0068 * r.uniform(0.9, 1.1), 'basil', 0.5, droop=0.5, fold=0.2, nu=3, nv=2, wide=1.25, tint=1.1)


KINDS = {'chili': chili, 'basil': basil, 'mint': mint, 'tomato': tomatoes, 'lettuce': lambda p, s=1.0: head(p, 'lettuce', s), 'red': lambda p, s=1.0: head(p, 'red', s), 'sprout': sprout}
SEEDS = {'chili': 11, 'basil': 4, 'mint': 9, 'tomato': 6, 'lettuce': 3, 'red': 8, 'sprout': 2}


def grow(kind, sheet_dir, seed=None, size=1.0):
    sheet = json.load(open(os.path.join(sheet_dir, 'leaves.json')))
    p = Plant(SEEDS[kind] if seed is None else seed, sheet)
    KINDS[kind](p, size)
    return p.arrays()


# ------------------------------------------------ the same plant as a Blender object, for pictures and light
def materials(sheet_dir):
    from kit import Nodes, bpy, mix, rgb, ramp
    out = {}
    N = Nodes('leafcard')
    img = lambda f, raw: (N.n('ShaderNodeTexImage', image=bpy.data.images.load(os.path.join(sheet_dir, f), check_existing=True)), raw)
    c, _ = img('leaves.png', False)
    r, _ = img('leaves-n.webp', True)
    r.image.colorspace_settings.name = 'Non-Color'
    tint = N.n('ShaderNodeVertexColor', layer_name='tint')
    col = mix(N, 1.0, (c, 0), (tint, 0), 'MULTIPLY')
    nm = N.n('ShaderNodeNormalMap', {'Color': (r, 0), 'Strength': 0.75})
    p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': 0.36, 'Specular IOR Level': 0.5, 'Normal': (nm, 0)})
    warm = mix(N, 1.0, col, (1.7, 1.75, 0.55, 1), 'MULTIPLY')
    t = N.n('ShaderNodeBsdfTranslucent', {'Color': warm})
    m = N.n('ShaderNodeMixShader', {0: 0.30})
    N.t.links.new(p.outputs[0], m.inputs[1])
    N.t.links.new(t.outputs[0], m.inputs[2])
    hole = N.n('ShaderNodeBsdfTransparent')
    a = N.n('ShaderNodeMixShader', {0: (c, 1)})
    N.t.links.new(hole.outputs[0], a.inputs[1])
    N.t.links.new(m.outputs[0], a.inputs[2])
    out[LEAF] = N.surface(a)
    for k, rough, name in ((STEM, 0.5, 'stemcard'), (CALYX, 0.5, 'calyx')):
        N = Nodes(name)
        out[k] = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': (N.n('ShaderNodeVertexColor', layer_name='tint'), 0), 'Roughness': rough}))
    N = Nodes('fruit')
    out[FRUIT] = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': (N.n('ShaderNodeVertexColor', layer_name='tint'), 0), 'Roughness': 0.16, 'Specular IOR Level': 0.55, 'Coat Weight': 0.5, 'Coat Roughness': 0.05}))
    return out


GREEN, TURN = np.array([0.17, 0.34, 0.035]), np.array([0.62, 0.30, 0.02])


def ripen(col, ripe):
    """Green, then yellow-orange, then its own colour."""
    r = np.clip(ripe, 0, 1)[:, None]
    a = GREEN + (TURN - GREEN) * np.clip(r / 0.5, 0, 1)
    return a + (col - a) * np.clip((r - 0.5) / 0.4, 0, 1)


def to_blender(a, sheet_dir, name='plant', parent=None):
    from kit import bpy, link
    me = bpy.data.meshes.new(name)
    me.from_pydata(a['P'].tolist(), [], a['T'].tolist())
    uv = me.uv_layers.new(name='uv')
    loops = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', loops)
    w = a['UV'][loops].copy()
    w[:, 1] = 1 - w[:, 1]
    uv.data.foreach_set('uv', w.ravel().astype(np.float32))
    col = a['C'].copy()
    f = a['K'] == FRUIT
    col[f] = ripen(col[f], a['UV'][f, 0])
    c = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.column_stack([col, np.ones(len(col))]).astype(np.float32).ravel())
    have = bpy.data.materials.get('leafcard')
    mats = {LEAF: have, STEM: bpy.data.materials.get('stemcard'), CALYX: bpy.data.materials.get('calyx'), FRUIT: bpy.data.materials.get('fruit')} if have else materials(sheet_dir)
    order = [LEAF, STEM, CALYX, FRUIT]
    for k in order:
        me.materials.append(mats[k])
    kinds = a['K'][a['T'][:, 0]]
    me.polygons.foreach_set('material_index', np.array([order.index(k) for k in kinds], np.int32))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update()
    me.normals_split_custom_set_from_vertices(a['N'].tolist())
    return link(bpy.data.objects.new(name, me), parent)
