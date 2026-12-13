# Integrating the potion shop + equipment (team จ) into main: checks by team ข

14 December 2026 · team ข (items and saving) · branch `claude/integrate-potion-equip` (from `origin/main` `9fc0ec4`)

## In short

- **The merge has already happened:** team จ merged it into `main` themselves at 03:28–03:30 (`87578a2` → `9fc0ec4`, allowed since Issue #2). So team ข did not redo it. Instead we **checked the merge on main**, and found it correct on every point:
  - migration order;
  - both sets of messages work;
  - all tests pass;
  - the owner's save upgrades without losing any data.
- **One thing the lead must do:** the owner's real save is still at version 5 (the main checkout `D:/MMORPG` is still on `6d675c6`, behind by 18). When it pulls `main` and the server restarts, the save upgrades **from 5 to 8 straight away**. **Back up first** to `D:/upclass-backups/upclass-pre-v8-<time>.sqlite`.
- What this branch adds: notes, and a test that guards the upgrade path from 5 to the latest version (it fails if anyone ever slots a version in before 5).

## Migration numbering (main @ `9fc0ec4`)

| Version | Contents | From | Status |
|---|---|---|---|
| 1–4 | players, items, quests, buyer shop, D2 shop | earlier rounds | unchanged |
| **5** | **growth system** (job, stats, skills) | team ข · `84a265e` | **unchanged, byte for byte** (`git diff f8e9c2b 9fc0ec4 -- schema.ts` is all additions after version 5) · already on the owner's real save |
| 6 | `buy_requests`, `item_use_requests` (buy one kind / use an item) | team จ: was 5 on their branch | appended |
| 7 | `buy_cart_requests` (buy a whole cart) | team จ: was 6 | appended |
| 8 | `equipped_items` + 2 triggers + `equip_requests` (equip/unequip) | team จ: was 7 | appended |

- New tables only. No existing table changed, no `ALTER` on an old table. `SCHEMA_VERSION = MIGRATIONS.length = 8`.
- `migrate()` refuses to open a save file newer than the code (a guard that was already there).
- **The friend's local saves:** if the friend's machine has a save made before renumbering (their v5–v7 = potions/cart/equipment, **with no growth**), the code will see "version 7" and run only version 8, so the growth tables are missing → **throw that save away** (only the friend's dev save; the owner's save is unaffected).

## Upgrade path proof (`scratchpad/integ/upgrade-proof.mts`, runs the real code on main)

Every run used a **copy**. The original files were never opened with SQLite, and sha256 before/after matches (owner's `upclass.sqlite` + `-wal` + `-shm` and the backup `upclass-pre-v5-…`).

| Starting from | Path | integrity / FK | Old data | Growth | New systems + restart |
|---|---|---|---|---|---|
| Owner backup v4 (`upclass-pre-v5-20261214-024711.sqlite`) | 4 → 5 (add growth rows like the v5 code does) → 8 | ok / 0 | all 21 players, item stacks and old tables unchanged | `skill_ranks` 1, `growth_requests` 2, growth columns unchanged | buyCart, buy, use, equip, allocateStats work · after restart everything is still there · repeats change nothing |
| Live owner save copy v5 (main + wal + shm) | 5 → 8 | ok / 0 | 21 players unchanged | unchanged (no growth rows yet in the real save) | as above |
| New file | 0 → 8 | ok / 0 | n/a | n/a | as above |

## Merge conflicts (resolved by team จ in `87578a2`, checked by team ข)

| File | Check result |
|---|---|
| `protocol.ts` `services.ts` `state.ts` | Compared with the old main, **only additions** (nothing removed or renamed). growth (`allocateStats` `learnSkills` `S2C.growth`) and the friend's set (`buy` `buyCart` `useItem` `equip` `unequip` + results) are all there |
| `schema.ts` | as in the table above |
| `sqlite-backend.ts` `types.ts` | growth (`loadGrowth` `commitStats` `commitSkills`) and the friend's set (`commitBuy` `commitBuyCart` `commitUse` `commitEquip` `commitUnequip` `getEquipped`) are all present. Each commit is one transaction that checks for an earlier result before anything else |
| `FieldRoom.ts` | registers `useItem` `equip` `unequip` `allocateStats` `learnSkills` · `buy`/`buyCart` answer `not-here` · new requests while holding a map-change ticket = `transferring` · use/equip go through `pickupWork` and growth through `growth.settle()`, so moving maps waits for both |
| `TownRoom.ts` | registers `buy` `buyCart` `equip` `unequip` `allocateStats` `learnSkills` · `useItem` answers `not-here` (owner: use in the field first) · `settleAnswers` waits for every map including `buys` `buyCarts` `equips` and `growth.settle()` |
| `durable-services.ts` | `items` `equipment` `growth` live in the same file as `save` · `memory-services.ts` (testing) has only `growth`: without them the rooms answer `item-unavailable`, which is correct |
| version tests | `world-store` and `equip-ledger` check 8 · `potion-cart-ledger` checks 6 → 7 · `growth-store` `d2-ledger` `sale-ledger` use `>=` |

## Results (main `9fc0ec4` · Windows · Chrome headless · muted)

| Check | Result |
|---|---|
| `npm test` | 612 / pass 610 / fail 0 / todo 2 (the 2 todos are old ones: slime across the stream) |
| `npm run typecheck` | pass |
| `npm run build` | pass |
| town e2e 1366×768 | **32/32** (includes 1b 8s 8c **8p** potion seller buyCart · **8q** smith buys sword+shield and equips · **7p** drag potion onto slot 3 and use in the field) · ports 2711/5211 · `--start-map town-01 --give mat.slime-jelly:40,mat.slime-jelly:25,mat.slime-jelly:6,currency.coin:100 --give-for "เมืองข-=mat.slime-jelly:1..28,currency.coin:137"` |
| town e2e 1920×1080 | **32/32** (same setup on a new server and save, port 2712) |
| two-players e2e 1366×768 | **26/26** (field server, new save, port 2713) |
| Upgrade 4→5→8 / 5→8 / new file | pass (table above) |
| New test `upgrade-v5-to-latest.test.ts` (this branch) | pass · with `world-store` 7/7 · typecheck passes |
| Tests that fail on main too | **none** (main has 0 failing) |

## Better or missing compared with team ข's work (`claude/potions-use`, not merged; **not added in this merge**)

| Topic | Now on main (team จ) | team ข has | Recommendation |
|---|---|---|---|
| Fake mode `?fake=1` | **no** buy, buyCart, useItem, equip | FakeLink use/buy with the same failure reasons as the server | add to FakeLink so team ค can build the screens without a server |
| MP potions | none (owner: round 2) | `mp-m` `mp-l` restore MP from growth (`GrowthSeat.mp` + `markDirty`) | use it when the owner opens round 2 |
| Using potions in town | `not-here` (owner: field first) | usable in town | follow the owner |
| Choosing the stack | server picks: unlocked first, smallest stack first (good for the hotbar) | client sends `stackId` | main's way is better |
| Upgrade test for an owner's v5 save that has growth rows | not there (only v6→7 and v7→8) | none either | **added in this branch** (`upgrade-v5-to-latest.test.ts`) |
| Old requests table | `buy_requests` `item_use_requests` `buy_cart_requests` `equip_requests` keep growing | same | later: delete old requests when there are many players |
