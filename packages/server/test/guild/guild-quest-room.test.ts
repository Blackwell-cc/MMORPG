// (G11.91) The guild level gift and the quest cards through real rooms and connections: many presses, a page closed
// right after pressing, and two guild mates in one party killing the same monster.
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as pathJoin } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent } from "@upclass/shared";
import { GUILD_ACTION, GUILD_LEVEL_GIFT, GUILD_RESULT, type GuildQuestKind, type GuildResult } from "@upclass/shared/guild.ts";
import { createServer } from "../../src/app.ts";
import { getPartyService, resetPartyService } from "../../src/party/party-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";
import { cardOf } from "./kills.ts";

const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
let colyseus: ColyseusTestServer, services: DurableServices, dir: string, file: string;
before(async () => {
  dir = mkdtempSync(pathJoin(tmpdir(), "upclass-guild-room-"));
  file = pathJoin(dir, "save.sqlite");
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  resetPartyService();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});
const level = (n: number) => {
  const db = new DatabaseSync(file);
  db.prepare("UPDATE guilds SET level=?").run(n);
  db.close();
};
const idOf = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!.id;
const results = (p: TestPlayer) => {
  const got: GuildResult[] = [];
  p.sdk.onMessage(GUILD_RESULT, (m: GuildResult) => got.push(m));
  p.sdk.onMessage("*", () => {});
  return got;
};
const scrolls = async (id: string) =>
  (await services.save.getInventory(id)).filter((s) => s.itemTypeId === GUILD_LEVEL_GIFT.itemTypeId).reduce((n, s) => n + s.qty, 0);

test("G11.80 five presses down the wire, and a page closed right after pressing: one scroll each, shown in the bag at once", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "guild-gift-a", "Mali"), b = await join(colyseus, room, "guild-gift-b", "Rin");
  const g = services.save.guilds, idA = idOf(room, a), idB = idOf(room, b);
  assert.equal(g.create(idA, { name: "Leafbound", ...LOOK }, Date.now()).ok, true);
  g.invite(idA, idB, Date.now());
  assert.equal(g.answer(idB, g.membership(idA)!.id, true, Date.now()).ok, true);
  level(5);

  const got = results(a);
  for (let i = 0; i < 5; i++) a.sdk.send(GUILD_ACTION, { action: "claimLevelGift" });
  await until(() => got.length === 5, "five answers");
  assert.deepEqual(got.map((r) => r.reason ?? "ok"), ["ok", ...Array(4).fill("already-claimed")]);
  await until(() => a.inventories.at(-1)?.stacks.some((s) => s.itemTypeId === GUILD_LEVEL_GIFT.itemTypeId) ?? false, "the bag on the screen");
  assert.equal(await scrolls(idA), 1);

  for (let i = 0; i < 3; i++) b.sdk.send(GUILD_ACTION, { action: "claimLevelGift" });
  await b.sdk.leave(false);
  await until(() => room.state.players.get(b.sessionId)?.disconnected !== false, "closed");
  const again = await join(colyseus, room, "guild-gift-b", "Rin");
  assert.equal(idOf(room, again), idB);
  const later = results(again), had = await scrolls(idB);
  assert.equal(had, Number(g.hasLevelGift(idB)), "scroll and mark together");
  again.sdk.send(GUILD_ACTION, { action: "claimLevelGift" });
  await until(() => later.length === 1, "answer after coming back");
  assert.equal(later[0]!.ok, had === 0);
  assert.equal(await scrolls(idB), 1);
});

/** A guild of two in one party with three cards taken, beside one slime. */
async function duo(tag: string, names: [string, string]) {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, `guild-${tag}-a`, names[0]), b = await join(colyseus, room, `guild-${tag}-b`, names[1]);
  const g = services.save.guilds, idA = idOf(room, a), idB = idOf(room, b);
  assert.equal(g.create(idA, { name: `Guild ${tag}`, ...LOOK }, Date.now()).ok, true);
  const guild = g.membership(idA)!.id;
  g.invite(idA, idB, Date.now());
  assert.equal(g.answer(idB, guild, true, Date.now()).ok, true);
  const kinds: GuildQuestKind[] = ["hunt", "high", "together"];
  for (const kind of kinds) assert.equal(g.takeCard(idA, cardOf(g, guild, kind, Date.now()).id, Date.now()).ok, true, kind);

  const invites: PartyInvitesEvent[] = [];
  b.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => invites.push(m));
  a.sdk.send(C2S.partyInvite, { requestId: newRequestId("party"), targetName: names[1] });
  await until(() => (invites.at(-1)?.invites.length ?? 0) === 1, "invitation");
  const inv = invites.at(-1)!.invites[0]!;
  b.sdk.send(C2S.partyAnswer, { requestId: newRequestId("party"), inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  await until(() => !!getPartyService().partyIdOf(idB) && getPartyService().partyIdOf(idA) === getPartyService().partyIdOf(idB), "party");

  const slime = () => room.monster("slime-1")!.state;
  /** Hits until it is dead; both get the reward. */
  const hunt = async (hitter: (i: number) => TestPlayer) => {
    for (let i = 0; i < 40 && slime().hp > 0; i++) {
      await sendAndWait(room, hitter(i), C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: slime().x, aimY: slime().y });
      room.advance(450);
    }
    assert.equal(slime().hp, 0);
    await until(() => a.rewards.length === 1 && b.rewards.length === 1, "both were rewarded for it");
  };
  return { room, a, b, g, idA, idB, guild, hunt, counts: () => kinds.map((k) => cardOf(g, guild, k, Date.now()).count) };
}

test("G11.79 two guild mates in one party kill the same monster: every card it fits goes up by one", async () => {
  const w = await duo("duo", ["Mina", "Tian"]);
  await w.hunt((i) => (i % 2 ? w.b : w.a));
  assert.deepEqual(w.counts(), [1, 1, 1]);
  assert.equal(w.g.guild(w.guild)!.totalExp, 0);
  assert.deepEqual(w.g.help(w.guild, Date.now()), { [w.idA]: [3, 3], [w.idB]: [3, 3] });
  await w.room.settleSaves();
});

test("G11.106 a guild mate in the party who never hits (a healer) gets the same points as the hunter", async () => {
  const w = await duo("heal", ["Nara", "Sora"]);
  await w.hunt(() => w.a);
  assert.deepEqual(w.counts(), [1, 1, 1], "still one monster on each card");
  assert.deepEqual(w.g.help(w.guild, Date.now()), { [w.idA]: [3, 3], [w.idB]: [3, 3] });
  await w.room.settleSaves();
});
