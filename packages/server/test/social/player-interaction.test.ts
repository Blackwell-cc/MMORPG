import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { INTERACTION_STATE, type InteractionEvent } from "@upclass/shared/player-interaction.ts";
import { PlayerInteractions } from "../../src/social/player-interaction.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";

function setup(t: TestContext) {
  let now = 10000,
    blocked = false,
    commits = 0,
    map = TOWN_MAP_ID;
  const seats = ["a", "b", "c"].map((id) => ({
    sessionId: id,
    playerId: id,
    name: id,
    level: 30,
    jobLevel: 1,
    hp: 100,
    maxHp: 100,
    downAt: 0,
    disconnected: false,
    x: 0,
    y: 0,
  }));
  const events: InteractionEvent[] = [];
  const room = new PlayerInteractions(
    {
      roomId: "demo",
      mapId: () => map,
      seats: () => seats,
      mp: () => undefined,
      send(sid, type, data) {
        if (sid === "a" && type === INTERACTION_STATE) events.push(structuredClone(data as InteractionEvent));
      },
    },
    {
      blocked: () => blocked,
      now: () => now,
      tradable: (id) => id === "jelly",
      snapshot: async () => ({
        stacks: [
          { itemTypeId: "currency.coin", qty: 1234, stackId: "wallet" },
          { itemTypeId: "jelly", qty: 5, stackId: "one" },
          { itemTypeId: "jelly", qty: 99, stackId: "two", locked: true },
        ],
        equipped: [],
      }),
      exchange: async () => {
        commits++;
        return true;
      },
    },
  );
  t.after(() => room.dispose());
  const last = () => events.at(-1)!;
  const send = (sid: string, action: string, extra = {}) => room.handle(sid, { id: last()?.id, action, ...extra });
  return {
    room,
    seats,
    last,
    send,
    commits: () => commits,
    invite: (kind = "trade") => send("a", "invite", { kind, targetId: "b" }),
    block() {
      blocked = true;
    },
    field() {
      map = "meadow-01";
    },
    step(ms: number) {
      now += ms;
      room.tick();
    },
  };
}
test("direct trade unlocks only for two players at or above level 30", async (t) => {
  for (const index of [0, 1]) {
    const x = setup(t);
    x.seats[index]!.level = 29;
    await x.invite();
    const reply = x.last();
    assert.ok(reply.phase === "notice" && reply.text.includes("30"));
    x.seats[index]!.level = 30;
    await x.invite();
    assert.equal(x.last().phase, "invite");
  }
});
test("level checked again at accept and submit, before credit", async (t) => {
  for (const action of ["accept", "confirm"]) {
    const x = setup(t);
    await x.invite();
    if (action === "confirm") {
      await x.send("b", "accept");
      await x.send("a", "offer", { revision: 0, lines: [{ itemTypeId: "jelly", qty: 1 }] });
      await x.send("a", "confirm", { revision: 1 });
    }
    x.seats[0]!.level = 29;
    await x.send("b", action, { revision: 1 });
    const reply = x.last();
    assert.ok(reply.phase === "end" && reply.text.includes("30"));
    assert.equal(x.commits(), 0);
  }
});
test("trade requires the actual recipient and two approvals on the same revision, commits only once", async (t) => {
  const x = setup(t);
  await x.invite();
  await x.send("a", "accept");
  await x.send("c", "accept");
  assert.equal(x.last().phase, "invite");
  await x.send("b", "accept");
  const view = x.last();
  assert.ok(view.phase === "trade");
  assert.deepEqual(view.bag, [{ itemTypeId: "jelly", qty: 5 }]);
  const offer = (qty: number, revision: number) => ({ revision, lines: [{ itemTypeId: "jelly", qty }] });
  await x.send("a", "confirm", { revision: 0 });
  await x.send("b", "confirm", { revision: 0 });
  assert.equal(x.commits(), 0);
  await x.send("a", "offer", offer(6, 0));
  assert.equal(x.last().phase, "notice");
  await x.send("a", "offer", offer(1, 0));
  await x.send("b", "confirm", { revision: 1 });
  await x.send("a", "offer", offer(2, 1));
  const revised = x.last();
  assert.ok(revised.phase === "trade");
  assert.deepEqual(revised.confirmed, [false, false]);
  await x.send("b", "confirm", { revision: 1 });
  await x.send("a", "confirm", { revision: 2 });
  assert.equal(x.commits(), 0);
  await Promise.all([x.send("b", "confirm", { revision: 2 }), x.send("b", "confirm", { revision: 2 })]);
  assert.equal(x.commits(), 1);
  assert.equal(x.last().phase, "end");
});
test("out of range, blocked, disconnected, timed out or declined never exchange", async (t) => {
  for (const stop of ["range", "block", "disconnect", "timeout", "decline"]) {
    const x = setup(t);
    await x.invite();
    if (stop === "range") x.seats[1]!.x = 301;
    if (stop === "block") x.block();
    if (stop === "disconnect") x.seats[1]!.disconnected = true;
    if (stop === "timeout") x.step(20000);
    if (stop === "decline") await x.send("b", "cancel");
    x.room.tick();
    await x.send("b", "accept");
    assert.equal(x.last().phase, "end");
    assert.equal(x.commits(), 0);
  }
});
test("practice requires same map and consent, outsider cannot play, surrender leaves HP intact", async (t) => {
  const x = setup(t);
  await x.invite("duel");
  await x.send("b", "accept");
  x.step(3100);
  const before = x.last();
  await x.send("c", "move", { move: "heavy" });
  assert.equal(x.last(), before);
  await x.send("a", "move", { move: "heavy" });
  x.step(1500);
  const hit = x.last();
  assert.ok(hit.phase === "duel");
  assert.equal(hit.spar.fighters[1].hp, 100);
  await x.send("b", "cancel");
  assert.equal(x.last().phase, "end");
  assert.equal(x.seats[1]!.hp, 100);
  x.step(6000);
  x.field();
  await x.invite("duel");
  x.seats[1]!.x=150;
  await x.send("b","accept");
  assert.equal(x.room.duelOf("b")?.state.x,75);
  x.seats[1]!.x=550;
  x.step(5200);
  assert.equal(x.last().phase,"duel");
  x.seats[0]!.disconnected=true;
  x.step(100);
  assert.equal(x.last().phase,"end");
  assert.equal(x.room.duelOf("b"),undefined);
});

test("wallet amount is personal, money edits reset both confirmations, old client cannot confirm unseen payment", async t => {
  const x = setup(t);
  await x.invite();
  await x.send("b","accept");
  const open = x.last();
  assert.ok(open.phase === "trade" && open.wallet === 1234);
  for (const coins of [1235,-1,1.5,"10",null]) {
    await x.send("a","offer",{revision:0, lines:[], coins});
    assert.equal(x.last().phase,"notice");
  }
  await x.send("a","offer",{revision:0,lines:[],coins:100});
  await x.send("b","confirm",{revision:1,tradeVersion:2});
  await x.send("a","offer",{revision:1,lines:[],coins:1200});
  const view=x.last();
  assert.ok(view.phase==="trade");
  assert.deepEqual(view.confirmed,[false,false]);
  assert.deepEqual(view.coins,[1200,0]);
  await x.send("b","confirm",{revision:1,tradeVersion:2});
  await x.send("b","confirm",{revision:2});
  await x.send("a","confirm",{revision:2,tradeVersion:2});
  assert.equal(x.commits(),0);
  await x.send("b","confirm",{revision:2,tradeVersion:2});
  assert.equal(x.commits(),1);
});
