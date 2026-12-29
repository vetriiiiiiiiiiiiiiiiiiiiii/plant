# 2. Blueprint

## 2.1 The idea: a day and a season on one desk

Both products are simple things: water below, plants in the middle, a lamp above. What makes people want one is not a feature list, it is **seeing something grow in a place they know.** So the site opens on a real desk in morning light, and three seedlings grow up while you look.

One detail runs through everything: **the red mark in its clear tube, which shows how much water is left.** It does three jobs:

1. **Opening:** the last scene goes close to it, and the visitor pours water in.
2. **Care:** it is the one thing an owner has to look at, so every guide comes back to it.
3. **Logo mark:** a vessel that fills with water while you read the page.

## 2.2 Sitemap

| Address | Who it is for | Main action |
| --- | --- | --- |
| `/` | Everyone | Look at the C03 |
| `/c03` | Office, small homes | Choose three plants, then request |
| `/c08` | The home | Choose a colour and eight plants, then request |
| `/compare` | Not sure which one | Two questions, then an answer with its reason |
| `/gifting` | One gift, or many for a company | Choose a gift / Ask for a corporate quote |
| `/supplies` and `/supplies/pods`, `/plant-food`, `/seeds`, `/spares` | Owners coming back | Choose my product / Browse all supplies |
| `/farms` | Farm operators | Request a consultation (never a cart) |
| `/support`, `/support/c03`, `/support/c08` | Owners | Illustrated guides, questions and answers |
| `/list` | Everyone with something chosen | Review, edit, send request |
| `/about`, `/contact`, `/delivery`, `/returns`, `/warranty`, `/privacy`, `/terms`, `/shop-information` | Trust and law | Read, contact |
| `/design` | The client and the team, hidden from search | Three directions, type, colour, picture notes |

All addresses exist under `/en`, `/ar` and `/ur`. Addresses from earlier versions lead to the new ones: `/tabletop` to `/c03`, `/gardens` to `/compare`, `/gardens/12`, `/gardens/30` and `/growing` to `/c08`, `/robotics` and `/applications` to `/farms`.

**Header:** C03 for the desk, C08 for the home, Farm automation, Pods, plant food & seeds (opens to all categories at once), Support, language, list. On phones, supplies has its own button in the bar, outside the menu.

## 2.3 Buyer journeys

| Visitor | Path | Passes when |
| --- | --- | --- |
| Wants one for the desk | Home → C03 → three plants → list → send | A valid choice is made without touching the C08 |
| Buys a gift | Home → Gifting → "what they receive" → list with a note | The buyer can say exactly what arrives |
| Company buyer | Gifting → product, quantity, city, date, branding → sent | One short form, clear result |
| Household | Comparison → where it stands, what to grow → C03, C08 or neither → plants → list | The reason is stated, and plants that do not fit are named after a change |
| Owner | Any page → supplies → my product → pack → list | Two taps from any page, no account |
| Farmer | Farms → size → operation → details → sent | No cart, clear result, retry keeps the answers |

## 2.4 Three visual directions

Same product, same words, same button. All three are live on `/design`, as desktop and phone screens in all three languages.

| | A. A desk through the day | B. Close to the lid | C. Three small steps |
| --- | --- | --- | --- |
| Picture | A walnut desk by a window. Seedlings grow, evening comes, the lamp takes over | The lid, the baskets and the red mark, very large | Three frames: water, seeds, light |
| Says to a buyer in Oman | "This could stand in my office" | "This is well made" | "I can do that" |
| Needs | A true 3D model of the product | Photographs of a real C03 at this distance | One locked camera |
| Phone and right-to-left | The room is framed again for upright screens. The product changes sides and is never mirrored | The crop tightens. The halves of the headline change sides | Frames stack, the order follows the reading direction |
| Weakness | More work than a photograph | Says least about what will grow there | A gift buyer meets a chore first |

**Recommended and built: A.** It answers the first question a buyer has ("would I want this on my desk?") before anything technical. B continues inside it when you scroll, and C opens the guides.

## 2.5 Wireframes

```
DESKTOP 1440 (12 columns)                          PHONE 390 (4 columns)
+--------------------------------------------+     +----------------------+
| mark  C03  C08  Farm  Supplies  Help  EN 0 |     | mark   Supplies  0 = |
|                                            |     | Peppers, basil,      |
|  Peppers, basil,            ___            |     | mint, grown          |
|  mint, grown                 |             |     | on your desk.        |
|  on your desk.             \\|//    cup    |     | [Look at the C03]    |
|  one sentence             -------          |     |         ___          |
|  [Look at the C03]        |     |  book    |     |          |           |
|---------------------------+-----+----------|     |        \\|//         |
| cols 1-6 text             | product        |     |       -------  cup   |
+--------------------------------------------+     +----------------------+
CHOOSER                                            CHOOSER
+---------------------------+----------------+     +----------------------+
|                           | Position 1 2 3 |     |  live view           |
|  live view                | Plants o o o o |     |  turn it             |
|  turn it, evening,        | ready choices  |     | Position 1 2 3       |
|  lift a basket            | what arrives   |     | Plants o o o         |
|                           | price  [Add]   |     | price [Add]          |
+---------------------------+----------------+     +----------------------+
C03 OR C08                                         C03 OR C08
+---------------------+----------------------+     +----------+-----------+
| C03                 | C08                  |     | C03      | C08       |
| both standing on one table, same light     |     | rows stay side by    |
| row by row: positions, size, colours ...   |     | side, label on top   |
+---------------------+----------------------+     +----------+-----------+
```

