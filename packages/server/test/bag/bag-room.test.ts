// (G7.159–G7.161 31 ธ.ค. 2026) ข้อความจัดช่องและทิ้งของในห้อง: การปฏิเสธตามสถานะ ส่งซ้ำ ห้องทุ่งและเมืองจริง
import assert from "node:assert/strict";
import { test } from "node:test";
import { C2S, S2C, type InventorySnapshot } from "@upclass/shared";
import type { BagCellsEvent, DiscardResult } from "@upclass/shared/bag-layout.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { attachBagRoom } from "../../src/bag/bag-room.ts";
import { inventorySnapshot } from "../../src/items/inventory-snapshot.ts";
import { ArrivalGuard } from "../../src/rooms/arrival-guard.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setServices, type ServerServices } from "../../src/services.ts";
import { resetTownRoomConfig } from "../../src/town/config.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, until } from "../rooms/helpers.ts";

/** ยาเล็ก 10 ขวด */
function givePotions(services: DurableServices, playerId: string): void {
  services.save.boosts.join(playerId, "gift");
  services.save.boosts.act(playerId, "gift", { action: "dailyClaim" });
  services.save.boosts.pause(playerId, "gift");
}

test("throwing away is refused while dead, loading, moving, trading or duelling; a request that already worked still answers the same", async (t) => {
  const services = memorySaves(t);
  setServices(services);
  const { playerId } = await services.save.loadOrCreatePlayer("bag-room", "B");
  givePotions(services, playerId);
  const potion = async () => (await services.save.getInventory(playerId)).find((s) => s.itemTypeId === ITEM.hpPotionS)!;
  const start = await potion();
  const player = { id: playerId, hp: 50, disconnected: false };
  const state = { busy: undefined as string | undefined, frozen: false, loading: false };
  const handlers = new Map<string, (c: never, m: unknown) => unknown>();
  attachBagRoom({ state: { players: new Map([["s", player]]) }, onMessage: (type, cb) => handlers.set(type, cb as never) }, {
    room: "test", busy: () => state.busy, frozen: () => state.frozen, loading: () => state.loading, inventory: (id) => inventorySnapshot(services, id),
  });
  const send = async (type: string, msg: unknown, sessionId = "s") => {
    const out: [string, unknown][] = [];
    await handlers.get(type)!({ sessionId, send: (k: string, p: unknown) => out.push([k, p]) } as never, msg);
    return out;
  };
  const toss = async (requestId: string, over: object = {}) => (await send(C2S.discardItem, { requestId, stackId: start.stackId, qty: 1, ...over }))[0]?.[1] as DiscardResult | undefined;

  const cases: [string, () => void, () => void][] = [
    ["dead", () => { player.hp = 0; }, () => { player.hp = 50; }],
    ["loading", () => { state.loading = true; }, () => { state.loading = false; }],
    ["transferring", () => { state.frozen = true; }, () => { state.frozen = false; }],
    ["trading", () => { state.busy = "trade"; }, () => { state.busy = undefined; }],
    ["duel", () => { state.busy = "duel"; }, () => { state.busy = undefined; }],
  ];
  for (const [reason, on, off] of cases) {
    on();
    assert.deepEqual(await toss("no-" + reason), { requestId: "no-" + reason, ok: false, reason });
    off();
  }
  assert.equal((await toss("bad", { qty: "1" }))?.reason, "bad-qty");
  assert.equal((await toss("bad", { stackId: 5 }))?.reason, "not-found");
  assert.deepEqual(await send(C2S.discardItem, { requestId: 7 }), []);
  assert.deepEqual(await send(C2S.discardItem, undefined), []);
  assert.deepEqual(await send(C2S.discardItem, { requestId: "x" }, "stranger"), []);
  assert.equal((await potion()).qty, start.qty);

  const [a, b] = await Promise.all([toss("once"), toss("once")]);
  assert.ok(a?.ok && b?.ok);
  assert.equal(a.inventory?.stacks.find((s) => s.stackId === start.stackId)?.qty, start.qty - 1);
  player.hp = 0;
  assert.equal((await toss("once"))?.ok, true);
  assert.equal((await potion()).qty, start.qty - 1);

  assert.deepEqual(((await send(C2S.bagArrange, { seq: 3, stackId: start.stackId, to: 12 }))[0]![1] as BagCellsEvent).cells[start.stackId], 12);
  for (const bad of [undefined, {}, { seq: 1 }, { seq: -1, auto: true }, { seq: 1, stackId: "a", to: -2 }, { seq: 1, stackId: "", to: 2 }]) assert.deepEqual(await send(C2S.bagArrange, bad), []);

  setServices({ ...services, bag: undefined } as ServerServices);
  assert.equal((await toss("none"))?.reason, "unavailable");
  assert.deepEqual(await send(C2S.bagArrange, { seq: 1, auto: true }), []);
  assert.equal((await inventorySnapshot({ ...services, bag: undefined } as ServerServices, playerId)).cells, undefined);
});

