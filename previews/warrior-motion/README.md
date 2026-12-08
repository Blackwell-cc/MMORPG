# Warrior motion study

Small standalone visual review; no package installation or game engine selection.

Build: `node previews/warrior-motion/build.mjs`

Test combat timing: `node previews/warrior-motion/sim.test.mjs`

Rebuild source PNG geometry with the workspace Python + Pillow: `python previews/warrior-motion/prepare-assets.py`

Open `dist/index.html` directly in a browser. All three runtime images are embedded. For local HTTP inspection, serve only `dist/` and open the printed localhost address. No network service is needed when opened as a file.

WASD: walk / retreat. J: normal sword slash. K: step slash. Auto demonstration, pause, two VFX looks and reduced camera motion are exposed in the UI.

Deterministic visual fixture: `?fixture=impact&style=warm` or `?fixture=impact&style=cool`. These pause the local simulation at the same contact pose for visual comparison. They are not evidence of production multiplayer functionality.

See `docs/09-warrior-motion-preview.md` and `art/final/warrior-preview/manifest.json` for scope, provenance, frame anchors, timing and review limits.
