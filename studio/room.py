"""The room around the products: surfaces and daylight for the site's 3D engine.

    python studio/room.py <out> light      room.webp, env.webp, room.json   daylight without the sun itself
    python studio/room.py <out> tops       walnut.webp, oak.webp            table tops, 1.2 x 0.6 m, repeat sideways
    python studio/room.py <out> plaster    wall.webp                        relief and tone of hand-smoothed plaster
    python studio/room.py <out> leafy      leafy.webp                       a tree outside the window, as a soft shadow

The sun is not baked. The engine computes it, so it can move, and everything can cast a shadow in it.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter  # noqa: E402

# table at height 0, back wall 0.55 m behind the machine, window in the left wall
WALL, LEFT = 0.55, -1.60
WIN = {'y0': -1.95, 'y1': -0.35, 'z0': 0.02, 'z1': 1.66}
SUN = (-0.66, -0.50, 0.56)
AREA = (-1.6, 1.6, 1.6)           # x from, x to, depth or height


def save(a, path):
    """A lossless master; ship.py makes the files for the site."""
    Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8)).save(path, lossless=True, method=2)
    print(os.path.basename(path), a.shape, os.path.getsize(path) // 1024, 'KB', flush=True)


def fbm(n, m, beta, seed, sx=1.0, sy=1.0):
    """Tileable noise with a chosen roughness, stretched if wanted. Mean 0, spread 1."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(n)[:, None] * n * sy, np.fft.rfftfreq(m)[None] * m * sx
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    a = f ** (-beta / 2) * np.exp(2j * np.pi * r.random(f.shape))
    a[0, 0] = 0
    v = np.fft.irfft2(a, s=(n, m))
    return v / v.std()


# ------------------------------------------------ table tops
def board(out, name, seed, dark, light, pore, planks=5, W=1536, H=768):
    """Sawn boards side by side: growth rings cut lengthways, fine pores, a little figure."""
    r = np.random.default_rng(seed)
    rows, y = [], 0
    edges = np.linspace(0, H, planks + 1).astype(int)
    img = np.zeros((H, W, 3))
    for i in range(planks):
        h = edges[i + 1] - edges[i]
        yy, xx = np.mgrid[0:h, 0:W].astype(float)
        yy = yy / H * 0.6
        xx = xx / W * 1.2
        # the tree's heart runs beside or under the board; the board cuts the rings at a slant
        off, depth = r.uniform(-0.05, 0.17), r.uniform(0.012, 0.055)
        big, small = fbm(H, W, 3.2, seed * 31 + i, 1.0, 0.22)[:h], fbm(H, W, 2.2, seed * 37 + i, 1.0, 0.10)[:h]
        wave = 0.012 * np.sin(xx * np.pi * 2 / 1.2 * r.integers(1, 3) + r.uniform(0, 6)) + big * 0.0065 + small * 0.0013
        rad = np.sqrt((yy - off + wave) ** 2 + (depth + 0.006 * np.sin(xx * np.pi * 2 / 1.2 + r.uniform(0, 6)) + big * 0.002) ** 2)
        ring = rad / r.uniform(0.0036, 0.0060) + fbm(H, W, 2.6, seed * 41 + i, 1.0, 0.3)[:h] * 0.16
        t = ring % 1.0
        late = np.where(t < 0.78, (t / 0.78) ** 2.4, np.clip((1 - t) / 0.22, 0, 1) ** 1.2)
        fine = fbm(H, W, 1.1, seed * 43 + i, 0.55, 0.020)[:h]
        streak = fbm(H, W, 2.0, seed * 47 + i, 1.0, 0.04)[:h]
        k = np.clip(0.60 - 0.42 * late + 0.10 * streak + 0.055 * fine + r.uniform(-0.10, 0.10), 0, 1)
        col = np.array(dark) + (np.array(light) - np.array(dark)) * k[..., None]
        # pores: short dark dashes along the grain, thicker in the early wood
        p = fbm(H, W, 0.5, seed * 53 + i, 0.30, 0.018)[:h]
        col *= (1 - pore * np.clip((p - 1.15) * 1.3, 0, 1) * (0.35 + 0.65 * (1 - late)))[..., None]
        # the joint between two boards
        e = np.minimum(np.arange(h), h - 1 - np.arange(h))
        col *= (1 - 0.55 * np.exp(-(e / 0.9) ** 2))[:, None, None]
        img[edges[i]:edges[i + 1]] = col
    save((np.clip(img, 0, 1) ** (1 / 2.2)) * 255, os.path.join(out, name + '.webp'))


