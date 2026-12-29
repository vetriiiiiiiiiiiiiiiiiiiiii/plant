"""The field on the farm page: soil, evening sky, rows of lettuce and the tracked platform.

    python studio/field.py <out> soil      soil.webp, soil-n.webp        tilled loam, 1.6 x 1.6 m, repeats
    python studio/field.py <out> sky       sky.webp, env-field.webp, field.json
    python studio/field.py <out> rover     rover.bin                     from studio/machine/pieces.mjs (cache/pieces.json)
    python studio/field.py <out> ground    field.bin                     beds, clods, crops in three levels of detail, weeds

Everything is a quarter of its real size, so the field shares the small numbers of the desk scenes:
one unit is four metres. The rows run along X, the machine drives towards +X.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from room import fbm, save  # noqa: E402

M = 0.25                       # one metre in units
TILE = 1.6 * M                 # the soil texture
LOOP = 1.6                     # the near ground repeats after this many units
PITCH, BED, RAISE = 0.40, 0.150, 0.030   # beds: distance, half width, height
ROWS = (-0.098, 0.0, 0.098)
STEP = 0.08                    # from plant to plant
SECTOR = (-47.5, 112.0, -4.0, 36.0)      # part of the sky the camera can see: middle, width, from, to (degrees)
SUN = (-126.0, 13.0)                     # direction of the sun: around, up


# ------------------------------------------------ soil
def soil(out, n=1024):
    r = np.random.default_rng(8)
    h = fbm(n, n, 2.6, 1) * 2.2
    who = np.full((n, n), 0.5)
    for size, count in ((40, 60), (25, 210), (15, 900), (9, 2900), (5.2, 8500), (3.0, 21000)):
        for _ in range(count):
            x, y, s = r.integers(0, n), r.integers(0, n), size * r.uniform(0.65, 1.25)
            w = int(s * 1.5) + 1
            gy, gx = np.mgrid[-w:w + 1, -w:w + 1].astype(np.float32)
            # a broken clod is the space under a handful of planes
            top = np.full(gx.shape, s * r.uniform(0.34, 0.62), np.float32)
            for a in np.linspace(0, 6.283, r.integers(5, 9), endpoint=False) + r.uniform(0, 6.283):
                k = r.uniform(0.55, 1.5)
                top = np.minimum(top, s * r.uniform(0.72, 1.12) * k - k * (gx * math.cos(a) + gy * math.sin(a)) + r.uniform(-0.1, 0.1) * s)
            top = top + (gx * r.normal(0, 0.14) + gy * r.normal(0, 0.14))
            iy, ix = (y + np.arange(-w, w + 1)) % n, (x + np.arange(-w, w + 1)) % n
            g = np.ix_(iy, ix)
            old = h[g]
            new = np.where(top > 0, old.mean() * 0.86 + top, -99)
            on = new > old
            h[g] = np.where(on, new, old)
            who[g] = np.where(on, r.uniform(0, 1), who[g])
    f = np.fft.rfft2(h)
    fy, fx = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]
    blur = lambda s, a=f: np.fft.irfft2(a * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), s=(n, n))
    h = blur(0.55) + fbm(n, n, 1.2, 5) * 0.22
    f = np.fft.rfft2(h)
    ao = np.ones((n, n))
    for s, k in ((3, 0.055), (8, 0.040), (22, 0.022)):
        ao *= np.clip(1 - k * np.clip(blur(s, f) - h, -2, 30), 0.20, 1.06)
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    # dry crust on top, moist crumbs between, a little straw and grit
    dry = np.clip(0.44 + 0.034 * (h - blur(14, f)) + 0.40 * (who - 0.5) + 0.05 * fbm(n, n, 2.4, 9), 0, 1)
    c = np.array([0.105, 0.066, 0.040]) + (np.array([0.385, 0.268, 0.170]) - np.array([0.105, 0.066, 0.040])) * dry[..., None] ** 1.35
    fine = fbm(n, n, 0.7, 12)
    c *= ((1 + 0.09 * fine) * (0.42 + 0.58 * np.clip(ao, 0, 1)))[..., None]
    for _ in range(520):
        x, y, a, L = r.integers(0, n), r.integers(0, n), r.uniform(0, 6.28), r.uniform(5, 26)
        t = np.linspace(-0.5, 0.5, int(L * 2))
        ix, iy = ((x + t * L * math.cos(a) + 1.5 * np.sin(t * 5)).round().astype(int)) % n, ((y + t * L * math.sin(a)).round().astype(int)) % n
        c[iy, ix] = c[iy, ix] * 0.35 + np.array([0.50, 0.40, 0.24]) * r.uniform(0.5, 1.0) * 0.65
    for _ in range(420):
        x, y, s = r.integers(0, n), r.integers(0, n), r.uniform(1.2, 3.2)
        yy, xx = np.mgrid[-4:5, -4:5]
        k = np.clip(1.3 - np.hypot(xx, yy * r.uniform(0.7, 1.3)) / s, 0, 1)[..., None]
        g = np.ix_((y + np.arange(-4, 5)) % n, (x + np.arange(-4, 5)) % n)
        c[g] = c[g] * (1 - k) + k * np.array([0.42, 0.38, 0.33]) * r.uniform(0.5, 1.2)
    save((np.clip(c, 0, 1) ** (1 / 2.2)) * 255, os.path.join(out, 'soil.webp'))
    save(np.dstack([128 + gx * 62, 128 + gy * 62, np.clip(ao, 0, 1) * 255]), os.path.join(out, 'soil-n.webp'))


# ------------------------------------------------ sky
def way(az, el):
    az, el = np.radians(az), np.radians(el)
    return np.stack([np.sin(az) * np.cos(el), np.sin(el), -np.cos(az) * np.cos(el)], -1)


def sky(out):
    from kit import reset, bpy, camera, math as m_
    sc = reset()
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    o = nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], o.inputs[0])
    s = nt.nodes.new('ShaderNodeTexSky')
    s.sky_type, s.sun_disc = 'MULTIPLE_SCATTERING', False
    s.sun_elevation, s.sun_rotation = m_.radians(6.5), m_.radians(SUN[0])
    s.air_density, s.aerosol_density, s.ozone_density, s.altitude = 1.0, 2.4, 1.4, 60
    nt.links.new(s.outputs[0], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    cam = camera((0, 0, 0), (0, 1, 0), fstop=None)
    cam.data.type, cam.data.panorama_type = 'PANO', 'EQUIRECTANGULAR'
    sc.render.image_settings.file_format = 'OPEN_EXR'
    sc.view_settings.view_transform, sc.view_settings.look = 'Raw', 'None'
    W, H = 1024, 512
    sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = W, H, 16
    f = os.path.join(out, 'sky.exr')
    sc.render.filepath = f
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f)
    e = np.empty(W * H * 4, np.float32)
    im.pixels.foreach_get(e)
    e = e.reshape(H, W, 4)[::-1, :, :3].astype(float)
    os.remove(f)
    # where is the brightest place? it must lie at SUN
    y, x = np.unravel_index(e[: H // 2].sum(2).argmax(), (H // 2, W))
    print('brightest at', round((x + 0.5) / W * 360 - 180), 'degrees, wanted', SUN[0])

    def look(az, el):
        u, v = ((az + 180) / 360 * W - 0.5) % W, np.clip((90 - el) / 180 * H - 0.5, 0, H / 2 - 2)
        x0, y0 = np.floor(u).astype(int), np.floor(v).astype(int)
        a, b = (u - x0)[..., None], (v - y0)[..., None]
        g = lambda yy, xx: e[np.clip(yy, 0, H - 1), xx % W]
        return (g(y0, x0) * (1 - a) + g(y0, x0 + 1) * a) * (1 - b) + (g(y0 + 1, x0) * (1 - a) + g(y0 + 1, x0 + 1) * a) * b

    mid, wide, lo, hi = SECTOR
    n, k = 2048, 736
    az = mid + (np.arange(n) + 0.5) / n * wide - wide / 2
    el = hi - (np.arange(k) + 0.5) / k * (hi - lo)
    A, E = np.meshgrid(az, el)
    pic = look(A, np.maximum(E, 0.3))
    sunny = way(*SUN)
    # thin high cloud, drawn out by the wind and lit from below
    c1, c2 = fbm(1024, 4096, 4.0, 3, 0.40, 2.2), fbm(1024, 4096, 3.3, 6, 0.26, 3.4)
    up = 1 / np.maximum(np.sin(np.radians(np.maximum(E, 1.2))), 0.05)       # a flat layer seen from below
    px, pz = np.sin(np.radians(A)) * up, np.cos(np.radians(A)) * up
    a_ = math.radians(24)
    qx, qz = px * math.cos(a_) - pz * math.sin(a_), px * math.sin(a_) + pz * math.cos(a_)

    def pick(t, su, sv):
        v, u = qz * sv, qx * su
        y0, x0 = np.floor(v).astype(int), np.floor(u).astype(int)
        a, b = u - x0, v - y0
        g = lambda y, x: t[y % 1024, x % 4096]
        return (g(y0, x0) * (1 - a) + g(y0, x0 + 1) * a) * (1 - b) + (g(y0 + 1, x0) * (1 - a) + g(y0 + 1, x0 + 1) * a) * b
    d = np.clip(pick(c1, 170, 120) * 0.72 + pick(c2, 330, 210) * 0.28 - 0.55, 0, 2.0) ** 1.25
    d = d * np.clip((E - 2.5) / 10, 0, 1) * 0.20
    from_sun = np.clip(way(A, E) @ sunny, -1, 1)
    glow = np.array([1.35, 0.92, 0.70]) * (0.60 + 0.55 * np.clip(from_sun, 0, 1))[..., None]
    base = look(np.full_like(A, SUN[0]), np.full_like(E, 7.0)) * 0.42
    pic = pic * (1 - d[..., None] * 0.55) + base * glow * d[..., None]
    # bare mountains, one behind the other, each paler
    hor = look(A, np.full_like(E, 0.8))
    run = np.hanning(181) / np.hanning(181).sum()
    row = np.pad(hor[0], ((90, 90), (0, 0)), mode='edge')
    hor = np.broadcast_to(np.stack([np.convolve(row[:, i], run, 'valid') for i in range(3)], -1)[None], hor.shape)
    rng = np.random.default_rng(31)
    t = az * np.pi / 180
    for amp, base_, haze, fr in ((5.0, 1.6, 0.80, 5.0), (3.3, 0.9, 0.62, 9.0), (1.7, 0.3, 0.40, 17.0)):
        line = np.zeros(n)
        for q in range(9):
            f_ = fr * 1.83 ** q
            line += (1 - np.abs(np.sin(t * f_ + rng.uniform(0, 6.28)))) ** 1.25 * 0.56 ** q
        line = base_ + amp * (line - line.min()) / (line.max() - line.min()) * (0.55 + 0.45 * np.sin(t * 2.1 + rng.uniform(0, 6)))
        cover = np.clip((line[None] - E) / 0.10 + 0.5, 0, 1)[..., None]
        # a little form on the slopes
        slope = np.convolve(np.pad(np.gradient(line) / (wide / n), 20, mode='edge'), np.hanning(41) / np.hanning(41).sum(), 'valid')
        # ribs run down from the crest
        rib = np.tanh(-slope * 0.55)[None] * np.clip(1 - (line[None] - E) / 4.0, 0.15, 1)
        lit = 0.92 + 0.30 * rib
        rock = np.array([0.34, 0.27, 0.24]) * hor.mean() * 1.05 * lit[..., None]
        pic = pic * (1 - cover) + (rock * (1 - haze) + hor * haze * 0.93) * cover
    gain = 1.0 / float(np.percentile(pic, 99.5))
    save(np.sqrt(np.clip(pic * gain, 0, 1)) * 255, os.path.join(out, 'sky.webp'))
    # what paint and lamp glass reflect, with the soil below the horizon
    th, ph = (np.arange(256) + 0.5) / 256 * 180, (np.arange(512) + 0.5) / 512 * 360 - 180
    P, T = np.meshgrid(ph, 90 - th)
    env = look(P, np.maximum(T, 0.5))
    ground = env[127].mean(0) * np.array([0.20, 0.145, 0.10]) * 1.6
    env = np.where((T < 0)[..., None], ground, env) * gain
    d_ = way(P, T)
    dw = (np.cos(np.radians(T)) * (np.pi / 256) * (2 * np.pi / 512))[..., None]
    c0 = (env * dw).sum((0, 1)) / (4 * np.pi)
    sh = [c0] + [2 * (env * d_[..., i:i + 1] * dw).sum((0, 1)) / (4 * np.pi) for i in range(3)]
    e2 = env.reshape(128, 2, 256, 2, 3).mean((1, 3))
    save(np.sqrt(np.clip(e2, 0, 4) / 4) * 255, os.path.join(out, 'env-field.webp'))
    json.dump({'sh': [[round(float(x), 4) for x in v] for v in sh], 'gain': gain, 'win': [-60, -1000, 1000, -200, 1000], 'wall': -9, 'area': [0, 1, 1], 'sun': [round(float(x), 4) for x in sunny], 'sector': [math.radians(v) for v in SECTOR]}, open(os.path.join(out, 'field.json'), 'w'))
    print(open(os.path.join(out, 'field.json')).read())


# ------------------------------------------------ shapes
def refine(P, T, longest, extra=None):
    """Halves long edges until light can follow the surface."""
    P, T = [tuple(p) for p in P], [tuple(t) for t in T]
    at = {}

    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in at:
            at[k] = len(P)
            P.append(tuple((x + y) / 2 for x, y in zip(P[a], P[b])))
        return at[k]
    far = lambda a, b: math.dist(P[a][:3], P[b][:3]) > longest
    for _ in range(7):
        new, more = [], False
        for a, b, c in T:
            e = far(a, b), far(b, c), far(c, a)
            if not any(e):
                new.append((a, b, c))
                continue
            more = True
            if all(e):
                x, y, z = mid(a, b), mid(b, c), mid(c, a)
                new += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
            else:
                # split the longest side only
                L = [math.dist(P[a][:3], P[b][:3]), math.dist(P[b][:3], P[c][:3]), math.dist(P[c][:3], P[a][:3])]
                i = int(np.argmax(L))
                a, b, c = [(a, b, c), (b, c, a), (c, a, b)][i]
                x = mid(a, b)
                new += [(a, x, c), (x, b, c)]
        T = new
        if not more:
            break
    return np.array(P), np.array(T)


def facet(P, T, deg=34, Q=None):
    """Corners split where two faces meet at more than `deg`; gives points, normals, triangles."""
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    fn = np.cross(b - a, c - a)
    ar = np.linalg.norm(fn, axis=1)
    ok = ar > 1e-12
    T, fn, ar = T[ok], fn[ok] / ar[ok, None], ar[ok]
    key = {}
    for i, p in enumerate(np.round(P, 5)):
        key.setdefault(tuple(p), len(key))
    same = np.array([key[tuple(p)] for p in np.round(P, 5)])
    around = {}
    for f, t in enumerate(T):
        for v in t:
            around.setdefault(same[v], []).append(f)
    lim = math.cos(math.radians(deg))
    out, pts, nrm, frm = {}, [], [], []
    tri = np.empty_like(T)
    for f, t in enumerate(T):
        for j, v in enumerate(t):
            fs = [g for g in around[same[v]] if fn[g] @ fn[f] > lim]
            n = (fn[fs] * ar[fs, None]).sum(0)
            n /= np.linalg.norm(n) + 1e-12
            k = (same[v], tuple(np.round(n, 2)))
            if k not in out:
                out[k] = len(pts)
                pts.append(P[v])
                nrm.append(n)
                frm.append(v)
            tri[f, j] = out[k]
    return np.array(pts), np.array(nrm), tri, np.array(frm)


# ------------------------------------------------ the platform
def rover(out):
    from pack import settle, bake, calm, Pack, PLAIN, GLOSS, METAL, reset, world, mesh_obj, flat, rgb
    ROUGH, GLOW = 12, 13
    LOOK = {'211f1c': (ROUGH, (0.030, 0.027, 0.024)), '2c2d2f': (PLAIN, (0.040, 0.041, 0.043)), '1d1d1e': (PLAIN, (0.020, 0.020, 0.021)), 'c6c2ba': (PLAIN, (0.46, 0.43, 0.38)), 'b8bbbe': (METAL, (0.34, 0.34, 0.34)), 'b42a1f': (GLOSS, (0.30, 0.020, 0.013)),
            '07090b': (GLOSS, (0.006, 0.007, 0.009)), '0a0c10': (GLOSS, (0.006, 0.008, 0.012)), 'ffffff': (GLOW, (1.0, 0.93, 0.80)), 'ffb347': (GLOW, (1.0, 0.42, 0.06)), 'c9c5bc': (PLAIN, (0.56, 0.54, 0.48)), 'dcae33': (GLOSS, (0.62, 0.38, 0.03))}
    d = json.load(open(os.path.join(os.environ.get('MT_CACHE', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache')), 'pieces.json')))
    K = 0.5 * M                     # the drawing's unit is half a metre
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    rng = np.random.default_rng(5)
    got = {}
    for name, by in d['nodes'].items():
        parts = {k: [] for k in 'PNCKTQ'}
        at = 0
        for hexc, g in by.items():
            P, T = np.array(g['p']).reshape(-1, 3), np.array(g['i']).reshape(-1, 3)
            Q = np.array(g['q']).reshape(-1, 3) if g['q'] else None
            _, first, inv = np.unique(np.round(np.hstack([P, Q]) if Q is not None else P, 4), axis=0, return_index=True, return_inverse=True)
            T = inv.reshape(-1)[T]
            T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
            V = np.hstack([P, Q])[first] if Q is not None else P[first]
            if name in ('body', 'boom', 'blade', 'mill') and hexc in ('b42a1f', '1d1d1e', '2c2d2f', 'c9c5bc', '211f1c'):
                V, T = refine(V, T, 0.24 if hexc != '211f1c' else 0.30)
            p, n, t, frm = facet(V[:, :3], T, 34)
            k, col = LOOK[hexc]
            c = np.tile(col, (len(p), 1)).astype(float)
            if k in (PLAIN, GLOSS, ROUGH) and hexc not in ('07090b', '0a0c10', 'dcae33'):
                # field dust: thick low down, patchy higher up
                z = p[:, 2] + (0.3 if name in ('sprocket', 'idler', 'road') else 0)
                patch = 0.5 + 0.5 * np.sin(p[:, 0] * 5.1 + 1.3) * np.sin(p[:, 1] * 6.3 + p[:, 2] * 4.7) + rng.normal(0, 0.16, len(p))
                q = np.clip(1.10 - z / 1.05, 0, 1) ** 1.3 * np.clip(patch, 0.15, 1.0) * (0.80 if hexc in ('211f1c', 'c6c2ba') else 0.55) + 0.10 * np.clip(n[:, 2], 0, 1)
                c = c * (1 - q[:, None]) + np.array([0.27, 0.19, 0.12]) * q[:, None]
            parts['P'].append(p * K)
            parts['N'].append(n)
            parts['C'].append(c)
            parts['K'].append(np.full(len(p), k))
            parts['T'].append(t + at)
            if Q is not None:
                parts['Q'].append(V[frm][:, 3:6] * K)
            at += len(p)
        got[name] = {k: np.concatenate(v) for k, v in parts.items() if v}
    # light: open sky, soil below; the tools one at a time
    soil_ = flat('soil', rgb(0.20, 0.14, 0.09), 1.0, spec=0.0)
    mesh_obj('ground', [(-3, -3, -0.001), (3, -3, -0.001), (3, 3, -0.001), (-3, 3, -0.001)], [(0, 1, 2, 3)], soil_)
    world((1, 1, 1), 1.0)
    pack = Pack()
    objs = {}
    for k, a in got.items():
        b = dict(a)
        if k in ('sprocket', 'idler', 'road'):
            w = next(x for x in d['wheels'][6:] if x['kind'] == k)['at']
            b['P'] = a['P'] + np.array([w[0], -w[2], w[1]]) * K
        if k == 'axle':
            w = d['rotor']
            b['P'] = a['P'] + np.array([w[0], -w[2], w[1]]) * K
        objs[k] = (settle(k, b), b)
    base = ('body', 'lugs', 'sprocket', 'idler', 'road')
    for k, (o, b) in objs.items():
        for q, (o2, _) in objs.items():
            o2.hide_render = not (q in base or q == k or (k in ('mill', 'axle') and q in ('mill', 'axle')))
        v = calm(bake(o, 200), b['T'])
        a = got[k]
        if 'Q' in a:
            a['UV'] = np.zeros((len(a['P']), 2))
        pack.mesh(k, a, [v, v, np.zeros(len(v))])
    pack.head['wheels'] = [[round(w['at'][0] * K, 5), round(w['at'][1] * K, 5), round(w['at'][2] * K, 5), w['kind']] for w in d['wheels']]
    pack.head['rotor'] = [round(x * K, 5) for x in d['rotor']]
    pack.write(os.path.join(out, 'rover.bin'))


# ------------------------------------------------ ground and crops
def bed(z):
    """Height of the ground across the rows. The machine's lane lies in the middle."""
    z = np.asarray(z, float)
    q = np.abs(z)
    lane = np.where(q < 0.165, -0.0035 * np.exp(-((q - 0.075) / 0.022) ** 2), 0.0)
    k = np.round((q - 0.36) / PITCH)
    d = np.abs(q - 0.36 - np.maximum(k, 0) * PITCH)
    e = np.clip((BED + 0.030 - d) / 0.045, 0, 1)
    return lane + RAISE * e * e * (3 - 2 * e) - 0.006 * np.exp(-((d - PITCH / 2) / 0.03) ** 2)


