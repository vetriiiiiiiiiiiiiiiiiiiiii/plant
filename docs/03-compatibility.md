# 3. Compatibility and data table

Generated from [lib/catalogue.ts](../lib/catalogue.ts) by `npm run compat`. Change the catalogue, never this file. The product pages, the comparison, the supplies shelf, the list, the reorder check and the server all read the same source.

**Status words.** *confirmed*: stated in the brief. *provisional*: our working assumption, visible only while `NEXT_PUBLIC_CATALOGUE=preview`. *missing*: nobody has supplied it, and the site says "Not confirmed yet".

Today: 3 confirmed, 29 provisional, 32 missing facts below. Prices and delivery areas are missing for every item.

## Tabletop plants

| Casing | Finishes |
|---|---|
| Round | Limewash, Grey stone, Brushed copper, Fired clay (provisional) |
| Soft square | Limewash, Grey stone, Fired clay (provisional) |

21 of 24 combinations can be chosen. The others show a message and keep the valid part of the choice.

| Code | Plant | Casing | Finish | Picture |
|---|---|---|---|---|
| `T1-ZZ-R-LI` | ZZ plant (*Zamioculcas zamiifolia*) | Round | Limewash | `selector/zz-round-lime` |
| `T1-ZZ-R-ST` | ZZ plant (*Zamioculcas zamiifolia*) | Round | Grey stone | `selector/zz-round-stone` |
| `T1-ZZ-R-CO` | ZZ plant (*Zamioculcas zamiifolia*) | Round | Brushed copper | `selector/zz-round-copper` |
| `T1-ZZ-R-CL` | ZZ plant (*Zamioculcas zamiifolia*) | Round | Fired clay | `selector/zz-round-clay` |
| `T1-ZZ-S-LI` | ZZ plant (*Zamioculcas zamiifolia*) | Soft square | Limewash | `selector/zz-square-lime` |
| `T1-ZZ-S-ST` | ZZ plant (*Zamioculcas zamiifolia*) | Soft square | Grey stone | `selector/zz-square-stone` |
| `T1-ZZ-S-CL` | ZZ plant (*Zamioculcas zamiifolia*) | Soft square | Fired clay | `selector/zz-square-clay` |
| `T1-SN-R-LI` | Snake plant (*Dracaena trifasciata*) | Round | Limewash | `selector/snake-round-lime` |
| `T1-SN-R-ST` | Snake plant (*Dracaena trifasciata*) | Round | Grey stone | `selector/snake-round-stone` |
| `T1-SN-R-CO` | Snake plant (*Dracaena trifasciata*) | Round | Brushed copper | `selector/snake-round-copper` |
| `T1-SN-R-CL` | Snake plant (*Dracaena trifasciata*) | Round | Fired clay | `selector/snake-round-clay` |
| `T1-SN-S-LI` | Snake plant (*Dracaena trifasciata*) | Soft square | Limewash | `selector/snake-square-lime` |
| `T1-SN-S-ST` | Snake plant (*Dracaena trifasciata*) | Soft square | Grey stone | `selector/snake-square-stone` |
| `T1-SN-S-CL` | Snake plant (*Dracaena trifasciata*) | Soft square | Fired clay | `selector/snake-square-clay` |
| `T1-RU-R-LI` | Rubber plant (*Ficus elastica*) | Round | Limewash | `selector/rubber-round-lime` |
| `T1-RU-R-ST` | Rubber plant (*Ficus elastica*) | Round | Grey stone | `selector/rubber-round-stone` |
| `T1-RU-R-CO` | Rubber plant (*Ficus elastica*) | Round | Brushed copper | `selector/rubber-round-copper` |
| `T1-RU-R-CL` | Rubber plant (*Ficus elastica*) | Round | Fired clay | `selector/rubber-round-clay` |
| `T1-RU-S-LI` | Rubber plant (*Ficus elastica*) | Soft square | Limewash | `selector/rubber-square-lime` |
| `T1-RU-S-ST` | Rubber plant (*Ficus elastica*) | Soft square | Grey stone | `selector/rubber-square-stone` |
| `T1-RU-S-CL` | Rubber plant (*Ficus elastica*) | Soft square | Fired clay | `selector/rubber-square-clay` |

