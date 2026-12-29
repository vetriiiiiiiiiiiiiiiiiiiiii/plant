"""Two home gardens: 12 positions on a counter, 30 positions on a standing frame.

Both reuse the pot's rim, notch and water window, so the range reads as one
family. The forms are concepts until the real hardware is photographed.
"""
from rooms import *  # noqa: F401,F403
from kit import _unit

TR_H = 0.128            # trough height
PITCH = (0.094, 0.104)  # distance between positions


# ---------------------------------------------------------------- trough
def rr_loop(L, D, R, inset, z, seg=14):
    L, D, R = L - 2 * inset, D - 2 * inset, max(0.001, R - inset)
    pts = []
    for cx, cy, a0 in ((L / 2 - R, D / 2 - R, 0), (-L / 2 + R, D / 2 - R, 90), (-L / 2 + R, -D / 2 + R, 180), (L / 2 - R, -D / 2 + R, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + R * math.cos(a), cy + R * math.sin(a), z))
    return pts


def loft(name, loops, mat, parent=None, cap0=True, cap1=True, closed=False):
    n = len(loops[0])
    V = [p for lp in loops for p in lp]
    F = []
    m = len(loops)
    for i in range(m if closed else m - 1):
        a, b = i * n, ((i + 1) % m) * n
        F += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    if not closed:
        if cap0:
            F.append(tuple(range(n))[::-1])
        if cap1:
            F.append(tuple((m - 1) * n + j for j in range(n)))
    o = mesh_obj(name, V, F, mat, True, parent)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def trough_size(cols, rows):
    return cols * PITCH[0] + 0.062, rows * PITCH[1] + 0.036


def positions(cols, rows):
    return [((c - (cols - 1) / 2) * PITCH[0], (r - (rows - 1) / 2) * PITCH[1]) for r in range(rows) for c in range(cols)]


def trough(parent, cols, rows, fin='lime', level=0.7, planted=None):
    L, D = trough_size(cols, rows)
    H, R, W = TR_H, 0.040, 0.0095
    mat = bpy.data.materials.get('finish-' + fin) or finish(fin)
    loops = [rr_loop(L, D, R, 0.0, 0.0), rr_loop(L, D, R, 0.0, H), rr_loop(L, D, R, W, H), rr_loop(L, D, R, W, 0.012)]
    body = loft('trough', loops, mat, parent, cap0=True, cap1=True)
    nh, nw = 0.0150, 0.0520
    notch = prism('t-notch', nw, nh * 2 + 0.004, 0.06, 0.0040, parent=parent)
    notch.location = (0, -D / 2 + 0.004, H + 0.002)
    slot = prism('t-slot', 0.0088, H - 0.0085 - 0.026, 0.06, parent=parent)
    slot.location = (0, -D / 2 + 0.004, (H - 0.0085 + 0.026) / 2)
    boolean(body, notch)
    boolean(body, slot)
    smooth_by_angle(body, 34)
    z0, z1 = 0.026, H - nh
    lz = z0 + (z1 - z0) * level
    rib = prism('t-rib', 0.0080, z1 + 0.004 - z0, 0.012, mat=cart_mat(lz), parent=parent)
    rib.location = (0, -D / 2 + 0.0063, (z1 + 0.004 + z0) / 2)
    # object-space height drives the water colour, so bake the offset into the mesh
    rib.data.transform(Matrix.Translation(rib.location))
    rib.location = (0, 0, 0)
    cap = prism('t-cap', nw - 0.0012, nh - 0.0006, 0.030, 0.0034, mat=mat, parent=parent)
    cap.location = (0, -D / 2 + 0.0152, H - nh / 2 + 0.0003)
    loft('t-foot', [rr_loop(L, D, R, 0.014, -0.003), rr_loop(L, D, R, 0.014, 0.002)], bpy.data.materials.get('foot2') or flat('foot2', rgb(0.02, 0.02, 0.02), 0.8), parent)
    lid = bpy.data.materials.get('lid') or flat('lid', rgb(0.200, 0.215, 0.185), 0.62, bump=0.12, bump_scale=700)
    loft('t-lid', [rr_loop(L, D, R, W + 0.0008, H - 0.016), rr_loop(L, D, R, W + 0.0008, H - 0.0085)], lid, parent)
    col = bpy.data.materials.get('collar') or flat('collar', rgb(0.125, 0.140, 0.118), 0.5)
    fibre = bpy.data.materials.get('fibre') or flat('fibre', rgb(0.105, 0.062, 0.034), 0.95, bump=0.9, bump_scale=600)
    zc = H - 0.0085
    pts = positions(cols, rows)
    for i, (x, y) in enumerate(pts):
        g = empty(f'pos{i}', (x, y, zc), parent)
        lathe('collar', [(0.0250, 0.0), (0.0244, 0.0040), (0.0200, 0.0046), (0.0194, 0.0)], 2.0, 40, col, g)
        full = planted is None or planted[i]
        solid_lathe('plug', [(0.0196, 0.0005), (0.0192, 0.0030 if full else 0.0042), (0.0002, 0.0036 if full else 0.0044)], 2.0, 32, fibre if full else col, g)
    return pts, zc


