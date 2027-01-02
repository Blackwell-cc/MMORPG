import { WORLD_MARKET_COUNTER, WORLD_MARKET_CENTER, WORLD_MARKET_FOOTPRINT, WORLD_MARKET_NPC } from "@upclass/shared/data/world-market-site.ts";
// (G14.8) ลองโกงตลาดโลกผ่านห้องทุ่งและห้องเมืองจริง: แลกของค้าง ดวล ล้ม เปลี่ยนแมพ จอโหลด หลุดแล้วต่อใหม่ แย่งซื้อข้ามห้อง · แชมป์ ทีม H 31 ธ.ค. 2026
import assert from "node:assert/strict";
import { mock, test, type TestContext } from "node:test";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { ITEM } from "@upclass/shared/data/items.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { MARKET_DEFAULT_FILTER, type MarketResult, type MarketState } from "@upclass/shared/market.ts";
import { INTERACT, INTERACTION_STATE, type InteractionEvent, type Line } from "@upclass/shared/player-interaction.ts";
import { createServer } from "../../src/app.ts";
import { MARKET_WHY, resetMarketQuotas } from "../../src/market/market-gate.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { interactionDefaults } from "../../src/social/player-interaction.ts";
import { resetTownRoomConfig } from "../../src/town/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, sleep, until, watch, type TestPlayer } from "../rooms/helpers.ts";
import { lab, same, type Lab } from "./market-lab.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Seat { sdk: SdkRoom; id: string; states: MarketState[]; talks: InteractionEvent[]; rejected: { requestId?: string; reason: string }[] }
interface World { L: Lab; server: ColyseusTestServer; room: FieldRoom; field(key: string, coins?: number, level?: number): Promise<Seat>; town(key: string, coins?: number, level?: number): Promise<Seat> }

function listen(sdk: SdkRoom, id: string, p: TestPlayer = watch(sdk)): Seat {
  const seat: Seat = { sdk, id, states: [], talks: [], rejected: p.rejected as Seat["rejected"] };
  sdk.onMessage("marketState", (m: MarketState) => seat.states.push(m));
  sdk.onMessage(INTERACTION_STATE, (m: InteractionEvent) => seat.talks.push(m));
  return seat;
}

/** กุญแจผู้เล่นต้องยาวพอ ห้องจึงรับ */
const keyOf = (name: string) => `market-${name}`;
/** นาฬิกาของหน้าแลก: ข้ามช่วงห้ามชวนซ้ำ 5 วินาทีระหว่างรอบ */
let skew = 0;
const nextTrade = () => { skew += 40_000; };

async function world(t: TestContext, run: (w: World) => Promise<void>): Promise<void> {
  const L = lab(t);
  setServices(L.s);
  const clock = interactionDefaults.now;
  interactionDefaults.now = () => Date.now() + skew;
  const server = await bootFreePort(createServer(L.s));
  try {
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const ready = async (name: string, coins: number, level: number) => {
      const id = await L.player(keyOf(name), name, coins);
      L.db.prepare("UPDATE players SET level=? WHERE player_id=?").run(level, id);
      return id;
    };
    await run({
      L, server, room,
      async field(key, coins = 1000, level = 30) {
        const id = await ready(key, coins, level), p = await join(server, room, keyOf(key), key);
        return listen(p.sdk, id, p);
      },
      async town(key, coins = 1000, level = 30) {
        const id = await ready(key, coins, level);
        await L.s.save.setLastMap(id, TOWN_MAP_ID, WORLD_MARKET_COUNTER);
        return listen(await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: keyOf(key), name: key }), id);
      },
    });
  } finally {
    mock.restoreAll();
    interactionDefaults.now = clock;
    resetFieldRoomConfig();
    resetTownRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
}

