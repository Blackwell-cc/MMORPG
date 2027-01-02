import {PINE_ROLES} from "@upclass/shared/data/pine-gear.ts";
import { PLUM_ROLES } from "@upclass/shared/data/plum-gear.ts";
import { RING_ROLES } from "@upclass/shared/data/moon-storm-gear.ts";
import { WIND_ROLES } from "@upclass/shared/data/windward-gear.ts";
import type { EquipmentClass } from "@upclass/shared/data/equipment.ts";
// อุปกรณ์ขั้น B ฝั่งเครื่องผู้เล่น (ตรรกะล้วน ไม่มี DOM/Phaser) · Session B 14 ธันวาคม 2026
// ตารางสวมได้ · หมวดของอุปกรณ์ในกระเป๋า V88 · ข้อความไทยครบทุกเหตุ · ตัวส่ง/รับคำขอสวม/ถอด (ส่งครั้งละ 1 คำขอ ผลซ้ำไม่แจ้งซ้ำ ส่งซ้ำด้วยรหัสเดิม)
// เลเวลต่ำสุดเป็นค่าทดลอง ยังไม่อนุมัติ เทสต์อ่านจากตาราง
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquipFailReason, EquipResult, InventorySnapshot, RejectedEvent } from "@upclass/shared";
import { classHatRole, EQUIPMENT, EQUIPMENT_ITEM_IDS, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { equipStateOf } from "../src/logic/equip.ts";
import { v88CategoryOf } from "../src/logic/bag-v88.ts";
import { TH } from "../src/logic/text-th.ts";
import { EquipControl } from "../src/scenes/equip-control.ts";

test("equipStateOf: ไม่ใช่อุปกรณ์ = none · ไม่รู้เลเวล = ok (ให้เซิร์ฟเวอร์ตัดสิน) · เลเวลต่ำกว่าขั้น = low · เท่ากับขั้น = ok", () => {
  assert.deepEqual(equipStateOf(ITEM.slimeJelly, 99), { kind: "none" });
  assert.deepEqual(equipStateOf(undefined, 99), { kind: "none" });
  assert.deepEqual(equipStateOf("toString", 99), { kind: "none" });
  const def = equipmentOf(ITEM.trackerSword)!;
  assert.deepEqual(equipStateOf(ITEM.trackerSword, undefined), { kind: "ok", slot: def.slot, minLevel: def.minLevel });
  assert.equal(equipStateOf(ITEM.trackerSword, def.minLevel - 1).kind, "low");
  assert.equal(equipStateOf(ITEM.trackerSword, def.minLevel).kind, "ok");
  for (const id of EQUIPMENT_ITEM_IDS) {
    const d = EQUIPMENT[id]!;
    if(id.startsWith("wc-lion-")||id.startsWith("wc-drake-")||id.startsWith("ec-berserker-")||id.startsWith("sr-50-")){assert.equal(equipStateOf(id,99,"warrior").kind,"restricted",id);continue;}
    if(id.startsWith("sb-gear-"))for(const other of ["warrior","mage","archer","assassin","cleric"] as const)assert.equal(equipStateOf(id,99,other).kind,"restricted",id+" "+other);
    const role = id.startsWith("sb-gear-") ? "soul-binder" : ((RING_ROLES[id] ?? PLUM_ROLES[id] ?? PINE_ROLES[id] ?? WIND_ROLES[id])?.[0] as EquipmentClass|undefined) ?? classHatRole(id) ?? (d.hand === "quiver" || d.hand === "bow" ? "archer" : d.hand === "staff" || d.hand === "spellbook" ? "mage" : d.hand === "dagger" || d.hand === "offDagger" ? "assassin" : "warrior");
    // เลเวลผู้เล่นเริ่มที่ 1: ชิ้นเลเวล 1 สวมได้ทันที ชิ้นอื่นต่ำกว่าขั้น 1 เลเวล = low
    assert.equal(equipStateOf(id, Math.max(1, d.minLevel - 1), role).kind, d.minLevel > 1 ? "low" : "ok", id);
    assert.equal(equipStateOf(id, d.minLevel, role).kind, "ok", id);
  }
});

test("หมวดในกระเป๋า V88: ดาบ = อาวุธ · โล่ เสื้อ กางเกง หมวก = อุปกรณ์ (ไม่ตกไปอยู่ ของดรอป) · ของเดิมไม่เปลี่ยน", () => {
  for (const id of EQUIPMENT_ITEM_IDS) assert.equal(v88CategoryOf(id), ["staff","bow","sword","dagger","scythe"].includes(EQUIPMENT[id]?.hand??"") ? "weapon" : "gear", id);
  assert.equal(v88CategoryOf(ITEM.slimeJelly), "drop");
  assert.equal(v88CategoryOf(ITEM.hpPotionS), "use");
});

test("ข้อความไทย: มีข้อความของทุกเหตุที่เซิร์ฟเวอร์ตอบ · equipTip ไม่บอกว่าระบบยังไม่เปิด", () => {
  const reasons: EquipFailReason[] = ["not-found", "not-equippable", "level-too-low", "dead", "bag-full", "slot-empty"];
  for (const r of reasons) assert.ok(TH.equip.reasons[r], r);
  assert.doesNotMatch(TH.v88.equipTip, /ยังไม่เปิด/);
  assert.match(TH.equip.levelTooLow(5), /5/);
  assert.match(TH.equip.needLevel(10), /10/);
});

// ---------- EquipControl ----------

function harness(opts: { connected?: boolean } = {}) {
  const sent: Array<{ type: string; msg: Record<string, unknown> }> = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const applied: InventorySnapshot[] = [];
  const sounds: string[] = [];
  const bag = new Map([["s1", ITEM.travelerSword], ["s2", ITEM.travelerShield]]);
  const equipped = new Map<string, string>([["head", ITEM.leatherCap]]);
  let n = 0;
  const link = {
    status: opts.connected === false ? "connecting" : "connected",
    sendEquip: (msg: Record<string, unknown>) => (sent.push({ type: "equip", msg }), true),
    sendUnequip: (msg: Record<string, unknown>) => (sent.push({ type: "unequip", msg }), true),
  };
  const ctl = new EquipControl({
    link: link as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }) } as never,
    newRequestId: () => `r${++n}`,
    applyInventory: (s) => applied.push(s),
    ownItemType: (id) => bag.get(id),
    equippedType: (slot) => equipped.get(slot),
    sound: (k) => sounds.push(k),
  });
  return { ctl, sent, notices, applied, sounds };
}
const result = (over: Partial<EquipResult> & { requestId: string }): EquipResult => ({ ok: true, inventory: { stacks: [], equipped: [] }, ...over });

