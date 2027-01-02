import { fashionItem } from "@upclass/shared/fashion.ts";
// (G7.126 แชมป์ 27 ธ.ค. 2026 เจ้าของสั่ง) กล่องรายละเอียดไอเทมแบบแบ่งช่อง: ค่าพลัง · สเตตัส · ออปชั่นเสริม · เซต · น้ำหนัก
// เลิกบอกว่าได้จากไหน · เลขน้ำหนักบนไอคอนออก · โบนัสเซตต้องตรงกับที่เซิร์ฟเวอร์คิด (rules/gear-sets.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { allowsEquipment, equipmentOf, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { SETS, SET_BY_ID, ASSASSIN_SET_BY_ID, KNIFE_SETS } from "@upclass/shared/data/field-catalog.ts";
import { gearBonusOf } from "@upclass/shared/data/training.ts";
import { FORGE_MAX, forgeBonusOf } from "@upclass/shared/data/forge.ts";
import { MEADOW_GRADES, optionText } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { V88_GRID, V88_PANELS, V88_POPUP, placePopup, v88Fit } from "../src/logic/bag-v88.ts";
import { GRADE_INK, itemCardData, setCard } from "../src/logic/item-card.ts";
import { TH } from "../src/logic/text-th.ts";

const src = (p: string) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8");
const ids = Object.keys(ITEM_TYPES);
const gear = ids.filter((id) => equipmentOf(id));
const T = TH.itemCard;

test("G7.126 ทุกไอเทมในเกมสร้างกล่องได้: มีคำอธิบายและน้ำหนัก · อุปกรณ์มีเลเวล อาชีพ ออปชั่น และบอกเรื่องเซตเสมอ", () => {
  assert.ok(ids.length > 300);
  assert.ok(gear.length > 100);
  for (const id of ids) {
    const card = itemCardData({ itemTypeId: id, name: ITEM_TYPES[id]!.name, qty: 1 }, { equipped: [] });
    assert.ok(card.lore.length > 0, id);
    assert.equal(card.weight, T.weight(String(itemWeight(id)).replace(/\B(?=(\d{3})+$)/g, ",")), id);
    if (fashionItem(id)) {
      assert.equal(card.attrs.length, Object.keys(fashionItem(id)?.stats ?? {}).length, id);
      continue;
    }
    if (!equipmentOf(id)) {
      assert.deepEqual([card.tags, card.power, card.attrs, card.options, card.set, card.setNote], [[], [], [], undefined, undefined, undefined], id);
      continue;
    }
    assert.equal(card.tags.length, 2, id);
    assert.ok(card.options && (card.options.length > 0 || card.optionNote), id);
    assert.equal(!!card.set, id in SET_BY_ID, id);
    assert.equal(!!card.setNote, !(id in SET_BY_ID), id);
  }
});

test("G7.126 ค่าพลังรวมตีบวกแล้ว และบอกส่วนที่มาจากตีบวก · ทุกชิ้น ทุกระดับ", () => {
  for (const id of gear) for (const forge of [0, 1, FORGE_MAX]) {
    const card = itemCardData({ itemTypeId: id, name: id, qty: 1, forgeLevel: forge }, { equipped: [] });
    const base = gearBonusOf(id) ?? {}, extra = forgeBonusOf(id, forge) ?? {};
    const sum = (b: object) => Object.entries(b).filter(([k]) => ["atk", "matk", "def", "hp", "mp"].includes(k)).reduce((n, [, v]) => n + (v ?? 0), 0);
    assert.equal(card.power.reduce((n, p) => n + p.value, 0), sum(base) + sum(extra), `${id} +${forge}`);
    assert.equal(card.power.reduce((n, p) => n + p.forged, 0), sum(extra), `${id} +${forge}`);
  }
});

test("G7.126 ออปชั่นเสริม: เขียนชื่อกับค่าแยกกัน ครบทุกอย่างของชิ้นนั้น · ไม่มีออปชั่นบอกเหตุผล", () => {
  const id = "hw-maple-saber";
  const quality = { grade: "rare", options: [{ id: "crit", value: 55 }, { id: "hp", value: 8 }] } as any;
  const card = itemCardData({ itemTypeId: id, name: id, quality }, { equipped: [] });
  assert.deepEqual(card.options!.map((o) => `${o.label} ${o.value}`), quality.options.map((o: any) => optionText(o)));
  assert.equal(card.subColor, GRADE_INK.rare);
  // (G7.203) อ่านออกบนพื้นครีมของกล่องทุกเกรด
  const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  for (const [g, ink] of Object.entries(GRADE_INK)) assert.ok((light("#fff5de") + 0.05) / (light(ink) + 0.05) >= 4.5, g);
  assert.ok(card.sub.startsWith(MEADOW_GRADES.rare.name + " · "));
  assert.equal(itemCardData({ itemTypeId: id, name: id }, { equipped: [] }).optionNote, T.noOption);
});

