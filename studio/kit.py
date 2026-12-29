"""Shared modelling kit for the Project MT concept renders.

Everything is built in metres from code, so any shape, finish or camera can be
changed and re-rendered. The product is a CONCEPT: dimensions are ours, not the
client's, until measured drawings arrive.
"""
import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

# ---------------------------------------------------------------- concept size
POT_R = 0.085          # outer radius at the rim
POT_H = 0.155          # height without the foot
WALL = 0.0085          # rim width
NOTCH_W, NOTCH_H = 0.036, 0.0145
WIN_W, WIN_Z0, WIN_Z1 = 0.0078, 0.030, 0.146
CART_W, CART_D = 0.034, 0.017
CART_Z0, CART_Z1 = 0.022, POT_H - NOTCH_H
SOIL_Z = 0.129
WINDOW_AZ = math.radians(-90)   # window faces -Y; rotate the pot to turn it


# ---------------------------------------------------------------- scene basics
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        if os.environ.get('MT_CPU'):
            raise RuntimeError('processor only')
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'METAL'
        sc.cycles.device = 'GPU'
    except Exception as e:  # noqa: BLE001 - fall back to CPU and say so
        print('GPU unavailable, using CPU:', e)
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.015
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 10
    sc.cycles.diffuse_bounces = 4
    sc.cycles.glossy_bounces = 5
    sc.cycles.transmission_bounces = 8
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 6
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError:
        pass
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '16'
    sc.render.use_persistent_data = True
    return sc


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    return link(o, parent)


def mesh_obj(name, verts, faces, mat=None, smooth=True, parent=None, attrs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if attrs:
        for k, arr in attrs.items():
            a = me.attributes.new(k, 'FLOAT', 'POINT')
            a.data.foreach_set('value', np.asarray(arr, dtype=np.float32))
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update()
    o = bpy.data.objects.new(name, me)
    if mat:
        me.materials.append(mat)
    return link(o, parent)


def rounded_box(name, size, r, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=4, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if r > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(size) * 0.49), segments=seg, profile=0.5, affect='EDGES')
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if mat:
        me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler = loc, rot
    link(o, parent)
    m = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    m.keep_sharp = True
    return o


def superellipse(theta, n):
    c, s = np.cos(theta), np.sin(theta)
    return (np.abs(c) ** n + np.abs(s) ** n) ** (-1.0 / n)


def lathe(name, profile, n=2.0, seg=256, mat=None, parent=None, closed=True):
    """Spin a (radius, z) profile. n=2 is round, n~4.5 is a soft square."""
    th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    k = superellipse(th, n)
    prof = np.asarray(profile, float)
    m = len(prof)
    verts = np.zeros((m * seg, 3))
    for i, (r, z) in enumerate(prof):
        verts[i * seg:(i + 1) * seg, 0] = r * k * np.cos(th)
        verts[i * seg:(i + 1) * seg, 1] = r * k * np.sin(th)
        verts[i * seg:(i + 1) * seg, 2] = z
    faces = []
    rng = range(m if closed else m - 1)
    for i in rng:
        a, b = i * seg, ((i + 1) % m) * seg
        for j in range(seg):
            jn = (j + 1) % seg
            faces.append((a + j, a + jn, b + jn, b + j))
    return mesh_obj(name, verts, faces, mat, True, parent)