let seq = 0;
const send = (p: Seat, raw: Record<string, unknown>) => {
  const requestId = String(raw.requestId ?? `room-${++seq}`);
  p.sdk.send("marketAction", { filter: MARKET_DEFAULT_FILTER, ...raw, requestId });
  return requestId;
};
const answer = async (p: Seat, requestId: string, nth = 1): Promise<MarketState> => {
  const mine = () => p.states.filter((s) => s.result?.requestId === requestId);
  await until(() => mine().length >= nth, `คำตอบ ${requestId}`);
  return mine()[nth - 1]!;
};
/** ทีละคำขอ เริ่มโควตาใหม่ทุกครั้ง (ข้อที่ลองความถี่ใช้ send ตรง ๆ) */
const ask = async (p: Seat, raw: Record<string, unknown>): Promise<MarketState> => {
  resetMarketQuotas();
  const id = String(raw.requestId ?? `room-${++seq}`), had = p.states.filter((s) => s.result?.requestId === id).length;
  send(p, { ...raw, requestId: id });
  return answer(p, id, had + 1);
};
const status = async (p: Seat, raw: Record<string, unknown>): Promise<MarketResult> => (await ask(p, raw)).result!.status;
const views = (p: Seat) => p.talks.filter((e) => e.phase !== "notice");
const last = (p: Seat) => views(p).at(-1) as any;
const told = (p: Seat) => p.talks.filter((e) => e.phase === "notice").map((e) => (e as { text: string }).text);
const talk = async (p: Seat, msg: object, check: () => boolean, label: string) => { p.sdk.send(INTERACT, msg); await until(check, label); };

/** เปิดหน้าแลกของระหว่าง a กับ b แล้วทั้งสองฝั่งวางของ */
async function trade(a: Seat, b: Seat, left: Line[], right: Line[], coins: [number, number] = [0, 0]) {
  await talk(a, { action: "invite", kind: "trade", targetId: b.id }, () => last(b)?.phase === "invite", "คำเชิญ");
  await talk(b, { action: "accept", id: last(b).id }, () => last(a)?.phase === "trade" && last(b)?.phase === "trade", "เปิดหน้าแลก");
  const offer = async (p: Seat, lines: Line[], money: number) => {
    const rev = last(p).revision;
    await talk(p, { action: "offer", id: last(p).id, lines, coins: money, revision: rev }, () => last(a).revision === rev + 1 && last(b).revision === rev + 1, "วางของ");
  };
  await offer(a, left, coins[0]);
  await offer(b, right, coins[1]);
  const confirm = (p: Seat) => p.sdk.send(INTERACT, { action: "confirm", id: last(p).id, tradeVersion: 2, revision: last(p).revision });
  return {
    confirm,
    async both(): Promise<string> {
      confirm(a);
      confirm(b);
      await until(() => last(a)?.phase === "end" && last(b)?.phase === "end", "จบการแลก");
      return last(a).text;
    },
  };
}
const REFUSED = /ไม่ได้แลก/;