test("the loading screen counts as loading until the page says it has arrived", () => {
  const g = new ArrivalGuard();
  const rt = { move: { x: 0, y: 0 }, buffered: null };
  assert.equal(g.loading(rt, 0), false);
  g.start(rt, 0, 1000);
  assert.equal(g.loading(rt, 1), true);
  g.arrived(rt, 2);
  assert.equal(g.loading(rt, 3), false);
});

test("real rooms: arranged in the field, the same in town and on a second machine; discarding works in both", async (t) => {
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  try {
    givePotions(services, (await services.save.loadOrCreatePlayer("bag-real", "Real")).playerId);
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const a = await join(server, room, "bag-real", "Real");
    await until(() => a.inventories.length > 0, "bag");
    const at = (s: InventorySnapshot, id: string) => s.cells![s.stacks.findIndex((x) => x.stackId === id)];
    const potion = a.inventories.at(-1)!.stacks.find((s) => s.itemTypeId === ITEM.hpPotionS)!;
    const cells: BagCellsEvent[] = [], results: DiscardResult[] = [];
    a.sdk.onMessage(S2C.bagCells, (e: BagCellsEvent) => cells.push(e));
    a.sdk.onMessage(S2C.discardResult, (e: DiscardResult) => results.push(e));
    a.sdk.send(C2S.bagArrange, { seq: 1, stackId: potion.stackId, to: 23 });
    a.sdk.send(C2S.discardItem, { requestId: "f1", stackId: potion.stackId, qty: 1 });
    await until(() => cells.length === 1 && results.length === 1, "answers");
    assert.equal(cells[0]!.cells[potion.stackId], 23);
    assert.equal(results[0]!.ok, true);
    assert.equal(at(results[0]!.inventory!, potion.stackId), 23);
    await a.sdk.leave();
    await until(() => room.state.players.size === 0, "left the field");
    await services.save.setLastMap((await services.save.loadOrCreatePlayer("bag-real", "Real")).playerId, TOWN_MAP_ID);

    const town = await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: "bag-real", name: "Real" });
    let bag: InventorySnapshot | undefined, tossed: DiscardResult | undefined;
    town.onMessage(S2C.inventory, (e: InventorySnapshot) => { bag = e; });
    town.onMessage(S2C.discardResult, (e: DiscardResult) => { tossed = e; });
    await until(() => bag !== undefined, "town bag");
    assert.equal(at(bag!, potion.stackId), 23);
    town.send(C2S.discardItem, { requestId: "f1", stackId: potion.stackId, qty: 1 });
    await until(() => tossed !== undefined, "town answer");
    assert.equal(tossed!.ok, true, "รหัสเดิมข้ามห้อง = ผลเดิม");
    assert.equal(tossed!.inventory!.stacks.find((s) => s.stackId === potion.stackId)!.qty, potion.qty - 1);
    await town.leave();
  } finally {
    resetFieldRoomConfig();
    resetTownRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