def per(x, z, seed, scale, loop=LOOP):
    """Noise that repeats along X after `loop`."""
    r = np.random.default_rng(seed)
    v = np.zeros(np.broadcast(x, z).shape)
    for i in range(9):
        a = r.integers(1, 7) * 2 * np.pi / loop * max(1, round(scale))
        v = v + np.sin(x * a + r.uniform(0, 6.28) + z * r.uniform(-1, 1) * a) * np.sin(z * r.uniform(4, 16) * scale + r.uniform(0, 6.28)) / 9 ** 0.5
    return v


def sheet_of(x, z, H):
    """A height field as corners, normals and triangles (site axes turned to Blender's)."""
    X, Z = np.meshgrid(x, z, indexing='ij')
    Y = H(X, Z)
    e = 0.004
    N = np.stack([(H(X - e, Z) - H(X + e, Z)) / (2 * e), (H(X, Z - e) - H(X, Z + e)) / (2 * e), np.ones_like(X)], -1)
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    P = np.stack([X, -Z, Y], -1).reshape(-1, 3)
    n, m = len(x), len(z)
    T = []
    for i in range(n - 1):
        for j in range(m - 1):
            a = i * m + j
            T += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
    N = np.stack([N[..., 0], -N[..., 1], N[..., 2]], -1).reshape(-1, 3)
    T = np.array(T)
    a, b, c = (P[T[:, i]] for i in range(3))
    if np.cross(b - a, c - a)[:, 2].mean() < 0:
        T = T[:, ::-1]
    return {'P': P, 'N': N, 'T': T, 'C': np.full((n * m, 3), 0.5), 'K': np.full(n * m, 12)}


