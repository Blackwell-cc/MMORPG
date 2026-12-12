import { test } from "node:test";
import assert from "node:assert/strict";
import { CLOSE_CODE_MOVED, JOIN_REDIRECT_CODE, REJECT_TRANSFERRING, type JoinRedirect } from "@upclass/shared";
import { MAX_JOIN_REDIRECTS, classifyJoinError, leaveAction } from "../src/logic/join.ts";
import { QUIET_REJECTS, TH, rejectText } from "../src/logic/text-th.ts";

// ข้อผิดพลาดหน้าตาเดียวกับที่ SDK โยนตอนเซิร์ฟเวอร์ปฏิเสธการเข้าห้อง (ServerError มี code กับ message)
const serverError = (code: number, message: string) => Object.assign(new Error(message), { code });
const toTown: JoinRedirect = { reason: "wrong-map", mapId: "town-01", roomName: "town" };

test("classifyJoinError: 4310 ที่อ่านได้ = ไปห้องที่บอก · ครบ 2 ครั้งแล้ว = หยุดตาม", () => {
  const err = serverError(JOIN_REDIRECT_CODE, JSON.stringify(toTown));
  assert.equal(MAX_JOIN_REDIRECTS, 2);
  assert.deepEqual(classifyJoinError(err, 0), { kind: "redirect", redirect: toTown });
  assert.deepEqual(classifyJoinError(err, 1), { kind: "redirect", redirect: toTown });
  assert.deepEqual(classifyJoinError(err, 2), { kind: "redirect-limit", redirect: toTown });
  const other: JoinRedirect = { reason: "in-other-room", mapId: "meadow-01", roomName: "field" };
  assert.deepEqual(classifyJoinError(serverError(JOIN_REDIRECT_CODE, JSON.stringify(other)), 0), { kind: "redirect", redirect: other });
});

test("classifyJoinError: ข้อผิดพลาดอื่นใช้การลองใหม่แบบเดิม (ไม่ใช่การพาไปห้องอื่น)", () => {
  for (const err of [
    new Error("connect ECONNREFUSED"),
    serverError(4212, "already-playing"),
    serverError(JOIN_REDIRECT_CODE, "not json"),
    serverError(JOIN_REDIRECT_CODE, JSON.stringify({ ...toTown, reason: "teleport" })),
    undefined,
  ]) {
    assert.deepEqual(classifyJoinError(err, 0), { kind: "other" });
  }
});

test("leaveAction: 4311 = ไม่ต่อใหม่ · ย้ายแมพอยู่ = ทางย้ายแมพจัดการ · CONSENTED = จบ · ที่เหลือ = เข้าใหม่", () => {
  const consentedCode = 4000;
  assert.equal(leaveAction(CLOSE_CODE_MOVED, { transferring: false, consentedCode }), "moved");
  assert.equal(leaveAction(CLOSE_CODE_MOVED, { transferring: true, consentedCode }), "transfer");
  assert.equal(leaveAction(consentedCode, { transferring: false, consentedCode }), "ended");
  assert.equal(leaveAction(consentedCode, { transferring: true, consentedCode }), "transfer");
  for (const code of [1000, 1001, 1006, 4002, 4010]) {
    assert.equal(leaveAction(code, { transferring: false, consentedCode }), "rejoin", String(code));
  }
});

test("ข้อความ: ย้ายไปหน้าอื่น · ถือตั๋วอยู่ไม่แจ้งเป็นข้อผิดพลาด", () => {
  assert.equal(TH.status.moved, "ตัวละครของคุณย้ายไปเล่นที่หน้าอื่นแล้ว");
  // ถูกพาไปเกิน 2 ครั้ง = หยุด ไม่วนลองใหม่ ข้อความต้องไม่บอกว่ากำลังลองใหม่
  assert.ok(TH.status.stopped.length > 0);
  assert.ok(!TH.status.redirectFailed.includes("กำลังลองใหม่"));
  assert.ok(QUIET_REJECTS.has(REJECT_TRANSFERRING));
  assert.ok(!QUIET_REJECTS.has("cooldown"));
  assert.ok(!rejectText(REJECT_TRANSFERRING).includes(REJECT_TRANSFERRING), "มีคำแปลไทย ไม่โชว์รหัส");
});
