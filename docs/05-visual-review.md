# 5. Visual review

Done on 29 December 2026, on the finished site with the two real products, in English, Arabic and Urdu.

Every page type was rendered at 360, 390, 768, 1024 and 1440 px and looked at, then corrected and rendered again. The openings were checked at more sizes, because words stand on a picture there. Pictures came from Chrome with an emulated screen, and the main pages were looked at again in WebKit, the engine inside Safari. What could not be checked is listed in [5.8](#58-not-tested). Reviews of earlier versions of the site are in the history of this file.

To repeat a check, open any page with `?review=1` on a preview. The bar at the bottom lays the grid over the page, turns it grey, shrinks it to a thumbnail or stops the motion.

## 5.1 First glance

The opening was shrunk to a thumbnail and turned grey, at 1440 and 390 px in all three languages. Each time the eye goes to the plants under their lamp, then the headline, then the one lemon button. Nothing else competes. **Passed.**

## 5.2 Alignment

The grid was laid over the opening, the growing story, the chooser, the C08, supplies and farm sections at 390, 768 and 1440 px.

- Text, pictures, buttons and form fields share the same column edges.
- On upright screens, words and product each have their own part of the opening. The words end where the product begins, in every language, because the opening grows with the words.
- The products are never cut through the lamp and never mirrored. In Arabic and Urdu the layout moves around them.

## 5.3 Reading

**Contrast over pictures.** Measured against the pixels really behind each word, not against an average, at the beginning and at the end of each opening. The target is 4.5:1 for text and 3:1 for large headings.

| Screen | Lowest value |
| --- | --- |
| Phones upright: 360×640, 375×553, 390×664, 390×844, 412×732 | 6.8:1 |
| Phone held sideways: 844×390 | 4.6:1 |
| Tablets upright: 768×1024, 820×1180 | 6.9:1 |
| Tablets lying down: 1024×768, 1180×820 | 5.0:1 |
| Laptops and desktops: 1366×768, 1440×900, 1920×1080 | 5.6:1 |

All three languages, all openings, moving and as still pictures: 93 measuring runs, no word below the target.

**Text at 200%.** Checked twice: with the browser's own text size at 32 px, and with every text doubled. Everything wraps or stacks, nothing is cut off, nothing scrolls sideways.

**Keyboard focus.** The ring was measured on 747 controls across 13 page views. It is visible on all of them. The ring changes colour with the ground: dark ink over daylight pictures, lemon over evening pictures and the field, water green on the pages, a light and dark double ring on the plants of the choosers.

**Mixed text.** Product codes, numbers with units and Omani rial prices keep their order inside Arabic and Urdu lines. Prices use figures of equal width.

## 5.4 Picture quality

- **Against the product pictures.** The models were laid beside the owner's pictures: outline of base, lid, lamp and pole, position of the baskets, water mark, touch button. The C03 follows the printed measurements. The C08 was fitted to two pictures.
- **Still and live.** Both come from the same engine. Laid over each other at the moment of change they match to the pixel, and the colours differ by 1 to 5 steps of 255. Nobody sees the change.
- **White stays white.** The housing is lit until it reads as white plastic and not as beige, without losing the warm light of the room.

## 5.5 Without animation

Every journey was also walked with motion switched off. Each opening becomes a finished still picture with the same words and the same buttons, and the homepage opening becomes three pictures. The choosers still follow every choice of plant or colour. Buttons that only make sense in a moving view disappear. Results are in [06-tests.md](06-tests.md).

## 5.6 Homepage share

The brief asks for about 55, 30 and 15% as a starting point.

| | C03 | C08 and supplies | Farms | Shared (questions, contact) |
| --- | --- | --- | --- | --- |
| 1440 px, still | 57% | 25% | 12% | 5% |
| 1440 px, moving | 58% | 25% | 12% | 5% |
| 390 px, still | 56% | 27% | 11% | 6% |
| 390 px, moving | 57% | 26% | 11% | 6% |

Counting only the three businesses, the still desktop page is 60, 27 and 13%. The moving opening adds height to the C03, because the reader scrolls through one scene.

## 5.7 What was found and fixed

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| Home, gifts | All | 360 to 390, short screens | Words ran across the lamp, down to 1.1:1 | Words and product have their own rows. Smaller lines on short phones |
| Home | All | All | For a third of a second the picture vanished when the live view took over | The picture now fades away in front of the live view. A test watches every frame |
| Home, growing story | All | From 1024 | The picture that stays in place covered half of the two lists below | The lists pass in front of it |
| Home | All | 390 | The new scroll effects made the page wider than the screen | The picture boxes may shrink again |
| Home, third scene | EN | 1024 | The headline touched the pole | The product stands further aside on nearly square screens |
| About, farms | EN | 1024 | Words over leaves and over the green rows, 3.0 and 3.4:1 | Same proportions as on a wide screen, softer ground behind the words |
| Not found | All | 1024, 1440 | The last links stood on dark wood | The wall is higher on this page |
| Not found | All | All | Only the still picture, the live view never started | It starts, and can be stopped |
| C03, C08 | All | Phones held sideways | Lamp and base cut off | Product and choices side by side |
| Policies | All | All | The first line stuck to the picture | Space |
| C08 section, comparison | All | 390 and 1024, doubled text | Words ran out of a narrow column | They break |
| All moving scenes | All | All | The white housing looked beige, and light leaked out of the top of the lamp at night | Light corrected in the model |
| Home, comparison | EN | 1440 | White menu words over the white lamp in the last scene | Solid menu there |
| C03, C08 | All | All | A row of buttons appeared late and pushed the page down, so a change of language lost the place | The row is there from the start |
| C03, C08 | All | All | Heading levels skipped | In order |
| C03, C08 | All | Sharp phone screens | Plant pictures from above were missing in the finest size | Added |
| Home | UR | All | A gap before one letter of the headline, which is in the typeface itself | Headline worded without it |
| All openings, choosers | All | All | The focus ring was too pale over pictures (2.9:1), and leaves of the neighbour covered it in the choosers | Dark ring over pictures, double ring on plants, always in front |
| Home | All | All | The C08 had only 17% of the page together with supplies | Two more sections: ready-made choices and the lamp at its heights |
| Farms | All | All | A million triangles in every picture, most of them outside it | Only what can be seen is drawn: half on a desktop, a third on a phone, same picture to the pixel |
| Live mode | All | All | "Not confirmed yet" in red, and an empty shelf without a way on | Calm wording and a link to write to us |
| Design page | EN | All | The previews still followed the old pictures | Composed again |

## 5.8 Not tested

- **Real devices.** Screen sizes were emulated. Safari's engine was tested on the Mac, not on a phone. A real iPhone, an older Android phone and a tablet still need a look.
- **Firefox.** Not opened.
- **Screen readers.** Names, roles, order and language marks were checked in the page structure, not by listening.
- **Native reading.** Nobody with Arabic or Urdu as a first language has read the texts yet.
- **The products themselves.** Colours, sizes and light match the pictures. Nobody has held the model next to a real C03 or C08.
