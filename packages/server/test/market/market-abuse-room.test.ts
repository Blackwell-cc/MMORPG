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
interface World { L: Lab; server: ColyseusTestServer; room: FieldRoom; field(key: string, coins?: number): Promise<Seat>; town(key: string, coins?: number): Promise<Seat> }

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
    const ready = async (name: string, coins: number) => {
      const id = await L.player(keyOf(name), name, coins);
      L.db.prepare("UPDATE players SET level=30 WHERE player_id=?").run(id);
      return id;
    };
    await run({
      L, server, room,
      async field(key, coins = 1000) {
        const id = await ready(key, coins), p = await join(server, room, keyOf(key), key);
        return listen(p.sdk, id, p);
      },
      async town(key, coins = 1000) {
        const id = await ready(key, coins);
        await L.s.save.setLastMap(id, TOWN_MAP_ID);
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
const ask = async (p: Seat, raw: Record<string, unknown>): Promise<MarketState> => {
  const id = String(raw.requestId ?? `room-${++seq}`), had = p.states.filter((s) => s.result?.requestId === id).length;
  send(p, { ...raw, requestId: id });
  return answer(p, id, had + 1);
};
const status = async (p: Seat, raw: Record<string, unknown>): Promise<MarketResult> => (await ask(p, raw)).result!.status;
const last = (p: Seat) => p.talks.at(-1) as any;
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

test("2a. listing, selling, taking back or spending what is on the table of a direct trade: the trade fails whole or moves the real goods once", async (t) => {
  await world(t, async ({ L, field }) => {
    const a = await field("trade-a"), b = await field("trade-b"), c = await field("trade-c", 5000);
    const quality = { version: 1, instanceId: "traded-sword", grade: "rare", options: [{ id: "hp", value: 6 }, { id: "crit", value: 40 }] };
    const sword = L.put(a.id, ITEM.travelerSword, 1, { quality, forge: 7 }), potions = L.put(a.id, ITEM.hpPotionM, 10);
    const line = { itemTypeId: ITEM.travelerSword, qty: 1, stackId: sword };
    const items = L.items(), money = L.money();
    const owners = () => L.db.prepare("SELECT player_id FROM item_stacks WHERE stack_id=?").all(sword).map((r) => r.player_id);

    // ก. ลงขายดาบที่วางอยู่ แล้วทั้งคู่กดตกลง
    let deal = await trade(a, b, [line], [], [0, 500]);
    assert.equal(await status(a, { action: "sell", stackId: sword, qty: 1, unitPrice: 900 }), "listed");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([owners(), L.coins(a.id), L.coins(b.id), same(items, L.items()), L.money()], [[], 1000, 1000, [], money]);

    // ข. ยกเลิกรับคืน แล้ววางใหม่ มีคนที่สามซื้อไปจากตลาดระหว่างที่หน้าแลกยังเปิด
    let own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(await status(a, { action: "cancel", id: own.id }), "cancelled");
    nextTrade();
    deal = await trade(a, b, [line], [], [0, 500]);
    assert.equal(await status(a, { action: "sell", stackId: sword, qty: 1, unitPrice: 900 }), "listed");
    own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(await status(c, { action: "buy", id: own.id, qty: 1, unitPrice: 900 }), "bought");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([owners(), L.coins(a.id), L.coins(b.id), L.coins(c.id)], [[c.id], 1000, 1000, 4100]);
    assert.deepEqual([same(items, L.items()), L.money()], [[], money - 45]);

    // ค. วางยา 10 ขวด ลงขาย 4 → แลก 10 ไม่ได้ · ยกเลิกคืนก่อนกดตกลง → แลกได้ครั้งเดียว
    nextTrade();
    const jars = { itemTypeId: ITEM.hpPotionM, qty: 10 };
    deal = await trade(a, b, [jars], [], [0, 100]);
    assert.equal(await status(a, { action: "sell", stackId: potions, qty: 4, unitPrice: 5 }), "listed");
    assert.match(await deal.both(), REFUSED);
    nextTrade();
    deal = await trade(a, b, [{ ...jars, qty: 6 }], [], [0, 100]);
    own = L.s.market.act(a.id, { action: "list" })!.own[0]!;
    assert.equal(await status(a, { action: "cancel", id: own.id }), "cancelled");
    assert.equal(await deal.both(), "แลกเปลี่ยนสำเร็จ");
    assert.deepEqual([L.bag(a.id).map((s) => s.qty), L.bag(b.id).map((s) => s.qty), L.coins(a.id), L.coins(b.id)], [[4], [6], 1100, 900]);

    // ง. ฝั่งที่วางเงินเอาเงินไปซื้อของในตลาดก่อนกดตกลง
    const herb = L.put(c.id, ITEM.slimeJelly, 1);
    assert.equal(await status(c, { action: "sell", stackId: herb, qty: 1, unitPrice: 850 }), "listed");
    nextTrade();
    deal = await trade(a, b, [{ ...jars, qty: 4 }], [], [0, 800]);
    own = L.s.market.act(c.id, { action: "list" })!.own[0]!;
    assert.equal(await status(b, { action: "buy", id: own.id, qty: 1, unitPrice: 850 }), "bought");
    assert.match(await deal.both(), REFUSED);
    assert.deepEqual([L.coins(a.id), L.coins(b.id), L.bag(a.id)[0]!.qty], [1100, 50, 4]);
    assert.deepEqual(L.twins(), []);
  });
});

test("2b. confirming a trade and listing the same goods in the same instant, 12 rounds: one of them wins, never both", async (t) => {
  await world(t, async ({ L, field }) => {
    const a = await field("race-a"), b = await field("race-b"), won = { market: 0, trade: 0 };
    for (let i = 0; i < 12; i++) {
      nextTrade();
      const stackId = L.put(a.id, ITEM.travelerSword, 1), items = L.items(), money = L.money();
      const deal = await trade(a, b, [{ itemTypeId: ITEM.travelerSword, qty: 1, stackId }], [], [0, 10]);
      const sell = () => send(a, { action: "sell", stackId, qty: 1, unitPrice: 5, requestId: `race-${i}` });
      if (i % 3 === 0) sell();
      if (i % 3 === 2) { deal.confirm(b); await until(() => last(a).confirmed?.[1] === true, "b ตกลงก่อน"); }
      deal.confirm(a);
      if (i % 3 !== 0) sell(); // ข้อความติดกันบนสายเดียว
      if (i % 3 !== 2) deal.confirm(b);
      const listed = (await answer(a, `race-${i}`)).result!.status === "listed";
      await until(() => last(a)?.phase === "end" && last(b)?.phase === "end", "จบการแลก");
      const traded = last(a).text === "แลกเปลี่ยนสำเร็จ";
      assert.ok(listed !== traded, `รอบ ${i}: listed=${listed} traded=${traded}`);
      won[listed ? "market" : "trade"]++;
      assert.deepEqual([same(items, L.items()), L.money(), L.twins()], [[], money, []]);
      if (listed) assert.equal(await status(a, { action: "cancel", id: L.s.market.act(a.id, { action: "list" })!.own[0]!.id }), "cancelled");
      assert.equal(L.bag(traded ? b.id : a.id).filter((x) => x.stackId === stackId).length, 1);
    }
    assert.ok(won.market > 0 && won.trade > 0, JSON.stringify(won));
    t.diagnostic(`ตลาดได้ก่อน ${won.market} รอบ แลกได้ก่อน ${won.trade} รอบ`);
  });
});

test("2c. fallen, changing map or disconnected: nothing can be listed, bought or taken back, in the field and in town", async (t) => {
  await world(t, async ({ L, room, field, town, server }) => {
    const seller = await L.player("shop-owner");
    const lot = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 1 }).own[0]!.id;
    for (const where of ["field", "town"] as const) {
      const p = await (where === "field" ? field : town)(`stuck-${where}`), stackId = L.put(p.id, ITEM.hpPotionM, 5);
      const place = (where === "field" ? room : server.getRoomById(p.sdk.roomId)) as any;
      assert.equal(await status(p, { action: "sell", stackId, qty: 1, unitPrice: 5 }), "listed");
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
      assert.equal(await status(p, { action: "buy", id: lot, qty: 1, unitPrice: 1 }), "bought");
    }
  });
});

// ทิ้งของถูกห้ามตอนดวลและตอนจอโหลด แต่ตลาดไม่ห้าม: ของไม่ซ้ำ แค่กติกาไม่ตรงกัน · ถ้าเลือกห้าม ให้เปลี่ยนที่คาดเป็น unavailable
test("2d. during a duel and behind the loading screen the market still works, and still moves everything exactly once", async (t) => {
  await world(t, async ({ L, room, field }) => {
    const a = await field("duel-a"), b = await field("duel-b"), stackId = L.put(a.id, ITEM.hpPotionM, 9);
    const items = L.items(), money = L.money();
    await talk(a, { action: "invite", kind: "duel", targetId: b.id }, () => last(b)?.phase === "invite", "คำเชิญ");
    await talk(b, { action: "accept", id: last(b).id }, () => last(a)?.phase === "duel", "เริ่มดวล");
    assert.equal(await status(a, { action: "sell", stackId, qty: 3, unitPrice: 7 }), "listed");
    const id = L.s.market.act(a.id, { action: "list" })!.own[0]!.id;
    assert.equal(await status(b, { action: "buy", id, qty: 2, unitPrice: 7 }), "bought");
    const loading = mock.method((room as any).arrival, "loading", () => true);
    assert.equal(await status(b, { action: "buy", id, qty: 1, unitPrice: 7 }), "bought");
    loading.mock.restore();
    assert.deepEqual([same(items, L.items()), L.money(), L.bag(a.id)[0]!.qty, L.bag(b.id)[0]!.qty, L.coins(b.id)], [[], money, 6, 3, 1000 - 21]);
  });
});

test("3a. the same request sent again, after a reconnect, from a second page and from the other room, is done once", async (t) => {
  await world(t, async ({ L, room, server, field }) => {
    const seller = await L.player("shop-owner"), b = await field("again-b");
    const lot = L.act(seller, { action: "sell", requestId: "lot", stackId: L.put(seller, ITEM.hpPotionM, 50), qty: 50, unitPrice: 10 }).own[0]!.id;
    const buy = { action: "buy", id: lot, qty: 3, unitPrice: 10, requestId: "again-1" };
    for (let i = 0; i < 5; i++) send(b, buy);
    await answer(b, "again-1", 5);
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [970, 3]);

    // หลุดทันทีหลังส่ง ยังไม่ได้คำตอบ แล้วต่อที่นั่งเดิมส่งซ้ำ
    const lost = { ...buy, requestId: "again-2" }, token = b.sdk.reconnectionToken;
    (b.sdk as any).reconnection.enabled = false;
    send(b, lost);
    await b.sdk.leave(false);
    await until(() => (room as any).runtimes.get(b.sdk.sessionId)?.state.disconnected === true, "หลุด");
    const back = listen(await server.sdk.reconnect(token), b.id);
    await until(() => (room as any).runtimes.get(back.sdk.sessionId)?.state.disconnected === false, "ต่อใหม่");
    assert.equal(await status(back, lost), "bought");
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [940, 6]);

    // เปิดหน้าที่สอง: หน้าเก่าสั่งต่อไม่ได้ หน้าใหม่ส่งซ้ำได้ผลเดิม
    const second = await join(server, room, keyOf("again-b"), "again-b"), page2 = listen(second.sdk, b.id, second);
    try { send(back, { ...buy, requestId: "old-page" }); } catch { /* หน้าเก่าปิดแล้ว */ }
    assert.equal(await status(page2, lost), "bought");
    await sleep(80);
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty], [940, 6]);

    // เข้าเมืองแล้วส่งซ้ำ: เล่มบันทึกเดียวกันทุกห้อง
    await second.sdk.leave();
    await until(() => room.state.players.size === 0, "ออกจากทุ่ง");
    await L.s.save.setLastMap(b.id, TOWN_MAP_ID);
    const inTown = listen(await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: keyOf("again-b"), name: "again-b" }), b.id);
    assert.equal(await status(inTown, lost), "bought");
    assert.deepEqual([L.coins(b.id), L.bag(b.id)[0]!.qty, L.money()], [940, 6, 1000 - 2]);
  });
});