// ด่านหน้าห้ามใช้ตลาดระหว่างแลก (ข้อ 2b) · ข้อนี้สั่งบัญชีตลาดตรง ๆ: ถ้าด่านหน้าพลาด ชั้นบันทึกยังกันได้เอง
test("2a. even without the gate, listing, selling, taking back or spending what is on the table of a direct trade fails the trade whole or moves the real goods once", async (t) => {
  await world(t, async ({ L, field }) => {
    const a = await field("trade-a"), b = await field("trade-b"), c = await field("trade-c", 5000);
    const quality = { version: 1, instanceId: "traded-sword", grade: "rare", options: [{ id: "hp", value: 6 }, { id: "crit", value: 40 }] };
    const sword = L.put(a.id, ITEM.travelerSword, 1, { quality, forge: 7 }), potions = L.put(a.id, ITEM.hpPotionM, 10);
    const line = { itemTypeId: ITEM.travelerSword, qty: 1, stackId: sword };
    const items = L.items(), money = L.money();
    const direct = (p: Seat, raw: Record<string, unknown>) => L.act(p.id, { ...raw, requestId: `direct-${++seq}` }).result!.status;
    const owners = () => L.db.prepare("SELECT player_id FROM item_stacks WHERE stack_id=?").all(sword).map((r) => r.player_id);

    // ก. ลงขายดาบที่วางอยู่ แล้วทั้งคู่กดตกลง
    let deal = await trade(a, b, [line], [], [0, 500]);
    assert.equal(direct(a, { action: "sell", stackId: sword, qty: 1, unitPrice: 900 }), "listed");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([owners(), L.coins(a.id), L.coins(b.id), same(items, L.items()), L.money()], [[], 1000, 1000, [], money]);

    // ข. ยกเลิกรับคืน แล้ววางใหม่ มีคนที่สามซื้อไปจากตลาดระหว่างที่หน้าแลกยังเปิด
    let own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(direct(a, { action: "cancel", id: own.id }), "cancelled");
    nextTrade();
    deal = await trade(a, b, [line], [], [0, 500]);
    assert.equal(direct(a, { action: "sell", stackId: sword, qty: 1, unitPrice: 900 }), "listed");
    own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(direct(c, { action: "buy", id: own.id, qty: 1, unitPrice: 900 }), "bought");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([owners(), L.coins(a.id), L.coins(b.id), L.coins(c.id)], [[c.id], 1000, 1000, 4100]);
    assert.deepEqual([same(items, L.items()), L.money()], [[], money - 45]);

    // ค. วางยา 10 ขวด ลงขาย 4 → แลก 10 ไม่ได้ · ยกเลิกคืนก่อนกดตกลง → แลกได้ครั้งเดียว
    nextTrade();
    const jars = { itemTypeId: ITEM.hpPotionM, qty: 10 };
    deal = await trade(a, b, [jars], [], [0, 100]);
    assert.equal(direct(a, { action: "sell", stackId: potions, qty: 4, unitPrice: 5 }), "listed");
    assert.match(await deal.both(), REFUSED);
    nextTrade();
    deal = await trade(a, b, [{ ...jars, qty: 6 }], [], [0, 100]);
    own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(direct(a, { action: "cancel", id: own.id }), "cancelled");
    assert.equal(await deal.both(), "แลกเปลี่ยนสำเร็จ");
    assert.deepEqual([L.bag(a.id).map((s) => s.qty), L.bag(b.id).map((s) => s.qty), L.coins(a.id), L.coins(b.id)], [[4], [6], 1100, 900]);

    // ง. ฝั่งที่วางเงินเอาเงินไปซื้อของในตลาดก่อนกดตกลง
    const herb = L.put(c.id, ITEM.slimeJelly, 1);
    assert.equal(direct(c, { action: "sell", stackId: herb, qty: 1, unitPrice: 850 }), "listed");
    nextTrade();
    deal = await trade(a, b, [{ ...jars, qty: 4 }], [], [0, 800]);
    own = L.s.market.act(c.id, { action: "list" })!.own[0]!;
    assert.equal(direct(b, { action: "buy", id: own.id, qty: 1, unitPrice: 850 }), "bought");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([L.coins(a.id), L.coins(b.id), L.bag(a.id)[0]!.qty], [1100, 50, 4]);
    assert.deepEqual(L.twins(), []);
  });
});

test("2b. while a direct trade is open the market only shows, whichever message comes first, and the trade still goes through once", async (t) => {
  await world(t, async ({ L, field }) => {
    const a = await field("race-a"), b = await field("race-b");
    const lot = L.act(b.id, { action: "sell", requestId: "lot", stackId: L.put(b.id, ITEM.hpPotionM, 5), qty: 5, unitPrice: 1 }).own[0]!.id;
    for (let i = 0; i < 9; i++) {
      nextTrade();
      resetMarketQuotas();
      const stackId = L.put(a.id, ITEM.travelerSword, 1), items = L.items(), money = L.money();
      const deal = await trade(a, b, [{ itemTypeId: ITEM.travelerSword, qty: 1, stackId }], [], [0, 10]);
      if (i === 0) {
        assert.equal(await status(a, { action: "buy", id: lot, qty: 1, unitPrice: 1 }), "unavailable");
        assert.equal(await status(b, { action: "cancel", id: lot }), "unavailable");
        assert.deepEqual([told(a), told(b)], [[MARKET_WHY.trading], [MARKET_WHY.trading]]);
        const n = a.states.length;
        a.sdk.send("marketAction", { action: "list", filter: MARKET_DEFAULT_FILTER });
        await until(() => a.states.length > n, "ดูรายการได้ระหว่างแลก");
        assert.equal(a.states.at(-1)!.total, 1);
        resetMarketQuotas();
      }
      const sell = () => send(a, { action: "sell", stackId, qty: 1, unitPrice: 5, requestId: `race-${i}` });
      if (i % 3 === 0) sell();
      if (i % 3 === 2) { deal.confirm(b); await until(() => last(a).confirmed?.[1] === true, "b ตกลงก่อน"); }
      deal.confirm(a);
      if (i % 3 !== 0) sell(); // ข้อความติดกันบนสายเดียว
      if (i % 3 !== 2) deal.confirm(b);
      const got = (await answer(a, `race-${i}`)).result!.status;
      await until(() => last(a)?.phase === "end" && last(b)?.phase === "end", "จบการแลก");
      assert.ok(got === "unavailable" || got === "invalid-item", `รอบ ${i}: ${got}`);
      assert.equal(last(a).text, "แลกเปลี่ยนสำเร็จ");
      assert.deepEqual([same(items, L.items()), L.money(), L.twins()], [[], money, []]);
      assert.equal(L.bag(b.id).filter((x) => x.stackId === stackId).length, 1);
    }
  });
});

