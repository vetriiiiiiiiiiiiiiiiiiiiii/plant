# 2. Blueprint

## 2.1 The idea: one line of water

The pot has one feature a buyer will recognise in a close crop: **a notch in its flat rim, and below it a slim window that shows the water level.** The cartridge docks in the notch. You can read the water from your chair.

That line does three jobs across the site:

1. **Hero:** it is the detail the eye lands on after the plant.
2. **Engineering:** the camera moves to it, and it explains where water goes and what you do.
3. **Selector:** when you change a finish, the new one rises up the pot to a level line.

The logo mark is the same shape: a rim, a notch, a level.

## 2.2 Sitemap

| Address | Who it is for | Main action |
| --- | --- | --- |
| `/` | Everyone | Explore tabletop plants |
| `/tabletop` | Buying one plant for a desk or home | Choose plant, casing, finish, then request |
| `/gifting` | One gift, or many for a company | Choose a gift / Ask for a corporate quote |
| `/gardens` | Deciding between 12 and 30 | Two questions, then a reasoned answer |
| `/gardens/12`, `/gardens/30` | Buying a garden | Pick included starters, then request |
| `/supplies` and `/supplies/pods`, `/plant-food`, `/seeds`, `/cartridges` | Owners coming back | Choose my system / Browse all supplies |
| `/farms` | Farm operators | Request a consultation (never a cart) |
| `/support`, `/support/tabletop`, `/support/gardens` | Owners | Illustrated guides, FAQs |
| `/list` | Everyone with something chosen | Review, edit, send request |
| `/about`, `/contact`, `/delivery`, `/returns`, `/warranty`, `/privacy`, `/terms`, `/shop-information` | Trust and law | Read, contact |
| `/design` | The client and the team, hidden from search | Visual proof, tokens, shot list |

All addresses exist under `/en`, `/ar` and `/ur`. Old addresses redirect: `/growing` to `/gardens`, `/robotics` and `/applications` to `/farms`.

**Header:** Tabletop plants, Home gardens, Farm automation, Pods, plant food & seeds (opens to all categories at once), Support, language, list. On phones, supplies has its own button in the bar, outside the menu.

## 2.3 Buyer journeys

| Visitor | Path | Passes when |
| --- | --- | --- |
| Wants one plant | Home → selector (on the same page) → list → send | A valid plant, casing and finish is chosen without touching gardens |
| Buys a gift | Home → Gifting → "what they receive" → list with a note | The buyer can say exactly what arrives |
| Company buyer | Gifting → quantity, city, date, branding → sent | One short form, clear result |
| Household | Gardens → where it stands, what to grow → 12, 30 or neither → starters → list | The reason is stated, and invalid picks are flagged after a change |
| Owner | Any page → supplies → my system → pack → list | Two taps from any page, no account |
| Farmer | Farms → size → operation → details → sent | No cart, clear result, retry keeps the answers |

## 2.4 Three visual directions

Same product, same words, same button. All three are rendered on `/design`.

| | A. The desk | B. The surface | C. The minute |
| --- | --- | --- | --- |
| Picture | A Muscat office, dark Hajar ridges out of focus, one plant off centre | Studio, raking light across rim, notch and finish | Three frames: lift, fill, dock |
| Says to an Omani buyer | "This belongs in my office, and on my client's desk" | "This is made with care" | "I can keep this alive" |
| Needs | Finished sample, one styled office, one plant | Every final finish, macro lens | A hand model, working cartridge |
| Phone and right-to-left | One wide master with the pot in the middle, cropped left or right. The picture is never flipped | Works at any crop | Frames stack vertically, order follows reading direction |
| Weakness | Needs a believable room | Could sell any vase | Slow to read in one glance |

**Recommended: A**, with B's light used for the selector and C's sequence used for the care section. A answers the first question a buyer has ("would I want this on my desk?") before anything technical.

## 2.5 Wireframes

```
DESKTOP 1440 (12 columns)                          PHONE 390 (4 columns)
+--------------------------------------------+     +----------------------+
| mark  Tabletop Gardens Farm Supplies  EN 0 |     | mark   Supplies  0 = |
|                                            |     | A plant for your     |
|  A plant for your        \ | /             |     | desk, watered        |
|  desk, watered          \ \|/ /            |     | while you work.      |
|  while you work.         \ | /             |     |        \ | /         |
|  one sentence           .-----.            |     |       \ \|/ /        |
|  [Explore tabletop]     | |   |  cup       |     |        \ | /         |
|  ------------------------ level line       |     |       .-----.  cup   |
+--------------------------------------------+     |       | |   |        |
| cols 1-4 text | 5 air | 6-12 product       |     | [Explore tabletop]   |
                                                   +----------------------+
SELECTOR                                           SELECTOR
+---------------------------+----------------+     +----------------------+
|                           | Plant  o o o   |     |  picture (sticky)    |
|  locked camera            | Casing o o     |     |                      |
|  only the choice changes  | Finish o o o o |     | Plant / Casing /     |
|                           | care, delivery |     | Finish               |
|                           | total [Add]    |     | total [Add] (bar)    |
+---------------------------+----------------+     +----------------------+
12 OR 30                                           12 OR 30
+---------------------+----------------------+     +----------+-----------+
| 12, same camera     | 30, same camera      |     | 12       | 30        |
| shared scale line across both              |     | rows stay side by    |
| row by row: footprint, height, water ...   |     | side, label on top   |
+---------------------+----------------------+     +----------+-----------+
```

