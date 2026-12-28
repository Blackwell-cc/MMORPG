// (G17.2 G17.7 แชมป์ ทีม F 16 ธ.ค. 2026) ค่าตั้งโหมดจริงและประตูรหัสเชิญ (ไม่เปิดเซิร์ฟเวอร์)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { INVITE_TEXT, normalizeInviteCode } from "@upclass/shared/beta.ts";
import { BetaConfigError, DEFAULT_PRODUCTION_PORT, parseInviteList, readBetaConfig } from "../../src/beta/config.ts";
import { INVITE_GUESS_CAP, INVITE_MAX_FAILS, INVITE_FAIL_WINDOW_MS, InviteGate } from "../../src/beta/invite.ts";
import { contextIp, corsOriginFor } from "../../src/beta/setup.ts";
import { maskIp } from "../../src/beta/log.ts";

test("ไม่ตั้งอะไรเลย = โหมดพัฒนาเหมือนเดิม: พอร์ต 2567 ไม่มีรหัสเชิญ ไม่สำรองเอง", () => {
  const cfg = readBetaConfig({});
  assert.equal(cfg.production, false);
  assert.equal(cfg.port, 2567);
  assert.equal(cfg.inviteCodes.size, 0);
  assert.equal(cfg.backup.everyHours, 0);
  assert.equal(basename(cfg.saveFile), "upclass.sqlite");
  // PORT ที่เครื่องมืออื่นตั้งไว้ไม่ทำให้ npm run dev ล้มหรือย้ายพอร์ต
  assert.equal(readBetaConfig({ PORT: "abc", UPCLASS_PORT: "3000" }).port, 2567);
});

test("โหมดจริง: พอร์ต 8080 เซฟแยก beta.sqlite สำรองทุก 24 ชั่วโมง เก็บ 7 ชุด", () => {
  const cfg = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH" });
  assert.equal(cfg.production, true);
  assert.equal(cfg.port, DEFAULT_PRODUCTION_PORT);
  assert.equal(basename(cfg.saveFile), "beta.sqlite");
  assert.deepEqual(cfg.backup.everyHours, 24);
  assert.deepEqual(cfg.backup.keep, 7);
  assert.equal(basename(cfg.backup.dir), "backups");
  // รับเฉพาะในเครื่องและจำกัด 20 คนเป็นค่าตั้งต้น (รอบเพื่อนผ่าน tunnel) · ตั้งทับได้
  assert.equal(cfg.host, "127.0.0.1");
  assert.equal(cfg.maxPlayers, 20);
  const open = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH", UPCLASS_HOST: "0.0.0.0", UPCLASS_MAX_PLAYERS: "0" });
  assert.equal(open.host, "0.0.0.0");
  assert.equal(open.maxPlayers, 0);
  // โหมดพัฒนาไม่จำกัดและไม่เปลี่ยนที่รับ (เหมือนเดิม)
  assert.equal(readBetaConfig({}).host, undefined);
  assert.equal(readBetaConfig({}).maxPlayers, 0);
  // PORT ของผู้ให้บริการมาก่อน UPCLASS_PORT
  assert.equal(readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH", UPCLASS_PORT: "2901", PORT: "3000" }).port, 3000);
  assert.equal(readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH", UPCLASS_PORT: "2901" }).port, 2901);
  assert.equal(readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH", UPCLASS_SAVE_FILE: "x/y.sqlite" }).saveFile.endsWith(join("x", "y.sqlite")), true);
});

test("โหมดจริงห้ามเปิดโหมดทดลอง (Job Lv 10 เหรียญ 1000)", () => {
  for (const v of ["1", "true", "TRUE", "yes"]) {
    assert.throws(() => readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "ABCDEFGH", UPCLASS_PLAYTEST: v }), BetaConfigError);
  }
  // โหมดพัฒนายังใช้ playtest ได้ตามเดิม
  assert.doesNotThrow(() => readBetaConfig({ UPCLASS_PLAYTEST: "1" }));
});

test("โหมดจริงต้องมีรหัสเชิญ หรือยืนยันเปิดทุกคนด้วย UPCLASS_OPEN_BETA=1", () => {
  assert.throws(() => readBetaConfig({ UPCLASS_ENV: "production" }), /ยังไม่มีรหัสเชิญ/);
  assert.equal(readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_OPEN_BETA: "1" }).inviteCodes.size, 0);
});

test("ค่าตั้งผิดรูปแบบ: ไม่เปิดเซิร์ฟเวอร์ พร้อมเหตุภาษาไทย", () => {
  assert.throws(() => readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_OPEN_BETA: "1", UPCLASS_PORT: "99999" }), /UPCLASS_PORT/);
  assert.throws(() => readBetaConfig({ UPCLASS_PUBLIC_ORIGIN: "not a url" }), /UPCLASS_PUBLIC_ORIGIN/);
  assert.throws(() => readBetaConfig({ UPCLASS_INVITE_CODES: "abc" }), /สั้นเกินไป/);
  assert.throws(() => readBetaConfig({ UPCLASS_INVITE_FILE: "no-such-file.txt" }), /ไม่พบไฟล์รหัสเชิญ/);
  assert.equal(readBetaConfig({ UPCLASS_PUBLIC_ORIGIN: "https://play.example.com/game/" }).publicOrigin, "https://play.example.com");
});

