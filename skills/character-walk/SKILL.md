---
name: character-walk
description: >-
  Build or revise 2D game character movement using approved character art. Use
  for walk and run cycles, grounded idle breathing, facing, movement controls,
  and a separate shadow. Includes the approved Warrior run-only profile.
  ใช้กับท่าเดิน ท่าวิ่ง ท่ายืน และเงาของตัวละครเกม 2D
---

# Character Walk

Use the character's existing approved illustration or rig. Match the face, outfit, proportions, linework, perspective, and equipment across the movement frames. Reuse the animation structure with each character's own artwork.

## Pick the movement profile

- For a character that inherits the approved Warrior movement, use one move action. Ordinary directional input plays the run cycle immediately. Releasing the input returns to idle. Use hard frame changes with no crossfade. Lock the artwork for the head, arms, torso, hair, weapon, and shield in character-local coordinates while the legs animate.
- When the request calls for a separate walk, acceleration, or full-body motion, use the requested behavior. Keep the states explicit and preserve the character's identity across transitions.
- Use the game's existing directions and controls. For a two-direction preview, mirroring is practical when reversed equipment is acceptable. If hand identity matters, use an authored opposite-facing set.

## Build and verify

1. Establish the character's scale and ground anchor from the idle art. Keep both feet planted while idle and agree on what may move in each state. For the approved idle, make a subtle vertical motion above the boots and keep the feet and ground anchor fixed.
2. Mark near and far legs at the hips in the chosen view. Work through right contact and load, push-off and short flight for a run, then the corresponding left steps. For a walk, use contact and passing on both sides with a grounded support foot. Verify the overlaps where the legs cross. If generated frames duplicate the same leg order, repair the relevant poses with a controlled edit or rig.
3. Align all frame cells to the ground anchor at one character scale. For legs-only motion, hold one clean upper illustration and fit drawn legs under the clothing edge, or hold the upper joints of an existing rig. Inspect the seam at the hem and the boundaries around boots, weapon, and shield. Whole-frame art exports can contain the baked, identical upper region.
4. Base movement phase on actual distance traveled so playing rate follows speed. Switch states with the agreed timing. Render a separate soft ground shadow under the character at its ground anchor during idle and movement. Keep the shadow independent of the upright character sprite and idle motion.
5. Deliver an in-game preview or a standalone preview when the game is unavailable. Check starts, stops, both directions as applicable, the loop seam, leg order, scale, floor contact, and shadow. For a locked upper body, verify that its pixels or rig transforms match across frames. Package reusable sprites with cell sizes, anchors, timing, facing, and shadow settings when the task calls for game assets.

Read [the approved Warrior profile](references/warrior-profile.md) for project source paths and numbers. Use [the reusable JavaScript example](assets/locomotion.mjs) for distance-driven playback and Canvas idle/shadow drawing. Adapt it to the project's renderer and character measurements.