## 2.6 Homepage share

| Part | Sections | Target |
| --- | --- | --- |
| C03 | Opening, from seed to harvest, real pictures, chooser, what arrives, gift | about 55% |
| C08 and supplies | C08, three ready-made choices, lamp heights, both side by side, supplies | about 30% |
| Farms | The machine in the field, film frames, three paths (small, large, unsure), consultation | about 15% |

Measured shares are recorded in `05-visual-review.md`.

## 2.7 Languages

- English left to right. Arabic and Urdu right to left. Pictures of the product are never mirrored.
- Kufam for Latin and Arabic headings, IBM Plex Sans and IBM Plex Sans Arabic for text, Noto Nastaliq Urdu for Urdu. All are open-licence fonts.
- English pages keep a quiet Arabic line under main headings, as the owner asked.
- Page, place on the page, chosen plants, list and review settings survive a language switch.
- English opens by default until the client decides. A first-time visitor whose browser asks for Arabic or Urdu gets that language.
- Arabic and Urdu copy is drafted here and **needs a native review before launch.**

## 2.8 Catalogue rules

One file, `lib/catalogue.ts`, feeds the choosers, product pages, comparison, supply finder, list and its generated twin, `03-compatibility.md`.

- Every fact is marked `confirmed`, `provisional` or `missing`.
- `NEXT_PUBLIC_CATALOGUE=preview` also shows what is planned, and says so. `live` hides everything not confirmed.
- Unknown compatibility is shown as "not confirmed yet" and cannot be added for that system.
- Paid extras are never preselected.
- Changing the product keeps the plants that grow in both and names the others.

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

- Each audience has its own landing page: `/c03`, `/c08`, `/gifting`, `/supplies`, `/farms`.
- Localised titles, descriptions, canonical and language alternates, sitemap. Structured data covers organisation, breadcrumbs and FAQs. Product data is added only when a price is confirmed.
- Events, sent nowhere until the client picks a tool and visitors consent: `config_start`, `product_select`, `model_compare`, `supply_search`, `repeat_order`, `enquiry_sent`.

## 2.11 Scope and cost

Only published prices are quoted. Everything else needs a real quote.

| Item | Launch | What we know |
| --- | --- | --- |
| Hosting | Yes | Vercel Pro is [20 US dollars per developer seat a month](https://vercel.com/docs/plans/pro) |
| Domain | Yes | The regulator's [2012 fee list](https://www.tra.gov.om/pdf/625decision120-2012en.pdf) shows OMR 15 a year for `.om`. International resellers charge far more. Needs a local contact |
| Online selling licence and shop verification | Yes, before trading | Fee to be read from the Oman Business Platform |
| More product photography | Yes | Quote needed. The list is in [04-art-direction.md](04-art-direction.md#44-pictures) |
| Native Arabic and Urdu review | Yes | Quote needed |
| Legal review of policies | Yes | Quote needed |
| Payment provider | Optional at launch | An aggregator lists [2.5% for Thawani](https://paymentproviders.io/country/om), unverified. Ask for the rate card |
| CMS, accounts, subscriptions | Later | Decide after the first repeat orders |

**Order of work:** client answers → photography → language and legal review → licence and verification → payment test → launch. The site itself is not the slowest part. Answers and the licence are.

## 2.12 Missing assets

Brand name and logo in three languages, a measured drawing of the C08, box contents, approved manuals, pack artwork for plant food and seeds, farm machine list, service team and coverage, licence and tax numbers.

**What we have:** the owner's pictures of both products, and a drawing of the C03 with its main measurements. The moving scenes show our own 3D models, built from these pictures and labelled "3D view". Farm pictures come from field footage the owner confirmed they may use.

## 2.13 Follow-up questions

- **Product:** measurements of the C08, weight, power, water volume, lamp hours, plant list, pack sizes, spare parts.
- **Selling:** prices with VAT, stock, bundles, delivery areas, warranty, returns, payment methods, gift options.
- **Farms:** machines, operations, farm types, coverage, who answers.
- **Brand:** logo, photographs, films, approved claims, reviewers.
- **Project:** budget, launch date, domain, hosting, who edits what.