test("2c. fallen, changing map or disconnected: nothing can be listed, bought or taken back, in the field and in town", async (t) => {
  await world(t, async ({ L, room, field, town, server }) => {
    const seller = await L.player("shop-owner");
    const lot = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 1 }).own[0]!.id;
    for (const where of ["field", "town"] as const) {
      const p = await (where === "field" ? field : town)(`stuck-${where}`), stackId = L.put(p.id, ITEM.hpPotionM, 5);
      const place = (where === "field" ? room : server.getRoomById(p.sdk.roomId)) as any;
      if(where==="field")assert.equal(L.act(p.id,{requestId:"seed-list",action:"sell",stackId,qty:1,unitPrice:5}).result!.status,"listed");
      else assert.equal(await status(p, { action: "sell", stackId, qty: 1, unitPrice: 5 }), "listed");
      const own = L.s.market.act(p.id, { action: "list" })!.own[0]!, before = [L.items(), L.money()] as const;
      const refused = async (why: string) => {
        for (const raw of [{ action: "sell", stackId, qty: 1, unitPrice: 5 }, { action: "buy", id: lot, qty: 1, unitPrice: 1 }, { action: "cancel", id: own.id }]) assert.equal(await status(p, raw), "unavailable", `${where} ${why} ${raw.action}`);
        assert.deepEqual([same(before[0], L.items()), L.money()], [[], before[1]]);
      };
      const frozen = mock.method(place.exits, "isFrozen", () => true);
      await refused("กำลังเปลี่ยนแมพ");
      frozen.mock.restore();
      const rt = place.runtimes.get(p.sdk.sessionId), hp = rt.state.hp;
      rt.state.hp = 0;
      await refused("ล้มอยู่");
      rt.state.hp = hp;
      rt.state.disconnected = true;
      const n = p.states.length;
      send(p, { action: "buy", id: lot, qty: 1, unitPrice: 1 });
      await sleep(80);
      assert.equal(p.states.length, n, "หลุดอยู่ = ไม่ตอบ");
      rt.state.disconnected = false;
      assert.deepEqual([same(before[0], L.items()), L.money()], [[], before[1]]);
      assert.equal(await status(p, { action: "buy", id: lot, qty: 1, unitPrice: 1 }), where==="town"?"bought":"unavailable");
    }
  });
});

test("2d. during a duel and behind the loading screen nothing can be listed, bought or taken back, looking still works, and the player is told why", async (t) => {
  await world(t, async ({ L, room, field }) => {
    const a = await field("duel-a"), b = await field("duel-b"), stackId = L.put(a.id, ITEM.hpPotionM, 9);
    assert.equal(L.act(a.id,{requestId:"seed-duel-list",action:"sell",stackId,qty:3,unitPrice:7}).result!.status,"listed");
    const id = L.s.market.act(a.id, { action: "list" })!.own[0]!.id;
    const refused = async (why: string, left: number) => {
      const before = [L.items(), L.money()] as const;
      const from = [told(a).length, told(b).length];
      assert.equal(await status(a, { action: "sell", stackId, qty: 1, unitPrice: 7 }), "unavailable");
      assert.equal(await status(a, { action: "cancel", id }), "unavailable");
      const seen = await ask(b, { action: "buy", id, qty: 1, unitPrice: 7 });
      assert.deepEqual([seen.result!.status, seen.total, seen.listings[0]!.qty], ["unavailable", 1, left]);
      await until(() => told(b).length > from[1]!, "บอกเหตุผล");
      assert.deepEqual([told(a).slice(from[0]), told(b).slice(from[1])], [[why, why], [why]]);
      assert.deepEqual([same(before[0], L.items()), L.money()], [[], before[1]]);
    };
    const loading = mock.method((room as any).arrival, "loading", () => true);
    await refused(MARKET_WHY.loading, 3);
    loading.mock.restore();
    await talk(a, { action: "invite", kind: "duel", targetId: b.id }, () => last(b)?.phase === "invite", "คำเชิญ");
    assert.equal(await status(b, { action: "buy", id, qty: 1, unitPrice: 7 }), "unavailable", "ตลาดเปิดได้เฉพาะศาลา");
    await talk(b, { action: "accept", id: last(b).id }, () => last(a)?.phase === "duel", "เริ่มดวล");
    await refused(MARKET_WHY.duel, 3);
  });
});