def join(parts):
    out, at = {k: [] for k in parts[0]}, 0
    for p in parts:
        for k in out:
            out[k].append(p[k] + at if k == 'T' else p[k])
        at += len(p['P'])
    return {k: np.concatenate(v) for k, v in out.items()}


def ground(out):
    import plants
    from pack import settle, bake, calm, Pack, reset, world, mesh_obj, flat, rgb
    from plants import Plant, unit, spoon, Z as UPW
    sheet = json.load(open(os.path.join(out, 'leaves.json')))
    r = np.random.default_rng(14)
    H = lambda x, z: bed(z) + per(x, z, 3, 1) * 0.0030 + per(x, z, 4, 3) * 0.0012
    # finer where the camera is close
    side = np.concatenate([np.arange(0, 0.17, 0.020), [0.175, 0.186, 0.196, 0.208, 0.222, 0.26, 0.31, 0.36, 0.41, 0.46, 0.50, 0.514, 0.526, 0.54, 0.56, 0.58, 0.594, 0.608, 0.622]])
    z = np.concatenate([-side[::-1][:-1], side, side[side > 0.17][1:] + PITCH, side[side > 0.17][1:] + 2 * PITCH])
    near = sheet_of(np.linspace(0, LOOP, 41), np.unique(np.round(z, 4)), H)
    one = np.array([-0.20, -0.172, -0.152, -0.138, 0.0, 0.138, 0.152, 0.172])
    zf = np.unique(np.round(np.concatenate([[-0.622]] + [-(0.36 + k * PITCH + one) for k in range(1, 22)]), 4))
    far = sheet_of(np.linspace(0, LOOP * 2, 21), zf[zf <= -0.6219], lambda x, z: bed(z) + per(x, z, 3, 1, LOOP * 2) * 0.0030)

    # loose clods: silhouettes the texture cannot give
    clods = []
    ico = [(0, 0, 1)] + [(math.cos(a) * 0.894, math.sin(a) * 0.894, 0.447) for a in np.arange(5) * 1.2566] + [(math.cos(a + 0.6283) * 0.894, math.sin(a + 0.6283) * 0.894, -0.447) for a in np.arange(5) * 1.2566] + [(0, 0, -1)]
    F = [(0, i, i % 5 + 1) for i in range(1, 6)] + [(i, i + 5, i % 5 + 1) for i in range(1, 6)] + [(i % 5 + 1, i + 5, i % 5 + 6) for i in range(1, 6)] + [(i + 5, 11, i % 5 + 6) for i in range(1, 6)]
    V, F = refine(np.array(ico), np.array(F), 0.7)
    V = V / np.linalg.norm(V, axis=1)[:, None]

    def clod(x, zz, s, y=None):
        w = V.copy()
        for _ in range(8):
            q = unit(r.normal(0, 1, 3))
            c = r.uniform(0.55, 0.92)
            k = w @ q
            w = w - np.where(k > c, k - c, 0)[:, None] * q
        w = w * (s * r.uniform(0.8, 1.25, 3)) * [1, 1, 0.8]
        p, n, t, _ = facet(w, F, 48)
        y = float(H(np.array(x), np.array(zz))) + s * 0.18 if y is None else y
        return {'P': p + [x, -zz, y], 'N': n, 'T': t, 'C': np.full((len(p), 3), 0.5 + r.uniform(-0.10, 0.06)), 'K': np.full(len(p), 12)}
    while len(clods) < 120:
        zz = r.choice([r.uniform(-0.19, 0.19), r.uniform(0.50, 0.63), r.uniform(-0.62, 0.62), r.uniform(0.18, 0.24)])
        clods.append(clod(r.uniform(0.01, LOOP - 0.01), zz, 0.0026 + 0.0085 * r.random() ** 3))
    clods = join(clods)
    loose = clod(0, 0, 0.0055, 0.0)

    # crops in two coarser versions: broad leaves with a round, wavy tip, from as few corners as possible
    def blade(p, at, D, up, L, kind, us, nv, droop, fold, wave, wide, tint):
        rg = p.rng
        c = p.cells[kind][0]
        D, q, d = unit(D), np.asarray(at, float), unit(D)
        vs = np.linspace(-1, 1, nv + 1)
        ph, flip = rg.uniform(0, 6.28), rg.choice([-1, 1])
        P_, UV = [], []
        last = 0.0
        for i, u in enumerate(us):
            if i:
                d = unit(D - UPW * droop * u ** 1.25)
                q = q + d * L * (u - last)
            last = u
            nn = unit(np.asarray(up, float) - d * (np.asarray(up, float) @ d))
            sd = np.cross(d, nn)
            w_ = L * wide * (0.10 + 0.34 * math.sin(min(1.0, u / 0.72) * math.pi / 2) ** 1.4) * (1.0 if u < 0.9 else 0.90)
            for v in vs:
                tip = -0.16 * L * abs(v) ** 2.2 if i == len(us) - 1 else 0.0
                lift = -abs(v) ** 1.4 * w_ * fold + math.sin(u * 9 + ph + v * 2.6) * wave * w_ * (0.25 + abs(v))
                P_.append(q + d * tip + sd * v * w_ + nn * lift)
                UV.append(((c['cell'] % p.sheet['cols'] + 0.5 + v * flip * 0.46) / p.sheet['cols'], (c['cell'] // p.sheet['cols'] + 0.02 + (u + tip / L) * 0.95) / p.sheet['rows']))
        nu = len(us) - 1
        P_ = np.array(P_)
        g = P_.reshape(nu + 1, nv + 1, 3)
        N_ = np.cross(np.gradient(g, axis=1), np.gradient(g, axis=0)).reshape(-1, 3)
        N_ /= np.linalg.norm(N_, axis=1)[:, None] + 1e-12
        if N_.mean(0) @ np.asarray(up, float) < 0:
            N_ = -N_
        T_ = []
        for i in range(nu):
            for j in range(nv):
                k = i * (nv + 1) + j
                T_ += [(k, k + 1, k + nv + 2), (k, k + nv + 2, k + nv + 1)]
        t = tint * rg.uniform(0.86, 1.10)
        p.put(P_, N_, np.array(UV), T_, at, 0.3, 1, (t, t, t))

    def head(p, kind, at, size, n, nu, nv):
        a = p.rng.uniform(0, 6.28)
        k0 = len(p.P)
        for i in range(n):
            q = i / (n - 1)
            a += 2.39996
            o = np.array([math.cos(a), math.sin(a), 0])
            ln = (0.100 - 0.036 * q) * size * p.rng.uniform(0.88, 1.12)
            rise = 0.38 + 2.1 * q ** 1.15
            D, n0 = unit(o + UPW * rise), unit(UPW - o * (0.25 + rise * 0.55))
            k = 'red' if kind == 'red' and p.rng.random() < 0.72 else 'lettuce'
            us = {4: (0, 0.30, 0.62, 0.88, 1.0), 3: (0, 0.40, 0.80, 1.0), 2: (0, 0.62, 1.0)}[nu]
            blade(p, o * 0.001 + UPW * 0.001, D, n0, ln, k, us, nv, p.rng.uniform(0.55, 1.15) * (1 - 0.75 * q), p.rng.uniform(-0.45, -0.15), p.rng.uniform(0.16, 0.30), p.rng.uniform(1.0, 1.25) * (1.25 if n < 12 else 1), 0.94 + 0.20 * q)
        for j in range(k0, len(p.P)):
            p.P[j] = p.P[j] + at
            p.Q[j] = p.Q[j] + np.asarray(at)

    def crops(kind, seed, length, n, nu, nv):
        p = Plant(seed, sheet)
        for j, row in enumerate(ROWS):
            for i in range(round(length / STEP)):
                x = (i + 0.5) * STEP + p.rng.normal(0, 0.006)
                head(p, kind, np.array([x, -(row + p.rng.normal(0, 0.005)), RAISE + 0.002]), 0.36 * p.rng.uniform(0.86, 1.14), n, nu, nv)
        return p.arrays()
    beds = {'mid-g': crops('lettuce', 3, 0.4, 15, 4, 4), 'mid-r': crops('red', 5, 0.4, 15, 4, 4), 'low-g': crops('lettuce', 7, LOOP, 8, 2, 2), 'low-r': crops('red', 9, LOOP, 8, 2, 2)}

    # young weeds in the machine's lane
    w = Plant(4, sheet)
    for _ in range(74):
        x, zz, s = r.uniform(0.01, LOOP - 0.01), r.normal(0, 0.055), r.uniform(0.55, 1.25)
        if abs(zz) > 0.125:
            continue
        at = np.array([x, -zz, float(H(np.array(x), np.array(zz))) + 0.0005])
        a = r.uniform(0, 6.28)
        for i in range(r.integers(4, 8)):
            a += 2.4
            o = np.array([math.cos(a), math.sin(a), 0])
            rise = r.uniform(0.35, 1.5)
            w.leaf(at, unit(o + UPW * rise), unit(UPW - o * rise * 0.6), 0.0125 * s * r.uniform(0.75, 1.2), r.choice(['basil', 'mint']), 0.3, droop=0.6, fold=0.2, nu=3, nv=2, wide=0.85, tint=0.92)
    weeds = w.arrays()

    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    world((1, 1, 1), 1.0)
    P = lambda a: dict(a, C=np.where((a['K'] == 1)[:, None], (0.08, 0.17, 0.03), a['C'] * 0.36))
    pack = Pack()
    # ground: with the crops standing on it, so the soil below them is dark
    stand = []
    for k in range(-2, 4):
        for j, kk in enumerate(range(4)):
            for sgn in (-1, 1):
                if (sgn > 0 and k > 1) or (sgn < 0 and k > 1) or k < 0:
                    continue
                a = P(beds['mid-g'])
                b = dict(a, P=a['P'] + [kk * 0.4, -sgn * (0.36 + k * PITCH), 0])
                stand.append(settle('st', b))
    nb = settle('near', near)
    cl = settle('clods', clods)
    v = calm(bake(nb, 200), near['T'])
    pack.mesh('near', near, [v, v, np.zeros(len(v))])
    v = calm(bake(cl, 128), clods['T'])
    pack.mesh('clods', clods, [v, v, np.zeros(len(v))])
    for o in stand:
        o.hide_render = True
    we = settle('weeds', P(weeds))
    v = calm(bake(we, 96), weeds['T'])
    pack.mesh('weeds', weeds, [v, v, np.zeros(len(v))])
    we.hide_render = cl.hide_render = True
    one_ = np.ones(len(loose['P'])) * 0.8
    pack.mesh('clod', loose, [one_, one_, one_ * 0])
    # the crops: one stretch of bed between its neighbours
    for name, a in beds.items():
        L = 0.4 if name.startswith('mid') else LOOP
        sh = dict(a, P=a['P'] + [0, -0.36, 0])
        objs = [settle('n', dict(P(sh), P=sh['P'] + [d * L, 0, 0])) for d in (-1, 1)]
        me = settle(name, P(sh))
        v = calm(bake(me, 96), a['T'])
        pack.mesh(name, a, [v, v, np.zeros(len(v))])
        for o in (*objs, me):
            o.hide_render = True
    # far ground: darker where the plants stand
    q = np.abs(-far['P'][:, 1])
    k = np.round((q - 0.36) / PITCH)
    d = np.abs(q - 0.36 - k * PITCH)
    v = np.where(d < 0.16, 0.42, 0.72)
    pack.mesh('far', far, [v, v, np.zeros(len(v))])
    pack.head['loop'], pack.head['pitch'], pack.head['raise'], pack.head['rows'] = LOOP, PITCH, RAISE, list(ROWS)
    pack.write(os.path.join(out, 'field.bin'))


if __name__ == '__main__':
    {'soil': soil, 'sky': sky, 'rover': rover, 'ground': ground}[sys.argv[2]](sys.argv[1])
