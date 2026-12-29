"""Render every concept image on the site.

    python render.py <out-dir> <job> [job ...]

Finished files are skipped, so a stopped run picks up where it left off.
"""
import json
import os
import sys
import time
from products import *  # noqa: F401,F403
from section import REFILL, STEPS, section_points, section_scene, story

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
ANCHORS = os.path.join(OUT, 'anchors.json')


def save_anchors(name, pts):
    data = json.load(open(ANCHORS)) if os.path.exists(ANCHORS) else {}
    data[name] = project(pts)
    json.dump(data, open(ANCHORS, 'w'), indent=1)


def shot(name, w, h, spp, transparent=False, force=False, exposure=0.0):
    p = os.path.join(OUT, name + '.png')
    if os.path.exists(p) and not force:
        return
    t = time.time()
    tmp = os.path.join(OUT, name + '.part.png')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    render(tmp, w, h, spp, transparent, exposure)
    os.replace(tmp, p)
    print(f'{name} {w}x{h} {time.time() - t:.1f}s', flush=True)


def hero_points(level):
    z = CART_Z0 + (CART_Z1 - CART_Z0) * level
    a = -math.pi / 2 + TURN
    wp = window_point(z)
    e = lambda s: [math.cos(a + s * math.pi / 2) * POT_R, math.sin(a + s * math.pi / 2) * POT_R, z]  # noqa: E731
    return {'level': wp.tolist(), 'top': window_point(CART_Z1).tolist(), 'bottom': window_point(WIN_Z0).tolist(),
            'left': [-wall_r(POT_R, z), 0, z], 'right': [wall_r(POT_R, z), 0, z], 'base': [0, -0.07, 0], 'crown': [0, 0, 0.56], 'rim': [0, 0, POT_H]}


LEVEL = 0.62


def job_hero(room, tall):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.008
    (office(tall=tall) if room == 'office' else home())
    pot('round', 'lime', 'zz', level=LEVEL, turn=TURN)
    cup((0.205, -0.085, 0))
    name = f'{room}-{"tall" if tall else "wide"}'
    ev = 0.28 if room == 'office' else 0.08
    if tall:
        cam_tall()
        shot(name, 1170, 2012, 200, exposure=ev)
    else:
        cam_wide()
        shot(name, 2880, 1200, 200, exposure=ev)
    save_anchors(name, hero_points(LEVEL))


APPROACH, LIFT = 46, 26


def job_take(tall, part=0, parts=1):
    """Room to water line, then the cartridge comes out. Level stays constant."""
    sc = reset()
    sc.cycles.adaptive_threshold = 0.02
    home()
    pot('round', 'lime', 'zz', level=LEVEL, turn=TURN)
    cup((0.205, -0.085, 0))
    n = APPROACH + LIFT
    pts = {}
    for i in range(n):
        t = min(1.0, i / (APPROACH - 1))
        k = max(0.0, (i - APPROACH + 1) / LIFT)
        take(t, k, tall)
        set_lift(k)
        if i % parts == part:
            shot(f'take-{"tall" if tall else "wide"}/{i:03d}', *((756, 1300) if tall else (2160, 900)), 64, exposure=0.08)
        if i in (0, APPROACH - 1, n - 1):
            pts[i] = project(hero_points(LEVEL))
    data = json.load(open(ANCHORS)) if os.path.exists(ANCHORS) else {}
    data[f'take-{"tall" if tall else "wide"}'] = pts
    json.dump(data, open(ANCHORS, 'w'), indent=1)


def once(name):
    return os.path.exists(os.path.join(OUT, name + '.png'))


def job_close(tall):
    """The resting frame at the water line, large enough for sharp screens."""
    name = f'close-{"tall" if tall else "wide"}'
    reset()
    home()
    pot('round', 'lime', 'zz', level=LEVEL, turn=TURN)
    cup((0.205, -0.085, 0))
    take(1.0, 0.0, tall)
    shot(name, *((1170, 2012) if tall else (2880, 1200)), 160, exposure=0.08)
    save_anchors(name, hero_points(LEVEL))


def job_mask(tall):
    """Silhouette of pot and plant from the hero camera: water climbs a little where it touches."""
    reset()
    world((1, 1, 1), 1.0)
    pot('round', 'lime', 'zz', level=LEVEL, turn=TURN)
    (cam_tall if tall else cam_wide)()
    shot(f'mask-{"tall" if tall else "wide"}', *((585, 1006) if tall else (1440, 600)), 12, True)


