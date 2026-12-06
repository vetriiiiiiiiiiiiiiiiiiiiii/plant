# Project MT — website

Next.js 15 · TypeScript · React Three Fiber / Three.js · GSAP · Lenis. Three languages (EN / AR / UR) with real RTL.

```bash
npm install
npm run dev      # http://localhost:3100
npm run build && npm start
```

## Structure
- `app/[lang]/…` — pages: home, growing, robotics, applications, about, contact (static per locale)
- `app/api/enquiry` — enquiry endpoint (server-side validation, honeypot, rate limit)
- `dictionaries/{en,ar,ur}.ts` — all copy; `en.ts` defines the shape
- `components/world/` — WebGL: procedural desert terrain + contour/field shaders, sand particles, the Seed Spire, crop field with weed detection, tracked rover, growing tower, product viewers
- `components/graphics/` — procedural SVG: contour maps, technical figures, glyphs, mark
- `components/ui/` — shell (smooth scroll, reveals), cursor, loader, page/language transitions, header/menu, video player, form
- `styles/globals.css` — design system (tokens, typography per script, layout with logical properties)

## Configuration
- `NEXT_PUBLIC_SITE_URL` — canonical origin for metadata, hreflang and sitemap.
- `ENQUIRY_WEBHOOK_URL` — enquiries are POSTed here as JSON. In development without it they are written to `.data/enquiries.ndjson`. In production without it the form says plainly that delivery is not configured.

## The demonstration film
Current media (supplied field footage, credited on-page as "Footage: XMachines"):

- `public/media/robotics-demo.mp4` — full film (4:42), played in the custom player with chapter markers. Chapter start times live in `CHAPTER_T` in `components/ui/VideoPlayer.tsx`; labels are `video.chapters` in each dictionary.
- `public/media/robotics-demo-poster.jpg` — poster frame (02:53).
- `public/media/robotics-loop.mp4` — silent 8.6 s loop (02:51–03:00, 960×540, ~1.4 Mbps) behind the Robotics hero.

To replace the film: Put the video at `public/media/robotics-demo.mp4` (H.264, ideally ≤ 1080p, `faststart`) and optionally a poster at `public/media/robotics-demo-poster.jpg`, then rebuild. Until then the film areas say the footage has not been added — no stand-in footage is shown.

```bash
ffmpeg -i input.mov -c:v libx264 -crf 23 -preset slow -vf "scale=-2:1080" -movflags +faststart -an public/media/robotics-demo.mp4
ffmpeg -ss 3 -i public/media/robotics-demo.mp4 -frames:v 1 -q:v 3 public/media/robotics-demo-poster.jpg
```

## Notes
- All 3D models are procedural concept models, labelled as illustrative on the page. No specifications or performance figures are stated anywhere.
- Reduced motion: no loader, no smooth scroll, static camera moves, diagrams still. No WebGL: designed SVG fallback.
- Sound is synthesised with Web Audio, never autoplays, and the choice is remembered for the session.
