"""Step pictures for the two printed-style guides. Same rooms, same light as the rest of the range.

  python guides.py <out folder>            all pictures, full size
  python guides.py <out folder> 0.35 24    quick proof: scale and samples
"""
import os
import sys
from products import *  # noqa: F401,F403


def kraft(name='kraft', a=(0.330, 0.225, 0.130), b=(0.400, 0.285, 0.175)):
    N = Nodes(name)
    co = N.n('ShaderNodeTexCoord')
    mp = N.n('ShaderNodeMapping', {'Vector': (co, 'Object'), 'Scale': (1.0, 1.0, 12.0)})
    n1 = noise(N, (mp, 0), 60, 5, 0.65)
    n2 = noise(N, (co, 'Object'), 900, 3, 0.6)
    c = mix(N, (n1, 0), (*a, 1), (*b, 1))
    bump = N.n('ShaderNodeBump', {'Strength': 0.18, 'Distance': 0.0004, 'Height': (n2, 0)})
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': 0.88, 'Normal': (bump, 0)}))


def carton(loc, turn, w=0.250, d=0.250, h=0.300, t=0.004):
    """Open shipping box: four walls, four flaps, a moulded ring that held the pot."""
    root = empty('carton', loc)
    root.rotation_euler.z = turn
    m = kraft()
    rounded_box('floor', (w, d, t), 0.0004, m, (0, 0, t / 2), parent=root)
    for s in (-1, 1):
        rounded_box('side', (t, d, h), 0.0004, m, (s * (w - t) / 2, 0, h / 2), parent=root)
        rounded_box('front', (w - 2 * t, t, h), 0.0004, m, (0, s * (d - t) / 2, h / 2), parent=root)
        for axis, ang in (('x', 128), ('y', 118)):
            hinge = empty('hinge', (s * w / 2, 0, h) if axis == 'x' else (0, s * d / 2, h), root)
            f = 0.112
            if axis == 'x':
                hinge.rotation_euler.y = s * math.radians(ang - 90)
                rounded_box('flap', (t, d - 0.004, f), 0.0004, m, (0, 0, f / 2), parent=hinge)
            else:
                hinge.rotation_euler.x = -s * math.radians(ang - 90)
                rounded_box('flap', (w - 0.004, t, f), 0.0004, m, (0, 0, f / 2), parent=hinge)
    ring = flat('pulp', rgb(0.42, 0.40, 0.35), 0.95, bump=0.8, bump_scale=260)
    lathe('ring', [(0.078, h - 0.062), (0.078, h - 0.034), (0.118, h - 0.030), (0.118, h - 0.062)], 6.0, 96, ring, root)
    ink = bpy.data.materials.get('ink') or flat('ink', rgb(0.030, 0.045, 0.035), 0.8)
    mark_lines(root, 0.062, h * 0.56, -d / 2 - 0.0004, ink, 2.0)
    return root


def t_unbox():
    home()
    p = pot('round', 'lime', 'zz', level=0.0, turn=TURN)
    p.location.x = -0.040
    carton((0.215, 0.250, 0.0), math.radians(-14))
    card((0.150, -0.150, 0.0), math.radians(16))
    camera((0.16, -1.62, 0.520), (0.075, 0.02, 0.172), lens=56, fstop=4.0, focus=(0.0, -0.08, 0.15), fit='VERTICAL')


def t_place():
    home()
    pot('round', 'lime', 'zz', level=0.62, turn=TURN)
    cup((0.205, -0.085, 0))
    camera((-0.42, -2.45, 0.62), (0.03, 0.10, 0.235), lens=50, fstop=2.6, focus=(0, -0.05, 0.2), fit='VERTICAL')


def garden_parts(kinds, level, seed=4, scale=1.0, loc=(0, 0.03), turn=-4):
    """The 12 with a chosen state per position: a crop, 'pod' (just set), 'open' or None (covered)."""
    root = empty('garden12', (loc[0], loc[1], WT + 0.003))
    pts, z = trough(root, 6, 2, 'lime', level, planted=[k not in (None, 'open') for k in kinds])
    bed = Bed(seed)
    for (x, y), k in zip(pts, kinds):
        if k and k not in ('pod', 'open'):
            bed.grow(k, (x, y, z + 0.003), scale * bed.rng.uniform(0.92, 1.08))
        if k == 'pod':
            pod(root, (x, y, z - 0.0425), True, False, 0.3)
        if k is None:
            solid_lathe('cover', [(0.0215, 0.0040), (0.0215, 0.0058), (0.0195, 0.0066), (0.0002, 0.0068)], 2.0, 48, bpy.data.materials.get('cover') or flat('cover', rgb(0.33, 0.34, 0.30), 0.6), root).location = (x, y, z)
    bed.build(root)
    root.rotation_euler.z = math.radians(turn)
    return root, pts, z


def booklet(loc, rot, w=0.105, h=0.148):
    m = flat('booklet', rgb(0.74, 0.72, 0.66), 0.85)
    g = empty('booklet', loc)
    g.rotation_euler.z = rot
    for k in range(3):
        rounded_box('page', (w, h, 0.0007), 0.0, m, (k * 0.0005, -k * 0.0004, 0.0004 + k * 0.0008), parent=g)
    ink = bpy.data.materials.get('ink') or flat('ink', rgb(0.030, 0.045, 0.035), 0.8)
    k = empty('mk', (0, 0.030, 0.0024), g)
    k.rotation_euler.x = math.radians(-90)
    mark_lines(k, 0.034, 0.0, -0.0002, ink, 1.0)
    return g


