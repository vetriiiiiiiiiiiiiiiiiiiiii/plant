"""Rooms around the product: the view from a Muscat window, an office, a home."""
import math
import os
import numpy as np
from kit import *  # noqa: F401,F403
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('MT_CACHE', os.path.join(HERE, '.cache'))
os.makedirs(CACHE, exist_ok=True)


# ---------------------------------------------------------------- landscape
def fft_noise(n, m, beta, seed, sx=1.0, sy=1.0):
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.normal(size=(n, m)))
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n * sy, np.fft.fftfreq(m) * m * sx, indexing='ij')
    k = np.hypot(fx, fy)
    k[0, 0] = 1
    f *= k ** (-beta / 2)
    f[0, 0] = 0
    a = np.real(np.fft.ifft2(f))
    return (a - a.min()) / (a.max() - a.min())


def ridges(name, x0, x1, y0, y1, nx, ny, height, seed, mat, base=0.0, sharp=1.7, envelope=None):
    a = fft_noise(ny, nx, 3.6, seed)
    b = fft_noise(ny, nx, 2.5, seed + 1)
    r = (1 - np.abs(2 * a - 1)) ** sharp
    h = 0.78 * r + 0.22 * (1 - np.abs(2 * b - 1)) * r
    y = np.linspace(0, 1, ny)
    rise = np.clip(y / 0.55, 0, 1) ** 1.2
    h = h * rise[:, None]
    if envelope is not None:
        h = h * envelope(np.linspace(0, 1, nx))[None, :]
    X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny))
    V = np.stack([X, Y, base + h * height], -1).reshape(-1, 3)
    i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel()
    F = np.stack([i, i + 1, i + nx + 1, i + nx], 1)
    return mesh_obj(name, V, F, mat, True)


def hazy(name, build, haze=(0.80, 0.80, 0.77), dist=5200.0, strength=1.0):
    """Wrap a surface in distance haze, which is what makes a mountain look far."""
    N = Nodes(name)
    p = build(N)
    cd = N.n('ShaderNodeCameraData')
    f = math_(N, 'SUBTRACT', 1.0, math_(N, 'EXPONENT', math_(N, 'DIVIDE', (cd, 'View Distance'), -dist)))
    e = N.n('ShaderNodeEmission', {'Color': (*haze, 1), 'Strength': strength})
    return N.surface(N.n('ShaderNodeMixShader', {0: f, 1: (p, 0), 2: (e, 0)}))


