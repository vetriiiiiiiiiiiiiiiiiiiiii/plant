"""The two real products, modelled from the client's pictures. Metres, front is -Y.

C03  three positions. Sizes printed on the client's drawing: base 120 mm wide and 106 mm
     high, light 120 mm wide, 319.3 mm from the base to the light at full height.
C08  eight positions. No drawing yet: the proportions were worked out by matching a camera
     to two of the pictures (about 344 x 124 mm). Replace them when a drawing arrives.
"""
import math
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F401,F403

SEG = 96
DETAIL, ROUND = [1.0], [6]           # the site uses fewer corners than the pictures do
TOP3, RISE = 0.106, 0.3193            # top of the C03 base; from there to the light at full height
POLE3 = 0.078                         # the pole stands behind the C03 body
L8, D8, TOP8, POLE8 = 0.344, 0.124, 0.0935, 0.0500
LAMP8 = (0.349, 0.076, 0.026)         # length, depth, width of the ring
R_BASKET = 0.0192
SPOTS3 = [(0.0, -0.0300, 0.0), (0.0262, 0.0152, 120.0), (-0.0262, 0.0152, -120.0)]   # x, y, turn of the tab
SPOTS8 = [(x, -0.0262, 0.0) for x in (-0.119, -0.0595, 0.0, 0.0595)] + [(x, 0.0240, 0.0) for x in (-0.1035, -0.0345, 0.0345, 0.1035)]
GAUGE3, GAUGE8 = (0.0, 0.0440), (0.1460, 0.0010)
CUP8 = (0.119, -0.0262)
# the four tubes: radius, and how far each one reaches above the base when the light is fully up
TUBES = [(0.01050, 0.0557), (0.00985, 0.1480), (0.00890, 0.2390), (0.00785, 0.3118)]


def rounded(points, n=None):
    """A line through corner points (r, z, radius): every corner becomes a small arc."""
    n = n or ROUND[0]
    P = [np.array(p[:2], float) for p in points]
    out = []
    for i, p in enumerate(P):
        rad = points[i][2] if len(points[i]) > 2 else 0
        if not rad or i in (0, len(P) - 1):
            out.append(tuple(p))
            continue
        a, b = P[i - 1] - p, P[i + 1] - p
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        a, b = a / la, b / lb
        half = math.acos(float(np.clip(a @ b, -1, 1))) / 2
        t = min(rad / math.tan(half), la * 0.49, lb * 0.49)
        r = t * math.tan(half)
        c = p + (a + b) / np.linalg.norm(a + b) * (r / math.sin(half))
        s, e = p + a * t - c, p + b * t - c
        a0 = math.atan2(s[1], s[0])
        d = (math.atan2(e[1], e[0]) - a0 + math.pi) % (2 * math.pi) - math.pi
        out += [tuple(c + r * np.array([math.cos(a0 + d * k / n), math.sin(a0 + d * k / n)])) for k in range(n + 1)]
    return out


def turn(name, pts, mat, parent=None, seg=None, caps=True, angle=40):
    """Revolve a (radius, height, rounding) line. A line that ends lower or further out than it began is drawn the other way round, so the outside is outside."""
    prof = rounded(pts)
    if name in INSIDE_OUT:
        prof = prof[::-1]
    o = (solid_lathe if caps else lathe)(name, prof, 2.0, max(8, int((seg or SEG) * DETAIL[0])), mat, parent, **({} if caps else {'closed': False}))
    return smooth_by_angle(o, angle)


# drawn from the top down or from the middle outwards
INSIDE_OUT = ('foot', 'gauge-foot', 'hole', 'ring', 'pole-foot', 'pin1', 'pin2', 'pin3')


def stadium(L, D, z, n=20):
    r = D / 2
    pts = []
    for sx in (1, -1):
        for i in range(n + 1):
            a = -math.pi / 2 + math.pi * i / n
            pts.append((sx * (L / 2 - r + r * math.cos(a)), sx * r * math.sin(a), z))
    return pts


