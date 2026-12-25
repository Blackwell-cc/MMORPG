// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) คำนวณจุดเกิดมอนเพิ่มของทุ่งใบอ่อน (MEADOW_CROWD_SITES) จากแผนที่จริง
// พิมพ์รายการจุดตายตัวออกหน้าจอ แล้ววางลง packages/shared/src/data/meadow-crowd.ts เอง (ไม่สุ่ม ผลเดิมทุกครั้ง)
// ต้องรันใหม่เมื่อแผนที่ทุ่งหรือจุดของเควสหลักเปลี่ยน · test/rooms/meadow-crowd.test.ts ตรวจกติกาเดียวกันกับรายการที่วางแล้ว
//
//   node --import tsx tools/meadow-crowd-plan.mts            รายการ + ตารางนับต่อช่อง
//
// กติกา (ค่าตั้งต้นที่หัวหน้าเลือก 23 ธ.ค.):
//   ช่อง 960×720 ทุกช่องที่เดินถึงได้มีมอนอย่างน้อย 2 ตัว (นับรวม 32 จุดของเควสหลักที่ไม่แตะ) · รวมราว 100–120
//   ไม่ทับน้ำ ต้นไม้ หิน (มีที่ว่างรอบตัว) · ไม่อยู่ใต้พุ่มต้นไม้และในแถบป่ารอบแมพ · เดินถึงได้จากประตูหมู่บ้าน · ห่างประตูและจุดโผล่ · นอกวงปลอดภัยของจุดเกิดผู้เล่น
//   เลเวลตามระยะและทิศแบบจุดเดิม: ใกล้จุดเดิมใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม · ไกลออกไปขึ้นตามระยะจากประตูหมู่บ้าน (ขอบแมพสูงกว่า)
//   ชนิด: ใกล้ประตูหมู่บ้านสลับสไลม์ใบไม้ (บทสอนล่าแรก) กับเห็ด Lv ไม่เกิน 3 (เควสหลักแรก) · ที่อื่นเป็นชนิดที่มีจุดเดิมอยู่ใกล้ที่สุดและมีเลเวลนั้น
// (G6.78) ตัววางย้ายไป packages/shared/src/data/field-crowd.ts (planCrowd ใช้ได้ทุกแมพ) · ข้อมูลของทุ่งอยู่ใน meadowCrowdInput · ผลเท่าเดิมทุกตัว
// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของขอมอนเกาะกลุ่ม มากขึ้น เว้นเส้นทางเดิน: ใช้ตัววางกลุ่ม field-packs.ts (planPacks + meadowPackInput)
// พิมพ์ MEADOW_PACKS แล้ววางลง packages/shared/src/data/meadow-packs.ts แทนรายการเดิม · ท้ายรายการพิมพ์จำนวน ระยะห่างกลุ่ม ระยะในกลุ่ม ห่างถนน ตามชนิดและเลเวล
//   node --import tsx tools/meadow-crowd-plan.mts [--json ไฟล์]
// (G6.97 แชมป์ ทีม H 25 ธ.ค. 2026) หลังวางกลุ่มแล้วแลกจุดยืนของกลุ่มตาม MEADOW_PACK_SWAPS (planMeadowPacks) ให้ฝูงแรกจากประตูเป็นสไลม์ Lv 1–2
import { writeFileSync } from "node:fs";
import { MEADOW_PACK_RULES, MEADOW_PACK_SWAPS, meadowRoadGap, meadowStart, planMeadowPacks } from "../packages/shared/src/data/meadow-crowd.ts";
import { MAIN_QUEST_SITES } from "../packages/shared/src/data/main-quests.ts";
// ตัวโหลด .env ของ Colyseus พิมพ์ข้อความลงหน้าจอตอน import (console.info): ปิดชั่วคราว ให้ผลวางลงไฟล์ได้ทันที
const info = console.info;
console.info = () => {};
const { currentFieldRoomConfig } = await import("../packages/server/src/rooms/config.ts");
console.info = info;