def job_section():
    for i in range(STEPS):
        n = f'section/{i:03d}'
        if not once(n):
            section_scene(*story(i))
            shot(n, 1100, 1250, 72, True, exposure=0.1)
            if i == 0:
                save_anchors('section', section_points())
    low, damp = story(STEPS - 1)
    for k in range(REFILL):
        lift = (k + 1) / REFILL
        for j, (lv, d) in enumerate(((low, damp), (story(0)[0], damp))):
            n = f'section/{STEPS + j * REFILL + k:03d}'
            if not once(n):
                section_scene(lv, d, lift)
                shot(n, 1100, 1250, 72, True, exposure=0.1)


def job_selector():
    for p, sh, f in COMBOS:
        n = f'selector/{p}-{sh}-{f}'
        if not once(n):
            selector(p, sh, f)
            shot(n, 1200, 1500, 112, True, exposure=0.12)
            cy = {'round': POT_R, 'square': POT_R * SHAPES['square'][1]}[sh]
            save_anchors(n, {'level': [math.sin(TURN) * cy, -math.cos(TURN) * cy, CART_Z0 + (CART_Z1 - CART_Z0) * 0.62 + 0.003], 'base': [0, -cy, 0]})
    for k in ('light', 'dark'):
        if not once(f'selector/plate-{k}'):
            plate(k)
            shot(f'selector/plate-{k}', 2250, 1500, 96, exposure=0.12)


def job_supplies():
    for k, fn in SUPPLIES.items():
        if not once(f'supplies/{k}'):
            reset()
            fn()
            shot(f'supplies/{k}', 1000, 1000, 112, True, exposure=0.18)


def job_gardens():
    for n, fn, w, h in (('gardens-pair', scene_pair, 2880, 1440), ('garden-12', scene_12, 2160, 1350), ('garden-30', scene_30, 1440, 1800)):
        if not once(n):
            reset()
            fn()
            shot(n, w, h, 128, exposure=0.10)


def job_misc():
    if not once('gifting-row'):
        reset()
        scene_row()
        shot('gifting-row', 2400, 1260, 144, exposure=0.32)
    for k in range(3):
        if not once(f'care-{k + 1}'):
            reset()
            care_c(k)
            shot(f'care-{k + 1}', 1200, 1500, 112, exposure=0.10)
    for t in (False, True):
        n = f'surface-{"tall" if t else "wide"}'
        if not once(n):
            reset()
            studio_b(t)
            shot(n, *((1170, 2012) if t else (2880, 1200)), 128, exposure=0.45)


def job_port(room):
    sc = reset()
    sc.cycles.adaptive_threshold = 0.008
    (office(tall=True) if room == 'office' else home(tall=True))
    pot('round', 'lime', 'zz', level=LEVEL, turn=TURN)
    cup((0.205, -0.085, 0))
    cam_port()
    shot(f'{room}-port', 2080, 2880, 144, exposure=0.28 if room == 'office' else 0.08)
    save_anchors(f'{room}-port', hero_points(LEVEL))


JOBS = {
    'office-port': lambda: job_port('office'),
    'home-port': lambda: job_port('home'),
    'close-wide': lambda: job_close(False),
    'close-tall': lambda: job_close(True),
    'mask-wide': lambda: job_mask(False),
    'mask-tall': lambda: job_mask(True),
    'section': job_section,
    'selector': job_selector,
    'supplies': job_supplies,
    'gardens': job_gardens,
    'misc': job_misc,
    'office-wide': lambda: job_hero('office', False),
    'office-tall': lambda: job_hero('office', True),
    'home-wide': lambda: job_hero('home', False),
    'home-tall': lambda: job_hero('home', True),
    'take-wide': lambda: job_take(False),
    'take-tall': lambda: job_take(True),
}

if __name__ == '__main__':
    v = os.path.join(CACHE, 'view.png')
    if not os.path.exists(v):
        render_view(v, 2400, 2000, 48)
    for j in sys.argv[2:]:
        t0 = time.time()
        JOBS[j]()
        print(f'== {j} {time.time() - t0:.0f}s', flush=True)