# ---------------------------------------------------------------- crops
def o_lettuce(u):
    return np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 1.5)) ** 0.55 * (0.35 + 0.65 * u ** 0.6)


def o_basil(u):
    return np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 0.80)) ** 0.78


def o_mint(u):
    return np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 0.74)) ** 0.85 * (1 + 0.05 * np.sin(u * 60))


def o_rocket(u):
    lobes = 0.62 + 0.38 * np.cos(u * 21.0)
    return np.where(u < 0.62, 0.30 + 0.38 * lobes * u / 0.62, 1.0) * np.maximum(0.0, np.sin(np.pi * np.clip(0.06 + 0.94 * u, 0, 1) ** 1.6)) ** 0.6


def o_parsley(u):
    return (0.55 + 0.45 * np.abs(np.sin(u * 8.2))) * np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 0.75)) ** 0.7


class Bed:
    """Grows many plants into a few shared meshes."""

    def __init__(self, seed=1):
        self.rng = np.random.default_rng(seed)
        self.leaf = {}
        self.stem = {}

    def L(self, k, nu=16, nv=8):
        return self.leaf.setdefault(k, Leaves(nu, nv))

    def S(self, k, seg=8):
        return self.stem.setdefault(k, Tubes(seg))

    def lettuce(self, p, s=1.0, red=False):
        r, L = self.rng, self.L('red' if red else 'lettuce', 22, 14)
        n = int(r.integers(15, 20))
        spin = r.uniform(0, 6.28)
        for i in range(n):
            q = i / (n - 1)
            az = spin + i * 2.39996 + r.uniform(-0.15, 0.15)
            out = np.array([math.cos(az), math.sin(az), 0])
            up = 0.62 + 2.2 * q ** 1.1
            ln = s * (0.120 - 0.042 * q) * r.uniform(0.9, 1.1)
            L.add(np.asarray(p) + out * 0.004 * (1 - q), _unit(out + np.array([0, 0, up])), _unit(np.array([0, 0, 1.0]) - out * (0.25 + 0.5 * q)), ln, ln * r.uniform(0.80, 0.98), o_lettuce,
                  droop=r.uniform(0.5, 1.1) * (1 - 0.75 * q), fold=-0.10, wave=r.uniform(0.20, 0.32), rnd=float(r.uniform(0.1, 0.9)), age=0.55 * q, phase=r.uniform(0, 6), cup=0.35 * q)

    def basil(self, p, s=1.0, kind='basil'):
        r = self.rng
        L, S = self.L(kind, 14, 8), self.S(kind)
        mint = kind == 'mint'
        for j in range(int(r.integers(4, 6)) + (2 if mint else 0)):
            az0 = r.uniform(0, 6.28)
            lean = r.uniform(0.05, 0.28) + (0.18 if mint else 0)
            H = s * r.uniform(0.115, 0.165) * (0.82 if mint else 1.0)
            t = np.linspace(0, 1, 24)
            d = np.array([math.cos(az0), math.sin(az0)])
            st = np.stack([p[0] + d[0] * (0.004 + lean * H * t ** 1.3), p[1] + d[1] * (0.004 + lean * H * t ** 1.3), p[2] + H * t], 1)
            S.add(st, lambda q: s * (0.0019 - 0.0008 * q))
            nodes = 5 if not mint else 6
            for i in range(nodes):
                q = 0.26 + 0.74 * i / (nodes - 1)
                c = st[int(q * 23)]
                for sgn in (0, math.pi):
                    az = az0 + i * math.pi / 2 + sgn + r.uniform(-0.25, 0.25)
                    out = np.array([math.cos(az), math.sin(az), 0])
                    ln = s * (0.066 - 0.028 * q ** 2) * r.uniform(0.85, 1.12) * (0.72 if mint else 1.0)
                    L.add(c, _unit(out + np.array([0, 0, 0.45 + 0.9 * q])), _unit(np.array([0, 0, 1.0]) + out * 0.2), ln, ln * (0.62 if mint else 0.68), o_mint if mint else o_basil,
                          droop=r.uniform(0.5, 1.1), fold=0.22 if mint else -0.12, wave=0.05, rnd=float(r.uniform(0.1, 0.9)), age=0.5 * q ** 3, phase=r.uniform(0, 6), cup=0.0 if mint else 0.30)

    def chives(self, p, s=1.0):
        r, S = self.rng, self.S('chives', 6)
        for _ in range(int(r.integers(26, 36))):
            az, lean = r.uniform(0, 6.28), r.uniform(0.02, 0.42)
            H = s * r.uniform(0.12, 0.205)
            t = np.linspace(0, 1, 16)
            q = lean * H * t ** 2.0
            o = r.uniform(0, 0.009)
            S.add(np.stack([p[0] + math.cos(az) * (o + q), p[1] + math.sin(az) * (o + q), p[2] + H * t * (1 - 0.16 * lean * t)], 1), lambda k: 0.00125 * (1 - k ** 3) + 0.00015)

    def parsley(self, p, s=1.0):
        r = self.rng
        L, S = self.L('parsley', 12, 6), self.S('parsley', 6)
        for _ in range(int(r.integers(13, 18))):
            az, lean = r.uniform(0, 6.28), r.uniform(0.15, 0.75)
            H = s * r.uniform(0.075, 0.140)
            t = np.linspace(0, 1, 14)
            d = np.array([math.cos(az), math.sin(az)])
            st = np.stack([p[0] + d[0] * lean * H * t ** 1.4, p[1] + d[1] * lean * H * t ** 1.4, p[2] + H * t], 1)
            S.add(st, lambda k: 0.00095 - 0.0004 * k)
            tip = _unit(st[-1] - st[-3])
            for b, side in ((1.0, 0), (0.82, -1), (0.82, 1), (0.66, -1), (0.66, 1)):
                c = st[int(b * 13)]
                sid = np.array([-d[1], d[0], 0]) * side
                for m in (-0.55, 0, 0.55):
                    dirn = _unit(tip * 0.6 + sid * 0.9 + np.array([d[0], d[1], 0]) * 0.5 + np.array([-d[1], d[0], 0]) * m + r.normal(0, 0.12, 3))
                    ln = s * r.uniform(0.016, 0.024)
                    L.add(c + dirn * 0.004, dirn, np.array([0, 0, 1.0]) + r.normal(0, 0.25, 3), ln, ln * 0.92, o_parsley, droop=r.uniform(0.3, 0.9), fold=0.15, wave=0.12, rnd=float(r.uniform(0.1, 0.9)), age=0.1, phase=r.uniform(0, 6))

    def rocket(self, p, s=1.0):
        r, L = self.rng, self.L('rocket', 40, 8)
        n = int(r.integers(12, 16))
        for i in range(n):
            az = i * 2.39996 + r.uniform(-0.2, 0.2)
            out = np.array([math.cos(az), math.sin(az), 0])
            ln = s * r.uniform(0.085, 0.130)
            L.add(np.asarray(p) + out * 0.004, _unit(out + np.array([0, 0, r.uniform(1.0, 2.6)])), _unit(np.array([0, 0, 1.0]) - out * 0.5), ln, ln * 0.40, o_rocket, droop=r.uniform(0.5, 1.2), fold=0.10, wave=0.08, rnd=float(r.uniform(0.1, 0.9)), age=0.2, phase=r.uniform(0, 6))

    def sprout(self, p, s=1.0):
        r = self.rng
        L, S = self.L('basil', 14, 8), self.S('basil')
        for _ in range(3):
            o = np.array([r.uniform(-0.006, 0.006), r.uniform(-0.006, 0.006), 0])
            H = s * r.uniform(0.014, 0.024)
            q = np.asarray(p) + o
            S.add(q + np.linspace(0, 1, 6)[:, None] * np.array([0, 0, H]), lambda k: 0.0007)
            a = r.uniform(0, 3.14)
            for sg in (-1, 1):
                out = np.array([math.cos(a) * sg, math.sin(a) * sg, 0])
                L.add(q + np.array([0, 0, H]), _unit(out + np.array([0, 0, 0.5])), np.array([0, 0, 1.0]), 0.011 * s, 0.009 * s, o_basil, droop=0.5, fold=-0.1, rnd=0.7, age=0.9)

    def grow(self, kind, p, s=1.0):
        if kind in ('basil', 'mint'):
            return self.basil(p, s, kind)
        if kind == 'red':
            return self.lettuce(p, s, True)
        return getattr(self, kind)(p, s)

    def build(self, parent):
        mats = {
            'lettuce': dict(dark=(0.105, 0.245, 0.030), light=(0.190, 0.360, 0.055), young=(0.330, 0.480, 0.110), rough=0.36, translucency=0.34, vein=0.55),
            'red': dict(dark=(0.085, 0.026, 0.024), light=(0.150, 0.070, 0.035), young=(0.180, 0.260, 0.060), rough=0.34, translucency=0.30, vein=0.55),
            'basil': dict(dark=(0.055, 0.160, 0.020), light=(0.095, 0.235, 0.032), young=(0.180, 0.340, 0.060), rough=0.30, translucency=0.24, vein=0.45),
            'mint': dict(dark=(0.045, 0.130, 0.030), light=(0.085, 0.205, 0.050), young=(0.140, 0.300, 0.070), rough=0.42, translucency=0.22, vein=0.8),
            'parsley': dict(dark=(0.045, 0.145, 0.022), light=(0.080, 0.210, 0.034), young=(0.14, 0.30, 0.06), rough=0.40, translucency=0.26, vein=0.4),
            'rocket': dict(dark=(0.060, 0.175, 0.026), light=(0.105, 0.250, 0.040), young=(0.18, 0.34, 0.07), rough=0.36, translucency=0.28, vein=0.4),
        }
        for k, L in self.leaf.items():
            L.build('leaf-' + k, leaf_mat('crop-' + k, **mats[k]), parent, thickness=0.0004)
        tint = {'chives': ((0.060, 0.170, 0.040), (0.090, 0.235, 0.050)), 'basil': ((0.12, 0.20, 0.07), (0.10, 0.22, 0.05)), 'mint': ((0.10, 0.07, 0.045), (0.09, 0.19, 0.05)), 'parsley': ((0.12, 0.23, 0.06), (0.09, 0.20, 0.04))}
        for k, S in self.stem.items():
            S.build('stem-' + k, stem_mat('stem-' + k, *tint[k]), parent)


