import { test, type TestContext } from "node:test";
import { avatarText } from "@upclass/shared/avatar.ts";
import assert from "node:assert/strict";
import { INTERACTION_STATE, type InteractionEvent } from "@upclass/shared/player-interaction.ts";
import { PlayerInteractions } from "../../src/social/player-interaction.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { SPAR } from "@upclass/shared/sparring.ts";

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
  const fighting = new Set<string>();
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
      fighting: (id) => fighting.has(id),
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
    fighting,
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
    advance(ms: number) {
      now += ms;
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
  const given = x.last();
  assert.ok(given.phase === "duel");
  assert.deepEqual([given.spar.winner, given.spar.by, given.spar.done], [0, "surrender", given.now]);
  await x.send("a", "cancel"); // ผลออกแล้ว: กดยอมแพ้ซ้ำไม่เปลี่ยนผลและไม่ปิดก่อนเวลา
  x.step(2900);
  assert.equal(x.last().phase, "duel");
  x.step(100);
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
  const left = x.last();
  assert.ok(left.phase === "duel");
  assert.deepEqual([left.spar.winner, left.spar.by], [1, "left"]);
  x.step(3000);
  assert.equal(x.last().phase,"end");
  assert.equal(x.room.duelOf("b"),undefined);
});
test("G11.99 every ending is announced for 3 seconds with nobody able to hit, then closes", async (t) => {
  for (const how of ["ko", "time", "draw", "surrender", "left"] as const) {
    const x = setup(t);
    x.field();
    await x.invite("duel");
    await x.send("b", "accept");
    x.step(SPAR.countdown);
    const [a, b] = [x.room.duelOf("a")!, x.room.duelOf("b")!];
    const now = () => (x.last() as { now: number }).now;
    if (how !== "draw") b.hit(5, a.state.start, "x");
    if (how === "ko") for (let i = 0; i < 100 && a.state.winner === null; i++) b.hit(1e6, a.state.start + i, `x${i}`);
    b.stunUntil = b.rootUntil = Infinity;
    if (how === "time" || how === "draw") x.step(SPAR.round);
    else if (how === "surrender") await x.send("b", "cancel");
    else if (how === "left") { x.seats.splice(1, 1); x.step(100); }
    else x.step(100);
    const s = a.state, hp = s.fighters.map((f) => f.hp);
    assert.deepEqual([s.winner, s.by], [how === "draw" ? "draw" : 0, how === "draw" ? "time" : how], how);
    assert.deepEqual([b.stunUntil, b.rootUntil], [0, 0], "เดินในวงได้");
    assert.equal(a.ready(s.done!), false);
    assert.deepEqual([a.hit(1e6, s.done! + 1, "y"), b.hit(1e6, s.done! + 1, "y")], [0, 0]);
    assert.deepEqual(s.fighters.map((f) => f.hp), hp);
    x.step(s.done! + SPAR.result - 100 - now());
    assert.equal(x.last().phase, "duel", how);
    assert.ok(x.room.duelOf("a"), how);
    x.step(100);
    assert.equal(x.last().phase, "end", how);
    assert.equal(x.room.duelOf("a"), undefined, how);
    assert.equal(x.room.busyWith("a"), undefined, how);
  }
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

test("G11.55 refused or unanswered invite: same pair waits 30 s, others only the usual 5 s, withdrawing keeps 5 s", async (t) => {
  for (const [stop, kind] of [["refuse", "trade"], ["timeout", "duel"]] as const) {
    const x = setup(t);
    await x.invite(kind);
    if (stop === "refuse") await x.send("b", "cancel");
    else x.step(20_000);
    assert.equal(x.last().phase, "end");
    x.step(6000);
    for (const again of ["trade", "duel"]) {
      await x.invite(again);
      assert.equal(x.last().phase, "notice", stop + " " + again);
    }
    await x.send("a", "invite", { kind, targetId: "c" });
    assert.equal(x.last().phase, "invite", "another player");
    await x.send("a", "cancel");
    x.step(24_000);
    await x.invite(kind);
    assert.equal(x.last().phase, "invite", "after 30 s");
    await x.send("a", "cancel");
    x.step(5000);
    await x.invite(kind);
    assert.equal(x.last().phase, "invite", "withdrawn by the sender");
  }
});

test("G11.57 no duel invite or accept while either side just fought a monster, trade still allowed", async (t) => {
  for (const who of ["a", "b"]) {
    const x = setup(t);
    x.fighting.add(who);
    await x.invite("duel");
    const reply = x.last();
    assert.ok(reply.phase === "notice" && reply.text.includes("มอนสเตอร์"));
    x.fighting.clear();
    await x.invite("duel");
    assert.equal(x.last().phase, "invite");
    x.fighting.add(who);
    await x.send("b", "accept");
    assert.equal(x.room.duelOf("a"), undefined);
    x.fighting.clear();
    await x.send("b", "accept");
    assert.equal(x.last().phase, "duel");
    await x.send("a", "cancel");
    x.fighting.add(who);
    x.step(5000);
    await x.invite("trade");
    assert.equal(x.last().phase, "invite");
  }
});

test("G17.44 one broken session does not stop the others or throw out of the timer", async (t) => {
  const x = setup(t);
  await x.invite();
  const errors: unknown[] = [];
  const broken = { phase: "invite", get end(): number { throw new Error("broken session"); }, players: [] };
  const seats = (x.room as unknown as { bySeat: Map<string, unknown> }).bySeat;
  const live = [...seats];
  seats.clear();
  seats.set("broken", broken);
  for (const [sid, s] of live) seats.set(sid, s);
  assert.throws(() => x.room.tick(), /broken session/);
  x.advance(20_000);
  x.room.tick((err) => errors.push(err));
  assert.equal(errors.length, 1);
  assert.equal(x.last().phase, "end");
});

test("(G11.61) คำเชิญแลกของและประลองบอกหน้าตากับเลเวลของทั้งสองคน · ไม่รู้ = ไม่ส่ง", async (t) => {
  for (const kind of ["trade", "duel"] as const) {
    const x = setup(t);
    await x.invite(kind);
    const bare = x.last() as { avatars?: unknown; levels?: unknown };
    assert.equal(bare.avatars, undefined);
    assert.deepEqual(bare.levels, [30, 30]);
    const y = setup(t);
    const looks = [avatarText("assassin", "M03:1:0", () => undefined), avatarText("archer", "F02:6:1", () => undefined)];
    Object.assign(y.seats[0]!, { avatar: looks[0] });
    Object.assign(y.seats[1]!, { avatar: looks[1] });
    await y.invite(kind);
    assert.deepEqual((y.last() as { avatars?: unknown }).avatars, looks);
  }
});

test("(G1.41) busyWith: คำเชิญที่ยังไม่ตอบไม่นับ · แลกหรือประลองแล้วบอกชนิดทั้งสองฝ่าย · เลิกแล้วว่าง", async (t) => {
  const s = setup(t);
  assert.equal(s.room.busyWith("a"), undefined);
  await s.invite();
  assert.deepEqual([s.room.busyWith("a"), s.room.busyWith("b")], [undefined, undefined]);
  await s.send("b", "accept");
  assert.deepEqual([s.room.busyWith("a"), s.room.busyWith("b"), s.room.busyWith("c")], ["trade", "trade", undefined]);
  await s.send("a", "cancel");
  assert.equal(s.room.busyWith("a"), undefined);
});
