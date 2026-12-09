# Approved Warrior movement

The project owner accepted Warrior v8 on 8 December 2026. Use this profile when adapting the same movement to another character. The numbers below describe the approved preview and can be tuned to another character's stride or scale.

| Part | Approved implementation |
| --- | --- |
| Input | A/D, left/right arrows or screen direction controls. Run immediately on ordinary movement input. Return to idle on release. |
| Run | Eight drawings, four per leg. Near and far legs alternate roles. Use one shared upper drawing. |
| Walk | v6 tested three step drawings plus a standing drawing. v8 selects the run for normal movement. Use a separate walk only when requested or established by the target game. |
| Timing | Advance the run once per 214 preview units of travel. At 315 units/second, eight frames yield about 11.78 frames/second. |
| Idle | 3.7-second cycle. Upper offset ranges from zero to 2.4 source pixels upward. The bottom band, including both boots, stays fixed. |
| Shadow | Separate transparent image. Draw underneath at the ground anchor while idle and moving. |
| Facing | Two lateral directions. v8 mirrors the entire right-facing drawing for the left direction, including weapons. |

The latest approved source is commit `4f193a1` in `Blackwell-cc/MMORPG`, branch `codex/warrior-run-legs-only`. The paths below are relative to that checkout.

- `art/final/warrior-v8/manifest.json` records cells, pivots, idle bands, timing, and the shadow.
- `art/final/warrior-v8/` holds `run.png`, `idle.png`, and `shadow.png`.
- `previews/warrior-run-v8/index.html` is the original playback example. Its build embeds the three images.
- `previews/warrior-run-v8/art.mjs` assembles the locked upper drawing and leg poses. It contains Warrior-specific outlines. Use the approach with new silhouettes and coordinates.

The engine-neutral helper in `assets/locomotion.mjs` works with this manifest. Keep animation state for each character. Pass the distance actually traveled after collision handling and apply the selected frame on that update. Draw the shadow before the actor. The idle-breath helper expects adjacent image bands that cover the full source height, starting at row zero.