MIX12 = ['parsley', 'mint', 'chives', 'mint', 'sprout', 'parsley', 'basil', 'lettuce', 'basil', 'red', 'chives', 'basil']
MIX30 = [
    ['lettuce', 'red', 'lettuce', 'sprout', 'red', 'lettuce', 'lettuce', 'red', 'lettuce', 'lettuce'],
    ['mint', 'parsley', 'sprout', 'mint', 'parsley', 'basil', 'chives', 'basil', 'chives', 'basil'],
    ['rocket', 'parsley', 'rocket', 'chives', 'rocket', 'chives', 'basil', 'rocket', 'basil', 'rocket'],
]


def garden12(loc=(0, 0, 0), turn=0.0, fin='lime', level=0.70, seed=4, scale=1.0):
    root = empty('garden12', loc)
    pts, z = trough(root, 6, 2, fin, level)
    bed = Bed(seed)
    for (x, y), k in zip(pts, MIX12):
        bed.grow(k, (x, y, z + 0.003), scale * bed.rng.uniform(0.92, 1.08))
    bed.build(root)
    root.rotation_euler.z = turn
    root.location.z += 0.003
    return root


TIERS = (0.200, 0.620, 1.040)


def garden30(loc=(0, 0, 0), turn=0.0, fin='lime', seed=7, scale=1.0):
    root = empty('garden30', loc)
    L, D = trough_size(5, 2)
    oak = bpy.data.materials.get('frame-oak') or wood('frame-oak', (0.300, 0.190, 0.105), (0.460, 0.320, 0.190), 'Z', 1.0, 0.46)
    br = bpy.data.materials.get('frame-bronze') or flat('frame-bronze', rgb(0.050, 0.043, 0.034), 0.40, 0.7)
    h = TIERS[-1] + TR_H - 0.004
    for sx in (-1, 1):
        for sy in (-1, 1):
            rounded_box('post', (0.024, 0.034, h), 0.0045, oak, (sx * (L / 2 + 0.0165), sy * (D / 2 - 0.036), h / 2), parent=root)
        rounded_box('rail-top', (0.022, D - 0.10, 0.022), 0.004, oak, (sx * (L / 2 + 0.0165), 0, h - 0.040), parent=root)
        rounded_box('rail-low', (0.022, D - 0.10, 0.022), 0.004, oak, (sx * (L / 2 + 0.0165), 0, 0.090), parent=root)
    bed = Bed(seed)
    for t, z0 in enumerate(TIERS):
        g = empty(f'tier{t}', (0, 0, z0), root)
        pts, z = trough(g, 5, 2, fin, (0.74, 0.60, 0.68)[t])
        for sy in (-1, 1):
            rounded_box('bar', (L + 0.034, 0.012, 0.008), 0.002, br, (0, sy * (D / 2 - 0.036), -0.007), parent=g)
        for (x, y), k in zip(pts, MIX30[t]):
            bed.grow(k, (x, y, z0 + z + 0.003), scale * bed.rng.uniform(0.92, 1.08))
    bed.build(root)
    root.rotation_euler.z = turn
    return root


