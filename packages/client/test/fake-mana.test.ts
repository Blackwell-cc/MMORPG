// โหมดจำลอง (?fake=1) ใช้กติกามานาเดียวกับห้องจริง · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026 ขั้น 2)
// สกิลหักมานาตอนเริ่ม · requestId ซ้ำไม่หักซ้ำ · ไม่พอ = "no-mp" (ก่อนคูลดาวน์) · ฟื้นตามเวลา · ล้มแล้วฟื้นเต็ม
import { test } from "node:test";
import assert from "node:assert/strict";
import type { GrowthSnapshot, RejectedEvent } from "@upclass/shared";
import { FakeLink } from "../src/fake/fake-link.ts";

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

const skill = (requestId: string) => ({ requestId, kind: "skill" as const, skillId: "warrior.skill1", aimX: 0, aimY: 0 });

test("โหมดจำลอง: ดาบกวาดหักมานา 8 ครั้งเดียว · ไม่พอได้ no-mp · ฟื้นตามเวลา · ล้มแล้วฟื้นมานาเต็ม", async (t) => {
  const link = new FakeLink({ name: "ทดสอบมานา", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const server = (link as unknown as { server: { mp: number; mpCarry: number; debugKnockDown(): void } }).server;
  const growths: GrowthSnapshot[] = [];
  const rejected: RejectedEvent[] = [];
  const actions: string[] = [];
  link.on("growth", (g) => growths.push(g));
  link.on("rejected", (e) => rejected.push(e));
  link.on("action", (e) => {
    if (e.requestId) actions.push(e.requestId);
  });
  link.start();
  await until(() => growths.length === 1 && link.status === "connected", "เชื่อมต่อแล้ว");
  assert.equal(growths[0]!.mp, 120);

  link.sendAttack(skill("f1"));
  link.sendAttack(skill("f1"));
  await until(() => growths.some((g) => g.mp === 112), "มานา 112");
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(actions, ["f1"], "ส่งซ้ำไม่ทำซ้ำ");
  assert.ok(server.mp >= 112 && server.mp <= 113, `หักครั้งเดียว (${server.mp})`);

  server.mp = 7;
  server.mpCarry = 0;
  link.sendAttack(skill("f2"));
  await until(() => rejected.length === 1, "ปฏิเสธ");
  assert.deepEqual(rejected[0], { requestId: "f2", reason: "no-mp" }, "มานาไม่พอบอกก่อนคูลดาวน์");
  assert.deepEqual(actions, ["f1"]);

  await until(() => growths[growths.length - 1]!.mp === 8, "ฟื้นถึง 8 (2 ต่อวินาที) แล้วส่ง growth", 2000);

  server.mp = 10;
  server.debugKnockDown();
  // (G3.7) ไม่ฟื้นเองใน 3 วินาทีแล้ว: เลือกกลับเมือง (โหมดนี้ลุกที่จุดเกิดของทุ่ง)
  link.sendRevive({ requestId: "up", mode: "town" });
  await until(() => server.mp === 120, "ลุกแล้วมานาเต็ม");
});
