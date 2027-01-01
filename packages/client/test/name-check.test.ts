// (G1.47 G1.48) ปุ่มตรวจสอบชื่อ กล่องตั้งชื่อใหม่ และการกลับหน้าเลือกตัวละครเมื่อเซิร์ฟเวอร์ตอบ 4214 · คำตอบจำลองตามข้อตกลงกับเซิร์ฟเวอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import { ColyseusLink, type JoinClient } from "../src/net/connection.ts";
import { isRenameRequired } from "../src/logic/join.ts";
import { NameCheck, nameCheckText } from "../src/logic/name-check.ts";
import { nameErrorText } from "../src/logic/player-name.ts";
import { sendRename, type RenameSeat } from "../playtest/rename-request.ts";

const text = (c: NameCheck) => nameCheckText(c.view, false, 16);
/** คำตอบที่เทสต์สั่งให้มาถึงเมื่อไรก็ได้ */
function later() {
  const sent: string[] = [];
  const answers: ((reply: unknown) => void)[] = [];
  return { sent, answers, post: (name: string) => new Promise<unknown>((resolve) => { sent.push(name); answers.push(resolve); }) };
}

test("G1.47 each answer shows its own short Thai line", async () => {
  const c = new NameCheck();
  const wait = c.run("Mira", async () => ({ ok: true, name: "Mira" }));
  assert.equal(text(c), "กำลังตรวจสอบ", "ขึ้นทันทีที่กด");
  await wait;
  assert.equal(text(c), "ใช้ชื่อนี้ได้");
  await c.run("Mira", async () => ({ ok: false, reason: "taken" }));
  assert.equal(text(c), "มีคนใช้ชื่อนี้แล้ว");
  await c.run("Mira", async () => ({ ok: false, reason: "not-allowed" }));
  assert.equal(text(c), "ชื่อนี้ไม่เหมาะสม กรุณาใช้ชื่ออื่น");
  assert.equal(nameErrorText("taken"), "มีคนใช้ชื่อนี้แล้ว", "กดสร้างโดยไม่ตรวจก่อน = เหตุเดียวกัน");
  assert.equal(nameErrorText("not-allowed"), "ชื่อนี้ไม่เหมาะสม กรุณาใช้ชื่ออื่น");
});

test("G1.47 editing the name removes the old result, and a late answer never lands on the new name", async () => {
  const c = new NameCheck(), net = later();
  const first = c.run("Mira", net.post);
  c.keep("Mira");
  assert.equal(c.view.state, "checking", "วาดซ้ำโดยชื่อไม่เปลี่ยน ยังรอผลเดิม");
  c.keep("Miranda");
  assert.equal(text(c), "", "แก้ตัวอักษรแล้วผลเก่าหาย");
  const second = c.run("Miranda", net.post);
  net.answers[1]!({ ok: false, reason: "taken" });
  await second;
  net.answers[0]!({ ok: true, name: "Mira" });
  await first;
  assert.equal(text(c), "มีคนใช้ชื่อนี้แล้ว", "คำตอบช้าของ Mira ไม่ทับ Miranda");
  c.keep("Mirand");
  c.keep("Miranda");
  assert.equal(text(c), "", "พิมพ์กลับมาเป็นชื่อเดิม ต้องตรวจใหม่");
});

test("G1.47 one request while waiting; names the game already refuses are never sent", async () => {
  const c = new NameCheck(), net = later();
  const wait = c.run("Mira", net.post);
  await c.run("Mira", net.post);
  assert.deepEqual(net.sent, ["Mira"]);
  net.answers[0]!({ ok: true });
  await wait;
  const empty = new NameCheck();
  await empty.run("  ", net.post);
  assert.equal(text(empty), nameErrorText("empty"));
  await empty.run("a".repeat(17), net.post);
  assert.equal(text(empty), nameErrorText("too-long"));
  assert.equal(net.sent.length, 1);
});

