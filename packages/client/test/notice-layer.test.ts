// G8.37 (แชมป์ ทีม G 23 ธ.ค. 2026): ข้อความกลางบน (hud.notice) ถูกหน้าต่างใหญ่ทับ ผู้เล่นไม่เห็น "กระเป๋าเต็ม" "เหรียญไม่พอ"
// สาเหตุ: ข้อความอยู่ใน .ahud (z-index 1 เป็นชั้นของตัวเอง) ลูกข้างในขึ้นเหนือหน้าต่าง z 6–50 ไม่ได้
// แก้: ข้อความมีชั้นของตัวเองถัดจาก HUD (.ahud.ahud-top) · กล่องที่ต้องตอบเปิดอยู่ = กลับลงชั้น HUD เดิม
// assets.ts อ่าน import.meta.env ตอนโหลด นำเข้าใน node ไม่ได้ จึงอ่านกฎ CSS จากไฟล์ต้นฉบับ · ลำดับจริงบนจอตรวจในเบราว์เซอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { InteractionEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { ANSWER_BOXES, answerBoxOpen, NOTICE_LAYER_Z } from "../src/logic/notice-layer.ts";
import { TH } from "../src/logic/text-th.ts";
import { StorageControl } from "../src/scenes/storage-control.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const hudCss = src("art/hud/assets.ts");
const hudTs = src("art/hud/art-hud.ts");

