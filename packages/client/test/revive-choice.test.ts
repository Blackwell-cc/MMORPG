// (G3.8) ล้มแล้วเลือก: ลุกตรงนี้ด้วยหยาดรุ่งอรุณ หรือกลับเมือง · หน้าจอถามและแสดงอย่างเดียว เซิร์ฟเวอร์ตัดสิน
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { ReviveMessage } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { blockRects, hudLayout } from "../src/art/hud/v34-layout.ts";
import { CHOICE_CARD, choiceScale, reviveCardPlace } from "../src/logic/field-revive.ts";
import { CHOICE_TEXT, dawnDropCount, REVIVE_ANSWER_MS, ReviveChoice } from "../src/logic/revive-choice.ts";

const DOWN = 1_000_000;
const TOWN = DOWN + DEATH.autoTownMs;

function setup(opts: { owned?: number; level?: number; townAt?: number; online?: boolean } = {}) {
  const sent: ReviveMessage[] = [];
  let id = 0;
  const net = { online: opts.online ?? true };
  const choice = new ReviveChoice((m) => (net.online ? (sent.push(m), true) : false), () => `r${++id}`);
  const bag = { owned: opts.owned ?? 2 };
  /** ms หลังล้ม */
  const frame = (ms: number, self: object = {}) =>
    choice.frame({ self: { level: opts.level ?? 6, downAt: DOWN, upAt: 0, townAt: opts.townAt ?? TOWN, ...self }, serverNow: DOWN + ms, now: ms, owned: bag.owned });
  return { choice, sent, frame, net, bag };
}
const reply = (m: ReviveMessage, over: object = {}) => ({ requestId: m.requestId, ok: true, mode: m.mode, expLost: 0, ...over });

test("นับถอยหลังถึงเวลากลับเมืองเองจากเซิร์ฟเวอร์ · เลขปัดขึ้น แถบเท่าเวลาที่เหลือ", () => {
  const { frame } = setup();
  assert.deepEqual(frame(0), { show: true, phase: "choose", seconds: 30, fraction: 1, owned: 2, cost: CHOICE_TEXT.cost(6), sending: undefined, problem: undefined });
  const v = frame(15_100);
  assert.ok(v?.show && v.phase === "choose");
  assert.equal(v.seconds, 15);
  assert.ok(Math.abs(v.fraction - 14_900 / 30_000) < 1e-9);
  assert.deepEqual(frame(30_000), { show: true, phase: "leaving", mode: "town" });
});

test("ไม่ได้ล้ม หรือเซิร์ฟเวอร์รุ่นเก่า (ไม่มี townAt) = ไม่ใช่หน้านี้ และไม่ส่งคำขอเด็ดขาด", () => {
  for (const self of [{ townAt: undefined }, { townAt: 0 }, { downAt: 0 }, { upAt: DOWN + 5 }]) {
    const { frame, choice, sent } = setup();
    assert.equal(frame(100, self), undefined, JSON.stringify(self));
    assert.equal(choice.choose("town", 100), false);
    assert.equal(sent.length, 0);
  }
  const none = new ReviveChoice(() => assert.fail("ห้ามส่ง"), () => "x");
  assert.equal(none.frame({ self: undefined, serverNow: 0, now: 0, owned: 1 }), undefined);
  assert.equal(none.choose("here", 0), false);
});

test("กดสองครั้งส่งครั้งเดียว · กดอีกปุ่มระหว่างรอก็ไม่ส่ง", () => {
  const { frame, choice, sent } = setup();
  frame(1000);
  assert.equal(choice.choose("here", 1000), true);
  assert.equal(choice.choose("here", 1010), false);
  assert.equal(choice.choose("town", 1020), false);
  assert.deepEqual(sent, [{ requestId: "r1", mode: "here" }]);
  const v = frame(1100);
  assert.ok(v?.show && v.phase === "choose" && v.sending === "here");
});

test("สำเร็จ = รอเซิร์ฟเวอร์เปลี่ยนสถานะ ปุ่มหาย · ลุกแล้วปิด · ล้มครั้งใหม่เลือกใหม่ได้", () => {
  const { frame, choice, sent } = setup();
  frame(1000);
  choice.choose("here", 1000);
  choice.onResult(reply(sent[0]!, { safeUntil: DOWN + 4000 }));
  assert.deepEqual(frame(1100), { show: true, phase: "leaving", mode: "here" });
  assert.equal(choice.choose("here", 1200), false);
  assert.equal(frame(1300, { downAt: 0, upAt: DOWN + 1300, townAt: 0 }), undefined);
  const again = frame(9000, { downAt: DOWN + 8000, upAt: DOWN + 1300, townAt: DOWN + 38_000 });
  assert.ok(again?.show && again.phase === "choose" && again.seconds === 29);
  assert.equal(choice.choose("town", 9000), true);
  assert.equal(sent[1]!.requestId, "r2");
  choice.onResult(reply(sent[1]!));
  // ระหว่างรอย้ายแมพ เซิร์ฟเวอร์อาจล้าง townAt แล้ว
  assert.deepEqual(frame(9100, { downAt: DOWN + 8000, upAt: DOWN + 1300, townAt: 0 }), { show: true, phase: "leaving", mode: "town" });
});