test("3b. one in the field and one in town press buy on the last piece together, 20 times: always exactly one buyer", async (t) => {
  await world(t, async ({ L, field, town }) => {
    const seller = await L.player("shop-owner"), a = await field("last-a", 5000), b = await town("last-b", 5000);
    const won = { a: 0, b: 0 };
    for (let i = 0; i < 20; i++) {
      const id = L.act(seller, { action: "sell", requestId: `lot-${i}`, stackId: L.put(seller, ITEM.travelerSword, 1), qty: 1, unitPrice: 100 }).own[0]!.id;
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
  await world(t, async ({ L, field }) => {
    const seller = await L.player("shop-owner"), p = await field("odd-a"), stackId = L.put(p.id, ITEM.hpPotionM, 5);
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

// วัด 31 ธ.ค. บนคอมเจ้าของ (ของในตลาด 500 กระเป๋า 100 ช่อง · รวมเวลาฝั่งผู้เล่นจำลองในโปรเซสเดียวกัน):
//   ดูรายการ 200 ครั้งรวด = เกมค้าง 0.9 วินาที · 900 ครั้งรวด = 3.5 วินาที · จดหมาย 200 ครั้ง = 0.08 วินาที
test("6c. one player's flood of market messages is limited before it can hold up the room", { todo: "มีแค่ตัวจำกัดรวม 200 ข้อความต่อวินาที ก้อนละ 1000 · เสนอถังแยกของตลาดต่อผู้เล่น: ดูรายการ 4 ต่อวินาที (ก้อน 10) ลงขาย ซื้อ ยกเลิก 2 ต่อวินาที (ก้อน 5) เกินแล้วตอบ unavailable โดยไม่แตะเซฟ" }, async (t) => {
  await world(t, async ({ L, field }) => {
    const p = await field("flood-a");
    const from = performance.now();
    for (let i = 0; i < 200; i++) p.sdk.send("marketAction", { action: "list", filter: MARKET_DEFAULT_FILTER });
    const end = await ask(p, { action: "cancel", id: "nothing" });
    assert.ok(end.result);
    const answered = p.states.length - 1;
    t.diagnostic(`ส่ง 200 ครั้งรวด ห้องตอบครบ ${answered} ครั้งใน ${Math.round(performance.now() - from)} ms (ตลาดว่าง กระเป๋าว่าง)`);
    assert.ok(answered <= 60, `ตอบ ${answered} จาก 200`);
  });
});
