// โหมดจำลอง (?fake=1) ใช้ยา HP/MP กติกาเดียวกับห้องทุ่ง · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 ยา MP)
// เริ่มมียาในกระเป๋า (ไม่มีร้าน) · ยา MP เติมมานา (ส่ง growth) ไม่แตะ HP · มานาเต็ม = full-mp · คูลดาวน์แยกกลุ่ม hp/mp
// requestId เดิมที่สำเร็จ = ผลเดิม ไม่หักซ้ำ ไม่ฟื้นซ้ำ
import { test } from "node:test";
import assert from "node:assert/strict";
import type { GrowthSnapshot, InventorySnapshot, UseItemResult } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FakeLink } from "../src/fake/fake-link.ts";

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

const MP = ITEM.mpPotionM;
const HP = ITEM.hpPotionS;
const skill = (requestId: string) => ({ requestId, kind: "skill" as const, skillId: "warrior.skill1", aimX: 0, aimY: 0 });
const qtyOf = (inv: InventorySnapshot | undefined, type: string) => (inv?.stacks ?? []).filter((s) => s.itemTypeId === type).reduce((n, s) => n + s.qty, 0);

test("โหมดจำลอง: เริ่มมียา · ยา MP หลังใช้สกิล ฟื้นมานา (ส่ง growth) ไม่แตะ HP · ส่งซ้ำผลเดิม · มานาเต็ม full-mp · คูลดาวน์แยกกลุ่ม hp/mp", async (t) => {
  const link = new FakeLink({ name: "ทดสอบยา", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const server = (link as unknown as { server: { mp: number; mpCarry: number; players: Map<string, { hp: number; maxHp: number }> } }).server;
  const growths: GrowthSnapshot[] = [];
  const uses: UseItemResult[] = [];
  const inventories: InventorySnapshot[] = [];
  link.on("growth", (g) => growths.push(g));
  link.on("useItemResult", (r) => uses.push(r));
  link.on("inventory", (e) => inventories.push(e));
  link.start();
  await until(() => growths.length === 1 && inventories.length >= 1 && link.status === "connected", "เชื่อมต่อแล้ว");
  assert.equal(typeof link.sendUseItem, "function");
  assert.ok(qtyOf(inventories[0], MP) > 0 && qtyOf(inventories[0], HP) > 0, "เริ่มมียา HP และ MP");
  const mp0 = qtyOf(inventories[0], MP);

  // มานาเต็ม: full-mp ไม่หัก
  link.sendUseItem!({ requestId: "full", itemTypeId: MP });
  await until(() => uses.length === 1, "ผล full-mp");
  assert.deepEqual([uses[0]!.ok, uses[0]!.reason], [false, "full-mp"]);
  assert.equal(qtyOf(uses[0]!.inventory, MP), mp0);

  // ใช้สกิลแล้วมานาลด → ยา MP ฟื้น (ไม่เกินสูงสุด) ไม่แตะ HP
  link.sendAttack(skill("q1"));
  await until(() => growths.some((g) => g.mp < g.maxMp), "มานาลดหลังสกิล");
  server.mp = 30;
  server.mpCarry = 0;
  const me = [...server.players.values()][0]!;
  const hp0 = me.hp;
  link.sendUseItem!({ requestId: "mp-1", itemTypeId: MP });
  link.sendUseItem!({ requestId: "mp-1", itemTypeId: MP });
  await until(() => uses.filter((u) => u.requestId === "mp-1").length === 2, "ผล 2 ครั้ง");
  const [a, b] = uses.filter((u) => u.requestId === "mp-1");
  assert.deepEqual([a!.ok, a!.mpRestored, a!.mpAfter, a!.healed], [true, 80, 110, 0]);
  assert.deepEqual({ ...b, inventory: undefined }, { ...a, inventory: undefined }, "ส่งซ้ำได้ผลเดิม");
  assert.equal(server.mp, 110, "ฟื้นครั้งเดียว");
  assert.equal(me.hp, hp0, "ยา MP ไม่แตะ HP");
  assert.equal(qtyOf(b!.inventory, MP), mp0 - 1, "หักครั้งเดียว");
  await until(() => growths.at(-1)?.mp === 110, "ส่ง growth มานาใหม่");

  // คูลดาวน์แยกกลุ่ม: ยา MP ติด · ยา HP ใช้ได้ทันที
  link.sendUseItem!({ requestId: "mp-2", itemTypeId: MP });
  me.hp = 10;
  link.sendUseItem!({ requestId: "hp-1", itemTypeId: HP });
  await until(() => uses.some((u) => u.requestId === "hp-1") && uses.some((u) => u.requestId === "mp-2"), "ผลทั้งสอง");
  const mp2 = uses.find((u) => u.requestId === "mp-2")!;
  const hp1 = uses.find((u) => u.requestId === "hp-1")!;
  assert.deepEqual([mp2.ok, mp2.reason, mp2.readyAt], [false, "cooldown", a!.readyAt]);
  assert.equal(hp1.ok, true, "ยา HP ไม่ติดคูลดาวน์ของยา MP");
  assert.ok(hp1.healed > 0 && me.hp === 10 + hp1.healed);
});
