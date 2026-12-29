"""Studio turntable of the tracked platform, one ring of frames per rear tool,
plus the top view used by the field cursor.

    python studio/machine.py <out> [proof|turn|cursor] [tool ...]

Geometry comes from studio/machine/rover.ts through studio/machine/export.mjs
(cache/rover.json). It is a concept model, not an engineering drawing.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

CACHE = os.environ.get('MT_CACHE', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache'))
TOOLS = ['bare', 'boom', 'blade', 'rotor']
FRAMES = 40
SIZE = (1200, 760)
PIVOT = -0.22


def dusty(name, color, rough, metal=0.0, coat=0.0, dust=0.55, edge=0.006, top=0.95, grain=0.0):
    """Field paint: clean above, dust gathering towards the ground and in patches."""
    N = Nodes(name)
    co = N.n('ShaderNodeTexCoord')
    P = (co, 'Object')
    sep = N.n('ShaderNodeSeparateXYZ', {'Vector': P})
    low = N.n('ShaderNodeMapRange', {'Value': (sep, 'Z'), 'From Min': 0.0, 'From Max': top, 'To Min': 1.0, 'To Max': 0.0}, clamp=True)
    big = noise(N, P, 3.2, 6, 0.62)
    fine = noise(N, P, 46, 5, 0.7)
    patch = ramp(N, (big, 0), [(0.36, (0, 0, 0)), (0.68, (1, 1, 1))])
    speck = ramp(N, (fine, 0), [(0.40, (0.25, 0.25, 0.25)), (0.66, (1, 1, 1))])
    k = math_(N, 'MULTIPLY', math_(N, 'POWER', (low, 0), 1.35), (patch, 0))
    k = math_(N, 'MULTIPLY', math_(N, 'ADD', k, math_(N, 'MULTIPLY', (low, 0), 0.22)), (speck, 0))
    k = math_(N, 'MULTIPLY', k, dust)
    c = mix(N, k, color, (0.235, 0.165, 0.105, 1))
    r = math_(N, 'ADD', rough, math_(N, 'MULTIPLY', k, 0.45))
    r = math_(N, 'ADD', r, math_(N, 'MULTIPLY', (fine, 0), 0.08))
    nrm = edge_normal(N, edge)
    if grain:
        nrm = (N.n('ShaderNodeBump', {'Strength': grain, 'Distance': 0.002, 'Height': (fine, 0), 'Normal': nrm}), 0)
    cw = math_(N, 'MULTIPLY', coat, math_(N, 'SUBTRACT', 1.0, k))
    p = N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': r, 'Metallic': metal, 'Coat Weight': cw, 'Coat Roughness': 0.16, 'Normal': nrm})
    return N.surface(p)


def materials():
    return {
        '211f1c': dusty('rubber', rgb(0.017, 0.016, 0.014), 0.80, dust=0.62, top=0.75, edge=0.004, grain=0.5),
        '2c2d2f': dusty('charcoal', rgb(0.030, 0.031, 0.033), 0.46, dust=0.35, edge=0.005),
        '1d1d1e': dusty('black', rgb(0.014, 0.014, 0.0145), 0.40, dust=0.30, edge=0.004),
        'c6c2ba': dusty('hub', rgb(0.50, 0.47, 0.42), 0.50, dust=0.85, top=0.62, edge=0.004),
        'b8bbbe': dusty('alu', rgb(0.70, 0.71, 0.72), 0.30, metal=1.0, dust=0.22, edge=0.003),
        'b42a1f': dusty('paint', rgb(0.255, 0.018, 0.013), 0.38, coat=0.6, dust=0.62, top=1.15, edge=0.016),
        'c9c5bc': dusty('tank', rgb(0.62, 0.60, 0.55), 0.44, dust=0.12, edge=0.012),
        'dcae33': flat('hose', srgb('#d9a62c'), 0.42),
        '07090b': flat('glass', rgb(0.004, 0.005, 0.006), 0.06, coat=1.0),
        '0a0c10': flat('lens', rgb(0.006, 0.008, 0.012), 0.05, coat=1.0),
        'ffffff': emissive('led', (1.0, 0.94, 0.84, 1), 5.0),
        'ffb347': emissive('amber', (1.0, 0.42, 0.06, 1), 3.0),
    }


def load():
    """Builds the machine once; returns its turntable and the parts of each tool."""
    data = json.load(open(os.path.join(CACHE, 'rover.json')))
    mats = materials()
    spin = empty('spin')
    body = empty('body', (-PIVOT, 0, 0), spin)
    tools = {i: [] for i in range(4)}
    for key, g in data.items():
        tool, m = key.split('|')
        hexc = m.split('-')[0]
        pts = np.array(g['p'], dtype=np.float64).reshape(-1, 3)
        tri = np.array(g['i'], dtype=np.int64).reshape(-1, 3)
        # weld corners that share a place, so shading can flow over them
        _, first, inv = np.unique(np.round(pts, 4), axis=0, return_index=True, return_inverse=True)
        pts, tri = pts[first], inv.reshape(-1)[tri]
        tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
        o = mesh_obj(key, pts, tri, mats[hexc], parent=body)
        smooth_by_angle(o, 34)
        if int(tool) >= 0:
            tools[int(tool) + 1].append(o)
    return spin, tools


def show(tools, k):
    for i, objs in tools.items():
        for o in objs:
            o.hide_render = i != k


def stage():
    world((0.55, 0.62, 0.58), 0.10)
    N = Nodes('floor')
    co = N.n('ShaderNodeTexCoord')
    fine = noise(N, (co, 'Object'), 38, 6, 0.65)
    big = noise(N, (co, 'Object'), 0.9, 4, 0.5)
    c = ramp(N, (big, 0), [(0.3, (0.034, 0.051, 0.040)), (0.7, (0.043, 0.062, 0.049))])
    b = N.n('ShaderNodeBump', {'Strength': 0.10, 'Distance': 0.004, 'Height': (fine, 0)})
    floor = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': (c, 0), 'Roughness': 0.74, 'Specular IOR Level': 0.22, 'Normal': (b, 0)}))
    # floor that sweeps up into the wall, no visible corner
    prof = [(-14, 0.0)] + [(5.2 + 3.2 * math.sin(a), 3.2 - 3.2 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)] + [(8.4, 12)]
    v = [(x, y, z) for y, z in prof for x in (-16, 16)]
    mesh_obj('sweep', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)], floor)
    area('key', (-2.6, -3.0, 5.4), (0, 0, 0.6), (3.6, 2.6), 620, (1.0, 0.965, 0.905))
    area('rim', (3.8, 3.2, 3.2), (0, 0, 0.8), (0.7, 3.4), 420, (0.90, 0.96, 1.0))
    area('rim2', (-4.6, 2.4, 2.4), (0, 0, 0.8), (0.6, 3.0), 260, (0.96, 0.98, 1.0))
    area('fill', (3.4, -5.0, 1.6), (0, 0, 0.7), (3.0, 2.0), 110, (0.96, 0.98, 1.0))
    area('wall', (0, 3.4, 6.0), (0, 8.2, 2.2), (6.0, 1.0), 260, (0.92, 1.0, 0.94), spread=130)
    camera((0.0, -9.6, 2.35), (0.0, 0.0, 0.93), lens=66, fstop=None)


def frame(out, name, w, h, spp, transparent=False, exposure=0.0):
    p = os.path.join(out, name + '.png')
    if os.path.exists(p) and spp > 40:
        return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    t = p[:-4] + '.part.png'
    render(t, w, h, spp, transparent, exposure)
    os.replace(t, p)
    print('done', name, flush=True)


def angle(i):
    # frame 0 is the three-quarter view from the front left
    return math.radians(-128) + i * 2 * math.pi / FRAMES


def main(out, mode='turn', only=()):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.03
    spin, tools = load()
    if mode == 'cursor':
        world((1, 1, 1), 0.55)
        area('top', (1.2, 1.6, 6), (0, 0, 0), (3, 3), 520)
        cam = camera((0.0, 0.0, 12), (0, 0, 0), lens=50, fstop=None)
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = 4.0
        cam.rotation_euler = (0, 0, 0)
        show(tools, 1)
        frame(out, 'machine/top', 480, 480, 96, True)
        return
    stage()
    if mode == 'proof':
        for k, i in ((1, 0), (2, 17)):
            show(tools, k)
            spin.rotation_euler[2] = angle(i)
            frame(out, f'machine-proof/{TOOLS[k]}-{i:02d}', 600, 380, 24)
        return
    for k in ([TOOLS.index(t) for t in only] if only else range(4)):
        show(tools, k)
        for i in range(FRAMES):
            spin.rotation_euler[2] = angle(i)
            frame(out, f'machine/{TOOLS[k]}/{i:02d}', *SIZE, 56)


if __name__ == '__main__':
    main(sys.argv[1], *(sys.argv[2:3] or ['turn']), only=sys.argv[3:])
