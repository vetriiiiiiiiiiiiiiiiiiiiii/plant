# 4. Art direction

See it, rather than read it: run the site and open [`/en/design`](../app/[lang]/design/page.tsx). That page holds the three directions as live screens (desktop and phone, in all three languages), the grid, the type specimen, the measured contrast table, the finish test and the shot list. It is hidden from search and switched off on a normal live site.

## 4.1 Three directions, one choice

All three use the same plant, the same words and the same button.

| | Executive interior | Studio surface study | A small act of care |
| --- | --- | --- | --- |
| Picture | One pot on a stone desk, low sun, bare mountains in a small window, a coffee cup for size | The casing, the seam and the water line, larger than life | Three pictures from one locked camera: lift, fill, return |
| Composition | Pot at 65% of the width, words on the empty wall | Pot in the middle. The headline sits on the water line, half on each side | Three equal pictures above, words below on plain ground |
| Says | "This belongs in my office." | "This is carefully made." | "I can look after this." |
| Weak point | Needs two matching rooms | Does not show where it would live | A gift buyer meets a chore first |
| Phone | Room rebuilt upright: words on the wall, pot below | Crop tightens to rim and line, words underneath | First step large, the other two side by side |
| Right to left | Pot moves to 35%, words start at the right. Never mirrored | Halves of the headline change sides | Steps run from the right |

**Recommended and built: the executive interior.** The first question is "would I want this on my desk?", and only this direction answers it. The other two carry on inside it: scrolling moves the camera in to the water line (the surface study), and lifting the cartridge is the act of care.

## 4.2 The idea that ties it together

The slim window below the notch in the rim shows the water. That level line explains the engineering, fills the logo mark as you read, wipes in a new finish in the selector, and underlines the current page in the menu. Nothing else on the site is decorative.

## 4.3 Tokens

All of them live in [styles/tokens.css](../styles/tokens.css). Change a value there and the whole site follows.

| Group | Rule |
| --- | --- |
| Grid | 12 columns from 1024 px, 8 from 600 px, 4 below. Gutters 24, 24, 16. Margins 48 to 64, 40, 20 |
| Space | Steps of 8 with 4 for fine adjustment: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 |
| Type | Ratio 1.25 from 16 px. Every line height is a multiple of 4. Kufam for headings, IBM Plex Sans for text, IBM Plex Sans Arabic for Arabic text, Noto Nastaliq Urdu for Urdu, Aref Ruqaa for the Arabic line beside English headings |
| Arabic | Text 1 px larger, taller lines, no letterspacing |
| Urdu | Display sizes about a quarter smaller, lines about twice the text size, because Nastaliq hangs from the line |
| Colour | Even steps in OKLCH. Plaster ground, ink words, moss for soil and farm, water only as a level, lemon only for the main button, clay only for errors |
| Edges | 4 px radius. 1 px hairlines. No shadows on controls |
| Focus | 3 px ring, 3 px away, water green on light ground and lemon on moss |
| Motion | 160 ms for presses, 320 ms for panels, 720 ms for a finish rising up the pot. Nothing loops. Nothing moves with reduced motion |

The lemon comes from the lettering picture you sent. The neutrals lean slightly green so the leaves stay the greenest thing on the screen.

## 4.4 Shot list

Every product picture today is a 3D render. A photographer can replace each one without a layout change by keeping the lens, height and empty space below. "Copy side" is where words must stay readable.

| Picture | Files | Lens and light | Frame | Copy side | Variants |
| --- | --- | --- | --- | --- | --- |
| Desk, office | `hero/office`, `office-port` | 54 mm, f/2.7, camera 2.8 m away and 43 cm above the desk. Low sun from behind on the left | 12:5 and upright 13:18 | Wall, left and right. Upright: wall above the plant, and desk below the pot for the button | Wide, upright |
| Desk, home | `hero/home`, `home-port` | Same camera, same pot, same place. Soft light through a curtain, a second soft light on the wall away from it | 12:5 and upright 13:18 | Curtain and sofa, both sides. Keep both pale: Arabic and Urdu words stand on the right | Wide, upright |
| Water line | `hero/close`, `take/*` | Moves from the room to about 60 cm, f/2.7 to f/6.3 | 12:5 and upright | Side opposite the pot | 72 frames each way |
| Cartridge out | `hero/lifted` | The same shot, camera raised a little | 12:5 and upright | Same | Part of the 72 frames |
| Cut-open pot | `section/*` | 118 mm, sharp throughout, no background | 0.88 | None, it hangs from the section edge | 52 frames |
| Every pot | `selector/*` | 80 mm, sharp throughout. One softbox, two dark cards for the copper | 4:5, cut out | None | 21 pots, light and dark ground |
| Lift, fill, return | `care/1` to `3` | 62 mm, f/3.4, locked | 4:5 | None | 3 |
| Box opened | `guide/tabletop-1` | 50 mm, f/2.6 | 4:5 | None | 1 |
| One for each desk | `gift/row` | 46 mm, f/2.4, pots running out of focus | 1.9:1 | None | 1 |
| Both gardens | `gardens/pair` | 50 mm, f/9, straight on, 4.9 m away | 2:1 | None, both at one scale | 1 |
| Garden details | `gardens/12`, `gardens/30` | 52 to 60 mm, f/4 to f/5.6 | 8:5 and 4:5 | None | 2 |
| Supplies | `supplies/*` | 92 mm, f/16, one light from the left | Square, cut out | None | 5 |
| Guides | `guide/*` | 47 to 66 mm, from where your own eyes would be | 4:5 | None | 7 |
| Farm machine | `machine/*` | 66 mm, sharp throughout, dark ground | 1200 × 760 | None | 4 tools × 40 angles |
| Surface study | `surface/*` | 62 mm, f/4, light raking across the casing | 12:5 and upright | Both sides of the pot | Wide, upright |

Farm film and stills are real footage, credited on the page.

**Still missing: a hand.** The brief asks to show a hand removing or filling the cartridge as designed. In the renders the cartridge lifts by itself, because a made-up hand would look false and nobody has confirmed the grip yet. Photograph it with the finished sample: two fingers on the cap, sleeve rolled up, same lens and light as "Lift, fill, return". It replaces `care/1` and `care/2` without a layout change.

## 4.5 Making pictures again

The scenes are code, in [studio/](../studio), so a change to the pot updates every picture. It needs Blender's Python module (`bpy`), which the website itself does not use.

```bash
python studio/render.py <folder> <job>      # hero, care, selector, section …
python studio/guides.py <folder>            # the step-by-step pictures
python studio/machine.py <folder> turn      # the farm machine turntable
node studio/export.mjs <folder> <filter>    # compress into public/media/v1
```

Two things the export does on purpose, both in [studio/export.mjs](../studio/export.mjs):

- It ignores the colour profile inside the renders. Read with it, 16-bit pictures come out in the wrong colour space: copper turns tan and leaves turn grey.
- It lifts two shadows that fall behind words (the end of the office chair, the corner of the sofa) until the words reach 4.5:1. The rest of the picture is untouched.

After replacing a picture that is already live, change the `v1` folder name in [lib/site.ts](../lib/site.ts), so browsers fetch the new one.