def sweep(name, pts, L, D, mat, parent=None, caps=(True, True), n=20, angle=40):
    n = max(8, int(n * (0.4 + 0.6 * DETAIL[0])))
    """Like `turn`, around a long rounded body: the first number is how far in from the outline."""
    prof = rounded(pts)
    loops = [stadium(L - 2 * i, D - 2 * i, z, n) for i, z in prof]
    m = len(loops[0])
    V = [p for lp in loops for p in lp]
    F = [(k * m + j, k * m + (j + 1) % m, (k + 1) * m + (j + 1) % m, (k + 1) * m + j) for k in range(len(loops) - 1) for j in range(m)]
    if caps[0]:
        F.append(tuple(range(m))[::-1])
    if caps[1]:
        F.append(tuple((len(loops) - 1) * m + j for j in range(m)))
    o = mesh_obj(name, V, F, mat, True, parent)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return smooth_by_angle(o, angle)


def slab(name, w, d, z0, z1, r, mat, parent=None, loc=(0, 0), edge=0.0022, seg=8, fine=3):
    seg, fine = max(3, int(seg * (0.3 + 0.7 * DETAIL[0]))), max(2, int(fine * (0.3 + 0.7 * DETAIL[0])))
    """Upright block with a rounded footprint and soft upper edges."""
    def ring(i, z):
        out = []
        R = max(0.0004, r - i)
        for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
            for k in range(seg + 1):
                a = math.radians(a0 + 90 * k / seg)
                out.append((cx + R * math.cos(a) + loc[0], cy + R * math.sin(a) + loc[1], z))
        return out
    loops = [ring(0, z0), ring(0, z1 - edge)] + [ring(edge * (1 - math.cos(k / fine * math.pi / 2)), z1 - edge + edge * math.sin(k / fine * math.pi / 2)) for k in range(1, fine + 1)]
    m = len(loops[0])
    V = [p for lp in loops for p in lp]
    F = [(k * m + j, k * m + (j + 1) % m, (k + 1) * m + (j + 1) % m, (k + 1) * m + j) for k in range(len(loops) - 1) for j in range(m)] + [tuple(range(m))[::-1], tuple((len(loops) - 1) * m + j for j in range(m))]
    o = mesh_obj(name, V, F, mat, True, parent)
    return smooth_by_angle(o, 40)


# ------------------------------------------------ colours of the parts
def mats():
    get = bpy.data.materials.get
    if get('white'):
        return get
    N = Nodes('white')
    P = (N.n('ShaderNodeTexCoord'), 'Object')
    g = noise(N, P, 1900, 2, 0.6)
    b = N.n('ShaderNodeBump', {'Strength': 0.10, 'Distance': 0.0002, 'Height': (g, 0)})
    N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(0.80, 0.80, 0.79), 'Roughness': 0.40, 'Specular IOR Level': 0.45, 'Normal': (b, 0)}))
    flat('grey', rgb(0.36, 0.37, 0.38), 0.46)
    flat('jet', rgb(0.022, 0.022, 0.023), 0.36)
    flat('black', rgb(0.012, 0.012, 0.012), 0.45)
    flat('print', rgb(0.10, 0.11, 0.12), 0.5)
    flat('red', rgb(0.62, 0.020, 0.018), 0.35)
    N = Nodes('steel')
    N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(0.72, 0.72, 0.73), 'Metallic': 1.0, 'Roughness': 0.24, 'Anisotropic': 0.55}))
    # thin clear plastic: what is behind it shows straight through, edges and glints appear
    N = Nodes('clear')
    fr = N.n('ShaderNodeLayerWeight', {'Blend': 0.32})
    tr = N.n('ShaderNodeBsdfTransparent', {'Color': rgb(0.965, 0.975, 0.975)})
    gl = N.n('ShaderNodeBsdfGlossy', {'Color': rgb(0.95, 0.97, 1.0), 'Roughness': 0.05})
    mx = N.n('ShaderNodeMixShader', {0: (fr, 'Fresnel')})
    N.t.links.new(tr.outputs[0], mx.inputs[1])
    N.t.links.new(gl.outputs[0], mx.inputs[2])
    N.surface(mx)
    N = Nodes('panel')
    e = N.n('ShaderNodeEmission', {'Color': rgb(1.0, 0.95, 0.88), 'Strength': 0.0})
    d = N.n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(0.72, 0.75, 0.78), 'Roughness': 0.35})
    a = N.n('ShaderNodeAddShader')
    N.t.links.new(e.outputs[0], a.inputs[0])
    N.t.links.new(d.outputs[0], a.inputs[1])
    N.surface(a)
    return get


