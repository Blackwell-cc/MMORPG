---
name: character-equipment
description: >-
  Build or review 2D RPG characters with swappable equipment and cosmetics. Use for a new playable class, layered character art, equipment fittings, or checking hand attachments and gear across animation frames. ใช้ตอนสร้างตัวละครหรืออุปกรณ์และแฟชั่นที่เปลี่ยนภาพตามของที่สวม
---

# Character Equipment

For UPCLASS Online, follow the [character creation SOP](../../docs/character-creation-sop.md). Start with the owner’s design. Plan slots during the brief, produce layers and rig only after approval of the still, and wait for movement approval before developing attacks.

For Blackwell-cc/MMORPG, read `docs/23-character-equipment-standard.md` at the repository root when available. Clothing fits all player classes, including future classes. Check hand item eligibility before fitting. Only Warrior can use shields. Mage uses a staff and spellbook, Archer uses a bow. See G7.61. Use the common rest proportions, body contours, local attachment points, and ground scale in that standard. Keep hair, face and class poses independent of the fit. Reuse each item type and its layers across classes. Use the project's actual item rules and engine when they are defined.

## Establish the slots before making art

- Prepare a clean character base and separate starter equipment. Draw the hair, body, and hands that become visible when a hat, outfit, or held item is removed. Keep the approved face, proportions, linework, scale, and ground anchor throughout the animation set.
- Make tops, bottoms, headwear, left-hand gear, right-hand gear, and visible fashion individually replaceable. Include shields, held objects, glasses, and masks as applicable. Additional visible equipment follows the same workflow. A small accessory can use an equipment-panel-only display policy while staying equippable.
- Assemble item sets from their equipped pieces. Confirm overlap rules only where needed, such as a robe that spans two regions, facial cosmetics that share space, or a two-handed weapon. Keep slot and skill rules separate from who can wear the item.

## Build once, fit items to the same motion

1. Mark each slot's attachment, direction, scale, and layer order for the supported poses. Measure its position from the character base. Use occlusion masks when hands, hair, clothing, or a shield should cover part of another layer. For held items, author a grip point and any effect anchor the action uses. Check anatomical left and right when adding mirrored or authored directions.
2. Give each item an equipment slot and its appearance assets or an explicit equipment-panel-only policy. Assemble the character from the current equipped items. Keep item identity, combat statistics, and animation selection separate from the appearance asset. For an online game, the client renders the equipped state supplied by the authority.
3. Reuse the approved motion and skill timing for variants of the same equipment type. Let any weapon-bound effect follow the currently drawn attachment. Add motion for a genuinely different weapon type only when its behavior or physical use calls for it.
4. Check an actual equip, swap, and remove flow using the starter item and a visibly different replacement. Review idle, movement, the class's normal attack and relevant skills, supported directions, and the in-game zoom. Inspect seams, overlap, old gear showing through, and hand anchoring.
5. Test a mixed set or multi-slot combination when those items are in scope. Verify that only the intended visual layers change, other equipped items remain visible, and an accessory with panel-only display still appears equipped in the interface.
6. After still approval, fit the same item on Warrior and the new class and try gear from the new class on Warrior. Check both directions in each available motion. Verify the item type and layers are shared, with no class-specific redraw or scaling. Test new clothing on every class. For held items test the fit on eligible classes and rejection on the others. Record missing combinations as untested.

For work limited to locomotion, use the approved movement workflow and preserve the equipment layers and anchor contract.