test("ถูกปฏิเสธ: บอกเหตุสั้น ๆ แล้วเลือกใหม่ได้ ด้วยรหัสใหม่", () => {
  for (const reason of ["no-item", "busy", "save-error", "bad-request", "not-down"] as const) {
    const { frame, choice, sent } = setup();
    frame(1000);
    choice.choose("here", 1000);
    choice.onResult(reply(sent[0]!, { ok: false, reason }));
    const v = frame(1100);
    assert.ok(v?.show && v.phase === "choose", reason);
    assert.equal(v.problem, CHOICE_TEXT.fail[reason]);
    assert.equal(v.sending, undefined);
    assert.equal(choice.choose("town", 1200), true, reason);
    assert.deepEqual(sent[1], { requestId: "r2", mode: "town" });
    const next = frame(1300);
    assert.ok(next?.show && next.phase === "choose" && next.problem === undefined);
  }
  const { frame, choice, sent } = setup();
  frame(1000);
  choice.choose("town", 1000);
  choice.onResult(reply(sent[0]!, { ok: false, reason: "transferring" }));
  assert.deepEqual(frame(1100), { show: true, phase: "leaving", mode: "town" });
});

test("ไม่มีคำตอบ: กดแบบเดิมส่งรหัสเดิม (เซิร์ฟเวอร์ไม่หักของซ้ำ) · คำตอบที่มาช้ายังใช้ได้ · คำตอบของคนอื่นไม่ใช้", () => {
  const { frame, choice, sent } = setup();
  frame(1000);
  choice.choose("here", 1000);
  const v = frame(1000 + REVIVE_ANSWER_MS);
  assert.ok(v?.show && v.phase === "choose" && v.problem === CHOICE_TEXT.slow && v.sending === undefined);
  assert.equal(choice.choose("here", 9500), true);
  assert.equal(sent[1]!.requestId, sent[0]!.requestId);
  choice.onResult(reply({ requestId: "other", mode: "here" }));
  assert.equal((frame(9600) as { phase: string }).phase, "choose");
  choice.onResult(reply(sent[0]!, { repeated: true }));
  assert.equal((frame(9700) as { phase: string }).phase, "leaving");
});

test("ส่งไม่ออก (หลุด) = บอกให้กดใหม่ · เซิร์ฟเวอร์ส่งกลับเมืองเอง = กำลังกลับเมือง", () => {
  const { frame, choice, sent, net } = setup({ online: false });
  frame(1000);
  assert.equal(choice.choose("town", 1000), false);
  const v = frame(1100);
  assert.ok(v?.show && v.phase === "choose" && v.problem === CHOICE_TEXT.offline);
  net.online = true;
  assert.equal(choice.choose("town", 1200), true);
  assert.equal(sent.length, 1);
  choice.onResult({ requestId: "", ok: true, mode: "town", expLost: 0, auto: true });
  assert.deepEqual(frame(1300), { show: true, phase: "leaving", mode: "town" });
});

test("กลับเมืองแล้วเสีย EXP: บอกตัวเลขจริงจากเซิร์ฟเวอร์ครั้งเดียว ทั้งที่เลือกเองและที่ครบเวลา · ไม่เสีย = ไม่บอก", () => {
  const { frame, choice, sent } = setup({ level: 60 });
  frame(1000);
  choice.choose("town", 1000);
  assert.equal(choice.onResult(reply({ requestId: "other", mode: "town" }, { expLost: 9 })), undefined, "ไม่ใช่คำขอของเรา");
  assert.equal(choice.onResult(reply(sent[0]!, { expLost: 1234 })), "ล้มแล้วกลับเมือง เสีย 1,234 EXP");
  assert.equal(choice.onResult(reply(sent[0]!, { expLost: 1234, repeated: true })), undefined, "คำตอบซ้ำไม่บอกอีก");

  const auto = setup({ level: 60 });
  auto.frame(29_000);
  assert.equal(auto.choice.onResult({ requestId: "", ok: true, mode: "town", expLost: 200, auto: true }), CHOICE_TEXT.lost(200));

  for (const over of [{}, { ok: false, reason: "busy" }] as const) {
    const free = setup();
    free.frame(1000);
    free.choice.choose("town", 1000);
    assert.equal(free.choice.onResult(reply(free.sent[0]!, over)), undefined);
  }
});

