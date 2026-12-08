# Warrior stance and lateral walk review v3

Run `node previews/warrior-motion/sim.test.mjs` and `node previews/warrior-motion/build.mjs` from the repository root. Open dist/index.html offline. The build embeds the original RGBA sheets and the v1 slime. prepare-assets.py is for archived v1 only.

The default loop walks right, settles, walks left and settles. A/D or the horizontal arrows take control. Release to stand. J and K introduce a target for the single strike or combo. The two review buttons restart walking or combat. Sound is opt-in. Pause, slow playback, reduced shake and two palettes are available.

Append ?fixture=idle, ?fixture=walk or ?fixture=impact1 through impact3 for paused inspection. Add &style=cool to compare colors. The left-facing preview mirrors equipment. See docs/11-warrior-gait.md for scope and references.