# ---------------------------------------------------------------- kitchen
def bowl(loc, r=0.085, h=0.055, col=(0.62, 0.60, 0.54), rough=0.5):
    prof = [(r * 0.42, 0), (r * 0.50, 0), (r * 0.52, 0.004), (r * 0.78, h * 0.42), (r, h), (r - 0.003, h), (r * 0.75, h * 0.45), (r * 0.45, 0.010), (0.0002, 0.008), (0.0002, 0.002)]
    o = lathe('bowl', prof, 2.0, 72, flat('bowl', rgb(*col), rough, coat=0.2))
    o.location = loc
    return o


def carafe(loc, water=0.6):
    """Plain glass jug: what you actually use to top the garden up."""
    prof = [(0.0002, 0.0), (0.040, 0.0), (0.0435, 0.004), (0.0445, 0.030), (0.0430, 0.090), (0.0330, 0.135), (0.0270, 0.165), (0.0290, 0.205), (0.0325, 0.222),
            (0.0305, 0.2225), (0.0272, 0.205), (0.0252, 0.165), (0.0312, 0.135), (0.0412, 0.090), (0.0427, 0.030), (0.0410, 0.0060), (0.0002, 0.0045)]
    root = empty('carafe', loc)
    lathe('glass', prof, 2.0, 96, clear_plastic('jug', (0.965, 0.985, 0.975, 1), 0.02), root)
    h = 0.006 + 0.150 * water
    wp = [(0.0002, 0.0050), (0.0408, 0.0064), (0.0425, 0.030)] + [(0.0410, 0.090)] * (h > 0.09) + [(float(np.interp(h, [0.03, 0.09, 0.135, 0.165], [0.0425, 0.0410, 0.0310, 0.0250])), h), (0.0002, h)]
    lathe('jug-water', wp, 2.0, 96, water_mat(), root)
    return root


