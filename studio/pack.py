"""Packs the products, plants and rooms for the site's own small 3D engine.

    python studio/pack.py <out> <job>        c03 c08 parts chili basil mint tomato lettuce red sprout

<out> must hold leaves.json, leaves.png and leaves-n.webp (see leaves.py). For every corner
the file stores how much of the room's light reaches it (bare machine, and full of plants)
and how much of the machine's own light, worked out once by Cycles.
"""
import gzip
import json
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from devices import *  # noqa: E402,F401,F403
import plants  # noqa: E402

PLAIN, LEAF, SHELL, RIM, METAL, STEM, FRUIT, CALYX, PANEL, GLOSS, SPONGE, GLASS = range(12)
CLASS = {'white': (PLAIN, (0.80, 0.80, 0.79)), 'grey': (PLAIN, (0.36, 0.37, 0.38)), 'black': (GLOSS, (0.012, 0.012, 0.012)), 'print': (PLAIN, (0.10, 0.11, 0.12)), 'red': (GLOSS, (0.62, 0.02, 0.018)),
         'steel': (METAL, (0.72, 0.72, 0.73)), 'clear': (GLASS, (1, 1, 1)), 'panel': (PANEL, (0.80, 0.83, 0.86)), 'sponge': (SPONGE, (0.060, 0.045, 0.034)), 'root': (STEM, (0.74, 0.70, 0.58))}
SHELLS = ('body', 'cap3', 'cap8', 'arm3', 'arm8')


