# The Illusion of Separateness — actual mirror (training)

Full mirror of https://the-illusion-of-separateness.netlify.app/ — the site's own
shipped files: HTML, JS/CSS bundles, fonts, GLB models, hand images, videos.

Only changes vs the original (needed for GitHub Pages subpath hosting):
- site-root absolute paths (`/assets/...`) rewritten to relative (`./assets/...`)
- hand-sampler worker URL fixed to same-directory relative
  (`./hand-sampler.worker-*.js`, was resolving to `/assets/assets/...`)
- CSS font URLs fixed to `./fonts/...` (relative to the stylesheet)

Training mirror only. Original 3D assets are CC-licensed (see `assets/*-license.txt`).
