// (G1.27 · แชมป์ ทีม G 22 ธ.ค. 2026) ปุ่มออกจากเกมในหน้าตั้งค่า: เมื่อไรขึ้น "กลับหน้าเลือกตัวละคร" และ "ออกจากระบบ"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gameExits, logoutHref } from "../src/logic/account-exit.ts";

const novice = { enabled: true, authenticated: true, characterEntry: true, username: "np_test" };

test("G1.27 account Novice entry shows both back-to-select and logout", () => {
  assert.deepEqual(gameExits(undefined, novice), { select: true, logout: true });
  // เซิร์ฟเวอร์ Novice ปิดคลาสทดลองเสมอ (/beta ตอบ trialClasses ไม่จริง) ปุ่มก็ยังขึ้น
  assert.deepEqual(gameExits({ trialClasses: false }, novice), { select: true, logout: true });
});

test("G1.27 trial-class beta keeps back-to-select exactly as before, with no logout when accounts are off", () => {
  assert.deepEqual(gameExits({ trialClasses: true }, undefined), { select: true, logout: false });
  assert.deepEqual(gameExits({ trialClasses: true }, { enabled: false, authenticated: false }), { select: true, logout: false });
  assert.deepEqual(gameExits({ trialClasses: true }, { enabled: true, authenticated: true }), { select: true, logout: true });
});

test("G1.27 accounts without a character stage offer logout only, so the picker cannot bounce back into the game", () => {
  assert.deepEqual(gameExits(undefined, { enabled: true, authenticated: true }), { select: false, logout: true });
  assert.deepEqual(gameExits({ trialClasses: false }, { enabled: true, authenticated: true, characterEntry: false }), { select: false, logout: true });
});

test("G1.27 local game without accounts or trial classes shows neither button", () => {
  assert.deepEqual(gameExits(undefined, undefined), { select: false, logout: false });
  assert.deepEqual(gameExits({ trialClasses: false }, { enabled: false, authenticated: false }), { select: false, logout: false });
});

test("G1.27 logout needs a signed-in account", () => {
  assert.equal(gameExits(undefined, { enabled: true, authenticated: false, characterEntry: true }).logout, false);
  assert.equal(gameExits(undefined, { enabled: false, authenticated: true }).logout, false);
});

test("G1.27 in-game logout lands on the account page of the same server, with no next back into a game slot", () => {
  assert.equal(logoutHref("?port=2667&entry=1&slot=main"), "/account.html?port=2667");
  assert.equal(logoutHref("?entry=1&slot=main"), "/account.html");
  assert.equal(logoutHref(""), "/account.html");
  assert.doesNotMatch(logoutHref("?port=2667&entry=1&slot=main"), /next=/);
});

test("G1.27 settings buttons and the in-game exit handler use the same rule", () => {
  const settings = readFileSync(new URL("../src/ui/hud-windows.ts", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
  assert.match(settings, /gameExits\(info, account\)/);
  assert.match(settings, /choose\.hidden = !exits\.select/);
  assert.match(settings, /logout\.hidden = !exits\.logout/);
  assert.match(settings, /new Event\("upclass:logout"\)/);
  assert.match(main, /gameExits\(await fetchBetaInfo\(defaultEndpoint\(\)\), await accountStatus\(\)\)/);
  assert.match(main, /addEventListener\("upclass:select-character", \(\) => leaveGame\("select"\)\)/);
  assert.match(main, /addEventListener\("upclass:logout", \(\) => leaveGame\("logout"\)\)/);
  // ออกจากระบบที่เซิร์ฟเวอร์ก่อนออกจากห้อง (ไม่สำเร็จ = ยังเล่นต่อได้)
  assert.ok(main.indexOf('await accountPost("logout")') < main.indexOf("await link.leaveForPicker?.().catch"));
  assert.match(main, /location\.assign\(logoutHref\(location\.search\)\)/);
});
