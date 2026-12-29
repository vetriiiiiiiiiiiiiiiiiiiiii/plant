"""Turns the masters into the files the site loads.

    python studio/ship.py <masters> public/media/v3/world

Every picture comes in two sizes: `name.webp`, and `name-s.webp` with half the width for small devices.
Models are copied as they are; the previous files in the target folder are left alone unless replaced.
"""
import os
import shutil
import sys

from PIL import Image

# quality, quality of the small one (None: one size is enough)
PICS = {'leaves': (86, 84), 'leaves-n': (72, 76), 'wall': (66, 74), 'walnut': (72, 78), 'oak': (70, 78), 'soil': (70, 76), 'soil-n': (62, 70), 'sky': (94, 92),
        'env': (90, None), 'env-field': (92, None), 'leafy': (80, None), 'room': (92, None), 'c03-light': (90, None), 'c08-light': (90, None)}
PACKS = ['c03', 'c08', 'parts', 'props', 'shelf', 'box', 'chili', 'basil', 'mint', 'tomato', 'lettuce', 'red', 'sprout', 'rover', 'field']


def main(src, out):
    os.makedirs(out, exist_ok=True)
    total = {'full': 0, 'small': 0}
    for n, (q, qs) in PICS.items():
        f = os.path.join(src, n + ('.png' if n == 'leaves' else '.webp'))
        im = Image.open(f)
        im = im.convert('RGBA' if n == 'leaves' else 'RGB')
        a = os.path.join(out, n + '.webp')
        im.save(a, quality=q, method=6, alpha_quality=80, exact=True)
        total['full'] += os.path.getsize(a)
        if qs:
            b = os.path.join(out, n + '-s.webp')
            im.resize((im.width // 2, im.height // 2), Image.LANCZOS if n == 'sky' else Image.BOX).save(b, quality=qs, method=6, alpha_quality=80, exact=True)
            total['small'] += os.path.getsize(b)
            print(f'{n}: {os.path.getsize(a) // 1024} KB, small {os.path.getsize(b) // 1024} KB')
    for n in PACKS:
        shutil.copyfile(os.path.join(src, n + '.bin'), os.path.join(out, n + '.bin'))
    for n in ('room', 'field'):
        shutil.copyfile(os.path.join(src, n + '.json'), os.path.join(out, n + '.json'))
    print({k: f'{v // 1024} KB' for k, v in total.items()}, 'models', sum(os.path.getsize(os.path.join(out, n + '.bin')) for n in PACKS) // 1024, 'KB')


if __name__ == '__main__':
    main(*sys.argv[1:3])