test("รหัสจาก env และไฟล์ (หมายเหตุ # ช่องว่าง จุลภาค ขีด ตัวเล็ก) รวมกัน", () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-invite-"));
  try {
    const file = join(dir, "invites.txt");
    writeFileSync(file, "# เพื่อนรอบแรก\nupc-aaaa-bbbb  # โจ้\nUPC-CCCC-DDDD\n\n");
    const cfg = readBetaConfig({ UPCLASS_INVITE_CODES: "upc-eeee-ffff, UPCGGGGHHHH", UPCLASS_INVITE_FILE: file });
    assert.deepEqual([...cfg.inviteCodes].sort(), ["UPCAAAABBBB", "UPCCCCCDDDD", "UPCEEEEFFFF", "UPCGGGGHHHH"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(parseInviteList(" a1b2c3d4 ,\r\n#x\n e5f6g7h8"), ["A1B2C3D4", "E5F6G7H8"]);
  assert.equal(normalizeInviteCode(42), "");
});

test("ประตูรหัสเชิญ: ไม่มีรหัส = เปิด · ขาดรหัส ผิด ถูก (ตัวเล็กและขีดก็ได้)", () => {
  assert.deepEqual(new InviteGate([]).check(undefined, "1.2.3.4"), { ok: true });
  const gate = new InviteGate(["UPC-7K3M-Q9TX"]);
  assert.equal(gate.required, true);
  assert.deepEqual(gate.check(undefined, "1.2.3.4"), { ok: false, reason: "invite-required", message: INVITE_TEXT["invite-required"] });
  assert.deepEqual(gate.check("WRONG123", "1.2.3.4"), { ok: false, reason: "invite-wrong", message: INVITE_TEXT["invite-wrong"] });
  assert.deepEqual(gate.check("upc 7k3m-q9tx", "1.2.3.4"), { ok: true });
});

test("ลองรหัสผิดเกินกำหนดจากที่อยู่เดียวกัน: รหัสผิดถูกพัก 10 นาที แต่รหัสถูกยังผ่าน (G1.35)", () => {
  let now = 1_000_000;
  const gate = new InviteGate(["GOODCODE1"], () => now);
  for (let i = 0; i < INVITE_MAX_FAILS; i++) assert.equal((gate.check(`BAD${i}XXXX`, "9.9.9.9") as { reason: string }).reason, "invite-wrong");
  assert.equal((gate.check("BADMORE", "9.9.9.9") as { reason: string }).reason, "invite-limited");
  assert.deepEqual(gate.check("GOODCODE1", "9.9.9.9"), { ok: true }, "คนในบ้านเดียวกันที่มีรหัส หรือกำลังย้ายแมพ");
  assert.equal((gate.check("BADMORE", "9.9.9.9") as { reason: string }).reason, "invite-limited", "รหัสถูกไม่ล้างจำนวนครั้งที่ผิด");
  assert.deepEqual(gate.check("GOODCODE1", "8.8.8.8"), { ok: true });
  // ไม่ใส่รหัสไม่นับเป็นครั้งที่ผิด
  for (let i = 0; i < 20; i++) gate.check("", "7.7.7.7");
  assert.deepEqual(gate.check("GOODCODE1", "7.7.7.7"), { ok: true });
  now += INVITE_FAIL_WINDOW_MS + 1;
  assert.equal((gate.check("BADMORE", "9.9.9.9") as { reason: string }).reason, "invite-wrong", "หมดช่วงแล้วนับใหม่");
});

test("G1.35 เครื่องที่สุ่มรหัสรัว ๆ: เดาถูกก็ไม่บอก · รหัสที่เคยผ่านจากที่อยู่นั้นยังใช้ได้", () => {
  let now = 1_000_000;
  const gate = new InviteGate(["GOODCODE1", "GOODCODE2"], () => now);
  assert.deepEqual(gate.check("GOODCODE1", "9.9.9.9"), { ok: true });
  for (let i = 0; i < INVITE_GUESS_CAP; i++) gate.check(`BAD${i}XXXX`, "9.9.9.9");
  assert.equal((gate.check("GOODCODE2", "9.9.9.9") as { reason: string }).reason, "invite-limited");
  assert.deepEqual(gate.check("GOODCODE1", "9.9.9.9"), { ok: true }, "คนที่เล่นอยู่ย้ายแมพได้");
  assert.deepEqual(gate.check("GOODCODE2", "8.8.8.8"), { ok: true });
  now += INVITE_FAIL_WINDOW_MS + 1;
  assert.deepEqual(gate.check("GOODCODE2", "9.9.9.9"), { ok: true });
});

test("CORS โหมดจริง: ตั้ง origin ไว้ = ตอบ origin นั้น · ไม่ตั้ง = ยอมเฉพาะหน้าจากเซิร์ฟเวอร์เดียวกัน", () => {
  assert.equal(corsOriginFor("https://evil.example", "play.example.com", "https://play.example.com"), "https://play.example.com");
  assert.equal(corsOriginFor("http://localhost:8080", "localhost:8080", undefined), "http://localhost:8080");
  assert.equal(corsOriginFor("https://evil.example", "localhost:8080", undefined), "null");
  assert.equal(corsOriginFor(null, "localhost:8080", undefined), "null");
  // หลังลิงก์ชั่วคราว Cloudflare: นับรหัสผิดตามที่อยู่จริงของผู้เล่น ไม่ใช่ 127.0.0.1 ของ tunnel
  assert.equal(contextIp({ ip: "127.0.0.1", headers: new Headers({ "cf-connecting-ip": "203.0.113.9" }) }), "203.0.113.9");
  assert.equal(contextIp({ ip: "198.51.100.7", headers: new Headers() }), "198.51.100.7");
  assert.equal(contextIp(undefined), undefined);
});

test("บันทึกไม่เก็บ IP เต็ม", () => {
  assert.equal(maskIp("203.150.12.34"), "203.150.x.x");
  assert.equal(maskIp("::ffff:203.150.12.34"), "203.150.x.x");
  assert.equal(maskIp("2001:db8:85a3::8a2e:370:7334"), "2001:db8::x");
  assert.equal(maskIp(undefined), undefined);
});
