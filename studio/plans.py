"""Both products and all plants seen from straight above, on clear ground. The choosers put one on the other.

    python studio/plans.py <sheet folder> <out folder> [name ...]

<sheet folder> holds leaves.json and leaves.png (leaves.py). Writes plan-c03, plan-c08-white, plan-c08-black
top-<plant> and front-<plant> as WebP with transparency.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from devices import *  # noqa: E402,F401,F403
from pack import sponge  # noqa: E402
import plants  # noqa: E402
from PIL import Image  # noqa: E402

# width and height of the field of view in metres, and of the picture in points
VIEW = {'plan-c03': (0.176, 0.176, 640, 640), 'plan-c08-white': (0.384, 0.176, 1200, 550), 'plan-c08-black': (0.384, 0.176, 1200, 550)}
TOP = {'basil': 0.178, 'mint': 0.184, 'chili': 0.238, 'tomato': 0.250, 'lettuce': 0.212, 'red': 0.212}
# height of the middle of each plant, and how much of it the front view shows
FRONT = {'basil': (0.070, 0.185), 'mint': (0.062, 0.185), 'chili': (0.088, 0.240), 'tomato': (0.085, 0.235), 'lettuce': (0.045, 0.200), 'red': (0.045, 0.200)}


def light():
    world((0.92, 0.96, 1.0), 0.75)
    s = bpy.data.lights.new('sun', 'SUN')
    s.energy, s.angle, s.color = 3.4, math.radians(9), (1.0, 0.94, 0.84)
    o = link(bpy.data.objects.new('sun', s))
    o.rotation_euler = Vector((-0.55, 0.42, 1.0)).to_track_quat('Z', 'Y').to_euler()


def shoot(out, name, w, h, px, py, at=(0, 0), front=None):
    cam = camera((at[0], at[1], 1.4), (at[0], at[1], 0), fstop=None)
    cam.data.type, cam.data.ortho_scale = 'ORTHO', max(w, h)
    cam.rotation_euler = (0, 0, 0)
    if front is not None:
        cam = camera((0.10, -1.3, front + 0.42), (0, 0, front), fstop=None)
    f = os.path.join(out, name + '.png')
    render(f, px, py, 192, transparent=True)
    im = Image.open(f).convert('RGBA')
    for k, q in ((1, 80), (2, 82)):       # sharp screens take the full size
        im.resize((px // k, py // k), Image.LANCZOS).save(os.path.join(out, f'{name}-{px // k}.webp'), quality=q, method=6, alpha_quality=90)
    os.remove(f)
    print(name, px, py, flush=True)


def main(sheet, out, only):
    os.makedirs(out, exist_ok=True)
    for name, (w, h, px, py) in VIEW.items():
        if only and name not in only:
            continue
        reset()
        r = c03(domes=False) if name == 'plan-c03' else c08(domes=False, black=name.endswith('black'))
        z, spots = (0.1046, SPOTS3) if name == 'plan-c03' else (0.0918, SPOTS8)
        for x, y, _ in spots:
            sponge(x, y, z)
        # without the lamp, which would hide everything
        for o in r.children_recursive:
            if o.name.split('.')[0] == 'head':
                for q in [o, *o.children_recursive]:
                    q.hide_render = True
        # the pole is closed by the arm that is left out here
        turn('cap', [(0.0, 0.600), (0.0098, 0.600)], mats()('grey'), None, 32, caps=False).location.y = POLE3 if name == 'plan-c03' else POLE8
        light()
        shoot(out, name, w, h, px, py, (0, 0.012) if name == 'plan-c03' else (0.004, 0.006))
    for kind, w in TOP.items():
        name = f'top-{kind}'
        if only and name not in only:
            continue
        reset()
        a = plants.grow(kind, sheet)
        if kind in ('lettuce', 'red'):      # no look down the stalk
            a['T'] = a['T'][a['K'][a['T'][:, 0]] != plants.STEM]
            turn('heart', [(0.0, 0.0), (0.0085, 0.0)], flat('heart', rgb(0.05, 0.12, 0.02), 0.9), None, 12, caps=False).location.z = 0.010
        plants.to_blender(a, sheet)
        light()
        shoot(out, name, w, w, 480, 480)
        mid, tall = FRONT[kind]
        shoot(out, f'front-{kind}', tall, tall, 480, 480, front=mid)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
