import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GUILD_LEVEL_GIFT } from "@upclass/shared/guild.ts";
import { boostOf } from "@upclass/shared/boosts.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const draft = (name: string) => ({
  name,
  description: "",
  emblem: "leaf",
  color: "#23574a",
});
const now = Date.UTC(2026, 11, 31, 10);

test("G11.80 guild level emblems are leader-only, locked by the level, and persisted", async (t) => {
  const tmp = tempSaves(t);
  let s = tmp.open();
  const a = (await s.save.loadOrCreatePlayer("a", "Aster")).playerId;
  const b = (await s.save.loadOrCreatePlayer("b", "Mira")).playerId;
  const db = s.save.guilds;
  assert.ok(db.create(a, draft("Leafbound"), now).ok);
  const id = db.membership(a)!.id;
  assert.ok(db.invite(a, b, now).ok);
  assert.ok(db.answer(b, id, true, now).ok);
  assert.equal(db.emblem(a, "eagle").reason, "level-locked");
  const fixture = new DatabaseSync(tmp.file);
  fixture.prepare("UPDATE guilds SET level=3 WHERE id=?").run(id);
  assert.equal(db.emblem(b, "eagle").reason, "no-permission");
  assert.ok(db.emblem(a, "eagle").ok);
  assert.equal(db.emblem(a, "phoenix").reason, "level-locked");
  fixture.prepare("UPDATE guilds SET level=10 WHERE id=?").run(id);
  fixture.close();
  assert.ok(db.emblem(a, "phoenix").ok);
  await s.save.close();
  s = tmp.open();
  assert.equal(s.save.guilds.guild(id)?.emblem, "phoenix");
  // (G11.126) No other emblem can be picked after the guild was made; the first one can be put back.
  assert.equal(s.save.guilds.emblem(a, "wolf").reason, "bad-input");
  assert.equal(s.save.guilds.guild(id)?.firstEmblem, "leaf");
  assert.ok(s.save.guilds.emblem(a, "leaf").ok);
  assert.deepEqual([s.save.guilds.guild(id)?.emblem, s.save.guilds.guild(id)?.firstEmblem], ["leaf", undefined]);
  assert.equal(s.save.guilds.emblem(a, "wolf").reason, "bad-input");
});

test("G11.80 bound scroll grant is atomic and once per account even in another guild; full bag can retry", async (t) => {
  const tmp = tempSaves(t);
  let s = tmp.open({ loot: { maxBagStacks: 0 } });
  const a = (await s.save.loadOrCreatePlayer("account.shared.main", "Aster"))
    .playerId;
  const b = (await s.save.loadOrCreatePlayer("account.shared.extra", "Mira"))
    .playerId;
  let g = s.save.guilds;
  assert.ok(g.create(a, draft("Leafbound"), now).ok);
  assert.ok(g.create(b, draft("Moonbound"), now).ok);
  assert.equal(g.claimLevelGift(a, now).reason, "level-locked");
  const fixture = new DatabaseSync(tmp.file);
  fixture.prepare("UPDATE guilds SET level=5").run();
  fixture.close();
  const count = async (id: string) =>
    (await s.save.getInventory(id))
      .filter((it) => it.itemTypeId === GUILD_LEVEL_GIFT.itemTypeId)
      .reduce((sum, it) => sum + it.qty, 0);
  assert.equal(boostOf(GUILD_LEVEL_GIFT.itemTypeId)?.bound, true);
  assert.equal(g.claimLevelGift(a, now).reason, "bag-full");
  assert.equal(g.hasLevelGift(a), false);
  assert.equal(await count(a), 0);
  await s.save.close();
  s = tmp.open();
  g = s.save.guilds;
  assert.ok(g.claimLevelGift(a, now).ok);
  assert.equal(await count(a), 1);
  assert.equal(g.claimLevelGift(a, now).reason, "already-claimed");
  assert.equal(g.claimLevelGift(b, now).reason, "already-claimed");
  assert.equal(await count(b), 0);
  await s.save.close();
  s = tmp.open();
  assert.equal(s.save.guilds.hasLevelGift(b), true);
  assert.equal(s.save.guilds.claimLevelGift(b, now).reason, "already-claimed");
  assert.equal(await count(a), 1);
});
