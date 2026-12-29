"""Selector set, supplies, gifting row and the alternative art directions."""
from gardens import *  # noqa: F401,F403
from kit import _unit

COMBOS = [(p, s, f) for p in ('zz', 'snake', 'rubber') for s, fs in (('round', ('lime', 'stone', 'copper', 'clay')), ('square', ('lime', 'stone', 'clay'))) for f in fs]


# ---------------------------------------------------------------- selector
def selector_light():
    world((0.88, 0.90, 0.90), 0.42)
    area('key', (-1.55, -1.25, 1.05), (0, 0, 0.20), (1.1, 1.5), 46, (1.0, 0.975, 0.94))
    area('front', (0.65, -2.6, 1.3), (0, 0, 0.22), (1.6, 1.2), 24, (0.97, 0.985, 1.0))
    area('edge', (1.55, 0.55, 0.75), (0, 0, 0.22), (0.5, 1.3), 26, (0.93, 0.97, 1.0))
    area('top', (0.0, 0.45, 1.75), (0, 0, 0.30), (1.1, 0.7), 20, (1.0, 0.98, 0.95))


def flags(shade=0.045):
    """Dark cards round the set, seen only in reflections, as for any photograph of metal.
    Without them brushed copper mirrors a white room and reads as pink plaster."""
    m = flat('flag', rgb(shade, shade * 0.96, shade * 0.90), 1.0, spec=0.0)
    for nm, loc, size, turn in (('left', (-1.9, 0.2, 0.7), (0.02, 3.4, 2.6), 0), ('right', (2.1, -0.9, 0.7), (0.02, 3.2, 2.6), 0), ('mid', (-0.25, -3.4, 0.9), (1.5, 0.02, 2.2), 0), ('behind', (0, 3.2, 0.9), (5.0, 0.02, 3.0), 0)):
        o = rounded_box('flag-' + nm, size, 0.004, m, loc, (0, 0, turn))
        o.visible_camera = o.visible_diffuse = o.visible_transmission = o.visible_volume_scatter = o.visible_shadow = False


def selector_camera():
    return camera((0, -2.35, 0.47), (0, 0, 0.272), lens=80, fstop=None, fit='VERTICAL')


def selector(plant, shape, fin):
    reset()
    selector_light()
    flags()
    pot(shape, fin, plant, level=0.62, turn=TURN)
    g = mesh_obj('ground', [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)], flat('g', rgb(0.42, 0.42, 0.39), 0.9))
    g.is_shadow_catcher = True
    selector_camera()


def plate(kind):
    """Empty surface for the selector: one light, one dark, same camera."""
    reset()
    selector_light()
    if kind == 'light':
        wallm, tab = plaster('p-wall', (0.600, 0.600, 0.560), (0.690, 0.690, 0.650), 0.14), flat('p-table', rgb(0.640, 0.632, 0.590), 0.62, bump=0.10, bump_scale=500)
    else:
        wallm, tab = plaster('p-wall', (0.036, 0.046, 0.040), (0.056, 0.068, 0.060), 0.14), flat('p-table', rgb(0.030, 0.038, 0.033), 0.46, bump=0.10, bump_scale=700)
    mesh_obj('table', [(-4, -3, 0), (4, -3, 0), (4, 0.62, 0), (-4, 0.62, 0)], [(0, 1, 2, 3)], tab)
    mesh_obj('drop', [(-4, 0.62, 0), (4, 0.62, 0), (4, 0.62, -0.05), (-4, 0.62, -0.05)], [(3, 2, 1, 0)], tab)
    mesh_obj('wall', [(-4, 1.5, -1), (4, 1.5, -1), (4, 1.5, 2.5), (-4, 1.5, 2.5)], [(0, 1, 2, 3)], wallm)
    selector_camera()
    bpy.context.scene.camera.data.dof.use_dof = True
    bpy.context.scene.camera.data.dof.aperture_fstop = 3.2
    bpy.context.scene.camera.data.dof.focus_distance = 2.35