test("G7.126 เซต: ข้อความโบนัสมาจาก SETS ทุกเซต · จำนวนที่สวมและโบนัสที่ได้ตรงกับที่เซิร์ฟเวอร์นับ", () => {
  for (const role of ["warrior", "mage", "archer", "assassin"] as EquipmentClass[]) for (const [family, set] of Object.entries(SETS)) {
    const catalog=role==="assassin"?ASSASSIN_SET_BY_ID:SET_BY_ID;
    if(role!=="assassin"&&Object.hasOwn(KNIFE_SETS,family)){
      assert.ok(!Object.entries(catalog).some(([id,key])=>key===family&&allowsEquipment(equipmentOf(id)!,role)));
      continue;
    }
    const mine = Object.keys(catalog).filter((i) => catalog[i] === family && allowsEquipment(equipmentOf(i)!, role));
    // (G6.105) ชุดผู้พิทักษ์เตาเกลียวมีของ Warrior กับ Cleric (Mage ใช้คทาและตำราร่วมได้)
    // ชุดผู้นำทางวิญญาณมีของ Mage (Cleric ใช้คทาและตำราร่วมได้)
    const owners: Record<string, EquipmentClass[]> = { coilguard: ["warrior", "mage"], spiritguide: ["mage"], jadeseal: ["mage"], whitecrownlion: [], whitecrowndrake: [], solarscribe: ["mage"], solarlion: [], mistbell: ["mage"], amberspear: ["archer"] }; // (G6.104) ชุดจารึกของ Mage · ชุดราชสีห์รออาชีพขั้น 3
    // ชุดผู้พิทักษ์ผนึกหยกมีของ Cleric (Mage ใช้คทาและคัมภีร์ร่วมได้) และไม่มีเครื่องประดับในเซต (G6.223)
    // (G7.193) สายที่ไม่มีของเซ็ตนี้เหลือแค่เครื่องประดับที่สวมได้ทุกอาชีพ
    const shared: Record<string, string> = { coilguard: "acc-iron-spiral", spiritguide: "acc-spirit-anchor", jadeseal: "acc-jade-sky", solarscribe: "acc-sun-stone" }; // (G7.225) the ring fits every class
    if (owners[family] && !owners[family]!.includes(role)) { assert.deepEqual(mine, shared[family] ? [shared[family]] : [], `${family} ${role}`); continue; }
    assert.ok(mine.length > 0, `${family} ${role}`);
    // ใส่ทีละช่องจนครบ
    const equipped: { slot: string; itemTypeId: string }[] = [];
    for (const id of [undefined, ...mine]) {
      if (id) {
        const slot = equipmentOf(id)!.slot;
        if (equipped.some((e) => e.slot === slot)) continue;
        equipped.push({ slot, itemTypeId: id });
      }
      const card = setCard(mine[0]!, { equipped, equipmentClass: role })!;
      const server = gearSets(equipped, "maple", role);
      assert.equal(card.name, set.name);
      assert.deepEqual(card.tiers.map((t) => t.count), set.tiers.map((t) => t.count));
      for (const [k, tier] of set.tiers.entries()) {
        const want = Object.entries(tier.bonus).map(([o, value]) => optionText({ id: o as any, value: value as number })).join(" · ");
        assert.equal(card.tiers[k]!.text, want);
        assert.equal(card.tiers[k]!.on, server.active === family && server.counts[family as keyof typeof SETS] >= tier.count, `${family} ${role} ${equipped.length}`);
      }
      assert.equal(card.have, Math.min(card.need, server.counts[family as keyof typeof SETS]), `${family} ${role}`);
      assert.equal(card.parts.filter((p) => p.worn).length, server.counts[family as keyof typeof SETS], `${family} ${role}`);
    }
  }
});

test("G7.126 เซตที่สองที่ถึงขั้นแรกแล้วแต่ไม่ได้โบนัส บอกว่าเซตไหนให้โบนัสอยู่", () => {
  // (G7.193) เซตทั่วไปเริ่มที่ 3 ชิ้น จึงถึงขั้นแรกพร้อมกันสองเซตได้เฉพาะคู่กับเซตมีดเก่าที่เริ่มที่ 2
  const pick = (family: string, slots: string[]) => slots.map((slot) => {
    const id = Object.keys(ASSASSIN_SET_BY_ID).find((i) => ASSASSIN_SET_BY_ID[i] === family && equipmentOf(i)!.slot === slot && allowsEquipment(equipmentOf(i)!, "assassin"))!;
    return { slot, itemTypeId: id };
  });
  const maple = pick("maple", ["head", "legs", "accessory-1"]), wolf = pick("wolf", ["right-hand", "body"]);
  const equipped = [...maple, ...wolf];
  const card = setCard(wolf[1]!.itemTypeId, { equipped, equipmentClass: "assassin" })!;
  assert.equal(card.have, 2);
  assert.ok(card.tiers.every((t) => !t.on));
  assert.equal(card.note, T.setOther(SETS.maple.name));
  // สองชิ้นของเซตที่เริ่มที่ 3 ยังไม่ถึงขั้นไหน จึงไม่ขึ้นว่าถูกเซตอื่นแทน
  const short = setCard(maple[0]!.itemTypeId, { equipped: [...maple.slice(0, 2), ...wolf], equipmentClass: "assassin" })!;
  assert.deepEqual([short.have, short.need, short.note], [2, 5, undefined]);
});

