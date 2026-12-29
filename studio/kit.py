"""Shared helpers for building and lighting things in Blender from code. All lengths are metres."""
import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector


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


def flat(name, color, rough=0.6, metal=0.0, spec=0.5, bump=0.0, bump_scale=300, coat=0.0, sheen=0.0):
    N = Nodes(name)
    inp = {'Base Color': color, 'Roughness': rough, 'Metallic': metal, 'Specular IOR Level': spec, 'Coat Weight': coat, 'Sheen Weight': sheen}
    if bump:
        co = N.n('ShaderNodeTexCoord')
        ns = noise(N, (co, 'Object'), bump_scale, 5, 0.6)
        inp['Normal'] = (N.n('ShaderNodeBump', {'Strength': bump, 'Distance': 0.001, 'Height': (ns, 0)}), 0)
    return N.surface(N.n('ShaderNodeBsdfPrincipled', inp))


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


def render(path, w, h, samples=128, transparent=False, exposure=0.0):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.cycles.samples = samples
    sc.render.film_transparent = transparent
    sc.view_settings.exposure = exposure
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