# ------------------------------------------------ collecting
def gather(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    bpy.context.view_layer.update()
    out = {k: [] for k in 'PNCKT'}
    at = 0
    for o in objs:
        if o.type != 'MESH' or o.hide_render:
            continue
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        n, nt = len(me.vertices), len(me.loop_triangles)
        co = np.empty(n * 3, np.float32)
        me.vertices.foreach_get('co', co)
        lo = np.empty(nt * 3, np.int32)
        me.loop_triangles.foreach_get('loops', lo)
        vi = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', vi)
        cn = np.empty(len(me.loops) * 3, np.float32)
        me.corner_normals.foreach_get('vector', cn)
        cn = cn.reshape(-1, 3)
        _, first, inv = np.unique(np.column_stack([vi, np.round(cn * 24).astype(np.int32)]), axis=0, return_index=True, return_inverse=True)
        M = np.array(o.matrix_world)
        v = vi[first]
        nn = (np.linalg.inv(M[:3, :3]).T @ cn[first].T).T
        k, c = CLASS[o.active_material.name.split('.')[0]]
        name = o.name.split('.')[0]
        if name in SHELLS:
            k = SHELL
        if name == 'rim':
            k = RIM
        out['P'].append((M[:3, :3] @ co.reshape(-1, 3)[v].T).T + M[:3, 3])
        out['N'].append(nn / (np.linalg.norm(nn, axis=1)[:, None] + 1e-9))
        out['C'].append(np.tile(c, (len(v), 1)))
        out['K'].append(np.full(len(v), k))
        out['T'].append(inv.reshape(-1)[lo].reshape(-1, 3) + at)
        at += len(v)
    return {k: np.concatenate(v) for k, v in out.items()}


# ------------------------------------------------ light
def plain_mat():
    m = bpy.data.materials.get('bake')
    if m:
        return m
    N = Nodes('bake')
    return N.surface(N.n('ShaderNodeBsdfDiffuse', {'Color': (N.n('ShaderNodeVertexColor', layer_name='alb'), 0)}))


def settle(name, a):
    me = bpy.data.meshes.new(name)
    me.from_pydata(a['P'].tolist(), [], a['T'].tolist())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    c = me.color_attributes.new('alb', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.column_stack([np.clip(a['C'], 0, 1), np.ones(len(a['P']))]).astype(np.float32).ravel())
    me.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT')
    me.materials.append(plain_mat())
    me.update()
    me.normals_split_custom_set_from_vertices(a['N'].tolist())
    return link(bpy.data.objects.new('B-' + name, me))


def bake(o, samples=256):
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.render.bake.target = 'VERTEX_COLORS'
    me = o.data
    me.color_attributes.active_color = me.color_attributes['lit']
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True
    sc.render.bake.use_pass_color = False
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    v = np.empty(len(me.vertices) * 4, np.float32)
    me.color_attributes['lit'].data.foreach_get('color', v)
    return v.reshape(-1, 4)[:, :3] @ [0.3, 0.59, 0.11]


def calm(v, T, rounds=1):
    for _ in range(rounds):
        acc, cnt = np.zeros_like(v), np.zeros(len(v))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(acc, T[:, a], v[T[:, b]])
            np.add.at(acc, T[:, b], v[T[:, a]])
            np.add.at(cnt, T[:, a], 1)
            np.add.at(cnt, T[:, b], 1)
        v = v * 0.55 + 0.45 * acc / np.maximum(cnt, 1)
    return v


# strength of the panel while baking; the larger lamp of the C08 gives the same light with less
LAMP = {'c03': 22.0, 'c08': 13.0}
_lamp = [LAMP['c03']]


def room_light():
    world((1, 1, 1), 1.0)
    light_up(0.0)


def lamp_light():
    world((0, 0, 0), 0.0)
    light_up(_lamp[0])


def table(z=0.0, col=(0.16, 0.10, 0.065)):
    return mesh_obj('table', [(-1.6, -1, z), (1.6, -1, z), (1.6, 0.6, z), (-1.6, 0.6, z)], [(0, 1, 2, 3)], flat('table', rgb(*col), 0.7))


def sponge(x, y, z, parent=None):
    m = bpy.data.materials.get('sponge') or flat('sponge', rgb(*CLASS['sponge'][1]), 0.95)
    o = turn('sponge', [(0.0105, -0.0300), (0.0137, 0.0040), (0.0132, 0.0054, 0.001), (0.0002, 0.0058)], m, parent, 26, caps=False)
    o.location = (x, y, z)
    return o


MIX3 = ['chili', 'chili', 'chili']
MIX8 = ['lettuce', 'red', 'basil', 'lettuce', 'tomato', 'chili', 'mint', 'basil']


def planted(sheet, spots, z, kinds, skip=()):
    made = []
    for i, (x, y, t) in enumerate(spots):
        if i in skip:
            made.append(None)
            continue
        k = kinds[i]
        o = plants.to_blender(plants.grow(k, sheet), sheet, f'plant{i}')
        o.location, o.rotation_euler.z = (x, y, z + 0.0056), math.radians(out_turn(x, y))
        made.append(o)
    return made


def out_turn(x, y):
    """Every plant leans away from the middle of the machine: -Y of the plant points outwards."""
    return math.degrees(math.atan2(y, x * 0.35)) + 90 if abs(x) + abs(y) > 1e-6 else 0.0


# ------------------------------------------------ writing
def yup(v):
    return np.column_stack([v[:, 0], v[:, 2], -v[:, 1]])


class Pack:
    def __init__(self):
        self.head, self.data, self.size = {'nodes': []}, [], 0

    def put(self, arr):
        a = np.ascontiguousarray(arr)
        d = np.diff(a.astype(np.int64), axis=0, prepend=np.zeros((1,) + a.shape[1:], np.int64)).astype(a.dtype)
        cols = d.T.copy() if d.ndim > 1 else d.copy()
        b = np.ascontiguousarray(np.frombuffer(np.ascontiguousarray(cols).tobytes(), np.uint8).reshape(-1, a.dtype.itemsize).T).tobytes()
        at = self.size
        self.data.append(b)
        self.size += len(b)
        return [at, {'int16': 'h', 'int8': 'b', 'uint8': 'B', 'uint16': 'H', 'uint32': 'I'}[a.dtype.name], a.shape[1] if a.ndim > 1 else 1, len(a)]

    def mesh(self, name, a, light, meta=None):
        """light: room (bare), room (planted), lamp."""
        T = a['T']
        flat_ = T.ravel()
        _, first = np.unique(flat_, return_index=True)
        seq = flat_[np.sort(first)]
        re = np.zeros(len(a['P']), int)
        re[seq] = np.arange(len(seq))
        T = re[T]
        P, N = yup(a['P'])[seq], yup(a['N'])[seq]
        lo, hi = P.min(0), P.max(0)
        k = float((hi - lo).max()) / 2 / 32000
        mid = (lo + hi) / 2
        birth = a['B'][seq] if 'B' in a else np.zeros(len(P))
        node = {'n': name, 'mid': [round(float(x), 6) for x in mid], 's': k}
        node['pos'] = self.put(np.column_stack([np.round((P - mid) / k), np.round(np.clip(birth, 0, 1) * 30000)]).astype(np.int16))
        node['nrm'] = self.put(np.column_stack([np.round(N * 127), a['K'][seq]]).astype(np.int8))
        enc = lambda v: np.round(np.sqrt(np.clip(v, 0, 2) / 2) * 255).astype(np.uint8)
        node['lit'] = self.put(np.column_stack([enc(l[seq]) for l in light]))
        node['alb'] = self.put(np.round(np.clip(a['C'][seq], 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
        if 'UV' in a:
            node['uv'] = self.put(np.round(np.clip(a['UV'][seq], 0, 1.5) / 1.5 * 65535).astype(np.uint16))
            node['piv'] = self.put(np.round((yup(a['Q'])[seq] - mid) / k).astype(np.int16))
        node['idx'] = self.put(T.ravel().astype(np.uint16 if len(P) < 65536 else np.uint32))
        node.update(meta or {})
        self.head['nodes'].append(node)
        print(f'  {name}: {len(P)} corners, {len(T)} triangles', flush=True)

    def write(self, path):
        h = json.dumps(self.head, separators=(',', ':')).encode()
        h += b' ' * (-len(h) % 4)
        with open(path, 'wb') as f:
            f.write(gzip.compress(struct.pack('<I', len(h)) + h + b''.join(self.data), 9, mtime=0))
        print(os.path.basename(path), round(os.path.getsize(path) / 1024), 'KB', flush=True)


# ------------------------------------------------ jobs
def under(o):
    return [o, *o.children_recursive]


def named(root, *names):
    return [o for o in root.children_recursive if o.name.split('.')[0] in names]


def web():
    DETAIL[0], ROUND[0] = 0.5, 2


def device(out, which):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    _lamp[0] = LAMP[which]
    if which == 'c03':
        r, spots, z, kinds = c03(domes=False), SPOTS3, 0.1046, MIX3
    else:
        r, spots, z, kinds = c08(domes=False), SPOTS8, 0.0918, MIX8
        # the dark rings of the black version, shown only there
        extra = empty('dark', parent=r)
        for i, (rad, reach) in enumerate(TUBES[:3]):
            k = turn(f'joint{i + 1}', [(rad + 0.0004, TOP8 + reach - 0.0016), (rad + 0.0008, TOP8 + reach - 0.0014), (rad + 0.0008, TOP8 + reach + 0.0002), (rad - 0.0006, TOP8 + reach + 0.0003)], mats()('black'), extra, 36, caps=False)
            k.location.y = POLE8
    for i, (x, y, _) in enumerate(spots):
        sponge(x, y, z)
    table()
    pl = planted(out, spots, z, kinds)
    names = {'base': under(named(r, 'base')[0]) + named(r, 'tube1', 'pin1', 'gauge-foot')}
    for i in (2, 3, 4):
        names[f'tube{i}'] = named(r, f'tube{i}', f'pin{i}')
    names['head'] = under(named(r, 'head')[0])
    names['float'] = named(r, 'float')
    names['gauge'] = named(r, 'gauge-skin')
    if which == 'c08':
        for i in (1, 2, 3):
            names[f'joint{i}'] = named(r, f'joint{i}')
    got = {k: gather(v) for k, v in names.items()}
    for v in names.values():
        for o in v:
            o.hide_render = True
    # the light itself must stay visible for the lamp's own light
    glow = named(r, 'panel3', 'panel8')[0]
    boxes = {k: settle(k, a) for k, a in got.items()}
    for k in ('gauge',):
        boxes[k].visible_shadow = False
        boxes[k].visible_diffuse = False
    pack = Pack()
    res = {k: [] for k in got}
    for state in ('bare', 'full', 'lamp'):
        for o in pl:
            o.hide_render = state == 'bare'
        glow.hide_render = state != 'lamp'
        (lamp_light if state == 'lamp' else room_light)()
        for k, o in boxes.items():
            # large smooth surfaces show every bit of grain, so they get many samples and a gentle blur
            v = calm(bake(o, 900 if state != 'lamp' else 1200), got[k]['T'], 4)
            if k == 'head' and state == 'lamp':
                # the arm runs into the housing; light caught in there must not colour the outside
                a = got[k]
                v = np.where((a['K'] == SHELL) & (a['P'][:, 2] > a['P'][a['K'] == PANEL][:, 2].max() + 0.002), np.minimum(v, 0.03), v)
            res[k].append(v)
    for k, a in got.items():
        pack.mesh(k, a, res[k])
    pack.head['spots'] = [[round(x, 5), round(z, 5), round(-y, 5), round(math.radians(t), 4), round(math.radians(out_turn(x, y)), 4)] for x, y, t in spots]
    pack.head['reach'] = [t[1] for t in TUBES] + [RISE]
    pack.head['top'] = TOP3 if which == 'c03' else TOP8
    pack.write(os.path.join(out, which + '.bin'))
    # what the machine and its plants do to the table and the wall behind: open sky, own light
    maps(out, which, boxes, pl, glow)


def maps(out, which, boxes, pl, glow):
    """Two squares side by side: table (2 x 2 m around the machine) and wall. Red = room light left, green = own light."""
    from PIL import Image
    sc = bpy.context.scene
    n = 256
    planes = []
    t = bpy.data.objects['table']
    t.hide_render = True
    white = flat('paint', rgb(0.55, 0.52, 0.47), 1.0, spec=0.0)
    wood = flat('board', rgb(0.16, 0.10, 0.065), 1.0, spec=0.0)
    for nm, vs, m in (('T', [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], wood), ('W', [(-1, 0.55, 0), (1, 0.55, 0), (1, 0.55, 2), (-1, 0.55, 2)], white)):
        o = mesh_obj(nm, vs, [(0, 1, 2, 3)], m)
        uv = o.data.uv_layers.new(name='uv')
        for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            l.uv = c
        planes.append(o)
    img = bpy.data.images.new('target', n, n, float_buffer=True)
    pic = np.zeros((n, n * 2, 3), np.float32)
    sc.render.bake.target = 'IMAGE_TEXTURES'
    sc.render.bake.margin = 0
    for ch, state in enumerate(('full', 'lamp')):
        glow.hide_render = state != 'lamp'
        (lamp_light if state == 'lamp' else room_light)()
        for i, o in enumerate(planes):
            for p in planes:
                nt = p.active_material.node_tree
                nd = nt.nodes.get('T') or nt.nodes.new('ShaderNodeTexImage')
                nd.name, nd.image = 'T', img
                nt.nodes.active = nd
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            sc.cycles.samples = 384 if state == 'full' else 1400
            sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True
            sc.render.bake.use_pass_color = False
            got = {}
            for shown in ((True, False) if state == 'full' else (True,)):
                for b in [*boxes.values(), *pl]:
                    b.hide_render = not shown
                bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
                px = np.empty(n * n * 4, np.float32)
                img.pixels.foreach_get(px)
                got[shown] = px.reshape(n, n, 4)[..., :3] @ [0.3, 0.59, 0.11]
            for b in [*boxes.values(), *pl]:
                b.hide_render = False
            v = got[True] / np.maximum(got[False], 1e-3) if state == 'full' else got[True]
            # a little blur: this light is soft by nature, the grain is not
            for _ in range(2 if state == 'full' else 6):
                p = np.pad(v, 1, mode='edge')
                v = (p[1:-1, 1:-1] * 4 + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
            pic[:, i * n:(i + 1) * n, ch] = v
    pic[..., 0] = np.clip(pic[..., 0], 0, 1)
    pic[..., 1] = np.sqrt(np.clip(pic[..., 1], 0, 2) / 2)
    Image.fromarray((pic[::-1] * 255).round().clip(0, 255).astype(np.uint8)).save(os.path.join(out, which + '-light.webp'), quality=90, method=6)
    print(which + '-light.webp', os.path.getsize(os.path.join(out, which + '-light.webp')) // 1024, 'KB; own light at the foot', round(float(pic[n // 2, n // 2 - 40, 1] ** 2 * 2), 3))


def crop(out, kind):
    """One plant, lit where it will stand: in front of two others under the C03's light."""
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    r = c03(domes=False, up=1.0 if kind != 'sprout' else 0.15)
    table()
    for x, y, _ in SPOTS3:
        sponge(x, y, 0.1046)
    pl = planted(out, SPOTS3, 0.1046, [kind] * 3, skip=(0,)) if kind != 'sprout' else []
    a = plants.grow(kind, out)
    if kind == 'red':
        a = plants.grow('red', out)
    x, y, _ = SPOTS3[0]
    t = math.radians(out_turn(x, y))
    R = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    b = dict(a)
    b['P'], b['N'] = a['P'] @ R.T + [x, y, 0.1102], a['N'] @ R.T
    b['C'] = np.where((a['K'] == LEAF)[:, None], (0.07, 0.17, 0.03), np.clip(a['C'], 0, 1))
    o = settle(kind, b)
    res = []
    for state in ('full', 'lamp'):
        (lamp_light if state == 'lamp' else room_light)()
        res.append(calm(bake(o, 256), b['T']))
    del r, pl
    pack = Pack()
    pack.mesh(kind, a, [res[0], res[0], res[1]], {'tall': round(float(a['P'][:, 2].max()), 4)})
    pack.write(os.path.join(out, kind + '.bin'))


def props(out):
    """Everyday things: a desk has a notebook, a pencil and a cup; a kitchen has a bowl, a board and a lemon."""
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    mats()
    CLASS.update({'cover': (PLAIN, (0.052, 0.085, 0.068)), 'paper': (PLAIN, (0.74, 0.71, 0.63)), 'band2': (PLAIN, (0.60, 0.55, 0.24)), 'lead': (GLOSS, (0.60, 0.40, 0.05)), 'tip': (PLAIN, (0.50, 0.34, 0.20)), 'clayware': (GLOSS, (0.42, 0.40, 0.36)),
                  'glaze': (GLOSS, (0.62, 0.60, 0.55)), 'coffee': (GLOSS, (0.020, 0.010, 0.006)), 'lemon': (GLOSS, (0.84, 0.50, 0.020)), 'boardwood': (PLAIN, (0.30, 0.17, 0.085)), 'tom': (GLOSS, (0.62, 0.028, 0.012)), 'sepal': (PLAIN, (0.08, 0.18, 0.035))})
    M = {k: flat(k, rgb(*CLASS[k][1]), 0.5) for k in ('cover', 'paper', 'band2', 'lead', 'tip', 'clayware', 'glaze', 'coffee', 'lemon', 'boardwood', 'tom', 'sepal')}
    G = {k: empty(k) for k in ('notebook', 'pencil', 'cup', 'bowl', 'board', 'citrus')}
    slab('nb1', 0.130, 0.190, 0.0, 0.0022, 0.006, M['cover'], G['notebook'], edge=0.0008)
    slab('nb2', 0.126, 0.186, 0.0022, 0.0128, 0.004, M['paper'], G['notebook'], (0.001, 0), edge=0.0004)
    slab('nb3', 0.130, 0.190, 0.0128, 0.0152, 0.006, M['cover'], G['notebook'], edge=0.0010)
    slab('nb4', 0.0045, 0.1912, 0.0004, 0.0156, 0.001, M['band2'], G['notebook'], (0.050, 0), edge=0.0003)
    p = turn('pc', [(0.0, -0.072), (0.0034, -0.0715), (0.0034, 0.060), (0.0008, 0.0735), (0.0, 0.074)], M['lead'], G['pencil'], 12, caps=False, angle=30)
    p.rotation_euler = (math.radians(90), 0, 0)
    p.location.z = 0.0034
    turn('cp', [(0.0002, 0.0014), (0.0205, 0.0014, 0.001), (0.0225, 0.0, 0.0008), (0.0330, 0.0170, 0.016), (0.0362, 0.0580, 0.02), (0.0366, 0.0640, 0.0008), (0.0346, 0.0640, 0.0008), (0.0338, 0.0540, 0.01), (0.0310, 0.0200, 0.014), (0.0002, 0.0080)], M['glaze'], G['cup'], 56, caps=False)
    turn('cf', [(0.0344, 0.0530), (0.0002, 0.0530)], M['coffee'], G['cup'], 40, caps=False)
    h = np.array([[0.0345 + 0.0205 * math.sin(a), 0, 0.0350 + 0.0165 * math.cos(a)] for a in np.linspace(0.12, math.pi - 0.12, 11)])
    T = Tubes(8)
    T.add(h, lambda q: 0.0038)
    T.build('hd', M['glaze'], G['cup'])
    turn('bw', [(0.0002, 0.0035), (0.0300, 0.0030), (0.0330, 0.0, 0.001), (0.0370, 0.0, 0.001), (0.0600, 0.0200, 0.03), (0.0780, 0.0560, 0.02), (0.0800, 0.0600, 0.001), (0.0772, 0.0600, 0.001), (0.0740, 0.0520, 0.02), (0.0560, 0.0220, 0.03), (0.0002, 0.0090)], M['clayware'], G['bowl'], 72, caps=False)
    r = np.random.default_rng(5)
    done = []
    for _ in range(400):
        q = r.uniform(0.0128, 0.0150)
        a, d, lv = r.uniform(0, 6.28), r.uniform(0, 0.056), r.integers(0, 3)
        z = 0.020 + 0.0205 * lv + (d / 0.06) ** 2 * 0.010
        c = np.array([d * math.cos(a), d * math.sin(a), z])
        if d > 0.030 + 0.011 * lv + 0.012 or any(np.linalg.norm(c - o) < (q + w) * 0.90 for o, w in done) or (lv == 2 and d > 0.034):
            continue
        done.append((c, q))
        ax = unit3(r.normal(0, 0.7, 2).tolist() + [1.0])
        t = np.linspace(0.02, math.pi - 0.02, 9)
        o = lathe('tm', list(zip(np.sin(t) * q, -np.cos(t) * q * 0.93)), 2.0, 14, M['tom'], G['bowl'], closed=False)
        o.location, o.rotation_euler = c, Vector(ax).to_track_quat('Z', 'Y').to_euler()
        for k in range(5):
            b = k * 1.2566
            s = mesh_obj('sp', [(math.cos(b + 0.3) * q * 0.12, math.sin(b + 0.3) * q * 0.12, q * 0.95), (math.cos(b - 0.3) * q * 0.12, math.sin(b - 0.3) * q * 0.12, q * 0.95), (math.cos(b) * q * 0.72, math.sin(b) * q * 0.72, q * 0.86)], [(0, 1, 2)], M['sepal'], True, G['bowl'])
            s.location, s.rotation_euler = o.location, o.rotation_euler
    slab('bd', 0.300, 0.190, 0.0, 0.0170, 0.026, M['boardwood'], G['board'], edge=0.0030)
    for (x, y, tl, sz) in ((0.0, 0.0, 14, 1.0), (0.062, 0.026, -40, 0.93)):
        t = np.linspace(0, 1, 13)
        w = np.array([0.0, 0.0075, 0.0150, 0.0225, 0.0262, 0.0280, 0.0284, 0.0278, 0.0258, 0.0215, 0.0132, 0.0060, 0.0]) * sz
        o = lathe('le', list(zip(np.maximum(w, 0.0001), (t - 0.5) * 0.074 * sz)), 2.0, 24, M['lemon'], G['citrus'], closed=False)
        o.rotation_euler = (math.radians(86), 0, math.radians(tl))
        o.location = (x, y, 0.0282 * sz)
    table()
    got = {k: gather(under(g)) for k, g in G.items()}
    for g in G.values():
        for o in under(g):
            o.hide_render = True
    pack = Pack()
    room_light()
    for k, a in got.items():
        o = settle(k, a)
        v = calm(bake(o, 256), a['T'])
        pack.mesh(k, a, [v, v, np.full(len(v), 0.10) * np.clip(a['N'][:, 2] * 0.5 + 0.5, 0, 1)])
        o.hide_render = True
    pack.write(os.path.join(out, 'props.bin'))


def store(out, name, groups, own=None):
    """Lights each group alone on a table and writes them into one file."""
    table()
    got = {k: gather(under(g)) for k, g in groups.items()}
    for g in groups.values():
        for o in under(g):
            o.hide_render = True
    pack = Pack()
    room_light()
    for k, a in got.items():
        o = settle(k, a)
        v = calm(bake(o, 256), a['T'])
        pack.mesh(k, a, [v, v, (own or {}).get(k, np.full(len(v), 0.05))])
        o.hide_render = True
    pack.write(os.path.join(out, name + '.bin'))


PAPER_, BRAND_ = (0.76, 0.74, 0.67), (0.052, 0.150, 0.062)      # the green of the logo, as print on card


def shelf(out):
    """What a refill consists of. Plug, basket and dome follow the pictures; bottle and packet are plain stand-ins."""
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    mats()
    CLASS.update({'plugfoam': (SPONGE, (0.082, 0.062, 0.046)), 'dark': (GLOSS, (0.014, 0.010, 0.008)), 'hdpe': (GLOSS, (0.105, 0.135, 0.105)), 'lidded': (GLOSS, (0.030, 0.036, 0.030)), 'label': (PLAIN, PAPER_), 'stripe': (PLAIN, BRAND_), 'sheet': (PLAIN, PAPER_), 'green': (PLAIN, (0.20, 0.27, 0.17)), 'grain': (GLOSS, (0.060, 0.036, 0.022))})
    M = {k: flat(k, rgb(*CLASS[k][1]), 0.6) for k in ('plugfoam', 'dark', 'hdpe', 'lidded', 'label', 'stripe', 'sheet', 'green', 'grain')}
    G = {k: empty(k) for k in ('plug', 'bottle', 'packet', 'seeds')}
    r = np.random.default_rng(4)
    prof = [(0.0002, 0.0), (0.0112, 0.0), (0.0124, 0.0016), (0.0128, 0.012), (0.0131, 0.030), (0.0133, 0.0418), (0.0124, 0.0432), (0.0036, 0.0434), (0.0030, 0.0400), (0.0026, 0.0330), (0.0002, 0.0325)]
    o = lathe('pg', rounded(prof), 2.0, 34, M['plugfoam'], G['plug'], closed=False)
    for v in o.data.vertices:            # torn foam is never a clean cylinder
        d = math.hypot(v.co.x, v.co.y)
        if d > 0.004:
            k = 1 + r.normal(0, 0.017)
            v.co.x, v.co.y, v.co.z = v.co.x * k, v.co.y * k, v.co.z + r.normal(0, 0.00028)
    turn('bt', [(0.0002, 0.0), (0.0275, 0.0), (0.0305, 0.0020, 0.002), (0.0310, 0.0880, 0.006), (0.0300, 0.0980, 0.008), (0.0165, 0.1140, 0.010), (0.0150, 0.1240), (0.0002, 0.1240)], M['hdpe'], G['bottle'], 60, caps=False)
    turn('bl', [(0.0312, 0.0180), (0.0314, 0.0182), (0.0314, 0.0800), (0.0312, 0.0802)], M['label'], G['bottle'], 60, caps=False)
    turn('bs', [(0.0315, 0.0300), (0.0316, 0.0301), (0.0316, 0.0420), (0.0315, 0.0421)], M['stripe'], G['bottle'], 60, caps=False)
    turn('bc', [(0.0178, 0.1160, 0.0004), (0.0182, 0.1170), (0.0180, 0.1370, 0.0016), (0.0002, 0.1380)], M['lidded'], G['bottle'], 48, caps=False)
    # a flat paper bag, leaning a little
    nx, nz, w, h = 12, 16, 0.070, 0.098
    for side in (-1, 1):
        for z0, z1, m in ((0.0, 0.30, 'sheet'), (0.30, 0.60, 'green'), (0.60, 1.0, 'sheet')):
            V, F = [], []
            rows = np.linspace(z0, z1, max(3, int(nz * (z1 - z0)) + 1))
            for q in rows:
                for i in range(nx + 1):
                    u = i / nx * 2 - 1
                    b = 0.0038 * (1 - u ** 4) * math.sin(math.pi * min(1, q / 0.92)) ** 0.7 if q < 0.92 else 0.0
                    V.append((u * w / 2, side * (0.0003 + b) + 0.0004 * math.sin(u * 7 + q * 5) - 0.150 * q * h * -1.0, q * h * 0.989))
            n = nx + 1
            for j in range(len(rows) - 1):
                for i in range(nx):
                    a = j * n + i
                    f = (a, a + 1, a + n + 1, a + n)
                    F.append(f if side < 0 else f[::-1])
            mesh_obj('pk', V, F, M[m], True, G['packet'])
    for _ in range(46):
        x, y = r.normal(0, 0.017), r.normal(0, 0.009)
        s = rounded_box('sd', (0.0024, 0.0017, 0.0014), 0.0006, M['grain'], (x, y, 0.0007), (0, 0, r.uniform(0, 3.1)), 1, G['seeds'])
        s.modifiers.clear()
    store(out, 'shelf', G)


def logo(name):
    """One list of shapes from lib/logo.ts, the only place where the logo is drawn."""
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib/logo.ts')).read()
    body = re.search(r'export const ' + name + r' = \[\n(.*?)\n\];', src, re.S)[1]
    return re.findall(r"'(M[^']+)'", body) or [tuple(map(float, r.split(','))) for r in re.findall(r'\[([\d., ]+)\]', body)]


def outline(d, n=5):
    """Points along an SVG path with the commands M L H V Q C z."""
    P = []
    for c, a in re.findall(r'([MLHVQC])([^MLHVQCz]*)', d):
        v = [float(t) for t in re.findall(r'-?[\d.]+', a)]
        if c == 'H':
            P += [(x, P[-1][1]) for x in v]
        elif c == 'V':
            P += [(P[-1][0], y) for y in v]
        elif c in 'ML':
            P += list(zip(v[::2], v[1::2]))
        else:
            k = 4 if c == 'Q' else 6
            for o in range(0, len(v), k):
                B = [P[-1]] + list(zip(v[o:o + k:2], v[o + 1:o + k:2]))
                w = {3: (1, 2, 1), 4: (1, 3, 3, 1)}[len(B)]
                for t in np.linspace(0, 1, n + 1)[1:]:
                    f = [w[i] * t ** i * (1 - t) ** (len(B) - 1 - i) for i in range(len(B))]
                    P.append((sum(q * b[0] for q, b in zip(f, B)), sum(q * b[1] for q, b in zip(f, B))))
    return P


def box(out):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    mats()
    CLASS.update({'kraft': (PLAIN, (0.36, 0.235, 0.135)), 'inside': (PLAIN, (0.42, 0.29, 0.18)), 'band': (PLAIN, BRAND_), 'sheet': (PLAIN, PAPER_), 'sandy': (PLAIN, (0.60, 0.41, 0.22)), 'copper': (PLAIN, (0.50, 0.185, 0.062))})
    M = {k: flat(k, rgb(*CLASS[k][1]), 0.85) for k in ('kraft', 'inside', 'band', 'sheet', 'sandy', 'copper')}
    G = {k: empty(k) for k in ('cover', 'card')}
    w, h, t, c = 0.196, 0.372, 0.0032, 0.018
    for i in range(4):
        a = i * math.pi / 2
        for m, off in (('kraft', 0.0), ('inside', -t)):
            x, y = math.sin(a) * (w / 2 + off), -math.cos(a) * (w / 2 + off)
            nx, nz = 6, 10
            V = [((u - 0.5) * (w + 2 * off), 0, q * h) for q in np.linspace(0, 1, nz + 1) for u in np.linspace(0, 1, nx + 1)]
            F = []
            for j in range(nz):
                for k in range(nx):
                    p = j * (nx + 1) + k
                    f = (p, p + 1, p + nx + 2, p + nx + 1)
                    F.append(f if m == 'kraft' else f[::-1])
            o = mesh_obj('sd', V, F, M[m], False, G['cover'])
            o.rotation_euler.z, o.location = a, (x, y + c, 0)
        b = mesh_obj('bd', [((u - 0.5) * (w + 0.0012), 0, q) for q in (0.150, 0.186) for u in (0, 1)], [(0, 1, 3, 2)], M['band'], False, G['cover'])
        b.rotation_euler.z, b.location = a, (math.sin(a) * (w / 2 + 0.0006), -math.cos(a) * (w / 2 + 0.0006) + c, 0)
    for z, m, f in ((h, 'kraft', 1), (h - t, 'inside', -1)):
        n = 7
        V = [((u - 0.5) * w, (v - 0.5) * w + c, z) for v in np.linspace(0, 1, n) for u in np.linspace(0, 1, n)]
        F = [(j * n + k, j * n + k + 1, (j + 1) * n + k + 1, (j + 1) * n + k)[::f] for j in range(n - 1) for k in range(n - 1)]
        mesh_obj('tp', V, F, M[m], False, G['cover'])
    mesh_obj('tape', [(-0.024, -w / 2 + c, h + 0.0004), (0.024, -w / 2 + c, h + 0.0004), (0.024, w / 2 + c, h + 0.0004), (-0.024, w / 2 + c, h + 0.0004)], [(0, 1, 2, 3)], M['band'], False, G['cover'])
    for s in (-1, 1):
        V, F, n = [], [], 6
        for q in np.linspace(0, 1, n):
            for u in (-0.5, 0.5):
                V.append((u * 0.092, s * (0.020 * (1 - q) + 0.0004), q * 0.062))
        for j in range(n - 1):
            f = (2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2)
            F.append(f if s < 0 else f[::-1])
        mesh_obj('cd', V, F, M['sheet'], True, G['card'])
    # the mark of the brand, printed on the front
    def print_on(points, m, lift):
        area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(points, points[1:] + points[:1]))
        points = points if area < 0 else points[::-1]           # y runs down in the drawing
        P = [((x - 914) * 2.9e-5, 0.0475 - (y - 36) * 2.9e-5) for x, y in points]
        mesh_obj('mk', [(u, -(0.020 * (1 - v / 0.062) + lift), v) for u, v in P], [tuple(range(len(P)))], M[m], False, G['card'])
    for name, m in (('SAND', 'sandy'), ('COPPER', 'copper'), ('CHANNELS', 'band'), ('LEAVES', 'band')):
        for d in logo(name):
            print_on(outline(d), m, 0.0009)
    for x, y, ro, ri in logo('NODES'):
        for q, m, lift in ((ro, 'copper', 0.0011), (ri, 'band', 0.0013)):
            print_on([(x + q * math.cos(a), y + q * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], m, lift)
    store(out, 'box', G)


def unit3(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def roots():
    """Thin white threads below the sponge."""
    p = plants.Plant(21, {'leaves': [], 'cols': 1, 'rows': 1})
    for i in range(46):
        a, d = p.rng.uniform(0, 6.28), p.rng.uniform(0.002, 0.0105)
        st = p.branch((d * math.cos(a), d * math.sin(a), -0.030), (p.rng.normal(0, 0.16), p.rng.normal(0, 0.16), -1), p.rng.uniform(0.018, 0.052), -0.2, 6, 0.02)
        p.tube(st, 0.00042, 0.00016, 0.0, 1.0, (0.80, 0.76, 0.64), 3)
    return p.arrays()


def parts(out):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    web()
    m = mats()
    b = basket(None, (0, 0, 0), 0, m)
    d = dome(None, (0, 0, 0), m)
    sp = sponge(0, 0, 0)
    got = {'basket': gather(under(b)), 'dome': gather(under(d)), 'sponge': gather([sp])}
    ro = roots()
    for o in list(bpy.data.objects):
        o.hide_render = True
    # a lid around it, so the ring is lit as it will be
    lid = turn('lidring', [(0.0200, -0.02), (0.0200, 0.0), (0.0600, 0.0)], m('grey'), None, 40, caps=False)
    del lid
    pack = Pack()
    room_light()
    for k, a in got.items():
        o = settle(k, a)
        o.visible_shadow = k != 'dome'
        v = calm(bake(o, 700), a['T'], 2)
        if k == 'dome':
            v = np.ones_like(v)
        if k == 'basket':       # thin plastic lets light through; its underside is never black
            v = np.maximum(v, 0.30)
        pack.mesh(k, a, [v, v, v * 0.8])
        o.hide_render = k == 'dome'
    one = np.full(len(ro['P']), 0.75)
    pack.mesh('roots', ro, [one, one, one * 0.4])
    pack.write(os.path.join(out, 'parts.bin'))


if __name__ == '__main__':
    out, job = sys.argv[1], sys.argv[2]
    if job in ('c03', 'c08'):
        device(out, job)
    elif job == 'parts':
        parts(out)
    elif job in ('props', 'shelf', 'box'):
        {'props': props, 'shelf': shelf, 'box': box}[job](out)
    else:
        crop(out, job)
