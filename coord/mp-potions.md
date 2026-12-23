# MP potions (team ข)

> **Values changed 23 Dec 2026 (G4.26, approved by the owner):** MP 30 / 80 / 200, buy 5 / 18 / 42, sell back 2 / 9 / 21; HP potions buy 8 / 18 / 42, sell back 4 / 9 / 21. The numbers below are the original ones. See [balance v2](balance-proposal-v2.md).

14 December 2026 · team ข (items and saving) · branch `claude/mp-potions` (from `origin/main` `47738ef`)

## In short

- Two new MP potions: **ยาฟื้นมานาขวดกลาง** (`potion.mp-m`) and **ยาฟื้นมานาขวดใหญ่** (`potion.mp-l`).
- The potion seller sells them, and the town-buyer buys them back.
- In the field you drag one to a hotbar slot (3–7) and press the key. MP refills up to the max, and a blue "+N MP" floats up.
- The server decides every result, the same way it does for HP potions. Sending the same request again never uses a second potion.
- **No change to the save format.** The schema stays at version 8 (see below).
- **All numbers are trial values: ค่าทดลอง รอเจ้าของ.** The code is marked the same way.

## Trial values (ค่าทดลอง รอเจ้าของ)

Max MP is 120 at level 1. A Q skill costs 8 MP, and MP regenerates 2 per second.

| Item | Restores | Price | Sells back | Cooldown |
|---|---|---|---|---|
| `potion.mp-m` ยาฟื้นมานาขวดกลาง | 40 MP | 30 coins | 15 | group `"mp"`, 3000 ms |
| `potion.mp-l` ยาฟื้นมานาขวดใหญ่ | 100 MP | 75 coins | 37 | group `"mp"`, 3000 ms |

- Prices follow team จ's HP pattern: medium 30, large 75, and the sell-back price is half, rounded down.
- MP potions have their own cooldown group, `"mp"`, as team ก's note in `rules/mana.ts` asked:
  - an MP potion does not block an HP potion, and an HP potion does not block an MP potion;
  - two MP potions do share one cooldown.
- **Icons:** the approved V93 icons, copied byte for byte from `art/final/items-v93/png/mp-m.png` and `mp-l.png` to `packages/client/public/art/v93-extra/`.
  - The sha256 hashes match the V93 manifest (`633912aa…` and `653a67c7…`). A unit test checks this.
  - The Codex manifest was not edited.

## Who buys and sells

- **Potion seller (`potion-seller`):** sells both MP potions. Its buy-back list is unchanged.
  - The owner decided "แม่ค้าน้ำยารับเฉพาะยา 3 ขนาด" (`coord/potion-seller-round2.md`), so the potion seller still buys back only the three HP potions.
- **Town-buyer:** buys back everything that has a sell price, so MP potions are included automatically (15 and 37 coins).

## How it works

### Server (`FieldRoom.decideUse`)

It runs the same steps as an HP potion. Only the target changes:

1. A request ID that already has a stored result gets that same answer again.
2. **`full-mp`:** at full MP the server refuses, sends nothing and uses no potion. Full HP does not block an MP potion.
3. Each cooldown group is checked on its own (`rt.itemReadyAt` per group).
4. `items.use` takes one potion and writes the ledger row in one database transaction.
5. The live player gets `growth.mp = min(maxMp, mp + amount)`, then `markDirty()`, so S2C.growth goes out at the end of the tick.

What the answer contains:

- `UseItemResult` adds two fields: `mpRestored` and `mpAfter`. The protocol change only adds fields.
- `healed` is 0 and `hpAfter` is the player's HP at answer time.

### No schema change

MP is not saved: every player starts full on join. The existing `item_use_requests` ledger (version 6) is reused:

| Column | HP potion | MP potion |
|---|---|---|
| `healed` | HP restored | MP restored |
| `hp_after` | HP after | MP after |

- `item_type_id` says which kind it was, so a replay after a restart rebuilds the right answer.
- This is written in the comments in `persistence/types.ts` and `items/item-service.ts`.
- If we later want separate `mp_*` columns, that needs a migration to version 9. Ask the lead first.

### Client

The `scenes/potion-control.ts` changes are small, so team ง can extend the file for skills:

- `readyAt` is kept per cooldown group.
- It remembers the latest known MP from S2C.growth, so it can refuse `full-mp` without asking the server. If MP is unknown, it does not guess.
- A successful MP potion shows a blue `+N MP` (`#5ab4ff`), a notice and a chat line.

Other client files:

- `FieldScene.ts`: one line passes growth to `PotionControl`.
- `ui/hotbar-drag.ts`: no change. It already accepts every consumable.

### Fake mode (`?fake=1`)

- Fake mode can now use potions (`useItem`), in the same order of checks as the server: a repeated request ID gets the same answer; a refusal takes nothing.
- The fake bag starts with HP potion S ×5 and MP potion M ×5, so you can try them offline.
- Fake mode still has no shop.

## Checks run on this branch

| Check | Result |
|---|---|
| `npm test` | 636 tests: 634 pass, 0 fail, 2 todo |
| `npm run typecheck` / `npm run build` | pass |
| New unit tests: server (`potion-room.test.ts`) | use (+40, capped at max, HP untouched, growth sent), `full-mp`, dead, none left, full HP does not block, separate groups, same request ID ×4 and after cooldown give one result, a new room replays from the DB |
| New unit tests: client | `useBlock` for MP; icon hash, size and name against the V93 manifest; hotbar per group; `fake-potions.test.ts` (Q then potion: 50 → 90, resend gives the same answer, HP potion not blocked) |
| town e2e 1366×768 (muted) | **34/34** |
| town e2e 1920×1080 (muted) | **34/34** |
| two-players e2e 1366×768 (muted) | **26/26** |

The town runs used the lead's setup: `--start-map town-01 --give mat.slime-jelly:40,mat.slime-jelly:25,mat.slime-jelly:6,currency.coin:100 --give-for "เมืองข-=mat.slime-jelly:1..28,currency.coin:137"`.

Two new town checks, both with a real mouse and real keys:

- **8m:** buy one MP potion from the potion seller. All 5 potion cards show, the MP icons are 256×256, coins go 64 → 34, MP potions go 0 → 1.
- **7m:** drag it to slot 4. At full MP, pressing 4 sends nothing (`full-mp`). Press Q (MP 120 → 112), then press 4:
  - result: `+8 MP` in blue, capped at 120; HP unchanged; potions 1 → 0; slot 4 shows its cooldown;
  - sending the same request ID twice more gives the same answer and takes no extra potion.

## Things noticed (not changed here)

- **A key press can be lost during a long frame.**
  - The first Q in a page loads its effects, and one frame took 273–354 ms.
  - Phaser drops a press whose key-down and key-up both land in that same frame (`Key.onUp` clears `_justDown`).
  - Test 7m now waits 0.5 s after Q, holds the key for 400 ms, and presses once more if the game saw nothing. In the passing runs one press was enough.
  - A real player who taps a key during that stall loses the press. This affects every hotbar key, not only MP potions. Team ง or team ค could look at it.
- **town e2e step 1 can time out when other teams run e2e at the same time.**
  - It failed twice this way: the page was still loading or "connecting" after 30 s. The same run passed on retry.
  - Team ก already wrote this up (`team-a-r12`, `claude/town-connect-stuck`).

## Questions for the owner

1. Are the MP values right? 40 / 100 MP, prices 30 / 75, sell-back 15 / 37 (ค่าทดลอง รอเจ้าของ).
2. Should the potion seller also buy back MP potions? Today it buys back only the three HP potions, as you decided. The town-buyer already buys MP potions.
