// (G3.7) โหมดจำลอง (?fake=1): ล้มแล้วเลือกเหมือนห้องจริง · ลุกตรงนั้นหักหยาดรุ่งอรุณ 1 ชิ้น · กลับเมือง = จุดเกิดของทุ่ง
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP, type PlayerView, type ReviveResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { FakeLink } from "../src/fake/fake-link.ts";
import { layoutFor } from "../src/logic/map-collision.ts";

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

test("โหมดจำลอง: ล้มแล้วรอเลือก · ลุกตรงนั้นหักชิ้นเดียว ส่งซ้ำไม่หักซ้ำ · ของหมด = no-item · กลับเมือง · ครบเวลาไปเอง", async (t) => {
  const link = new FakeLink({ name: "ทดสอบล้ม", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const server = (link as unknown as {
    server: { players: Map<string, PlayerView>; bag: Map<string, { itemTypeId: string; qty: number }>; scheduled: { at: number }[]; debugKnockDown(): void };
  }).server;
  const got: ReviveResult[] = [];
  let ready = false;
  link.on("reviveResult", (r) => got.push(r));
  link.on("growth", () => (ready = true));
  link.start();
  await until(() => ready && link.status === "connected", "เชื่อมต่อแล้ว");
  const me = [...server.players.values()].find((p) => p.name === "ทดสอบล้ม")!;
  const drops = () => [...server.bag.values()].filter((s) => s.itemTypeId === DEATH.item).reduce((n, s) => n + s.qty, 0);
  const ask = async (requestId: string, mode: "here" | "town") => {
    const n = got.length;
    link.sendRevive({ requestId, mode });
    await until(() => got.length > n, requestId);
    return got[n]!;
  };

  assert.equal(drops(), 2, "มีให้ลอง 2 ชิ้น");
  assert.equal((await ask("early", "here")).reason, "not-down");
  me.x += 200;
  const spot = { x: me.x, y: me.y };
  server.debugKnockDown();
  assert.deepEqual([me.hp, me.townAt], [0, me.downAt + DEATH.autoTownMs]);
  const up = await ask("a", "here");
  assert.deepEqual([up.ok, up.mode, up.expLost, up.inventory!.stacks.find((s) => s.itemTypeId === DEATH.item)?.qty], [true, "here", 0, 1]);
  assert.ok(up.safeUntil! > me.upAt);
  assert.deepEqual([{ x: me.x, y: me.y }, me.hp, me.downAt, me.townAt], [spot, me.maxHp, 0, 0]);
  assert.deepEqual([(await ask("a", "here")).repeated, drops()], [true, 1]);

  server.debugKnockDown();
  await ask("b", "here");
  server.debugKnockDown();
  const none = await ask("c", "here");
  assert.deepEqual([none.ok, none.reason, me.hp, drops()], [false, "no-item", 0, 0]);
  const spawn = layoutFor(FIRST_MAP.id)!.spawn;
  assert.deepEqual([(await ask("d", "town")).ok, me.hp], [true, me.maxHp]);
  assert.ok(Math.hypot(me.x - spawn.x, me.y - spawn.y) < 60, "จุดเกิดของทุ่ง");

  // ไม่เลือก: เลื่อนเวลาที่นัดไว้มาเป็นตอนนี้ แทนการรอ 30 วินาทีจริง
  server.debugKnockDown();
  const n = got.length;
  for (const job of server.scheduled) if (job.at === me.townAt) job.at = 0;
  await until(() => got.length > n, "ไปเอง");
  assert.deepEqual(got[n], { requestId: "", ok: true, mode: "town", expLost: 0, auto: true });
  assert.equal(me.hp, me.maxHp);
});