def render_view(path, w=2000, h=1000, samples=48):
    """Dark, dry ridges behind low white houses, in morning haze."""
    sc = reset()
    haze = (0.86, 0.83, 0.77)

    def rock(N):
        co = N.n('ShaderNodeTexCoord')
        n1 = noise(N, (co, 'Object'), 0.010, 8, 0.65)
        geo = N.n('ShaderNodeNewGeometry')
        sep = N.n('ShaderNodeSeparateXYZ', {0: (geo, 'Normal')})
        c = ramp(N, (n1, 0), [(0.3, (0.050, 0.041, 0.034)), (0.55, (0.105, 0.085, 0.068)), (0.8, (0.175, 0.142, 0.112))])
        c = mix(N, math_(N, 'MULTIPLY', (sep, 'Z'), 0.35), (c, 0), (0.26, 0.22, 0.175, 1))
        n2 = noise(N, (co, 'Object'), 0.06, 8, 0.7)
        b = N.n('ShaderNodeBump', {'Strength': 0.9, 'Distance': 22.0, 'Height': (n2, 0)})
        return N.n('ShaderNodeBsdfDiffuse', {'Color': c, 'Normal': (b, 0)})

    m = hazy("rock", rock, haze, 12500, 0.95)
    ridges('near', -1500, 1500, 1150, 2300, 520, 220, 300, 11, m, envelope=lambda x: 0.62 + 0.5 * np.sin(x * 5.2 + 0.6) ** 2)
    ridges('mid', -3200, 3200, 2600, 4600, 520, 200, 760, 23, m, envelope=lambda x: 0.70 + 0.35 * np.sin(x * 4.1 + 2.1) ** 2)
    ridges('far', -7500, 7500, 7200, 10500, 520, 160, 2000, 37, m, envelope=lambda x: 0.75 + 0.3 * np.sin(x * 3.2 + 0.8) ** 2)

    def ground(N):
        co = N.n('ShaderNodeTexCoord')
        n1 = noise(N, (co, 'Object'), 0.02, 6, 0.6)
        return N.n('ShaderNodeBsdfDiffuse', {'Color': (ramp(N, (n1, 0), [(0.3, (0.32, 0.27, 0.21)), (0.7, (0.45, 0.39, 0.31))]), 0)})

    mesh_obj('ground', [(-9000, 20, 0), (9000, 20, 0), (9000, 12000, 0), (-9000, 12000, 0)], [(0, 1, 2, 3)], hazy('ground', ground, haze, 5600, 0.92))
    walls = [hazy(f'wall{i}', lambda N, c=c: N.n('ShaderNodeBsdfDiffuse', {'Color': (*c, 1)}), haze, 5600, 0.92) for i, c in enumerate([(0.80, 0.77, 0.71), (0.74, 0.69, 0.60), (0.84, 0.82, 0.78), (0.68, 0.60, 0.49)])]
    glass = hazy('glass', lambda N: N.n('ShaderNodeBsdfDiffuse', {'Color': (0.06, 0.075, 0.08, 1)}), haze, 5600, 0.92)
    tree = hazy('tree', lambda N: N.n('ShaderNodeBsdfDiffuse', {'Color': (0.055, 0.080, 0.032, 1)}), haze, 5600, 0.92)
    rng = np.random.default_rng(5)
    WV, WF, GV, GF, TV, TF = [[] for _ in walls], [[] for _ in walls], [], [], [], []

    def box(V, F, c, s):
        b = len(V)
        for z in (0, 1):
            for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)):
                V.append((c[0] + x * s[0], c[1] + y * s[1], c[2] + z * s[2]))
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            F.append(tuple(b + q for q in f))

    for _ in range(620):
        y = 230 + 900 * rng.random() ** 0.8
        x = rng.uniform(-0.62, 0.62) * y * 1.1
        s = (rng.uniform(11, 24), rng.uniform(11, 20), rng.choice([6.5, 7.2, 9.8, 10.4, 13]))
        k = rng.integers(0, len(walls))
        box(WV[k], WF[k], (x, y, 0), s)
        box(WV[k], WF[k], (x + rng.uniform(-3, 3), y, s[2]), (s[0] * 0.35, s[1] * 0.4, 2.8))
        floors = int(s[2] // 3.2)
        for fl in range(floors):
            nw = int(s[0] // 4)
            for q in range(nw):
                if rng.random() < 0.8:
                    box(GV, GF, (x - s[0] / 2 + (q + 0.5) * s[0] / nw, y - s[1] / 2 - 0.05, 1.0 + fl * 3.2), (1.3, 0.2, 1.6))
        if rng.random() < 0.55:
            tx, r = x + rng.uniform(-18, 18), rng.uniform(2.2, 4.6)
            for _k in range(7):
                a, e, rr = rng.uniform(0, 6.28), rng.uniform(-0.4, 0.8), r * rng.uniform(0.5, 0.8)
                cx, cyy, cz = tx + math.cos(a) * r * 0.6, y - 9 + math.sin(a) * r * 0.6, 3.2 + e * r * 0.5
                b = len(TV)
                for lat in range(6):
                    for lon in range(8):
                        p, t = math.pi * lat / 5, 2 * math.pi * lon / 8
                        TV.append((cx + rr * math.sin(p) * math.cos(t), cyy + rr * math.sin(p) * math.sin(t), cz + rr * math.cos(p) * 0.8))
                for lat in range(5):
                    for lon in range(8):
                        i0, i1 = b + lat * 8 + lon, b + lat * 8 + (lon + 1) % 8
                        TF.append((i0, i1, i1 + 8, i0 + 8))
    for k, mm in enumerate(walls):
        mesh_obj(f'houses{k}', WV[k], WF[k], mm, False)
    mesh_obj('windows', GV, GF, glass, False)
    mesh_obj('trees', TV, TF, tree, True)
    # sky: pale at the ridge line, soft blue above
    w_ = world((1, 1, 1), 1.0)
    t = w_.node_tree
    co, sep, rp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB')
    t.links.new(co.outputs['Generated'], sep.inputs[0])
    t.links.new(sep.outputs['Z'], rp.inputs[0])
    t.links.new(rp.outputs[0], t.nodes['Background'].inputs['Color'])
    e = rp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (0.90, 0.86, 0.79, 1)
    e[1].position, e[1].color = 0.42, (0.43, 0.58, 0.74, 1)
    m2 = e.new(0.13)
    m2.color = (0.78, 0.81, 0.80, 1)
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle, sun.color = 4.6, 0.01, (1.0, 0.90, 0.76)
    so = link(bpy.data.objects.new('sun', sun))
    so.rotation_euler = (math.radians(58), 0, math.radians(-68))
    camera((0, 0, 58), (0, 1000, 118), lens=40, fstop=None, shift=(0, (h / w - 0.5) / 2))
    sc.camera.data.clip_end = 30000
    render(path, w, h, samples)


# ---------------------------------------------------------------- shared parts
def plaster(name, a, b, bump=0.25):
    """Limewash: broad, cloudy brush marks and a dry surface."""
    N = Nodes(name)
    co = N.n('ShaderNodeTexCoord')
    mp = N.n('ShaderNodeMapping', {'Vector': (co, 'Object'), 'Scale': (1.0, 1.0, 1.35)})
    n1 = noise(N, (mp, 0), 1.6, 9, 0.62, 0.9)
    n2 = noise(N, (mp, 0), 7.5, 7, 0.6, 0.6)
    n3 = noise(N, (co, 'Object'), 150, 5, 0.6)
    f = math_(N, 'ADD', math_(N, 'MULTIPLY', (n1, 0), 0.65), math_(N, 'MULTIPLY', (n2, 0), 0.35))
    c = ramp(N, f, [(0.36, a), (0.64, b)])
    h = math_(N, 'ADD', math_(N, 'MULTIPLY', (n2, 0), 0.7), math_(N, 'MULTIPLY', (n3, 0), 0.3))
    bp = N.n('ShaderNodeBump', {'Strength': bump, 'Distance': 0.004, 'Height': h})
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': (c, 0), 'Roughness': 0.93, 'Specular IOR Level': 0.2, 'Normal': (bp, 0)}))


def wood(name, dark, light, axis='X', scale=1.0, rough=0.42):
    N = Nodes(name)
    co = N.n('ShaderNodeTexCoord')
    st = {'X': (1.6, 26.0, 26.0), 'Y': (26.0, 1.6, 26.0), 'Z': (26.0, 26.0, 1.6)}[axis]
    mp = N.n('ShaderNodeMapping', {'Vector': (co, 'Object'), 'Scale': tuple(s * scale for s in st)})
    n1 = noise(N, (mp, 0), 1.0, 6, 0.6, 0.8)
    mp2 = N.n('ShaderNodeMapping', {'Vector': (co, 'Object'), 'Scale': tuple(s * scale * 7 for s in st)})
    n2 = noise(N, (mp2, 0), 1.0, 4, 0.7)
    f = math_(N, 'ADD', math_(N, 'MULTIPLY', (n1, 0), 0.7), math_(N, 'MULTIPLY', (n2, 0), 0.3))
    c = ramp(N, f, [(0.34, dark), (0.66, light)])
    bp = N.n('ShaderNodeBump', {'Strength': 0.12, 'Distance': 0.0006, 'Height': f})
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': (c, 0), 'Roughness': rough, 'Normal': (bp, 0)}))


def cup(loc, r=0.0315, h=0.050, coffee=True, parent=None):
    """A plain, handle-less coffee cup. It is here for scale."""
    prof = [(0.0155, 0.0), (0.0185, 0.0), (0.0190, 0.0016), (0.0165, 0.0040), (0.0205, 0.0100), (0.0262, 0.0230), (0.0298, 0.0380), (r, h - 0.0008), (r - 0.0006, h), (r - 0.0014, h - 0.0006), (0.0278, 0.0372), (0.0243, 0.0232), (0.0180, 0.0110), (0.0002, 0.0085), (0.0002, 0.0030)]
    root = empty('cup', loc, parent)
    m = flat('porcelain', rgb(0.76, 0.75, 0.71), 0.22, coat=0.5)
    c = lathe('cup-body', prof, 2.0, 96, m, root)
    c.modifiers.new('sub', 'SUBSURF').render_levels = 2
    if coffee:
        solid_lathe('coffee', [(0.0002, 0.0295), (0.0266, 0.0295), (0.0268, 0.0300), (0.0002, 0.0300)], 2.0, 64, flat('coffee', rgb(0.185, 0.100, 0.022), 0.05, coat=0.4), root)
    return root


def backdrop(path, y, w, h, z, strength):
    N = Nodes('view')
    co = N.n('ShaderNodeTexCoord')
    im = N.n('ShaderNodeTexImage', {'Vector': (co, 'UV')})
    im.image = bpy.data.images.load(path)
    im.image.colorspace_settings.name = 'sRGB'
    m = N.surface(N.n('ShaderNodeEmission', {'Color': (im, 0), 'Strength': strength}))
    o = mesh_obj('view', [(-w / 2, y, z - h / 2), (w / 2, y, z - h / 2), (w / 2, y, z + h / 2), (-w / 2, y, z + h / 2)], [(0, 1, 2, 3)], m, False)
    uv = o.data.uv_layers.new(name='UVMap')
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    o.visible_diffuse = False
    o.visible_glossy = True
    o.visible_shadow = False
    return o


def wall_with_window(y, x0, x1, z0, z1, wx0, wx1, wz0, wz1, depth, mat, reveal, sun_free=False):
    """A thick wall with a deep opening, as houses in Muscat have."""
    V, F = [], []

    def quad(a, b, c, d):
        n = len(V)
        V.extend([a, b, c, d])
        F.append((n, n + 1, n + 2, n + 3))

    quad((x0, y, z0), (wx0, y, z0), (wx0, y, z1), (x0, y, z1))
    quad((wx1, y, z0), (x1, y, z0), (x1, y, z1), (wx1, y, z1))
    quad((wx0, y, z0), (wx1, y, z0), (wx1, y, wz0), (wx0, y, wz0))
    mesh_obj('wall', V, F, mat, False)
    V, F = [], []
    quad((wx0, y, wz1), (wx1, y, wz1), (wx1, y, z1), (wx0, y, z1))
    head = mesh_obj('wall-head', V, F, mat, False)
    V, F = [], []
    yb = y + depth
    quad((wx0, y, wz0), (wx1, y, wz0), (wx1, yb, wz0), (wx0, yb, wz0))
    quad((wx0, yb, wz1), (wx1, yb, wz1), (wx1, y, wz1), (wx0, y, wz1))
    quad((wx0, yb, wz0), (wx0, yb, wz1), (wx0, y, wz1), (wx0, y, wz0))
    quad((wx1, y, wz0), (wx1, y, wz1), (wx1, yb, wz1), (wx1, yb, wz0))
    rv = mesh_obj('reveal', V, F, reveal, False)
    if sun_free:
        head.visible_shadow = rv.visible_shadow = False


def chair(loc, rot, fabric, leg):
    r = empty('chair', loc)
    r.rotation_euler.z = rot
    rounded_box('seat', (0.60, 0.58, 0.13), 0.055, fabric, (0, 0, 0.40), seg=8, parent=r)
    b = rounded_box('back', (0.62, 0.115, 0.46), 0.055, fabric, (0, 0.27, 0.635), (math.radians(-11), 0, 0), seg=8, parent=r)
    b.name = 'back'
    for sx in (-1, 1):
        rounded_box('arm', (0.075, 0.52, 0.30), 0.034, fabric, (sx * 0.315, 0.02, 0.50), seg=8, parent=r)
        for sy in (-1, 1):
            rounded_box('leg', (0.026, 0.026, 0.35), 0.010, leg, (sx * 0.25, sy * 0.22, 0.175), parent=r)
    return r


def deepen(top, by=0.9):
    """Bring the front edge of a table closer. Its origin stays, so the grain does not move."""
    for v in top.data.vertices:
        if v.co.y < 0:
            v.co.y -= by


# ---------------------------------------------------------------- office
def office(view_strength=1.0, key=1.0, tall=False):
    """Executive desk, one deep window, dark ridges beyond."""
    v = os.path.join(CACHE, 'view.png')
    if not os.path.exists(v):
        raise SystemExit('render the view first: python render_view.py')
    # wide: a low strip window, so the page navigation always sits on plain wall
    top, half = (0.76, 0.66) if tall else (0.60, 0.52)
    world((0.70, 0.78, 0.86), 0.16)
    wallm = plaster('limewash', (0.470, 0.478, 0.440), (0.580, 0.588, 0.548))
    rev = plaster('limewash-light', (0.60, 0.60, 0.56), (0.70, 0.70, 0.66))
    wall_with_window(2.60, -4.0, 4.0, -0.74, 2.3, -half, half, 0.035, top, 0.34, wallm, rev, sun_free=True)
    fr = flat('bronze', rgb(0.040, 0.034, 0.027), 0.42, 0.6)
    mid, hh = (top + 0.035) / 2, top - 0.03
    for x, z, sx, sz in ((0.02 - half, mid, 0.035, hh), (half - 0.02, mid, 0.035, hh), (0.0, 0.052, 2 * half, 0.035), (0.0, top - 0.017, 2 * half, 0.035), (half * 0.356, mid, 0.022, hh)):
        rounded_box('frame', (sx, 0.05, sz), 0.004, fr, (x, 2.84, z))
    backdrop(v, 9.0, 4.97, 4.14, 1.265, 1.75 * view_strength)
    # desk: furniture linoleum with an oak lipping
    lino = flat('lino', rgb(0.036, 0.047, 0.040), 0.50, spec=0.42, bump=0.10, bump_scale=900)
    desk = rounded_box('desk', (3.4, 1.62, 0.030), 0.0012, lino, (0, -0.27, -0.015))
    if tall:
        deepen(desk)
    oak = wood('oak', (0.215, 0.125, 0.060), (0.345, 0.215, 0.115), 'X', 1.0, 0.45)
    rounded_box('lipping', (3.4, 0.020, 0.0304), 0.0014, oak, (0, 0.549, -0.015))
    mesh_obj('floor', [(-4, -3, -0.74), (4, -3, -0.74), (4, 2.6, -0.74), (-4, 2.6, -0.74)], [(0, 1, 2, 3)], flat('floor', rgb(0.36, 0.33, 0.28), 0.35))
    mesh_obj('ceiling', [(-4, -3, 2.3), (4, -3, 2.3), (4, 2.6, 2.3), (-4, 2.6, 2.3)], [(3, 2, 1, 0)], flat('ceil', rgb(0.62, 0.61, 0.57), 0.9))
    for x in (-4, 4):
        mesh_obj('side', [(x, -3, -0.74), (x, 2.6, -0.74), (x, 2.6, 2.3), (x, -3, 2.3)], [(0, 1, 2, 3)], wallm)
    # the client's chair, on the far side of the desk: pale wool, because Arabic and Urdu words stand over it
    chair((0.66, 1.34, -0.80), math.radians(170), flat('wool', rgb(0.345, 0.335, 0.272), 0.9, sheen=0.4, bump=0.35, bump_scale=420), oak)
    # daylight: one window behind, one large window out of frame on the left
    area('win', (0, 2.78, 0.85), (0, 0, 0.25), (1.24, 1.4), 34, (0.93, 0.97, 1.0))
    area('left', (-2.5, -1.05, 1.35), (0.0, 0.0, 0.18), (1.5, 1.7), 118 * key, (1.0, 0.965, 0.915))
    area('bounce', (2.6, -1.6, 1.1), (0, 0, 0.2), (1.8, 1.8), 24, (1.0, 0.95, 0.88))
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle, sun.color = 9.0, math.radians(1.1), (1.0, 0.85, 0.66)
    so = link(bpy.data.objects.new('sun', sun))
    so.rotation_euler = Vector((0.17, -1.0, -0.445)).to_track_quat('-Z', 'Y').to_euler()


# ---------------------------------------------------------------- home
def curtain(x0, x1, y, z0, z1, mat, folds=15, amp=0.045, seed=1):
    rng = np.random.default_rng(seed)
    nx, nz = 420, 12
    xs = np.linspace(0, 1, nx)
    ph = np.cumsum(rng.uniform(0.6, 1.4, nx))
    ph = ph / ph[-1] * folds * 2 * math.pi
    V = []
    for z in np.linspace(0, 1, nz):
        a = amp * (0.75 + 0.25 * z)
        for i, x in enumerate(xs):
            V.append((x0 + (x1 - x0) * x + 0.012 * math.sin(ph[i] * 0.5 + z), y + a * math.sin(ph[i]) + 0.012 * math.sin(ph[i] * 2.3 + z * 2), z0 + (z1 - z0) * z))
    F = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1)]
    return mesh_obj('curtain', V, F, mat, True)


