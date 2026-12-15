# Warrior whole-body walk review v4

Run `node previews/warrior-motion/sim.test.mjs` and `node previews/warrior-motion/build.mjs` from the repository root. Open dist/index.html offline.

Rebuild the selected whole-body walking atlas with `python previews/warrior-motion/prepare-fullbody.py` (Pillow and NumPy). It uses eight whole-body source drawings and combo frame 8 for idle. Stored cells are 768x512, drawn at 384x256. Earlier prepare-assets.py is archived v1.

The default loop walks right, settles, walks left and settles. A/D or horizontal arrows take control. J and K introduce a target. Sound is opt-in. Slow playback, pause, reduced shake and two palettes are available. Left mirrors equipment.

Movement speed is 210 world units/second and walking phase advances once per 144 units. See data/Character/12-warrior-fullbody.md for review limits. Combat and online scope are unchanged.
