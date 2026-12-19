# Main quest wire contract · G10.30

17 December 2026. Server/shared ownership: codex/main-quest-sequence. Client: codex/main-quest-ui. Foundation shared BASE: 5edee72 (PR4 episode1 + tutorial screen/autowalk + existing main party/naming). Main 395c49df, including G4.15, is merged.

C2S mainQuestAction: {requestId, questId, action: "accept" | "interact" | "submit", objectiveKey?}. An interact MUST carry the displayed objective.key. Retry with the original objectiveKey; a completed old key returns repeated and cannot advance a later point.

S2C mainQuest: MainQuestView from shared/data/main-quests.ts. S2C mainQuestResult: {requestId, ok, reason?, completedDialogue?}. completedDialogue is emitted on the first successful submit; display it only for the player's explicit submit. The following snapshot may already show the next episode. No receive-time automatic dialogue.

Snapshot is sent on join, reconnect, action and credited kill. Episode1 remains tutorial. Episodes2–6 unlock after guild-journey reaches reported. Use view.npc for accept/submit and objective.target for active navigation/interaction. available uses acceptor; other states use submitTo. A nonkill objective needs another explicit confirmation. Range <=140 and matching map are server checked; unknown point refs throw.

Confirmed order: slime3 (any level, old rule), puffcap Lv2–3 x5, bun Lv4–5 x5, crab Lv6–7 x6, beetle Lv8 x5, goblin Lv9 x3. Species, level and map come from server monster definitions. A kill before accept, incorrect type/level/map, duplicate credit or other player's progress cannot advance it. Main quest actions join the runtime save queue; save errors do not poison subsequent actions.

Prototype points (existing marker/text art; no approved new character portraits):

| Ref | Map | Position |
|---|---|---|
| mina | town-01 |4055,1206 guild-clerk|
| luna | town-01 |3965,1206|
| kai-return | town-01 |4145,1206|
| old-sign-front / old-sign-back | meadow-01 |5050,3700|
| return-route-observation | meadow-01 |4276,2922|
| guild-original-report / guild-revised-report | town-01 |4055,1206|

Zen/Nadia and optional scenes are dialogue, not additional completion objectives in the accepted six-episode pack. The survey point was moved from 4300,2900 because that position was in water; the final point passes player-radius collision checks. Full path walking evidence belongs to the UI integration run.

Live FieldRoom defaults to 32 level-band sites. Deterministic legacy room fixtures default to legacy spawn unless questLevelBands:true. The dedicated room-bands test opts in to the real 32-site plan. MonsterState.level is an additive network property (no SQLite schema bump); render labels using received level rather than species base level. Homes use nearestFree at the actual body radius. HP/shield/damage/EXP use the updated canonical levelProfiles, not historical runtimeSnapshot.

Run node coord/generate-main-quest-runtime.mjs to rebuild the browser-safe quest/goals/dialogue/site catalogue. canonical.test.ts compares every entry to approved JSON. Meadow variants are checked against all six levelProfiles. Reconciled historical youngleaf base values are checked by the existing JSON equality test, preserving its assertions.

Rewards remain server-owned atomic commitQuestStep grants with expectProgress/event dedupe. No new SQL schema. Per-player quest_progress/events and pickup_requests persist retries/reconnect. A successful eligible jelly pickup atomically records guild-journey.jelly-received; this suppresses only its collector's third-kill compensation. Tutorial view repairs the picked counter after a missed room callback. Shared natural loot stays normal party loot; exclusive compensation cannot be claimed by another member.
