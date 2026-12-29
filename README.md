# Project MT

Website for Oman in English, Arabic and Urdu. One brand, three journeys: the C03 with three plants for the office and small homes (first), the C08 with eight plants for the home, and farm automation by enquiry.

```bash
npm install
npm run dev        # http://localhost:3100
npm run build
npm start
```

Next.js 15, React 19 and TypeScript. The site has four runtime dependencies: `next`, `react`, `react-dom` and `server-only`. The 3D scenes run on a small engine of our own. `three` is a development dependency that only the picture studio uses.

## Where things are

| Folder | What it holds |
| --- | --- |
| [app/[lang]](app/[lang]) | Pages. Every page exists under `/en`, `/ar` and `/ur` |
| [app/api/enquiry](app/api/enquiry/route.ts) | The one endpoint behind every form |
| [dictionaries](dictionaries) | All words. `en.ts` sets the shape, `ar.ts` and `ur.ts` must match it |
| [lib/catalogue.ts](lib/catalogue.ts) | Products, plants, supplies and what fits what. The only source for the shop |
| [components](components) | `world` (the 3D scenes and their engine), `home`, `shop`, `farm`, `forms`, `site` |
| [styles](styles) | `tokens.css` holds every colour, size and duration |
| [public](public) | Models, pictures, the farm film and the fonts |
| [studio](studio) | Code that makes the models, stills and fonts. The website does not need it to run |
| [tests](tests) | Customer journeys and page checks, run in a real browser |
| [docs](docs) | Research, blueprint, compatibility table, art direction, review log, test results, handover |

## Checks

```bash
npm run typecheck
npm run compat           # rebuilds docs/03-compatibility.md from the catalogue
npm run test:journeys    # needs the site running
npm run test:layout      # needs the site running
```

Start with [docs/07-handover.md](docs/07-handover.md) to put the site online, change words or prices, or route enquiries.