def tops(out):
    board(out, 'walnut', 5, (0.050, 0.027, 0.016), (0.205, 0.122, 0.070), 0.45, 4)
    board(out, 'oak', 9, (0.300, 0.185, 0.098), (0.560, 0.395, 0.240), 0.30, 5)


# ------------------------------------------------ plaster
def plaster(out, n=512):
    """Red, green: slope. Blue: tone. 0.9 m of wall, repeats."""
    r = np.random.default_rng(3)
    h = fbm(n, n, 3.4, 1) * 0.9 + fbm(n, n, 2.2, 2) * 0.25
    # strokes of the trowel: long shallow arcs, each a hair higher on one side
    big = Image.new('F', (n * 3, n * 3), 0)
    for _ in range(120):
        x, y, a, L, w = r.uniform(0, n), r.uniform(0, n), r.uniform(-0.5, 0.5) + (1.57 if r.random() < 0.3 else 0), r.uniform(90, 230), r.uniform(26, 64)
        g = Image.new('F', (int(L), int(w)), 0)
        gy, gx = np.mgrid[0:int(w), 0:int(L)].astype(np.float32)
        q = np.clip(gy / w, 0, 1)
        s = q ** 1.5 * np.clip((1 - q) * 5.0, 0, 1) ** 1.5 * np.sin(np.pi * np.clip(gx / L, 0, 1)) ** 1.2
        g = Image.fromarray((s * r.uniform(0.3, 1.0) * r.choice([-1, 1])).astype(np.float32)).rotate(np.degrees(a), expand=True, resample=Image.BILINEAR)
        ga = np.asarray(g)
        for ox in (0, n, 2 * n):
            for oy in (0, n, 2 * n):
                box = (int(x + ox - g.width / 2), int(y + oy - g.height / 2))
                x0, y0 = max(0, box[0]), max(0, box[1])
                x1, y1 = min(n * 3, box[0] + g.width), min(n * 3, box[1] + g.height)
                if x1 <= x0 or y1 <= y0:
                    continue
                cut = np.asarray(big.crop((x0, y0, x1, y1))) + ga[y0 - box[1]:y1 - box[1], x0 - box[0]:x1 - box[0]]
                big.paste(Image.fromarray(cut.astype(np.float32)), (x0, y0))
    st = np.asarray(big)[n:2 * n, n:2 * n]
    h = h * 1.05 + st * 1.6 + fbm(n, n, 1.5, 4) * 0.045
    # a few pinholes, as lime plaster has them
    for _ in range(70):
        x, y, q = r.integers(0, n), r.integers(0, n), r.uniform(0.6, 1.5)
        yy, xx = np.ogrid[-4:5, -4:5]
        d = np.exp(-(xx ** 2 + yy ** 2) / q ** 2) * 0.9
        h[np.ix_((y + np.arange(-4, 5)) % n, (x + np.arange(-4, 5)) % n)] -= d
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    tone = 0.5 + 0.10 * fbm(n, n, 3.0, 7) + 0.05 * st
    save(np.dstack([128 + gx * 260, 128 + gy * 260, tone * 255]), os.path.join(out, 'wall.webp'))


# ------------------------------------------------ the tree outside
def leafy(out, n=512):
    """White is sun. Slim leaves on hanging twigs, out of focus, repeats both ways."""
    r = np.random.default_rng(12)
    k = 3
    im = Image.new('L', (n, n), 255)
    d = ImageDraw.Draw(im)

    def poly(pts, v):
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d.polygon([(x + ox, y + oy) for x, y in pts], fill=v)
    for _ in range(26):
        x, y, a = r.uniform(0, n), r.uniform(0, n), r.uniform(0.9, 2.2)
        for i in range(r.integers(9, 18)):
            a += r.normal(0, 0.10)
            x2, y2 = x + np.cos(a) * 13, y + np.sin(a) * 13
            nx, ny = -np.sin(a) * 1.3, np.cos(a) * 1.3
            poly([(x + nx, y + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x - nx, y - ny)], 40)
            for s in (-1, 1):
                b, L, w = a + s * r.uniform(0.55, 1.05), r.uniform(26, 46), r.uniform(5.5, 9.5)
                t = np.linspace(0, 1, 9)
                cx, cy = x2 + np.cos(b) * t * L, y2 + np.sin(b) * t * L + t ** 2 * 5
                ww = np.sin(np.pi * t ** 0.8) * w / 2
                poly(list(zip(cx - np.sin(b) * ww, cy + np.cos(b) * ww)) + list(zip(cx + np.sin(b) * ww, cy - np.cos(b) * ww))[::-1], 40)
            x, y = x2, y2
    del k
    a = np.asarray(im, float)
    f = np.fft.rfft2(a)
    fy, fx = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]
    soft = np.fft.irfft2(f * np.exp(-2 * (np.pi * 5.0) ** 2 * (fx ** 2 + fy ** 2)), s=(n, n))
    a = soft[::2, ::2]
    save(np.dstack([a, a, a]), os.path.join(out, 'leafy.webp'))
    print('open sky', round(float(a.mean() / 255), 2))


