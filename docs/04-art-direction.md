# 4. Art direction

See it, rather than read it: run the site and open [`/en/design`](../app/[lang]/design/page.tsx). That page holds the three directions as live screens (desktop and phone, in all three languages), the grid, the type specimen, the measured contrast table and notes for every kind of picture. It is hidden from search and switched off on a normal live site.

## 4.1 Three directions, one choice

All three use the same product, the same words and the same button.

| | A desk through the day | Close to the lid | Three small steps |
| --- | --- | --- | --- |
| Picture | A walnut desk by a window. Seedlings grow up, evening comes, the lamp takes over | The lid, the three baskets and the red mark, larger than life | Three pictures from one locked camera: water, seeds, light |
| Composition | Words on the empty wall, product on the other side | Product in the middle, one line behind it, half of the headline on each side | Three equal pictures above, words below on plain ground |
| Says | "This could stand in my office." | "This is well made." | "I can do that." |
| Weak point | More work than a photograph | Says least about what will grow there | A gift buyer meets a chore first |
| Phone | The room is framed again, upright: words on the wall, product below | The crop tightens to the lid, words underneath | First step large, the other two side by side |
| Right to left | The product changes sides, words start at the right. Never mirrored | The halves of the headline change sides | Steps run from the right |

**Built: the desk through the day.** The first question is "would I want this on my desk?", and only this direction answers it. The other two carry on inside it: scrolling moves the camera in to the lid and the red mark, and the steps open the guides.

## 4.2 The idea that ties it together

Water has a level, and you can see it. On both products a red mark rises and sinks in a clear tube. On the site the logo mark fills as you read, a level line underlines the current page in the menu and stands beside the step you are on, and the last scene of the opening lets you pour water in. Nothing else on the site is decorative.

## 4.3 Tokens

All of them live in [styles/tokens.css](../styles/tokens.css). Change a value there and the whole site follows.

| Group | Rule |
| --- | --- |
| Grid | 12 columns from 1024 px, 8 from 600 px, 4 below. Gutters 24, 24, 16. Margins 48 to 64, 40, 20 |
| Space | Steps of 8 with 4 for fine adjustment: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 |
| Type | Ratio 1.25 from 16 px. Every line height is a multiple of 4. Kufam for headings, IBM Plex Sans for text, IBM Plex Sans Arabic for Arabic text, Noto Nastaliq Urdu for Urdu, Aref Ruqaa for the Arabic line beside English headings |
| Arabic | Text 1 px larger, taller lines, no letterspacing |
| Urdu | Display sizes about a quarter smaller, lines about twice the text size, because Nastaliq hangs from the line |
| Colour | Even steps in OKLCH. Plaster ground, ink words, moss for the farm and the footer, water only as a level, the green of the logo for the main button, its sand for what is chosen, clay only for errors |
| Edges | 4 px radius. 1 px hairlines. No shadows on controls |
| Focus | 3 px ring, 3 px away, water green on light ground and sand on moss |
| Motion | 160 ms for presses, 320 ms for panels, 720 ms for the level beside a chosen step. Every moving scene has a stop button. Nothing moves with reduced motion |

Green, sand and copper come from the MazraRobo logo. The button green is one step darker than the logo (`--go`), so that white words on it are easy to read. Copper stays in the logo and is never a surface. The neutrals lean slightly green so the leaves stay the greenest thing on the screen.

**The logo.** Its shapes are in [lib/logo.ts](../lib/logo.ts), redrawn from the client's picture, and [Mark.tsx](../components/site/Mark.tsx) draws it.

- On light ground the letters are green. On dark ground they are off-white and the greens of the mark are lighter (`--leaf`, `--word`).
- Over the light wall of an opening scene both greens are deeper, because that wall is darker than paper.
- It reads left to right in all three languages. On the narrowest phones, or with very large text, only the mark stays.
- `node studio/brand.mjs` makes the browser icons, the sharing pictures and the logo files in `public/media/brand`. The browser tab shows only the sprout, because the whole mark blurs at that size.

**The front page** has a palette of its own in [welcome.css](../styles/welcome.css): emerald, ivory and the copper of the logo. Its opening is a ride in four chapters through one room, steered by scrolling (`falaj` in [views.ts](../components/world/views.ts), words in [Ride.tsx](../components/welcome/Ride.tsx)):

