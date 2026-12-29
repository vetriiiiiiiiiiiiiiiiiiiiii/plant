"""The pot cut open: cartridge, valve, soil, probe and roots, with days passing."""
from rooms import *  # noqa: F401,F403


def cut_half(o, keep_x=-1, x=0.0):
    """Keep one half of a closed mesh, with a capped cut face."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bm = bmesh.new()
    bm.from_mesh(me)
    inv = o.matrix_world.inverted()
    co = inv @ Vector((x, 0, 0))
    no = (inv.to_3x3() @ Vector((1, 0, 0))).normalized()
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=keep_x < 0, clear_inner=keep_x > 0)
    edges = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    try:
        bmesh.ops.holes_fill(bm, edges=edges, sides=0)
    except Exception:  # noqa: BLE001
        pass
    # the cut itself is a separate flat piece, or it would borrow the roundness of the pot around it
    cut = [f for f in bm.faces if all(abs((v.co - co).dot(no)) < 1e-5 for v in f.verts)]
    V, F = [], []
    for f in cut:
        F.append(range(len(V), len(V) + len(f.verts)))
        V += [v.co[:] for v in f.verts]
    bmesh.ops.delete(bm, geom=cut, context='FACES_ONLY')
    bm.to_mesh(me)
    bm.free()
    o.modifiers.clear()
    o.data = me
    if F:
        mesh_obj(o.name + '-cut', V, F, me.materials[0] if me.materials else None, False, o)
    return o


def soil_face(z0, z1, y0, y1, wet_line, wet):
    """Cut face of the soil. Damp soil is darker; damp rises from the valve side."""
    N = Nodes('soil-face')
    co = N.n('ShaderNodeTexCoord')
    P = (co, 'Object')
    sep = N.n('ShaderNodeSeparateXYZ', {0: P})
    crumbs = N.n('ShaderNodeTexVoronoi', {'Vector': P, 'Scale': 330.0})
    fine = noise(N, P, 700, 6, 0.7)
    big = noise(N, P, 46, 5, 0.6)
    dry = ramp(N, (fine, 0), [(0.32, (0.175, 0.112, 0.066)), (0.66, (0.385, 0.272, 0.178))])
    damp = ramp(N, (fine, 0), [(0.32, (0.020, 0.0120, 0.0072)), (0.66, (0.066, 0.040, 0.024))])
    # distance from the valve (front, low), wobbled so the edge looks soaked in
    dy = math_(N, 'SUBTRACT', (sep, 'Y'), y0 + 0.030)
    dz = math_(N, 'SUBTRACT', (sep, 'Z'), z0 + 0.004)
    dist = math_(N, 'SQRT', math_(N, 'ADD', math_(N, 'MULTIPLY', math_(N, 'MULTIPLY', dy, dy), 0.55), math_(N, 'MULTIPLY', dz, dz)))
    dist = math_(N, 'ADD', dist, math_(N, 'MULTIPLY', math_(N, 'SUBTRACT', (big, 0), 0.5), 0.040))
    m = N.n('ShaderNodeMapRange', {'Value': dist, 'From Min': wet_line - 0.011, 'From Max': wet_line + 0.011, 'To Min': wet, 'To Max': 0.0})
    m.interpolation_type = 'SMOOTHSTEP'
    c = mix(N, (m, 0), (dry, 0), (damp, 0))
    cell = N.n('ShaderNodeTexVoronoi', {'Vector': P, 'Scale': 120.0})
    per = N.n('ShaderNodeTexVoronoi', {'Vector': P, 'Scale': 120.0}, feature='F1')
    pick = N.n('ShaderNodeSeparateColor', {0: (cell, 'Color')})
    spot = math_(N, 'MULTIPLY', math_(N, 'GREATER_THAN', (pick, 0), 0.86), math_(N, 'LESS_THAN', (per, 'Distance'), 0.30))
    c = mix(N, spot, c, (0.50, 0.47, 0.41, 1))
    h = math_(N, 'ADD', math_(N, 'MULTIPLY', (crumbs, 'Distance'), 0.8), math_(N, 'MULTIPLY', (fine, 0), 0.4))
    b = N.n('ShaderNodeBump', {'Strength': 0.95, 'Distance': 0.0016, 'Height': h})
    rr = mix(N, (m, 0), (0.95, 0.95, 0.95, 1), (0.52, 0.52, 0.52, 1))
    return N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rr, 'Normal': (b, 0)}))


TUBERS = ((-0.012, 0.0240, 0.0125), (0.014, 0.0210, 0.0145), (0.036, 0.0260, 0.0110))  # y, depth, size


def stalks(parent, feet, offset, z1):
    """Below the pebbles every stem turns pale and runs into the nearest tuber."""
    T = Tubes(16)
    for b, d, r0 in feet:
        b = np.asarray(b) + np.asarray(offset) + np.asarray(d) * 0.002  # starts inside the stem, so no gap shows
        if b[0] < -0.006:
            continue
        y, dz, s = min(TUBERS, key=lambda t: abs(t[0] - b[1]))
        end = np.array([0.0010, y + float(np.clip((b[1] - y) * 0.4, -0.5 * s, 0.5 * s)), z1 - dz + 0.35 * s])
        q = np.linspace(0, 1, 14)[:, None]
        mid = b - np.asarray(d) * 0.55 * np.linalg.norm(end - b)
        T.add((1 - q) ** 2 * b + 2 * q * (1 - q) * mid + q * q * end, lambda q, r0=r0: r0 * 1.56 * (1 - 0.30 * q))
    T.build('stalks', stem_mat('stalk', (0.055, 0.092, 0.030), (0.34, 0.27, 0.13)), parent)


def root_system(parent, y0, y1, z0, z1, seed=4):
    rng = np.random.default_rng(seed)
    T = Tubes(8)
    for i in range(26):
        y = rng.uniform(-0.022, 0.040)
        p = np.array([rng.uniform(-0.0016, 0.0006), y, z1 - 0.026 + rng.uniform(-0.006, 0.004)])
        pts = [p.copy()]
        a = rng.uniform(-1.2, 1.2)
        n = int(rng.integers(16, 34))
        for _ in range(n):
            a += rng.normal(0, 0.30) - 0.06 * a
            step = 0.0040
            p = p + np.array([rng.normal(0, 0.0003), math.sin(a) * step, -math.cos(a) * step])
            p[0] = min(0.0014, max(0.0003, p[0]))  # lies on the cut face; dipping behind it would break it into dashes
            if p[2] < z0 + 0.004 or not (y0 + 0.004 < p[1] < y1 - 0.004):
                break
            pts.append(p.copy())
        if len(pts) > 4:
            r0 = rng.uniform(0.00055, 0.00125)
            T.add(np.array(pts), lambda q, r0=r0: r0 * (1 - 0.75 * q))
    T.build('roots', flat('root', rgb(0.56, 0.45, 0.29), 0.6), parent)
    # ZZ plants store water in potato-like tubers at the base of each stem
    tub = flat('tuber', rgb(0.40, 0.27, 0.145), 0.62, bump=0.5, bump_scale=260)
    for y, dz, s in TUBERS:
        z = z1 - dz
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
        for v in bm.verts:
            k = 1 + 0.07 * math.sin(v.co.z * 5 + y * 90) + 0.05 * math.sin(v.co.y * 4 + 1)
            v.co = Vector((v.co.x * s * k - 0.002, v.co.y * s * k * 1.12, v.co.z * s * 0.86 * k))
        me = bpy.data.meshes.new('tuber')
        bm.to_mesh(me)
        bm.free()
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.materials.append(tub)
        o = link(bpy.data.objects.new('tuber', me), parent)
        o.location = (0, y, z)


def probe(parent, y, z_top, z0):
    """The soil sensor: a flat stake with a small head."""
    m = flat('probe', rgb(0.055, 0.062, 0.056), 0.42, coat=0.25)
    tip = flat('probe-metal', rgb(0.62, 0.60, 0.55), 0.28, 1.0)
    g = empty('probe', (0, y, 0), parent)
    rounded_box('head', (0.0135, 0.0135, 0.0100), 0.003, m, (0, 0, z_top + 0.004), parent=g)
    rounded_box('stake', (0.0036, 0.0078, 0.066), 0.0014, m, (0, 0, z_top - 0.033), parent=g)
    for dz in (0.036, 0.052):
        rounded_box('band', (0.0044, 0.0086, 0.0062), 0.0010, tip, (0, 0, z_top - dz), parent=g)
    return g


def plate_yz(name, outer, x0, x1, mat, parent, inner=None):
    """A flat piece in the cut plane, x0 (towards us) to x1. Optional hole."""
    n = len(outer)
    V = [(x0, y, z) for y, z in outer] + [(x1, y, z) for y, z in outer]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if inner is None:
        F += [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    else:
        b = len(V)
        V += [(x0, y, z) for y, z in inner] + [(x1, y, z) for y, z in inner]
        F += [(i, (i + 1) % n, b + (i + 1) % n, b + i) for i in range(n)]
        F += [(b + i, b + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]
        F += [(n + i, n + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]
    o = mesh_obj(name, V, F, mat, False, parent)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def cut_cartridge(cart, cy, level):
    """The cartridge as it looks when sliced: clear wall, water, air, valve."""
    t = 0.0013
    z0, z1, yb = CART_Z0, CART_Z1, cy + CART_D / 2
    lip = 0.0034

    def fr(z, d=0.0):
        return -(wall_r(POT_R, z) - (0.0004 if z > WIN_Z0 else WALL + 0.0012)) + d

    outer = [(fr(z0), z0), (fr(WIN_Z0 - 0.0001), WIN_Z0 - 0.0001), (fr(WIN_Z0 + 0.0002), WIN_Z0 + 0.0002), (fr(z1), z1), (yb, z1), (yb, z0)]
    inner = [(fr(z0, t), z0 + t), (fr(WIN_Z0 - 0.0001, t), WIN_Z0 + t), (fr(WIN_Z0 + 0.0002, t), WIN_Z0 + t + 0.0003), (fr(z1, t), z1 - lip), (yb - t, z1 - lip), (yb - t, z0 + t)]
    clear = flat('cut-plastic', rgb(0.70, 0.76, 0.72), 0.22, coat=0.5)
    plate_yz('cut-shell', outer, 0.0, -0.0130, clear, cart, inner)
    plate_yz('cut-back', outer, -0.0128, -0.0140, flat('cut-air', rgb(0.80, 0.83, 0.79), 0.5), cart)
    lz = z0 + (z1 - z0) * max(0.02, min(0.95, level))
    pts = [(fr(z0, t), z0 + t)]
    if lz > WIN_Z0 + t:
        pts += [(fr(WIN_Z0 - 0.0001, t), WIN_Z0 + t), (fr(WIN_Z0 + 0.0002, t), WIN_Z0 + t + 0.0003), (fr(lz, t), lz)]
    else:
        pts += [(fr(z0, t), lz)]
    pts += [(yb - t, lz), (yb - t, z0 + t)]
    N = Nodes('cut-water')
    co = N.n('ShaderNodeTexCoord')
    sep = N.n('ShaderNodeSeparateXYZ', {0: (co, 'Object')})
    d = N.n('ShaderNodeMapRange', {'Value': (sep, 'Z'), 'From Min': z0, 'From Max': lz, 'To Min': 1.0, 'To Max': 0.0})
    c = mix(N, (d, 0), (0.205, 0.365, 0.285, 1), (0.085, 0.205, 0.152, 1))
    band = math_(N, 'GREATER_THAN', (sep, 'Z'), lz - 0.0011)
    c = mix(N, math_(N, 'MULTIPLY', band, 0.8), c, (0.72, 0.86, 0.78, 1))
    wm = N.surface(N.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': 0.12, 'Coat Weight': 0.8, 'Coat Roughness': 0.04, 'Subsurface Weight': 0.3, 'Subsurface Scale': 0.004}))
    plate_yz('cut-water', pts, -0.0003, -0.0127, wm, cart)
    dark = flat('valve', rgb(0.035, 0.040, 0.036), 0.45, coat=0.3)
    rounded_box('valve-body', (0.012, 0.0105, 0.0082), 0.0022, dark, (-0.0062, cy, z0 - 0.0036), parent=cart)


def outlet(parent, cy, y0):
    """Short pipe from the valve into the soil."""
    dark = flat('outlet', rgb(0.035, 0.040, 0.036), 0.45, coat=0.3)
    L = (y0 + 0.016) - cy
    rounded_box('outlet', (0.0060, L, 0.0040), 0.0016, dark, (-0.0030, cy + L / 2, 0.0153), parent=parent)


# ------------------------------------------------ what happens as days pass
STEPS = 24
REFILL = 14  # frames for the cartridge to leave; it returns full by the same path


def story(i, n=STEPS):
    """(water level, damp radius) for frame i.

    Three times the soil dries towards the probe, and three times a little water
    is released. Shows the order of events, not a measured schedule.
    """
    t = i / (n - 1)
    level_hi, level_lo, cycles = 0.90, 0.15, 3
    c = t * cycles
    k = min(int(c), cycles - 1)
    f = c - k
    dry = 0.70
    lv0 = level_hi - (level_hi - level_lo) * k / cycles
    lv1 = level_hi - (level_hi - level_lo) * (k + 1) / cycles
    if f < dry:
        q = f / dry
        return lv0, 0.128 - 0.090 * q ** 1.1
    q = (f - dry) / (1 - dry)
    return lv0 + (lv1 - lv0) * ease(q), 0.038 + 0.090 * ease(q)


def section_scene(level, damp, lift=0.0):
    sc = reset()
    world((0.86, 0.90, 0.92), 0.50)
    root = pot('round', 'lime', 'zz', level=level, turn=0.0, with_plant=False)
    n, R = 2.0, POT_R
    for name in ('cart-body', 'cart-rib', 'cart-valve'):
        bpy.data.objects.remove(bpy.data.objects[name])
    for name in ('casing', 'foot', 'dock', 'cap'):
        # the foot reaches a little way into the casing, so its cut sits just behind
        cut_half(bpy.data.objects[name], x=-0.0006 if name == 'foot' else 0.0)
    # the casing is spun around a hairline hole; close it in the cut
    plate_yz('floor-middle', [(-0.0006, 0.0), (0.0006, 0.0), (0.0006, 0.012), (-0.0006, 0.012)], 0.00001, -0.002, finish('lime'), root)
    cy = -R + WALL + CART_D / 2 + 0.0008
    y0, y1 = cy + CART_D / 2 + 0.0030, R - WALL - 0.0022
    cut_cartridge(bpy.data.objects['cartridge'], cy, level)
    outlet(root, cy, y0)
    z0, z1 = 0.0125, SOIL_Z - 0.0010
    # soil body behind the cut
    mat = soil_face(z0, z1, y0, y1, damp, 1.0)
    ny, nz = 160, 160
    ys = np.linspace(0, 1, ny)
    zs = np.linspace(0, 1, nz)
    rng = np.random.default_rng(1)
    bump = fft_noise(nz, ny, 1.9, 3)
    P, F = [], []
    for j, zf in enumerate(zs):
        z = z0 + (z1 - z0) * zf
        yb = wall_r(R, z) - WALL + 0.0003  # right up to the wall, which tapers
        for i, yf in enumerate(ys):
            edge = min(yf, 1 - yf, zf, 1.0) * 30
            P.append((-0.0016 * bump[j, i] * min(1, edge) + 0.0002, y0 + (yb - y0) * yf, z + (0.0022 * (bump[-1, i] - 0.4) if j == nz - 1 else 0)))
    for j in range(nz - 1):
        for i in range(ny - 1):
            a = j * ny + i
            F.append((a, a + 1, a + ny + 1, a + ny))
    mesh_obj('soil-cut', P, F, mat, True, root)
    pebbles(root, n, z=SOIL_Z, count=1500, clear=lambda x, y: (abs(x) < CART_W / 2 + 0.004 and y < y0 + 0.001) or x > -0.0005)
    st = bpy.data.objects.get('soil-top')
    if st:
        bpy.data.objects.remove(st)
    root_system(root, y0, y1, z0, z1)
    probe(root, 0.0545, SOIL_Z, z0)
    g = empty('plant', (0, 0.010, 0), root)
    stalks(root, plant_zz(g), (0, 0.010, 0), z1)
    # keep only stems that stand behind the cut, so nothing floats
    c = bpy.data.objects['cartridge']
    c.location.z = 0.150 * ease(lift)
    c.rotation_euler = (math.radians(0), 0, 0)
    # ground catches shadow only
    gr = mesh_obj('ground', [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)], flat('g', rgb(0.5, 0.5, 0.47), 0.9))
    gr.is_shadow_catcher = True
    area('key', (1.5, -1.3, 1.45), (0, 0, 0.12), (1.1, 1.1), 62, (1, 0.965, 0.92))
    area('fill', (1.8, 1.5, 0.7), (0, 0, 0.10), (1.4, 1.4), 20, (0.93, 0.97, 1))
    area('top', (0.1, 0.2, 1.8), (0, 0, 0.2), (1.0, 1.0), 16)
    camera((1.16, -0.085, 0.222), (0, -0.006, 0.1405), lens=118, fstop=None)
    return root


def section_points():
    cy = -POT_R + WALL + CART_D / 2 + 0.0008
    return {'cap': [0, cy, POT_H], 'window': [0, -POT_R, 0.085], 'cartridge': [0, cy, 0.080], 'valve': [0, cy, CART_Z0 - 0.004],
            'soil': [0, 0.030, 0.050], 'probe': [0, 0.0545, SOIL_Z + 0.008], 'rim': [0, POT_R, POT_H], 'base': [0, 0, 0]}