test("ส่งสวม: ส่งครั้งละ 1 คำขอ (ค้างอยู่ไม่ส่งซ้อน) · กองที่ไม่รู้จัก/ไม่ได้เชื่อมต่อไม่ส่ง", () => {
  const h = harness();
  assert.equal(h.ctl.requestEquip("nope"), false);
  assert.equal(h.ctl.requestEquip("s1"), true);
  assert.equal(h.ctl.requestEquip("s2"), false, "มีคำขอค้าง");
  assert.equal(h.ctl.requestUnequip("head"), false, "มีคำขอค้าง");
  assert.deepEqual(h.sent, [{ type: "equip", msg: { requestId: "r1", stackId: "s1" } }]);
  const off = harness({ connected: false });
  assert.equal(off.ctl.requestEquip("s1"), false);
  assert.equal(off.sent.length, 0);
  assert.equal(off.notices.length, 1);
});

test("G7.205 ช่องประดับที่เลือกไปกับคำขอ และไปกับการส่งซ้ำหลังหลุด", () => {
  const h = harness();
  assert.equal(h.ctl.requestEquip("s1", undefined, "accessory-2"), true);
  h.ctl.resend();
  const msg = { requestId: "r1", stackId: "s1", slot: "accessory-2" };
  assert.deepEqual(h.sent, [{ type: "equip", msg }, { type: "equip", msg }]);
});

