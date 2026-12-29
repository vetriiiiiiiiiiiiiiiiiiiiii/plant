# 3. Compatibility and data table

Generated from [lib/catalogue.ts](../lib/catalogue.ts) by `npm run compat`. Change the catalogue, never this file. The product pages, the comparison, the supplies shelf, the list, the reorder check and the server all read the same source.

**Status words.** *confirmed*: stated by the client, or readable on the client's own pictures and drawing. *provisional*: our working assumption, visible only while `NEXT_PUBLIC_CATALOGUE=preview`. *missing*: nobody has supplied it, and the site says "Not confirmed yet".

Today: 16 confirmed, 26 provisional and 29 missing facts below. Prices and delivery areas are missing for every item.

## The two products

| Fact | C03 | C08 |
|---|---|---|
| Positions | 3 (confirmed) | 8 (confirmed) |
| Made for | office and small homes (confirmed) | home (confirmed) |
| Colours | white (confirmed) | white, black (confirmed) |
| Lamp | round (confirmed) | ring (confirmed) |
| Lamp slides on its pole | yes (confirmed) | yes (confirmed) |
| Red mark for the water | yes (confirmed) | yes (confirmed) |
| Base | wide 120, high 106 mm (confirmed) | **missing** |
| Base to lamp, pulled out | 319.3 mm (confirmed) | **missing** |
| Lamp, width | 120 mm (confirmed) | **missing** |
| Water it holds | **missing** | **missing** |
| Power | **missing** | **missing** |
| Weight | **missing** | **missing** |
| In the box | device, baskets, domes, sponges, guide (provisional) | device, baskets, domes, sponges, guide (provisional) |
| Offered beside it | sponges, food, seeds (provisional) | sponges, food, seeds (provisional) |
| Warranty | **missing** | **missing** |
| Stock | **missing** | **missing** |

Order codes: `C03-WH`, `C08-WH`, `C08-BK`.

## What grows in them

"Fits" means one thing only: the client's pictures show this plant growing in this product.

| Plant | C03 | C08 | Sold as |
|---|---|---|---|
| Basil | fits | fits | `POD-BASIL`, `SEED-BASIL` |
| Mint | fits | **not confirmed** | `SEED-MINT` |
| Peppers | fits | fits | `POD-CHILI`, `SEED-CHILI` |
| Cherry tomatoes | fits | fits | `SEED-TOMATO` |
| Green lettuce | **not confirmed** | fits | `POD-LETTUCE`, `SEED-LETTUCE` |
| Red lettuce | **not confirmed** | fits | `SEED-RED` |

**Ready-made choices**

| Product | Name | Plants |
|---|---|---|
| C03 | fruit | 3 × peppers |
| C03 | herbs | 2 × basil, 1 × mint |
| C03 | mixed | 1 × basil, 1 × peppers, 1 × cherry tomatoes |
| C08 | mixed | 2 × basil, 1 × peppers, 2 × cherry tomatoes, 2 × green lettuce, 1 × red lettuce |
| C08 | salad | 4 × green lettuce, 4 × red lettuce |
| C08 | fruits | 4 × peppers, 4 × cherry tomatoes |

## Supplies

| Code | Item | Format | Pack | Seeds inside | Plant food inside | C03 | C08 | Needs | Regions | Stock |
|---|---|---|---|---|---|---|---|---|---|---|
| `POD-BASIL` | Basil pods | Sponges with seeds | 3 (provisional) | yes | **missing** | fits | fits | – | **missing** | **missing** |
| `POD-CHILI` | Pepper pods | Sponges with seeds | 3 (provisional) | yes | **missing** | fits | fits | – | **missing** | **missing** |
| `POD-LETTUCE` | Lettuce pods | Sponges with seeds | 3 (provisional) | yes | **missing** | **not confirmed** | fits | – | **missing** | **missing** |
| `SPONGE-10` | Grow sponges | Empty sponges | 10 (provisional) | no | no (provisional) | fits | fits | – | **missing** | **missing** |
| `FOOD-01` | Plant food | Plant food | 1 (provisional) | no | yes (confirmed) | fits | fits | – | **missing** | **missing** |
| `SEED-BASIL` | Basil seeds | Seed packet | 1 (provisional) | yes | no (provisional) | fits | fits | `SPONGE-10` | **missing** | **missing** |
| `SEED-MINT` | Mint seeds | Seed packet | 1 (provisional) | yes | no (provisional) | fits | **not confirmed** | `SPONGE-10` | **missing** | **missing** |
| `SEED-CHILI` | Pepper seeds | Seed packet | 1 (provisional) | yes | no (provisional) | fits | fits | `SPONGE-10` | **missing** | **missing** |
| `SEED-TOMATO` | Cherry tomato seeds | Seed packet | 1 (provisional) | yes | no (provisional) | fits | fits | `SPONGE-10` | **missing** | **missing** |
| `SEED-LETTUCE` | Green lettuce seeds | Seed packet | 1 (provisional) | yes | no (provisional) | **not confirmed** | fits | `SPONGE-10` | **missing** | **missing** |
| `SEED-RED` | Red lettuce seeds | Seed packet | 1 (provisional) | yes | no (provisional) | **not confirmed** | fits | `SPONGE-10` | **missing** | **missing** |
| `BASKET-3` | Baskets | Spare part | 3 (provisional) | no | no (provisional) | fits | **not confirmed** | – | **missing** | **missing** |
| `DOME-3` | Grow domes | Spare part | 3 (provisional) | no | no (provisional) | fits | **not confirmed** | – | **missing** | **missing** |

## Waiting for an answer

- Mint in the C08
- Green lettuce in the C03
- Red lettuce in the C03
- Baskets for the C08
- Grow domes for the C08

Until somebody has tried it, the site shows these as "not confirmed" and does not let anybody order them together.

## What the rules do

1. `unknown` never counts as a yes. The item stays visible, says so, and cannot be added for that product.
2. Changing from one product to the other keeps every plant that also grows in the new one and names the rest with a reason (`movePlan`).
3. An order that is repeated later is checked again against this table (`check`). Items that no longer fit are left out and named.
4. The server repeats the same check before it accepts a request (`cleanItems`).
5. With `NEXT_PUBLIC_CATALOGUE=live`, anything that is not *confirmed* disappears from the shop.
