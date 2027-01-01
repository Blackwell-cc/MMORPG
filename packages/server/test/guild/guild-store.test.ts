import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "../../src/persistence/schema.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { finish } from "./kills.ts";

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
    // (G11.126) A rank name written before is still in the save, and no longer shown.
    db.prepare("UPDATE guilds SET officer_name='นายกอง',member_name='นักล่า' WHERE id=?").run(id);
    assert.deepEqual([g.guild(id)?.officerName, g.guild(id)?.memberName], ["รองหัวหน้า", "สมาชิก"]);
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
test("G11.108 G11.111 guilds are ordered by level, then points, then who had them first, then name; EXP does not matter", () => {
  const { db, guilds: g } = fixture();
  try {
    const rows = [["a", "Delta", 3, 900, 70], ["b", "Bravo", 4, 0, 90], ["c", "Charlie", 3, 1200, 99], ["d", "Alpha", 3, 900, 80]] as const;
    for (const [player, name] of rows) assert.equal(g.create(player, { ...draft, name }, NOW).ok, true);
    for (const [, name, level, points, at] of rows) {
      db.prepare("UPDATE guilds SET level=? WHERE name=?").run(level, name);
      db.prepare("UPDATE guild_points SET points=?,reached_at=? WHERE guild_id=(SELECT id FROM guilds WHERE name=?)").run(points, at, name);
    }
    db.exec("UPDATE guilds SET exp=300,total_exp=9000 WHERE name='Alpha'");
    assert.deepEqual(g.ranking().map((x) => [x.name, x.points, x.members]), [["Bravo", 0, 1], ["Charlie", 1200, 1], ["Delta", 900, 1], ["Alpha", 900, 1]]);
    db.exec("UPDATE guild_points SET reached_at=70");
    assert.deepEqual(g.ranking().map((x) => x.name), ["Bravo", "Charlie", "Alpha", "Delta"]);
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
  for (let day = 0; day < 4; day++) finish(g, a, "hunt", NOW + day * 86_400_000);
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
