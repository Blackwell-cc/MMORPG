// (G7.175 แชมป์ 1 ม.ค. 2027) ใบวาปกลับเมืองฝั่งหน้าเกม: แถบลัด ปุ่มใช้ ข้อความ กล่องไอเทม
import "./phaser-stub.ts";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { WARP_CALM_MS } from "@upclass/shared/data/warp.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";
import { itemFromLines, v88CategoryOf } from "../src/logic/bag-v88.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import { HotbarItems } from "../src/logic/hotbar-items.ts";
import { TH } from "../src/logic/text-th.ts";

const { PotionControl } = await import("../src/scenes/potion-control.ts");
const SCROLL = ITEM.townScroll;

function setup(over: Record<string, unknown> = {}) {
  const sent: any[] = [], notes: string[] = [], chat: string[] = [], calls: string[] = [];
  let n = 0;
  const me = { hp: 50, maxHp: 50 };
  const link: any = { status: "connected", sessionId: "me", state: { players: new Map([["me", me]]) }, sendUseItem: (m: any) => (sent.push(m), true) };
  const hud: any = { notice: (t: string) => notes.push(t), addChat: (e: any) => chat.push(e.text) };
  const host: any = {
    link, hud, scene: {}, newRequestId: () => "r" + ++n, shopNpcId: () => undefined, refreshShop() {}, applyInventory: () => calls.push("bag"),
    bag: () => [{ stackId: "s", itemTypeId: SCROLL, qty: 10 }], inField: () => true, serverNow: () => 0, selfPos: () => undefined,
    scrollWait: (left?: number) => (left === undefined ? undefined : "รอ " + left), scrollSent: () => calls.push("stop"), ...over,
  };
  return { c: new PotionControl(host), sent, notes, chat, calls, me, host };
}
const answer = (requestId: string, more: object) => ({ requestId, itemTypeId: SCROLL, ok: false, healed: 0, hpAfter: 50, readyAt: 0, inventory: { stacks: [{ stackId: "s", itemTypeId: SCROLL, qty: 9 }] }, ...more }) as any;

test("วางบนแถบลัดได้ทุกช่อง กดเลขช่องแล้วส่งครั้งเดียว หยุด AUTO · HP เต็มก็ใช้ได้ · กดรัวไม่ส่งซ้ำ", () => {
  const { c, sent, calls } = setup();
  assert.equal(c.slots.assign("9", SCROLL), true);
  assert.equal(c.useSlot("9"), true);
  assert.equal(c.useSlot("9"), false);
  assert.deepEqual(sent, [{ requestId: "r1", itemTypeId: SCROLL }]);
  assert.deepEqual(calls, ["stop"]);
  const [face] = c.slots.faces([{ itemTypeId: SCROLL, qty: 10 }], 0, 0).filter((f) => f.itemTypeId === SCROLL);
  assert.deepEqual([face!.key, face!.count, face!.dim], ["9", 10, false]);
});

test("แถบที่บันทึกไว้โหลดกลับมามีใบวาป · ไม่ลงแถบเอง · AUTO ไม่มีใบวาปในรายการยา", () => {
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  const a = new HotbarItems(storage as any);
  a.fillStarterPotions([{ itemTypeId: SCROLL, qty: 10 }]);
  assert.ok(!a.faces([], 0, 0).some((f) => f.itemTypeId === SCROLL));
  a.assign("6", SCROLL);
  assert.equal(new HotbarItems(storage as any).get("6"), SCROLL);
  assert.equal(Object.hasOwn(CONSUMABLES, SCROLL), false);
});

test("รู้แน่ว่าใช้ไม่ได้: บอกเหตุผลทันที ไม่ส่ง ไม่หยุด AUTO", () => {
  const T = TH.potion.scroll.reasons;
  for (const [over, text] of [
    [{ inField: () => false }, T["in-town"]],
    [{ bag: () => [] }, T["none-left"]],
    [{ scrollWait: () => "อีก 3 วิ" }, "อีก 3 วิ"],
  ] as const) {
    const s = setup(over);
    assert.equal(s.c.useItem(SCROLL), false);
    assert.deepEqual([s.sent, s.notes, s.calls], [[], [text], []]);
  }
  const down = setup();
  down.me.hp = 0;
  down.c.useItem(SCROLL);
  assert.deepEqual([down.sent, down.notes], [[], [T.dead]]);
});

