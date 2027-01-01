// (G11.117 G11.118 แชมป์ ทีม G) ป้ายแบ่ง EXP ตามเลเวลและระยะ และบัฟปาร์ตี้ · หน้าต่างตัวจริงบนหน้าเว็บจำลอง
import "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { PartyMemberView, PartyView } from "@upclass/shared";
import { PARTY_BONUSES, PARTY_SHARE, PARTY_SHARE_NONE_GAP, partyBonus, partySharePct } from "@upclass/shared/data/party.ts";
import { BONUS_TH, bonusRows, bonusTip, onlineCount, shareNote, shareRule, withShare } from "../src/logic/party-bonus.ts";
import { hudRows, memberRows } from "../src/logic/party.ts";
const { MemberMenu, PartyFrame, PartyWindow } = await import("../src/ui/party-ui.ts");
const { BoostStrip } = await import("../src/ui/boost-strip.ts");

/* eslint-disable @typescript-eslint/no-explicit-any */
const member = (playerId: string, over: Partial<PartyMemberView> = {}): PartyMemberView => ({
  playerId, name: playerId.toUpperCase(), level: 20, jobLevel: 1, hp: 100, maxHp: 100, mp: 50, maxMp: 50, mapId: "meadow-01",
  online: true, down: false, downAt: 0, leader: false, following: "", joinedAt: 0, ...over,
});
const party = (members: PartyMemberView[], exp: "equal" | "contribution" | "killer" = "equal"): PartyView => ({
  partyId: "p1", leaderId: "a", max: 5, rules: { exp, loot: "personal", version: 1 }, members: members.map((m) => ({ ...m, leader: m.playerId === "a" })), pending: [],
});
const rowsOf = (view: PartyView, at: Record<string, { x: number; y: number }> = {}) => {
  const posOf = (id: string) => at[id] ?? { x: 0, y: 0 };
  return withShare(memberRows(view, { selfId: "a", mapId: "meadow-01", serverNow: 0, selfPos: posOf("a"), posOf, mapName: (id) => id }), view, posOf("a"), posOf);
};
const near = { self: { x: 0, y: 0 }, mate: { x: 100, y: 0 } };
const mate = (level: number, over = {}) => ({ self: false, online: true, here: true, level, ...over });

test("G11.117 ป้ายบอกส่วนแบ่งตามตารางกลาง: เต็ม ลด ไม่แบ่ง", () => {
  for (let gap = 0; gap <= 25; gap++) {
    for (const level of [30 - gap, 30 + gap]) {
      const n = shareNote("equal", 30, mate(level), near)!;
      assert.equal(n.pct, partySharePct(30, level));
      assert.equal(n.pct === 0, gap >= PARTY_SHARE_NONE_GAP, `ห่าง ${gap}`);
      assert.equal(n.text, n.pct === 100 ? "แบ่ง EXP เต็ม" : n.pct ? `แบ่ง EXP ${n.pct}% · เลเวลห่าง ${gap}` : `ไม่แบ่ง EXP · เลเวลห่าง ${gap}`);
      assert.ok(n.hint.includes(BONUS_TH.own), "บอกเสมอว่ามอนที่ตีเองได้ตามปกติ");
    }
  }
  assert.equal(shareNote("equal", 30, mate(21), near)!.text, "แบ่ง EXP 60% · เลเวลห่าง 9");
});

test("G11.117 ไกลเกินไปและคนละแผนที่ไม่แบ่ง · เลเวลห่างมากบอกเลเวลก่อน", () => {
  const at = (x: number) => ({ self: { x: 0, y: 0 }, mate: { x, y: 0 } });
  assert.equal(shareNote("equal", 20, mate(20), at(PARTY_SHARE.reach))!.pct, 100);
  assert.deepEqual([shareNote("equal", 20, mate(20), at(PARTY_SHARE.reach + 1))!.pct, shareNote("equal", 20, mate(20), at(PARTY_SHARE.reach + 1))!.text], [0, "ไม่แบ่ง EXP · ไกลเกินไป"]);
  assert.equal(shareNote("equal", 20, mate(20, { here: false }), near)!.text, "ไม่แบ่ง EXP · คนละแผนที่");
  assert.equal(shareNote("equal", 20, mate(40, { here: false }), near)!.text, "ไม่แบ่ง EXP · เลเวลห่าง 20");
});