def bottle(loc):
    glass = flat('hdpe', rgb(0.155, 0.185, 0.145), 0.34, coat=0.25)
    g = empty('bottle', loc)
    solid_lathe('body', [(0.0275, 0.0), (0.0300, 0.0022), (0.0305, 0.006), (0.0305, 0.092), (0.0290, 0.101), (0.0220, 0.112), (0.0150, 0.118), (0.0140, 0.122), (0.0140, 0.130)], 2.0, 128, glass, g)
    lathe('label', [(0.03065, 0.020), (0.03085, 0.0203), (0.03085, 0.0797), (0.03065, 0.080)], 2.0, 128, flat('label', rgb(*PAPER), 0.8), g, closed=False)
    lathe('band', [(0.03090, 0.030), (0.03096, 0.0301), (0.03096, 0.0459), (0.03090, 0.046)], 2.0, 128, flat('band', rgb(*LEMON), 0.8), g, closed=False)
    solid_lathe('cap', [(0.0165, 0.120), (0.0170, 0.1205), (0.0170, 0.1395), (0.0162, 0.1405), (0.0002, 0.1405)], 2.0, 96, flat('cap', rgb(0.045, 0.055, 0.045), 0.5), g)
    return g


def g_unbox():
    kitchen(shelf=False)
    garden_parts([None] * 12, 0.0, loc=(-0.02, 0.150), turn=0)
    for i in range(6):
        pod(empty('row'), (-0.168 + i * 0.050, -0.095 + 0.004 * (i % 2), WT), True, False, i * 0.7)
    bottle((0.170, -0.085, WT))
    booklet((0.075, -0.205, WT), math.radians(-9))
    camera((0.10, -1.02, WT + 0.80), (0.0, 0.015, WT + 0.010), lens=50, fstop=9.0, focus=(0, -0.05, WT), fit='VERTICAL')


def g_setup():
    kitchen(shelf=False)
    garden_parts([None] * 12, 0.0)
    camera((0.60, -1.50, 1.260), (-0.005, 0.02, WT + 0.070), lens=47, fstop=4.5, focus=(0.08, -0.08, WT + 0.08), fit='VERTICAL')


def g_water():
    kitchen(shelf=False)
    root, pts, z = garden_parts([None] * 12, 0.93)
    cap = next(o for o in root.children_recursive if o.name.startswith('t-cap'))
    cap.location.x += 0.090
    cap.location.y += 0.052
    cap.location.z += 0.0145
    cap.rotation_euler = (0, 0, math.radians(24))
    carafe((-0.122, -0.205, WT), 0.40)
    camera((0.17, -1.02, 1.250), (-0.030, -0.06, WT + 0.085), lens=62, fstop=5.0, focus=(0.0, -0.09, WT + 0.10), fit='VERTICAL')


def g_care():
    kitchen(shelf=False)
    root, pts, z = garden_parts(['sprout', 'pod', 'open', None, 'pod', 'sprout', 'sprout', None, None, 'pod', 'sprout', None], 0.80, seed=11)
    x, y = pts[2]
    pod(root, (x, y - 0.0, z + 0.070), True, False, 0.3)
    camera((0.20, -0.92, 1.330), (-0.010, 0.0, WT + 0.110), lens=66, fstop=5.0, focus=(-0.02, -0.05, WT + 0.14), fit='VERTICAL')


def g_harvest():
    kitchen(shelf=False)
    garden_parts(['parsley', 'mint', 'basil', 'mint', 'basil', 'parsley', 'lettuce', None, 'lettuce', 'red', 'rocket', 'basil'], 0.55, seed=5, scale=1.05)
    b = bowl((0.120, -0.205, WT), 0.088, 0.058, (0.30, 0.33, 0.27))
    bed = Bed(21)
    for i in range(3):
        a = i * 2.1
        bed.lettuce(np.array([0.120 + 0.020 * math.cos(a), -0.205 + 0.020 * math.sin(a), WT + 0.022]), 0.62, i == 1)
    bed.build(empty('cut'))
    del b
    camera((0.42, -1.18, 1.330), (0.030, -0.03, WT + 0.085), lens=58, fstop=4.0, focus=(0.10, -0.16, WT + 0.06), fit='VERTICAL')


JOBS = {'tabletop-1': (t_unbox, 0.10), 'tabletop-2': (t_place, 0.08), 'gardens-1': (g_unbox, 0.10), 'gardens-2': (g_setup, 0.10), 'gardens-3': (g_water, 0.10), 'gardens-4': (g_care, 0.10), 'gardens-5': (g_harvest, 0.10)}

if __name__ == '__main__':
    out = sys.argv[1]
    k = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
    spp = int(sys.argv[3]) if len(sys.argv) > 3 else 120
    only = sys.argv[4:]
    os.makedirs(os.path.join(out, 'guide'), exist_ok=True)
    for n, (fn, ev) in JOBS.items():
        p = os.path.join(out, 'guide', n + '.png')
        if (only and n not in only) or (os.path.exists(p) and k == 1.0):
            continue
        reset()
        fn()
        render(p + '.part.png', int(1200 * k), int(1500 * k), spp, exposure=ev)
        os.replace(p + '.part.png', p)
        print('done', n, flush=True)