# ------------------------------------------------ daylight
def light(out):
    from kit import reset, mesh_obj, flat, rgb, bpy, link, math, Vector, Nodes, camera
    sc = reset()
    paint, top, floor = flat('paint', rgb(0.74, 0.715, 0.655), 1.0, spec=0.0), flat('top', rgb(0.16, 0.10, 0.065), 0.8, spec=0.2), flat('floor', rgb(0.22, 0.16, 0.11), 0.9, spec=0.1)
    F, R, U, D, BK = -3.6, 2.6, 2.0, -0.74, WALL
    quad = lambda n, v, m: mesh_obj(n, v, [(0, 1, 2, 3)], m)
    quad('ceiling', [(LEFT, F, U), (LEFT, BK, U), (R, BK, U), (R, F, U)], paint)
    quad('floor', [(LEFT, F, D), (R, F, D), (R, BK, D), (LEFT, BK, D)], floor)
    quad('right', [(R, F, D), (R, F, U), (R, BK, U), (R, BK, D)], paint)
    quad('front', [(LEFT, F, D), (LEFT, F, U), (R, F, U), (R, F, D)], paint)
    y0, y1, z0, z1 = WIN['y0'], WIN['y1'], WIN['z0'], WIN['z1']
    for a, b, c, d in ((F, y0, D, U), (y1, BK, D, U), (y0, y1, D, z0), (y0, y1, z1, U)):
        quad('left', [(LEFT, a, c), (LEFT, b, c), (LEFT, b, d), (LEFT, a, d)], paint)
    table = quad('table', [(LEFT, -1.05, 0), (R, -1.05, 0), (R, BK, 0), (LEFT, BK, 0)], top)
    wall = quad('wall', [(LEFT, BK, D), (R, BK, D), (R, BK, U), (LEFT, BK, U)], paint)
    N = Nodes('sky')
    del N
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    o = nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], o.inputs[0])
    bg.inputs['Color'].default_value = (0.80, 0.90, 1.0, 1)
    s = bpy.data.lights.new('sun', 'SUN')
    s.angle, s.color = math.radians(1.0), (1.0, 0.90, 0.76)
    so = link(bpy.data.objects.new('sun', s))
    so.rotation_euler = Vector(SUN).to_track_quat('Z', 'Y').to_euler()

    # a window's worth of sky through a portal keeps the noise down
    p = bpy.data.lights.new('portal', 'AREA')
    p.shape, p.size, p.size_y = 'RECTANGLE', y1 - y0, z1 - z0
    p.cycles.is_portal = True
    po = link(bpy.data.objects.new('portal', p))
    po.location = (LEFT - 0.02, (y0 + y1) / 2, (z0 + z1) / 2)
    po.rotation_euler = Vector((-1, 0, 0)).to_track_quat('Z', 'Y').to_euler()

    A, B, S = AREA
    W, H = 256, 128
    planes = [quad('T', [(A, WALL - S, 0.0002), (B, WALL - S, 0.0002), (B, WALL, 0.0002), (A, WALL, 0.0002)], flat('tb', rgb(0.16, 0.10, 0.065), 1.0, spec=0.0)),
              quad('W', [(A, WALL - 0.0002, 0), (B, WALL - 0.0002, 0), (B, WALL - 0.0002, S), (A, WALL - 0.0002, S)], flat('wb', rgb(0.74, 0.715, 0.655), 1.0, spec=0.0))]
    for q in planes:
        uv = q.data.uv_layers.new(name='uv')
        for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            l.uv = c
    table.hide_render = wall.hide_render = False
    img = bpy.data.images.new('target', W, H, float_buffer=True)
    sc.render.bake.target, sc.render.bake.margin = 'IMAGE_TEXTURES', 0
    sc.render.bake.use_pass_color = False
    pic = np.zeros((H * 2, W, 3), np.float32)
    for i, q in enumerate(planes):
        nt = q.active_material.node_tree
        nd = nt.nodes.new('ShaderNodeTexImage')
        nd.image = img
        nt.nodes.active = nd
        bpy.ops.object.select_all(action='DESELECT')
        q.select_set(True)
        bpy.context.view_layer.objects.active = q
        # the plane it lies on must not shade it
        (table if i == 0 else wall).hide_render = True
        tot = 0
        for sky, sun, passes, spp in ((3.2, 0.0, {'DIRECT', 'INDIRECT'}, 1024), (0.0, 6.0, {'INDIRECT'}, 1024)):
            bg.inputs['Strength'].default_value, s.energy = sky, sun
            sc.cycles.samples = spp
            bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes)
            px = np.empty(W * H * 4, np.float32)
            img.pixels.foreach_get(px)
            tot = tot + px.reshape(H, W, 4)[..., :3]
        (table if i == 0 else wall).hide_render = False
        for _ in range(10):
            g = np.pad(tot, ((1, 1), (1, 1), (0, 0)), mode='edge')
            tot = (g[1:-1, 1:-1] * 4 + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]) / 8
        pic[i * H:(i + 1) * H] = tot[::-1]
        q.hide_render = True
    top_ = np.percentile(pic, 99.8)
    gain = 1.0 / top_
    save(np.sqrt(np.clip(pic * gain, 0, 1)) * 255, os.path.join(out, 'room.webp'))

    # what shiny things see: everything around the machine, without the sun's disc
    bg.inputs['Strength'].default_value, s.energy = 3.2, 6.0
    cam = camera((0, 0, 0.26), (0, 1, 0.26), fstop=None)
    cam.data.type = 'PANO'
    cam.data.panorama_type = 'EQUIRECTANGULAR'
    sc.render.image_settings.file_format = 'OPEN_EXR'
    sc.view_settings.view_transform = 'Raw'
    sc.view_settings.look = 'None'
    sc.render.resolution_x, sc.render.resolution_y = 512, 256
    sc.cycles.samples = 512
    f = os.path.join(out, 'env.exr')
    sc.render.filepath = f
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f)
    e = np.empty(512 * 256 * 4, np.float32)
    im.pixels.foreach_get(e)
    e = e.reshape(256, 512, 4)[::-1, :, :3] * gain
    os.remove(f)
    # first four terms of the light from all sides, for soft shading (site axes: x right, y up, z towards the viewer)
    th = (np.arange(256) + 0.5) / 256 * np.pi
    ph = ((np.arange(512) + 0.5) / 512 - 0.5) * 2 * np.pi        # 0 looks at the back wall
    dy, dx, dz = np.cos(th)[:, None] * np.ones(512), np.sin(th)[:, None] * np.sin(ph)[None], -np.sin(th)[:, None] * np.cos(ph)[None]
    dw = np.sin(th)[:, None] * (np.pi / 256) * (2 * np.pi / 512)
    c0 = (e * dw[..., None]).sum((0, 1)) / (4 * np.pi)
    sh = [c0] + [2 / 3 * 3 * (e * (d * dw)[..., None]).sum((0, 1)) / (4 * np.pi) for d in (dx, dy, dz)]
    e2 = e.reshape(128, 2, 256, 2, 3).mean((1, 3))
    save(np.sqrt(np.clip(e2, 0, 4) / 4) * 255, os.path.join(out, 'env.webp'))
    json.dump({'sh': [[round(float(x), 4) for x in v] for v in sh], 'gain': float(gain), 'win': [LEFT, -WIN['y1'], -WIN['y0'], WIN['z0'], WIN['z1']], 'wall': -WALL, 'area': [A, B, S], 'sun': [SUN[0], SUN[2], -SUN[1]]}, open(os.path.join(out, 'room.json'), 'w'))
    print(open(os.path.join(out, 'room.json')).read())
    print('wall light beside the machine', pic[H + 60, 128] * gain, 'table', pic[80, 128] * gain)


if __name__ == '__main__':
    {'light': light, 'tops': tops, 'plaster': plaster, 'leafy': leafy}[sys.argv[2]](sys.argv[1])