def terrazzo(name, base=(0.52, 0.50, 0.455), rough=0.34, scale=1.0):
    N = Nodes(name)
    co = N.n('ShaderNodeTexCoord')
    c = (*base, 1)
    for i, (sc, th, col) in enumerate(((60, 0.24, (0.30, 0.285, 0.25)), (38, 0.20, (0.66, 0.63, 0.57)), (95, 0.26, (0.40, 0.345, 0.27)))):
        mp = N.n('ShaderNodeMapping', {'Vector': (co, 'Object'), 'Location': (i * 3.7, i * 1.9, 0)})
        v = N.n('ShaderNodeTexVoronoi', {'Vector': (mp, 0), 'Scale': sc * scale, 'Randomness': 1.0})
        pick = N.n('ShaderNodeSeparateColor', {0: (v, 'Color')})
        m = math_(N, 'MULTIPLY', math_(N, 'LESS_THAN', (v, 'Distance'), th), math_(N, 'GREATER_THAN', (pick, 0), 0.55))
        c = mix(N, math_(N, 'MULTIPLY', m, 0.75), c, (*col, 1))
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough}))


def kitchen(shelf=True):
    """Counter on the left, clear floor on the right, daylight from the left."""
    world((0.92, 0.93, 0.92), 0.30)
    yw = 0.37
    wm = plaster('kitchen-wall', (0.565, 0.560, 0.510), (0.665, 0.660, 0.610), 0.16)
    mesh_obj('k-wall', [(-6, yw, -0.0), (6, yw, 0.0), (6, yw, 3.0), (-6, yw, 3.0)], [(0, 1, 2, 3)], wm)
    mesh_obj('k-floor', [(-6, -5, 0), (6, -5, 0), (6, yw, 0), (-6, yw, 0)], [(0, 1, 2, 3)], terrazzo('floor', (0.50, 0.475, 0.425), 0.38, 0.55))
    oak = wood('k-oak', (0.285, 0.180, 0.098), (0.430, 0.295, 0.172), 'Z', 0.8, 0.5)
    top = terrazzo('worktop', (0.585, 0.575, 0.535), 0.30, 1.5)
    x0, x1 = -3.40, 0.36
    rounded_box('worktop', (x1 - x0, 0.655, 0.030), 0.002, top, ((x0 + x1) / 2, yw - 0.655 / 2, 0.885))
    rounded_box('carcass', (x1 - x0 - 0.03, 0.60, 0.77), 0.001, flat('gap', rgb(0.05, 0.04, 0.03), 0.8), ((x0 + x1) / 2 - 0.005, yw - 0.31, 0.485))
    w = 0.60
    k = int((x1 - x0) / w) + 1
    for i in range(k):
        xr = x1 - 0.004 - i * w
        rounded_box('front', (w - 0.004, 0.020, 0.755), 0.0012, oak, (xr - w / 2, yw - 0.624, 0.487))
    rounded_box('end', (0.020, 0.60, 0.77), 0.0012, oak, (x1 - 0.004, yw - 0.30, 0.485))
    rounded_box('kick', (x1 - x0 - 0.06, 0.54, 0.10), 0.001, flat('kick', rgb(0.03, 0.03, 0.028), 0.7), ((x0 + x1) / 2 - 0.02, yw - 0.28, 0.05))
    if shelf:
        rounded_box('shelf', (1.75, 0.21, 0.026), 0.002, wood('k-oak-x', (0.285, 0.180, 0.098), (0.430, 0.295, 0.172), 'X', 0.8, 0.5), (-1.02, yw - 0.105, 1.545))
        for i, x in enumerate((-1.72, -1.63, -1.54)):
            cup((x, yw - 0.11, 1.558), coffee=False)
        bowl((-1.27, yw - 0.115, 1.558), 0.088, 0.060)
        bowl((-1.27, yw - 0.115, 1.576), 0.086, 0.060, (0.30, 0.33, 0.27))
        bowl((-0.98, yw - 0.115, 1.558), 0.066, 0.048, (0.36, 0.19, 0.115), 0.7)
        solid_lathe('jar', [(0.040, 0.0), (0.0445, 0.006), (0.0450, 0.120), (0.0400, 0.138), (0.0400, 0.150), (0.0002, 0.152)], 2.0, 64, flat('jar', rgb(0.50, 0.49, 0.44), 0.55)).location = (-0.60, yw - 0.11, 1.558)
        solid_lathe('jar2', [(0.034, 0.0), (0.0375, 0.006), (0.0380, 0.080), (0.0340, 0.096), (0.0340, 0.106), (0.0002, 0.108)], 2.0, 64, flat('jar2', rgb(0.12, 0.14, 0.115), 0.55)).location = (-0.49, yw - 0.105, 1.558)
    area('k-left', (-3.6, -2.4, 2.1), (0.0, 0.1, 0.9), (2.0, 2.0), 250, (1.0, 0.975, 0.94))
    area('k-top', (0.2, -1.6, 2.9), (0.2, 0.1, 0.8), (3.0, 1.6), 66, (0.97, 0.98, 1.0))
    area('k-right', (3.6, -2.6, 1.6), (0.4, 0, 0.8), (1.8, 1.8), 40, (1.0, 0.97, 0.93))