## 2.6 Homepage share

| Part | Sections | Target |
| --- | --- | --- |
| Tabletop | Hero, two rooms, close-ups, care, selector, buy or gift | about 55% |
| Gardens | 12 and 30, two questions, starters, setup, crops, supplies | about 30% |
| Farms | Field film, field stills, three paths (small, large, unsure), consultation | about 15% |

Measured shares are recorded in `05-visual-review.md`.

## 2.7 Languages

- English left to right. Arabic and Urdu right to left. Pictures of the product are never mirrored.
- Kufam for Latin and Arabic headings, IBM Plex Sans and IBM Plex Sans Arabic for text, Noto Nastaliq Urdu for Urdu. All are open-licence fonts.
- English pages keep a quiet Arabic line under main headings, as the owner asked.
- Page, chosen plant, starters, list and review settings survive a language switch.
- English opens by default until the client decides. A first-time visitor whose browser asks for Arabic or Urdu gets that language.
- Arabic and Urdu copy is drafted here and **needs a native review before launch.**

## 2.8 Catalogue rules

One file, `lib/catalogue.ts`, feeds the selector, product pages, comparison, supply finder, list and this table's generated twin, `03-compatibility.md`.

- Every fact is marked `confirmed`, `provisional` or `missing`.
- `NEXT_PUBLIC_CATALOGUE=preview` shows the concept range with a visible "concept range" label. `live` hides everything not confirmed.
- Unknown compatibility is shown as "not confirmed yet" and cannot be added for that system.
- Paid extras are never preselected.
- Changing a garden keeps valid picks and lists the ones that need a second look.

## 2.9 Backend

| Piece | At launch | Later |
| --- | --- | --- |
| Site | Next.js, statically generated per language | |
| Catalogue | Typed file in the repository, edited by a developer | A translated CMS once prices and stock change weekly |
| Orders | "Send request" to the team. No payment is taken | Checkout through a bank or provider licensed in Oman |
| Enquiries | One endpoint, separate routes for orders, gifting, farms and support | CRM |
| Accounts | None. The list and last order live on the visitor's device | Order history, reminders by consent |
| Privacy | Consent text and time stored with each enquiry | Retention job that erases closed enquiries |
| Backups | Git for content, daily export on the enquiry store | |
| Access | Hosting and enquiry inbox limited by named roles | |

## 2.10 Search and measurement

- Each audience has its own landing page: `/tabletop`, `/gifting`, `/gardens`, `/supplies`, `/farms`.
- Localised titles, descriptions, canonical and language alternates, sitemap. Structured data covers organisation, breadcrumbs and FAQs. Product data is added only when a price is confirmed.
- Events, sent nowhere until the client picks a tool and visitors consent: `config_start`, `product_select`, `model_compare`, `supply_search`, `repeat_order`, `enquiry_sent`.

## 2.11 Scope and cost

Only published prices are quoted. Everything else needs a real quote.

| Item | Launch | What we know |
| --- | --- | --- |
| Hosting | Yes | Vercel Pro is [20 US dollars per developer seat a month](https://vercel.com/docs/plans/pro) |
| Domain | Yes | The regulator's [2012 fee list](https://www.tra.gov.om/pdf/625decision120-2012en.pdf) shows OMR 15 a year for `.om`. International resellers charge far more. Needs a local contact |
| Online selling licence and shop verification | Yes, before trading | Fee to be read from the Oman Business Platform |
| Product photography | Yes | Quote needed. The shot list is on `/design` |
| Native Arabic and Urdu review | Yes | Quote needed |
| Legal review of policies | Yes | Quote needed |
| Payment provider | Optional at launch | An aggregator lists [2.5% for Thawani](https://paymentproviders.io/country/om), unverified. Ask for the rate card |
| CMS, accounts, subscriptions | Later | Decide after the first repeat orders |

**Order of work:** client answers → final samples → photography → language and legal review → licence and verification → payment test → launch. The site itself is not the slowest part. Samples and the licence are.

## 2.12 Missing assets

Brand name and logo in three languages, finished casing samples, measured drawings, cartridge and sensor details, approved manuals, garden products, pack artwork, farm machine list, service team and coverage, licence and tax numbers.

Until they arrive, product pictures are **our own 3D concept renders, labelled as such.** Farm pictures come from field footage the owner confirmed they may use.

## 2.13 Follow-up questions

- **Product:** dimensions, weight, power, light needs, growing method, crop list, maintenance, pack sizes, replacement dates.
- **Selling:** prices with VAT, stock, bundles, delivery areas, how live plants travel, warranty, returns, payment methods, gift options.
- **Farms:** machines, operations, farm types, coverage, who answers.
- **Brand:** logo, photographs, films, approved claims, reviewers.
- **Project:** budget, launch date, domain, hosting, who edits what.
