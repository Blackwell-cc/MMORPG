// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) มอนทุ่งใบอ่อนเป็นกลุ่ม: ข้อมูลล้วน (ไม่มีตัววาง ไม่มีถนน) ให้เซิร์ฟเวอร์และไคลเอนต์ใช้ร่วมกัน
// รายการ MEADOW_PACKS คัดลอกจากผลของ tools/meadow-crowd-plan.mts ทั้งก้อน ห้ามแก้มือ · กติกาและตัววางอยู่ใน meadow-crowd.ts และ field-packs.ts
import type { Pack } from "./field-packs.ts";

// สร้างด้วย tools/meadow-crowd-plan.mts (2026-12-25 · แผนที่ MEADOW_01 v64 · ถนน MEADOW_ROADS · 32 จุดเควสหลักอยู่ในกลุ่ม)
export const MEADOW_PACKS: readonly Pack[] = [
  { id: "p1", key: "pebble-crab", level: 8, x: 6104, y: 676, members: [
    { id: "x1", key: "pebble-crab", level: 8, x: 6000, y: 680 },
    { id: "x2", key: "pebble-crab", level: 8, x: 6060, y: 600 },
    { id: "x3", key: "pebble-crab", level: 8, x: 6100, y: 700 },
    { id: "x4", key: "pebble-crab", level: 8, x: 6180, y: 640 },
    { id: "x5", key: "pebble-crab", level: 8, x: 6180, y: 760 },
  ] },
  { id: "p2", key: "rookie-goblin", level: 10, x: 920, y: 1384, members: [
    { id: "x6", key: "rookie-goblin", level: 10, x: 880, y: 1360 },
    { id: "x7", key: "rookie-goblin", level: 10, x: 880, y: 1260 },
    { id: "x8", key: "rookie-goblin", level: 10, x: 980, y: 1320 },
    { id: "x9", key: "rookie-goblin", level: 10, x: 940, y: 1440 },
    { id: "x10", key: "rookie-goblin", level: 10, x: 920, y: 1540 },
  ] },
  { id: "p3", key: "rookie-goblin", level: 11, x: 1548, y: 992, members: [
    { id: "x11", key: "rookie-goblin", level: 11, x: 1480, y: 1000 },
    { id: "x12", key: "rookie-goblin", level: 11, x: 1420, y: 920 },
    { id: "x13", key: "rookie-goblin", level: 11, x: 1580, y: 1000 },
    { id: "x14", key: "rookie-goblin", level: 11, x: 1600, y: 1100 },
    { id: "x15", key: "rookie-goblin", level: 11, x: 1660, y: 940 },
  ] },
  { id: "p4", key: "acorn-beetle", level: 10, x: 2890, y: 890, members: [
    { id: "x16", key: "acorn-beetle", level: 10, x: 2840, y: 880 },
    { id: "x17", key: "acorn-beetle", level: 10, x: 2900, y: 800 },
    { id: "x18", key: "acorn-beetle", level: 10, x: 2940, y: 900 },
    { id: "x19", key: "acorn-beetle", level: 10, x: 2880, y: 980 },
  ] },
  { id: "p5", key: "acorn-beetle", level: 8, x: 2985, y: 1415, members: [
    { id: "x20", key: "acorn-beetle", level: 8, x: 3000, y: 1400 },
    { id: "x21", key: "acorn-beetle", level: 8, x: 3000, y: 1300 },
    { id: "x22", key: "acorn-beetle", level: 8, x: 2920, y: 1460 },
    { id: "x23", key: "acorn-beetle", level: 8, x: 3020, y: 1500 },
  ] },
  { id: "p6", key: "acorn-beetle", level: 9, x: 3390, y: 1035, members: [
    { id: "x24", key: "acorn-beetle", level: 9, x: 3360, y: 960 },
    { id: "x25", key: "acorn-beetle", level: 9, x: 3460, y: 960 },
    { id: "x26", key: "acorn-beetle", level: 9, x: 3380, y: 1060 },
    { id: "x27", key: "acorn-beetle", level: 9, x: 3360, y: 1160 },
  ] },
  { id: "p7", key: "acorn-beetle", level: 9, x: 7080, y: 752, members: [
    { id: "x28", key: "acorn-beetle", level: 9, x: 7120, y: 720 },
    { id: "x29", key: "acorn-beetle", level: 9, x: 7020, y: 720 },
    { id: "x30", key: "acorn-beetle", level: 9, x: 7100, y: 820 },
    { id: "x31", key: "acorn-beetle", level: 9, x: 7140, y: 620 },
    { id: "x32", key: "acorn-beetle", level: 9, x: 7020, y: 880 },
  ] },
  { id: "p8", key: "rookie-goblin", level: 10, x: 1332, y: 1928, members: [
    { id: "x33", key: "rookie-goblin", level: 10, x: 1280, y: 1960 },
    { id: "x34", key: "rookie-goblin", level: 10, x: 1280, y: 1860 },
    { id: "x35", key: "rookie-goblin", level: 10, x: 1380, y: 1940 },
    { id: "m26", key: "rookie-goblin", level: 11, x: 1340, y: 2040 },
    { id: "x36", key: "rookie-goblin", level: 10, x: 1380, y: 1840 },
  ] },
  { id: "p9", key: "rookie-goblin", level: 10, x: 1336, y: 1508, members: [
    { id: "x37", key: "rookie-goblin", level: 10, x: 1360, y: 1480 },
    { id: "x38", key: "rookie-goblin", level: 10, x: 1280, y: 1420 },
    { id: "x39", key: "rookie-goblin", level: 10, x: 1260, y: 1520 },
    { id: "x40", key: "rookie-goblin", level: 10, x: 1340, y: 1580 },
    { id: "x41", key: "rookie-goblin", level: 10, x: 1440, y: 1540 },
  ] },
  { id: "p10", key: "acorn-beetle", level: 9, x: 2116, y: 1952, members: [
    { id: "m22", key: "acorn-beetle", level: 9, x: 2080, y: 1880 },
    { id: "x42", key: "acorn-beetle", level: 9, x: 2180, y: 1880 },
    { id: "x43", key: "acorn-beetle", level: 9, x: 2100, y: 1980 },
    { id: "x44", key: "acorn-beetle", level: 9, x: 2200, y: 1980 },
    { id: "m23", key: "acorn-beetle", level: 10, x: 2020, y: 2040 },
  ] },
  { id: "p11", key: "pebble-crab", level: 7, x: 3760, y: 1592, members: [
    { id: "m17", key: "pebble-crab", level: 6, x: 3800, y: 1680 },
    { id: "m18", key: "pebble-crab", level: 7, x: 3800, y: 1580 },
    { id: "x45", key: "pebble-crab", level: 7, x: 3700, y: 1660 },
    { id: "x46", key: "pebble-crab", level: 7, x: 3700, y: 1560 },
    { id: "m19", key: "pebble-crab", level: 8, x: 3800, y: 1480 },
  ] },
  { id: "p12", key: "pebble-crab", level: 6, x: 5090, y: 1640, members: [
    { id: "x47", key: "pebble-crab", level: 6, x: 5120, y: 1560 },
    { id: "m16", key: "pebble-crab", level: 5, x: 5040, y: 1620 },
    { id: "x48", key: "pebble-crab", level: 6, x: 5140, y: 1660 },
    { id: "m4", key: "pebble-crab", level: 4, x: 5060, y: 1720 },
  ] },
  { id: "p13", key: "pebble-crab", level: 6, x: 5780, y: 1596, members: [
    { id: "x49", key: "pebble-crab", level: 6, x: 5800, y: 1600 },
    { id: "x50", key: "pebble-crab", level: 6, x: 5740, y: 1520 },
    { id: "x51", key: "pebble-crab", level: 6, x: 5700, y: 1620 },
    { id: "x52", key: "pebble-crab", level: 6, x: 5780, y: 1700 },
    { id: "x53", key: "pebble-crab", level: 6, x: 5880, y: 1540 },
  ] },
  { id: "p14", key: "pebble-crab", level: 6, x: 6604, y: 1612, members: [
    { id: "x54", key: "pebble-crab", level: 6, x: 6560, y: 1640 },
    { id: "x55", key: "pebble-crab", level: 6, x: 6560, y: 1540 },
    { id: "x56", key: "pebble-crab", level: 6, x: 6660, y: 1620 },
    { id: "x57", key: "pebble-crab", level: 6, x: 6660, y: 1520 },
    { id: "x58", key: "pebble-crab", level: 6, x: 6580, y: 1740 },
  ] },
  { id: "p15", key: "rookie-goblin", level: 11, x: 512, y: 2768, members: [
    { id: "x59", key: "rookie-goblin", level: 11, x: 440, y: 2720 },
    { id: "m27", key: "rookie-goblin", level: 12, x: 520, y: 2660 },
    { id: "x60", key: "rookie-goblin", level: 11, x: 540, y: 2760 },
    { id: "x61", key: "rookie-goblin", level: 11, x: 480, y: 2840 },
    { id: "x62", key: "rookie-goblin", level: 11, x: 580, y: 2860 },
  ] },
  { id: "p16", key: "acorn-beetle", level: 8, x: 2152, y: 2304, members: [
    { id: "m21", key: "acorn-beetle", level: 8, x: 2240, y: 2360 },
    { id: "x63", key: "acorn-beetle", level: 8, x: 2180, y: 2280 },
    { id: "x64", key: "acorn-beetle", level: 8, x: 2140, y: 2380 },
    { id: "x65", key: "acorn-beetle", level: 8, x: 2080, y: 2300 },
    { id: "x66", key: "acorn-beetle", level: 8, x: 2120, y: 2200 },
  ] },
  { id: "p17", key: "puffcap", level: 4, x: 5823, y: 2470, members: [
    { id: "x67", key: "puffcap", level: 4, x: 5840, y: 2400 },
    { id: "x68", key: "puffcap", level: 4, x: 5740, y: 2400 },
    { id: "x69", key: "puffcap", level: 4, x: 5820, y: 2500 },
    { id: "x70", key: "puffcap", level: 4, x: 5920, y: 2460 },
    { id: "m12", key: "puffcap", level: 5, x: 5720, y: 2500 },
    { id: "x71", key: "puffcap", level: 4, x: 5900, y: 2560 },
  ] },
  { id: "p18", key: "rookie-goblin", level: 10, x: 880, y: 2896, members: [
    { id: "x72", key: "rookie-goblin", level: 10, x: 880, y: 2920 },
    { id: "x73", key: "rookie-goblin", level: 10, x: 940, y: 2840 },
    { id: "x74", key: "rookie-goblin", level: 10, x: 980, y: 2940 },
    { id: "x75", key: "rookie-goblin", level: 10, x: 820, y: 2840 },
    { id: "x76", key: "rookie-goblin", level: 10, x: 780, y: 2940 },
  ] },
  { id: "p19", key: "rookie-goblin", level: 9, x: 1556, y: 2932, members: [
    { id: "x77", key: "rookie-goblin", level: 9, x: 1480, y: 2920 },
    { id: "m25", key: "rookie-goblin", level: 10, x: 1560, y: 2860 },
    { id: "x78", key: "rookie-goblin", level: 9, x: 1580, y: 2960 },
    { id: "x79", key: "rookie-goblin", level: 9, x: 1500, y: 3020 },
    { id: "x80", key: "rookie-goblin", level: 9, x: 1660, y: 2900 },
  ] },
  { id: "p20", key: "rookie-goblin", level: 9, x: 1948, y: 3128, members: [
    { id: "x81", key: "rookie-goblin", level: 9, x: 2000, y: 3160 },
    { id: "m6", key: "rookie-goblin", level: 8, x: 2000, y: 3060 },
    { id: "x82", key: "rookie-goblin", level: 9, x: 1900, y: 3140 },
    { id: "x83", key: "rookie-goblin", level: 9, x: 1940, y: 3240 },
    { id: "m24", key: "rookie-goblin", level: 9, x: 1900, y: 3040 },
  ] },
  { id: "p21", key: "acorn-beetle", level: 7, x: 2628, y: 2972, members: [
    { id: "x84", key: "acorn-beetle", level: 7, x: 2600, y: 3040 },
    { id: "m32", key: "acorn-beetle", level: 7, x: 2660, y: 2960 },
    { id: "x85", key: "acorn-beetle", level: 7, x: 2540, y: 3120 },
    { id: "m20", key: "acorn-beetle", level: 7, x: 2620, y: 2860 },
    { id: "m5", key: "acorn-beetle", level: 6, x: 2720, y: 2880 },
  ] },
  { id: "p22", key: "sprout-bun", level: 6, x: 3380, y: 3143, members: [
    { id: "x86", key: "sprout-bun", level: 6, x: 3400, y: 3120 },
    { id: "x87", key: "sprout-bun", level: 6, x: 3300, y: 3120 },
    { id: "m14", key: "sprout-bun", level: 5, x: 3380, y: 3220 },
    { id: "x88", key: "sprout-bun", level: 6, x: 3280, y: 3220 },
    { id: "m13", key: "sprout-bun", level: 4, x: 3500, y: 3160 },
    { id: "m15", key: "sprout-bun", level: 6, x: 3420, y: 3020 },
  ] },
  { id: "p23", key: "puffcap", level: 3, x: 4704, y: 2952, members: [
    { id: "x89", key: "puffcap", level: 3, x: 4680, y: 2920 },
    { id: "x90", key: "puffcap", level: 3, x: 4580, y: 2920 },
    { id: "x91", key: "puffcap", level: 3, x: 4660, y: 3020 },
    { id: "x92", key: "puffcap", level: 3, x: 4760, y: 2980 },
    { id: "m11", key: "puffcap", level: 4, x: 4840, y: 2920 },
  ] },
  { id: "p24", key: "puffcap", level: 3, x: 5087, y: 2913, members: [
    { id: "m2", key: "puffcap", level: 2, x: 5160, y: 2920 },
    { id: "m31", key: "puffcap", level: 3, x: 5120, y: 2820 },
    { id: "x93", key: "puffcap", level: 3, x: 5060, y: 2900 },
    { id: "m10", key: "puffcap", level: 3, x: 5100, y: 3000 },
    { id: "x94", key: "puffcap", level: 3, x: 5040, y: 2760 },
    { id: "m3", key: "sprout-bun", level: 3, x: 5040, y: 3080 },
  ] },
  { id: "p25", key: "leaf-slime", level: 3, x: 6333, y: 3793, members: [
    { id: "m8", key: "leaf-slime", level: 3, x: 6360, y: 3760 },
    { id: "m9", key: "leaf-slime", level: 4, x: 6460, y: 3780 },
    { id: "m7", key: "leaf-slime", level: 2, x: 6280, y: 3700 },
    { id: "m30", key: "leaf-slime", level: 2, x: 6300, y: 3840 },
    { id: "x95", key: "leaf-slime", level: 3, x: 6400, y: 3860 },
    { id: "m1", key: "leaf-slime", level: 1, x: 6200, y: 3820 },
  ] },
  { id: "p26", key: "leaf-slime", level: 4, x: 6633, y: 2920, members: [
    { id: "x96", key: "leaf-slime", level: 4, x: 6680, y: 2880 },
    { id: "x97", key: "leaf-slime", level: 4, x: 6620, y: 2800 },
    { id: "x98", key: "leaf-slime", level: 4, x: 6580, y: 2900 },
    { id: "x99", key: "leaf-slime", level: 4, x: 6640, y: 2980 },
    { id: "x100", key: "leaf-slime", level: 4, x: 6740, y: 2960 },
    { id: "x101", key: "leaf-slime", level: 4, x: 6540, y: 3000 },
  ] },
  { id: "p27", key: "rookie-goblin", level: 11, x: 884, y: 3824, members: [
    { id: "x102", key: "rookie-goblin", level: 11, x: 880, y: 3840 },
    { id: "x103", key: "rookie-goblin", level: 11, x: 820, y: 3760 },
    { id: "x104", key: "rookie-goblin", level: 11, x: 780, y: 3860 },
    { id: "x105", key: "rookie-goblin", level: 11, x: 960, y: 3780 },
    { id: "x106", key: "rookie-goblin", level: 11, x: 980, y: 3880 },
  ] },
  { id: "p28", key: "rookie-goblin", level: 8, x: 1970, y: 3780, members: [
    { id: "x107", key: "rookie-goblin", level: 8, x: 1920, y: 3760 },
    { id: "x108", key: "rookie-goblin", level: 8, x: 2000, y: 3700 },
    { id: "x109", key: "rookie-goblin", level: 8, x: 2020, y: 3800 },
    { id: "x110", key: "rookie-goblin", level: 8, x: 1940, y: 3860 },
  ] },
  { id: "p29", key: "acorn-beetle", level: 7, x: 2440, y: 3800, members: [
    { id: "x111", key: "acorn-beetle", level: 7, x: 2440, y: 3800 },
    { id: "x112", key: "acorn-beetle", level: 7, x: 2500, y: 3720 },
    { id: "x113", key: "acorn-beetle", level: 7, x: 2540, y: 3820 },
    { id: "x114", key: "acorn-beetle", level: 7, x: 2380, y: 3880 },
    { id: "x115", key: "acorn-beetle", level: 7, x: 2340, y: 3780 },
  ] },
  { id: "p30", key: "sprout-bun", level: 5, x: 2910, y: 3780, members: [
    { id: "x116", key: "sprout-bun", level: 5, x: 2960, y: 3840 },
    { id: "x117", key: "sprout-bun", level: 5, x: 2960, y: 3740 },
    { id: "x118", key: "sprout-bun", level: 5, x: 2860, y: 3820 },
    { id: "x119", key: "sprout-bun", level: 5, x: 2860, y: 3720 },
  ] },
  { id: "p31", key: "leaf-slime", level: 2, x: 5660, y: 3140, members: [
    { id: "x120", key: "leaf-slime", level: 2, x: 5740, y: 3160 },
    { id: "m28", key: "leaf-slime", level: 1, x: 5640, y: 3200 },
    { id: "m29", key: "leaf-slime", level: 1, x: 5540, y: 3180 },
    { id: "x121", key: "leaf-slime", level: 2, x: 5640, y: 3100 },
    { id: "x122", key: "leaf-slime", level: 2, x: 5740, y: 3060 },
  ] },
  { id: "p32", key: "leaf-slime", level: 4, x: 7167, y: 3840, members: [
    { id: "x123", key: "leaf-slime", level: 4, x: 7200, y: 3880 },
    { id: "x124", key: "leaf-slime", level: 4, x: 7200, y: 3780 },
    { id: "x125", key: "leaf-slime", level: 4, x: 7100, y: 3860 },
  ] },
];
// กลุ่ม 32 · มอน 157 (จุดเดิม 32 + ใหม่ 125) · ขนาดกลุ่ม 3 ตัว×1 4 ตัว×6 5 ตัว×20 6 ตัว×5 · เพดาน 170
// ศูนย์กลางถึงกลุ่มที่ใกล้สุด p10 385 p50 521 p90 835 สูงสุด 979 · ในกลุ่มถึงตัวที่ใกล้สุด ต่ำสุด 100 p50 100 สูงสุด 108
// ห่างขอบถนนต่ำสุด 121 · ใกล้ประตูหมู่บ้านที่สุด 624
// สลับที่ p25↔p31 (m1 อยู่ที่เดิม) · กลุ่มใกล้ประตูหมู่บ้าน: p31 leaf-slime Lv 1/2 ที่ 687 · p25 leaf-slime Lv 1/2/3/4 ที่ 833 · p24 puffcap Lv 2/3 ที่ 986
// ตามชนิด: acorn-beetle Lv10×5, acorn-beetle Lv6×1, acorn-beetle Lv7×9, acorn-beetle Lv8×9, acorn-beetle Lv9×13, leaf-slime Lv1×3, leaf-slime Lv2×5, leaf-slime Lv3×2, leaf-slime Lv4×10, pebble-crab Lv4×1, pebble-crab Lv5×1, pebble-crab Lv6×13, pebble-crab Lv7×3, pebble-crab Lv8×6, puffcap Lv2×1, puffcap Lv3×8, puffcap Lv4×6, puffcap Lv5×1, rookie-goblin Lv10×20, rookie-goblin Lv11×15, rookie-goblin Lv12×1, rookie-goblin Lv8×5, rookie-goblin Lv9×8, sprout-bun Lv3×1, sprout-bun Lv4×1, sprout-bun Lv5×5, sprout-bun Lv6×4

/** (G6.92) ตำแหน่งที่วางจริงของจุดเควสหลัก m1–m32 (ย้ายเข้ากลุ่มแล้ว · ค่า x y ใน MAIN_QUEST_SITES เป็นจุดเดิมของ Codex)
 *  เป้าเควสล่าและจุดล่าถัดไปชี้ที่นี่ ให้เดินไปถึงกลุ่มที่มีมอนตัวนั้นอยู่จริง */
export const MEADOW_QUEST_SITE_AT: Readonly<Record<string, { x: number; y: number }>> = Object.fromEntries(
  MEADOW_PACKS.flatMap((p) => p.members).filter((m) => /^m\d+$/.test(m.id)).map((m) => [m.id, { x: m.x, y: m.y }]),
);