def sheer():
    N = Nodes('sheer')
    d = N.n('ShaderNodeBsdfDiffuse', {'Color': rgb(0.80, 0.77, 0.70)})
    t = N.n('ShaderNodeBsdfTranslucent', {'Color': rgb(0.86, 0.83, 0.75)})
    p = N.n('ShaderNodeBsdfTransparent')
    a = N.n('ShaderNodeMixShader', {0: 0.55, 1: (d, 0), 2: (t, 0)})
    return N.surface(N.n('ShaderNodeMixShader', {0: 0.16, 1: (a, 0), 2: (p, 0)}))


def home(key=1.0, tall=False):
    """The same plant on a console at home. Same camera, warmer room."""
    world((0.90, 0.84, 0.76), 0.22)
    # everything beside the plant stays pale: page text runs over the left side in English, the right side in Arabic
    wallm = plaster('home-wall', (0.610, 0.565, 0.485), (0.715, 0.670, 0.590), 0.15)
    mesh_obj('wall', [(-4.5, 3.0, -0.74), (4.5, 3.0, -0.74), (4.5, 3.0, 2.4), (-4.5, 3.0, 2.4)], [(0, 1, 2, 3)], wallm)
    mesh_obj('floor', [(-4.5, -3, -0.74), (4.5, -3, -0.74), (4.5, 3, -0.74), (-4.5, 3, -0.74)], [(0, 1, 2, 3)], flat('floor', rgb(0.42, 0.33, 0.23), 0.5))
    mesh_obj('ceiling', [(-4.5, -3, 2.4), (4.5, -3, 2.4), (4.5, 3, 2.4), (-4.5, 3, 2.4)], [(3, 2, 1, 0)], flat('ceil', rgb(0.70, 0.67, 0.61), 0.9))
    oak = wood('console', (0.330, 0.215, 0.120), (0.500, 0.355, 0.215), 'X', 0.9, 0.46)
    console = rounded_box('console', (3.6, 2.00, 0.036), 0.0025, oak, (0, -0.46, -0.018))
    if tall:
        deepen(console)
    curtain(-1.30, 0.62, 2.62, -0.74, 2.3, sheer(), 17)
    # low sofa, blurred, tells "living room" at once. Pale, and longer than the picture on the right,
    # so page text on either side meets one calm surface and no dark corner
    sofa = flat('sofa', rgb(0.490, 0.436, 0.350), 0.95, sheen=0.4, bump=0.4, bump_scale=500)
    r = empty('sofa', (0.15, 1.78, -0.74))
    rounded_box('s-seat', (4.00, 0.86, 0.24), 0.07, sofa, (0.825, 0, 0.34), seg=8, parent=r)
    rounded_box('s-back', (4.00, 0.26, 0.56), 0.09, sofa, (0.825, 0.38, 0.62), (math.radians(-8), 0, 0), seg=8, parent=r)
    rounded_box('s-arm', (0.24, 0.90, 0.46), 0.09, sofa, (-1.2, 0.02, 0.42), seg=8, parent=r)
    sand = flat('cushion', rgb(0.570, 0.520, 0.430), 0.95, sheen=0.4, bump=0.4, bump_scale=500)
    rounded_box('c1', (0.46, 0.15, 0.44), 0.07, sand, (-0.52, 0.13, 0.66), (math.radians(-20), 0.10, 0.12), seg=8, parent=r)
    # books and a bowl on the console
    for i, (c, w, d, h) in enumerate(((rgb(0.42, 0.40, 0.34), 0.235, 0.170, 0.024), (rgb(0.105, 0.135, 0.105), 0.215, 0.155, 0.019), (rgb(0.330, 0.190, 0.120), 0.190, 0.140, 0.015))):
        z = (0, 0.024, 0.043)[i]
        rounded_box(f'book{i}', (w, d, h), 0.0016, flat(f'cloth{i}', c, 0.9, bump=0.2, bump_scale=900), (0.415, 0.10, z + h / 2), (0, 0, (0.10, -0.06, 0.16)[i]))
        rounded_box(f'pages{i}', (w - 0.006, d - 0.004, h - 0.006), 0.0008, flat(f'paper{i}', rgb(0.72, 0.68, 0.58), 0.9), (0.415 + 0.004, 0.10 - 0.0035, z + h / 2), (0, 0, (0.10, -0.06, 0.16)[i]))
    area('win', (-0.35, 2.92, 0.85), (-0.3, 0, 0.2), (1.8, 2.2), 78, (1.0, 0.955, 0.88))
    area('left', (-2.5, -1.05, 1.35), (0.0, 0.0, 0.18), (1.5, 1.7), 78 * key, (1.0, 0.945, 0.865))
    area('bounce', (2.6, -1.6, 1.1), (0, 0, 0.2), (1.8, 1.8), 17, (1.0, 0.93, 0.84))
    # the side of the room away from the window, where Arabic and Urdu words stand
    area('wash', (2.0, 0.85, 2.3), (1.55, 2.7, 0.15), (1.8, 0.5), 46, (1.0, 0.95, 0.875))