test("2e. listing needs Lv 30, at the pavilion; buying and taking back do not", async (t) => {
  await world(t, async ({ L, room, field, town, server }) => {
    const owner = await L.player("shop-owner");
    const lot = L.act(owner, { action: "sell", requestId: "lot", stackId: L.put(owner, ITEM.hpPotionM, 50), qty: 50, unitPrice: 1 }).own[0]!.id;
    for (const where of ["town"] as const) {
      const p = await town(`young-${where}`, 1000, 29), stackId = L.put(p.id, ITEM.hpPotionM, 5);
      const sell = { action: "sell", stackId, qty: 2, unitPrice: 5 };
      const before = L.items();
      assert.equal(await status(p, sell), "unavailable", where);
      await until(() => told(p).length === 1, "บอกเหตุผล");
      assert.deepEqual([told(p), same(before, L.items())], [["ลงขายได้ตั้งแต่ Lv 30 ขึ้นไป"], []]);
      assert.equal(await status(p, { action: "buy", id: lot, qty: 1, unitPrice: 1 }), "bought");
      const place = server.getRoomById(p.sdk.roomId) as any, state = place.runtimes.get(p.sdk.sessionId).state;
      state.level = 30;
      assert.equal(await status(p, sell), "listed", where);
      state.level = 29;
      assert.equal(await status(p, { action: "cancel", id: L.s.market.act(p.id, { action: "list" })!.own[0]!.id }), "cancelled");
      assert.equal(told(p).length, 1);
    }
    const first = await town("young-one", 1000, 1);
    assert.equal(await status(first, { action: "buy", id: lot, qty: 1, unitPrice: 1 }), "bought");
  });
});

test("3a. the same request sent again, after a reconnect, from a second page and after leaving and returning to the pavilion, is done once", async (t) => {
  await world(t, async ({ L, room, server, town }) => {
    const seller = await L.player("shop-owner"), b = await town("again-b");
    const marketRoom=server.getRoomById(b.sdk.roomId)!;
    const lot = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 10 }).own[0]!.id;
    const buy = { action: "buy", id: lot, qty: 3, unitPrice: 10, requestId: "again-1" };
    for (let i = 0; i < 5; i++) assert.equal(await status(b, buy), "bought");
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [970, 3]);

    // หลุดทันทีหลังส่ง ยังไม่ได้คำตอบ แล้วต่อที่นั่งเดิมส่งซ้ำ
    const lost = { ...buy, requestId: "again-2" }, token = b.sdk.reconnectionToken;
    (b.sdk as any).reconnection.enabled = false;
    resetMarketQuotas();
    send(b, lost);
    await b.sdk.leave(false);
    await until(() => (marketRoom as any).runtimes.get(b.sdk.sessionId)?.state.disconnected === true, "หลุด");
    const back = listen(await server.sdk.reconnect(token), b.id);
    await until(() => (marketRoom as any).runtimes.get(back.sdk.sessionId)?.state.disconnected === false, "ต่อใหม่");
    assert.equal(await status(back, lost), "bought");
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [940, 6]);

    // เปิดหน้าที่สอง: หน้าเก่าสั่งต่อไม่ได้ หน้าใหม่ส่งซ้ำได้ผลเดิม
    const second = await server.sdk.joinOrCreate(ROOM_TOWN,{playerKey:keyOf("again-b"),name:"again-b"}), page2 = listen(second,b.id);
    try { send(back, { ...buy, requestId: "old-page" }); } catch { /* หน้าเก่าปิดแล้ว */ }
    assert.equal(await status(page2, lost), "bought");
    await sleep(80);
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [940, 6]);

    // เข้าเมืองแล้วส่งซ้ำ: เล่มบันทึกเดียวกันทุกห้อง
    await second.leave();
    await L.s.save.setLastMap(b.id, "meadow-01");
    const out = await join(server,room,keyOf("again-b"),"again-b");
    const outside=listen(out.sdk,b.id,out);
    assert.equal(await status(outside,lost),"unavailable");
    await outside.sdk.leave();
    await until(()=>room.state.players.size===0,"ออกจากทุ่ง");
    await L.s.save.setLastMap(b.id,TOWN_MAP_ID,WORLD_MARKET_COUNTER);
    const inTown = listen(await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: keyOf("again-b"), name: "again-b" }), b.id);
    assert.equal(await status(inTown, lost), "bought");
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty, L.money()], [940, 6, 1000 - 3]); // (G14.17) ภาษี 5% ของ 60 ทั้งรายการ ไม่ปัดทิ้งทีละครั้ง
  });
});

