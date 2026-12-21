# Runtime quest client — evidence and handoff

21 December 2026 · branch codex/quest-runtime-v2 · client ownership only.

Implemented server-authoritative main quest 1–12 presentation, forest location labels, quest journal and gate-by-gate navigation. ClassQuestControl connects Nadia interaction and the classQuest/classQuestResult wire, shows the approved three class bonus previews, sends explicit accept/change/training requests, retains pending request identity for reconnect and never grants rewards locally. Background snapshots update progress without opening a conversation. Existing quest window/item assets are reused. Normal HUD reads the server job; owner lab controls require localhost plus explicit noviceLab=1. The old novice playtest launcher passes that explicit flag. Legacy tutorial huntGoal=3 remains 3 in details and completed journal history; new snapshots use 5.

Verified:
- Completed class practice journal now retains the practice title, server goals and 100/50/12 plus potion reward instead of reverting to the class trial weapon offer. Regression assertions cover all three classes, including the saved job fallback when selectedJob is absent.
- `npm run typecheck -w @upclass/client` — passed.
- `node --import tsx --test packages/client/test/quest-runtime-ui.test.ts packages/client/test/quest-journal.test.ts packages/client/test/quest-dialogue.test.ts packages/client/test/main-quest.test.ts` — 21/21 passed.
- `npm run build -w @upclass/client` — passed; existing >2000kB application chunk warning remains.
- Actual client component fixtures at widths 1366/1920/390: 27 class presentation cases, all available main chapter offers at all three widths. Dialog stays in viewport, Escape sends nothing, repeated E sends one request, no normal lab controls, no page errors. `checks.json`, `mobile.jpg`, warrior/mage/archer.jpg. These component fixtures do not grant server rewards.
- Actual normal new Novice, server2793/client5195, disposable SQLite with noviceStarterKit:true + newNoviceProfile:true, no XP/HP/kill seeds and no lab wrapper: accept first quest → normal mouse basic attacks defeat five leaf slimes → jelly obtained on first kill in this run → loot, return, sell → explicit turn-in → +10HP small/+10MP small/+60 coins. Final coins62 includes jelly sale2. Reload keeps identical inventory, journal shows completed first quest and next chapter. `actual/result.json`, hunt.json and five jpgs. No page errors. Script opens the read-only journal through its existing scene method; combat and quest confirmations use browser input. This is not a 150-kill playthrough.
- Three actual server class flows on isolated fixture2794: Base10, tutorial completion and trial5+5 are seeded through trusted services/SQLite ledger. UI accepts trial, confirms selected class, receives correctly slotted training weapon and accepts practice; actual mouse basic attacks damage normal-HP field monsters after changing Warrior/Mage/Archer. `classes/result.json` and nine jpgs. Stored statsAdded/skillsLearned stay unchanged. No page errors. These seeded trials are not normal monster hunting evidence.
- Actual gate navigation town → meadow → hollowwood, walking through existing gates with server transfers and continuing toward forest-mark-07. QA processes set existing UPCLASS_HOLLOWWOOD=1 for both server and Vite; no gate default changed. Uses previously seeded Base10 Warrior. `route/result.json`, forest.jpg. No quest advancement is simulated by navigation. No page errors.
- Root's normal launcher server2791/client5191: actual new Novice starts HP80/MP30, job novice, no lab controls. `launcher.json`, launcher-normal.jpg. Root owns that launcher and its lifecycle.

Reproduce locally from repository root (existing dependencies only):

1. `node node_modules/vite/bin/vite.js --config coord/runtime-ui/vite.config.mjs` then `node coord/runtime-ui/check.mjs` (fixture5193).
2. `node --import tsx coord/runtime-ui/server.mts` then `node --import tsx coord/runtime-ui/actual.mjs --client 5195 --port 2793` (normal disposable save).
3. While client5195 is running, `node --import tsx coord/runtime-ui/class-server.mts` then `node --import tsx coord/runtime-ui/classes.mjs` (seeded fixture2794).
4. To verify route, launch BOTH preceding servers/client with PowerShell `$env:UPCLASS_HOLLOWWOOD='1'`, complete class fixture first, then `node --import tsx coord/runtime-ui/route.mjs`.
5. With root launcher2791/5191 running, `node coord/runtime-ui/launcher.mjs` checks normal Novice start.

Playwright is reused with createRequire from previews/npc-motion-v71 in the visual-team-v71 worktree. Chrome uses --mute-audio and game mute=1; system volume is untouched. SQLite files are ignored and disposable, never production saves. All UI-agent browser and server processes are closed after the handoff. Root's launcher is left to root.

Limits: episode2–12 credit/reward/restart correctness and postclass practice completion are covered by backend/integration owners, not claimed as manual full playthrough here. No live beta, main merge or deployment performed by this client task. Root owns task-board and final integration.