test("ผลสำเร็จ: แทนที่กระเป๋าทั้งใบ แจ้งครั้งเดียว · ผลซ้ำไม่แจ้งซ้ำไม่แทนที่ซ้ำ · ส่งต่อได้อีกหลังได้ผล", () => {
  const h = harness();
  h.ctl.requestEquip("s1");
  const inv: InventorySnapshot = { stacks: [], equipped: [{ slot: "right-hand", stackId: "s1", itemTypeId: ITEM.travelerSword }] };
  h.ctl.onResult(result({ requestId: "r1", slot: "right-hand", inventory: inv }));
  h.ctl.onResult(result({ requestId: "r1", slot: "right-hand", inventory: inv }));
  assert.deepEqual(h.applied, [inv]);
  assert.deepEqual(h.notices, [{ text: TH.equip.worn("ดาบนักเดินทาง"), tone: "good" }]);
  assert.deepEqual(h.ctl.log.map((l) => l.duplicate), [false, true]);
  assert.equal(h.ctl.requestUnequip("head"), true);
  h.ctl.onResult(result({ requestId: "r2", slot: "head" }));
  assert.equal(h.notices.at(-1)!.text, TH.equip.removed("ผ้าคาดหัวใบโอ๊ก"));
  // (G16.48) เสียงสวม/ถอดสำเร็จ e4 ครั้งเดียวต่อคำขอ (ผลซ้ำไม่ดังซ้ำ)
  assert.deepEqual(h.sounds, ["equip", "equip"]);
});

test("ผลไม่สำเร็จ: แจ้งเหตุภาษาไทย (เตือน) · ยังแทนที่กระเป๋าตามเซิร์ฟเวอร์ · ผลที่ไม่ได้ขอไม่แจ้งอะไร", () => {
  const h = harness();
  h.ctl.requestEquip("s1");
  h.ctl.onResult(result({ requestId: "r1", ok: false, reason: "level-too-low" }));
  assert.deepEqual(h.sounds, [], "(G16.48) ไม่สำเร็จไม่มีเสียงสวม");
  assert.deepEqual(h.notices, [{ text: TH.equip.reasons["level-too-low"]!, tone: "warn" }]);
  assert.equal(h.applied.length, 1);
  h.ctl.onResult(result({ requestId: "unknown", ok: false, reason: "dead" }));
  assert.equal(h.notices.length, 1);
  assert.equal(h.applied.length, 1);
});

test("ปฏิเสธก่อนตัดสิน: คำขอที่รอจัดการแล้วปลดค้าง · transferring เงียบ · ของคนอื่นไม่ใช่ของเรา", () => {
  const h = harness();
  h.ctl.requestEquip("s1");
  assert.equal(h.ctl.onRejected({ requestId: "other", reason: "bad-request" } satisfies RejectedEvent), false);
  assert.equal(h.ctl.onRejected({ requestId: "r1", reason: "transferring" }), true);
  assert.equal(h.notices.length, 0);
  assert.equal(h.ctl.busy, false);
  h.ctl.requestEquip("s2");
  assert.equal(h.ctl.onRejected({ requestId: "r2", reason: "dead" }), true);
  assert.equal(h.notices[0]!.text, TH.equip.reasons["dead"]);
});

test("ต่อใหม่: ส่งซ้ำด้วยรหัสเดิมทั้งสวมและถอด · ย้ายห้อง: ล้างคำขอค้าง", () => {
  const h = harness();
  h.ctl.requestEquip("s1");
  h.ctl.resend();
  assert.deepEqual(h.sent.map((s) => s.msg["requestId"]), ["r1", "r1"]);
  h.ctl.onRoomChanged();
  assert.equal(h.ctl.busy, false);
  h.ctl.requestUnequip("head");
  h.ctl.resend();
  assert.deepEqual(h.sent.slice(2), [{ type: "unequip", msg: { requestId: "r2", slot: "head" } }, { type: "unequip", msg: { requestId: "r2", slot: "head" } }]);
});
