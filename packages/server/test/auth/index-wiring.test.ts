// (G17.31 แชมป์ 22 ธ.ค. 2026) src/index.ts ต้องต่อระบบบัญชีและทางเข้า Novice ไว้เสมอ
// ตอนรวม G7.98 (cherry-pick 7b474ae7) ไฟล์นี้ถูกแทนทั้งไฟล์ด้วยรุ่นเก่า: บัญชีหาย และไม่เคยเปิดโหมด Novice
// typecheck และเทสต์อื่นไม่จับ เพราะทุกเทสต์ประกอบเซิร์ฟเวอร์เอง ไม่ได้ผ่าน index.ts
// index.ts เปิดพอร์ตเกมจริงตอน import จึงตรวจจากซอร์ส: แต่ละข้อคือการต่อสายหนึ่งจุด เว้นวรรคต่างได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const INDEX = new URL("../../src/index.ts", import.meta.url);
// (G7.104 แชมป์ 22 ธ.ค.) index.ts อ่าน Novice/บัญชีผ่าน server-switches.ts (ชุดเดียวกับเซิร์ฟเวอร์ e2e/playtest)
// จุดอ่าน env และการเปิดโหมด Novice ย้ายไปไฟล์นั้น: ตรวจทั้งสองไฟล์ (index.ts ต้องเรียก helper · helper ต้องทำครบ)
const SWITCHES = new URL("../../src/server-switches.ts", import.meta.url);