def light_up(strength):
    for n in bpy.data.materials['panel'].node_tree.nodes:
        if n.type == 'EMISSION':
            n.inputs['Strength'].default_value = strength


# ------------------------------------------------ parts both products share
def basket(parent, loc, tab=0.0, m=None, name='basket'):
    """The ring that hangs in the lid, with its pull tab. `tab` is where the tab points, 0 = front."""
    m = m or mats()
    g = empty(name, loc, parent)
    g.rotation_euler.z = math.radians(tab)
    R = R_BASKET
    turn('ring', [(0.0112, -0.0400), (0.0139, 0.0030), (0.0139, 0.0064, 0.0004), (0.0168, 0.0064, 0.0008), (0.0170, 0.0036, 0.0006), (R, 0.0034, 0.0009), (R, 0.0002)], m('white'), g, 48, caps=False)
    # the tab: a band that leaves the ring, bows outwards and lifts in the middle for a fingertip
    n = 17 if DETAIL[0] > 0.8 else 11
    V, F = [], []
    for i in range(n):
        t = i / (n - 1)
        a = math.radians(-90 + (t * 2 - 1) * 46)
        s = math.sin(math.pi * t)
        r0 = 0.0186 + 0.0088 * s ** 0.62
        w = 0.0014 + 0.0030 * s ** 0.5
        z = 0.0018 + 0.0052 * s ** 1.5 + 0.0009 * math.cos(6 * math.pi * t) * s
        for dr, dz in ((0, 0), (w, 0.0010 * s), (w, 0.0010 * s + 0.0013), (0, 0.0013)):
            V.append(((r0 + dr) * math.cos(a), (r0 + dr) * math.sin(a), z + dz))
    for i in range(n - 1):
        F += [(4 * i + k, 4 * i + (k + 1) % 4, 4 * i + 4 + (k + 1) % 4, 4 * i + 4 + k) for k in range(4)]
    F += [(0, 3, 2, 1), (4 * n - 4, 4 * n - 3, 4 * n - 2, 4 * n - 1)]
    o = mesh_obj('tab', V, F, m('white'), True, g)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    smooth_by_angle(o, 50)
    return g


def dome(parent, loc, m=None):
    m = m or mats()
    g = empty('dome', loc, parent)
    turn('dome-skin', [(0.0163, 0.0062), (0.0163, 0.0082, 0.0006), (0.0148, 0.0088, 0.0008), (0.0093, 0.0305, 0.0034), (0.0, 0.0312)], m('clear'), g, 40, caps=False, angle=60)
    return g


def gauge(parent, loc, z, level=0.62, m=None):
    """Clear tube with the red mark that rises and falls with the water."""
    m = m or mats()
    g = empty('gauge', (loc[0], loc[1], z), parent)
    turn('gauge-foot', [(0.0050, 0.0036), (0.0078, 0.0036, 0.0009), (0.0086, 0.0002)], m('white'), g, 32, caps=False)
    tube = [(0.0050, 0.0)] + [(0.0050, 0.0320)] + [(0.0050 * math.cos(a), 0.0320 + 0.0050 * math.sin(a)) for a in np.linspace(0.25, math.pi / 2, 7)]
    o = lathe('gauge-skin', tube, 2.0, 28, m('clear'), g, closed=False)
    smooth_by_angle(o, 70)
    f = turn('float', [(0.0, -0.0240), (0.0012, -0.0238), (0.0012, 0.0200), (0.0, 0.0202)], m('red'), g, 10, caps=False)
    f.location.z = -0.010 + 0.022 * level
    return g