const args = process.argv.slice(2);
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : undefined;
const packs = planMeadowPacks(currentFieldRoomConfig().collision);
const all = packs.flatMap((p) => p.members);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
console.log(`// สร้างด้วย tools/meadow-crowd-plan.mts (${new Date().toLocaleDateString("sv-SE")} · แผนที่ MEADOW_01 v64 · ถนน MEADOW_ROADS · ${MAIN_QUEST_SITES.length} จุดเควสหลักอยู่ในกลุ่ม)`);
console.log(`export const MEADOW_PACKS: readonly Pack[] = [`);
for (const p of packs) {
  console.log(`  { id: "${p.id}", key: "${p.key}", level: ${p.level}, x: ${p.x}, y: ${p.y}, members: [`);
  for (const m of p.members) console.log(`    { id: "${m.id}", key: "${m.key}", level: ${m.level}, x: ${m.x}, y: ${m.y} },`);
  console.log(`  ] },`);
}
console.log(`];`);
const q = (v: number[], f: number) => [...v].sort((a, b) => a - b)[Math.floor(f * (v.length - 1))]!.toFixed(0);
const nn = packs.map((p) => Math.min(...packs.filter((o) => o !== p).map((o) => dist(p, o))));
const inPack = packs.flatMap((p) => p.members.map((m) => Math.min(...p.members.filter((o) => o !== m).map((o) => dist(m, o)))).filter(Number.isFinite));
const sizes = new Map<number, number>();
for (const p of packs) sizes.set(p.members.length, (sizes.get(p.members.length) ?? 0) + 1);
console.log(`// กลุ่ม ${packs.length} · มอน ${all.length} (จุดเดิม ${MAIN_QUEST_SITES.length} + ใหม่ ${all.length - MAIN_QUEST_SITES.length}) · ขนาดกลุ่ม ${[...sizes].sort().map(([k, v]) => `${k} ตัว×${v}`).join(" ")} · เพดาน ${MEADOW_PACK_RULES.limit}`);
console.log(`// ศูนย์กลางถึงกลุ่มที่ใกล้สุด p10 ${q(nn, 0.1)} p50 ${q(nn, 0.5)} p90 ${q(nn, 0.9)} สูงสุด ${q(nn, 1)} · ในกลุ่มถึงตัวที่ใกล้สุด ต่ำสุด ${q(inPack, 0)} p50 ${q(inPack, 0.5)} สูงสุด ${q(inPack, 1)}`);
console.log(`// ห่างขอบถนนต่ำสุด ${Math.min(...all.map(meadowRoadGap)).toFixed(0)} · ใกล้ประตูหมู่บ้านที่สุด ${Math.min(...all.map((m) => dist(m, meadowStart()))).toFixed(0)}`);
const nearGate = [...packs].sort((a, b) => dist(a, meadowStart()) - dist(b, meadowStart())).slice(0, 3);
console.log(`// สลับที่ ${MEADOW_PACK_SWAPS.map((s) => `${s.a}↔${s.b}${s.stay?.length ? ` (${s.stay.join(" ")} อยู่ที่เดิม)` : ""}`).join(" ")} · กลุ่มใกล้ประตูหมู่บ้าน: ${nearGate.map((p) => `${p.id} ${p.key} Lv ${[...new Set(p.members.map((m) => m.level))].sort((x, y) => x - y).join("/")} ที่ ${dist(p, meadowStart()).toFixed(0)}`).join(" · ")}`);
const byKey = new Map<string, number>();
for (const s of all) byKey.set(`${s.key} Lv${s.level}`, (byKey.get(`${s.key} Lv${s.level}`) ?? 0) + 1);
console.log(`// ตามชนิด: ${[...byKey].sort().map(([k, v]) => `${k}×${v}`).join(", ")}`);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(packs));