test("คำตอบของเซิร์ฟเวอร์: ใช้ได้บอกจำนวนที่เหลือ · สู้อยู่บอกเวลา · ทุกเหตุมีข้อความของใบวาป ไม่ใช่ของยา", () => {
  const ok = setup();
  ok.c.useItem(SCROLL);
  ok.c.onUseItemResult(answer("r1", { ok: true }));
  ok.c.onUseItemResult(answer("r1", { ok: true }));
  assert.deepEqual([ok.chat, ok.notes], [[TH.potion.scroll.used(9)], []]);
  for (const reason of ["in-town", "dead", "duel", "trading", "rescuing", "none-left", "used", "not-usable", "in-combat"]) {
    const s = setup();
    s.c.useItem(SCROLL);
    s.c.onUseItemResult(answer("r1", { reason, ...(reason === "in-combat" ? { leftMs: 1200 } : {}) }));
    assert.deepEqual(s.notes, [reason === "in-combat" ? "รอ 1200" : TH.potion.scroll.reasons[reason] ?? TH.potion.scroll.fail], reason);
    assert.doesNotMatch(s.notes[0]!, /ยา/, reason);
  }
  const refused = setup();
  refused.c.useItem(SCROLL);
  assert.equal(refused.c.onRejected({ requestId: "r1", reason: "not-here" } as any), true);
  assert.deepEqual(refused.notes, [TH.potion.scroll.reasons["not-here"]]);
});

test("ต่อกลับห้องเดิม: ส่งคำขอค้างซ้ำด้วยรหัสเดิม · เข้าห้องใหม่: เลิกส่ง", () => {
  const { c, sent } = setup();
  c.useItem(SCROLL);
  c.resend();
  assert.deepEqual(sent.map((m) => m.requestId), ["r1", "r1"]);
  c.onRoomChanged();
  c.resend();
  assert.equal(sent.length, 2);
});

test("กล่องไอเทม: ติดตัวละคร บอกว่าฟรีและรอกี่วินาที ที่มาไม่ว่าง หมวดของใช้ · ภาพมีไฟล์จริง", () => {
  const card = itemCardData({ itemTypeId: SCROLL, name: "ใบวาปกลับเมือง", qty: 10 } as any, {} as any);
  assert.equal(card.name, "ใบวาปกลับเมือง");
  assert.match(card.sub!, /^ติดตัวละคร/);
  assert.match(card.lore!, /กลับเมือง.*ไม่เสียเหรียญ/);
  assert.ok(card.lore!.includes(`${WARP_CALM_MS / 1000} วินาที`));
  assert.equal(card.sellPrice, undefined);
  assert.deepEqual(itemFromLines(SCROLL), [TH.v88.origin.starter]);
  assert.equal(v88CategoryOf(SCROLL), "use");
  const icon = pickItemIcon(SCROLL, 64);
  assert.ok(icon.kind === "art");
  const file = fileURLToPath(new URL("../public" + icon.url, import.meta.url));
  assert.ok(existsSync(file));
  assert.deepEqual([readFileSync(file).readUInt32BE(16), readFileSync(file).readUInt32BE(20)], [256, 256]);
});

test("กระเป๋ามีปุ่มใช้ กดแล้วปิดกระเป๋า · ดับเบิลคลิกเปิดกล่องก่อน ไม่ใช้ทันที", () => {
  const src = readFileSync(fileURLToPath(new URL("../src/ui/bag-v88.ts", import.meta.url)), "utf8");
  assert.match(src, /equipBtn\.textContent = TH\.potion\.scroll\.use/);
  assert.match(src, /if \(this\.actions\.useTownScroll\?\.\(\)\) this\.close\(\);/);
  assert.match(src, /isStatResetCard\(line\.itemTypeId\) \|\| line\.itemTypeId === ITEM\.townScroll\) \{\s+this\.openDetail/);
});
