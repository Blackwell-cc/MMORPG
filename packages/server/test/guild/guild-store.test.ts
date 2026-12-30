import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "../../src/persistence/schema.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { guildCapacity, guildQuestGoal } from "@upclass/shared/guild.ts";

const NOW = Date.UTC(2026, 11, 30, 10);
function fixture() {
  const db = new DatabaseSync(":memory:", {
    enableForeignKeyConstraints: true,
  });
  migrate(db, 14);
  for (const id of ["a", "b", "c", "d"])
    db.prepare(
      "INSERT INTO players(player_id,player_key,name,level,created_at,updated_at) VALUES(?,?,?,?,?,?)",
    ).run(id, `key-${id}`, id.toUpperCase(), 10, NOW, NOW);
  migrate(db);
  const guilds = new GuildStore(db, (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  });
  return { db, guilds };
}
const draft = {
  name: "ใบไม้พเนจร",
  description: "ทดสอบ",
  emblem: "leaf",
  color: "#23574a",
};
test("G11.7 create, durable membership, exclusive names, invitations and permission checks", () => {
  const { db, guilds: g } = fixture();
  try {
    assert.equal(g.create("a", draft, NOW).ok, true);
    const id = g.membership("a")!.id;
    assert.equal(g.create("b", draft, NOW).reason, "name-taken");
    assert.equal(g.create("a", draft, NOW).reason, "already-member");
    assert.equal(g.invite("a", "b", NOW).ok, true);
    assert.equal(g.invites("b", NOW).length, 1);
    assert.equal(g.answer("b", id, true, NOW).ok, true);
    assert.equal(g.answer("b", id, true, NOW).ok, false);
    assert.equal(g.manage("b", "a", "kick").reason, "no-permission");
    assert.equal(g.manage("a", "b", "role", "officer").ok, true);
    assert.equal(g.invite("b", "c", NOW).ok, true);
    assert.equal(g.answer("c", id, true, NOW).ok, true);
    assert.equal(g.roles("a", "นายกอง", "นักล่า").ok, true);
    assert.equal(g.guild(id)?.officerName, "นายกอง");
    assert.equal(g.manage("a", "b", "transfer").ok, true);
    assert.equal(g.membership("b")?.role, "leader");
    assert.equal(g.leave("b").ok, true);
    assert.equal(g.membership("a")?.role, "leader");
    assert.equal(g.members(id).length, 2);
    assert.equal(g.manage("a", "c", "kick").ok, true);
    assert.equal(g.membership("c"), undefined);
    assert.equal(g.leave("a").ok, true);
    assert.equal(g.guild(id), undefined);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    db.close();
  }
});
test("G11.7 server kill quest is idempotent; daily XP unlocks capacity and persists ranking", () => {
  const { db, guilds: g } = fixture();
  try {
    g.create("a", draft, NOW);
    const id = g.membership("a")!.id;
    assert.equal(g.recordKill("b", "fake", NOW), false);
    assert.equal(g.recordKill("a", "first", NOW), true);
    assert.equal(g.recordKill("a", "first", NOW), false);
    for (let i = 1; i < guildQuestGoal(1); i++)
      assert.equal(g.recordKill("a", String(i), NOW), true);
    assert.equal(g.guild(id)?.level, 2);
    assert.equal(g.quest(id, NOW)?.count, 30);
    assert.equal(guildCapacity(g.guild(id)!.level), 12);
    assert.equal(g.recordKill("a", "extra", NOW), false);
    assert.equal(g.ranking()[0]?.totalExp, 100);
    assert.equal(g.recordKill("a", "new", NOW + 86400_000), true);
    assert.equal(g.quest(id, NOW + 86400_000)?.goal, 40);
    assert.equal(g.quest(id, NOW + 86400_000)?.count, 1);
  } finally {
    db.close();
  }
});

test("G11.7 saves membership, XP and roles across closing the SQLite backend and isolates guild chat", async (t) => {
  const { tempSaves } = await import("../persistence/temp-save.ts");
  const { setServices } = await import("../../src/services.ts");
  const { ChatService } = await import("../../src/chat/chat-service.ts");
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("guild-a", "A")).playerId,
    b = (await s.save.loadOrCreatePlayer("guild-b", "B")).playerId,
    c = (await s.save.loadOrCreatePlayer("guild-c", "C")).playerId;
  let g = s.save.guilds;
  g.create(a, draft, NOW);
  const id = g.membership(a)!.id;
  g.invite(a, b, NOW);
  g.answer(b, id, true, NOW);
  g.manage(a, b, "role", "officer");
  for (let i = 0; i < 30; i++) g.recordKill(a, `kill-${i}`, NOW);
  await s.save.close();
  s = saves.open();
  g = s.save.guilds;
  setServices(s);
  assert.equal(g.membership(b)?.role, "officer");
  assert.equal(g.guild(id)?.level, 2);
  const sent: { sessionId: string; type: string; payload: unknown }[] = [];
  const room = {
    roomId: "test",
    seats: () => [
      { sessionId: "a", playerId: a, name: "A", disconnected: false },
      { sessionId: "b", playerId: b, name: "B", disconnected: false },
      { sessionId: "c", playerId: c, name: "C", disconnected: false },
    ],
    send: (sessionId: string, type: string, payload: unknown) =>
      sent.push({ sessionId, type, payload }),
  };
  let clock = NOW;
  const chat = new ChatService({ now: () => clock });
  chat.addRoom(room);
  await chat.handleSend(room, "a", {
    requestId: "guild-chat-one",
    channel: "guild",
    guildId: id,
    text: "private guild",
  });
  assert.deepEqual(
    sent
      .filter((e) => e.type === "chat")
      .map((e) => e.sessionId)
      .sort(),
    ["a", "b"],
  );
  sent.length = 0;
  g.manage(a, b, "kick");
  await chat.handleSend(room, "b", {
    requestId: "guild-chat-kicked",
    channel: "guild",
    guildId: id,
    text: "blocked",
  });
  assert.equal(sent.filter((e) => e.type === "chat").length, 0);
  sent.length = 0;
  clock += 1000;
  await chat.handleSend(room, "a", {
    requestId: "guild-chat-two",
    channel: "guild",
    guildId: id,
    text: "still private",
  });
  assert.deepEqual(
    sent.filter((e) => e.type === "chat").map((e) => e.sessionId),
    ["a"],
  );
  await s.save.close();
});