# ---------------------------------------------------------------- supplies
def pack_light():
    world((0.90, 0.91, 0.90), 0.48)
    area('key', (-0.9, -0.75, 0.80), (0, 0, 0.05), (0.7, 0.9), 13, (1.0, 0.975, 0.94))
    area('front', (0.4, -1.4, 0.8), (0, 0, 0.05), (0.9, 0.8), 7, (0.97, 0.985, 1.0))
    area('edge', (0.85, 0.45, 0.45), (0, 0, 0.05), (0.3, 0.8), 7.5, (0.94, 0.97, 1.0))
    g = mesh_obj('ground', [(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [(0, 1, 2, 3)], flat('g', rgb(0.42, 0.42, 0.39), 0.9))
    g.is_shadow_catcher = True


LEMON = (0.86, 0.80, 0.29)
PAPER = (0.70, 0.68, 0.615)


def mark_lines(parent, w, z, y, mat, s=1.0):
    """The brand's working mark: a rim, a notch, a level. No words on packs."""
    t = 0.0011 * s
    for x0, x1, zz in ((-w / 2, -0.0062 * s, 0), (0.0062 * s, w / 2, 0), (-0.0062 * s, 0.0062 * s, -0.0058 * s)):
        rounded_box('mk', (x1 - x0 + t, 0.0004, t), 0.0, mat, ((x0 + x1) / 2, y, z + zz), parent=parent)
    for x in (-0.0062 * s, 0.0062 * s):
        rounded_box('mk', (t, 0.0004, 0.0058 * s + t), 0.0, mat, (x, y, z - 0.0029 * s), parent=parent)


def pod(parent, loc, seeded=True, sprout=False, rot=0.0):
    """Tapered fibre plug in a thin sleeve. Seeded pods carry a sealed paper disc."""
    g = empty('pod', loc, parent)
    g.rotation_euler.z = rot
    fib = bpy.data.materials.get('pod-fibre') or flat('pod-fibre', rgb(0.175, 0.105, 0.058), 0.95, bump=1.0, bump_scale=900)
    slv = bpy.data.materials.get('pod-sleeve') or flat('pod-sleeve', rgb(0.150, 0.172, 0.140), 0.55)
    H = 0.046
    solid_lathe('plug', [(0.0125, 0.0), (0.0132, 0.001), (0.0186, H - 0.004), (0.0186, H - 0.001), (0.0002, H - 0.0005)], 2.0, 64, fib, g)
    # open ribs around the plug
    T = Tubes(8)
    for i in range(12):
        a = i * math.pi / 6
        T.add(np.array([[math.cos(a) * (0.0136 + 0.0060 * t), math.sin(a) * (0.0136 + 0.0060 * t), 0.001 + (H - 0.004) * t] for t in np.linspace(0, 1, 6)]), lambda q: 0.0011)
    T.build('ribs', slv, g)
    lathe('ring', [(0.0232, H - 0.0036), (0.0232, H - 0.0006), (0.0196, H - 0.0002), (0.0190, H - 0.0036)], 2.0, 72, slv, g)
    lathe('ring2', [(0.0150, 0.0), (0.0150, 0.0032), (0.0130, 0.0032), (0.0130, 0.0)], 2.0, 48, slv, g)
    if seeded:
        disc = bpy.data.materials.get('pod-disc') or flat('pod-disc', rgb(*LEMON), 0.85, bump=0.2, bump_scale=1500)
        solid_lathe('disc', [(0.0178, H - 0.0006), (0.0178, H + 0.0002), (0.0002, H + 0.0003)], 2.0, 64, disc, g)
    if sprout:
        b = Bed(9)
        b.sprout(np.array([0, 0, H]), 1.5)
        b.build(g)
    return g


def sup_pods():
    pack_light()
    r = empty('pods')
    for (x, y, sp, ro) in ((-0.052, 0.030, False, 0.2), (0.0, 0.040, False, 0.9), (0.052, 0.028, False, 1.4), (-0.028, -0.014, False, 0.5), (0.030, -0.016, False, 0.1)):
        pod(r, (x, y, 0), True, sp, ro)
    g = pod(r, (0.088, -0.030, 0.0190), True, False, 0)
    g.rotation_euler = (math.radians(96), 0, math.radians(38))
    camera((0.03, -0.62, 0.300), (0.012, 0.004, 0.022), lens=92, fstop=16, focus=(0, -0.01, 0.03))


def sup_inserts():
    pack_light()
    r = empty('ins')
    slv = flat('pod-sleeve', rgb(0.150, 0.172, 0.140), 0.55)
    H = 0.046

    def basket(loc, rx=0.0, rz=0.0):
        g = empty('basket', loc, r)
        g.rotation_euler = (rx, 0, rz)
        T = Tubes(8)
        for i in range(12):
            a = i * math.pi / 6
            T.add(np.array([[math.cos(a) * (0.0136 + 0.0060 * t), math.sin(a) * (0.0136 + 0.0060 * t), 0.001 + (H - 0.004) * t] for t in np.linspace(0, 1, 6)]), lambda q: 0.0011)
        for z in (0.014, 0.029):
            rr = 0.0136 + 0.0060 * z / H
            T.add(np.array([[math.cos(a) * rr, math.sin(a) * rr, z] for a in np.linspace(0, 2 * math.pi, 48)]), lambda q: 0.0010)
        T.build('ribs', slv, g)
        lathe('ring', [(0.0232, H - 0.0036), (0.0232, H - 0.0006), (0.0196, H - 0.0002), (0.0190, H - 0.0036)], 2.0, 72, slv, g)
        solid_lathe('base', [(0.0150, 0.0), (0.0150, 0.0018), (0.0002, 0.0018)], 2.0, 48, slv, g)
    basket((-0.050, 0.026, 0), rz=0.2)
    basket((0.004, 0.036, 0), rz=0.5)
    basket((-0.024, -0.020, 0), rz=0.1)
    basket((0.052, -0.014, 0.0190), math.radians(96), math.radians(28))
    # loose growing plugs, plainly without seeds
    fib = flat('pod-fibre', rgb(0.175, 0.105, 0.058), 0.95, bump=1.0, bump_scale=900)
    for x, y in ((0.062, 0.042), (0.098, 0.022)):
        solid_lathe('plug', [(0.0125, 0.0), (0.0132, 0.001), (0.0180, H - 0.006), (0.0172, H - 0.003), (0.0002, H - 0.0025)], 2.0, 64, fib, r).location = (x, y, 0)
    camera((0.03, -0.62, 0.300), (0.018, 0.006, 0.022), lens=92, fstop=16, focus=(0, -0.01, 0.03))


def packet(parent, loc, rot, band, w=0.082, h=0.118):
    """Flat paper packet with a soft belly."""
    g = empty('packet', loc, parent)
    g.rotation_euler = rot
    nx, nz = 40, 56
    P, F = [], []
    for side in (-1, 1):
        for j in range(nz + 1):
            for i in range(nx + 1):
                u, v = i / nx * 2 - 1, j / nz
                belly = 0.0042 * (1 - u ** 4) * math.sin(math.pi * min(1, v / 0.93)) ** 0.7 if v < 0.93 else 0.0
                P.append((u * w / 2, side * (0.0003 + belly) + 0.0004 * math.sin(u * 7 + v * 5), v * h))
    k = (nx + 1) * (nz + 1)
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            F.append((a, a + 1, a + nx + 2, a + nx + 1))
            F.append((k + a, k + a + nx + 1, k + a + nx + 2, k + a + 1))
    N = Nodes('packet-' + str(band))
    co = N.n('ShaderNodeTexCoord')
    sep = N.n('ShaderNodeSeparateXYZ', {0: (co, 'Object')})
    m = math_(N, 'MULTIPLY', math_(N, 'GREATER_THAN', (sep, 'Z'), h * 0.30), math_(N, 'LESS_THAN', (sep, 'Z'), h * 0.62))
    c = mix(N, m, (*PAPER, 1), (*band, 1))
    ns = noise(N, (co, 'Object'), 900, 4, 0.6)
    b = N.n('ShaderNodeBump', {'Strength': 0.15, 'Distance': 0.0003, 'Height': (ns, 0)})
    mat = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': 0.82, 'Normal': (b, 0)}))
    mesh_obj('packet', P, F, mat, True, g)
    ink = bpy.data.materials.get('ink') or flat('ink', rgb(0.030, 0.045, 0.035), 0.8)
    mark_lines(g, 0.022, h * 0.80, -0.0046, ink, 0.62)
    return g


def seeds(parent, spots, col=(0.030, 0.022, 0.016)):
    m = flat('seed', rgb(*col), 0.5)
    rng = np.random.default_rng(3)
    for x, y in spots:
        o = rounded_box('seed', (0.0030, 0.0021, 0.0017), 0.0008, m, (x, y, 0.0009), (0, 0, rng.uniform(0, 3.1)), parent=parent)
        o.name = 'seed'


def sup_seeds():
    pack_light()
    r = empty('seeds')
    packet(r, (-0.030, 0.034, 0), (math.radians(-9), 0, math.radians(8)), (0.33, 0.40, 0.27))
    packet(r, (0.040, 0.012, 0), (math.radians(-9), 0, math.radians(-10)), LEMON)
    rng = np.random.default_rng(12)
    seeds(r, [(0.010 + rng.normal(0, 0.020), -0.052 + rng.normal(0, 0.009)) for _ in range(34)])
    camera((0.02, -0.66, 0.235), (0.006, 0.0, 0.050), lens=92, fstop=16, focus=(0.01, 0.0, 0.05))


def sup_food():
    pack_light()
    r = empty('food')
    glass = flat('hdpe', rgb(0.155, 0.185, 0.145), 0.34, coat=0.25)
    capm = flat('cap', rgb(0.045, 0.055, 0.045), 0.5)
    b = solid_lathe('bottle', [(0.0275, 0.0), (0.0300, 0.0022), (0.0305, 0.006), (0.0305, 0.092), (0.0290, 0.101), (0.0220, 0.112), (0.0150, 0.118), (0.0140, 0.122), (0.0140, 0.130)], 2.0, 128, glass, r)
    b.modifiers.new('s', 'SUBSURF').render_levels = 1
    lab = lathe('label', [(0.03065, 0.020), (0.03085, 0.0203), (0.03085, 0.0797), (0.03065, 0.080)], 2.0, 128, flat('label', rgb(*PAPER), 0.8, bump=0.15, bump_scale=900), r, closed=False)
    band = lathe('band', [(0.03090, 0.030), (0.03096, 0.0301), (0.03096, 0.0459), (0.03090, 0.046)], 2.0, 128, flat('band', rgb(*LEMON), 0.8), r, closed=False)
    del lab, band
    solid_lathe('cap', [(0.0165, 0.120), (0.0170, 0.1205), (0.0170, 0.1395), (0.0162, 0.1405), (0.0002, 0.1405)], 2.0, 96, capm, r)
    # dosing cup, because plant food is measured
    cl = clear_plastic('dose', (0.965, 0.985, 0.975, 1), 0.16)
    lathe('dose', [(0.0002, 0.0), (0.0150, 0.0), (0.0160, 0.001), (0.0205, 0.032), (0.0193, 0.032), (0.0149, 0.0022), (0.0002, 0.0020)], 2.0, 96, cl, r).location = (0.066, -0.020, 0)
    solid_lathe('dose-fill', [(0.0146, 0.0024), (0.0166, 0.0130), (0.0002, 0.0130)], 2.0, 96, flat('feed', rgb(0.30, 0.27, 0.055), 0.1, coat=0.5), r).location = (0.066, -0.020, 0)
    camera((0.03, -0.70, 0.215), (0.020, 0.0, 0.066), lens=92, fstop=16, focus=(0.01, -0.01, 0.06))


def sup_cartridge():
    pack_light()
    lv = 0.86
    p = pot('round', 'lime', 'zz', level=lv, with_plant=False)
    c = bpy.data.objects['cartridge']
    keep = set([c] + list(c.children_recursive))
    for o in list(p.children_recursive):
        if o not in keep and o.type == 'MESH' and not o.name.startswith(('cut-', 'cart-', 'cap', 'rib')):
            o.hide_render = True
    c.parent = None
    cy = -POT_R + WALL + CART_D / 2 + 0.0008
    c.location = (0.0, -cy, -CART_Z0 + 0.0092)
    root = empty('turn')
    c.parent = root
    root.rotation_euler.z = math.radians(-24)
    camera((0.02, -0.66, 0.205), (0.0, 0.0, 0.066), lens=98, fstop=16, focus=(0, -0.01, 0.07))


SUPPLIES = {'pods': sup_pods, 'inserts': sup_inserts, 'seeds': sup_seeds, 'food': sup_food, 'cartridge': sup_cartridge}


# ---------------------------------------------------------------- gifting row
def card(loc, rot):
    m = bpy.data.materials.get('card') or flat('card', rgb(0.74, 0.72, 0.66), 0.85)
    g = empty('card', loc)
    g.rotation_euler.z = rot
    for s in (-1, 1):
        o = rounded_box('leaf', (0.105, 0.0007, 0.074), 0.0, m, (0, s * 0.0125, 0.0362), (math.radians(s * 19.0), 0, 0), parent=g)
        o.name = 'leaf'
    ink = bpy.data.materials.get('ink') or flat('ink', rgb(0.030, 0.045, 0.035), 0.8)
    k = empty('mk', (0, -0.0131, 0.0362), g)
    k.rotation_euler.x = math.radians(-19)
    mark_lines(k, 0.030, 0.004, -0.0006, ink, 0.9)
    return g


def scene_row():
    """One table, five recipients: the gifting picture."""
    office()
    for i, (sh, fi, pl, tu) in enumerate((('round', 'lime', 'zz', 8), ('square', 'stone', 'snake', -4), ('round', 'copper', 'rubber', 10), ('square', 'clay', 'snake', 6), ('round', 'stone', 'zz', 12))):
        r = pot(sh, fi, pl, level=0.86, turn=math.radians(tu + 22), peb_seed=i + 2)
        r.location.x = -0.86 + i * 0.46
        r.location.y = -0.30 + i * 0.105
        card((r.location.x + 0.135, r.location.y - 0.125, 0), math.radians(24))
    camera((-1.62, -1.92, 0.50), (-0.18, -0.12, 0.190), lens=46, fstop=2.4, focus=(-0.86, -0.36, 0.17))


# ---------------------------------------------------------------- direction B
def studio_b(tall=False):
    """The surface: raking light over the rim, the notch and the finish."""
    world((0.80, 0.83, 0.84), 0.10)
    pot('round', 'lime', 'zz', level=0.62, turn=math.radians(20))
    m = flat('sweep', rgb(0.300, 0.318, 0.285), 0.72, bump=0.06, bump_scale=500)
    V, F = [], []
    prof = [(-3.0, 0.0), (1.2, 0.0)] + [(1.2 + 0.9 * math.sin(a), 0.9 - 0.9 * math.cos(a)) for a in np.linspace(0.05, math.pi / 2, 24)] + [(2.1, 4.0)]
    for y, z in prof:
        V += [(-5, y, z), (5, y, z)]
    for i in range(len(prof) - 1):
        F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    mesh_obj('sweep', V, F, m, True)
    area('rake', (-1.35, 0.10, 0.62), (0, 0, 0.12), (0.35, 0.9), 34, (1.0, 0.955, 0.89))
    area('soft', (0.9, -1.7, 1.2), (0, 0, 0.14), (1.2, 1.2), 9, (0.93, 0.97, 1.0))
    area('back', (0.4, 1.6, 1.5), (0.2, 1.9, 0.5), (1.6, 0.6), 18, (0.97, 0.98, 1.0))
    if tall:
        camera((0.30, -0.98, 0.330), (0.0, 0.0, 0.196), lens=64, fstop=5.0, focus=(0.025, -0.08, 0.12), fit='VERTICAL')
    else:
        camera((0.30, -0.98, 0.300), (0.0, 0.0, 0.148), lens=62, fstop=4.0, focus=(0.025, -0.08, 0.12))


# ---------------------------------------------------------------- direction C
def care_c(step):
    """The minute: lift, fill, dock. Same table, same light, same lens."""
    home()
    lv = {0: 0.12, 1: 0.86, 2: 0.86}[step]
    p = pot('round', 'lime', 'zz', level=lv, turn=TURN)
    c = bpy.data.objects['cartridge']
    if step == 0:
        c.location = (0, -0.012, 0.118)
        c.rotation_euler = (math.radians(5), 0, 0)
    elif step == 1:
        cy = -POT_R + WALL + CART_D / 2 + 0.0008
        c.parent = None
        c.location = (0.165, -0.150 - cy, -CART_Z0 + 0.0091)
        c.rotation_euler = (0, 0, math.radians(8))
        carafe((0.262, -0.075, 0.0), 0.55)
    del p
    camera((0.10, -1.42, 0.365), (0.055, 0, 0.175), lens=62, fstop=3.4, focus=(0.02, -0.09, 0.15), fit='VERTICAL')
