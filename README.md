# The Illusion of Separateness — 100% Mirror (own code, training)

Mirror of https://the-illusion-of-separateness.netlify.app/ — hero + 6 chapters
(Intro, The Edge, The Breath, The Water, The Stars, The Web) + closing galaxy.
Built from `~/workspace/learning/illusion-of-separateness-study/STUDY.md`.
**Correction applied:** the live site has 6 chapters, NOT 10 sections, no 4-minute label.

## Run locally

```bash
cd ~/workspace/websites/illusion-of-separateness-mirror
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

No build step. All libraries and fonts are vendored — no CDN needed.

## Files

| File | What it is |
|---|---|
| `index.html` | Structure: loader, header, chapters menu, hero, 6 chapters, closing |
| `css/style.css` | Tokens from STUDY.md: bg `#0c0d11`, ink `#f7f7f7`, teal/orange/gold/blue |
| `css/fonts.css` | Self-hosted `@font-face` (Playfair Display, Great Vibes, Inter) |
| `js/app.js` | Everything interactive: Three.js particle systems, GSAP scrub, trace, morph |
| `js/vendor/three.min.js` | Three.js r152 (vendored; CDN failed in this VM's headless browser) |
| `js/vendor/gsap.min.js`, `js/vendor/ScrollTrigger.min.js` | GSAP 3.12.5 (vendored) |
| `fonts/` | 8 latin woff2 files (Playfair 400/500/600 + italic, Great Vibes, Inter 400/500/600) |
| `shots/` | Screenshot evidence, desktop 1920×1080 + mobile 390×844 |

## How the mirror works (own code only)

- **One fixed WebGL canvas** behind scrolling text. Scroll progress per chapter
  (GSAP ScrollTrigger) drives procedural `THREE.Points` systems — no original
  models, shaders, textures or fonts were copied or downloaded:
  - Hero: two particle hands (blue-white left, gold right), fingertips nearly
    touching, dotted thread between them, over a blue/orange nebula.
  - Intro: particle bust, blur→solid, turns toward the pointer. Trace interaction:
    pointer / keyboard (arrows + Space) / scroll fallback auto-completes.
  - Edge: orange scan line sweeps the head, bust shifts grey→orange wireframe,
    dissolves to a particle cloud, contracts to a sphere.
  - Breath: translucent teal lungs + bronchial tree, scroll expand/release,
    Pause motion / Stop rotation controls, procedural misty-forest interstitial
    (SVG conifers + mist gradients, no photo).
  - Water: teal particle figure, waterline across the shoulders, dissolves to a
    particle river.
  - Stars: figure reforms teal→orange, arms out, explodes to a starburst/galaxy.
  - Web: 2D canvas morph, neuron → mycelium (mushroom hint) → galaxy, by
    proximity-edged node interpolation.
  - Closing: spiral galaxy, "Begin again" returns to the hero.
- **Chrome:** fixed header ("The story", chapter link, Chapters + menu with
  6 chapters + Credits), Sound toggle (state only, no audio file), hairline
  frame with corner ticks, "Skip to story" link. No footer. Awwwards badge
  deliberately skipped (third-party).

## Verification (local, Playwright + headless Chromium)

- Desktop 1920×1080 and mobile 390×844, 11 desktop + 6 mobile stops:
  hero, each chapter, closing — see `shots/`.
- Zero console errors, zero page errors on both viewports.
- Interactions probed live: Chapters menu opens, Sound toggles off→on,
  Pause motion / Stop rotation toggle labels, trace auto-completes on scroll
  ("LINE COMPLETE").
- Phone fit: text readable, visuals fit the width (particle world scales ×0.58
  and lifts on narrow screens), nothing hidden in the hero, CTA and Scroll cue
  separated.

## What matches / what does not

Matches: section order, copy lines, tokens, layout (bottom-left text, ~500px
blocks, flat pale buttons, hairline frame), scroll-scrubbed pinned-canvas feel,
all six chapter transitions, header/menu/sound chrome, no footer.
Does not match (known, procedural stand-ins): the original 3D models are
replaced by point clouds — hands read as reaching particle hands, the bust as
a head-shaped cloud, the figure as a particle human; the forest is a drawn
silhouette, not a photograph; exact font files, computed sizes and bundle
internals were never verified (STUDY.md §7) so sizes are screenshot-measured
approximations; no audio behind Sound; no Awwwards badge.

## Status

Local only. NOT pushed to GitHub, NOT deployed. Deploy needs the user's
go-ahead. Theme/rebrand only on his word after the mirror passes.
