// (G17.59 แชมป์ 31 ธ.ค. 2026) ตัวส่งต่อจากลิงก์เก่า: ไปลิงก์ใหม่ที่หน้าเดิม ไม่พาออกนอกเกม และให้หน้าที่เปิดค้างไปเข้าสู่ระบบใหม่
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const file = join(fileURLToPath(new URL("../../../../tools/", import.meta.url)), "server/moved.mjs");
const { answer } = (await import(pathToFileURL(file).href)) as {
  answer(method: string, path: string, target: string): { code: number; location?: string; body?: Record<string, unknown> };
};
const to = "https://play.example.com";

test("ลิงก์เก่าพาไปหน้าเดียวกันบนลิงก์ใหม่", () => {
  assert.deepEqual(answer("GET", "/", to), { code: 302, location: `${to}/` });
  assert.deepEqual(answer("GET", "/account.html?x=1", to), { code: 302, location: `${to}/account.html?x=1` });
});

test("ที่อยู่แปลก ๆ ไม่พาออกนอกเกม", () => {
  for (const path of ["//evil.example/a", "/\\evil.example", "https://evil.example/", "@evil.example"]) assert.equal(answer("GET", path, to).location, `${to}/`);
});

test("หน้าเกมที่เปิดค้าง: ยังไม่เข้าสู่ระบบ จึงไปหน้าเข้าสู่ระบบของลิงก์ใหม่ · คำขออื่นไม่รับ", () => {
  assert.deepEqual(answer("GET", "/account-api/status", to).body, { enabled: true, authenticated: false });
  assert.equal(answer("POST", "/matchmake/joinOrCreate/town", to).code, 503);
  assert.deepEqual(answer("GET", "/health", to).body, { ok: true, moved: true });
});
