// (G17.31 แชมป์ 22 ธ.ค. 2026) src/index.ts ต้องต่อระบบบัญชีและทางเข้า Novice ไว้เสมอ
// ตอนรวม G7.98 (cherry-pick 7b474ae7) ไฟล์นี้ถูกแทนทั้งไฟล์ด้วยรุ่นเก่า: บัญชีหาย และไม่เคยเปิดโหมด Novice
// typecheck และเทสต์อื่นไม่จับ เพราะทุกเทสต์ประกอบเซิร์ฟเวอร์เอง ไม่ได้ผ่าน index.ts
// index.ts เปิดพอร์ตเกมจริงตอน import จึงตรวจจากซอร์ส: แต่ละข้อคือการต่อสายหนึ่งจุด เว้นวรรคต่างได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const INDEX = new URL("../../src/index.ts", import.meta.url);

/** One required wiring point of the live server: what it does, and a whitespace-tolerant pattern. */
const WIRING: readonly (readonly [string, RegExp])[] = [
  ["import Accounts", /import\s*\{[^}]*\bAccounts\b[^}]*\}\s*from\s*"\.\/auth\/accounts\.ts"/],
  ["import accountSetup", /import\s*\{[^}]*\baccountSetup\b[^}]*\}\s*from\s*"\.\/auth\/setup\.ts"/],
  ["import CharacterEntry", /import\s*\{[^}]*\bCharacterEntry\b[^}]*\}\s*from\s*"\.\/auth\/character-entry\.ts"/],
  ["import enableAccountNoviceMode", /import\s*\{[^}]*\benableAccountNoviceMode\b[^}]*\}\s*from\s*"\.\/growth\/novice-mode\.ts"/],
  ["UPCLASS_NOVICE_ENTRY=1 is read", /process\.env\.UPCLASS_NOVICE_ENTRY\s*===\s*"1"/],
  ["Novice entry refuses to start without accounts", /UPCLASS_ACCOUNTS\s*!==\s*"1"\s*\)\s*throw\b/],
  ["Novice mode is switched on (a call, not only the import)", /^(?!\s*import\b).*\benableAccountNoviceMode\s*\(\s*\)/m],
  ["UPCLASS_ACCOUNTS=1 is read", /process\.env\.UPCLASS_ACCOUNTS\s*===\s*"1"/],
  ["UPCLASS_ACCOUNT_ORIGIN is read", /process\.env\.UPCLASS_ACCOUNT_ORIGIN\b/],
  ["the account store is opened", /\bnew\s+Accounts\s*\(/],
  ["Novice character entry is built", /\bnew\s+CharacterEntry\s*\(/],
  ["createServer gets the account setup", /\bcreateServer\s*\([^;]*\baccountSetup\s*\(/],
  ["shutdown closes the account store", /\bonShutdown\s*\([\s\S]*?\baccounts\?\.close\s*\(\s*\)/],
];

function wiringGaps(source: string): string[] {
  return WIRING.filter(([, pattern]) => !pattern.test(source)).map(([what]) => what);
}

test("G17.31 src/index.ts ต่อระบบบัญชี (UPCLASS_ACCOUNTS=1) และทางเข้า Novice (UPCLASS_NOVICE_ENTRY=1) ครบทุกจุด", () => {
  assert.deepEqual(wiringGaps(readFileSync(INDEX, "utf8")), []);
});

test("G17.31 ตัวตรวจจับรุ่นที่พังตอนรวม G7.98 ได้: ไม่มีบัญชี ไม่เปิด Novice", () => {
  // The shape 7b474ae7 left behind: no account imports, no Novice switch, createServer without accountSetup.
  const broken = [
    'import { createServer } from "./app.ts";',
    "const durable = createDurableServices(saveFile);",
    "const server = createServer(services, betaOn ? betaServerSetup(beta) : undefined);",
    "server.onShutdown(async () => { await services.save.close(); });",
  ].join("\n");
  assert.equal(wiringGaps(broken).length, WIRING.length);
  // An import alone does not count as switching Novice mode on.
  const importOnly = readFileSync(INDEX, "utf8").replace(/^(?!\s*import\b)(.*)\benableAccountNoviceMode\s*\(\s*\)/m, "$1/* removed */");
  assert.deepEqual(wiringGaps(importOnly), ["Novice mode is switched on (a call, not only the import)"]);
});