test("3b. two players at the town pavilion press buy on the last piece together, 20 times: always exactly one buyer", async (t) => {
  await world(t, async ({ L, town }) => {
    const seller = await L.player("shop-owner"), a = await town("last-a", 5000), b = await town("last-b", 5000);
    const won = { a: 0, b: 0 };
    for (let i = 0; i < 20; i++) {
      const id = L.act(seller, { action: "sell", requestId: `lot-${i}`, stackId: L.put(seller, ITEM.travelerSword, 1), qty: 1, unitPrice: 100 }).own[0]!.id;
      resetMarketQuotas();
      const money = L.money(), first = i % 2 ? [a, b] : [b, a];
      const ids = first.map((p) => send(p, { action: "buy", id, qty: 1, unitPrice: 100 }));
      const got = await Promise.all(first.map((p, k) => answer(p, ids[k]!).then((s) => s.result!.status)));
      assert.deepEqual([...got].sort(), ["bought", "not-found"]);
      won[first[got.indexOf("bought")] === a ? "a" : "b"]++;
      assert.equal(L.money(), money - 5);
    }
    assert.deepEqual([L.bag(a.id).length, L.bag(b.id).length, L.coins(a.id), L.coins(b.id)], [won.a, won.b, 5000 - won.a * 100, 5000 - won.b * 100]);
    assert.equal(L.s.mailbox.summary(seller).pending, 20);
    t.diagnostic(`ทุ่งได้ ${won.a} เมืองได้ ${won.b}`);
  });
});

test("4d. odd numbers sent through a real connection: refused, the room keeps running", async (t) => {
  await world(t, async ({ L, town }) => {
    const seller = await L.player("shop-owner"), p = await town("odd-a"), stackId = L.put(p.id, ITEM.hpPotionM, 5);
    const id = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 10 }).own[0]!.id;
    const before = [L.items(), L.money()] as const;
    for (const v of [NaN, Infinity, -1, 0, 0.5, 2 ** 53, "1", null, [1], 1n]) {
      for (const raw of [{ action: "sell", stackId, qty: 1, unitPrice: v }, { action: "sell", stackId, qty: v, unitPrice: 5 }, { action: "buy", id, qty: v, unitPrice: 10 }]) {
        assert.ok(["invalid-price", "invalid-item", "stale"].includes(await status(p, raw)), `${String(v)} ${raw.action}`);
      }
    }
    for (const junk of [undefined, null, 5, "x", [], {}, { action: "buy" }]) p.sdk.send("marketAction", junk as any);
    assert.deepEqual([same(before[0], L.items()), L.money()], [[], before[1]]);
    assert.equal(await status(p, { action: "buy", id, qty: 1, unitPrice: 10 }), "bought");
  });
});