test("ไม่มีหยาดรุ่งอรุณ: กด \"ลุกตรงนี้\" ไม่ได้ กลับเมืองได้ · นับจากกระเป๋า", () => {
  const { frame, choice, sent, bag } = setup({ owned: 0 });
  frame(1000);
  assert.equal(choice.choose("here", 1000), false);
  bag.owned = dawnDropCount([{ itemTypeId: ITEM.dawnDrop, qty: 2 }, { itemTypeId: ITEM.hpPotionS, qty: 9 }, { itemTypeId: ITEM.dawnDrop, qty: 1 }]);
  assert.equal(bag.owned, 3);
  frame(1100);
  assert.equal(choice.choose("here", 1100), true);
  assert.equal(sent.length, 1);
});

test("ข้อความ: เลเวลต่ำกว่า 50 ไม่เสียอะไร · ตั้งแต่ 50 บอก EXP ที่เสียจากตารางกติกา · ร้านพริม", () => {
  assert.equal(CHOICE_TEXT.cost(49), "เลเวลต่ำกว่า 50 ล้มแล้วไม่เสียอะไรเลยค่ะ");
  assert.equal(CHOICE_TEXT.cost(50), "กลับเมืองเสีย EXP 2% · ลุกตรงนี้ไม่เสียค่ะ");
  assert.match(CHOICE_TEXT.hereNone, /ร้านพริม/);
  assert.equal(CHOICE_TEXT.town(12), "กลับเมือง (12)");
});

test("แผงมีปุ่มไม่ทับแชต เมนู และช่องลัด ทุกจอ ทุกขนาด HUD ไม่ว่าตัวเราล้มตรงไหนของจอ", () => {
  for (const [w, h] of [[1256, 881], [1280, 720], [1366, 768], [1536, 730], [1600, 900], [1920, 1080], [2560, 1440]] as const) for (const percent of [75, 85, 100, 110]) {
    const { chat, menu, hotbar } = blockRects(w, h, percent);
    const lane = { left: chat.x + chat.w + 10, right: menu.x - 10 };
    const css = hudLayout(w, h, percent).css;
    const t = choiceScale(css, lane);
    assert.ok(percent === 110 ? t > css * 0.88 : t === css, `${w}×${h} HUD ${percent}% สเกล ${t} จาก ${css}`);
    for (const x of [40, w / 2, w - 40]) for (const y of [60, h / 2, h - 60]) {
      const at = reviveCardPlace({ x, y }, w, h, t, lane);
      const where = `${w}×${h} HUD ${percent}% ล้มที่ ${x},${y}`;
      const left = at.x - (CHOICE_CARD.w / 2) * t, right = at.x + (CHOICE_CARD.w / 2) * t;
      assert.ok(left >= chat.x + chat.w && right <= menu.x, where);
      assert.ok(at.y >= 8 && at.y + CHOICE_CARD.h * t <= hotbar.y, where);
    }
  }
});

test("(G2.25) มือถือ: แผงอยู่เหนือตัวเรา ไม่ทับปุ่มมุมจอ", () => {
  for (const [w, h] of [[393, 676], [360, 640], [390, 844]] as const) {
    const lane = { left: 0, right: w };
    const t = choiceScale(0.86, lane);
    const feet = h * 0.7;
    const at = reviveCardPlace({ x: w / 2, y: feet }, w, h, t, lane, true);
    assert.ok(at.y >= 8 && at.y + CHOICE_CARD.h * t <= Math.min(feet - 60, h - 212), `${w}×${h} y=${at.y}`);
  }
});

test("ปุ่มจริง: กดด้วยแป้นพิมพ์ได้ ไม่เปิดแชต · ไม่แย่งโฟกัสเอง · ฉากส่งคำขอผ่านตัวกันซ้ำเท่านั้น", () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const card = src("ui/field-revive-card.ts");
  assert.match(card, /<button type="button"/);
  assert.match(card, /e\.key === "Enter" \|\| e\.key === " "\) e\.stopPropagation/);
  assert.match(card, /:focus-visible/);
  assert.doesNotMatch(card, /\.focus\(/);
  assert.equal(src("scenes/FieldScene.ts").match(/sendRevive/g)?.length, 1);
});
