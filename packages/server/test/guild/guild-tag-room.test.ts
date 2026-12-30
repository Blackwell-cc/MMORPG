// (G11.85 G11.86) The guild name other players see over a character, through real rooms (town and field) and a real save.
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { GUILD_ACTION, GUILD_PROGRESS, GUILD_RESULT, GUILD_STATE, type GuildResult } from "@upclass/shared/guild.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { guildIdOf, guildNameOf, pumpGuilds } from "../../src/guild/guild-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
let colyseus: ColyseusTestServer;
let services: DurableServices;
before(async () => {
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  resetTownRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  services.save.close();
});

interface Person { sdk: SdkRoom; id: string; results: GuildResult[]; first: string }
async function enter(room: { roomId: string; roomName?: string }, name: string, extra: object = {}): Promise<Person> {
  if (room.roomName === ROOM_TOWN) {
    const { playerId } = await services.save.loadOrCreatePlayer(`key-${name}`, name);
    await services.world.setLastMap(playerId, TOWN_MAP_ID);
  }
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: `key-${name}`, name, ...extra })) as SdkRoom;
  const results: GuildResult[] = [];
  sdk.onMessage(GUILD_RESULT, (m: GuildResult) => results.push(m));
  sdk.onMessage(GUILD_STATE, () => {});
  sdk.onMessage(GUILD_PROGRESS, () => {});
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  const me = (sdk.state as any).players.get(sdk.sessionId);
  return { sdk, id: me.id, results, first: me.guild };
}
/** The name over `who` on `viewer`'s own machine (undefined = not in that room). */
const seen = (viewer: Person, who: Person): string | undefined => (viewer.sdk.state as any).players.get(who.sdk.sessionId)?.guild;
async function act(p: Person, message: object): Promise<void> {
  const n = p.results.length;
  p.sdk.send(GUILD_ACTION, message);
  await until(() => p.results.length > n, JSON.stringify(message));
  assert.deepEqual(p.results.at(-1), { ok: true }, JSON.stringify(message));
}
async function rooms() {
  const { room: field } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  configureTownRoom({ manualClock: { t: 1_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const town = await colyseus.createRoom(ROOM_TOWN, {});
  return { field, town };
}

test("G11.86 create, join, kick, leave and the last member out change the name at once, in town and field, without moving", async () => {
  const { field, town } = await rooms();
  const lead = await enter(field, "Lead"), watcher = await enter(field, "Watcher");
  const memb = await enter(town, "Memb"), passer = await enter(town, "Passer");
  for (const p of [lead, watcher, memb, passer]) assert.equal(p.first, "", "no guild = empty");

  await act(lead, { action: "create", name: "Leafbound", ...LOOK });
  // Well under the 3 s round: the change goes out with the action itself.
  await until(() => seen(watcher, lead) === "Leafbound" && seen(lead, lead) === "Leafbound", "created", 1000);
  assert.equal(seen(lead, watcher), "", "others keep none");

  const join = async () => {
    await act(lead, { action: "invite", name: "Memb" });
    assert.equal(seen(passer, memb), "", "an invitation alone shows nothing");
    await act(memb, { action: "answer", guildId: guildIdOf(lead.id), accept: true });
    await until(() => seen(passer, memb) === "Leafbound" && seen(memb, memb) === "Leafbound", "joined in town", 1000);
  };
  await join();
  await act(lead, { action: "kick", playerId: memb.id });
  await until(() => seen(passer, memb) === "", "kicked from another map", 1000);

  await join();
  await act(memb, { action: "leave" });
  await until(() => seen(passer, memb) === "", "left", 1000);
  assert.equal(seen(watcher, lead), "Leafbound", "the leader keeps it");

  await act(lead, { action: "leave" });
  await until(() => seen(watcher, lead) === "", "last member out closes the guild", 1000);
  assert.equal(guildNameOf(lead.id), "");
});

test("G11.86 the first state already has the name: field, town and a page opened again · the client cannot choose it", async () => {
  const { field, town } = await rooms();
  const key = async (name: string) => (await services.save.loadOrCreatePlayer(`key-${name}`, name)).playerId;
  // The longest name allowed: 16 letters on screen, 32 code points.
  const longest = "กี้กี้กี้กี้กี้กี้กี้กี้กกกกกกกก";
  assert.equal([...longest].length, 32);
  const now = Date.now();
  assert.equal(services.save.guilds.create(await key("Boss"), { name: longest, ...LOOK }, now).ok, true);
  assert.equal(services.save.guilds.create(await key("Mayor"), { name: "Townfolk", ...LOOK }, now).ok, true);

  const boss = await enter(field, "Boss");
  assert.equal(boss.first, longest);
  const again = await enter(field, "Boss");
  assert.notEqual(again.sdk.sessionId, boss.sdk.sessionId);
  assert.equal(again.first, longest, "page opened again");
  assert.equal((await enter(town, "Mayor")).first, "Townfolk");
  const faker = await enter(field, "Faker", { guild: longest });
  assert.equal(faker.first, "");
  assert.equal(seen(faker, again), longest, "a newcomer sees it on those already there");
});

test("G11.86 a guild that ends outside the guild window (character deleted) is cleared by the next round", async () => {
  const { field } = await rooms();
  const id = (await services.save.loadOrCreatePlayer("key-Gone", "Gone")).playerId;
  services.save.guilds.create(id, { name: "Shortlived", ...LOOK }, Date.now());
  const gone = await enter(field, "Gone"), other = await enter(field, "Other");
  assert.equal(seen(other, gone), "Shortlived");
  services.save.guilds.removePlayer(id);
  pumpGuilds();
  await until(() => seen(other, gone) === "", "cleared", 1000);
});