def pole(parent, y, z0, up=1.0, m=None, rings=False, base=0.0):
    """Four tubes that slide into each other. `up` 0..1. Returns how far the light stands above z0."""
    m = m or mats()
    low = 0.0557 + 0.030
    reach = [TUBES[0][1]] + [TUBES[0][1] + (t[1] - TUBES[0][1]) * up + 0.004 * i * (1 - up) for i, t in enumerate(TUBES)][1:]
    for i, (r, _) in enumerate(TUBES):
        bottom = base if i == 0 else z0 + reach[i] - (TUBES[i][1] - TUBES[i - 1][1]) - 0.006
        o = turn(f'tube{i + 1}', [(r, bottom), (r, z0 + reach[i] - 0.0016), (r + 0.00035, z0 + reach[i] - 0.0014, 0.0002), (r + 0.00035, z0 + reach[i], 0.0002), (r - 0.0006, z0 + reach[i] + 0.0002)], m('steel'), parent, 36, caps=False)
        o.location.y = y
        if i in ((0, 1, 2) if rings else (2,)):
            h = turn(f'pin{i + 1}', [(0.0, 0.0006), (0.0013, 0.0005), (0.0013, -0.0004)], m('black'), parent, 12, caps=False)
            h.rotation_euler.x = math.radians(90)
            h.location = (0, y - r - 0.0001, z0 + reach[i] - 0.0070)
        if rings and i < 3:
            k = turn(f'joint{i + 1}', [(r + 0.0002, z0 + reach[i] - 0.0016), (r + 0.0007, z0 + reach[i] - 0.0014), (r + 0.0007, z0 + reach[i] + 0.0002), (r - 0.0006, z0 + reach[i] + 0.0003)], m('black'), parent, 36, caps=False)
            k.location.y = y
    del low
    return reach[3] + (RISE - TUBES[3][1])


