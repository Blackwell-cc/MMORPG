// (G17.9 แชมป์ ทีม F 17 ธ.ค. 2026) บันทึกเหตุการณ์: รายงานแชต (ทีม C) ผ่านได้ และช่องลับไม่หลุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { betaLog, betaLogEnabled, enableBetaLog, maskIp } from "../../src/beta/log.ts";

test("รายงานแชต (chat-report): เก็บช่องรายงานครบ ไม่หลุด playerKey รหัสเชิญ IP · ปิดบันทึกแล้วไม่พิมพ์", () => {
  const lines: string[] = [];
  enableBetaLog((line) => lines.push(line));
  try {
    assert.equal(betaLogEnabled(), true);
    betaLog("chat-report", {
      at: 1,
      reporterId: "p1",
      reporterName: "เพื่อนเอ",
      reason: "spam",
      messageId: "m1",
      channel: "local",
      fromId: "p2",
      fromName: "เพื่อนบี",
      text: "สวัสดี",
      sentAt: 0,
      playerKey: "secret-key",
      code: "UPC-TEST-AAAA",
      ip: "203.0.113.9",
    });
    assert.equal(lines.length, 1);
    const row = JSON.parse(lines[0]!) as Record<string, unknown>;
    assert.equal(row.ev, "chat-report");
    assert.equal(row.reporterName, "เพื่อนเอ");
    assert.equal(row.text, "สวัสดี");
    assert.equal(row.fromName, "เพื่อนบี");
    for (const secret of ["playerKey", "code", "ip"]) assert.equal(secret in row, false, secret);
    assert.equal(lines[0]!.includes("secret-key"), false);
    assert.equal(lines[0]!.includes("UPC-TEST"), false);
  } finally {
    enableBetaLog(null);
  }
  assert.equal(betaLogEnabled(), false);
  betaLog("chat-report", { text: "ไม่ควรออก" });
  assert.equal(lines.length, 1);
});

test("ย่อ IP ในบันทึก: เหลือ 2 ช่องแรก", () => {
  assert.equal(maskIp("203.0.113.9"), "203.0.x.x");
  assert.equal(maskIp("::ffff:127.0.0.1"), "127.0.x.x");
  assert.equal(maskIp(undefined), undefined);
});