/** นับครั้งที่ห้องเปิดบัญชีตลาดจริง */
const counted = (L: Lab) => { const act = mock.method(L.s.market, "act"); return () => act.mock.callCount(); };
const look = (p: Seat, filter: object) => p.sdk.send("marketAction", { action: "list", filter: { ...MARKET_DEFAULT_FILTER, ...filter } });

test("6c. 900 requests at once: a handful reach the save, the last page asked for still arrives, and the room keeps running", async (t) => {
  await world(t, async ({ L, town }) => {
    const seller = await L.player("shop-owner"), p = await town("flood-a"), stackId = L.put(p.id, ITEM.slimeJelly, 9);
    for (let i = 0; i < 5; i++) L.act(seller, { action: "sell", requestId: `l${i}`, stackId: L.put(seller, ITEM.hpPotionM, 1), qty: 1, unitPrice: 1 });
    look(p, {query:"ready-flood"});
    await until(()=>p.states.at(-1)?.filter.query==="ready-flood","รอ marketState แรกจากเมือง");
    resetMarketQuotas();
    const calls = counted(L), from = performance.now(), n = p.states.length;
    for (let i = 1; i <= 900; i++) look(p, { minLevel: i });
    await until(() => p.states.at(-1)?.filter.minLevel === 900, "ได้หน้าสุดท้ายที่ขอ");
    const took = performance.now() - from;
    assert.ok(calls() <= 6 && p.states.length - n === calls(), `อ่านบัญชี ${calls()} ครั้ง ตอบ ${p.states.length - n}`);
    assert.ok(took < 1500, `${Math.round(took)} ms`);

    // ทำรายการรัว: ผ่านสองครั้ง ที่เหลือไม่แตะบัญชี รหัสล่าสุดได้คำตอบเดียว บอกให้ลองอีกครั้ง
    resetMarketQuotas();
    const was = calls(), rows = () => Number(L.db.prepare("SELECT count(*) n FROM market_listings").get()!.n), had = rows();
    for (let i = 0; i < 100; i++) send(p, { action: "sell", stackId, qty: 1, unitPrice: 3, requestId: `spam-${i}` });
    assert.equal((await answer(p, "spam-99")).result!.status, "unavailable");
    await until(() => told(p).length === 1, "บอกเหตุผล");
    assert.deepEqual([rows() - had, calls() - was, told(p)], [2, 3, [MARKET_WHY.fast]]);
    assert.equal(p.states.filter((x) => x.result?.requestId.startsWith("spam-")).length, 3);
    t.diagnostic(`900 ครั้งรวด: อ่านบัญชี ${was} ครั้ง หน้าสุดท้ายมาใน ${Math.round(took)} ms`);
  });
});

test("6d. turning pages and searching at human speed is answered at once; faster clicks wait about a quarter of a second", async (t) => {
  await world(t, async ({ field }) => {
    const p = await field("quick-a"), waits: number[] = [];
    resetMarketQuotas();
    for (let i = 1; i <= 12; i++) {
      const from = performance.now();
      look(p, { minLevel: i });
      await until(() => p.states.at(-1)?.filter.minLevel === i, `หน้า ${i}`);
      waits.push(Math.round(performance.now() - from));
    }
    assert.ok(Math.max(...waits.slice(0, 4)) < 150 && Math.max(...waits) < 450, waits.join(" "));
    t.diagnostic(`กดต่อทันทีที่ได้คำตอบ 12 ครั้ง: ${waits.join(" ")} ms`);
  });
});

