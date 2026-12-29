"""
Cuts the web fonts down to what the site shows, so a page loads fast on a slow phone line.

    uv run --with fonttools --with brotli studio/fonts.py

In:   studio/fonts/*.woff2      the files Google Fonts serves, unchanged
Out:  public/fonts/v1/*.woff2   what the site loads; the rules are in styles/fonts.css

Browsers keep these files for a year. After a change, write to a new folder (v2)
and change the folder in styles/fonts.css and app/[lang]/layout.tsx.

"Plex" is a reserved name: files that carry it may only be passed on unchanged.
The others may be cut. Licence: public/fonts/v1/LICENCE.txt
"""
import shutil
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).parent
SRC, OUT = HERE / "fonts", HERE.parent / "public/fonts/v1"

# the heaviest text on the site is 500
WEIGHTS = {"wght": (400, 500)}
# plain Latin letters, digits and punctuation
BASIC = "0020-007E 00A0 00AB 00BB 00B7 00D7 2010-2015 2018-201E 2026"
# Urdu, Arabic and Persian letters, vowel marks, both sets of digits, joiners
URDU = "0600-0603 060C 0610-0614 061B 061F 0621-063A 0640-0658 0660-066C 0670 0679 067E 0686 0688 0691 0698 06A9 06AF 06BA 06BE 06C0-06C3 06CC 06D2-06D5 06F0-06F9 200C-200F FDF2 FDFA FDFB 0020 00A0"


def chars(spec):
    out = set()
    for part in spec.split():
        a, _, b = part.partition("-")
        out |= set(range(int(a, 16), int(b or a, 16) + 1))
    return out


def cut(src, out, keep=None, weights=None, name=None):
    f = TTFont(SRC / f"{src}.woff2")
    if weights:
        whole = BytesIO()
        instantiateVariableFont(f, weights).save(whole)
        f = TTFont(whole)
    if keep:
        o = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True, glyph_names=False)
        s = subset.Subsetter(o)
        s.populate(unicodes=keep)
        s.subset(f)
    if name:
        for r in list(f["name"].names):
            if r.nameID in (1, 3, 4, 6, 16):
                f["name"].setName(name.replace(" ", "") if r.nameID == 6 else name, r.nameID, r.platformID, r.platEncID, r.langID)
    f.flavor = "woff2"
    f.save(OUT / f"{out}.woff2")


OUT.mkdir(parents=True, exist_ok=True)
for same in ("plex-latin", "plex-arabic-400", "plex-arabic-500", "ruqaa-arabic"):
    shutil.copy(SRC / f"{same}.woff2", OUT)
cut("kufam-latin", "kufam-latin", weights=WEIGHTS)
cut("kufam-arabic", "kufam-arabic", weights=WEIGHTS)
cut("nastaliq", "nastaliq", chars(URDU), WEIGHTS)
cut("ruqaa-latin", "ruqaa-latin", chars(BASIC))
# the two names in the language menu, so other pages need not load a whole font for one word
# (with the space, because browsers take a font's height only if it covers the space)
cut("plex-arabic-400", "name-arabic", {ord(c) for c in " العربية"}, name="Language Name Arabic")
cut("nastaliq", "name-urdu", {ord(c) for c in " اردو"}, {"wght": 400}, name="Language Name Urdu")

for p in sorted(OUT.glob("*.woff2")):
    was = SRC / p.name
    print(f"{p.name:24}{p.stat().st_size / 1024:7.1f} KB" + (f"   was {was.stat().st_size / 1024:.1f}" if was.exists() else ""))
