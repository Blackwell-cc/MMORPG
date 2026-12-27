// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) มอนทุ่งใบอ่อนเป็นกลุ่ม: ข้อมูลล้วน (ไม่มีตัววาง ไม่มีถนน) ให้เซิร์ฟเวอร์และไคลเอนต์ใช้ร่วมกัน
// รายการ MEADOW_PACKS คัดลอกจากผลของ tools/meadow-crowd-plan.mts ทั้งก้อน ห้ามแก้มือ · กติกาและตัววางอยู่ใน meadow-crowd.ts และ field-packs.ts
import type { Pack } from "./field-packs.ts";

// สร้างด้วย tools/meadow-crowd-plan.mts (2026-12-27 · แผนที่ MEADOW_01 v64 · ถนน MEADOW_ROADS · 32 จุดเควสหลักอยู่ในกลุ่ม)
export const MEADOW_PACKS: readonly Pack[] = [
  { id: "p1", key: "pebble-crab", level: 7, x: 6085, y: 655, members: [
    { id: "x1", key: "pebble-crab", level: 7, x: 6000, y: 680 },
    { id: "x2", key: "pebble-crab", level: 7, x: 6060, y: 600 },
    { id: "x3", key: "pebble-crab", level: 7, x: 6100, y: 700 },
    { id: "x4", key: "pebble-crab", level: 7, x: 6180, y: 640 },
  ] },
  { id: "p2", key: "rookie-goblin", level: 10, x: 913, y: 1313, members: [
    { id: "x5", key: "rookie-goblin", level: 10, x: 880, y: 1360 },
    { id: "x6", key: "rookie-goblin", level: 10, x: 880, y: 1260 },
    { id: "x7", key: "rookie-goblin", level: 10, x: 980, y: 1320 },
  ] },
  { id: "p3", key: "rookie-goblin", level: 11, x: 1493, y: 973, members: [
    { id: "x8", key: "rookie-goblin", level: 11, x: 1480, y: 1000 },
    { id: "x9", key: "rookie-goblin", level: 11, x: 1420, y: 920 },
    { id: "x10", key: "rookie-goblin", level: 11, x: 1580, y: 1000 },
  ] },
  { id: "p4", key: "acorn-beetle", level: 10, x: 2890, y: 890, members: [
    { id: "x11", key: "acorn-beetle", level: 10, x: 2840, y: 880 },
    { id: "x12", key: "acorn-beetle", level: 10, x: 2900, y: 800 },
    { id: "x13", key: "acorn-beetle", level: 10, x: 2940, y: 900 },
    { id: "x14", key: "acorn-beetle", level: 10, x: 2880, y: 980 },
  ] },
  { id: "p5", key: "acorn-beetle", level: 8, x: 2985, y: 1415, members: [
    { id: "x15", key: "acorn-beetle", level: 8, x: 3000, y: 1400 },
    { id: "x16", key: "acorn-beetle", level: 8, x: 3000, y: 1300 },
    { id: "x17", key: "acorn-beetle", level: 8, x: 2920, y: 1460 },
    { id: "x18", key: "acorn-beetle", level: 8, x: 3020, y: 1500 },
  ] },
  { id: "p6", key: "acorn-beetle", level: 9, x: 3390, y: 1035, members: [
    { id: "x19", key: "acorn-beetle", level: 9, x: 3360, y: 960 },
    { id: "x20", key: "acorn-beetle", level: 9, x: 3460, y: 960 },
    { id: "x21", key: "acorn-beetle", level: 9, x: 3380, y: 1060 },
    { id: "x22", key: "acorn-beetle", level: 9, x: 3360, y: 1160 },
  ] },
  { id: "p7", key: "acorn-beetle", level: 9, x: 7095, y: 720, members: [
    { id: "x23", key: "acorn-beetle", level: 9, x: 7120, y: 720 },
    { id: "x24", key: "acorn-beetle", level: 9, x: 7020, y: 720 },
    { id: "x25", key: "acorn-beetle", level: 9, x: 7100, y: 820 },
    { id: "x26", key: "acorn-beetle", level: 9, x: 7140, y: 620 },
  ] },
  { id: "p8", key: "rookie-goblin", level: 10, x: 1300, y: 1473, members: [
    { id: "x27", key: "rookie-goblin", level: 10, x: 1360, y: 1480 },
    { id: "x28", key: "rookie-goblin", level: 10, x: 1280, y: 1420 },
    { id: "x29", key: "rookie-goblin", level: 10, x: 1260, y: 1520 },
  ] },
  { id: "p9", key: "rookie-goblin", level: 10, x: 1313, y: 1920, members: [
    { id: "m26", key: "rookie-goblin", level: 11, x: 1280, y: 1960 },
    { id: "x30", key: "rookie-goblin", level: 10, x: 1280, y: 1860 },
    { id: "x31", key: "rookie-goblin", level: 10, x: 1380, y: 1940 },
  ] },
  { id: "p10", key: "acorn-beetle", level: 9, x: 2140, y: 1930, members: [
    { id: "m22", key: "acorn-beetle", level: 9, x: 2080, y: 1880 },
    { id: "x32", key: "acorn-beetle", level: 9, x: 2180, y: 1880 },
    { id: "m23", key: "acorn-beetle", level: 10, x: 2100, y: 1980 },
    { id: "x33", key: "acorn-beetle", level: 9, x: 2200, y: 1980 },
  ] },
  { id: "p11", key: "pebble-crab", level: 7, x: 3750, y: 1620, members: [
    { id: "m17", key: "pebble-crab", level: 6, x: 3800, y: 1680 },
    { id: "m18", key: "pebble-crab", level: 7, x: 3800, y: 1580 },
    { id: "x34", key: "pebble-crab", level: 7, x: 3700, y: 1660 },
    { id: "m19", key: "pebble-crab", level: 8, x: 3700, y: 1560 },
  ] },
  { id: "p12", key: "pebble-crab", level: 6, x: 5090, y: 1640, members: [
    { id: "x35", key: "pebble-crab", level: 6, x: 5120, y: 1560 },
    { id: "m16", key: "pebble-crab", level: 5, x: 5040, y: 1620 },
    { id: "x36", key: "pebble-crab", level: 6, x: 5140, y: 1660 },
    { id: "m4", key: "pebble-crab", level: 4, x: 5060, y: 1720 },
  ] },
  { id: "p13", key: "pebble-crab", level: 6, x: 5755, y: 1610, members: [
    { id: "x37", key: "pebble-crab", level: 6, x: 5800, y: 1600 },
    { id: "x38", key: "pebble-crab", level: 6, x: 5740, y: 1520 },
    { id: "x39", key: "pebble-crab", level: 6, x: 5700, y: 1620 },
    { id: "x40", key: "pebble-crab", level: 6, x: 5780, y: 1700 },
  ] },
  { id: "p14", key: "pebble-crab", level: 6, x: 6610, y: 1580, members: [
    { id: "x41", key: "pebble-crab", level: 6, x: 6560, y: 1640 },
    { id: "x42", key: "pebble-crab", level: 6, x: 6560, y: 1540 },
    { id: "x43", key: "pebble-crab", level: 6, x: 6660, y: 1620 },
    { id: "x44", key: "pebble-crab", level: 6, x: 6660, y: 1520 },
  ] },
  { id: "p15", key: "rookie-goblin", level: 11, x: 500, y: 2713, members: [
    { id: "x45", key: "rookie-goblin", level: 11, x: 440, y: 2720 },
    { id: "m27", key: "rookie-goblin", level: 12, x: 520, y: 2660 },
    { id: "x46", key: "rookie-goblin", level: 11, x: 540, y: 2760 },
  ] },
  { id: "p16", key: "acorn-beetle", level: 8, x: 2160, y: 2330, members: [
    { id: "m21", key: "acorn-beetle", level: 8, x: 2240, y: 2360 },
    { id: "m32", key: "acorn-beetle", level: 7, x: 2180, y: 2280 },
    { id: "x47", key: "acorn-beetle", level: 8, x: 2140, y: 2380 },
    { id: "x48", key: "acorn-beetle", level: 8, x: 2080, y: 2300 },
  ] },
  { id: "p17", key: "puffcap", level: 4, x: 5830, y: 2440, members: [
    { id: "x49", key: "puffcap", level: 4, x: 5840, y: 2400 },
    { id: "m12", key: "puffcap", level: 5, x: 5740, y: 2400 },
    { id: "x50", key: "puffcap", level: 4, x: 5820, y: 2500 },
    { id: "x51", key: "puffcap", level: 4, x: 5920, y: 2460 },
  ] },
  { id: "p18", key: "rookie-goblin", level: 10, x: 933, y: 2900, members: [
    { id: "x52", key: "rookie-goblin", level: 10, x: 880, y: 2920 },
    { id: "x53", key: "rookie-goblin", level: 10, x: 940, y: 2840 },
    { id: "x54", key: "rookie-goblin", level: 10, x: 980, y: 2940 },
  ] },
  { id: "p19", key: "rookie-goblin", level: 9, x: 1540, y: 2913, members: [
    { id: "x55", key: "rookie-goblin", level: 9, x: 1480, y: 2920 },
    { id: "m25", key: "rookie-goblin", level: 10, x: 1560, y: 2860 },
    { id: "x56", key: "rookie-goblin", level: 9, x: 1580, y: 2960 },
  ] },
  { id: "p20", key: "rookie-goblin", level: 9, x: 1967, y: 3120, members: [
    { id: "x57", key: "rookie-goblin", level: 9, x: 2000, y: 3160 },
    { id: "m6", key: "rookie-goblin", level: 8, x: 2000, y: 3060 },
    { id: "m24", key: "rookie-goblin", level: 9, x: 1900, y: 3140 },
  ] },
  { id: "p21", key: "acorn-beetle", level: 7, x: 2605, y: 2995, members: [
    { id: "x58", key: "acorn-beetle", level: 7, x: 2600, y: 3040 },
    { id: "m5", key: "acorn-beetle", level: 6, x: 2660, y: 2960 },
    { id: "x59", key: "acorn-beetle", level: 7, x: 2540, y: 3120 },
    { id: "m20", key: "acorn-beetle", level: 7, x: 2620, y: 2860 },
  ] },
  { id: "p22", key: "sprout-bun", level: 6, x: 3340, y: 3170, members: [
    { id: "m14", key: "sprout-bun", level: 5, x: 3400, y: 3120 },
    { id: "m15", key: "sprout-bun", level: 6, x: 3300, y: 3120 },
    { id: "m13", key: "sprout-bun", level: 4, x: 3380, y: 3220 },
    { id: "x60", key: "sprout-bun", level: 6, x: 3280, y: 3220 },
  ] },
  { id: "p23", key: "puffcap", level: 3, x: 4670, y: 2960, members: [
    { id: "m11", key: "puffcap", level: 4, x: 4680, y: 2920 },
    { id: "x61", key: "puffcap", level: 3, x: 4580, y: 2920 },
    { id: "x62", key: "puffcap", level: 3, x: 4660, y: 3020 },
    { id: "x63", key: "puffcap", level: 3, x: 4760, y: 2980 },
  ] },
  { id: "p24", key: "puffcap", level: 3, x: 5110, y: 2930, members: [
    { id: "m10", key: "puffcap", level: 3, x: 5160, y: 2920 },
    { id: "m31", key: "puffcap", level: 3, x: 5100, y: 2840 },
    { id: "m3", key: "sprout-bun", level: 3, x: 5060, y: 2940 },
    { id: "m2", key: "puffcap", level: 2, x: 5120, y: 3020 },
  ] },
  { id: "p25", key: "leaf-slime", level: 3, x: 6360, y: 3788, members: [
    { id: "m8", key: "leaf-slime", level: 3, x: 6360, y: 3760 },
    { id: "m9", key: "leaf-slime", level: 4, x: 6460, y: 3780 },
    { id: "m7", key: "leaf-slime", level: 2, x: 6280, y: 3700 },
    { id: "m30", key: "leaf-slime", level: 2, x: 6300, y: 3840 },
    { id: "x64", key: "leaf-slime", level: 3, x: 6400, y: 3860 },
  ] },
  { id: "p26", key: "leaf-slime", level: 4, x: 6652, y: 2904, members: [
    { id: "x65", key: "leaf-slime", level: 4, x: 6680, y: 2880 },
    { id: "x66", key: "leaf-slime", level: 4, x: 6620, y: 2800 },
    { id: "x67", key: "leaf-slime", level: 4, x: 6580, y: 2900 },
    { id: "x68", key: "leaf-slime", level: 4, x: 6640, y: 2980 },
    { id: "x69", key: "leaf-slime", level: 4, x: 6740, y: 2960 },
  ] },
  { id: "p27", key: "rookie-goblin", level: 11, x: 827, y: 3820, members: [
    { id: "x70", key: "rookie-goblin", level: 11, x: 880, y: 3840 },
    { id: "x71", key: "rookie-goblin", level: 11, x: 820, y: 3760 },
    { id: "x72", key: "rookie-goblin", level: 11, x: 780, y: 3860 },
  ] },
  { id: "p28", key: "rookie-goblin", level: 9, x: 1980, y: 3753, members: [
    { id: "x73", key: "rookie-goblin", level: 9, x: 1920, y: 3760 },
    { id: "x74", key: "rookie-goblin", level: 9, x: 2000, y: 3700 },
    { id: "x75", key: "rookie-goblin", level: 9, x: 2020, y: 3800 },
  ] },
  { id: "p29", key: "acorn-beetle", level: 7, x: 2465, y: 3805, members: [
    { id: "x76", key: "acorn-beetle", level: 7, x: 2440, y: 3800 },
    { id: "x77", key: "acorn-beetle", level: 7, x: 2500, y: 3720 },
    { id: "x78", key: "acorn-beetle", level: 7, x: 2540, y: 3820 },
    { id: "x79", key: "acorn-beetle", level: 7, x: 2380, y: 3880 },
  ] },
  { id: "p30", key: "sprout-bun", level: 5, x: 2910, y: 3780, members: [
    { id: "x80", key: "sprout-bun", level: 5, x: 2960, y: 3840 },
    { id: "x81", key: "sprout-bun", level: 5, x: 2960, y: 3740 },
    { id: "x82", key: "sprout-bun", level: 5, x: 2860, y: 3820 },
    { id: "x83", key: "sprout-bun", level: 5, x: 2860, y: 3720 },
  ] },
  { id: "p31", key: "leaf-slime", level: 2, x: 5660, y: 3140, members: [
    { id: "m29", key: "leaf-slime", level: 1, x: 5640, y: 3200 },
    { id: "m1", key: "leaf-slime", level: 1, x: 5540, y: 3180 },
    { id: "m28", key: "leaf-slime", level: 1, x: 5740, y: 3160 },
    { id: "x84", key: "leaf-slime", level: 2, x: 5640, y: 3100 },
    { id: "x85", key: "leaf-slime", level: 2, x: 5740, y: 3060 },
  ] },
  { id: "p32", key: "leaf-slime", level: 4, x: 7167, y: 3840, members: [
    { id: "x86", key: "leaf-slime", level: 4, x: 7200, y: 3880 },
    { id: "x87", key: "leaf-slime", level: 4, x: 7200, y: 3780 },
    { id: "x88", key: "leaf-slime", level: 4, x: 7100, y: 3860 },
  ] },
];
// กลุ่ม 32 · มอน 120 (จุดเดิม 32 + ใหม่ 88) · ขนาดกลุ่ม 3 ตัว×11 4 ตัว×18 5 ตัว×3 · เพดาน 128
// ศูนย์กลางถึงกลุ่มที่ใกล้สุด p10 419 p50 521 p90 856 สูงสุด 1010 · ในกลุ่มถึงตัวที่ใกล้สุด ต่ำสุด 100 p50 100 สูงสุด 108
// ห่างขอบถนนต่ำสุด 121 · ใกล้ประตูหมู่บ้านที่สุด 624
// สลับที่ p25↔p31 · กลุ่มใกล้ประตูหมู่บ้าน: p31 leaf-slime Lv 1/2 ที่ 687 · p25 leaf-slime Lv 2/3/4 ที่ 860 · p24 puffcap Lv 2/3 ที่ 961
// ตามชนิด: acorn-beetle Lv10×5, acorn-beetle Lv6×1, acorn-beetle Lv7×8, acorn-beetle Lv8×7, acorn-beetle Lv9×11, leaf-slime Lv1×3, leaf-slime Lv2×4, leaf-slime Lv3×2, leaf-slime Lv4×9, pebble-crab Lv4×1, pebble-crab Lv5×1, pebble-crab Lv6×11, pebble-crab Lv7×6, pebble-crab Lv8×1, puffcap Lv2×1, puffcap Lv3×5, puffcap Lv4×4, puffcap Lv5×1, rookie-goblin Lv10×12, rookie-goblin Lv11×9, rookie-goblin Lv12×1, rookie-goblin Lv8×1, rookie-goblin Lv9×7, sprout-bun Lv3×1, sprout-bun Lv4×1, sprout-bun Lv5×5, sprout-bun Lv6×2

/** (G6.92) ตำแหน่งที่วางจริงของจุดเควสหลัก m1–m32 (ย้ายเข้ากลุ่มแล้ว · ค่า x y ใน MAIN_QUEST_SITES เป็นจุดเดิมของ Codex)
 *  เป้าเควสล่าและจุดล่าถัดไปชี้ที่นี่ ให้เดินไปถึงกลุ่มที่มีมอนตัวนั้นอยู่จริง */
export const MEADOW_QUEST_SITE_AT: Readonly<Record<string, { x: number; y: number }>> = Object.fromEntries(
  MEADOW_PACKS.flatMap((p) => p.members).filter((m) => /^m\d+$/.test(m.id)).map((m) => [m.id, { x: m.x, y: m.y }]),
);