test("G11.117 ไม่มีป้าย: ตัวเอง ออฟไลน์ และกติกาที่ไม่ได้แบ่งเท่ากัน", () => {
  assert.equal(shareNote("equal", 20, mate(20, { self: true }), near), undefined);
  assert.equal(shareNote("equal", 20, mate(20, { online: false, here: false }), near), undefined);
  for (const mode of ["contribution", "killer"] as const) assert.equal(shareNote(mode, 20, mate(40), near), undefined);
});

test("G11.117 บรรทัดกติกาอ่านเลขจากตาราง", () => {
  for (const mode of ["equal", "killer"] as const) for (const n of [PARTY_SHARE_NONE_GAP, PARTY_SHARE.fullGap, `${PARTY_SHARE.stepPct}%`]) assert.ok(shareRule(mode).includes(String(n)));
  assert.match(shareRule("contribution"), /เลเวลที่ห่างกันไม่มีผล/);
  const source = readFileSync(new URL("../src/logic/party-bonus.ts", import.meta.url), "utf8").replace(/^\/\/.*$/gm, "");
  assert.doesNotMatch(source, /\b(900|15|18)\b|\+5%/, "ไม่เขียนตัวเลขกติกาซ้ำ");
});

test("G11.118 บัฟขึ้นตรงกับที่เซิร์ฟเวอร์ให้ และบอกว่าขาดอีกกี่คน", () => {
  for (let online = 0; online <= 5; online++) {
    const rows = bonusRows(online, online), b = partyBonus(online);
    assert.deepEqual(rows.map((r) => r.on), [b.carryPct > 0, b.dropPct > 0]);
    rows.forEach((r, i) => assert.equal(r.text, r.on ? "ได้แล้ว" : `ขาดอีก ${PARTY_BONUSES[i]!.members - online} คน`));
    assert.equal(!!bonusTip(online), rows.some((r) => r.on));
  }
  assert.equal(bonusRows(5, 4)[1]!.text, "รอออนไลน์อีก 1 คน");
  assert.equal(bonusTip(4), `บัฟปาร์ตี้ · ออนไลน์ 4 คน\n${PARTY_BONUSES[0].name}\nครบ 5 คน: ${PARTY_BONUSES[1].name}`);
  assert.equal(bonusTip(5), `บัฟปาร์ตี้ · ออนไลน์ 5 คน\n${PARTY_BONUSES[0].name}\n${PARTY_BONUSES[1].name}`);
  assert.equal(onlineCount(party([member("a"), member("b", { online: false }), member("c")])), 2);
  assert.equal(onlineCount(null), 0);
});

const text = (e: any): string => e.textContent ?? "";
const deps = new Proxy({ mapName: (id: string) => id }, { get: (t: any, k) => t[k] ?? (() => {}) });

