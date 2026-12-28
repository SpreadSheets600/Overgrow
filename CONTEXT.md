# Overgrow

Type your name and watch it grow. Pixel plants climb out of the letters, and you can take the result with you as a picture or a video.

- **Goal:** a very small web app: one page, one word, a few controls, a download button.
- **Users:** anyone who wants their name or a short word in pixel flowers, for a profile, a header or a post.
- **Out of scope:** accounts, saved work, a server. Everything is drawn in the browser.
- **Run / test / check:** `bun test` for the garden, SVG and MP4 writer. `bun run dev` serves it locally through Wrangler. `bun run deploy` puts it on Cloudflare Workers (static assets, no build step).

## Where things are

| Path | What |
| --- | --- |
| `public/index.html`, `public/style.css` | The page: the garden fills the screen, a dark glass dock holds the controls |
| `public/js/art.js` | All pixel art, the six scenes, extras and fonts, as data |
| `public/js/garden.js` | The garden without the DOM: growth, density, seeded random, clearance around letters, extras, `compose` for any frame |
| `public/js/stage.js` | Letters read from the font, the live canvas, typing, withering and the pointer |
| `public/js/export.js` | SVG (same-colour squares joined), PNG, MP4 through WebCodecs with its own small MP4 writer, WebM fallback |
| `public/js/app.js` | Settings, the share link, the panels, saving |
| `public/_headers` | Security headers and CSP for Cloudflare |
| `reference/garden.js` | The original typing version from the portfolio |

## State

- **Works:** typing, six scenes (Meadow, Sakura, Sunflower, Desert, Night forest, Rainy ivy), density, four pixel fonts, flower, letter and background colours, extras (butterflies, bees, fireflies, petals, rain, a sleeping cat), shuffle, share links, SVG, PNG and MP4 in four frames.
- **Checked:** every scene and font in headless Chromium at 1440 and 375 wide, no page errors. SVG, PNG and the WebM fallback were saved from the page. A real MP4 has only been checked by the muxer test, because headless Chromium has no H.264.
- **Live:** https://overgrow.spreadsheets600.workers.dev (Workers, deployed 2026-12-28).
- **Next:** open a saved MP4 in a real browser and player, pick a domain, make a 1200×630 `public/og.png` from a real garden.

## Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-28 | Plain ES modules, no bundler, no npm packages | The page is small; Cloudflare serves the folder as is |
| 2026-12-28 | A hand-written MP4 writer instead of a muxer package | One H.264 track in one chunk is about 50 lines |
| 2026-12-28 | Picking a scene resets extras and colours to that scene's | A scene is a preset; tweaks go on top |
| 2026-12-28 | Plants are keyed by seed, scene, density, font, letter and which occurrence of it | The same link grows the same garden, and typing keeps the other letters' plants |

## Terms and traps

- The idea comes from https://type-garden.vercel.app. The code and flowers here were drawn from scratch. It is credited in the README; keep the look its own.
- Coordinates are letter dots. A plant pixel is 2 by 2 dots. A font's `size` in `art.js` is the size that puts its pixels on the dot grid.
- MP4 has no see-through background, so a video always uses the scene colour. SVG and PNG can stay transparent.
- The MP4 writer assumes no B-frames (no `ctts`). Browsers' WebCodecs H.264 encoders do not emit them today.
- Fonts come from Google Fonts, so there is no font file or licence to ship. The CSP in `_headers` allows exactly that.