test("G7.126 ใส่ไม่ได้ขึ้นเป็นสีเตือนที่เลเวลหรืออาชีพ", () => {
  const bow = gear.find((i) => equipmentOf(i)!.hand === "bow" && equipmentOf(i)!.minLevel >= 15)!;
  const card = itemCardData({ itemTypeId: bow, name: bow }, { equipped: [], equipmentClass: "warrior", level: 3 });
  assert.deepEqual(card.tags.map((t) => t.bad), [true, true]);
  const ok = itemCardData({ itemTypeId: bow, name: bow }, { equipped: [], equipmentClass: "archer", level: 49 });
  assert.deepEqual(ok.tags.map((t) => t.bad), [false, false]);
});

test("G7.126 ไม่มีเลขน้ำหนักบนไอคอน ไม่มี \"ได้จาก\" ในกล่อง · ใช้เนื้อกล่องตัวเดียวกันทุกที่", () => {
  const bag = src("ui/bag-v88.ts"), tip = src("ui/item-hover.ts"), view = src("ui/item-card-view.ts");
  assert.doesNotMatch(bag, /v88-wt|gear-sources|TH\.v88\.from\b/);
  assert.doesNotMatch(tip, /TH\.v88\.from\b|itip-from/);
  assert.doesNotMatch(view, /ได้จาก|itemSources|itemFrom/);
  assert.match(bag, /pu\.card\.replaceChildren\(itemCardBody\(card\)\);/);
  assert.match(tip, /itemCardBody\(card\)/);
  assert.match(bag, /const h = Math\.ceil\(body\.offsetHeight\);/, "ความสูงกล่องวัดจากเนื้อจริง ไม่จองด้วยตัวเลข");
  assert.doesNotMatch(src("ui/shop-d2.ts") + src("ui/bron-shop.ts"), /bron-tip|bronInfo/, "ร้านบรอนใช้กล่องเดียวกัน");
});

test("G7.110 กล่องสูงแค่ไหนก็อยู่ในจอทุกแถว · สูงเกินทั้งบนและล่างเลื่อนเข้าจอและซ่อนลูกศร", () => {
  for (const [w, hgt] of [[1366, 768], [1920, 1080]] as const) {
    const fit = v88Fit(w, hgt);
    const view = { x: -fit.x / fit.scale, y: -fit.y / fit.scale, w: w / fit.scale, h: hgt / fit.scale };
    for (let row = 0; row < V88_GRID.rows; row++) for (const h of [220, 420, 560, 700]) {
      const slot = { x: V88_PANELS.bag[0] + fit.bagShift + 185, y: V88_PANELS.bag[1] + 255 + row * (V88_GRID.slot + V88_GRID.gap), w: V88_GRID.slot, h: V88_GRID.slot };
      const at = placePopup(slot, { w: V88_POPUP.w, h }, view);
      assert.ok(at.y >= view.y && at.y + h <= view.y + view.h, `${w} row ${row} h ${h}: ${at.y}`);
    }
  }
  const view = { x: 0, y: 0, w: 1440, h: 1000 };
  const mid = placePopup({ x: 600, y: 560, w: 68, h: 68 }, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(mid.shifted, true);
  const fits = placePopup({ x: 600, y: 100, w: 68, h: 68 }, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(fits.shifted, undefined);
  assert.equal(fits.y, 100 + 68 + V88_POPUP.arrow);
  assert.match(src("ui/bag-v88.ts"), /arrow\.style\.visibility = at\.shifted \? "hidden" : ""/);
});

test("G6.228 · Whitecrown class-II sets show all five slots but cannot count as worn by a first-class player",()=>{
  for(const family of ["whitecrownlion","whitecrowndrake"] as const){
    const rows=Object.keys(SET_BY_ID).filter(id=>SET_BY_ID[id]===family);
    assert.equal(rows.length,5);
    const equipped=rows.map(itemTypeId=>({itemTypeId,slot:equipmentOf(itemTypeId)!.slot}));
    for(const role of ["warrior","archer"] as const)for(const id of rows){
      const card=setCard(id,{equipped,equipmentClass:role})!;
      assert.equal(card.need,5);
      assert.equal(card.have,0);
      assert.equal(card.parts.length,5);
      assert.ok(card.parts.every(p=>!p.worn));
    }
  }
});