test("หน้าต่างปาร์ตี้: ป้ายของแต่ละคน บัฟที่ได้ และกติกาในกล่องแบ่ง EXP", () => {
  const host = document.createElement("div"), win = new PartyWindow(host, deps);
  const view = party([member("a"), member("b"), member("c", { level: 11 }), member("d", { level: 40 })]);
  win.open();
  win.setData(view, rowsOf(view, { b: { x: PARTY_SHARE.reach + 50, y: 0 } }), "a", "meadow-01", false);
  const note = (id: string) => { const c = [...host.querySelectorAll(".pty-card")].find((e: any) => e.dataset.player === id)!; return c.querySelector(".pty-share"); };
  assert.equal(note("a"), null);
  assert.deepEqual(["b", "c", "d"].map((id) => text(note(id))), ["ไม่แบ่ง EXP · ไกลเกินไป", "แบ่ง EXP 60% · เลเวลห่าง 9", "ไม่แบ่ง EXP · เลเวลห่าง 20"]);
  const bonus = host.querySelector(".pty-bonus") as any;
  assert.equal(bonus.hidden, false);
  assert.match(text(bonus), /น้ำหนักกระเป๋า \+5%.*ได้แล้ว.*โอกาสดรอปไอเทม \+5%.*ขาดอีก 1 คน/s);
  // เดินเข้ามาใกล้: ป้ายเปลี่ยนในหน้าที่เปิดอยู่
  win.setData(view, rowsOf(view), "a", "meadow-01", false);
  assert.equal(text(note("b")), "แบ่ง EXP เต็ม");
  (host.querySelector(".pty-teal") as any).click();
  assert.ok(text(host.querySelector(".pty-example p")).includes(shareRule("equal")));
  win.setData(null, [], "a", "meadow-01", false);
  assert.equal(bonus.hidden, true, "ไม่มีปาร์ตี้ = ไม่มีแถวบัฟ");
  win.destroy();
});

test("กรอบบนจอ: สัญญาณขึ้นเฉพาะคนที่ไม่ได้แบ่ง EXP และเมนูบอกเหตุผล", () => {
  const host = document.createElement("div"), frame = new PartyFrame(host, () => {});
  const view = party([member("a"), member("b"), member("c", { level: 11 }), member("d", { level: 40 }), member("e", { mapId: "town" })]);
  const rows = rowsOf(view);
  frame.update(view, rows, 1920, 1080, 85);
  const shown = [...host.querySelectorAll(".pty-hud-row")];
  assert.equal(shown.length, hudRows(rows).length);
  assert.deepEqual(shown.map((r) => !!r.querySelector(".pty-noexp")), [false, false, true, true]);
  assert.match(String(shown[2]!.getAttribute("aria-label")), /ไม่แบ่ง EXP · เลเวลห่าง 20/);
  const menu = new MemberMenu(host, { follow() {}, lead() {}, kick() {} });
  menu.open(rows[3]!, { follow: false, unfollow: false, lead: false, kick: false }, document.createElement("button"));
  assert.ok(text(host.querySelector(".pty-menu-head small")).endsWith(`ไม่แบ่ง EXP · เลเวลห่าง 20\n${BONUS_TH.own}`));
});

test("แถบบัฟ: ไอคอนบัฟปาร์ตี้ขึ้นเมื่อครบ อยู่ต่อเมื่อบัฟอื่นเปลี่ยน และหายเมื่อคนไม่พอ", () => {
  const strip = new BoostStrip(document.createElement("div"));
  const icons = () => [...strip.row.querySelectorAll("button")].filter((b: any) => b.dataset.boost === "party");
  strip.party(3);
  assert.equal(icons().length, 0);
  strip.party(4);
  strip.party(4);
  assert.equal(icons().length, 1);
  strip.update({ remaining: { pack: 60_000 }, claimed: true }, () => {}, () => {});
  assert.equal(icons().length, 1, "บัฟอื่นเปลี่ยน ไอคอนปาร์ตี้ยังอยู่");
  assert.equal(strip.row.querySelectorAll("button").length, 2);
  strip.party(5);
  assert.equal(icons()[0]!.getAttribute("aria-label"), bonusTip(5));
  assert.equal(text(icons()[0]!.querySelector("b")), "5");
  strip.party(0);
  assert.equal(icons().length, 0);
  strip.destroy();
});

test("ฉากส่งจำนวนคนออนไลน์ให้แถบบัฟทุกครั้งที่ปาร์ตี้เปลี่ยน", () => {
  const source = readFileSync(new URL("../src/scenes/party-control.ts", import.meta.url), "utf8");
  assert.match(source, /onSnapshot\([^]*?setPartyBuff\?\.\(onlineCount\(this\.view\)\)[^]*?\n  \}/);
  assert.match(source, /withShare\(/);
});