test("6e. a reconnect, a second page and leaving and returning share one allowance", async (t) => {
  await world(t, async ({ L, server, town }) => {
    const seller = await L.player("shop-owner"), b = await town("quota-b");
    const marketRoom=server.getRoomById(b.sdk.roomId)!;
    const lot = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 1 }).own[0]!.id;
    const buy = (requestId: string) => ({ action: "buy", id: lot, qty: 1, unitPrice: 1, requestId });
    // หยุดนาฬิกาของโควตา: ถังไม่เติม จึงเห็นว่าที่นั่งใหม่ไม่ได้โควตาใหม่ ไม่ว่าเครื่องช้าแค่ไหน
    resetMarketQuotas();
    const real = performance.now.bind(performance), stopped = real();
    const clock = mock.method(performance, "now", () => stopped);
    send(b, buy("q1"));
    send(b, buy("q2"));
    await answer(b, "q2");
    const token = b.sdk.reconnectionToken;
    (b.sdk as any).reconnection.enabled = false;
    await b.sdk.leave(false);
    await until(() => (marketRoom as any).runtimes.get(b.sdk.sessionId)?.state.disconnected === true, "หลุด");
    const back = listen(await server.sdk.reconnect(token), b.id);
    await until(() => (marketRoom as any).runtimes.get(back.sdk.sessionId)?.state.disconnected === false, "ต่อใหม่");
    send(back, buy("q3"));
    const second = await server.sdk.joinOrCreate(ROOM_TOWN,{playerKey:keyOf("quota-b"),name:"quota-b"}), page2 = listen(second,b.id);
    send(page2, buy("q4"));
    await sleep(60);
    await second.leave();
    await L.s.save.setLastMap(b.id, TOWN_MAP_ID,WORLD_MARKET_COUNTER);
    const inTown = listen(await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: keyOf("quota-b"), name: "quota-b" }), b.id);
    send(inTown, buy("q5"));
    await sleep(60);
    assert.equal(L.coins(b.id), 998, "ซื้อได้แค่สองครั้งแรก");
    clock.mock.restore();
    assert.equal((await answer(inTown, "q5")).result!.status, "unavailable");
    assert.equal(L.coins(b.id), 998);
    await sleep(600);
    send(inTown, buy("q6"));
    assert.equal((await answer(inTown, "q6")).result!.status, "bought");
  });
});

test("G14.15 field and distant town can browse but cannot trade or talk to shop; six simultaneous pavilion visitors can buy",async t=>{
 await world(t,async({L,field,town,server})=>{
   const seller=await town("plaza-seller"),item=L.put(seller.id,ITEM.hpPotionM,9);
   const sold=await ask(seller,{action:"sell",stackId:item,qty:9,unitPrice:10});
   assert.equal(sold.result!.status,"listed");
   const lot=sold.own[0]!.id;
   const distant=await town("plaza-distant"),far=await field("plaza-field");
   const position=(p:Seat,x:number,y:number)=>{const state=(server.getRoomById(p.sdk.roomId) as any).runtimes.get(p.sdk.sessionId).state;state.x=x;state.y=y;};
   position(distant,3840,1260);
   for (const visitor of [distant,far]) {
     const before = visitor.states.length;
     visitor.sdk.send("marketAction",{action:"list",filter:MARKET_DEFAULT_FILTER});
     await until(()=>visitor.states.length>before && visitor.states.at(-1)!.listings.some(item=>item.id===lot),"remote browse" );
   }
   const failed=(p:Seat)=>status(p,{action:"buy",id:lot,qty:1,unitPrice:10});
   assert.equal(await failed(distant),"unavailable");assert.equal(await failed(far),"unavailable");
   distant.sdk.send("interact",{requestId:"distant-shop",targetId:WORLD_MARKET_NPC});
   await until(()=>distant.rejected.some(e=>e.requestId==="distant-shop"&&e.reason==="too-far"),"far interaction refused");
   const visitors=await Promise.all(Array.from({length:6},(_,i)=>town("visitor-"+i)));
   for(const [i,p] of visitors.entries()){
     const a=i*Math.PI/3;
     position(p,WORLD_MARKET_CENTER.x+Math.cos(a)*(WORLD_MARKET_FOOTPRINT.w/2+75),WORLD_MARKET_CENTER.y+Math.sin(a)*(WORLD_MARKET_FOOTPRINT.h/2+75));
     const opened: any[]=[];p.sdk.onMessage("interaction",e=>opened.push(e));
     p.sdk.send("interact",{requestId:"near-shop-"+i,targetId:WORLD_MARKET_NPC});
     await until(()=>opened.some(e=>e.market===true),"shop opened");
   }
   const results=await Promise.all(visitors.map(p=>status(p,{action:"buy",id:lot,qty:1,unitPrice:10})));
   assert.deepEqual(results,Array(6).fill("bought"));
   position(visitors[0]!,3840,1260);
   assert.equal(await failed(visitors[0]!),"unavailable");
   assert.equal(L.s.market.act(seller.id,{action:"list"})!.own[0]!.qty,3);
 });
});
