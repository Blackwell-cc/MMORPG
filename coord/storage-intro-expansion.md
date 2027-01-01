# G8.49 / G7.179 / G10.88

Codex · branch codex/storage-intro-expansion · 1 Jan 2027

Confirmed: personal vault Lv10 after first class, Ren introduction, shared Lv30, bag 150, one +5 storage expansion reward. Bag +5 expansion item added, no purchase or distribution yet. Own persistence capacity, storage service, item use, NPC quest, inventory and storage UI changes; preserve concurrent NEW marker changes. Old stacks are preserved.
Validation: 427 regression passes initially, three expectation/fixture failures retested successfully (5/5 inventory + meadow kit, 12/12 sell + account storage); 4 skipped as configured. Chrome real game verified Lv9 gate, Lv10 Ren interaction, actual mailbox claim, both item-use buttons and capacity 40→45 / 150→155. Existing 156 stacks preserved; attempted extra stack rejected. Account vault remains 20. No shop source or distribution for bag pass pending owner decision.


Online 02615bf84, 14:35 local. PR #62 merged. Release rehearsal and rollback passed, 68 players in backup and live, schema 14, all 135 personal storage stacks byte-for-row equal to backup, no legacy bags over 150 on release. Public health version verified; smoke 11/11. Actual authenticated production quest/claim remains for owner playtesting.