# ---------------------------------------------------------------- hero cameras
TURN = math.radians(13)


def cam_wide():
    """2.4:1 master with the pot in the middle: crops work left, right and centred."""
    return camera((0, -2.8, 0.43), (0, 0, 0.247), lens=54, fstop=2.7, focus=(0, -0.05, 0.25))


def cam_tall():
    """Portrait master for phones, with calm wall above the plant."""
    return camera((0, -2.8, 0.44), (0, 0, 0.408), lens=54, fstop=2.7, focus=(0, -0.05, 0.25), fit='VERTICAL')


# Portrait master: the phone view plus more wall above it, more desk below the pot
# (the page puts its buttons there) and more room at the sides for short phones.
# Limits are on the picture plane (tangent units), so the page can crop this image
# and the moving frames with one set of numbers.
PORT = {'x0': -0.26, 'x1': 0.26, 'y0': -0.34, 'y1': 0.38}


def cam_port():
    hh = PORT['y1'] - PORT['y0']
    return camera((0, -2.8, 0.44), (0, 0, 0.408), lens=54, fstop=2.7, focus=(0, -0.05, 0.25), fit='VERTICAL', sensor_h=hh * 54, shift=(0, (PORT['y0'] + PORT['y1']) / 2 / hh))


# ---------------------------------------------------------------- the take
def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def window_point(z=0.088, r=POT_R):
    a = -math.pi / 2 + TURN
    return np.array([math.cos(a) * r, math.sin(a) * r, z + 0.003])