| Fact | Value |
|---|---|
| contents | plant, pot, cartridge, card (provisional) |
| dimensions | **missing** |
| weight | **missing** |
| power | **missing** |
| capacity | **missing** |
| refillable | true (provisional) |
| warranty | **missing** |
| stock | **missing** |

## Home gardens

| Fact | 12-plant garden | 30-plant garden |
|---|---|---|
| positions | 12 (confirmed) | 30 (confirmed) |
| included starters (allowance) | 6 (provisional) | 12 (provisional) |
| place | counter (provisional) | floor (provisional) |
| footprint | **missing** | **missing** |
| height | **missing** | **missing** |
| water | top (provisional) | top (provisional) |
| tank | **missing** | **missing** |
| light | **missing** | **missing** |
| power | **missing** | **missing** |
| contents | garden, starters, food, guide (provisional) | garden, frame, starters, food, guide (provisional) |
| extras | pods, food (provisional) | pods, food (provisional) |
| warranty | **missing** | **missing** |

Growing positions and included starters are two separate numbers. The site never derives one from the other.

### Crops

| Crop | 12-plant garden | 30-plant garden | Sold in |
|---|---|---|---|
| Basil | fits | fits | `POD-HERB`, `SEED-BAS` |
| Mint | fits | fits | `POD-HERB` |
| Parsley | fits | fits | `POD-HERB` |
| Chives | fits | fits | `POD-HERB` |
| Rocket | fits | fits | `POD-LEAF`, `SEED-ROC` |
| Green lettuce | fits | fits | `POD-LEAF`, `SEED-LET` |
| Red lettuce | fits | fits | `POD-LEAF` |
| Chard | does not fit | fits | `POD-CHRD` |
| Viola | **not confirmed** | **not confirmed** | `POD-FLWR` |

## Supplies

| Code | Item | Format | Pack | Seeds inside | Plant food inside | Tabletop plant | 12-plant garden | 30-plant garden | Needs | Regions | Stock |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `POD-HERB` | Kitchen herbs | Pre-seeded pods | 6 (provisional) | yes | **missing** | does not fit | fits | fits | – | **missing** | **missing** |
| `POD-LEAF` | Leafy greens | Pre-seeded pods | 6 (provisional) | yes | **missing** | does not fit | fits | fits | – | **missing** | **missing** |
| `POD-CHRD` | Chard | Pre-seeded pods | 6 (provisional) | yes | **missing** | does not fit | does not fit | fits | – | **missing** | **missing** |
| `POD-FLWR` | Edible flowers | Pre-seeded pods | 6 (provisional) | yes | **missing** | does not fit | **not confirmed** | **not confirmed** | – | **missing** | **missing** |
| `INS-OPEN` | Empty inserts | Empty inserts | 6 (provisional) | no | false (provisional) | does not fit | fits | **not confirmed** | – | **missing** | **missing** |
| `FOOD-01` | Plant food | Plant food | 1 (provisional) | no | true (confirmed) | **not confirmed** | fits | fits | – | **missing** | **missing** |
| `SEED-BAS` | Basil seeds | Seed packet | 1 (provisional) | yes | false (provisional) | does not fit | fits | **not confirmed** | `INS-OPEN` | **missing** | **missing** |
| `SEED-LET` | Lettuce seeds | Seed packet | 1 (provisional) | yes | false (provisional) | does not fit | fits | **not confirmed** | `INS-OPEN` | **missing** | **missing** |
| `SEED-ROC` | Rocket seeds | Seed packet | 1 (provisional) | yes | false (provisional) | does not fit | fits | **not confirmed** | `INS-OPEN` | **missing** | **missing** |
| `CART-T1` | Water cartridge | Water cartridge | 1 (provisional) | no | false (provisional) | fits | does not fit | does not fit | – | **missing** | **missing** |

## What the rules do

1. `fits: 'unknown'` never counts as a yes. The item shows "Not confirmed for this system", and it cannot be added for that system.
2. Moving from one garden to the other keeps every valid starter and lists the rest with a reason (`moveStarters`).
3. An order that is repeated later is checked again against this table (`check`). Items that no longer fit are left out and named.
4. The server repeats the same check before it accepts a request (`cleanItems`).
5. With `NEXT_PUBLIC_CATALOGUE=live`, anything that is not *confirmed* disappears from the shop.