/** One required wiring point of the live server: what it does, and a whitespace-tolerant pattern. */
const WIRING: readonly (readonly [string, RegExp])[] = [
  ["import Accounts", /import\s*\{[^}]*\bAccounts\b[^}]*\}\s*from\s*"\.\/auth\/accounts\.ts"/],
  ["import accountSetup", /import\s*\{[^}]*\baccountSetup\b[^}]*\}\s*from\s*"\.\/auth\/setup\.ts"/],
  ["import CharacterEntry", /import\s*\{[^}]*\bCharacterEntry\b[^}]*\}\s*from\s*"\.\/auth\/character-entry\.ts"/],
  ["import the server switches", /import\s*\{[^}]*\bserverSwitchesFromEnv\b[^}]*\bapplyServerSwitches\b|import\s*\{[^}]*\bapplyServerSwitches\b[^}]*\bserverSwitchesFromEnv\b/],
  ["switches are read from env", /^(?!\s*import\b).*\bserverSwitchesFromEnv\s*\(\s*\)/m],
  ["switches are applied, Novice mode included (a call, not only the import)", /^(?!\s*import\b).*\bapplyServerSwitches\s*\(\s*switches\s*\)/m],
  ["accounts come from the switches", /\bauthOn\s*=\s*switches\.accounts\b/],
  ["account origin comes from the switches", /\baccountOrigin\s*=\s*switches\.accountOrigin\b/],
  ["Novice entry comes from the switches", /\bnoviceEntry\s*=\s*switches\.noviceEntry\b/],
  ["the account store is opened", /\bnew\s+Accounts\s*\(/],
  ["Novice character entry is built", /\bnew\s+CharacterEntry\s*\(/],
  ["createServer gets the account setup", /\bcreateServer\s*\([^;]*\baccountSetup\s*\(/],
  // (G11.103 G11.104) ไม่ต่อสาย = ปุ่มกรอกโค้ดไม่ขึ้น และรางวัลชวนเพื่อนไม่ถูกส่ง
  ["codes are started and given to the account setup", /^(?!\s*import\b).*\bcodes\s*=\s*accounts\s*\?\s*startRedeemCodes\s*\(\s*accounts\s*\)[\s\S]*\baccountSetup\s*\([^;]*\bcodes\s*[,)]/m],
  // (G15.70) การตั้งค่าของผู้เล่นอยู่กับบัญชี
  ["player settings are started and given to the account setup", /^(?!\s*import\b).*\bsettings\s*=\s*accounts\s*\?\s*new\s+PlayerSettings\s*\(\s*accounts\s*\)[\s\S]*\baccountSetup\s*\([^;]*\bsettings\s*[,)]/m],
  ["the old link is set up and given to the account setup", /^(?!\s*import\b).*\bmoved\s*=\s*accounts\s*\?\s*movedSiteFrom\s*\([\s\S]*\bsetMovedSite\s*\(\s*moved\s*\)[\s\S]*\baccountSetup\s*\([^;]*\bmoved\s*\)/m],
  ["shutdown closes the account store", /\bonShutdown\s*\([\s\S]*?\baccounts\?\.close\s*\(\s*\)/],
  // (G18.76 แชมป์ ทีม H) ตัวกวาดผลเก็บของที่ล้ม: ไม่ต่อสาย = ไม่เคยกวาด · ต้องหยุดก่อนปิดไฟล์เซฟ
  ["import startPickupSweeper", /import\s*\{[^}]*\bstartPickupSweeper\b[^}]*\}\s*from\s*"\.\/persistence\/pickup-sweeper\.ts"/],
  ["the failed-pickup sweeper is started on the save", /^(?!\s*import\b).*\bstartPickupSweeper\s*\(\s*durable\.save\s*\)/m],
  ["shutdown stops the failed-pickup sweeper before the save closes", /\bonShutdown\s*\([\s\S]*?\bpickupSweeper\.stop\s*\(\s*\)[\s\S]*?\bsave\.close\s*\(/],
];

function wiringGaps(source: string): string[] {
  return WIRING.filter(([, pattern]) => !pattern.test(source)).map(([what]) => what);
}

/** What server-switches.ts itself must do for index.ts: read the env switches and switch Novice mode on. */
const HELPER: readonly (readonly [string, RegExp])[] = [
  ["import enableAccountNoviceMode", /import\s*\{[^}]*\benableAccountNoviceMode\b[^}]*\}\s*from\s*"\.\/growth\/novice-mode\.ts"/],
  ["UPCLASS_NOVICE_ENTRY=1 is read", /\benv\.UPCLASS_NOVICE_ENTRY\s*===\s*"1"/],
  ["Novice entry refuses to start without accounts", /noviceEntry\s*&&\s*!accounts\s*\)\s*throw\b/],
  ["Novice mode is switched on (a call, not only the import)", /^(?!\s*import\b).*\benableAccountNoviceMode\s*\(\s*\)/m],
  ["UPCLASS_ACCOUNTS=1 is read", /\benv\.UPCLASS_ACCOUNTS\s*===\s*"1"/],
  ["UPCLASS_ACCOUNT_ORIGIN is read", /\benv\.UPCLASS_ACCOUNT_ORIGIN\b/],
  ["accounts refuse to start without an origin", /accounts\s*&&\s*!accountOrigin\s*\)\s*throw\b/],
];

function helperGaps(source: string): string[] {
  return HELPER.filter(([, pattern]) => !pattern.test(source)).map(([what]) => what);
}

test("G17.31 src/index.ts ต่อระบบบัญชี (UPCLASS_ACCOUNTS=1) และทางเข้า Novice (UPCLASS_NOVICE_ENTRY=1) ครบทุกจุด", () => {
  assert.deepEqual(wiringGaps(readFileSync(INDEX, "utf8")), []);
  assert.deepEqual(helperGaps(readFileSync(SWITCHES, "utf8")), []);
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
  // An import alone does not count as applying the switches (which is what switches Novice mode on).
  const importOnly = readFileSync(INDEX, "utf8").replace(/^(?!\s*import\b)(.*)\bapplyServerSwitches\s*\(\s*switches\s*\)/m, "$1/* removed */");
  assert.deepEqual(wiringGaps(importOnly), ["switches are applied, Novice mode included (a call, not only the import)"]);
  // The same inside the helper: importing enableAccountNoviceMode without calling it is caught.
  const helperImportOnly = readFileSync(SWITCHES, "utf8").replace(/^(?!\s*import\b)(.*)\benableAccountNoviceMode\s*\(\s*\)/m, "$1/* removed */");
  assert.deepEqual(helperGaps(helperImportOnly), ["Novice mode is switched on (a call, not only the import)"]);
});