def icon(parent, y, z, mat, s=1.0):
    """The power sign on the arm."""
    V, F = [], []
    n = 22 if DETAIL[0] > 0.8 else 14
    for i in range(n + 1):
        a = math.radians(90 + 32 + (360 - 64) * i / n)
        for r in (0.0027 * s, 0.0033 * s):
            V.append((r * math.cos(a), y + r * math.sin(a), z))
    F += [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
    k = len(V)
    V += [(x * 0.0003 * s, y + v * s, z) for x, v in ((-1, 0.0004), (1, 0.0004), (1, 0.0036), (-1, 0.0036))]
    F.append((k, k + 1, k + 2, k + 3))
    return mesh_obj('icon', V, F, mat, False, parent)


# ------------------------------------------------ C03
def c03(up=1.0, level=0.62, domes=True, baskets=True, parent=None):
    m = mats()
    root = parent or empty('c03')
    base = empty('base', parent=root)
    arc = [(0.0375 + 0.0190 * math.sin(a), 0.0325 - 0.0278 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 12 if DETAIL[0] > 0.8 else 8)]
    o = solid_lathe('body', [(0.0002, 0.0047)] + arc + [(0.0597, 0.1008), (0.0590, 0.1012)], 2.0, int(SEG * (0.3 + 0.7 * DETAIL[0])), m('white'), base)
    smooth_by_angle(o, 40)
    turn('lid', [(0.0594, 0.1004), (0.0601, 0.1010, 0.0004), (0.0601, 0.1046, 0.0014), (0.0560, 0.1060, 0.0010), (0.0545, 0.1046, 0.0008), (0.0002, 0.1046)], m('grey'), base, caps=False)
    # the lip over the front edge
    nx, nz, V, F = 24 if DETAIL[0] > 0.8 else 18, 9, [], []
    for j in range(nz + 1):
        q = j / nz
        z = 0.1012 - 0.0176 * q
        w = math.radians(32.5 - 7.2 * q)
        if q > 0.68:
            w -= math.radians(5.5) * (1 - math.sqrt(max(0.0, 1 - ((q - 0.68) / 0.32) ** 2)))
        R = 0.0604 - 0.0007 * q
        for i in range(nx + 1):
            a = -math.pi / 2 + w * (i / nx * 2 - 1)
            V.append((R * math.cos(a), R * math.sin(a), z))
    F += [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    lp = mesh_obj('lip', V, F, m('grey'), True, base)
    s = lp.modifiers.new('s', 'SOLIDIFY')
    s.thickness, s.offset = 0.0016, -1
    smooth_by_angle(lp, 40)
    for sx in (-1, 1):
        f = turn('foot', [(0.0040, 0.0230), (0.0052, 0.0170, 0.004), (0.0083, 0.0040, 0.003), (0.0080, 0.0, 0.0006), (0.0, 0.0)], m('white'), base, 28, caps=False)
        f.location = (sx * 0.0405, -0.0262, 0)
    slab('house', 0.0400, 0.0380, 0.0006, 0.0810, 0.0130, m('white'), base, (0, POLE3), edge=0.0018)
    slab('web', 0.0250, 0.0220, 0.0030, 0.0800, 0.0020, m('white'), base, (0, 0.0560), edge=0.0010)
    for (x, y), r in (((0.0350, -0.0225), 0.0068), ((0.0, 0.0), 0.0019)):
        h = turn('hole', [(0.0, 0.10465), (r - 0.0004, 0.10465), (r, 0.10485), (r + 0.0006, 0.10475)], m('black'), base, 24, caps=False)
        h.location.x, h.location.y = x, y
    if baskets:
        for x, y, t in SPOTS3:
            basket(root, (x, y, 0.1046), t, m)
    if domes:
        for x, y, _ in SPOTS3:
            dome(root, (x, y, 0.1046), m)
    gauge(root, GAUGE3, 0.1046, level, m)
    h = pole(root, POLE3, TOP3, up, m, base=0.079)
    head = empty('head', (0, 0, TOP3 + h), root)
    turn('cap3', [(0.0560, 0.0010), (0.0575, 0.0, 0.0004), (0.0600, 0.0, 0.0008), (0.0600, 0.0062, 0.0012), (0.0545, 0.0115, 0.010), (0.0518, 0.0185, 0.004), (0.0505, 0.0218, 0.0022), (0.0300, 0.0243, 0.02), (0.0002, 0.0250)], m('white'), head, caps=False)
    turn('panel3', [(0.0566, 0.0008), (0.0002, 0.0008)], m('panel'), head, caps=False)
    for a in (30, 150, 270):
        k = turn('screw', [(0.0, -0.0016), (0.0019, -0.0014, 0.0004), (0.0022, 0.0010)], m('black'), head, 14, caps=False)
        k.location = (0.0470 * math.cos(math.radians(a)), 0.0470 * math.sin(math.radians(a)), 0)
    slab('arm3', 0.0280, 0.0560, 0.0035, 0.0225, 0.0135, m('white'), head, (0, POLE3 - 0.0135), edge=0.0024)
    c = turn('collar', [(0.0092, -0.0078), (0.0100, -0.0076, 0.0005), (0.0104, 0.0040)], m('grey'), head, 32, caps=False)
    c.location.y = POLE3
    icon(head, POLE3, 0.02262, m('print'))
    return root


# ------------------------------------------------ C08
def c08(up=1.0, level=0.62, domes=True, baskets=True, black=False, parent=None):
    m = mats()
    shell = m('jet') if black else m('white')
    root = parent or empty('c08')
    base = empty('base', parent=root)
    sweep('body', [(0.0260, 0.0, 0.0), (0.0145, 0.0002, 0.012), (0.0098, 0.0120, 0.012), (0.0062, 0.0700, 0.05), (0.0050, 0.0800, 0.02), (0.0004, 0.0886, 0.0006), (0.0010, 0.0890)], L8, D8, shell, base, (True, False))
    sweep('rim', [(0.0010, 0.0880), (0.0000, 0.0890, 0.0006), (0.0008, 0.0915, 0.0012), (0.0062, 0.0935, 0.002), (0.0085, 0.0918, 0.0012), (0.0090, 0.0918)], L8, D8, m('jet') if black else m('grey'), base, (False, False))
    sweep('plate', [(0.0088, 0.0915), (0.0088, 0.0918, 0.0002), (0.0300, 0.0918)], L8, D8, m('grey'), base, (False, True))
    for x in (-0.0893, -0.0298, 0.0298, 0.0893):
        h = turn('hole', [(0.0, 0.0922), (0.0018, 0.0922), (0.0023, 0.0923)], m('black'), base, 14, caps=False)
        h.location.x, h.location.y = x, -0.0262
    for x in (-0.138, -0.069, 0.0, 0.069):
        h = turn('hole', [(0.0, 0.0922), (0.0018, 0.0922), (0.0023, 0.0923)], m('black'), base, 14, caps=False)
        h.location.x, h.location.y = x, 0.0240
    cup = empty('cup', (*CUP8, 0.0918), base)
    turn('cup-skin', [(0.0002, 0.0008), (0.0140, 0.0008, 0.001), (0.0146, 0.0, 0.0006), (0.0194, 0.0268, 0.0004), (0.0182, 0.0268, 0.0004), (0.0136, 0.0030, 0.001), (0.0002, 0.0024)], m('white'), cup, 48, caps=False)
    slab('cup-lip', 0.0120, 0.0080, 0.0215, 0.0232, 0.0030, m('white'), cup, (0, -0.0205), edge=0.0006, seg=4, fine=2)
    z = 0.0918
    if baskets:
        for x, y, t in SPOTS8:
            basket(root, (x, y, z), t, m)
    if domes:
        for x, y, _ in SPOTS8:
            dome(root, (x, y, z), m)
    gauge(root, GAUGE8, z, level, m)
    h = pole(root, POLE8, TOP8, up, m, rings=black, base=0.0900)
    k = turn('pole-foot', [(0.0106, 0.0950), (0.0132, 0.0944, 0.0008), (0.0142, 0.0915)], m('grey'), base, 36, caps=False)
    k.location.y = POLE8
    head = empty('head', (0, 0, TOP8 + h), root)
    L, D, w = LAMP8
    # a ring with an open middle: once round the outside, over the top, down inside
    prof = rounded([(0.0022, 0.0004), (0.0, 0.0010, 0.0006), (0.0, 0.0110, 0.006), (0.0052, 0.0198, 0.008), (w / 2, 0.0208, 0.02), (w - 0.0052, 0.0198, 0.008), (w, 0.0110, 0.006), (w, 0.0010, 0.0006), (w - 0.0022, 0.0004)])
    loops = [stadium(L - 2 * i, D - 2 * i, zz, 22) for i, zz in prof]
    n = len(loops[0])
    V = [p for lp in loops for p in lp]
    F = [(a * n + j, a * n + (j + 1) % n, (a + 1) * n + (j + 1) % n, (a + 1) * n + j) for a in range(len(loops) - 1) for j in range(n)]
    smooth_by_angle(mesh_obj('cap8', V, F, shell, True, head), 40)
    ring = [stadium(L - 2 * i, D - 2 * i, 0.0014, 22) for i in (0.0020, w - 0.0020)]
    mesh_obj('panel8', ring[0] + ring[1], [(j, n + j, n + (j + 1) % n, (j + 1) % n) for j in range(n)], m('panel'), True, head)
    for x, y in ((-0.160, 0.0), (0.160, 0.0), (0.0, -D / 2 + w / 2), (-0.05, D / 2 - w / 2), (0.05, D / 2 - w / 2)):
        s = turn('screw', [(0.0, -0.0016), (0.0019, -0.0014, 0.0004), (0.0022, 0.0014)], m('black'), head, 14, caps=False)
        s.location = (x, y, 0)
    slab('arm8', 0.0380, 0.0400, 0.0030, 0.0212, 0.0185, shell, head, (0, POLE8 - 0.0010), edge=0.0030)
    c = turn('collar', [(0.0092, -0.0070), (0.0118, -0.0068, 0.0005), (0.0124, 0.0040)], m('black'), head, 32, caps=False)
    c.location.y = POLE8
    icon(head, POLE8, 0.02132, m('print') if not black else m('grey'), 1.15)
    return root
