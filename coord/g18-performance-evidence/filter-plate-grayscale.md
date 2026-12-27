# G18.93 — Filter plate (25 Dec 2026)

Validated default route: numerical `grayscale(0..1)` for Novice and Warrior at HP 0, falling, and down. Archer and Mage exit the Warrior drawing path early. Their dedicated painters invoke `drawFiltered` with `brightness(1.45)` only, so both retain the original drawing path. Warrior's brightness and sepia/saturate/hue-rotate hit filters also retain the original path because the colour clamp does not commute with compositing translucent layers. `?plate=0` selects the original renderer; `?plate=experimental` explicitly enables the unverified filters for QA comparison.

The candidate defers local clips to the plate and flushes outside those masks, avoiding a second clip on the same antialiased edges. When a direct draw requires an active deferred clip, the mask is replayed at its original transform. A default path built across transform changes switches to direct drawing rather than guessing its geometry.

## Evidence

- `filter-plate-grayscale.txt` and `.json`: corrected paired render fixture on isolated QA ports 2945/5345, with equipped gear, +9 forge effects, increasing life-pose elapsed time, and the active Vite import URL. 14 captured poses, 142 plate uses, 142 flushes, 220 direct draws, zero local-clip double flushes, zero geometry fallbacks. All six tested grayscale captures have maximum channel difference 3/255 and zero channel differences greater than 16/255. The control's maximum difference is 1–3/255. No detected cut-off parts in the paired captures.
- `filter-warrior-down-original.png`, `filter-warrior-down-plate.png`: example of the actual game rig in down pose, with both equipment and body visible.
- `filter-plate-lie.txt`: steady down +9 Warrior in the running game, eight seconds per slot, original/plate/plate/original. Original GPU busy ms/s 996.4 and 999.8, plate 505.5 and 471.4 (approximately 51% lower). Original p95 frame gaps 12.6 and 12.6 ms, plate 8.4 and 12.5 ms. Mean frame gaps 10.3/9.7 ms original, 5.1/7.1 ms plate. FPS varies because the browser is uncapped. Renderer busy ms/s rises with its higher frame count. `saveLayer` counters are zero for both routes in this browser and cannot support a layer-count claim.
- `node --import tsx --test packages/client/test/filter-plate.test.ts packages/client/test/filter-plate-clips.test.ts packages/client/test/stride-lean.test.ts packages/client/test/mage-motion.test.ts packages/client/test/archer-path.test.ts`: 28/28 pass.

## Pending

G18.93 remains open. Plate slot 3 had one maximum frame gap of 458.8 ms versus 37.6/20.9 ms in the original slots. This trace retained only aggregate results, so the time and cause of the spike cannot be determined retrospectively. The fixture now records per-slot plate statistics, worst-gap time and trace attribution on the next trace run; that diagnostic output is not yet browser-tested. The falling fixture also recorded 27 plate-capacity grows in 142 uses; batching capacity changes merits a separate measured follow-up. Nonlinear hit-filter acceleration still requires a visually equivalent approach. No claim of eliminating all stutters.