def solid_lathe(name, profile, n=2.0, seg=256, mat=None, parent=None):
    """Like lathe, for an open profile whose first and last ring get caps."""
    o = lathe(name, profile, n, seg, mat, parent, closed=False)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    m = len(profile)
    bm.faces.new([bm.verts[j] for j in range(seg)][::-1])
    bm.faces.new([bm.verts[(m - 1) * seg + j] for j in range(seg)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def prism(name, w, h, d, r=None, seg=24, mat=None, parent=None):
    """A vertical capsule (or rounded rectangle) in XZ, extruded along Y."""
    r = min(w, h) / 2 if r is None else r
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    n = len(pts)
    verts = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    o = mesh_obj(name, verts, faces, mat, False, parent)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def boolean(target, cutter, op='DIFFERENCE', hide=True):
    m = target.modifiers.new('bool', 'BOOLEAN')
    m.object, m.operation, m.solver = cutter, op, 'EXACT'
    if hide:
        cutter.hide_render = True
        cutter.hide_viewport = True
        cutter.display_type = 'WIRE'
    return m


def smooth_by_angle(o, deg=32):
    """Apply modifiers, then shade smooth while keeping real edges crisp."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(deg)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > lim)
    bm.to_mesh(me)
    bm.free()
    return o


# ---------------------------------------------------------------- node helpers
class Nodes:
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')

    def n(self, kind, inputs=None, **props):
        nd = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(nd, k, v)
        for k, v in (inputs or {}).items():
            self.set(nd, k, v)
        return nd

    def set(self, nd, k, v):
        sock = nd.inputs[k]
        if isinstance(v, tuple) and len(v) == 2 and hasattr(v[0], 'outputs'):
            self.t.links.new(v[0].outputs[v[1]], sock)
        elif hasattr(v, 'is_output'):
            self.t.links.new(v, sock)
        else:
            sock.default_value = v

    def surface(self, nd, sock=0):
        self.t.links.new(nd.outputs[sock], self.out.inputs['Surface'])
        return self.mat


def rgb(r, g, b):
    return (r, g, b, 1.0)


def srgb(hexstr):
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def ramp(N, fac, stops):
    r = N.n('ShaderNodeValToRGB', {'Fac': fac})
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for e, (p, c) in zip(els, stops):
        e.position, e.color = p, c if len(c) == 4 else (*c, 1)
    return r


def noise(N, vec, scale, detail=4, rough=0.5, distortion=0.0):
    return N.n('ShaderNodeTexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distortion})


def mix(N, fac, a, b, blend='MIX'):
    m = N.n('ShaderNodeMix', data_type='RGBA', blend_type=blend)
    N.set(m, 0, fac)
    N.set(m, 6, a)
    N.set(m, 7, b)
    return (m, 2)


def math_(N, op, a, b=0.0, c=None):
    m = N.n('ShaderNodeMath', operation=op)
    N.set(m, 0, a)
    N.set(m, 1, b)
    if c is not None:
        N.set(m, 2, c)
    return (m, 0)


def edge_normal(N, radius=0.0006, normal=None):
    b = N.n('ShaderNodeBevel', {'Radius': radius}, samples=6)
    if normal is not None:
        N.set(b, 'Normal', normal)
    return (b, 0)


# ---------------------------------------------------------------- finishes
def finish(kind):
    N = Nodes('finish-' + kind)
    co = N.n('ShaderNodeTexCoord')
    P = (co, 'Object')
    if kind == 'lime':
        big = noise(N, P, 22, 5, 0.55)
        fine = noise(N, P, 900, 2, 0.6)
        grain = noise(N, P, 260, 6, 0.65)
        col = ramp(N, (big, 0), [(0.32, (0.60, 0.575, 0.515)), (0.72, (0.70, 0.68, 0.625))])
        speck = ramp(N, (grain, 0), [(0.30, (0.80, 0.79, 0.76)), (0.42, (1, 1, 1))])
        c = mix(N, 0.55, (col, 0), (speck, 0), 'MULTIPLY')
        h = math_(N, 'ADD', math_(N, 'MULTIPLY', (grain, 0), 0.7), math_(N, 'MULTIPLY', (fine, 0), 0.3))
        b = N.n('ShaderNodeBump', {'Strength': 0.32, 'Distance': 0.00035, 'Height': h, 'Normal': edge_normal(N, 0.0009)})
        p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': 0.78, 'Specular IOR Level': 0.32, 'Normal': (b, 0)})
    elif kind == 'stone':
        big = noise(N, P, 34, 8, 0.6, 0.4)
        sp = N.n('ShaderNodeTexVoronoi', {'Vector': P, 'Scale': 520.0})
        col = ramp(N, (big, 0), [(0.30, (0.026, 0.033, 0.030)), (0.55, (0.050, 0.060, 0.054)), (0.78, (0.088, 0.100, 0.090))])
        spr = ramp(N, (sp, 'Distance'), [(0.10, (1.9, 1.95, 1.8)), (0.24, (1, 1, 1))])
        c = mix(N, 0.5, (col, 0), (spr, 0), 'MULTIPLY')
        fine = noise(N, P, 700, 3, 0.6)
        b = N.n('ShaderNodeBump', {'Strength': 0.22, 'Distance': 0.0003, 'Height': (fine, 0), 'Normal': edge_normal(N, 0.0007)})
        rr = ramp(N, (big, 0), [(0.3, (0.42,) * 3), (0.8, (0.60,) * 3)])
        p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': (rr, 0), 'Specular IOR Level': 0.5, 'Normal': (b, 0)})
    elif kind == 'copper':
        # brushed around the body: noise squeezed along Z gives fine rings
        mp = N.n('ShaderNodeMapping', {'Vector': P, 'Scale': (6.0, 6.0, 2600.0)})
        br = noise(N, (mp, 0), 1.0, 5, 0.7)
        big = noise(N, P, 14, 3, 0.5)
        rr = ramp(N, (br, 0), [(0.25, (0.16,) * 3), (0.78, (0.31,) * 3)])
        col = ramp(N, (big, 0), [(0.3, (0.70, 0.300, 0.165)), (0.75, (0.80, 0.380, 0.225))])
        b = N.n('ShaderNodeBump', {'Strength': 0.10, 'Distance': 0.0002, 'Height': (br, 0), 'Normal': edge_normal(N, 0.0005)})
        tg = N.n('ShaderNodeTangent', direction_type='RADIAL', axis='Z')
        p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': (col, 0), 'Metallic': 1.0, 'Roughness': (rr, 0), 'Anisotropic': 0.68, 'Tangent': (tg, 0), 'Normal': (b, 0)})
    elif kind == 'clay':
        big = noise(N, P, 18, 6, 0.6)
        grain = noise(N, P, 420, 6, 0.7)
        mp = N.n('ShaderNodeMapping', {'Vector': P, 'Scale': (10.0, 10.0, 420.0)})
        rings = noise(N, (mp, 0), 1.0, 3, 0.5)
        col = ramp(N, (big, 0), [(0.30, (0.245, 0.122, 0.078)), (0.72, (0.335, 0.178, 0.118))])
        spk = ramp(N, (grain, 0), [(0.28, (0.72, 0.70, 0.68)), (0.46, (1, 1, 1))])
        c = mix(N, 0.6, (col, 0), (spk, 0), 'MULTIPLY')
        h = math_(N, 'ADD', math_(N, 'MULTIPLY', (grain, 0), 0.5), math_(N, 'MULTIPLY', (rings, 0), 0.5))
        b = N.n('ShaderNodeBump', {'Strength': 0.34, 'Distance': 0.0004, 'Height': h, 'Normal': edge_normal(N, 0.0009)})
        p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': 0.84, 'Specular IOR Level': 0.28, 'Normal': (b, 0)})
    else:
        raise ValueError(kind)
    return N.surface(p)


def flat(name, color, rough=0.6, metal=0.0, spec=0.5, bump=0.0, bump_scale=300, coat=0.0, sheen=0.0):
    N = Nodes(name)
    inp = {'Base Color': color, 'Roughness': rough, 'Metallic': metal, 'Specular IOR Level': spec, 'Coat Weight': coat, 'Sheen Weight': sheen}
    if bump:
        co = N.n('ShaderNodeTexCoord')
        ns = noise(N, (co, 'Object'), bump_scale, 5, 0.6)
        inp['Normal'] = (N.n('ShaderNodeBump', {'Strength': bump, 'Distance': 0.001, 'Height': (ns, 0)}), 0)
    return N.surface(N.n('ShaderNodeBsdfPrincipled', inp))


def emissive(name, color, strength=1.0):
    N = Nodes(name)
    return N.surface(N.n('ShaderNodeEmission', {'Color': color, 'Strength': strength}))


def clear_plastic(name='clear', tint=(0.97, 0.985, 0.975, 1), haze=0.10):
    """Thin clear wall: straight-through light plus reflections, so it stays clean."""
    N = Nodes(name)
    tr = N.n('ShaderNodeBsdfTransparent', {'Color': tint})
    gl = N.n('ShaderNodeBsdfGlossy', {'Color': rgb(1, 1, 1), 'Roughness': 0.05})
    df = N.n('ShaderNodeBsdfDiffuse', {'Color': rgb(0.82, 0.86, 0.84)})
    fr = N.n('ShaderNodeFresnel', {'IOR': 1.45})
    a = N.n('ShaderNodeMixShader', {0: haze, 1: (tr, 0), 2: (df, 0)})
    b = N.n('ShaderNodeMixShader', {0: (fr, 0), 1: (a, 0), 2: (gl, 0)})
    return N.surface(b)


def water_mat():
    N = Nodes('water')
    g = N.n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(0.80, 0.93, 0.87), 'Roughness': 0.0, 'IOR': 1.33, 'Transmission Weight': 1.0})
    tr = N.n('ShaderNodeBsdfTransparent', {'Color': rgb(0.70, 0.86, 0.79)})
    lp = N.n('ShaderNodeLightPath')
    m = N.n('ShaderNodeMixShader', {0: (lp, 'Is Shadow Ray'), 1: (g, 0), 2: (tr, 0)})
    return N.surface(m)


def leaf_mat(name, dark, light, young=(0.10, 0.22, 0.035), rough=0.30, translucency=0.16, vein=0.35, margin=None, bands=False, underside=None):
    """Leaf surface. Reads u (stalk to tip), v (-1..1 across), rnd and age attributes."""
    N = Nodes(name)
    U = (N.n('ShaderNodeAttribute', attribute_name='u'), 'Fac')
    V = (N.n('ShaderNodeAttribute', attribute_name='v'), 'Fac')
    R = (N.n('ShaderNodeAttribute', attribute_name='rnd'), 'Fac')
    A = (N.n('ShaderNodeAttribute', attribute_name='age'), 'Fac')
    co = N.n('ShaderNodeTexCoord')
    absv = math_(N, 'ABSOLUTE', V)
    # side veins sweep forward from the midrib
    ph = math_(N, 'SUBTRACT', math_(N, 'MULTIPLY', U, 58.0), math_(N, 'MULTIPLY', absv, 15.0))
    veins = math_(N, 'POWER', math_(N, 'ABSOLUTE', math_(N, 'SINE', ph)), 9.0)
    rib = math_(N, 'SUBTRACT', 1.0, math_(N, 'SMOOTH_MIN', math_(N, 'MULTIPLY', absv, 16.0), 1.0, 0.2))
    mott = noise(N, (co, 'Object'), 60, 5, 0.6)
    base = mix(N, R, (*dark, 1), (*light, 1))
    base = mix(N, math_(N, 'MULTIPLY', (mott, 0), 0.35), base, (*light, 1))
    if bands:
        # snake plant: broken horizontal bands
        cv = N.n('ShaderNodeCombineXYZ', {0: math_(N, 'MULTIPLY', V, 0.55), 1: math_(N, 'MULTIPLY', U, 15.0), 2: math_(N, 'MULTIPLY', R, 40.0)})
        bn = noise(N, (cv, 0), 2.1, 6, 0.62, 1.1)
        br = ramp(N, (bn, 0), [(0.40, (0, 0, 0)), (0.50, (1, 1, 1)), (0.60, (0.15, 0.15, 0.15))])
        base = mix(N, math_(N, 'MULTIPLY', (br, 0), 0.75), base, (0.135, 0.205, 0.115, 1))
    base = mix(N, math_(N, 'MULTIPLY', rib, 0.55), base, (*[min(1, c * 2.4 + 0.02) for c in light], 1))
    base = mix(N, A, base, (*young, 1))
    if margin:
        w = noise(N, (co, 'Object'), 45, 3, 0.5)
        edge = math_(N, 'GREATER_THAN', math_(N, 'ADD', absv, math_(N, 'MULTIPLY', math_(N, 'SUBTRACT', (w, 0), 0.5), 0.16)), 0.83)
        base = mix(N, edge, base, (*margin, 1))
    if underside:
        geo = N.n('ShaderNodeNewGeometry')
        base = mix(N, (geo, 'Backfacing'), base, (*underside, 1))
    h = math_(N, 'ADD', math_(N, 'MULTIPLY', veins, -0.35), math_(N, 'MULTIPLY', rib, -1.0))
    fine = noise(N, (co, 'Object'), 480, 3, 0.5)
    h = math_(N, 'ADD', h, math_(N, 'MULTIPLY', (fine, 0), 0.18))
    b = N.n('ShaderNodeBump', {'Strength': vein, 'Distance': 0.0006, 'Height': h})
    dust = noise(N, (co, 'Object'), 26, 4, 0.6)
    rr = ramp(N, (dust, 0), [(0.35, (rough,) * 3), (0.8, (min(1, rough + 0.16),) * 3)])
    p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': base, 'Roughness': (rr, 0), 'Specular IOR Level': 0.5, 'Coat Weight': 0.18, 'Coat Roughness': 0.18, 'Normal': (b, 0)})
    tl = N.n('ShaderNodeBsdfTranslucent', {'Color': mix(N, 0.5, base, (0.30, 0.46, 0.04, 1)), 'Normal': (b, 0)})
    return N.surface(N.n('ShaderNodeMixShader', {0: translucency, 1: (p, 0), 2: (tl, 0)}))


# ---------------------------------------------------------------- plants
def _unit(a):
    return a / (np.linalg.norm(a) + 1e-12)


class Leaves:
    """Collects many leaves into one mesh with shading attributes."""

    def __init__(self, nu=16, nv=8):
        self.nu, self.nv = nu, nv
        self.V, self.F, self.u, self.v, self.r, self.a = [], [], [], [], [], []
        self.count = 0
        uu, vv = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(-1, 1, nv + 1), indexing='ij')
        self.uu, self.vv = uu, vv
        f = []
        for i in range(nu):
            for j in range(nv):
                a = i * (nv + 1) + j
                f.append((a, a + 1, a + nv + 2, a + nv + 1))
        self.f0 = np.array(f)

    def add(self, origin, direction, normal, length, width, outline, droop=0.5, fold=0.25, wave=0.0, twist=0.0, rnd=0.5, age=0.0, phase=0.0, cup=0.0):
        D = _unit(np.asarray(direction, float))
        Nn = np.asarray(normal, float)
        Nn = _unit(Nn - D * np.dot(Nn, D))
        S = np.cross(D, Nn)
        u, v = self.uu, self.vv
        w = outline(u) * width / 2
        k = max(abs(droop), 1e-4) * (1 if droop >= 0 else -1)
        y = np.sin(k * u) / k * length
        z = -(1 - np.cos(k * u)) / k * length
        x = v * w
        z = z - np.abs(v) ** 1.35 * w * fold + (v ** 2) * w * cup
        z = z + np.sin(u * 9 + phase + v * 1.2) * wave * w * np.abs(v)
        if twist:
            a = twist * u
            x, z = x * np.cos(a) - z * np.sin(a) * 0.0 - 0 * x, z + x * np.sin(a)
        p = np.asarray(origin)[None, None] + D[None, None] * y[..., None] + S[None, None] * x[..., None] + Nn[None, None] * z[..., None]
        base = self.count
        self.V.append(p.reshape(-1, 3))
        self.F.append(self.f0 + base)
        n = p.shape[0] * p.shape[1]
        self.u.append(u.ravel())
        self.v.append(v.ravel())
        self.r.append(np.full(n, rnd))
        self.a.append(np.full(n, age))
        self.count += n

    def build(self, name, mat, parent=None, thickness=0.0006):
        o = mesh_obj(name, np.concatenate(self.V), np.concatenate(self.F), mat, True, parent,
                     {'u': np.concatenate(self.u), 'v': np.concatenate(self.v), 'rnd': np.concatenate(self.r), 'age': np.concatenate(self.a)})
        if thickness:
            s = o.modifiers.new('solid', 'SOLIDIFY')
            s.thickness, s.offset, s.use_rim = thickness, 0, True
        return o


class Tubes:
    def __init__(self, seg=14):
        self.seg, self.V, self.F, self.t, self.n = seg, [], [], [], 0

    def add(self, pts, radius):
        pts = np.asarray(pts, float)
        T = np.gradient(pts, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        ref = np.array([0.3, 0.95, 0.1])
        A = np.cross(T, ref)
        A /= np.linalg.norm(A, axis=1)[:, None]
        B = np.cross(T, A)
        th = np.linspace(0, 2 * math.pi, self.seg, endpoint=False)
        r = np.asarray([radius(t) for t in np.linspace(0, 1, len(pts))])
        ring = pts[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * A[:, None] + np.sin(th)[None, :, None] * B[:, None])
        m = len(pts)
        for i in range(m - 1):
            for j in range(self.seg):
                a, b = self.n + i * self.seg + j, self.n + i * self.seg + (j + 1) % self.seg
                self.F.append((a, b, b + self.seg, a + self.seg))
        self.F.append(tuple(self.n + (m - 1) * self.seg + j for j in range(self.seg)))
        self.V.append(ring.reshape(-1, 3))
        self.t.append(np.repeat(np.linspace(0, 1, m), self.seg))
        self.n += m * self.seg

    def build(self, name, mat, parent=None):
        return mesh_obj(name, np.concatenate(self.V), self.F, mat, True, parent, {'u': np.concatenate(self.t)})


def stem_mat(name, low, high, rough=0.4):
    N = Nodes(name)
    U = (N.n('ShaderNodeAttribute', attribute_name='u'), 'Fac')
    co = N.n('ShaderNodeTexCoord')
    ns = noise(N, (co, 'Object'), 240, 4, 0.6)
    c = mix(N, U, (*low, 1), (*high, 1))
    c = mix(N, math_(N, 'MULTIPLY', (ns, 0), 0.3), c, (*[x * 0.4 for x in low], 1))
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Subsurface Weight': 0.15, 'Subsurface Scale': 0.004}))


def outline_zz(u):
    return np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 0.86)) ** 0.72 * (1 - 0.22 * u ** 6)


def outline_snake(u):
    # narrow at the soil, widest past the middle, then a drawn-out point
    body = 0.56 + 0.44 * np.sin(np.pi * np.clip(u / 0.92, 0, 1) * 0.62 + 0.12)
    tip = np.where(u > 0.72, np.clip(1 - ((u - 0.72) / 0.28) ** 1.9, 0.0, 1), 1.0)
    return body * tip


def outline_rubber(u):
    return np.maximum(0.0, np.sin(np.pi * np.clip(u, 0, 1) ** 0.92)) ** 0.60 * (1 - 0.35 * u ** 9)


def plant_zz(parent, z=SOIL_Z, seed=5, scale=1.0):
    rng = np.random.default_rng(seed)
    L, S = Leaves(14, 8), Tubes()
    stems = 10
    feet = []
    for i in range(stems):
        inner = i < 3
        az = 0.55 + i * 2.39996 + rng.uniform(-0.25, 0.25)
        rad = (0.012 if inner else 0.034) * rng.uniform(0.7, 1.15)
        base = np.array([math.cos(az) * rad, math.sin(az) * rad, z - 0.012])
        length = scale * (rng.uniform(0.36, 0.43) if inner else rng.uniform(0.25, 0.36))
        lean0 = rng.uniform(0.02, 0.10) if inner else rng.uniform(0.10, 0.24)
        lean1 = rng.uniform(0.30, 0.62) if inner else rng.uniform(0.62, 1.10)
        n = 48
        t = np.linspace(0, 1, n)
        tilt = lean0 + (lean1 - lean0) * t ** 1.7
        azz = az + rng.uniform(-0.25, 0.25) * t
        d = np.stack([np.sin(tilt) * np.cos(azz), np.sin(tilt) * np.sin(azz), np.cos(tilt)], 1)
        pts = base + np.cumsum(d, 0) * length / n
        r0 = rng.uniform(0.0040, 0.0050)
        feet.append((pts[0], d[0], r0))
        S.add(pts, lambda q, r0=r0: r0 * (1.25 - 0.95 * q ** 0.7) * (1 + 0.35 * math.exp(-((q - 0.04) / 0.07) ** 2)))
        young = 0.0 if rng.random() > 0.24 else rng.uniform(0.35, 0.75)
        roll = rng.choice([-1, 1]) * rng.uniform(0.35, 0.95) if inner else rng.uniform(-0.55, 0.55)
        q = 0.26 + rng.uniform(-0.03, 0.05)
        side = 1
        srnd = rng.uniform(0.1, 0.8)
        while q < 0.985:
            k = int(q * (n - 1))
            T = d[k]
            ca, sa = math.cos(roll), math.sin(roll)
            B0 = _unit(np.cross(np.array([0, 0, 1.0]), d[k]))
            B = _unit(B0 * ca + np.cross(T, B0) * sa)
            Nn = _unit(np.cross(B, T))
            if Nn[2] < 0:
                Nn = -Nn
            size = (0.62 + 0.55 * math.sin(math.pi * min(1, (q - 0.18) / 0.95) ** 0.9)) * scale
            Lf = 0.050 * size * rng.uniform(0.93, 1.07)
            ang = math.radians(rng.uniform(42, 56) - 16 * (1 - q))
            for s in ((side,) if q > 0.95 else (side, -side)):
                D = _unit(B * s * math.cos(ang) + T * math.sin(ang) + Nn * rng.uniform(0.05, 0.22))
                nn = _unit(Nn + B * (-s) * rng.uniform(0.18, 0.42) + rng.normal(0, 0.05, 3))
                off = 0.0 if s == side else 0.35 * length / 26
                L.add(pts[k] + T * off + B * s * 0.0012, D, nn, Lf, Lf * rng.uniform(0.44, 0.50), outline_zz,
                      droop=rng.uniform(0.25, 0.75), fold=rng.uniform(0.16, 0.34), wave=rng.uniform(0.01, 0.05), rnd=float(np.clip(srnd + rng.normal(0, 0.12), 0, 1)), age=young * (0.7 + 0.3 * q), phase=rng.uniform(0, 6))
            side = -side
            q += (0.0165 * scale / length) * rng.uniform(0.92, 1.1)
        # closing leaflet at the tip
        L.add(pts[-1], d[-1], _unit(np.cross(np.cross(np.array([0, 0, 1.0]), d[-1]), d[-1]) * -1), 0.036 * scale, 0.017 * scale, outline_zz, droop=0.3, fold=0.3, rnd=srnd, age=young)
    m = leaf_mat('leaf-zz', (0.0125, 0.050, 0.0100), (0.032, 0.108, 0.018), young=(0.10, 0.215, 0.022), rough=0.25, translucency=0.13, vein=0.22)
    L.build('zz-leaves', m, parent)
    S.build('zz-stems', stem_mat('stem-zz', (0.055, 0.092, 0.030), (0.060, 0.130, 0.024)), parent)
    return feet


def plant_snake(parent, z=SOIL_Z, seed=7, scale=1.0):
    rng = np.random.default_rng(seed)
    L = Leaves(44, 10)
    specs = [(0.00, 0.000, 0.43), (0.6, 0.020, 0.37), (2.5, 0.022, 0.40), (4.4, 0.021, 0.33), (1.6, 0.036, 0.27), (3.5, 0.036, 0.30), (5.4, 0.037, 0.24), (0.1, 0.043, 0.18), (2.9, 0.046, 0.155)]
    for i, (az, rad, ln) in enumerate(specs):
        az += rng.uniform(-0.2, 0.2)
        out = np.array([math.cos(az), math.sin(az), 0])
        base = out * rad + np.array([0, 0, z - 0.012])
        lean = 0.05 + rad * 4.2 + rng.uniform(-0.03, 0.05)
        D = _unit(np.array([0, 0, 1.0]) + out * lean)
        Nn = -out if rad > 0.005 else np.array([0.35, -1, 0])
        Nn = _unit(Nn + rng.normal(0, 0.22, 3) * np.array([1, 1, 0]))
        L.add(base, D, Nn, ln * scale, rng.uniform(0.050, 0.060) * scale * (0.72 + 0.7 * ln), outline_snake,
              droop=rng.uniform(-0.10, 0.16), fold=-0.42, cup=0.0, wave=0.035, twist=rng.uniform(-0.75, 0.75), rnd=float(rng.uniform(0, 1)), phase=rng.uniform(0, 6))
    m = leaf_mat('leaf-snake', (0.012, 0.036, 0.016), (0.026, 0.062, 0.026), rough=0.38, translucency=0.05, vein=0.10, margin=(0.52, 0.47, 0.10), bands=True)
    L.build('snake-leaves', m, parent, thickness=0.0022)


def plant_rubber(parent, z=SOIL_Z, seed=1, scale=1.0):
    rng = np.random.default_rng(seed)
    L, S, P, X = Leaves(26, 14), Tubes(16), Tubes(10), Tubes(12)
    for (bx, by, H, leaves, spin, leanx) in ((-0.006, 0.004, 0.300, 11, 0.5, -0.05), (0.018, 0.012, 0.205, 8, 2.1, 0.20)):
        H *= scale
        n = 60
        t = np.linspace(0, 1, n)
        trunk = np.stack([bx + leanx * H * t ** 1.4 + 0.004 * np.sin(t * 4), by - 0.005 * np.sin(t * 3.3), z - 0.012 + t * H], 1)
        S.add(trunk, lambda q: 0.0056 - 0.0024 * q)
        for i in range(leaves):
            q = 0.20 + 0.78 * (i / (leaves - 1)) ** 0.95
            k = int(q * (n - 1))
            az = spin + i * 2.39996 + rng.uniform(-0.2, 0.2)
            out = np.array([math.cos(az), math.sin(az), 0])
            rise = -0.05 + 1.55 * q ** 2.4
            D0 = _unit(out + np.array([0, 0, 0.55 + rise]))
            pl = (0.034 - 0.014 * q) * scale
            ps = trunk[k] + np.linspace(0, 1, 10)[:, None] * D0 * pl
            P.add(ps, lambda s: 0.0018 - 0.0004 * s)
            ln = (0.172 - 0.060 * q ** 2.6) * scale * rng.uniform(0.92, 1.06)
            D = _unit(out + np.array([0, 0, 0.18 + rise * 0.95]))
            Nn = _unit(np.array([0, 0, 1.0]) + out * (0.55 - 0.75 * q) + rng.normal(0, 0.16, 3))
            L.add(ps[-1], D, Nn, ln, ln * rng.uniform(0.53, 0.59), outline_rubber, droop=rng.uniform(1.00, 1.45) - 0.95 * q, fold=rng.uniform(0.10, 0.20), wave=rng.uniform(0.03, 0.06), rnd=float(rng.uniform(0.1, 0.9)), age=0.0, phase=rng.uniform(0, 6))
        sheath = trunk[-1] + np.linspace(0, 1, 14)[:, None] * np.array([0.10, 0.04, 1.0]) * 0.050 * scale
        X.add(sheath, lambda q: 0.0036 * (1 - q) ** 0.75 * (1 + 1.6 * q * (1 - q)) + 0.00015)
    m = leaf_mat('leaf-rubber', (0.0120, 0.042, 0.0135), (0.030, 0.088, 0.024), rough=0.19, translucency=0.06, vein=0.30, underside=(0.075, 0.075, 0.030))
    L.build('rubber-leaves', m, parent, thickness=0.0009)
    S.build('rubber-trunk', stem_mat('trunk', (0.075, 0.052, 0.034), (0.070, 0.095, 0.032), 0.6), parent)
    P.build('rubber-petioles', stem_mat('petiole', (0.090, 0.045, 0.026), (0.085, 0.090, 0.030)), parent)
    X.build('rubber-sheath', flat('sheath', rgb(0.20, 0.030, 0.022), 0.35), parent)


PLANTS = {'zz': plant_zz, 'snake': plant_snake, 'rubber': plant_rubber}


# ---------------------------------------------------------------- pebbles and soil
def pebbles(parent, n_shape=2.0, z=SOIL_Z, r_max=POT_R - WALL - 0.001, count=1500, seed=2, clear=None, clip=None):
    rng = np.random.default_rng(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    bv = np.array([v.co[:] for v in bm.verts])
    bf = np.array([[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    V, F, R, c = [], [], [], 0
    placed = 0
    while placed < count:
        x, y = rng.uniform(-r_max, r_max, 2)
        th = math.atan2(y, x)
        lim = r_max * float(superellipse(np.array([th]), n_shape)[0])
        if math.hypot(x, y) > lim - 0.0022:
            continue
        if clear is not None and clear(x, y):
            continue
        if clip is not None and not clip(x, y):
            placed += 1
            continue
        s = rng.uniform(0.0019, 0.0040)
        sc = s * rng.uniform(0.7, 1.25, 3) * np.array([1, 1, 0.72])
        a, b, g = rng.uniform(0, 6.28, 3)
        Rz = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
        Rx = np.array([[1, 0, 0], [0, math.cos(b * 0.2), -math.sin(b * 0.2)], [0, math.sin(b * 0.2), math.cos(b * 0.2)]])
        lump = 1 + 0.16 * np.sin(bv @ rng.normal(0, 2.2, 3) + g)[:, None]
        v = (bv * lump * sc) @ Rx.T @ Rz.T + np.array([x, y, z + rng.uniform(-0.0024, 0.0028)])
        V.append(v)
        F.append(bf + c)
        R.append(np.full(len(bv), rng.random()))
        c += len(bv)
        placed += 1
    N = Nodes('pebble')
    r = (N.n('ShaderNodeAttribute', attribute_name='rnd'), 'Fac')
    co = N.n('ShaderNodeTexCoord')
    col = ramp(N, r, [(0.0, (0.105, 0.098, 0.085)), (0.45, (0.235, 0.218, 0.188)), (0.8, (0.37, 0.35, 0.30)), (1.0, (0.165, 0.130, 0.098))])
    ns = noise(N, (co, 'Object'), 900, 4, 0.6)
    cc = mix(N, 0.5, (col, 0), (ramp(N, (ns, 0), [(0.3, (0.7,) * 3), (0.7, (1.1,) * 3)]), 0), 'MULTIPLY')
    m = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': cc, 'Roughness': 0.8}))
    mesh_obj('pebbles', np.concatenate(V), np.concatenate(F), m, True, parent, {'rnd': np.concatenate(R)})
    soil = solid_lathe('soil-top', [(0.0001, z - 0.02), (r_max, z - 0.02), (r_max, z - 0.0015), (0.0001, z - 0.0015)], n_shape, 128, flat('soil', rgb(0.022, 0.014, 0.009), 0.95, bump=0.8, bump_scale=700), parent)
    return soil


# ---------------------------------------------------------------- the pot
SHAPES = {'round': (2.0, 1.0), 'square': (4.6, 0.925)}


def pot_profiles(shape):
    n, k = SHAPES[shape]
    R = POT_R * k
    rb = R - 0.0065
    outer = [(rb, 0.0), (rb + 0.0004, 0.004)]
    outer += [(rb + (R - rb) * q, 0.004 + (POT_H - 0.004) * q) for q in np.linspace(0.05, 1, 18)]
    ri = R - WALL
    shell = outer + [(ri, POT_H), (ri - 0.0004, POT_H - 0.03), (rb - WALL, 0.012), (0.0004, 0.012), (0.0004, 0.0)]
    solid = [(rb, 0.0)] + outer[1:]
    return n, R, shell, solid


def pot(shape='round', fin='lime', plant='zz', level=0.62, lift=0.0, parent=None, plant_seed=None, with_plant=True, turn=0.0, peb_seed=2):
    """The product. `level` is water 0..1 in the cartridge, `lift` raises it in metres."""
    root = parent or empty('pot')
    n, R, shell, solid = pot_profiles(shape)
    mat = finish(fin)
    front = R if shape == 'round' else R
    body = lathe('casing', shell, n, 288, mat, root)
    # notch through the rim, then the window slot, both on the -Y face
    notch = prism('cut-notch', NOTCH_W, NOTCH_H * 2 + 0.004, 0.05, 0.0035, parent=root)
    notch.location = (0, -front + 0.004, POT_H + 0.002)
    slot = prism('cut-slot', WIN_W, WIN_Z1 - WIN_Z0, 0.05, parent=root)
    slot.location = (0, -front + 0.004, (WIN_Z0 + WIN_Z1) / 2)
    boolean(body, notch)
    boolean(body, slot)
    # one small tick beside the window: the refill mark
    tick = prism('cut-tick', 0.0052, 0.0012, 0.05, parent=root)
    tz = WIN_Z0 + (WIN_Z1 - WIN_Z0) * 0.16
    tick.location = (0.0100, -wall_r(R, tz) - 0.0242 + (0.0007 if shape == 'round' else 0.0), tz)
    boolean(body, tick)
    smooth_by_angle(body, 34)
    # foot: set back, so the pot sits on a thin shadow
    ft = solid_lathe('foot', [(R - 0.0135, -0.003), (R - 0.0135, 0.001)], n, 160, flat('foot', rgb(0.02, 0.02, 0.02), 0.8), root)
    ft.location.z = 0
    root.location.z = 0.003
    # ------------------------------------------------ cartridge
    cart = empty('cartridge', (0, 0, lift), root)
    cy = -front + WALL + CART_D / 2 + 0.0008
    build_cartridge(cart, cy, level, mat, shape, n, R, solid, front)
    # pale dock behind the cartridge
    dock = prism('dock', CART_W + 0.004, CART_Z1 - 0.018, 0.0012, 0.004, mat=flat('dock', rgb(0.62, 0.66, 0.60), 0.6), parent=root)
    dock.location = (0, cy + CART_D / 2 + 0.0016, (CART_Z1 + 0.018) / 2)
    if with_plant:
        yb = cy + CART_D / 2 + 0.0045
        pebbles(root, n, clear=lambda x, y: abs(x) < CART_W / 2 + 0.004 and y < yb, seed=peb_seed, r_max=R - WALL - 0.001)
        g = empty('plant', (0, 0.006, 0), root)
        PLANTS[plant](g, **({'seed': plant_seed} if plant_seed is not None else {}))
    root.rotation_euler.z = turn
    return root


def wall_r(R, z):
    """Outer radius of the tapered wall at height z."""
    rb = R - 0.0065
    return rb + (R - rb) * max(0.0, min(1.0, (z - 0.004) / (POT_H - 0.004)))


def cart_mat(level_z):
    """Milky clear plastic: pale where empty, cool green where there is water."""
    N = Nodes('cart')
    co = N.n('ShaderNodeTexCoord')
    sep = N.n('ShaderNodeSeparateXYZ', {0: (co, 'Object')})
    z = (sep, 'Z')
    wet = math_(N, 'LESS_THAN', z, level_z)
    depth = N.n('ShaderNodeMapRange', {'Value': z, 'From Min': CART_Z0, 'From Max': max(level_z, CART_Z0 + 0.004), 'To Min': 1.0, 'To Max': 0.0})
    water = mix(N, (depth, 0), (0.215, 0.320, 0.262, 1), (0.098, 0.182, 0.145, 1))
    c = mix(N, wet, (0.80, 0.83, 0.79, 1), water)
    band = math_(N, 'COMPARE', z, level_z - 0.0004, 0.00055)
    c = mix(N, math_(N, 'MULTIPLY', band, 0.85), c, (0.93, 0.98, 0.93, 1))
    rough = mix(N, wet, (0.34, 0.34, 0.34, 1), (0.10, 0.10, 0.10, 1))
    p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Subsurface Weight': 0.35, 'Subsurface Scale': 0.004, 'Coat Weight': 0.6, 'Coat Roughness': 0.06, 'IOR': 1.45})
    return N.surface(p)


def build_cartridge(cart, cy, level, mat, shape, n, R, solid, front):
    z0, z1 = CART_Z0, CART_Z1
    lz = z0 + (z1 - z0) * max(0.02, min(0.97, level))
    gap = WALL + 0.0012
    inner = [(wall_r(R, z) - gap, z) for z in np.linspace(z0, z1 + 0.0005, 12)]
    body = solid_lathe('cart-body', inner, n, 288, cart_mat(lz), cart)
    keep = prism('cart-keep', CART_W, z1 - z0, CART_D, 0.0045, 20, parent=cart)
    keep.location = (0, cy, (z0 + z1) / 2)
    boolean(body, keep, 'INTERSECT')
    smooth_by_angle(body, 40)
    # the window: a rib on the cartridge that fills the slit flush with the wall
    skin = [(wall_r(R, z) - 0.0004, z) for z in np.linspace(z0, z1 + 0.0005, 12)]
    rib = solid_lathe('cart-rib', skin, n, 288, bpy.data.materials['cart'], cart)
    top = z1 + 0.004
    rk = prism('rib-keep', WIN_W - 0.0007, top - WIN_Z0, 0.026, parent=cart)
    rk.location = (0, -front + 0.0105, (top + WIN_Z0) / 2 + 0.0004)
    boolean(rib, rk, 'INTERSECT')
    smooth_by_angle(rib, 40)
    # cap: cut from the pot's own outline, so it closes the notch flush
    cap = solid_lathe('cap', solid, n, 288, mat, cart)
    box = prism('cap-keep', NOTCH_W - 0.0010, NOTCH_H + 0.02, CART_D * 2 + 0.016, 0.0030, parent=cart)
    box.location = (0, cy - 0.006, POT_H - NOTCH_H + 0.0006 + (NOTCH_H + 0.02) / 2)
    boolean(cap, box, 'INTERSECT')
    scoop = bpy.data.objects.new('cap-scoop', bpy.data.meshes.new('cap-scoop'))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1)
    bm.to_mesh(scoop.data)
    bm.free()
    scoop.scale = (0.0105, 0.0052, 0.0030)
    scoop.location = (0, cy + 0.0005, POT_H)
    link(scoop, cart)
    boolean(cap, scoop)
    smooth_by_angle(cap, 34)
    tip = prism('cart-valve', 0.010, 0.010, 0.010, 0.005, 16, flat('valve', rgb(0.03, 0.035, 0.03), 0.5), cart)
    tip.rotation_euler.x = math.radians(90)
    tip.location = (0, cy, z0 - 0.004)


# ---------------------------------------------------------------- camera and output
def camera(loc, target, lens=58, fstop=2.0, focus=None, sensor=36.0, shift=(0, 0), fit='HORIZONTAL', sensor_h=24.0):
    cam = bpy.data.objects.get('cam')
    if cam is None:
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        link(cam)
        bpy.context.scene.camera = cam
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    c = cam.data
    c.lens, c.sensor_width, c.sensor_height, c.sensor_fit = lens, sensor, sensor_h, fit
    c.shift_x, c.shift_y = shift
    c.clip_start, c.clip_end = 0.01, 400
    c.dof.use_dof = fstop is not None
    if fstop is not None:
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = (Vector(focus if focus is not None else target) - Vector(loc)).length
    return cam


def area(name, loc, target, size, power, color=(1, 1, 1), spread=180, shape='RECTANGLE', visible=False):
    L = bpy.data.lights.new(name, 'AREA')
    L.shape, L.size, L.size_y = shape, size[0], size[1]
    L.energy, L.color, L.spread = power, color, math.radians(spread)
    o = bpy.data.objects.new(name, L)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = visible
    return link(o)


def world(color=(0.5, 0.5, 0.5), strength=0.2):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs['Color'].default_value = (*color, 1)
    bg.inputs['Strength'].default_value = strength
    return w


def project(points):
    """World points to 0..1 image positions (x right, y down), for page overlays."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    out = {}
    for k, p in points.items():
        c = world_to_camera_view(sc, sc.camera, Vector(p))
        out[k] = [round(c.x, 5), round(1 - c.y, 5)]
    return out


def render(path, w, h, samples=128, transparent=False, exposure=0.0):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.cycles.samples = samples
    sc.render.film_transparent = transparent
    sc.view_settings.exposure = exposure
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def pot_point(root, p):
    bpy.context.view_layer.update()
    return root.matrix_world @ Vector(p)