test("G1.47 too many checks shows the server's message; an unreadable answer is not called available", async () => {
  const c = new NameCheck();
  await c.run("Mira", async () => { throw Object.assign(new Error("ตรวจบ่อยเกินไป รอสักครู่"), { status: 429 }); });
  assert.equal(text(c), "ตรวจบ่อยเกินไป รอสักครู่");
  for (const reply of [null, {}, { ok: false }, { ok: false, reason: "constructor" }, "ok"]) {
    await c.run("Mira", async () => reply);
    assert.equal(text(c), "ตรวจสอบชื่อไม่ได้ ลองอีกครั้ง");
  }
  await c.run("Mira", async () => { throw Object.assign(new Error("ไม่พบคำสั่ง"), { status: 404 }); });
  assert.equal(text(c), "ตรวจสอบชื่อไม่ได้ ลองอีกครั้ง", "เซิร์ฟเวอร์รุ่นเก่า");
});

const seat = (name: string, mustRename = false): RenameSeat => ({ slot: "main", character: { name, ...(mustRename ? { mustRename } : {}) } });

test("G1.48 the new name goes to the chosen slot, and a refusal keeps its reason", async () => {
  const calls: unknown[] = [];
  const ok = await sendRename("main", "Mira", async (path, body) => { calls.push([path, body]); return { ok: true, name: "Mira", slots: [seat("Mira")] }; });
  assert.deepEqual(calls, [["rename-character", { slot: "main", name: "Mira" }]]);
  assert.deepEqual(ok, { kind: "renamed", slots: [seat("Mira")] });
  assert.deepEqual(await sendRename("main", "Mira", async () => ({ ok: false, reason: "taken" })), { kind: "problem", reason: "taken" });
});

test("G1.48 a lost answer asks the roster: already renamed = carry on, still flagged = try again", async () => {
  const lost = (slots: RenameSeat[]) => async (path: string) => {
    if (path === "rename-character") throw new Error("network");
    return { slots };
  };
  assert.deepEqual(await sendRename("main", "Mira", lost([seat("Mira")])), { kind: "renamed", slots: [seat("Mira")] });
  assert.deepEqual(await sendRename("main", "Mira", lost([seat("Bad", true)])), { kind: "failed" });
  assert.deepEqual(await sendRename("main", "Mira", async () => { throw new Error("offline"); }), { kind: "failed" });
  const busy = await sendRename("main", "Mira", async () => { throw Object.assign(new Error("รอสักครู่"), { status: 429 }); });
  assert.deepEqual(busy, { kind: "failed", busy: "รอสักครู่" });
});

const refuse = (code: number, message: string) => Object.assign(new Error(message), { code });

test("G1.48 only the rename refusal counts; other 4214 reasons keep their old handling", () => {
  assert.equal(isRenameRequired(refuse(4214, "ต้องตั้งชื่อใหม่ก่อนเข้าเกม")), true);
  for (const err of [refuse(4214, "กรุณาเข้าสู่ระบบ"), refuse(4214, "กรุณาสร้างตัวละครก่อนเข้าเกม"), refuse(4310, "ต้องตั้งชื่อใหม่ก่อนเข้าเกม"), new Error("x"), null, undefined, "4214"])
    assert.equal(isRenameRequired(err), false);
});

test("G1.48 the game stops joining and goes back to the character page once", async (t) => {
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "info", () => {});
  let joins = 0, sentBack = 0;
  const client = { joinOrCreate: async () => { joins++; throw refuse(4214, "ต้องตั้งชื่อใหม่ก่อนเข้าเกม"); }, reconnect: async () => { throw new Error("none"); } };
  const link = new ColyseusLink({
    playerKey: "key-rename", name: "x", slot: "", roomName: "town", client: client as unknown as JoinClient,
    accountGate: async () => ({ ticket: "t", slot: "main" }), retryDelayMs: 1, onRenameRequired: () => { sentBack++; },
  });
  link.start();
  await new Promise((r) => setTimeout(r, 900)); // ลองใหม่แบบเดิมจะเริ่มที่ 800 ms
  assert.deepEqual([joins, sentBack], [1, 1]);
  assert.equal(link.retryNow(), false);
});
