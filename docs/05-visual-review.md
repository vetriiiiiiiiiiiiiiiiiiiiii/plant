# 5. Visual review

Done on 28 and 29 December 2026, on the finished site, in English, Arabic and Urdu.

Every page type was rendered at 360, 390, 768, 1024 and 1440 px and looked at, then corrected and rendered again. The opening was checked at 14 window sizes, because words stand on a picture there. Pictures came from Chrome with an emulated screen. The homepage and the main shop pages were then looked at again in WebKit, the engine inside Safari: same layout, same colours, same moving opening. What could not be checked is listed in [5.8](#58-not-tested).

To repeat a check, open any page with `?review=1` on a preview. The bar at the bottom lays the grid over the page, turns it grey, shrinks it to a thumbnail or stops the motion.

## 5.1 First glance

The opening was shrunk to a thumbnail and turned grey, at 1440 and 390 px in all three languages. Each time the eye goes to the plant, then the headline, then the one lemon button. Nothing else competes. **Passed.**

## 5.2 Alignment

The grid was laid over the opening, care, buying, gardens, supplies, gifting and farm sections at 390, 768 and 1440 px.

- Text, pictures, buttons and form fields share the same column edges.
- The tallest and the widest plant were both checked in the selector: at least 20 px of clear space above every leaf at all five widths.
- Pots, plants and hardware are never mirrored in Arabic and Urdu. The layout moves around them.

## 5.3 Reading

**Contrast over pictures.** Measured against the pixels really behind each word, not against an average. The target is 4.5:1 for text and 3:1 for large headings.

| Where | Sizes measured | Lowest text | Lowest heading |
| --- | --- | --- | --- |
| Opening, office | 14 | 4.7:1 (brand name, small phones) | 6.5:1 |
| Second scene, home and office | 14 | 4.7:1 (brand name, small phones) | 6.1:1 |
| Third scene, cartridge in | 6 | 4.6:1 (render note, 2560 px) | 3.8:1 (Arabic and Urdu, 1024 px) |
| Third scene, cartridge out | 6 | 4.8:1 (render note, 2560 px) | 5.8:1 |

The 14 sizes: 360×640, 360×740, 375×553, 390×664, 390×844, 412×732, 768×1024, 1024×768, 1024×1366, 1280×640, 1366×768, 1440×900, 1920×1080 and 2560×1440. On upright screens the third scene has its words on plain ground, so it needs no measurement.

**Text at 200%.** Checked twice: with the browser's own text size at 32 px, and with the page zoomed to double text. Everything wraps or stacks, nothing is cut off, nothing scrolls sideways.

**Keyboard focus.** The ring was measured on 717 controls across 13 page views. It changes colour with the ground it stands on: dark ink over the opening pictures, water green on light ground, lemon on dark ground.

**Mixed text.** Product codes, Latin plant names, numbers with units and Omani rial prices keep their order inside Arabic and Urdu lines. Prices use figures of equal width.

## 5.4 Picture quality

Compressed pictures were compared with the 16-bit originals at full size.

| Part of the picture | AVIF | WebP |
| --- | --- | --- |
| Leaves | 39.4 dB | 38.0 dB |
| Bare wall | 50.1 dB | 49.0 dB |
| Pot | 46.5 dB | 44.7 dB |
| Curtain | 50.2 dB | 48.3 dB |
| Sofa and table | 49.0 dB | 48.0 dB |

- Higher is closer to the original. Above roughly 38 dB the difference is hard to see even side by side.
- Average colour moves by less than half a step out of 255.
- Walls show no bands, even with the contrast raised eight times.
- **Changing the finish changes only the finish.** Across the seven casing and finish pictures of each plant, leaf colour differs by at most 0.7 of 255 and the outline by at most 2 px of 1200.

## 5.5 Without animation

Every journey was also walked with motion switched off. The opening becomes three still pictures with the same words and the same buttons. All buying, gifting, garden and farm steps work the same way. Results are in [06-tests.md](06-tests.md).

## 5.6 Homepage share

The brief asks for about 55, 30 and 15% as a starting point.

| | Tabletop | Gardens and supplies | Farms | Shared (support, questions) |
| --- | --- | --- | --- | --- |
| 1440 px, still | 55% | 27% | 11% | 7% |
| 1440 px, moving | 59% | 24% | 10% | 6% |
| 390 px, still | 57% | 23% | 12% | 8% |
| 390 px, moving | 61% | 21% | 11% | 7% |

Counting only the three businesses, the still desktop page is 59, 29 and 12%. The moving opening adds height to the tabletop part, because the reader scrolls through one picture.

## 5.7 What was found and fixed

### Opening

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| Home, second scene, "Office" | UR, EN, AR | 375 to 412, browser bars showing | The end of the paragraph ran into the window frame, down to 2.0:1 | Words tightened for each language. Now clear of the frame and 7.6:1 or better |
| Home, second scene, "Office" | AR | 1440, 1920 | One line crossed the shaded end of the chair, 3.5:1 | Shadow lifted in the picture, 5.1:1 |
| Home, cartridge out | EN | 1024 to 1440 | Paragraph over the dark corner of the sofa, 2.7:1 | Shadow lifted in the picture, 5.0:1 |
| Home, cartridge out | EN, AR | 1280, 1440 | Words sank with the water level and "Put it back" left the screen | Words and button stay where they are. The pointer line draws back while the cartridge is out |
| Home, third scene | EN | 1024 | Headline in four lines, close to the header | Three lines |
| Home | AR, UR | 1024 to 1920 | Words over a dark curtain, a chair and a sofa corner, 1.4 to 3.8:1 | Room rendered again with pale fabric and a second soft light |
| Home | UR | 1366 | Second link 4.1:1 | Deeper ink over pictures, 5.4:1 |
| Home | EN | 2560 | Paragraph 4.49:1 in the second scene | 5.2:1 |
| Home | EN | 1024, 1920 | "Concept render" 3.2 and 3.4:1 | Moved onto the bare wall, above 9:1 |
| Home | All | 360, 390 | Button lay over the pot, 2.5 to 4:1 around it | The pot stands clear between words and button |
| Home | EN | 390 | Headline in four lines | Three lines, sized to the screen |
| Home | UR | 360 | Headline touched the leaves | Smaller lines, picture lower |
| Home | EN, UR, AR | 360 to 375 | Brand name missing from the header | Space shared out again |
| Home | EN | 1024×1366 | Paragraph close to the window frame | More room above the picture |
| Home | AR | 1024 | Paragraph touched the window frame | Narrower text block |
| Home, second scene | EN | 1024 | Words crossed the edge of the table | Words stay on the wall |
| Home, second scene | UR | 1280×640 | "Office / Home" squeezed | Own line height |
| Home | EN | Phones, tablets | Arabic line missing, or only 15 px tall | Shown wherever the height allows, never under 20 px |
| Home | EN | 1440 | Once, for a moment, a bare wall without the plant | The moving picture is drawn first and shown second |
| Home | All | Desktop | After a jump to the top, the pointer line stayed across the pot for half a second | Leaves at once |
| Home, care section | All | Slow line | After a jump to this section the cut-open pot took 8 s to appear at 700 kbit/s | Lighter fonts, and this picture loads before smaller ones. See [06-tests.md](06-tests.md#64-slow-connection) |

### Tabletop plants

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| Selector | All | 360 to 1024 | Tallest leaf hidden under the header, by 26 px at 360 | Plants grow from the point where the pot stands, at least 20 px clear |
| Selector, all pictures | All | All | Copper looked tan, leaves grey. The export read the colours in the wrong space | Export corrected, every picture made again |
| Selector | UR | 1024 | Price note squeezed beside the button | Button drops to its own line |
| "Which plant suits the spot?" | UR | 768 | Facts of the three plants not level | Shared rows |
| Selector thumbnails | All | All | Grey box and a faint line behind the pots | Shadow edges fade out |

### Home gardens

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| 12 and 30 | All | From 1024 | The legend slid over the tray while choosing crops | Tray and legend stay together |
| 12 | AR | 1024 | "On request" broken over two lines | Wider price column |
| 12 | EN | 1440 | Headline lines too far apart | Own line height |
| Comparison | AR | 768 | Two columns nearly touching | Wider gap |
| Comparison | EN | 390, double text | "Not confirmed yet" overlapped and the page scrolled sideways | Table stacks |
| Home, "From the box to the first cut" | UR, EN | 360, 768 | Link touched the paragraph | More space |

### Supplies, gifting, farms

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| Supplies | AR | 1024 | The two garden buttons had different widths | Equal halves |
| Supplies | All | Phones | A lone "2" at the start of a line | Number stays with its crop |
| Farms | All | 1024, double text | Form choices ran off the screen | They wrap |
| 12 and 30, selector | All | Double text | Numbers over labels, finish names over each other | They stack |
| Farms | All | All | The chosen tool looked like a hole in the dark ground | Filled light, dark letters |
| Farms | All | Mouse | The small rover pointer covered the large machine while turning it | An open hand there |
| Farms | All | All | A blurred still for "Weeding" | A sharper frame from the same film |
| Home, farm part | All | All | Only 8% of the page | Now 10 to 12% |

### Everywhere

| Page | Language | Width | Seen | Fixed |
| --- | --- | --- | --- | --- |
| All | All | All | Focus ring hard to see on the grey wall, the dark table and the chosen garden | Ring colour follows the ground |
| All | AR, UR | All | Latin plant names and codes jumped to the far left | Kept in their place in the line |
| All | AR, UR | All | English commas after Arabic and Urdu words | Arabic commas |
| All | All | All | Words slid under a see-through header | The header turns solid when words reach it |
| All | UR | All | Latin letters and numbers inside Urdu text looked bookish, with serifs. Found in Safari's engine, true in every browser | They use the site's own Latin fonts |
| All | EN, AR | Slow line | A 234 KB Urdu font was loaded to show one word in the language menu | The two language names have tiny fonts of their own, and each language loads only what it shows |
| Pictures | All | All | Seam in the cut-open pot, dashed roots, a gap in the wall, floating stems | Corrected in the models and rendered again |

## 5.8 Not tested

- **Real devices.** Screen sizes were emulated. Safari's engine was tested on the Mac, not on a phone. A real iPhone, an older Android phone and a tablet still need a look.
- **Firefox.** Not opened.
- **Screen readers.** Names, roles, order and language marks were checked in the page structure, not by listening.
- **Native reading.** Nobody with Arabic or Urdu as a first language has read the texts yet.
- **Real finishes.** Colours match the renders. They cannot match a sample that does not exist yet.
- **Photographs.** The layout is ready for them. The hand with the cartridge is still missing, see [04-art-direction.md](04-art-direction.md).
