// (G17.9 แชมป์ ทีม F 17 ธ.ค. 2026) บันทึกเหตุการณ์: รายงานแชต (ทีม C) ผ่านได้ และช่องลับไม่หลุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { betaLog, betaLogEnabled, enableBetaLog, maskIp } from "../../src/beta/log.ts";
import type { Room } from "colyseus";
import { instrumentRoom } from "../../src/beta/instrument.ts";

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

// (G17.20 แชมป์ 18 ธ.ค.) รอบเพื่อนวันนี้ทุกการหลุดไม่มีรหัสปิด เพราะช่องชื่อ `code` ถูกตัดทิ้ง (กันรหัสเชิญ)
class CodeRoom {
  roomName = "field";
  roomId = "field-1";
  clients: unknown[] = [];
  failAuth: { code: number; message: string } | null = null;
  failJoin: { code: number; message: string } | null = null;
  async onAuth(_client?: unknown, _options?: unknown, _context?: unknown): Promise<boolean> {
    if (this.failAuth) throw Object.assign(new Error(this.failAuth.message), { code: this.failAuth.code });
    return true;
  }
  onCreate(): void {}
  onJoin(_client?: unknown): void {
    if (this.failJoin) throw Object.assign(new Error(this.failJoin.message), { code: this.failJoin.code });
  }
  onLeave(_client?: unknown, _code?: number): void {}
  onDrop(_client?: unknown, _code?: number): void {}
}

test("หลุด ออก และถูกปฏิเสธ: บันทึกรหัสปิด (closeCode) และรหัสผิดพลาด (errorCode) · รหัสเชิญชื่อ code ยังถูกตัด", async () => {
  const lines: string[] = [];
  enableBetaLog((line) => lines.push(line));
  try {
    const Wrapped = instrumentRoom(CodeRoom as unknown as new () => Room, "field");
    const room = new Wrapped() as unknown as CodeRoom;
    room.onCreate();
    const client = { auth: { name: "เพื่อนเอ" }, sessionId: "s1" };
    room.onDrop(client, 1006);
    room.onLeave(client, 1001);
    room.failJoin = { code: 4212, message: "ห้องเต็ม" };
    await assert.rejects(Promise.resolve().then(() => room.onJoin(client)));
    room.failAuth = { code: 4003, message: "ไม่รับ" };
    await assert.rejects(room.onAuth(client, { inviteCode: "UPC-TEST-BBBB" }, { ip: "203.0.113.9" }));
    betaLog("join-rejected", { room: "field", reason: "test", code: "UPC-TEST-AAAA" });

    const rows = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
    const by = (ev: string) => rows.filter((r) => r.ev === ev);
    assert.equal(by("drop")[0]!.closeCode, 1006);
    assert.equal(by("drop")[0]!.name, "เพื่อนเอ");
    assert.equal(by("leave")[0]!.closeCode, 1001);
    const rejected = by("join-rejected");
    assert.deepEqual(rejected.map((r) => r.errorCode), [4212, 4003, undefined]);
    assert.equal(rejected[1]!.net, "203.0.x.x");
    for (const r of rows) assert.equal("code" in r, false, JSON.stringify(r));
    assert.equal(lines.some((l) => l.includes("UPC-TEST")), false);
    assert.equal(lines.some((l) => l.includes("203.0.113.9")), false);
    assert.match(lines.find((l) => l.includes('"drop"'))!, /"closeCode":1006/);
  } finally {
    enableBetaLog(null);
  }
});