def stool(loc):
    root = empty('stool', loc)
    oak = wood('stool-oak', (0.300, 0.190, 0.105), (0.460, 0.320, 0.190), 'X', 1.0, 0.46)
    solid_lathe('seat', [(0.150, 0.0), (0.160, 0.006), (0.160, 0.024), (0.153, 0.030), (0.0002, 0.030)], 2.0, 96, oak, root).location = (0, 0, 0.42)
    T = Tubes(16)
    for a in (0.6, 2.17, 3.74, 5.31):
        T.add(np.array([[math.cos(a) * (0.165 - 0.055 * t), math.sin(a) * (0.165 - 0.055 * t), 0.425 * t] for t in np.linspace(0, 1, 8)]), lambda q: 0.011 + 0.003 * q)
    T.build('legs', wood('leg-oak', (0.300, 0.190, 0.105), (0.460, 0.320, 0.190), 'Z', 1.0, 0.46), root)
    return root


WT = 0.900   # worktop height


def scene_pair():
    """Both gardens, one camera, one scale."""
    kitchen()
    garden12((-0.36, 0.05, WT), 0.0)
    carafe((-0.93, 0.02, WT))
    bowl((-1.32, 0.03, WT), 0.105, 0.070, (0.66, 0.64, 0.58))
    garden30((1.02, 0.14, 0), 0.0)
    stool((1.74, -0.05, 0))
    camera((0.20, -4.9, 1.20), (0.20, 0, 0.800), lens=50, fstop=9.0, focus=(0.2, 0, 0.9))


def scene_12():
    kitchen(shelf=False)
    garden12((0.0, 0.03, WT), math.radians(-4))
    carafe((-0.47, -0.02, WT))
    camera((0.36, -1.62, 1.225), (-0.045, 0.02, WT + 0.108), lens=60, fstop=4.0, focus=(0.02, -0.06, WT + 0.10))


def scene_30():
    kitchen(shelf=False)
    garden30((1.05, 0.12, 0), math.radians(-7))
    stool((1.78, -0.10, 0))
    camera((2.20, -3.62, 1.36), (1.13, 0.1, 0.705), lens=52, fstop=5.6, focus=(1.05, 0, 0.8), fit='VERTICAL')
