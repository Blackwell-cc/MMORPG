# G10.55 main runtime result

21 December 2026 · branch `codex/quest-runtime-v2` · implemented locally, awaiting final team review. No deploy or push from this task.

- Runtime uses one canonical pack for twelve main episodes and 243 dialogue cues. Hunting goals total 150: 5/10/10/15/15/20, then 10/15/20/10/10/10. First reward remains HP10/MP10/60 coins/30 Base/15 Job; jelly entitlement still guaranteed within first three kills.
- Forest six hunts bind actual typeId, level and map from live forest definitions. Six inspections require explicit confirmation after hunting. `data/Quest/hollowwood-story/runtime-route-evidence.json` records collision-safe walking routes from the actual meadow arrival `(7170,2160)`, player radius 18; a test samples every segment at 4px intervals.
- Old completed quests never pay again. Passed legacy hunting stays passed. Unfinished hunting retains counters and event credits while increasing the persisted cap through `rebaseQuestGoal`; pacing markers make retries after an accept/rebase failure safe. Tutorial snapshots expose optional `huntGoal` so legacy 3/3 displays correctly while new accepts use 5.
- Normal server entry enables tutorial/main by default (explicit `UPCLASS_TUTORIAL=0` keeps compatibility). Only new players use `newNoviceProfile:true`; starter-kit option stays separate. Room auth derives Novice/Mage/Archer profile from saved job, preserving legacy jobs.
- Class actions and by-damage kill credit share the player's save queue. Join/reconnect snapshots and successful Nadia interaction are wired. Class actions reload persisted Base/Job and inventory/gear immediately; repeat/open requests do not grant healing. Raw class change bypass exists only on server-owned noviceLab rooms.

Validation: server TypeScript passed. `node --import tsx --test packages/server/test/main-quest/*.test.ts packages/server/test/tutorial/*.test.ts` passed **47/47**. Additional canonical check passed 3/3 after the final dialogue change (first hunt 3→5); generator is idempotent. Class agent separately verified the network hook for all three jobs.

Regenerate: `node --import tsx coord/bind-runtime-forest.mts`, `node data/Quest/main-story/export-dialogue.mjs`, then `node coord/generate-main-quest-runtime.mjs`.

Limits: route evidence checks geometry and live habitat binding; it does not claim a browser walkthrough of all 150 kills or measured pacing minutes. Existing map gates remain unchanged; root owns the local playtest launcher and final full-suite/Git integration. Follow-up task-board status and online verification belong to root under G10.55/57/58/59.
