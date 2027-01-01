# 7. Handover

## 7.1 Put it online

Any host that runs Next.js works. The steps below are for Vercel, because it needs the least setup.

1. Import the GitHub repository. No build settings need changing.
2. Add the settings from [.env.example](../.env.example). At least `NEXT_PUBLIC_SITE_URL` and `ENQUIRY_WEBHOOK_URL`.
3. Deploy, then send one request from every form and check that it reaches the right team.
4. For a preview the team can review, set `NEXT_PUBLIC_REVIEW_TOOLS=1` on that preview only. It opens `/en/design` and the review bar (`?review=1`).

Models and pictures are served with a one-year cache. If you replace one that is already live, rename the folder (`/media/v4` to `/media/v5`) and change it in [lib/site.ts](../lib/site.ts). The same goes for the fonts, see [7.7](#77-fonts).

## 7.2 Settings

| Setting | What it does | If empty |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Address used in search results, language links and the sitemap | `http://localhost:3100` |
| `NEXT_PUBLIC_CATALOGUE` | `preview` also shows what is planned, and says so. `live` hides everything not confirmed: today that leaves the two products and hides the supplies | `preview` |
| `NEXT_PUBLIC_REVIEW_TOOLS` | `1` opens the design page and review bar | Off on a live site |
| `ENQUIRY_WEBHOOK_URL` | Where requests are sent | Visitors are told plainly that nothing was sent |
| `ENQUIRY_WEBHOOK_URL_ORDER`, `_CORPORATE`, `_FARM`, `_SUPPORT`, `_GENERAL` | A separate address for each team | The general address is used |
| `ENQUIRY_RATE_LIMIT` | Requests allowed from one address in a minute | 5 |

## 7.3 Change the words

All text is in [dictionaries/](../dictionaries). `en.ts` sets the shape. If a line is added to one language and forgotten in another, `npm run typecheck` names it, so nothing can go missing quietly.

- Words in curly brackets, like `{n}`, are filled in by the site. Keep them.
- The Arabic lines on English pages come from `ar.ts`, so correcting the Arabic corrects both.
- **The Arabic and Urdu texts are drafts. A native reviewer should read all of them before launch**, starting with the shop, the forms and the policy pages.

## 7.4 Change products, prices and what fits what

Everything is in [lib/catalogue.ts](../lib/catalogue.ts). Each fact is marked one of three ways:

```ts
positions: confirmed(3),                  // safe to publish
contents: provisional(['device', …]),     // our assumption, shown only in preview
tank: missing(),                          // the site says "Not confirmed yet"
```

- **The two products:** `models` holds every fact about the C03 and the C08. The sizes of the C08 are missing: once somebody has measured it, fill in `base`, `rise` and `lampWide`, and the comparison and the product page show them.
- **A new plant:** add it to `CROPS`, `cropGroup` and `cropFit`, and its name to the three dictionaries. It also needs a model and pictures, see [4.5](04-art-direction.md#45-making-pictures-and-models-again).
- **A new colour:** add it to `colours` of that product and its name to the dictionaries. The C08 already changes between white and black in the live view. The shades are in `dark` in [machine.ts](../components/world/machine.ts).
- **A new supply:** add one line to `supplies` with what it contains and what it fits, and its name in the three dictionaries. It appears on the shelf, in search and in the order check.
- **What fits what:** `fits` for supplies, `cropFit` for crops. Use `unknown` until someone has tested it. Unknown never counts as a yes.
- Then run `npm run compat` to refresh [03-compatibility.md](03-compatibility.md).

**Prices.** None are confirmed, so the site says "On request". The numbers in `SAMPLE_PRICES` appear only in the review bar, labelled as samples. Online payment is not connected: Omani law asks for a licensed payment provider and a selling licence first.

**The front page.** The bare address (`yoursite.com`) opens [the front page](../app/[lang]/welcome/page.tsx) in Arabic, at `/ar/welcome`, whatever language the browser asks for. Whoever picks another language in the menu gets that one the next time. The homepage stays at `/ar`, `/en` and `/ur`. To send people straight to the homepage instead, change `'/welcome'` to `''` in [middleware.ts](../middleware.ts). Its words are under `welcome` in the dictionaries, its colours in [welcome.css](../styles/welcome.css), its scenes are described in [4.3](04-art-direction.md#43-tokens).

**Oman and the UAE.** The site speaks to both since January 2027. The forms offer the 11 governorates of Oman and the 7 emirates (`PLACES` in [lib/catalogue.ts](../lib/catalogue.ts)). Whoever picks an emirate reads at once that delivery there is not confirmed (`uaeNote` in the dictionaries). Prices, consumer rights, shop information and the legal pages are still written for Oman only. Before anything is sold in the UAE, somebody has to settle: a licence to sell there or a local partner, customs and VAT, prices in dirhams, delivery, returns, and approval of the lamp and power supply.

## 7.5 Where requests go

Every form posts to [one endpoint](../app/api/enquiry/route.ts). It checks the answers again on the server, stores the consent wording and the time with the request, and sends JSON to the address for that team.

| Form | Kind | Address used |
| --- | --- | --- |
| The list | `order` | `ENQUIRY_WEBHOOK_URL_ORDER` |
| Gifts for a company | `corporate` | `ENQUIRY_WEBHOOK_URL_CORPORATE` |
| Farm automation | `farm` | `ENQUIRY_WEBHOOK_URL_FARM` |
| Support | `support` | `ENQUIRY_WEBHOOK_URL_SUPPORT` |
| Contact | `general` | `ENQUIRY_WEBHOOK_URL_GENERAL` |

A form tool, an automation service or your own inbox service can receive it. Each record carries the visitor's language in `locale`, so the answer can go out in the same one. On your own computer without an address, requests are written to `.data/enquiries.ndjson`, which is never committed.

The flood limit counts per server. If you run several servers, put a shared limit in front of them.

## 7.6 Small switches

In [lib/site.ts](../lib/site.ts):

- `roverCursor`: `'farm'` shows the rover cursor on the farm section and page only, `'all'` everywhere, `'off'` never.
- `world`: the folder of the 3D scenes. How to change them is in [04-art-direction.md](04-art-direction.md#48-changing-a-scene).
- `pics`: the folder of all other pictures.

## 7.7 Fonts

The fonts are part of the site, in [public/fonts/v1](../public/fonts/v1), so nothing is loaded from another company's server. A page loads only the fonts its own language shows: about 115 KB in English, 175 KB in Arabic and 260 KB in Urdu.

They are cut down to stay that small. This matters in three cases:

- **Heavier text.** The headline fonts go up to weight 500. Anything bolder would look smeared.
- **A new brand name.** Any Latin, Arabic or Urdu letter works. Letters of other scripts are not included.
- **A fourth language in the menu.** The two names "العربية" and "اردو" have tiny fonts of their own that hold only those letters.

To change any of this, edit [studio/fonts.py](../studio/fonts.py), run it, and put the new files in a new folder (`v2`). The first lines of the file explain how. All fonts are open source, and the licence is beside them.

## 7.8 Before launch

| What | Who |
| --- | --- |
| Registration of the company. The site does not name it until it is registered | Client |
| Is there an official Arabic spelling of MazraRobo? Until then the Latin name is used in all three languages | Client |
| The original vector file of the logo, if there is one, and a trademark check | Client |
| Answers about the products: measurements of the C08, water volume, power, weight, box contents, spare parts, and what the small cup on the C08 is for | Client |
| Lettuce in the C03, mint in the C08: try it or ask the maker. The site calls both "not confirmed" | Client |
| Photographs of the plant food and the seed packet. The supplies panel shows real sponges and baskets, but for these two it shows grown plants, because no picture of the products exists. New ones go into `CAT_PIC` in [lib/pics.ts](../lib/pics.ts) | Client |
| Rights to the product pictures: may they be used in public, and in Oman? | Client |
| Prices with VAT, stock, delivery areas, warranty and return terms | Client |
| Pictures that are still missing: a hand pouring water, the C08 in an Omani home, the opened box, the real bottle and seed packet. Notes are in [4.4](04-art-direction.md#44-pictures) | Photographer |
| Native review of Arabic and Urdu | Reviewers |
| Legal review of the six policy pages and the consent wording | Lawyer in Oman |
| Online selling licence, and the details on "Shop information" | Client |
| Set `NEXT_PUBLIC_CATALOGUE=live` once facts are confirmed | Developer |
| Pick an analytics tool. The site already announces the events, but sends them nowhere | Client, developer |
| Test on real phones, including an older Android phone on a slow connection | Developer |

**If the repository stays public:** [01-research.md](01-research.md) names the reference brands. The website never does. Make the repository private if you would rather keep that to yourselves.

## 7.9 Known limits

- The live views are our own models, built from the product pictures. The C03 follows its drawing. The C08 is an estimate until it is measured.
- Bottle, seed packet and gift box are plain stand-ins without a name, because the real ones have not been shown yet.
- The list and the last order are kept in the visitor's own browser. They do not follow someone to another device.
- Subscriptions, accounts, stock counts and online payment are not built. They depend on answers the client has not given yet.
- Search data for products (price and stock in search results) is left out until prices are real.