1. Sunlight falls through a carved screen of eight-pointed stars. Five pieces of solid copper fly in and become مزرعة (mazra'a, farm).
2. Water arrives in a falaj, a copper channel between two banks of soil.
3. The camera flies along it. Wherever the water has passed, plants rise.
4. Evening at the two gardens: the lamps come on, and a warm light stands behind the word.

Then a star opens in the evening and grows until the reader stands in the field with the rover ([Gate.tsx](../components/welcome/Gate.tsx)). The field is a scene of its own that waits under the last stretch of the ride; only one of the two works while the other cannot be seen. After that the page has four plain parts: how we grow, three places, the gift, the way in.

The page is written for Arab readers and never explains an Arabic word to them. It opens in Arabic: `defaultLocale` in [i18n.ts](../lib/i18n.ts).

| To change | Where |
| --- | --- |
| The word | `studio/letters.mjs` traces it from Aref Ruqaa and gives it depth |
| The course of the falaj, its banks | `WAY` in `studio/falaj.mjs` |
| The camera, the plants, the pace of the water | `falaj` in [views.ts](../components/world/views.ts) |
| The star light, the running water | `carved` and `STREAM_F` in [shaders.ts](../components/world/shaders.ts), both calculated |

Afterwards take the stills again: `node studio/posters.mjs welcome-start welcome-end welcome-drop welcome-green welcome-eve`. On a standing screen the word arrives in the evening, because the headline needs the wall in the morning. No domes, lanterns, palms or camels: the page speaks through the script, the geometry, the falaj, the majlis and the gift.

## 4.4 Pictures

There are three kinds, and the site always says which one you are looking at.

| Kind | Label | Where |
| --- | --- | --- |
| Product pictures from the owner | "Product picture" | Homepage, product pages, comparison |
| Our 3D models of C03, C08 and the field machine, live or as stills | "3D view" | Openings, choosers, guides, supplies, gifts |
| Field film and frames from it | "Footage: XMachines" | Homepage and farm page |

**Product pictures in use:** C03-1, 2, 4 and 7, C08-2, 4, 6, 7 and 8. They are never mirrored and never cut through the lamp. Pictures on white are laid on the ground of the page.

**Not in use, and why**

| Picture | Reason |
| --- | --- |
| C03-5, C08-5 | People, and badges such as "Fresh" and "No pollution". It is not known who may use the photographs, and the claims have no proof |
| C03-8 | Lamp and base look slightly different from the other C03 pictures |
| C08-9 | Shows other models as well |
| C03-3, C03-6, C08-1, C08-3 | Drawing with measurements (used as data, drawn again for the page) and pictures that repeat others |

**Still needed**

| Picture | How |
| --- | --- |
| A hand pouring water into the C03 | 50 cm away, looking down at the lid, sleeve rolled up, the red mark visible |
| The C08 in a home in Oman | Kitchen counter, morning light from the side, height of a seated eye |
| The opened box, everything laid out | From above, once the contents are final |
| The real bottle of plant food, seed packets, a pack of sponges | Square, on oak, light from the left. Today plain stand-ins without a name take their place |

A photograph can replace any still without a layout change: put it in [studio/photos.mjs](../studio/photos.mjs) and use its name in the page.

## 4.5 Making pictures and models again

The scenes are code, in [studio/](../studio), so a change to a product updates every picture. Only the steps marked *Blender* need Blender's Python module (`bpy`). The website itself uses none of this.

| Step | Command | What it makes |
| --- | --- | --- |
| 1. Leaves | `python studio/leaves.py <photos> <masters>` | Leaves cut out of the owner's product pictures, with a relief |
| 2. Rooms, *Blender* | `python studio/room.py <masters> light` (then `tops`, `plaster`, `leafy`) | Daylight, table tops, plaster wall, the shadow of the tree outside |
| 3. Products and plants, *Blender* | `python studio/pack.py <masters> c03` (then `c08`, `parts`, `chili`, `basil` …) | Models from [devices.py](../studio/devices.py) and [plants.py](../studio/plants.py) with the light on every corner |
| 4. Field, *Blender* | `npm run machine`, then `python studio/field.py <masters> soil` (then `sky`, `rover`, `ground`) | Soil, evening sky, machine, rows of lettuce, weeds |
| 5. Copy to the site | `python studio/ship.py <masters> public/media/v4/world` | Two sizes of every surface, one for small devices |
| 6. Stills | `node studio/posters.mjs [name …]` | Every still, close-up, guide and share picture, taken by the site's own engine |
| 7. Choosers, *Blender* | `python studio/plans.py <masters> <folder>` | Products and plants from above, on clear ground |
| 8. Product pictures | `node studio/photos.mjs <photos>` | The owner's pictures in the sizes the site needs |

`<masters>` is any folder outside the project, `<photos>` the folder with the unpacked pictures (`c03/`, `c08/`). Do not run more than two Blender steps at once: they share the memory of the graphics chip.

Browsers keep these files for a year. After replacing files that are already live, rename the folder `v4` and change it in [lib/site.ts](../lib/site.ts).

## 4.6 The 3D scenes

Every page opens in a real place, not in an abstract one: a desk, a kitchen counter, a field at the end of the day.

| Page | Place | What happens |
| --- | --- | --- |
| Home | One table by a window | A ride in six chapters, steered by scrolling. Three seedlings grow up. The C03 comes apart in the air. Water fills the room and the camera dives to the roots. The water runs off and leaves the red mark, where a button pours water in. Evening comes and the lamp takes over. Then the camera travels along the table to the C08. The gauge at the edge shows how far the ride has come |
| Home, farm part | Lettuce rows, evening | Scrolling lifts the camera from between the plants to high above the rows |
| Home, further down | The same desk | From seed to harvest in four steps: sow, take root, grow tall, harvest |
| C03, C08 and the chooser | The product alone | Turn it by hand, choose a plant for every position, change the colour (C08), switch the lamp on, lift a basket out and see the roots |
| Pods, plant food, seeds, spares | A table with everything on it | Each thing is set down in turn. A category page moves in on its own |
| Gifts | A box on the desk | It lifts off the C03 and lies down beside it, and the basil goes on growing |
| Support | C03, close | A whole round: the dome comes off, the plants grow, the red mark sinks, water goes in |
| About, comparison | Both products on one table | Both grow at the same time, at the same scale |
| Farms | Lettuce rows before the mountains, evening | The camera drives beside the machine, and the weeds behind it are cut |
| Farms, further down | The machine between the rows | Turn it and change the tool at its back |
| Home, stills | C08 with three ready-made choices, the machine in the field | Pictures from the same models |
| List, contact, policies, not found | The desk without a product | Light moves over the wall |

**What makes it look real**

- **Sizes and shapes come from the owner's pictures.** The C03 follows the drawing. The C08 has no drawing yet, so its proportions were worked out from two pictures. They are used for the model only and never published as measurements.
- **The leaves are real leaves**, cut out of the product pictures, straightened and bent again in 3D. Each kind of plant keeps its own way of growing.
- **One sun.** It comes through a window on the left, past a tree, and moves with the time of day. Everything casts its shadow in it, also on the plants.
- **Soft light is worked out, not guessed.** Blender follows the light around the room and stores the result in every corner of a model, once for daylight and once for the product's own lamp.
- **A camera, not a cartoon.** Bright parts roll off as on film, white plastic is lit as a photographer would light it, and nothing glows that does not glow in life.

**Rules.** The visitor can always turn the view a little. Moving scenes have a stop button. Nothing important is said by movement alone. No product, plant or sentence is ever mirrored.

**Why it runs on weak devices**

- Light that does not change is worked out once in Blender and stored in the model, so the device only has to draw.
- A room has 19,000 to 170,000 triangles, shadows included, and weighs 390 to 740 KB. Small phones get 200 to 360 KB. The field is the largest scene: about 520,000 triangles and 950 KB, on small phones 380,000 and 650 KB.
- In the field, only what the camera or the sun can see is sent to the graphics chip.
- The site watches its own speed and lowers sharpness before movement stutters. It draws nothing while a scene is out of sight.
- Small devices get smaller surfaces and a simpler shadow.
- A scene starts about one screen before the reader reaches it and gives its memory back two screens after. On the way back it starts again as it was left. On a phone the homepage needs at most about 140 MB of graphics memory, instead of 290.
- With reduced motion, data saver, a slow line or no graphics chip, a still picture of the same scene takes over. Both come from the same engine, so the still turns into the live view without a jump.

## 4.7 Ways from one place to the next

| Where | What happens |
| --- | --- |
| From page to page | The camera moves in on the product for a quarter of a second. Then clear water rises and brings the new page with it, in just under a second. The menu stays in place |
| Leaving an opening by scrolling | The camera moves closer and higher |
| Pictures on the homepage | They open like windows and settle while they scroll into view |
| Another language | A soft change in place, where the browser can do it |

Only finished pictures are moved, which the graphics chip does by itself, and the next 3D scene waits until the water has passed. Links stay ordinary links. With reduced motion or data saver, in browsers without view transitions, and when the next page has not arrived within a second, it simply opens. Colours, times and the shape of the wave are in [transit.css](../styles/transit.css), the order of events in [Transit.tsx](../components/site/Transit.tsx).

## 4.8 Changing a scene

The homepage ride is timed in `RIDE`, `RIDES` and `scenes` of the entry `home`; the water is `WET` and `POOL_F` in [shaders.ts](../components/world/shaders.ts). The rooms under water and the parts in the air are an image, not a promise: the text beside them says only what is known about the product.

Cameras, light and movements are in [views.ts](../components/world/views.ts), one entry per page. How products open, lift and grow is in [machine.ts](../components/world/machine.ts). Where the subject stands on the page is in [world.css](../styles/world.css). After a change, take the stills again (step 6), or the page will jump when the live view takes over.