def take(t, lift=0.0, tall=False):
    """One continuous move: from the room to the water line. t runs 0..1.

    `lift` (0..1) lets the camera rise a little as the cartridge comes out.
    """
    a = -math.pi / 2 + TURN * 1.35
    if tall:
        p0, q0, l0 = np.array([0, -2.8, 0.44]), np.array([0, 0, 0.408]), 54.0
        p1 = np.array([math.cos(a) * 0.74, math.sin(a) * 0.74, 0.250])
        q1, l1 = window_point(0.112), 54.0
    else:
        p0, q0, l0 = np.array([0, -2.8, 0.43]), np.array([0, 0, 0.247]), 54.0
        p1 = np.array([math.cos(a) * 0.62, math.sin(a) * 0.62, 0.235])
        q1, l1 = window_point(0.100), 54.0
    k = ease(lift)
    p1 = p1 + (np.array([0, -0.10, 0.050]) if tall else np.array([-0.02, -0.300, 0.118])) * k
    q1 = q1 + np.array([0, 0, 0.060 if tall else 0.114]) * k
    e = ease(t)
    # move in even steps of apparent size, so the approach never lurches
    d0, d1 = np.linalg.norm(p0 - q0), np.linalg.norm(p1 - q1)
    d = d0 * (d1 / d0) ** e
    q = q0 + (q1 - q0) * (1 - (1 - e) ** 1.35)
    v0, v1 = (p0 - q0) / d0, (p1 - q1) / d1
    v = v0 + (v1 - v0) * e
    v = v / np.linalg.norm(v)
    p = q + v * d
    f0, f1 = np.array([0, -0.05, 0.25]), window_point(0.11, POT_R + 0.004)
    focus = f0 + (f1 - f0) * min(1, e * 1.6)
    stop = 2.7 + (6.3 - 2.7) * e ** 1.5
    if tall:
        return camera(tuple(p), tuple(q), lens=l0 + (l1 - l0) * e, fstop=stop, focus=tuple(focus), fit='VERTICAL')
    return camera(tuple(p), tuple(q), lens=l0 + (l1 - l0) * e, fstop=stop, focus=tuple(focus))


def set_lift(k):
    """Raise the cartridge the way a hand does: straight up, then towards you."""
    c = bpy.data.objects['cartridge']
    up = 0.150 * ease(k)
    out = ease((k - 0.55) / 0.45)
    c.location = (0, -0.030 * out, up)
    c.rotation_euler = (math.radians(9) * out, 0, 0)