/** กฎ CSS บรรทัดเดียวที่ขึ้นต้นด้วยตัวเลือกนี้ */
function rule(text: string, selector: string): string {
  const found = text.split(/\r?\n/).filter((l) => l.startsWith(`${selector}{`));
  assert.equal(found.length >= 1, true, `กฎ ${selector}`);
  return found[0]!;
}
const zOf = (r: string): number => {
  const m = /(?:\{|;)\s*z-index:\s*(-?\d+)/.exec(r);
  assert.ok(m, r);
  return Number(m[1]);
};

/** หน้าต่างที่เคยทับข้อความ (ชั้นจากไฟล์จริง) */
const WINDOWS: Array<[string, string, string]> = [
  ["ร้าน กระเป๋า คราฟต์ (D2)", "ui/shop-d2.ts", ".d2"],
  ["คลัง", "ui/storage-window.ts", ".sta-win"],
  ["บทสนทนา NPC", "ui/town-panels.ts", ".tdlg"],
  ["กระดานเควส", "ui/town-panels.ts", ".tboard"],
  ["ปาร์ตี้", "ui/party-ui.ts", ".pty-win"],
  ["เพื่อน", "ui/social-ui.ts", ".frd-panel"],
  ["แผนที่ใหญ่", "ui/world-map.ts", ".wmap"],
];
/** จอที่ข้อความต้องไม่ทับ */
const SCREENS: Array<[string, number]> = [
  ["จอโหลดแผนที่ #arrival", zOf(src("ui/loading.css").split("#arrival {")[1]!.split("}")[0]!.replace(/\n/g, ";").replace(/^/, "{"))],
  ["หน้าตั้งชื่อ .nm-root", zOf(src("ui/creator-style.css").split(".nm-root {")[1]!.split("}")[0]!.replace(/\n/g, ";").replace(/^/, "{"))],
  ["จอย้ายแมพ .tswitch", zOf(rule(src("ui/town-panels.ts"), ".tswitch"))],
  ["หน้าเข้าเกม .bg-root", zOf(rule(src("ui/beta-gate.ts"), ".bg-root"))],
];

test("G8.37 ชั้นข้อความ: เหนือหน้าต่างทุกบาน (ร้าน กระเป๋า คราฟต์ คลัง เควส ปาร์ตี้ เพื่อน แผนที่) · ใต้จอโหลด ตั้งชื่อ ย้ายแมพ เข้าเกม", () => {
  for (const [name, file, sel] of WINDOWS) assert.ok(NOTICE_LAYER_Z > zOf(rule(src(file), sel)), `${name} ${sel}`);
  for (const [name, z] of SCREENS) assert.ok(NOTICE_LAYER_Z < z, `${name} z ${z}`);
});

test("G8.37 CSS: ชั้นข้อความใช้ .ahud เดิม (ไม่รับคลิก ฟอนต์ ขนาด) ยกเป็น NOTICE_LAYER_Z · กล่องที่ต้องตอบเปิด = กลับชั้น HUD 1", () => {
  const hud = rule(hudCss, ".ahud");
  assert.match(hud, /pointer-events:none/, "ข้อความไม่บังคลิก");
  assert.equal(zOf(hud), 1);
  assert.equal(rule(hudCss, ".ahud.ahud-top"), ".ahud.ahud-top{z-index:${NOTICE_LAYER_Z}}");
  assert.equal(zOf(rule(hudCss, ".ahud.ahud-top.ahud-under")), 1);
  assert.doesNotMatch(rule(hudCss, ".ahud-notice"), /pointer-events:auto/);
});

test("G8.37 art-hud: กล่องข้อความอยู่ในชั้นของตัวเอง (ไม่ใช่ใน HUD) ข้างๆ HUD · ขนาด --t ตาม HUD · ลบตอนปิดฉาก", () => {
  assert.match(hudTs, /this\.noticeLayer = el\("div", "ahud ahud-top", this\.host\);/);
  assert.match(hudTs, /this\.noticeBox = el\("div", "ahud-notices", this\.noticeLayer\);/);
  assert.doesNotMatch(hudTs, /el\("div", "ahud-notices", this\.root\)/);
  assert.match(hudTs, /this\.noticeLayer\.style\.setProperty\("--t", String\(L\.css\)\);/);
  assert.match(hudTs, /this\.noticeLayer\.remove\(\);/);
  assert.match(hudTs, /this\.noticeLayer\.classList\.toggle\("ahud-under", answerBoxOpen\(document\)\);/);
  assert.match(hudTs, /if \(this\.notices\.length\) this\.orderNotices\(\);/, "ตรวจทุกเฟรมเฉพาะตอนมีข้อความ");
});

test("G8.37 กล่องที่ต้องตอบ: นับเฉพาะที่แสดงบนจอ · ซ่อนอยู่ไม่นับ", () => {
  const doc = (rects: number[]) => ({
    querySelectorAll: (sel: string) => {
      assert.equal(sel, ANSWER_BOXES);
      return rects.map((n) => ({ getClientRects: () => ({ length: n }) })) as never;
    },
  });
  assert.equal(answerBoxOpen(doc([])), false);
  assert.equal(answerBoxOpen(doc([0, 0])), false, "กล่องยืนยันที่ hidden อยู่");
  assert.equal(answerBoxOpen(doc([0, 1])), true);
  for (const s of ['[role="alertdialog"]', '[aria-modal="true"]', ".frd-shade", ".pty-invite-card", ".pty-confirm"]) assert.ok(ANSWER_BOXES.includes(s), s);
  // กล่องยืนยันที่มีอยู่ใช้เครื่องหมายเหล่านี้จริง
  assert.match(src("ui/party-ui.ts"), /box\.setAttribute\("role", "alertdialog"\)/);
  assert.match(src("ui/storage-window.ts"), /card\.setAttribute\("role", "alertdialog"\)/);
  assert.match(src("ui/chat-panel.ts"), /box\.setAttribute\("aria-modal", "true"\)/);
});

// ---------- คลัง: ข้อความในหน้าต่างอยู่แล้ว ไม่ซ้ำกลางจอ ----------

function storage(windowShows: boolean | undefined) {
  const notices: string[] = [];
  const ctl = new StorageControl({
    link: { status: "connected", sendStorageDeposit: () => true, sendStorageWithdraw: () => true } as never,
    hud: { notice: (text: string) => notices.push(text) } as never,
    newRequestId: () => "r1",
    applyInventory: () => {},
    bagLines: () => [{ stackId: "w", itemTypeId: ITEM.coin, qty: 5 }],
    bagCapacity: 200,
  });
  if (windowShows !== undefined) ctl.onChange(() => windowShows);
  const talk: InteractionEvent = { requestId: "t", targetId: STORAGE_NPC_ID, kind: "talk", storage: { maxSlots: 4, stacks: [] } };
  ctl.onInteraction(talk);
  ctl.requestDeposit("w", 1); // เงินฝากไม่ได้ → แจ้งเตือน
  return notices;
}

test("G8.37 คลัง: หน้าต่างแสดงข้อความที่แถวปุ่มแล้ว = ไม่ซ้ำกลางจอ · หน้าต่างปิดหรือไม่ได้แสดง = กลางจอเหมือนเดิม", () => {
  assert.deepEqual(storage(true), [], "หน้าต่างเปิดและแสดงข้อความ");
  assert.deepEqual(storage(false), [TH.storage.wallet], "หน้าต่างปิด");
  assert.deepEqual(storage(undefined), [TH.storage.wallet], "ยังไม่มีหน้าต่าง");
  const win = src("ui/storage-window.ts");
  assert.match(win, /return view\.message !== undefined && this\.saidId === view\.message\.id;/);
  assert.match(win, /if \(say\) this\.saidId = say\.id;/);
});
