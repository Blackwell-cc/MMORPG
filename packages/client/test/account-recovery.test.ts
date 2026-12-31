// (G1.42–G1.44) หน้าลืมรหัสผ่านและแผงอีเมลในตั้งค่า: กติกาช่องกรอก ข้อความ และการเชื่อมกับเซิร์ฟเวอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { forgotWhoProblem } from "../src/ui/account-rules.ts";
import { emailReminder, newPasswordProblem, SECURITY_TEXT } from "../src/ui/settings-security.ts";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");

test("ช่องชื่อบัญชีหรืออีเมล รับทั้งสองแบบและบอกเหตุผลเมื่อผิด", () => {
  for (const ok of ["hunter", " Hunter_1 ", "a@b.co", "Player.One@Gmail.com"]) assert.equal(forgotWhoProblem(ok), undefined, ok);
  for (const bad of ["", "  ", "a@", "a b@c.com", "ab"]) assert.ok(forgotWhoProblem(bad), bad);
});

test("รหัสผ่านใหม่สองช่องต้องตรงกันและยาวพอ", () => {
  assert.ok(newPasswordProblem("short", "short"));
  assert.equal(newPasswordProblem("long enough", "long enougH"), SECURITY_TEXT.different);
  assert.equal(newPasswordProblem("long enough", "long enough"), undefined);
});

test("เตือนผูกอีเมลครั้งเดียว", async () => {
  assert.equal(await emailReminder(async () => ({ enabled: true, authenticated: true, recovery: { mail: true } })), SECURITY_TEXT.remind);
  assert.equal(await emailReminder(async () => ({ enabled: true, authenticated: true, recovery: { mail: true } })), undefined);
});

test("เตือนเฉพาะเมื่อส่งเมลได้และยังไม่ได้ผูก", async () => {
  for (const recovery of [undefined, { mail: false }, { mail: true, email: "a***@b.co" }]) {
    const fresh = (await import(`../src/ui/settings-security.ts?r=${JSON.stringify(recovery ?? 0)}`)) as { emailReminder: typeof emailReminder };
    assert.equal(await fresh.emailReminder(async () => ({ enabled: true, authenticated: true, recovery })), undefined);
  }
});

test("หน้าเข้าสู่ระบบมีครบทุกช่องที่โค้ดใช้ และปุ่มลืมรหัสผ่านซ่อนไว้จนรู้ว่าเซิร์ฟเวอร์รองรับ", () => {
  const html = read("../account.html");
  for (const [, id] of read("../src/ui/account-forgot.ts").matchAll(/"#([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /id="forgot" class="text-button" hidden/);
  assert.match(html, /<form id="forgot-form" novalidate hidden>/);
  assert.ok(html.indexOf('id="username"') < html.indexOf('id="forgot-form"'), "ฟอร์มเข้าสู่ระบบมาก่อน (ตัวเลือก form แรก)");
});

test("เส้นทางที่หน้าเกมเรียก มีอยู่ที่เซิร์ฟเวอร์จริง", () => {
  const server = read("../../server/src/auth/setup.ts");
  const calls = [...(read("../src/ui/account-forgot.ts") + read("../src/ui/settings-security.ts")).matchAll(/accountPost(?:<[^>]*>+)?\("([\w-]+)"/g)].map((m) => m[1]!);
  assert.deepEqual([...new Set(calls)].sort(), ["change-password", "email-code", "email-verify", "forgot", "reset"]);
  for (const path of calls) assert.ok(server.includes(`"/account-api/${path}"`), path);
});
