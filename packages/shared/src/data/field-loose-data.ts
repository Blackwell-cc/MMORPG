// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.100) · ห้ามแก้มือ รันใหม่เมื่อฝูง แผนที่ ถนน หรือกติกาตัวเดี่ยวเปลี่ยน
// ตัวเดี่ยวและคู่ระหว่างฝูง: กลุ่ม s1, s2, ... สมาชิก 1–2 ตัว รหัส l1, l2, ... · ไม่ช่วยใคร เดินเล่นกว้างกว่าฝูง
// ห้องอ่านผ่าน meadow-crowd.ts farm-crowd.ts wild-crowd.ts · กติกาอยู่ meadow-crowd.ts (ทุ่งใบอ่อน) farm-packs.ts (แมพอื่น) ตัววาง field-packs.ts
import type { Pack } from "./field-packs.ts";

export const FIELD_LOOSE: Readonly<Record<string, readonly Pack[]>> = {
  // meadow-01: 164 ตัว (เดี่ยว 100 · คู่ 32) · รวมกับฝูง 120 = 284
  "meadow-01": [
    { id: "s1", key: "rookie-goblin", level: 12, x: 460, y: 680, members: [
      { id: "l1", key: "rookie-goblin", level: 12, x: 460, y: 680 },
    ] },
    { id: "s2", key: "rookie-goblin", level: 12, x: 1360, y: 540, members: [
      { id: "l2", key: "rookie-goblin", level: 12, x: 1360, y: 540 },
    ] },
    { id: "s3", key: "rookie-goblin", level: 12, x: 1640, y: 540, members: [
      { id: "l3", key: "rookie-goblin", level: 12, x: 1640, y: 540 },
    ] },
    { id: "s4", key: "rookie-goblin", level: 12, x: 1920, y: 520, members: [
      { id: "l4", key: "rookie-goblin", level: 12, x: 1920, y: 520 },
    ] },
    { id: "s5", key: "rookie-goblin", level: 11, x: 2120, y: 580, members: [
      { id: "l5", key: "rookie-goblin", level: 11, x: 2120, y: 580 },
    ] },
    { id: "s6", key: "acorn-beetle", level: 10, x: 3260, y: 520, members: [
      { id: "l6", key: "acorn-beetle", level: 10, x: 3260, y: 520 },
    ] },
    { id: "s7", key: "acorn-beetle", level: 9, x: 3580, y: 520, members: [
      { id: "l7", key: "acorn-beetle", level: 9, x: 3580, y: 520 },
    ] },
    { id: "s8", key: "acorn-beetle", level: 9, x: 3920, y: 520, members: [
      { id: "l8", key: "acorn-beetle", level: 9, x: 3920, y: 520 },
    ] },
    { id: "s9", key: "pebble-crab", level: 8, x: 5160, y: 620, members: [
      { id: "l9", key: "pebble-crab", level: 8, x: 5160, y: 620 },
    ] },
    { id: "s10", key: "pebble-crab", level: 8, x: 5440, y: 520, members: [
      { id: "l10", key: "pebble-crab", level: 8, x: 5440, y: 520 },
    ] },
    { id: "s11", key: "pebble-crab", level: 8, x: 5720, y: 520, members: [
      { id: "l11", key: "pebble-crab", level: 8, x: 5720, y: 520 },
    ] },
    { id: "s12", key: "rookie-goblin", level: 11, x: 400, y: 1160, members: [
      { id: "l12", key: "rookie-goblin", level: 11, x: 400, y: 1160 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 440, y: 900, members: [
      { id: "l13", key: "rookie-goblin", level: 12, x: 440, y: 900 },
    ] },
    { id: "s14", key: "acorn-beetle", level: 9, x: 1680, y: 1280, members: [
      { id: "l14", key: "acorn-beetle", level: 9, x: 1680, y: 1280 },
    ] },
    { id: "s15", key: "rookie-goblin", level: 11, x: 1820, y: 900, members: [
      { id: "l15", key: "rookie-goblin", level: 11, x: 1820, y: 900 },
    ] },
    { id: "s16", key: "acorn-beetle", level: 8, x: 1980, y: 1360, members: [
      { id: "l16", key: "acorn-beetle", level: 8, x: 1980, y: 1360 },
    ] },
    { id: "s17", key: "acorn-beetle", level: 9, x: 2140, y: 1080, members: [
      { id: "l17", key: "acorn-beetle", level: 9, x: 2140, y: 1080 },
    ] },
    { id: "s18", key: "acorn-beetle", level: 10, x: 2440, y: 820, members: [
      { id: "l18", key: "acorn-beetle", level: 10, x: 2440, y: 820 },
    ] },
    { id: "s19", key: "acorn-beetle", level: 8, x: 2680, y: 1200, members: [
      { id: "l19", key: "acorn-beetle", level: 8, x: 2680, y: 1200 },
    ] },
    { id: "s20", key: "pebble-crab", level: 7, x: 3480, y: 1400, members: [
      { id: "l20", key: "pebble-crab", level: 7, x: 3480, y: 1400 },
    ] },
    { id: "s21", key: "pebble-crab", level: 7, x: 3740, y: 1190, members: [
      { id: "l21", key: "pebble-crab", level: 7, x: 3740, y: 1260 },
      { id: "l22", key: "pebble-crab", level: 7, x: 3740, y: 1120 },
    ] },
    { id: "s22", key: "pebble-crab", level: 8, x: 3780, y: 740, members: [
      { id: "l23", key: "pebble-crab", level: 8, x: 3780, y: 740 },
    ] },
    { id: "s23", key: "pebble-crab", level: 7, x: 4040, y: 1090, members: [
      { id: "l24", key: "pebble-crab", level: 7, x: 4040, y: 1160 },
      { id: "l25", key: "pebble-crab", level: 7, x: 4040, y: 1020 },
    ] },
    { id: "s24", key: "pebble-crab", level: 6, x: 5220, y: 1100, members: [
      { id: "l26", key: "pebble-crab", level: 6, x: 5220, y: 1100 },
    ] },
    { id: "s25", key: "pebble-crab", level: 6, x: 5240, y: 1310, members: [
      { id: "l27", key: "pebble-crab", level: 6, x: 5180, y: 1340 },
      { id: "l28", key: "pebble-crab", level: 6, x: 5300, y: 1280 },
    ] },
    { id: "s26", key: "pebble-crab", level: 7, x: 5360, y: 800, members: [
      { id: "l29", key: "pebble-crab", level: 7, x: 5360, y: 800 },
    ] },
    { id: "s27", key: "pebble-crab", level: 6, x: 5540, y: 1370, members: [
      { id: "l30", key: "pebble-crab", level: 6, x: 5500, y: 1420 },
      { id: "l31", key: "pebble-crab", level: 6, x: 5580, y: 1320 },
    ] },
    { id: "s28", key: "pebble-crab", level: 7, x: 5580, y: 840, members: [
      { id: "l32", key: "pebble-crab", level: 7, x: 5580, y: 840 },
    ] },
    { id: "s29", key: "pebble-crab", level: 7, x: 5740, y: 1120, members: [
      { id: "l33", key: "pebble-crab", level: 7, x: 5740, y: 1120 },
    ] },
    { id: "s30", key: "pebble-crab", level: 7, x: 5800, y: 840, members: [
      { id: "l34", key: "pebble-crab", level: 7, x: 5800, y: 840 },
    ] },
    { id: "s31", key: "pebble-crab", level: 6, x: 6090, y: 1340, members: [
      { id: "l35", key: "pebble-crab", level: 6, x: 6160, y: 1340 },
      { id: "l36", key: "pebble-crab", level: 6, x: 6020, y: 1340 },
    ] },
    { id: "s32", key: "pebble-crab", level: 7, x: 6240, y: 940, members: [
      { id: "l37", key: "pebble-crab", level: 7, x: 6240, y: 940 },
    ] },
    { id: "s33", key: "pebble-crab", level: 7, x: 6600, y: 1300, members: [
      { id: "l38", key: "pebble-crab", level: 7, x: 6600, y: 1300 },
    ] },
    { id: "s34", key: "pebble-crab", level: 8, x: 7000, y: 1100, members: [
      { id: "l39", key: "pebble-crab", level: 8, x: 7000, y: 1100 },
    ] },
    { id: "s35", key: "pebble-crab", level: 8, x: 7210, y: 1040, members: [
      { id: "l40", key: "pebble-crab", level: 8, x: 7280, y: 1040 },
      { id: "l41", key: "pebble-crab", level: 8, x: 7140, y: 1040 },
    ] },
    { id: "s36", key: "rookie-goblin", level: 10, x: 470, y: 1460, members: [
      { id: "l42", key: "rookie-goblin", level: 10, x: 400, y: 1460 },
      { id: "l43", key: "rookie-goblin", level: 10, x: 540, y: 1460 },
    ] },
    { id: "s37", key: "rookie-goblin", level: 10, x: 550, y: 1720, members: [
      { id: "l44", key: "rookie-goblin", level: 10, x: 480, y: 1720 },
      { id: "l45", key: "rookie-goblin", level: 10, x: 620, y: 1720 },
    ] },
    { id: "s38", key: "rookie-goblin", level: 11, x: 840, y: 2100, members: [
      { id: "l46", key: "rookie-goblin", level: 11, x: 840, y: 2100 },
    ] },
    { id: "s39", key: "rookie-goblin", level: 12, x: 980, y: 1670, members: [
      { id: "l47", key: "rookie-goblin", level: 12, x: 980, y: 1740 },
      { id: "l48", key: "rookie-goblin", level: 12, x: 980, y: 1600 },
    ] },
    { id: "s40", key: "rookie-goblin", level: 10, x: 1520, y: 1670, members: [
      { id: "l49", key: "rookie-goblin", level: 10, x: 1480, y: 1720 },
      { id: "l50", key: "rookie-goblin", level: 10, x: 1560, y: 1620 },
    ] },
    { id: "s41", key: "acorn-beetle", level: 9, x: 1700, y: 1720, members: [
      { id: "l51", key: "acorn-beetle", level: 9, x: 1700, y: 1720 },
    ] },
    { id: "s42", key: "acorn-beetle", level: 9, x: 1720, y: 2020, members: [
      { id: "l52", key: "acorn-beetle", level: 9, x: 1720, y: 2020 },
    ] },
    { id: "s43", key: "acorn-beetle", level: 9, x: 1920, y: 1660, members: [
      { id: "l53", key: "acorn-beetle", level: 9, x: 1920, y: 1660 },
    ] },
    { id: "s44", key: "acorn-beetle", level: 8, x: 2500, y: 2120, members: [
      { id: "l54", key: "acorn-beetle", level: 8, x: 2500, y: 2120 },
    ] },
    { id: "s45", key: "acorn-beetle", level: 8, x: 2600, y: 1800, members: [
      { id: "l55", key: "acorn-beetle", level: 8, x: 2600, y: 1800 },
    ] },
    { id: "s46", key: "acorn-beetle", level: 7, x: 2820, y: 1880, members: [
      { id: "l56", key: "acorn-beetle", level: 7, x: 2820, y: 1880 },
    ] },
    { id: "s47", key: "acorn-beetle", level: 7, x: 2940, y: 2100, members: [
      { id: "l57", key: "acorn-beetle", level: 7, x: 2940, y: 2100 },
    ] },
    { id: "s48", key: "acorn-beetle", level: 7, x: 3020, y: 1920, members: [
      { id: "l58", key: "acorn-beetle", level: 7, x: 3020, y: 1920 },
    ] },
    { id: "s49", key: "acorn-beetle", level: 7, x: 3350, y: 1700, members: [
      { id: "l59", key: "acorn-beetle", level: 7, x: 3320, y: 1760 },
      { id: "l60", key: "acorn-beetle", level: 7, x: 3380, y: 1640 },
    ] },
    { id: "s50", key: "acorn-beetle", level: 6, x: 3380, y: 2140, members: [
      { id: "l61", key: "acorn-beetle", level: 6, x: 3380, y: 2140 },
    ] },
    { id: "s51", key: "pebble-crab", level: 6, x: 3520, y: 1840, members: [
      { id: "l62", key: "pebble-crab", level: 6, x: 3520, y: 1840 },
    ] },
    { id: "s52", key: "pebble-crab", level: 8, x: 4490, y: 1560, members: [
      { id: "l63", key: "pebble-crab", level: 8, x: 4420, y: 1560 },
      { id: "l64", key: "pebble-crab", level: 8, x: 4560, y: 1560 },
    ] },
    { id: "s53", key: "pebble-crab", level: 6, x: 4860, y: 1480, members: [
      { id: "l65", key: "pebble-crab", level: 6, x: 4860, y: 1480 },
    ] },
    { id: "s54", key: "puffcap", level: 5, x: 5110, y: 1970, members: [
      { id: "l66", key: "puffcap", level: 5, x: 5160, y: 2000 },
      { id: "l67", key: "puffcap", level: 5, x: 5060, y: 1940 },
    ] },
    { id: "s55", key: "puffcap", level: 5, x: 5530, y: 1830, members: [
      { id: "l68", key: "puffcap", level: 5, x: 5540, y: 1780 },
      { id: "l69", key: "puffcap", level: 5, x: 5520, y: 1880 },
    ] },
    { id: "s56", key: "puffcap", level: 4, x: 5540, y: 2000, members: [
      { id: "l70", key: "puffcap", level: 4, x: 5540, y: 2000 },
    ] },
    { id: "s57", key: "puffcap", level: 4, x: 5780, y: 2040, members: [
      { id: "l71", key: "puffcap", level: 4, x: 5740, y: 2000 },
      { id: "l72", key: "puffcap", level: 4, x: 5820, y: 2080 },
    ] },
    { id: "s58", key: "puffcap", level: 5, x: 6010, y: 2040, members: [
      { id: "l73", key: "puffcap", level: 5, x: 6080, y: 2040 },
      { id: "l74", key: "puffcap", level: 5, x: 5940, y: 2040 },
    ] },
    { id: "s59", key: "pebble-crab", level: 6, x: 6100, y: 1660, members: [
      { id: "l75", key: "pebble-crab", level: 6, x: 6100, y: 1660 },
    ] },
    { id: "s60", key: "puffcap", level: 5, x: 6380, y: 2020, members: [
      { id: "l76", key: "puffcap", level: 5, x: 6380, y: 2020 },
    ] },
    { id: "s61", key: "sprout-bun", level: 6, x: 6660, y: 1880, members: [
      { id: "l77", key: "sprout-bun", level: 6, x: 6660, y: 1880 },
    ] },
    { id: "s62", key: "pebble-crab", level: 7, x: 7170, y: 1460, members: [
      { id: "l78", key: "pebble-crab", level: 7, x: 7220, y: 1500 },
      { id: "l79", key: "pebble-crab", level: 7, x: 7120, y: 1420 },
    ] },
    { id: "s63", key: "rookie-goblin", level: 10, x: 880, y: 2500, members: [
      { id: "l80", key: "rookie-goblin", level: 10, x: 880, y: 2500 },
    ] },
    { id: "s64", key: "rookie-goblin", level: 10, x: 980, y: 2230, members: [
      { id: "l81", key: "rookie-goblin", level: 10, x: 980, y: 2300 },
      { id: "l82", key: "rookie-goblin", level: 10, x: 980, y: 2160 },
    ] },
    { id: "s65", key: "rookie-goblin", level: 11, x: 1200, y: 2460, members: [
      { id: "l83", key: "rookie-goblin", level: 11, x: 1200, y: 2460 },
    ] },
    { id: "s66", key: "rookie-goblin", level: 10, x: 1300, y: 2720, members: [
      { id: "l84", key: "rookie-goblin", level: 10, x: 1300, y: 2720 },
    ] },
    { id: "s67", key: "rookie-goblin", level: 10, x: 1380, y: 2160, members: [
      { id: "l85", key: "rookie-goblin", level: 10, x: 1380, y: 2160 },
    ] },
    { id: "s68", key: "rookie-goblin", level: 10, x: 1400, y: 2420, members: [
      { id: "l86", key: "rookie-goblin", level: 10, x: 1400, y: 2420 },
    ] },
    { id: "s69", key: "acorn-beetle", level: 10, x: 1580, y: 2220, members: [
      { id: "l87", key: "acorn-beetle", level: 10, x: 1580, y: 2220 },
    ] },
    { id: "s70", key: "rookie-goblin", level: 10, x: 1580, y: 2500, members: [
      { id: "l88", key: "rookie-goblin", level: 10, x: 1580, y: 2500 },
    ] },
    { id: "s71", key: "acorn-beetle", level: 9, x: 1830, y: 2450, members: [
      { id: "l89", key: "acorn-beetle", level: 9, x: 1880, y: 2480 },
      { id: "l90", key: "acorn-beetle", level: 9, x: 1780, y: 2420 },
    ] },
    { id: "s72", key: "rookie-goblin", level: 9, x: 1840, y: 2740, members: [
      { id: "l91", key: "rookie-goblin", level: 9, x: 1840, y: 2740 },
    ] },
    { id: "s73", key: "rookie-goblin", level: 8, x: 2160, y: 2800, members: [
      { id: "l92", key: "rookie-goblin", level: 8, x: 2160, y: 2800 },
    ] },
    { id: "s74", key: "rookie-goblin", level: 8, x: 2540, y: 2620, members: [
      { id: "l93", key: "rookie-goblin", level: 8, x: 2540, y: 2620 },
    ] },
    { id: "s75", key: "acorn-beetle", level: 7, x: 2760, y: 2300, members: [
      { id: "l94", key: "acorn-beetle", level: 7, x: 2760, y: 2300 },
    ] },
    { id: "s76", key: "acorn-beetle", level: 7, x: 2880, y: 2600, members: [
      { id: "l95", key: "acorn-beetle", level: 7, x: 2880, y: 2600 },
    ] },
    { id: "s77", key: "acorn-beetle", level: 7, x: 3060, y: 2860, members: [
      { id: "l96", key: "acorn-beetle", level: 7, x: 3060, y: 2860 },
    ] },
    { id: "s78", key: "acorn-beetle", level: 6, x: 3280, y: 2630, members: [
      { id: "l97", key: "acorn-beetle", level: 6, x: 3280, y: 2560 },
      { id: "l98", key: "acorn-beetle", level: 6, x: 3280, y: 2700 },
    ] },
    { id: "s79", key: "acorn-beetle", level: 6, x: 3560, y: 2750, members: [
      { id: "l99", key: "acorn-beetle", level: 6, x: 3520, y: 2800 },
      { id: "l100", key: "acorn-beetle", level: 6, x: 3600, y: 2700 },
    ] },
    { id: "s80", key: "acorn-beetle", level: 6, x: 3760, y: 2660, members: [
      { id: "l101", key: "acorn-beetle", level: 6, x: 3760, y: 2660 },
    ] },
    { id: "s81", key: "puffcap", level: 4, x: 5120, y: 2300, members: [
      { id: "l102", key: "puffcap", level: 4, x: 5120, y: 2300 },
    ] },
    { id: "s82", key: "puffcap", level: 3, x: 5140, y: 2560, members: [
      { id: "l103", key: "puffcap", level: 3, x: 5140, y: 2560 },
    ] },
    { id: "s83", key: "puffcap", level: 4, x: 5500, y: 2300, members: [
      { id: "l104", key: "puffcap", level: 4, x: 5500, y: 2300 },
    ] },
    { id: "s84", key: "puffcap", level: 3, x: 5600, y: 2590, members: [
      { id: "l105", key: "puffcap", level: 3, x: 5560, y: 2540 },
      { id: "l106", key: "puffcap", level: 3, x: 5640, y: 2640 },
    ] },
    { id: "s85", key: "leaf-slime", level: 3, x: 5600, y: 2760, members: [
      { id: "l107", key: "leaf-slime", level: 3, x: 5600, y: 2760 },
    ] },
    { id: "s86", key: "leaf-slime", level: 3, x: 5890, y: 2720, members: [
      { id: "l108", key: "leaf-slime", level: 3, x: 5820, y: 2720 },
      { id: "l109", key: "leaf-slime", level: 3, x: 5960, y: 2720 },
    ] },
    { id: "s87", key: "puffcap", level: 3, x: 6060, y: 2640, members: [
      { id: "l110", key: "puffcap", level: 3, x: 6060, y: 2640 },
    ] },
    { id: "s88", key: "puffcap", level: 4, x: 6180, y: 2360, members: [
      { id: "l111", key: "puffcap", level: 4, x: 6180, y: 2360 },
    ] },
    { id: "s89", key: "puffcap", level: 4, x: 6280, y: 2560, members: [
      { id: "l112", key: "puffcap", level: 4, x: 6280, y: 2560 },
    ] },
    { id: "s90", key: "puffcap", level: 4, x: 6640, y: 2480, members: [
      { id: "l113", key: "puffcap", level: 4, x: 6640, y: 2480 },
    ] },
    { id: "s91", key: "puffcap", level: 5, x: 6680, y: 2220, members: [
      { id: "l114", key: "puffcap", level: 5, x: 6680, y: 2220 },
    ] },
    { id: "s92", key: "puffcap", level: 5, x: 6760, y: 2360, members: [
      { id: "l115", key: "puffcap", level: 5, x: 6820, y: 2380 },
      { id: "l116", key: "puffcap", level: 5, x: 6700, y: 2340 },
    ] },
    { id: "s93", key: "puffcap", level: 5, x: 6940, y: 2700, members: [
      { id: "l117", key: "puffcap", level: 5, x: 6940, y: 2700 },
    ] },
    { id: "s94", key: "puffcap", level: 5, x: 7220, y: 2500, members: [
      { id: "l118", key: "puffcap", level: 5, x: 7220, y: 2500 },
    ] },
    { id: "s95", key: "puffcap", level: 5, x: 7230, y: 2740, members: [
      { id: "l119", key: "puffcap", level: 5, x: 7260, y: 2800 },
      { id: "l120", key: "puffcap", level: 5, x: 7200, y: 2680 },
    ] },
    { id: "s96", key: "rookie-goblin", level: 12, x: 400, y: 3540, members: [
      { id: "l121", key: "rookie-goblin", level: 12, x: 400, y: 3540 },
    ] },
    { id: "s97", key: "rookie-goblin", level: 11, x: 480, y: 3020, members: [
      { id: "l122", key: "rookie-goblin", level: 11, x: 480, y: 3020 },
    ] },
    { id: "s98", key: "rookie-goblin", level: 11, x: 660, y: 3300, members: [
      { id: "l123", key: "rookie-goblin", level: 11, x: 660, y: 3300 },
    ] },
    { id: "s99", key: "rookie-goblin", level: 9, x: 1360, y: 3380, members: [
      { id: "l124", key: "rookie-goblin", level: 9, x: 1360, y: 3380 },
    ] },
    { id: "s100", key: "rookie-goblin", level: 9, x: 1530, y: 3220, members: [
      { id: "l125", key: "rookie-goblin", level: 9, x: 1600, y: 3220 },
      { id: "l126", key: "rookie-goblin", level: 9, x: 1460, y: 3220 },
    ] },
    { id: "s101", key: "rookie-goblin", level: 8, x: 1560, y: 3420, members: [
      { id: "l127", key: "rookie-goblin", level: 8, x: 1560, y: 3420 },
    ] },
    { id: "s102", key: "rookie-goblin", level: 8, x: 1760, y: 3440, members: [
      { id: "l128", key: "rookie-goblin", level: 8, x: 1760, y: 3440 },
    ] },
    { id: "s103", key: "rookie-goblin", level: 9, x: 1800, y: 2940, members: [
      { id: "l129", key: "rookie-goblin", level: 9, x: 1800, y: 2940 },
    ] },
    { id: "s104", key: "rookie-goblin", level: 8, x: 2180, y: 3540, members: [
      { id: "l130", key: "rookie-goblin", level: 8, x: 2180, y: 3540 },
    ] },
    { id: "s105", key: "rookie-goblin", level: 8, x: 2220, y: 3240, members: [
      { id: "l131", key: "rookie-goblin", level: 8, x: 2220, y: 3240 },
    ] },
    { id: "s106", key: "acorn-beetle", level: 7, x: 2600, y: 3340, members: [
      { id: "l132", key: "acorn-beetle", level: 7, x: 2600, y: 3340 },
    ] },
    { id: "s107", key: "acorn-beetle", level: 6, x: 2980, y: 3330, members: [
      { id: "l133", key: "acorn-beetle", level: 6, x: 2920, y: 3320 },
      { id: "l134", key: "acorn-beetle", level: 6, x: 3040, y: 3340 },
    ] },
    { id: "s108", key: "pebble-crab", level: 5, x: 3720, y: 3380, members: [
      { id: "l135", key: "pebble-crab", level: 5, x: 3720, y: 3380 },
    ] },
    { id: "s109", key: "pebble-crab", level: 5, x: 3860, y: 3120, members: [
      { id: "l136", key: "pebble-crab", level: 5, x: 3860, y: 3120 },
    ] },
    { id: "s110", key: "leaf-slime", level: 2, x: 5280, y: 3350, members: [
      { id: "l137", key: "leaf-slime", level: 2, x: 5280, y: 3400 },
      { id: "l138", key: "leaf-slime", level: 2, x: 5280, y: 3300 },
    ] },
    { id: "s111", key: "leaf-slime", level: 2, x: 5860, y: 3580, members: [
      { id: "l139", key: "leaf-slime", level: 2, x: 5860, y: 3580 },
    ] },
    { id: "s112", key: "leaf-slime", level: 3, x: 6040, y: 2940, members: [
      { id: "l140", key: "leaf-slime", level: 3, x: 6040, y: 2940 },
    ] },
    { id: "s113", key: "leaf-slime", level: 2, x: 6180, y: 3220, members: [
      { id: "l141", key: "leaf-slime", level: 2, x: 6180, y: 3220 },
    ] },
    { id: "s114", key: "leaf-slime", level: 3, x: 6400, y: 3060, members: [
      { id: "l142", key: "leaf-slime", level: 3, x: 6400, y: 3060 },
    ] },
    { id: "s115", key: "puffcap", level: 3, x: 6660, y: 3540, members: [
      { id: "l143", key: "puffcap", level: 3, x: 6660, y: 3540 },
    ] },
    { id: "s116", key: "leaf-slime", level: 3, x: 6700, y: 3240, members: [
      { id: "l144", key: "leaf-slime", level: 3, x: 6700, y: 3240 },
    ] },
    { id: "s117", key: "leaf-slime", level: 4, x: 6980, y: 3360, members: [
      { id: "l145", key: "leaf-slime", level: 4, x: 6940, y: 3400 },
      { id: "l146", key: "leaf-slime", level: 4, x: 7020, y: 3320 },
    ] },
    { id: "s118", key: "puffcap", level: 5, x: 7260, y: 3520, members: [
      { id: "l147", key: "puffcap", level: 5, x: 7260, y: 3520 },
    ] },
    { id: "s119", key: "puffcap", level: 5, x: 7280, y: 3100, members: [
      { id: "l148", key: "puffcap", level: 5, x: 7280, y: 3100 },
    ] },
    { id: "s120", key: "rookie-goblin", level: 12, x: 460, y: 3880, members: [
      { id: "l149", key: "rookie-goblin", level: 12, x: 460, y: 3880 },
    ] },
    { id: "s121", key: "rookie-goblin", level: 12, x: 600, y: 3720, members: [
      { id: "l150", key: "rookie-goblin", level: 12, x: 600, y: 3720 },
    ] },
    { id: "s122", key: "rookie-goblin", level: 10, x: 1140, y: 3620, members: [
      { id: "l151", key: "rookie-goblin", level: 10, x: 1140, y: 3620 },
    ] },
    { id: "s123", key: "rookie-goblin", level: 10, x: 1320, y: 3860, members: [
      { id: "l152", key: "rookie-goblin", level: 10, x: 1320, y: 3860 },
    ] },
    { id: "s124", key: "rookie-goblin", level: 9, x: 1360, y: 3640, members: [
      { id: "l153", key: "rookie-goblin", level: 9, x: 1360, y: 3640 },
    ] },
    { id: "s125", key: "rookie-goblin", level: 8, x: 1600, y: 3770, members: [
      { id: "l154", key: "rookie-goblin", level: 8, x: 1600, y: 3700 },
      { id: "l155", key: "rookie-goblin", level: 8, x: 1600, y: 3840 },
    ] },
    { id: "s126", key: "sprout-bun", level: 5, x: 3300, y: 3880, members: [
      { id: "l156", key: "sprout-bun", level: 5, x: 3300, y: 3880 },
    ] },
    { id: "s127", key: "sprout-bun", level: 5, x: 3420, y: 3680, members: [
      { id: "l157", key: "sprout-bun", level: 5, x: 3420, y: 3680 },
    ] },
    { id: "s128", key: "sprout-bun", level: 5, x: 3600, y: 3830, members: [
      { id: "l158", key: "sprout-bun", level: 5, x: 3600, y: 3880 },
      { id: "l159", key: "sprout-bun", level: 5, x: 3600, y: 3780 },
    ] },
    { id: "s129", key: "sprout-bun", level: 5, x: 3900, y: 3840, members: [
      { id: "l160", key: "sprout-bun", level: 5, x: 3900, y: 3840 },
    ] },
    { id: "s130", key: "leaf-slime", level: 2, x: 5040, y: 3770, members: [
      { id: "l161", key: "leaf-slime", level: 2, x: 5040, y: 3840 },
      { id: "l162", key: "leaf-slime", level: 2, x: 5040, y: 3700 },
    ] },
    { id: "s131", key: "leaf-slime", level: 2, x: 6040, y: 3760, members: [
      { id: "l163", key: "leaf-slime", level: 2, x: 6040, y: 3760 },
    ] },
    { id: "s132", key: "leaf-slime", level: 3, x: 6920, y: 3660, members: [
      { id: "l164", key: "leaf-slime", level: 3, x: 6920, y: 3660 },
    ] },
  ],
  // amber-root-01: 120 ตัว (เดี่ยว 74 · คู่ 23) · รวมกับฝูง 98 = 218
  "amber-root-01": [
    { id: "s1", key: "grove-cinder-stag", level: 41, x: 660, y: 710, members: [
      { id: "l1", key: "grove-cinder-stag", level: 41, x: 660, y: 710 },
    ] },
    { id: "s2", key: "grove-cinder-stag", level: 41, x: 850, y: 570, members: [
      { id: "l2", key: "grove-cinder-stag", level: 41, x: 920, y: 570 },
      { id: "l3", key: "grove-cinder-stag", level: 41, x: 780, y: 570 },
    ] },
    { id: "s3", key: "grove-cinder-stag", level: 41, x: 1980, y: 570, members: [
      { id: "l4", key: "grove-cinder-stag", level: 41, x: 1980, y: 570 },
    ] },
    { id: "s4", key: "grove-cinder-stag", level: 41, x: 2460, y: 590, members: [
      { id: "l5", key: "grove-cinder-stag", level: 41, x: 2460, y: 590 },
    ] },
    { id: "s5", key: "grove-cinder-stag", level: 41, x: 2900, y: 570, members: [
      { id: "l6", key: "grove-cinder-stag", level: 41, x: 2900, y: 570 },
    ] },
    { id: "s6", key: "grove-heartroot-wraith", level: 42, x: 3810, y: 570, members: [
      { id: "l7", key: "grove-heartroot-wraith", level: 42, x: 3880, y: 570 },
      { id: "l8", key: "grove-heartroot-wraith", level: 42, x: 3740, y: 570 },
    ] },
    { id: "s7", key: "grove-heartroot-wraith", level: 42, x: 4660, y: 650, members: [
      { id: "l9", key: "grove-heartroot-wraith", level: 42, x: 4660, y: 650 },
    ] },
    { id: "s8", key: "grove-birch-whistler", level: 40, x: 5050, y: 570, members: [
      { id: "l10", key: "grove-birch-whistler", level: 40, x: 5120, y: 570 },
      { id: "l11", key: "grove-birch-whistler", level: 40, x: 4980, y: 570 },
    ] },
    { id: "s9", key: "grove-birch-whistler", level: 40, x: 5580, y: 570, members: [
      { id: "l12", key: "grove-birch-whistler", level: 40, x: 5640, y: 570 },
      { id: "l13", key: "grove-birch-whistler", level: 40, x: 5520, y: 570 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 40, x: 6040, y: 680, members: [
      { id: "l14", key: "grove-birch-whistler", level: 40, x: 6040, y: 750 },
      { id: "l15", key: "grove-birch-whistler", level: 40, x: 6040, y: 610 },
    ] },
    { id: "s11", key: "grove-birch-whistler", level: 40, x: 6500, y: 570, members: [
      { id: "l16", key: "grove-birch-whistler", level: 40, x: 6500, y: 570 },
    ] },
    { id: "s12", key: "grove-birch-whistler", level: 40, x: 7200, y: 570, members: [
      { id: "l17", key: "grove-birch-whistler", level: 40, x: 7200, y: 570 },
    ] },
    { id: "s13", key: "grove-cinder-stag", level: 41, x: 680, y: 1230, members: [
      { id: "l18", key: "grove-cinder-stag", level: 41, x: 680, y: 1230 },
    ] },
    { id: "s14", key: "grove-cinder-stag", level: 40, x: 2400, y: 1110, members: [
      { id: "l19", key: "grove-cinder-stag", level: 40, x: 2400, y: 1110 },
    ] },
    { id: "s15", key: "grove-cinder-stag", level: 40, x: 2520, y: 1390, members: [
      { id: "l20", key: "grove-cinder-stag", level: 40, x: 2520, y: 1390 },
    ] },
    { id: "s16", key: "grove-cinder-stag", level: 41, x: 2720, y: 990, members: [
      { id: "l21", key: "grove-cinder-stag", level: 41, x: 2720, y: 990 },
    ] },
    { id: "s17", key: "grove-cinder-stag", level: 40, x: 2950, y: 1050, members: [
      { id: "l22", key: "grove-cinder-stag", level: 40, x: 3020, y: 1050 },
      { id: "l23", key: "grove-cinder-stag", level: 40, x: 2880, y: 1050 },
    ] },
    { id: "s18", key: "grove-cinder-stag", level: 40, x: 3140, y: 1390, members: [
      { id: "l24", key: "grove-cinder-stag", level: 40, x: 3140, y: 1390 },
    ] },
    { id: "s19", key: "grove-heartroot-wraith", level: 41, x: 3380, y: 1070, members: [
      { id: "l25", key: "grove-heartroot-wraith", level: 41, x: 3380, y: 1070 },
    ] },
    { id: "s20", key: "grove-cinder-stag", level: 40, x: 3640, y: 1270, members: [
      { id: "l26", key: "grove-cinder-stag", level: 40, x: 3640, y: 1270 },
    ] },
    { id: "s21", key: "grove-cinder-stag", level: 40, x: 3820, y: 930, members: [
      { id: "l27", key: "grove-cinder-stag", level: 40, x: 3820, y: 930 },
    ] },
    { id: "s22", key: "grove-heartroot-wraith", level: 41, x: 4020, y: 1390, members: [
      { id: "l28", key: "grove-heartroot-wraith", level: 41, x: 4020, y: 1390 },
    ] },
    { id: "s23", key: "grove-heartroot-wraith", level: 41, x: 4180, y: 1150, members: [
      { id: "l29", key: "grove-heartroot-wraith", level: 41, x: 4180, y: 1150 },
    ] },
    { id: "s24", key: "grove-birch-whistler", level: 39, x: 4900, y: 970, members: [
      { id: "l30", key: "grove-birch-whistler", level: 39, x: 4900, y: 970 },
    ] },
    { id: "s25", key: "grove-birch-whistler", level: 39, x: 5120, y: 1370, members: [
      { id: "l31", key: "grove-birch-whistler", level: 39, x: 5120, y: 1370 },
    ] },
    { id: "s26", key: "grove-birch-whistler", level: 39, x: 5780, y: 1310, members: [
      { id: "l32", key: "grove-birch-whistler", level: 39, x: 5780, y: 1310 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 38, x: 6680, y: 1430, members: [
      { id: "l33", key: "grove-birch-whistler", level: 38, x: 6680, y: 1430 },
    ] },
    { id: "s28", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1330, members: [
      { id: "l34", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1330 },
    ] },
    { id: "s29", key: "grove-cinder-stag", level: 41, x: 660, y: 1850, members: [
      { id: "l35", key: "grove-cinder-stag", level: 41, x: 660, y: 1850 },
    ] },
    { id: "s30", key: "grove-cinder-stag", level: 41, x: 720, y: 1510, members: [
      { id: "l36", key: "grove-cinder-stag", level: 41, x: 720, y: 1510 },
    ] },
    { id: "s31", key: "grove-cinder-stag", level: 41, x: 920, y: 2010, members: [
      { id: "l37", key: "grove-cinder-stag", level: 41, x: 920, y: 2010 },
    ] },
    { id: "s32", key: "grove-cinder-stag", level: 40, x: 1020, y: 1550, members: [
      { id: "l38", key: "grove-cinder-stag", level: 40, x: 1020, y: 1550 },
    ] },
    { id: "s33", key: "grove-cinder-stag", level: 40, x: 1920, y: 2110, members: [
      { id: "l39", key: "grove-cinder-stag", level: 40, x: 1920, y: 2110 },
    ] },
    { id: "s34", key: "grove-cinder-stag", level: 40, x: 1940, y: 1710, members: [
      { id: "l40", key: "grove-cinder-stag", level: 40, x: 1940, y: 1710 },
    ] },
    { id: "s35", key: "grove-cinder-stag", level: 40, x: 2200, y: 1490, members: [
      { id: "l41", key: "grove-cinder-stag", level: 40, x: 2200, y: 1490 },
    ] },
    { id: "s36", key: "grove-cinder-stag", level: 40, x: 2760, y: 2150, members: [
      { id: "l42", key: "grove-cinder-stag", level: 40, x: 2760, y: 2150 },
    ] },
    { id: "s37", key: "grove-cinder-stag", level: 40, x: 2840, y: 1590, members: [
      { id: "l43", key: "grove-cinder-stag", level: 40, x: 2840, y: 1590 },
    ] },
    { id: "s38", key: "grove-heartroot-wraith", level: 41, x: 3030, y: 1950, members: [
      { id: "l44", key: "grove-heartroot-wraith", level: 41, x: 3100, y: 1950 },
      { id: "l45", key: "grove-heartroot-wraith", level: 41, x: 2960, y: 1950 },
    ] },
    { id: "s39", key: "grove-heartroot-wraith", level: 40, x: 3500, y: 2120, members: [
      { id: "l46", key: "grove-heartroot-wraith", level: 40, x: 3500, y: 2190 },
      { id: "l47", key: "grove-heartroot-wraith", level: 40, x: 3500, y: 2050 },
    ] },
    { id: "s40", key: "grove-heartroot-wraith", level: 41, x: 4860, y: 1690, members: [
      { id: "l48", key: "grove-heartroot-wraith", level: 41, x: 4860, y: 1690 },
    ] },
    { id: "s41", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 1950, members: [
      { id: "l49", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 1950 },
    ] },
    { id: "s42", key: "grove-birch-whistler", level: 39, x: 5790, y: 1990, members: [
      { id: "l50", key: "grove-birch-whistler", level: 39, x: 5760, y: 2050 },
      { id: "l51", key: "grove-birch-whistler", level: 39, x: 5820, y: 1930 },
    ] },
    { id: "s43", key: "grove-birch-whistler", level: 39, x: 5860, y: 1720, members: [
      { id: "l52", key: "grove-birch-whistler", level: 39, x: 5920, y: 1750 },
      { id: "l53", key: "grove-birch-whistler", level: 39, x: 5800, y: 1690 },
    ] },
    { id: "s44", key: "grove-birch-whistler", level: 39, x: 6220, y: 1850, members: [
      { id: "l54", key: "grove-birch-whistler", level: 39, x: 6220, y: 1850 },
    ] },
    { id: "s45", key: "grove-timber-sawyer", level: 38, x: 6680, y: 2030, members: [
      { id: "l55", key: "grove-timber-sawyer", level: 38, x: 6680, y: 2030 },
    ] },
    { id: "s46", key: "grove-birch-whistler", level: 39, x: 6710, y: 1730, members: [
      { id: "l56", key: "grove-birch-whistler", level: 39, x: 6780, y: 1730 },
      { id: "l57", key: "grove-birch-whistler", level: 39, x: 6640, y: 1730 },
    ] },
    { id: "s47", key: "grove-birch-whistler", level: 40, x: 6960, y: 1450, members: [
      { id: "l58", key: "grove-birch-whistler", level: 40, x: 6960, y: 1450 },
    ] },
    { id: "s48", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2860, members: [
      { id: "l59", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2930 },
      { id: "l60", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2790 },
    ] },
    { id: "s49", key: "grove-goldfish-bell", level: 37, x: 1860, y: 2490, members: [
      { id: "l61", key: "grove-goldfish-bell", level: 37, x: 1860, y: 2490 },
    ] },
    { id: "s50", key: "grove-goldfish-bell", level: 37, x: 2060, y: 2620, members: [
      { id: "l62", key: "grove-goldfish-bell", level: 37, x: 2060, y: 2690 },
      { id: "l63", key: "grove-goldfish-bell", level: 37, x: 2060, y: 2550 },
    ] },
    { id: "s51", key: "grove-cinder-stag", level: 40, x: 2220, y: 2230, members: [
      { id: "l64", key: "grove-cinder-stag", level: 40, x: 2220, y: 2230 },
    ] },
    { id: "s52", key: "grove-goldfish-bell", level: 37, x: 2320, y: 2570, members: [
      { id: "l65", key: "grove-goldfish-bell", level: 37, x: 2320, y: 2570 },
    ] },
    { id: "s53", key: "grove-cinder-stag", level: 40, x: 2520, y: 2290, members: [
      { id: "l66", key: "grove-cinder-stag", level: 40, x: 2520, y: 2290 },
    ] },
    { id: "s54", key: "grove-goldfish-bell", level: 37, x: 2720, y: 2790, members: [
      { id: "l67", key: "grove-goldfish-bell", level: 37, x: 2720, y: 2790 },
    ] },
    { id: "s55", key: "grove-heartroot-wraith", level: 41, x: 2950, y: 2410, members: [
      { id: "l68", key: "grove-heartroot-wraith", level: 41, x: 3020, y: 2410 },
      { id: "l69", key: "grove-heartroot-wraith", level: 41, x: 2880, y: 2410 },
    ] },
    { id: "s56", key: "grove-goldfish-bell", level: 36, x: 3200, y: 2870, members: [
      { id: "l70", key: "grove-goldfish-bell", level: 36, x: 3200, y: 2870 },
    ] },
    { id: "s57", key: "grove-heartroot-wraith", level: 40, x: 3340, y: 2570, members: [
      { id: "l71", key: "grove-heartroot-wraith", level: 40, x: 3340, y: 2570 },
    ] },
    { id: "s58", key: "grove-heartroot-wraith", level: 41, x: 5180, y: 2830, members: [
      { id: "l72", key: "grove-heartroot-wraith", level: 41, x: 5180, y: 2830 },
    ] },
    { id: "s59", key: "grove-heartroot-wraith", level: 41, x: 5200, y: 2320, members: [
      { id: "l73", key: "grove-heartroot-wraith", level: 41, x: 5200, y: 2250 },
      { id: "l74", key: "grove-heartroot-wraith", level: 41, x: 5200, y: 2390 },
    ] },
    { id: "s60", key: "grove-heartroot-wraith", level: 41, x: 5480, y: 2570, members: [
      { id: "l75", key: "grove-heartroot-wraith", level: 41, x: 5480, y: 2570 },
    ] },
    { id: "s61", key: "grove-heartroot-wraith", level: 41, x: 5560, y: 2270, members: [
      { id: "l76", key: "grove-heartroot-wraith", level: 41, x: 5560, y: 2270 },
    ] },
    { id: "s62", key: "grove-timber-sawyer", level: 38, x: 5840, y: 2630, members: [
      { id: "l77", key: "grove-timber-sawyer", level: 38, x: 5840, y: 2630 },
    ] },
    { id: "s63", key: "grove-timber-sawyer", level: 38, x: 6700, y: 2850, members: [
      { id: "l78", key: "grove-timber-sawyer", level: 38, x: 6700, y: 2850 },
    ] },
    { id: "s64", key: "grove-timber-sawyer", level: 38, x: 6730, y: 2310, members: [
      { id: "l79", key: "grove-timber-sawyer", level: 38, x: 6660, y: 2310 },
      { id: "l80", key: "grove-timber-sawyer", level: 38, x: 6800, y: 2310 },
    ] },
    { id: "s65", key: "grove-timber-sawyer", level: 37, x: 7040, y: 2590, members: [
      { id: "l81", key: "grove-timber-sawyer", level: 37, x: 7040, y: 2590 },
    ] },
    { id: "s66", key: "grove-timber-sawyer", level: 39, x: 7670, y: 2570, members: [
      { id: "l82", key: "grove-timber-sawyer", level: 39, x: 7740, y: 2570 },
      { id: "l83", key: "grove-timber-sawyer", level: 39, x: 7600, y: 2570 },
    ] },
    { id: "s67", key: "grove-goldfish-bell", level: 38, x: 680, y: 2950, members: [
      { id: "l84", key: "grove-goldfish-bell", level: 38, x: 680, y: 2950 },
    ] },
    { id: "s68", key: "grove-goldfish-bell", level: 36, x: 3420, y: 3210, members: [
      { id: "l85", key: "grove-goldfish-bell", level: 36, x: 3420, y: 3210 },
    ] },
    { id: "s69", key: "grove-heartroot-wraith", level: 40, x: 3780, y: 3150, members: [
      { id: "l86", key: "grove-heartroot-wraith", level: 40, x: 3780, y: 3150 },
    ] },
    { id: "s70", key: "grove-heartroot-wraith", level: 40, x: 4080, y: 3190, members: [
      { id: "l87", key: "grove-heartroot-wraith", level: 40, x: 4080, y: 3190 },
    ] },
    { id: "s71", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3260, members: [
      { id: "l88", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3330 },
      { id: "l89", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3190 },
    ] },
    { id: "s72", key: "grove-heartroot-wraith", level: 40, x: 4660, y: 3550, members: [
      { id: "l90", key: "grove-heartroot-wraith", level: 40, x: 4660, y: 3550 },
    ] },
    { id: "s73", key: "grove-heartroot-wraith", level: 40, x: 5000, y: 3350, members: [
      { id: "l91", key: "grove-heartroot-wraith", level: 40, x: 5000, y: 3350 },
    ] },
    { id: "s74", key: "grove-amber-cleft", level: 36, x: 5260, y: 3450, members: [
      { id: "l92", key: "grove-amber-cleft", level: 36, x: 5260, y: 3450 },
    ] },
    { id: "s75", key: "grove-heartroot-wraith", level: 40, x: 5400, y: 3170, members: [
      { id: "l93", key: "grove-heartroot-wraith", level: 40, x: 5400, y: 3170 },
    ] },
    { id: "s76", key: "grove-amber-cleft", level: 36, x: 5600, y: 3390, members: [
      { id: "l94", key: "grove-amber-cleft", level: 36, x: 5600, y: 3390 },
    ] },
    { id: "s77", key: "grove-amber-cleft", level: 37, x: 5700, y: 2970, members: [
      { id: "l95", key: "grove-amber-cleft", level: 37, x: 5700, y: 2970 },
    ] },
    { id: "s78", key: "grove-timber-sawyer", level: 38, x: 7230, y: 2890, members: [
      { id: "l96", key: "grove-timber-sawyer", level: 38, x: 7300, y: 2890 },
      { id: "l97", key: "grove-timber-sawyer", level: 38, x: 7160, y: 2890 },
    ] },
    { id: "s79", key: "grove-timber-sawyer", level: 38, x: 7740, y: 2910, members: [
      { id: "l98", key: "grove-timber-sawyer", level: 38, x: 7740, y: 2910 },
    ] },
    { id: "s80", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010, members: [
      { id: "l99", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010 },
    ] },
    { id: "s81", key: "grove-goldfish-bell", level: 37, x: 1340, y: 3950, members: [
      { id: "l100", key: "grove-goldfish-bell", level: 37, x: 1280, y: 3970 },
      { id: "l101", key: "grove-goldfish-bell", level: 37, x: 1400, y: 3930 },
    ] },
    { id: "s82", key: "grove-goldfish-bell", level: 37, x: 1620, y: 3930, members: [
      { id: "l102", key: "grove-goldfish-bell", level: 37, x: 1620, y: 3930 },
    ] },
    { id: "s83", key: "grove-goldfish-bell", level: 38, x: 2040, y: 3770, members: [
      { id: "l103", key: "grove-goldfish-bell", level: 38, x: 2040, y: 3770 },
    ] },
    { id: "s84", key: "grove-goldfish-bell", level: 36, x: 2860, y: 4010, members: [
      { id: "l104", key: "grove-goldfish-bell", level: 36, x: 2860, y: 4010 },
    ] },
    { id: "s85", key: "grove-goldfish-bell", level: 36, x: 3050, y: 3690, members: [
      { id: "l105", key: "grove-goldfish-bell", level: 36, x: 2980, y: 3690 },
      { id: "l106", key: "grove-goldfish-bell", level: 36, x: 3120, y: 3690 },
    ] },
    { id: "s86", key: "grove-goldfish-bell", level: 36, x: 3260, y: 3830, members: [
      { id: "l107", key: "grove-goldfish-bell", level: 36, x: 3260, y: 3830 },
    ] },
    { id: "s87", key: "grove-goldfish-bell", level: 36, x: 3470, y: 3930, members: [
      { id: "l108", key: "grove-goldfish-bell", level: 36, x: 3540, y: 3930 },
      { id: "l109", key: "grove-goldfish-bell", level: 36, x: 3400, y: 3930 },
    ] },
    { id: "s88", key: "grove-heartroot-wraith", level: 40, x: 4620, y: 3890, members: [
      { id: "l110", key: "grove-heartroot-wraith", level: 40, x: 4620, y: 3890 },
    ] },
    { id: "s89", key: "grove-amber-cleft", level: 36, x: 5340, y: 4010, members: [
      { id: "l111", key: "grove-amber-cleft", level: 36, x: 5340, y: 4010 },
    ] },
    { id: "s90", key: "grove-amber-cleft", level: 36, x: 5460, y: 3650, members: [
      { id: "l112", key: "grove-amber-cleft", level: 36, x: 5460, y: 3650 },
    ] },
    { id: "s91", key: "grove-amber-cleft", level: 36, x: 5680, y: 4010, members: [
      { id: "l113", key: "grove-amber-cleft", level: 36, x: 5680, y: 4010 },
    ] },
    { id: "s92", key: "grove-amber-cleft", level: 37, x: 6320, y: 3830, members: [
      { id: "l114", key: "grove-amber-cleft", level: 37, x: 6320, y: 3830 },
    ] },
    { id: "s93", key: "grove-amber-cleft", level: 37, x: 6510, y: 3730, members: [
      { id: "l115", key: "grove-amber-cleft", level: 37, x: 6580, y: 3730 },
      { id: "l116", key: "grove-amber-cleft", level: 37, x: 6440, y: 3730 },
    ] },
    { id: "s94", key: "grove-amber-cleft", level: 38, x: 6740, y: 3950, members: [
      { id: "l117", key: "grove-amber-cleft", level: 38, x: 6740, y: 3950 },
    ] },
    { id: "s95", key: "grove-amber-cleft", level: 38, x: 6900, y: 3730, members: [
      { id: "l118", key: "grove-amber-cleft", level: 38, x: 6900, y: 3730 },
    ] },
    { id: "s96", key: "grove-amber-cleft", level: 38, x: 7460, y: 3950, members: [
      { id: "l119", key: "grove-amber-cleft", level: 38, x: 7460, y: 3950 },
    ] },
    { id: "s97", key: "grove-amber-cleft", level: 38, x: 7740, y: 3650, members: [
      { id: "l120", key: "grove-amber-cleft", level: 38, x: 7740, y: 3650 },
    ] },
  ],
  // caravan-camp-01: 118 ตัว (เดี่ยว 74 · คู่ 22) · รวมกับฝูง 97 = 215
  "caravan-camp-01": [
    { id: "s1", key: "camp-undertow", level: 27, x: 1240, y: 650, members: [
      { id: "l1", key: "camp-undertow", level: 27, x: 1240, y: 580 },
      { id: "l2", key: "camp-undertow", level: 27, x: 1240, y: 720 },
    ] },
    { id: "s2", key: "camp-undertow", level: 27, x: 1640, y: 600, members: [
      { id: "l3", key: "camp-undertow", level: 27, x: 1640, y: 600 },
    ] },
    { id: "s3", key: "camp-undertow", level: 27, x: 2160, y: 620, members: [
      { id: "l4", key: "camp-undertow", level: 27, x: 2160, y: 620 },
    ] },
    { id: "s4", key: "camp-undertow", level: 27, x: 3240, y: 700, members: [
      { id: "l5", key: "camp-undertow", level: 27, x: 3240, y: 700 },
    ] },
    { id: "s5", key: "camp-coal-pot", level: 29, x: 3700, y: 580, members: [
      { id: "l6", key: "camp-coal-pot", level: 29, x: 3700, y: 580 },
    ] },
    { id: "s6", key: "camp-gale-wheel", level: 30, x: 5320, y: 560, members: [
      { id: "l7", key: "camp-gale-wheel", level: 30, x: 5320, y: 560 },
    ] },
    { id: "s7", key: "camp-gale-wheel", level: 31, x: 5820, y: 560, members: [
      { id: "l8", key: "camp-gale-wheel", level: 31, x: 5820, y: 560 },
    ] },
    { id: "s8", key: "camp-gale-wheel", level: 30, x: 6200, y: 660, members: [
      { id: "l9", key: "camp-gale-wheel", level: 30, x: 6200, y: 660 },
    ] },
    { id: "s9", key: "camp-gale-wheel", level: 31, x: 6600, y: 600, members: [
      { id: "l10", key: "camp-gale-wheel", level: 31, x: 6600, y: 600 },
    ] },
    { id: "s10", key: "camp-gale-wheel", level: 31, x: 7200, y: 620, members: [
      { id: "l11", key: "camp-gale-wheel", level: 31, x: 7200, y: 620 },
    ] },
    { id: "s11", key: "camp-gale-wheel", level: 31, x: 7500, y: 600, members: [
      { id: "l12", key: "camp-gale-wheel", level: 31, x: 7500, y: 600 },
    ] },
    { id: "s12", key: "camp-provision-rat", level: 26, x: 630, y: 1020, members: [
      { id: "l13", key: "camp-provision-rat", level: 26, x: 560, y: 1020 },
      { id: "l14", key: "camp-provision-rat", level: 26, x: 700, y: 1020 },
    ] },
    { id: "s13", key: "camp-provision-rat", level: 26, x: 760, y: 1360, members: [
      { id: "l15", key: "camp-provision-rat", level: 26, x: 760, y: 1360 },
    ] },
    { id: "s14", key: "camp-provision-rat", level: 26, x: 980, y: 1140, members: [
      { id: "l16", key: "camp-provision-rat", level: 26, x: 980, y: 1140 },
    ] },
    { id: "s15", key: "camp-undertow", level: 27, x: 1240, y: 1000, members: [
      { id: "l17", key: "camp-undertow", level: 27, x: 1240, y: 1000 },
    ] },
    { id: "s16", key: "camp-undertow", level: 26, x: 1480, y: 1330, members: [
      { id: "l18", key: "camp-undertow", level: 26, x: 1480, y: 1400 },
      { id: "l19", key: "camp-undertow", level: 26, x: 1480, y: 1260 },
    ] },
    { id: "s17", key: "camp-undertow", level: 28, x: 2320, y: 1160, members: [
      { id: "l20", key: "camp-undertow", level: 28, x: 2320, y: 1160 },
    ] },
    { id: "s18", key: "camp-coal-pot", level: 29, x: 3540, y: 810, members: [
      { id: "l21", key: "camp-coal-pot", level: 29, x: 3540, y: 880 },
      { id: "l22", key: "camp-coal-pot", level: 29, x: 3540, y: 740 },
    ] },
    { id: "s19", key: "camp-coal-pot", level: 29, x: 4230, y: 1420, members: [
      { id: "l23", key: "camp-coal-pot", level: 29, x: 4160, y: 1420 },
      { id: "l24", key: "camp-coal-pot", level: 29, x: 4300, y: 1420 },
    ] },
    { id: "s20", key: "camp-coal-pot", level: 29, x: 4480, y: 720, members: [
      { id: "l25", key: "camp-coal-pot", level: 29, x: 4480, y: 720 },
    ] },
    { id: "s21", key: "camp-coal-pot", level: 29, x: 4500, y: 1120, members: [
      { id: "l26", key: "camp-coal-pot", level: 29, x: 4500, y: 1120 },
    ] },
    { id: "s22", key: "camp-coal-pot", level: 29, x: 4610, y: 1380, members: [
      { id: "l27", key: "camp-coal-pot", level: 29, x: 4680, y: 1380 },
      { id: "l28", key: "camp-coal-pot", level: 29, x: 4540, y: 1380 },
    ] },
    { id: "s23", key: "camp-coal-pot", level: 29, x: 4930, y: 1020, members: [
      { id: "l29", key: "camp-coal-pot", level: 29, x: 4880, y: 1040 },
      { id: "l30", key: "camp-coal-pot", level: 29, x: 4980, y: 1000 },
    ] },
    { id: "s24", key: "camp-gale-wheel", level: 30, x: 5140, y: 1240, members: [
      { id: "l31", key: "camp-gale-wheel", level: 30, x: 5140, y: 1240 },
    ] },
    { id: "s25", key: "camp-gale-wheel", level: 30, x: 5420, y: 860, members: [
      { id: "l32", key: "camp-gale-wheel", level: 30, x: 5420, y: 860 },
    ] },
    { id: "s26", key: "camp-gale-wheel", level: 30, x: 5760, y: 1120, members: [
      { id: "l33", key: "camp-gale-wheel", level: 30, x: 5760, y: 1120 },
    ] },
    { id: "s27", key: "camp-gale-wheel", level: 30, x: 6200, y: 1060, members: [
      { id: "l34", key: "camp-gale-wheel", level: 30, x: 6200, y: 1060 },
    ] },
    { id: "s28", key: "camp-gale-wheel", level: 30, x: 6480, y: 920, members: [
      { id: "l35", key: "camp-gale-wheel", level: 30, x: 6480, y: 920 },
    ] },
    { id: "s29", key: "camp-gale-wheel", level: 30, x: 6880, y: 880, members: [
      { id: "l36", key: "camp-gale-wheel", level: 30, x: 6880, y: 880 },
    ] },
    { id: "s30", key: "camp-gale-wheel", level: 31, x: 7640, y: 1420, members: [
      { id: "l37", key: "camp-gale-wheel", level: 31, x: 7640, y: 1420 },
    ] },
    { id: "s31", key: "camp-provision-rat", level: 27, x: 600, y: 1800, members: [
      { id: "l38", key: "camp-provision-rat", level: 27, x: 600, y: 1800 },
    ] },
    { id: "s32", key: "camp-provision-rat", level: 27, x: 1180, y: 1540, members: [
      { id: "l39", key: "camp-provision-rat", level: 27, x: 1180, y: 1540 },
    ] },
    { id: "s33", key: "camp-provision-rat", level: 27, x: 1540, y: 1760, members: [
      { id: "l40", key: "camp-provision-rat", level: 27, x: 1540, y: 1760 },
    ] },
    { id: "s34", key: "camp-provision-rat", level: 28, x: 1560, y: 2140, members: [
      { id: "l41", key: "camp-provision-rat", level: 28, x: 1560, y: 2140 },
    ] },
    { id: "s35", key: "camp-undertow", level: 28, x: 1860, y: 1520, members: [
      { id: "l42", key: "camp-undertow", level: 28, x: 1860, y: 1520 },
    ] },
    { id: "s36", key: "camp-undertow", level: 27, x: 1910, y: 1860, members: [
      { id: "l43", key: "camp-undertow", level: 27, x: 1840, y: 1860 },
      { id: "l44", key: "camp-undertow", level: 27, x: 1980, y: 1860 },
    ] },
    { id: "s37", key: "camp-undertow", level: 28, x: 2160, y: 1580, members: [
      { id: "l45", key: "camp-undertow", level: 28, x: 2160, y: 1580 },
    ] },
    { id: "s38", key: "camp-undertow", level: 28, x: 2440, y: 1590, members: [
      { id: "l46", key: "camp-undertow", level: 28, x: 2440, y: 1520 },
      { id: "l47", key: "camp-undertow", level: 28, x: 2440, y: 1660 },
    ] },
    { id: "s39", key: "camp-undertow", level: 27, x: 2520, y: 2020, members: [
      { id: "l48", key: "camp-undertow", level: 27, x: 2520, y: 2020 },
    ] },
    { id: "s40", key: "camp-coal-pot", level: 29, x: 4900, y: 1600, members: [
      { id: "l49", key: "camp-coal-pot", level: 29, x: 4900, y: 1600 },
    ] },
    { id: "s41", key: "camp-coal-pot", level: 29, x: 5030, y: 2060, members: [
      { id: "l50", key: "camp-coal-pot", level: 29, x: 5100, y: 2060 },
      { id: "l51", key: "camp-coal-pot", level: 29, x: 4960, y: 2060 },
    ] },
    { id: "s42", key: "camp-gale-wheel", level: 30, x: 5500, y: 2140, members: [
      { id: "l52", key: "camp-gale-wheel", level: 30, x: 5500, y: 2140 },
    ] },
    { id: "s43", key: "camp-gale-wheel", level: 30, x: 5860, y: 1970, members: [
      { id: "l53", key: "camp-gale-wheel", level: 30, x: 5860, y: 2040 },
      { id: "l54", key: "camp-gale-wheel", level: 30, x: 5860, y: 1900 },
    ] },
    { id: "s44", key: "camp-gale-wheel", level: 30, x: 6020, y: 1440, members: [
      { id: "l55", key: "camp-gale-wheel", level: 30, x: 6020, y: 1440 },
    ] },
    { id: "s45", key: "camp-gale-wheel", level: 30, x: 6180, y: 2100, members: [
      { id: "l56", key: "camp-gale-wheel", level: 30, x: 6180, y: 2100 },
    ] },
    { id: "s46", key: "camp-gale-wheel", level: 30, x: 6240, y: 1800, members: [
      { id: "l57", key: "camp-gale-wheel", level: 30, x: 6240, y: 1800 },
    ] },
    { id: "s47", key: "camp-gale-wheel", level: 30, x: 6500, y: 2120, members: [
      { id: "l58", key: "camp-gale-wheel", level: 30, x: 6500, y: 2120 },
    ] },
    { id: "s48", key: "camp-gale-wheel", level: 30, x: 6640, y: 1860, members: [
      { id: "l59", key: "camp-gale-wheel", level: 30, x: 6640, y: 1860 },
    ] },
    { id: "s49", key: "camp-red-bluff-bison", level: 32, x: 6840, y: 2140, members: [
      { id: "l60", key: "camp-red-bluff-bison", level: 32, x: 6840, y: 2140 },
    ] },
    { id: "s50", key: "camp-gale-wheel", level: 30, x: 6980, y: 1880, members: [
      { id: "l61", key: "camp-gale-wheel", level: 30, x: 6980, y: 1880 },
    ] },
    { id: "s51", key: "camp-gale-wheel", level: 30, x: 7110, y: 1660, members: [
      { id: "l62", key: "camp-gale-wheel", level: 30, x: 7180, y: 1660 },
      { id: "l63", key: "camp-gale-wheel", level: 30, x: 7040, y: 1660 },
    ] },
    { id: "s52", key: "camp-gale-wheel", level: 31, x: 7540, y: 1760, members: [
      { id: "l64", key: "camp-gale-wheel", level: 31, x: 7540, y: 1760 },
    ] },
    { id: "s53", key: "camp-provision-rat", level: 26, x: 580, y: 2660, members: [
      { id: "l65", key: "camp-provision-rat", level: 26, x: 580, y: 2660 },
    ] },
    { id: "s54", key: "camp-provision-rat", level: 27, x: 1670, y: 2390, members: [
      { id: "l66", key: "camp-provision-rat", level: 27, x: 1640, y: 2440 },
      { id: "l67", key: "camp-provision-rat", level: 27, x: 1700, y: 2340 },
    ] },
    { id: "s55", key: "camp-pollen-maw", level: 28, x: 2620, y: 2420, members: [
      { id: "l68", key: "camp-pollen-maw", level: 28, x: 2620, y: 2420 },
    ] },
    { id: "s56", key: "camp-coal-pot", level: 29, x: 3020, y: 2540, members: [
      { id: "l69", key: "camp-coal-pot", level: 29, x: 3020, y: 2540 },
    ] },
    { id: "s57", key: "camp-coal-pot", level: 29, x: 3870, y: 2640, members: [
      { id: "l70", key: "camp-coal-pot", level: 29, x: 3940, y: 2640 },
      { id: "l71", key: "camp-coal-pot", level: 29, x: 3800, y: 2640 },
    ] },
    { id: "s58", key: "camp-coal-pot", level: 29, x: 4300, y: 2690, members: [
      { id: "l72", key: "camp-coal-pot", level: 29, x: 4300, y: 2760 },
      { id: "l73", key: "camp-coal-pot", level: 29, x: 4300, y: 2620 },
    ] },
    { id: "s59", key: "camp-coal-pot", level: 29, x: 4460, y: 2360, members: [
      { id: "l74", key: "camp-coal-pot", level: 29, x: 4460, y: 2360 },
    ] },
    { id: "s60", key: "camp-red-bluff-bison", level: 31, x: 5270, y: 2560, members: [
      { id: "l75", key: "camp-red-bluff-bison", level: 31, x: 5340, y: 2560 },
      { id: "l76", key: "camp-red-bluff-bison", level: 31, x: 5200, y: 2560 },
    ] },
    { id: "s61", key: "camp-red-bluff-bison", level: 31, x: 5580, y: 2840, members: [
      { id: "l77", key: "camp-red-bluff-bison", level: 31, x: 5580, y: 2840 },
    ] },
    { id: "s62", key: "camp-red-bluff-bison", level: 32, x: 6260, y: 2400, members: [
      { id: "l78", key: "camp-red-bluff-bison", level: 32, x: 6260, y: 2400 },
    ] },
    { id: "s63", key: "camp-red-bluff-bison", level: 31, x: 6320, y: 2820, members: [
      { id: "l79", key: "camp-red-bluff-bison", level: 31, x: 6320, y: 2820 },
    ] },
    { id: "s64", key: "camp-red-bluff-bison", level: 31, x: 6560, y: 2560, members: [
      { id: "l80", key: "camp-red-bluff-bison", level: 31, x: 6560, y: 2560 },
    ] },
    { id: "s65", key: "camp-pollen-maw", level: 27, x: 1540, y: 3570, members: [
      { id: "l81", key: "camp-pollen-maw", level: 27, x: 1540, y: 3640 },
      { id: "l82", key: "camp-pollen-maw", level: 27, x: 1540, y: 3500 },
    ] },
    { id: "s66", key: "camp-provision-rat", level: 27, x: 1700, y: 2910, members: [
      { id: "l83", key: "camp-provision-rat", level: 27, x: 1700, y: 2840 },
      { id: "l84", key: "camp-provision-rat", level: 27, x: 1700, y: 2980 },
    ] },
    { id: "s67", key: "camp-pollen-maw", level: 28, x: 1760, y: 3240, members: [
      { id: "l85", key: "camp-pollen-maw", level: 28, x: 1760, y: 3240 },
    ] },
    { id: "s68", key: "camp-pollen-maw", level: 27, x: 2040, y: 3250, members: [
      { id: "l86", key: "camp-pollen-maw", level: 27, x: 2040, y: 3320 },
      { id: "l87", key: "camp-pollen-maw", level: 27, x: 2040, y: 3180 },
    ] },
    { id: "s69", key: "camp-pollen-maw", level: 28, x: 2240, y: 3000, members: [
      { id: "l88", key: "camp-pollen-maw", level: 28, x: 2240, y: 3000 },
    ] },
    { id: "s70", key: "camp-pollen-maw", level: 28, x: 2940, y: 3560, members: [
      { id: "l89", key: "camp-pollen-maw", level: 28, x: 2940, y: 3560 },
    ] },
    { id: "s71", key: "camp-pollen-maw", level: 28, x: 3200, y: 3300, members: [
      { id: "l90", key: "camp-pollen-maw", level: 28, x: 3200, y: 3300 },
    ] },
    { id: "s72", key: "camp-pollen-maw", level: 28, x: 3720, y: 3320, members: [
      { id: "l91", key: "camp-pollen-maw", level: 28, x: 3720, y: 3320 },
    ] },
    { id: "s73", key: "camp-coal-pot", level: 29, x: 3740, y: 3020, members: [
      { id: "l92", key: "camp-coal-pot", level: 29, x: 3740, y: 3020 },
    ] },
    { id: "s74", key: "camp-coal-pot", level: 29, x: 4020, y: 3100, members: [
      { id: "l93", key: "camp-coal-pot", level: 29, x: 4020, y: 3100 },
    ] },
    { id: "s75", key: "camp-coal-pot", level: 29, x: 4340, y: 3080, members: [
      { id: "l94", key: "camp-coal-pot", level: 29, x: 4340, y: 3080 },
    ] },
    { id: "s76", key: "camp-coal-pot", level: 29, x: 4560, y: 3300, members: [
      { id: "l95", key: "camp-coal-pot", level: 29, x: 4560, y: 3300 },
    ] },
    { id: "s77", key: "camp-coal-pot", level: 29, x: 5000, y: 3220, members: [
      { id: "l96", key: "camp-coal-pot", level: 29, x: 5000, y: 3220 },
    ] },
    { id: "s78", key: "camp-red-bluff-bison", level: 31, x: 5240, y: 3020, members: [
      { id: "l97", key: "camp-red-bluff-bison", level: 31, x: 5240, y: 3020 },
    ] },
    { id: "s79", key: "camp-red-bluff-bison", level: 32, x: 5840, y: 3200, members: [
      { id: "l98", key: "camp-red-bluff-bison", level: 32, x: 5840, y: 3200 },
    ] },
    { id: "s80", key: "camp-red-bluff-bison", level: 31, x: 6360, y: 3210, members: [
      { id: "l99", key: "camp-red-bluff-bison", level: 31, x: 6360, y: 3280 },
      { id: "l100", key: "camp-red-bluff-bison", level: 31, x: 6360, y: 3140 },
    ] },
    { id: "s81", key: "camp-red-bluff-bison", level: 31, x: 6720, y: 3580, members: [
      { id: "l101", key: "camp-red-bluff-bison", level: 31, x: 6720, y: 3580 },
    ] },
    { id: "s82", key: "camp-red-bluff-bison", level: 31, x: 6740, y: 3000, members: [
      { id: "l102", key: "camp-red-bluff-bison", level: 31, x: 6740, y: 3000 },
    ] },
    { id: "s83", key: "camp-provision-rat", level: 26, x: 1180, y: 4000, members: [
      { id: "l103", key: "camp-provision-rat", level: 26, x: 1180, y: 4000 },
    ] },
    { id: "s84", key: "camp-pollen-maw", level: 27, x: 1540, y: 4000, members: [
      { id: "l104", key: "camp-pollen-maw", level: 27, x: 1540, y: 4000 },
    ] },
    { id: "s85", key: "camp-pollen-maw", level: 28, x: 2720, y: 3860, members: [
      { id: "l105", key: "camp-pollen-maw", level: 28, x: 2720, y: 3860 },
    ] },
    { id: "s86", key: "camp-pollen-maw", level: 28, x: 3080, y: 3960, members: [
      { id: "l106", key: "camp-pollen-maw", level: 28, x: 3080, y: 3960 },
    ] },
    { id: "s87", key: "camp-pollen-maw", level: 28, x: 3320, y: 3780, members: [
      { id: "l107", key: "camp-pollen-maw", level: 28, x: 3320, y: 3780 },
    ] },
    { id: "s88", key: "camp-pollen-maw", level: 28, x: 3600, y: 3640, members: [
      { id: "l108", key: "camp-pollen-maw", level: 28, x: 3600, y: 3640 },
    ] },
    { id: "s89", key: "camp-pollen-maw", level: 28, x: 3680, y: 4000, members: [
      { id: "l109", key: "camp-pollen-maw", level: 28, x: 3680, y: 4000 },
    ] },
    { id: "s90", key: "camp-pollen-maw", level: 28, x: 5020, y: 3680, members: [
      { id: "l110", key: "camp-pollen-maw", level: 28, x: 5020, y: 3680 },
    ] },
    { id: "s91", key: "camp-red-bluff-bison", level: 31, x: 5160, y: 4000, members: [
      { id: "l111", key: "camp-red-bluff-bison", level: 31, x: 5160, y: 4000 },
    ] },
    { id: "s92", key: "camp-red-bluff-bison", level: 32, x: 5680, y: 3830, members: [
      { id: "l112", key: "camp-red-bluff-bison", level: 32, x: 5680, y: 3900 },
      { id: "l113", key: "camp-red-bluff-bison", level: 32, x: 5680, y: 3760 },
    ] },
    { id: "s93", key: "camp-red-bluff-bison", level: 32, x: 6040, y: 3600, members: [
      { id: "l114", key: "camp-red-bluff-bison", level: 32, x: 6040, y: 3600 },
    ] },
    { id: "s94", key: "camp-red-bluff-bison", level: 32, x: 6620, y: 4000, members: [
      { id: "l115", key: "camp-red-bluff-bison", level: 32, x: 6620, y: 4000 },
    ] },
    { id: "s95", key: "camp-red-bluff-bison", level: 32, x: 6900, y: 3960, members: [
      { id: "l116", key: "camp-red-bluff-bison", level: 32, x: 6900, y: 3960 },
    ] },
    { id: "s96", key: "camp-red-bluff-bison", level: 32, x: 7310, y: 4000, members: [
      { id: "l117", key: "camp-red-bluff-bison", level: 32, x: 7380, y: 4000 },
      { id: "l118", key: "camp-red-bluff-bison", level: 32, x: 7240, y: 4000 },
    ] },
  ],
  // forest-stairs-01: 81 ตัว (เดี่ยว 51 · คู่ 15) · รวมกับฝูง 64 = 145
  "forest-stairs-01": [
    { id: "s1", key: "stairs-wavefin-viper", level: 17, x: 1680, y: 480, members: [
      { id: "l1", key: "stairs-wavefin-viper", level: 17, x: 1680, y: 480 },
    ] },
    { id: "s2", key: "stairs-wavefin-viper", level: 17, x: 2020, y: 500, members: [
      { id: "l2", key: "stairs-wavefin-viper", level: 17, x: 2020, y: 500 },
    ] },
    { id: "s3", key: "stairs-hidden-pear", level: 16, x: 2760, y: 660, members: [
      { id: "l3", key: "stairs-hidden-pear", level: 16, x: 2760, y: 660 },
    ] },
    { id: "s4", key: "stairs-hidden-pear", level: 16, x: 2860, y: 400, members: [
      { id: "l4", key: "stairs-hidden-pear", level: 16, x: 2860, y: 400 },
    ] },
    { id: "s5", key: "stairs-hidden-pear", level: 16, x: 3160, y: 640, members: [
      { id: "l5", key: "stairs-hidden-pear", level: 16, x: 3160, y: 640 },
    ] },
    { id: "s6", key: "stairs-ringtail-civet", level: 16, x: 3480, y: 440, members: [
      { id: "l6", key: "stairs-ringtail-civet", level: 16, x: 3480, y: 440 },
    ] },
    { id: "s7", key: "stairs-ringtail-civet", level: 16, x: 3920, y: 460, members: [
      { id: "l7", key: "stairs-ringtail-civet", level: 16, x: 3920, y: 460 },
    ] },
    { id: "s8", key: "stairs-ringtail-civet", level: 17, x: 4780, y: 400, members: [
      { id: "l8", key: "stairs-ringtail-civet", level: 17, x: 4780, y: 400 },
    ] },
    { id: "s9", key: "stairs-ringtail-civet", level: 18, x: 5510, y: 440, members: [
      { id: "l9", key: "stairs-ringtail-civet", level: 18, x: 5580, y: 440 },
      { id: "l10", key: "stairs-ringtail-civet", level: 18, x: 5440, y: 440 },
    ] },
    { id: "s10", key: "stairs-wavefin-viper", level: 17, x: 440, y: 1100, members: [
      { id: "l11", key: "stairs-wavefin-viper", level: 17, x: 440, y: 1100 },
    ] },
    { id: "s11", key: "stairs-wavefin-viper", level: 17, x: 1760, y: 740, members: [
      { id: "l12", key: "stairs-wavefin-viper", level: 17, x: 1760, y: 740 },
    ] },
    { id: "s12", key: "stairs-wavefin-viper", level: 17, x: 2120, y: 760, members: [
      { id: "l13", key: "stairs-wavefin-viper", level: 17, x: 2120, y: 760 },
    ] },
    { id: "s13", key: "stairs-wavefin-viper", level: 17, x: 2420, y: 880, members: [
      { id: "l14", key: "stairs-wavefin-viper", level: 17, x: 2360, y: 900 },
      { id: "l15", key: "stairs-wavefin-viper", level: 17, x: 2480, y: 860 },
    ] },
    { id: "s14", key: "stairs-hidden-pear", level: 16, x: 2980, y: 1020, members: [
      { id: "l16", key: "stairs-hidden-pear", level: 16, x: 2980, y: 1020 },
    ] },
    { id: "s15", key: "stairs-hidden-pear", level: 16, x: 3440, y: 740, members: [
      { id: "l17", key: "stairs-hidden-pear", level: 16, x: 3440, y: 740 },
    ] },
    { id: "s16", key: "stairs-hidden-pear", level: 17, x: 3760, y: 860, members: [
      { id: "l18", key: "stairs-hidden-pear", level: 17, x: 3760, y: 860 },
    ] },
    { id: "s17", key: "stairs-hidden-pear", level: 16, x: 4000, y: 1050, members: [
      { id: "l19", key: "stairs-hidden-pear", level: 16, x: 4060, y: 1080 },
      { id: "l20", key: "stairs-hidden-pear", level: 16, x: 3940, y: 1020 },
    ] },
    { id: "s18", key: "stairs-hidden-pear", level: 16, x: 4000, y: 1320, members: [
      { id: "l21", key: "stairs-hidden-pear", level: 16, x: 4000, y: 1320 },
    ] },
    { id: "s19", key: "stairs-ringtail-civet", level: 17, x: 4260, y: 1420, members: [
      { id: "l22", key: "stairs-ringtail-civet", level: 17, x: 4260, y: 1420 },
    ] },
    { id: "s20", key: "stairs-hidden-pear", level: 18, x: 4420, y: 1160, members: [
      { id: "l23", key: "stairs-hidden-pear", level: 18, x: 4420, y: 1160 },
    ] },
    { id: "s21", key: "stairs-ringtail-civet", level: 17, x: 4840, y: 1290, members: [
      { id: "l24", key: "stairs-ringtail-civet", level: 17, x: 4840, y: 1220 },
      { id: "l25", key: "stairs-ringtail-civet", level: 17, x: 4840, y: 1360 },
    ] },
    { id: "s22", key: "stairs-ringtail-civet", level: 17, x: 5100, y: 1210, members: [
      { id: "l26", key: "stairs-ringtail-civet", level: 17, x: 5100, y: 1280 },
      { id: "l27", key: "stairs-ringtail-civet", level: 17, x: 5100, y: 1140 },
    ] },
    { id: "s23", key: "stairs-ringtail-civet", level: 17, x: 5340, y: 800, members: [
      { id: "l28", key: "stairs-ringtail-civet", level: 17, x: 5340, y: 800 },
    ] },
    { id: "s24", key: "stairs-wavefin-viper", level: 18, x: 480, y: 2000, members: [
      { id: "l29", key: "stairs-wavefin-viper", level: 18, x: 480, y: 2000 },
    ] },
    { id: "s25", key: "stairs-sunhorn-ram", level: 21, x: 660, y: 2140, members: [
      { id: "l30", key: "stairs-sunhorn-ram", level: 21, x: 660, y: 2140 },
    ] },
    { id: "s26", key: "stairs-sunhorn-ram", level: 21, x: 860, y: 2040, members: [
      { id: "l31", key: "stairs-sunhorn-ram", level: 21, x: 860, y: 2040 },
    ] },
    { id: "s27", key: "stairs-ember-squirrel", level: 19, x: 1330, y: 1540, members: [
      { id: "l32", key: "stairs-ember-squirrel", level: 19, x: 1260, y: 1540 },
      { id: "l33", key: "stairs-ember-squirrel", level: 19, x: 1400, y: 1540 },
    ] },
    { id: "s28", key: "stairs-ember-squirrel", level: 20, x: 1400, y: 1780, members: [
      { id: "l34", key: "stairs-ember-squirrel", level: 20, x: 1400, y: 1780 },
    ] },
    { id: "s29", key: "stairs-wavefin-viper", level: 17, x: 1660, y: 1450, members: [
      { id: "l35", key: "stairs-wavefin-viper", level: 17, x: 1600, y: 1480 },
      { id: "l36", key: "stairs-wavefin-viper", level: 17, x: 1720, y: 1420 },
    ] },
    { id: "s30", key: "stairs-ember-squirrel", level: 20, x: 1740, y: 1720, members: [
      { id: "l37", key: "stairs-ember-squirrel", level: 20, x: 1740, y: 1720 },
    ] },
    { id: "s31", key: "stairs-wavefin-viper", level: 17, x: 2000, y: 1480, members: [
      { id: "l38", key: "stairs-wavefin-viper", level: 17, x: 2000, y: 1480 },
    ] },
    { id: "s32", key: "stairs-wavefin-viper", level: 17, x: 2200, y: 1580, members: [
      { id: "l39", key: "stairs-wavefin-viper", level: 17, x: 2200, y: 1580 },
    ] },
    { id: "s33", key: "stairs-ember-squirrel", level: 19, x: 2380, y: 1720, members: [
      { id: "l40", key: "stairs-ember-squirrel", level: 19, x: 2380, y: 1720 },
    ] },
    { id: "s34", key: "stairs-ember-squirrel", level: 19, x: 2570, y: 2080, members: [
      { id: "l41", key: "stairs-ember-squirrel", level: 19, x: 2640, y: 2080 },
      { id: "l42", key: "stairs-ember-squirrel", level: 19, x: 2500, y: 2080 },
    ] },
    { id: "s35", key: "stairs-gale-hawk", level: 18, x: 3360, y: 2020, members: [
      { id: "l43", key: "stairs-gale-hawk", level: 18, x: 3360, y: 2020 },
    ] },
    { id: "s36", key: "stairs-hidden-pear", level: 16, x: 3460, y: 1680, members: [
      { id: "l44", key: "stairs-hidden-pear", level: 16, x: 3460, y: 1680 },
    ] },
    { id: "s37", key: "stairs-hidden-pear", level: 17, x: 3680, y: 1440, members: [
      { id: "l45", key: "stairs-hidden-pear", level: 17, x: 3680, y: 1440 },
    ] },
    { id: "s38", key: "stairs-hidden-pear", level: 17, x: 3980, y: 1710, members: [
      { id: "l46", key: "stairs-hidden-pear", level: 17, x: 3980, y: 1780 },
      { id: "l47", key: "stairs-hidden-pear", level: 17, x: 3980, y: 1640 },
    ] },
    { id: "s39", key: "stairs-ringtail-civet", level: 17, x: 4330, y: 1780, members: [
      { id: "l48", key: "stairs-ringtail-civet", level: 17, x: 4400, y: 1780 },
      { id: "l49", key: "stairs-ringtail-civet", level: 17, x: 4260, y: 1780 },
    ] },
    { id: "s40", key: "stairs-hidden-pear", level: 17, x: 4640, y: 1500, members: [
      { id: "l50", key: "stairs-hidden-pear", level: 17, x: 4640, y: 1500 },
    ] },
    { id: "s41", key: "stairs-gale-hawk", level: 19, x: 4700, y: 1980, members: [
      { id: "l51", key: "stairs-gale-hawk", level: 19, x: 4700, y: 1980 },
    ] },
    { id: "s42", key: "stairs-ringtail-civet", level: 17, x: 4760, y: 1720, members: [
      { id: "l52", key: "stairs-ringtail-civet", level: 17, x: 4760, y: 1720 },
    ] },
    { id: "s43", key: "stairs-gale-hawk", level: 19, x: 5040, y: 1800, members: [
      { id: "l53", key: "stairs-gale-hawk", level: 19, x: 5040, y: 1800 },
    ] },
    { id: "s44", key: "stairs-ringtail-civet", level: 18, x: 5240, y: 1920, members: [
      { id: "l54", key: "stairs-ringtail-civet", level: 18, x: 5240, y: 1920 },
    ] },
    { id: "s45", key: "stairs-ringtail-civet", level: 18, x: 5580, y: 1940, members: [
      { id: "l55", key: "stairs-ringtail-civet", level: 18, x: 5580, y: 1940 },
    ] },
    { id: "s46", key: "stairs-sunhorn-ram", level: 21, x: 940, y: 2460, members: [
      { id: "l56", key: "stairs-sunhorn-ram", level: 21, x: 940, y: 2460 },
    ] },
    { id: "s47", key: "stairs-ember-squirrel", level: 20, x: 1400, y: 2200, members: [
      { id: "l57", key: "stairs-ember-squirrel", level: 20, x: 1400, y: 2200 },
    ] },
    { id: "s48", key: "stairs-ember-squirrel", level: 20, x: 2260, y: 2520, members: [
      { id: "l58", key: "stairs-ember-squirrel", level: 20, x: 2260, y: 2520 },
    ] },
    { id: "s49", key: "stairs-ember-squirrel", level: 20, x: 2340, y: 2230, members: [
      { id: "l59", key: "stairs-ember-squirrel", level: 20, x: 2280, y: 2260 },
      { id: "l60", key: "stairs-ember-squirrel", level: 20, x: 2400, y: 2200 },
    ] },
    { id: "s50", key: "stairs-ember-squirrel", level: 20, x: 2340, y: 2780, members: [
      { id: "l61", key: "stairs-ember-squirrel", level: 20, x: 2340, y: 2780 },
    ] },
    { id: "s51", key: "stairs-ember-squirrel", level: 19, x: 2480, y: 2360, members: [
      { id: "l62", key: "stairs-ember-squirrel", level: 19, x: 2480, y: 2360 },
    ] },
    { id: "s52", key: "stairs-ember-squirrel", level: 19, x: 2760, y: 2320, members: [
      { id: "l63", key: "stairs-ember-squirrel", level: 19, x: 2760, y: 2320 },
    ] },
    { id: "s53", key: "stairs-ember-squirrel", level: 19, x: 3080, y: 2230, members: [
      { id: "l64", key: "stairs-ember-squirrel", level: 19, x: 3080, y: 2300 },
      { id: "l65", key: "stairs-ember-squirrel", level: 19, x: 3080, y: 2160 },
    ] },
    { id: "s54", key: "stairs-hidden-pear", level: 17, x: 3480, y: 2340, members: [
      { id: "l66", key: "stairs-hidden-pear", level: 17, x: 3480, y: 2340 },
    ] },
    { id: "s55", key: "stairs-gale-hawk", level: 19, x: 3620, y: 2770, members: [
      { id: "l67", key: "stairs-gale-hawk", level: 19, x: 3620, y: 2840 },
      { id: "l68", key: "stairs-gale-hawk", level: 19, x: 3620, y: 2700 },
    ] },
    { id: "s56", key: "stairs-gale-hawk", level: 19, x: 3700, y: 2460, members: [
      { id: "l69", key: "stairs-gale-hawk", level: 19, x: 3700, y: 2460 },
    ] },
    { id: "s57", key: "stairs-gale-hawk", level: 19, x: 3800, y: 2220, members: [
      { id: "l70", key: "stairs-gale-hawk", level: 19, x: 3800, y: 2220 },
    ] },
    { id: "s58", key: "stairs-gale-hawk", level: 19, x: 4000, y: 2620, members: [
      { id: "l71", key: "stairs-gale-hawk", level: 19, x: 4000, y: 2620 },
    ] },
    { id: "s59", key: "stairs-gale-hawk", level: 19, x: 4500, y: 2660, members: [
      { id: "l72", key: "stairs-gale-hawk", level: 19, x: 4500, y: 2660 },
    ] },
    { id: "s60", key: "stairs-gale-hawk", level: 19, x: 5300, y: 2180, members: [
      { id: "l73", key: "stairs-gale-hawk", level: 19, x: 5300, y: 2180 },
    ] },
    { id: "s61", key: "stairs-gale-hawk", level: 20, x: 5760, y: 2280, members: [
      { id: "l74", key: "stairs-gale-hawk", level: 20, x: 5760, y: 2280 },
    ] },
    { id: "s62", key: "stairs-sunhorn-ram", level: 21, x: 2140, y: 3000, members: [
      { id: "l75", key: "stairs-sunhorn-ram", level: 21, x: 2140, y: 3000 },
    ] },
    { id: "s63", key: "stairs-sunhorn-ram", level: 21, x: 2410, y: 3020, members: [
      { id: "l76", key: "stairs-sunhorn-ram", level: 21, x: 2480, y: 3020 },
      { id: "l77", key: "stairs-sunhorn-ram", level: 21, x: 2340, y: 3020 },
    ] },
    { id: "s64", key: "stairs-gale-hawk", level: 19, x: 3920, y: 2890, members: [
      { id: "l78", key: "stairs-gale-hawk", level: 19, x: 3920, y: 2960 },
      { id: "l79", key: "stairs-gale-hawk", level: 19, x: 3920, y: 2820 },
    ] },
    { id: "s65", key: "stairs-gale-hawk", level: 19, x: 4220, y: 2920, members: [
      { id: "l80", key: "stairs-gale-hawk", level: 19, x: 4220, y: 2920 },
    ] },
    { id: "s66", key: "stairs-gale-hawk", level: 19, x: 4580, y: 3020, members: [
      { id: "l81", key: "stairs-gale-hawk", level: 19, x: 4580, y: 3020 },
    ] },
  ],
  // hollowwood-01: 122 ตัว (เดี่ยว 82 · คู่ 20) · รวมกับฝูง 99 = 221
  "hollowwood-01": [
    { id: "s1", key: "bank-finskip", level: 13, x: 2240, y: 540, members: [
      { id: "l1", key: "bank-finskip", level: 13, x: 2240, y: 540 },
    ] },
    { id: "s2", key: "log-grub", level: 14, x: 3400, y: 520, members: [
      { id: "l2", key: "log-grub", level: 14, x: 3400, y: 520 },
    ] },
    { id: "s3", key: "log-grub", level: 14, x: 3900, y: 520, members: [
      { id: "l3", key: "log-grub", level: 14, x: 3900, y: 520 },
    ] },
    { id: "s4", key: "longwing-hornet", level: 12, x: 4380, y: 600, members: [
      { id: "l4", key: "longwing-hornet", level: 12, x: 4380, y: 600 },
    ] },
    { id: "s5", key: "longwing-hornet", level: 12, x: 4640, y: 540, members: [
      { id: "l5", key: "longwing-hornet", level: 12, x: 4640, y: 540 },
    ] },
    { id: "s6", key: "longwing-hornet", level: 12, x: 5040, y: 600, members: [
      { id: "l6", key: "longwing-hornet", level: 12, x: 5040, y: 600 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 12, x: 5660, y: 620, members: [
      { id: "l7", key: "longwing-hornet", level: 12, x: 5660, y: 620 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 12, x: 5900, y: 520, members: [
      { id: "l8", key: "longwing-hornet", level: 12, x: 5900, y: 520 },
    ] },
    { id: "s9", key: "thorn-chestnut", level: 11, x: 6120, y: 660, members: [
      { id: "l9", key: "thorn-chestnut", level: 11, x: 6120, y: 660 },
    ] },
    { id: "s10", key: "thorn-chestnut", level: 11, x: 6650, y: 580, members: [
      { id: "l10", key: "thorn-chestnut", level: 11, x: 6640, y: 520 },
      { id: "l11", key: "thorn-chestnut", level: 11, x: 6660, y: 640 },
    ] },
    { id: "s11", key: "bank-finskip", level: 14, x: 540, y: 1160, members: [
      { id: "l12", key: "bank-finskip", level: 14, x: 540, y: 1160 },
    ] },
    { id: "s12", key: "bank-finskip", level: 14, x: 760, y: 1020, members: [
      { id: "l13", key: "bank-finskip", level: 14, x: 760, y: 1020 },
    ] },
    { id: "s13", key: "bank-finskip", level: 14, x: 860, y: 1280, members: [
      { id: "l14", key: "bank-finskip", level: 14, x: 860, y: 1280 },
    ] },
    { id: "s14", key: "bank-finskip", level: 14, x: 1320, y: 1240, members: [
      { id: "l15", key: "bank-finskip", level: 14, x: 1320, y: 1240 },
    ] },
    { id: "s15", key: "bank-finskip", level: 12, x: 1940, y: 980, members: [
      { id: "l16", key: "bank-finskip", level: 12, x: 1940, y: 980 },
    ] },
    { id: "s16", key: "bank-finskip", level: 12, x: 2290, y: 1100, members: [
      { id: "l17", key: "bank-finskip", level: 12, x: 2260, y: 1040 },
      { id: "l18", key: "bank-finskip", level: 12, x: 2320, y: 1160 },
    ] },
    { id: "s17", key: "bank-finskip", level: 13, x: 2480, y: 740, members: [
      { id: "l19", key: "bank-finskip", level: 13, x: 2520, y: 780 },
      { id: "l20", key: "bank-finskip", level: 13, x: 2440, y: 700 },
    ] },
    { id: "s18", key: "log-grub", level: 14, x: 2760, y: 1120, members: [
      { id: "l21", key: "log-grub", level: 14, x: 2760, y: 1120 },
    ] },
    { id: "s19", key: "bank-finskip", level: 13, x: 3540, y: 800, members: [
      { id: "l22", key: "bank-finskip", level: 13, x: 3540, y: 800 },
    ] },
    { id: "s20", key: "longwing-hornet", level: 12, x: 3680, y: 1080, members: [
      { id: "l23", key: "longwing-hornet", level: 12, x: 3680, y: 1080 },
    ] },
    { id: "s21", key: "log-grub", level: 14, x: 3840, y: 1330, members: [
      { id: "l24", key: "log-grub", level: 14, x: 3840, y: 1400 },
      { id: "l25", key: "log-grub", level: 14, x: 3840, y: 1260 },
    ] },
    { id: "s22", key: "log-grub", level: 14, x: 3960, y: 1040, members: [
      { id: "l26", key: "log-grub", level: 14, x: 3960, y: 1040 },
    ] },
    { id: "s23", key: "longwing-hornet", level: 12, x: 4120, y: 1310, members: [
      { id: "l27", key: "longwing-hornet", level: 12, x: 4120, y: 1240 },
      { id: "l28", key: "longwing-hornet", level: 12, x: 4120, y: 1380 },
    ] },
    { id: "s24", key: "longwing-hornet", level: 12, x: 4220, y: 800, members: [
      { id: "l29", key: "longwing-hornet", level: 12, x: 4220, y: 800 },
    ] },
    { id: "s25", key: "longwing-hornet", level: 12, x: 4360, y: 1020, members: [
      { id: "l30", key: "longwing-hornet", level: 12, x: 4360, y: 1020 },
    ] },
    { id: "s26", key: "longwing-hornet", level: 13, x: 4700, y: 960, members: [
      { id: "l31", key: "longwing-hornet", level: 13, x: 4700, y: 960 },
    ] },
    { id: "s27", key: "longwing-hornet", level: 12, x: 6190, y: 1120, members: [
      { id: "l32", key: "longwing-hornet", level: 12, x: 6140, y: 1080 },
      { id: "l33", key: "longwing-hornet", level: 12, x: 6240, y: 1160 },
    ] },
    { id: "s28", key: "thorn-chestnut", level: 11, x: 6420, y: 1260, members: [
      { id: "l34", key: "thorn-chestnut", level: 11, x: 6420, y: 1260 },
    ] },
    { id: "s29", key: "longwing-hornet", level: 11, x: 6520, y: 820, members: [
      { id: "l35", key: "longwing-hornet", level: 11, x: 6520, y: 820 },
    ] },
    { id: "s30", key: "thorn-chestnut", level: 11, x: 6740, y: 1400, members: [
      { id: "l36", key: "thorn-chestnut", level: 11, x: 6740, y: 1400 },
    ] },
    { id: "s31", key: "bank-finskip", level: 14, x: 460, y: 1480, members: [
      { id: "l37", key: "bank-finskip", level: 14, x: 460, y: 1480 },
    ] },
    { id: "s32", key: "bank-finskip", level: 14, x: 790, y: 1600, members: [
      { id: "l38", key: "bank-finskip", level: 14, x: 860, y: 1600 },
      { id: "l39", key: "bank-finskip", level: 14, x: 720, y: 1600 },
    ] },
    { id: "s33", key: "bank-finskip", level: 14, x: 1240, y: 2080, members: [
      { id: "l40", key: "bank-finskip", level: 14, x: 1240, y: 2080 },
    ] },
    { id: "s34", key: "log-grub", level: 14, x: 2820, y: 2140, members: [
      { id: "l41", key: "log-grub", level: 14, x: 2820, y: 2140 },
    ] },
    { id: "s35", key: "log-grub", level: 13, x: 3020, y: 1860, members: [
      { id: "l42", key: "log-grub", level: 13, x: 3020, y: 1860 },
    ] },
    { id: "s36", key: "log-grub", level: 13, x: 3240, y: 1980, members: [
      { id: "l43", key: "log-grub", level: 13, x: 3240, y: 1980 },
    ] },
    { id: "s37", key: "log-grub", level: 14, x: 3520, y: 1880, members: [
      { id: "l44", key: "log-grub", level: 14, x: 3520, y: 1880 },
    ] },
    { id: "s38", key: "log-grub", level: 14, x: 3920, y: 1720, members: [
      { id: "l45", key: "log-grub", level: 14, x: 3920, y: 1720 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 12, x: 4380, y: 1700, members: [
      { id: "l46", key: "longwing-hornet", level: 12, x: 4380, y: 1700 },
    ] },
    { id: "s40", key: "slate-pangolin", level: 15, x: 4420, y: 2020, members: [
      { id: "l47", key: "slate-pangolin", level: 15, x: 4420, y: 2020 },
    ] },
    { id: "s41", key: "longwing-hornet", level: 12, x: 4600, y: 1470, members: [
      { id: "l48", key: "longwing-hornet", level: 12, x: 4600, y: 1540 },
      { id: "l49", key: "longwing-hornet", level: 12, x: 4600, y: 1400 },
    ] },
    { id: "s42", key: "longwing-hornet", level: 12, x: 5580, y: 2120, members: [
      { id: "l50", key: "longwing-hornet", level: 12, x: 5580, y: 2120 },
    ] },
    { id: "s43", key: "longwing-hornet", level: 11, x: 5920, y: 2060, members: [
      { id: "l51", key: "longwing-hornet", level: 11, x: 5920, y: 2060 },
    ] },
    { id: "s44", key: "longwing-hornet", level: 12, x: 6020, y: 1620, members: [
      { id: "l52", key: "longwing-hornet", level: 12, x: 6020, y: 1620 },
    ] },
    { id: "s45", key: "thorn-chestnut", level: 12, x: 6260, y: 1840, members: [
      { id: "l53", key: "thorn-chestnut", level: 12, x: 6260, y: 1840 },
    ] },
    { id: "s46", key: "thorn-chestnut", level: 11, x: 6300, y: 1450, members: [
      { id: "l54", key: "thorn-chestnut", level: 11, x: 6300, y: 1520 },
      { id: "l55", key: "thorn-chestnut", level: 11, x: 6300, y: 1380 },
    ] },
    { id: "s47", key: "thorn-chestnut", level: 11, x: 6540, y: 1620, members: [
      { id: "l56", key: "thorn-chestnut", level: 11, x: 6540, y: 1620 },
    ] },
    { id: "s48", key: "thorn-chestnut", level: 11, x: 6650, y: 2020, members: [
      { id: "l57", key: "thorn-chestnut", level: 11, x: 6720, y: 2020 },
      { id: "l58", key: "thorn-chestnut", level: 11, x: 6580, y: 2020 },
    ] },
    { id: "s49", key: "maple-fang", level: 17, x: 580, y: 2660, members: [
      { id: "l59", key: "maple-fang", level: 17, x: 580, y: 2660 },
    ] },
    { id: "s50", key: "maple-fang", level: 17, x: 880, y: 2500, members: [
      { id: "l60", key: "maple-fang", level: 17, x: 880, y: 2500 },
    ] },
    { id: "s51", key: "maple-fang", level: 17, x: 1000, y: 2800, members: [
      { id: "l61", key: "maple-fang", level: 17, x: 1000, y: 2800 },
    ] },
    { id: "s52", key: "maple-fang", level: 17, x: 1240, y: 2580, members: [
      { id: "l62", key: "maple-fang", level: 17, x: 1240, y: 2580 },
    ] },
    { id: "s53", key: "maple-fang", level: 17, x: 1580, y: 2500, members: [
      { id: "l63", key: "maple-fang", level: 17, x: 1580, y: 2500 },
    ] },
    { id: "s54", key: "bank-finskip", level: 14, x: 1660, y: 2180, members: [
      { id: "l64", key: "bank-finskip", level: 14, x: 1660, y: 2180 },
    ] },
    { id: "s55", key: "log-grub", level: 15, x: 2500, y: 2180, members: [
      { id: "l65", key: "log-grub", level: 15, x: 2500, y: 2180 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 2780, y: 2460, members: [
      { id: "l66", key: "log-grub", level: 14, x: 2780, y: 2460 },
    ] },
    { id: "s57", key: "log-grub", level: 13, x: 3060, y: 2540, members: [
      { id: "l67", key: "log-grub", level: 13, x: 3060, y: 2540 },
    ] },
    { id: "s58", key: "log-grub", level: 13, x: 3300, y: 2280, members: [
      { id: "l68", key: "log-grub", level: 13, x: 3300, y: 2280 },
    ] },
    { id: "s59", key: "slate-pangolin", level: 15, x: 3340, y: 2680, members: [
      { id: "l69", key: "slate-pangolin", level: 15, x: 3340, y: 2680 },
    ] },
    { id: "s60", key: "log-grub", level: 14, x: 3500, y: 2440, members: [
      { id: "l70", key: "log-grub", level: 14, x: 3500, y: 2440 },
    ] },
    { id: "s61", key: "slate-pangolin", level: 15, x: 4820, y: 2300, members: [
      { id: "l71", key: "slate-pangolin", level: 15, x: 4820, y: 2300 },
    ] },
    { id: "s62", key: "slate-pangolin", level: 15, x: 5280, y: 2500, members: [
      { id: "l72", key: "slate-pangolin", level: 15, x: 5280, y: 2500 },
    ] },
    { id: "s63", key: "thorn-chestnut", level: 11, x: 5520, y: 2400, members: [
      { id: "l73", key: "thorn-chestnut", level: 11, x: 5520, y: 2400 },
    ] },
    { id: "s64", key: "thorn-chestnut", level: 11, x: 5520, y: 2720, members: [
      { id: "l74", key: "thorn-chestnut", level: 11, x: 5540, y: 2780 },
      { id: "l75", key: "thorn-chestnut", level: 11, x: 5500, y: 2660 },
    ] },
    { id: "s65", key: "thorn-chestnut", level: 10, x: 7210, y: 2620, members: [
      { id: "l76", key: "thorn-chestnut", level: 10, x: 7180, y: 2580 },
      { id: "l77", key: "thorn-chestnut", level: 10, x: 7240, y: 2660 },
    ] },
    { id: "s66", key: "maple-fang", level: 17, x: 460, y: 3380, members: [
      { id: "l78", key: "maple-fang", level: 17, x: 460, y: 3380 },
    ] },
    { id: "s67", key: "maple-fang", level: 17, x: 480, y: 2960, members: [
      { id: "l79", key: "maple-fang", level: 17, x: 480, y: 2960 },
    ] },
    { id: "s68", key: "maple-fang", level: 17, x: 780, y: 3130, members: [
      { id: "l80", key: "maple-fang", level: 17, x: 780, y: 3200 },
      { id: "l81", key: "maple-fang", level: 17, x: 780, y: 3060 },
    ] },
    { id: "s69", key: "maple-fang", level: 17, x: 1010, y: 3500, members: [
      { id: "l82", key: "maple-fang", level: 17, x: 940, y: 3500 },
      { id: "l83", key: "maple-fang", level: 17, x: 1080, y: 3500 },
    ] },
    { id: "s70", key: "maple-fang", level: 17, x: 1220, y: 3560, members: [
      { id: "l84", key: "maple-fang", level: 17, x: 1220, y: 3560 },
    ] },
    { id: "s71", key: "maple-fang", level: 16, x: 1610, y: 3500, members: [
      { id: "l85", key: "maple-fang", level: 16, x: 1680, y: 3500 },
      { id: "l86", key: "maple-fang", level: 16, x: 1540, y: 3500 },
    ] },
    { id: "s72", key: "maple-fang", level: 15, x: 1980, y: 3140, members: [
      { id: "l87", key: "maple-fang", level: 15, x: 1980, y: 3140 },
    ] },
    { id: "s73", key: "maple-fang", level: 16, x: 2120, y: 3360, members: [
      { id: "l88", key: "maple-fang", level: 16, x: 2120, y: 3360 },
    ] },
    { id: "s74", key: "log-grub", level: 15, x: 2360, y: 3260, members: [
      { id: "l89", key: "log-grub", level: 15, x: 2360, y: 3260 },
    ] },
    { id: "s75", key: "log-grub", level: 15, x: 2480, y: 3480, members: [
      { id: "l90", key: "log-grub", level: 15, x: 2480, y: 3480 },
    ] },
    { id: "s76", key: "log-grub", level: 14, x: 2620, y: 3110, members: [
      { id: "l91", key: "log-grub", level: 14, x: 2560, y: 3080 },
      { id: "l92", key: "log-grub", level: 14, x: 2680, y: 3140 },
    ] },
    { id: "s77", key: "slate-pangolin", level: 15, x: 2870, y: 3340, members: [
      { id: "l93", key: "slate-pangolin", level: 15, x: 2800, y: 3340 },
      { id: "l94", key: "slate-pangolin", level: 15, x: 2940, y: 3340 },
    ] },
    { id: "s78", key: "log-grub", level: 14, x: 2990, y: 3020, members: [
      { id: "l95", key: "log-grub", level: 14, x: 3060, y: 3020 },
      { id: "l96", key: "log-grub", level: 14, x: 2920, y: 3020 },
    ] },
    { id: "s79", key: "slate-pangolin", level: 15, x: 3200, y: 3400, members: [
      { id: "l97", key: "slate-pangolin", level: 15, x: 3200, y: 3400 },
    ] },
    { id: "s80", key: "slate-pangolin", level: 16, x: 3300, y: 3160, members: [
      { id: "l98", key: "slate-pangolin", level: 16, x: 3300, y: 3160 },
    ] },
    { id: "s81", key: "slate-pangolin", level: 16, x: 3540, y: 3080, members: [
      { id: "l99", key: "slate-pangolin", level: 16, x: 3540, y: 3080 },
    ] },
    { id: "s82", key: "slate-pangolin", level: 15, x: 4260, y: 2920, members: [
      { id: "l100", key: "slate-pangolin", level: 15, x: 4260, y: 2920 },
    ] },
    { id: "s83", key: "slate-pangolin", level: 14, x: 4260, y: 3300, members: [
      { id: "l101", key: "slate-pangolin", level: 14, x: 4260, y: 3300 },
    ] },
    { id: "s84", key: "slate-pangolin", level: 15, x: 4580, y: 3380, members: [
      { id: "l102", key: "slate-pangolin", level: 15, x: 4580, y: 3380 },
    ] },
    { id: "s85", key: "slate-pangolin", level: 15, x: 4900, y: 3360, members: [
      { id: "l103", key: "slate-pangolin", level: 15, x: 4900, y: 3360 },
    ] },
    { id: "s86", key: "slate-pangolin", level: 15, x: 5140, y: 3100, members: [
      { id: "l104", key: "slate-pangolin", level: 15, x: 5140, y: 3100 },
    ] },
    { id: "s87", key: "thorn-chestnut", level: 11, x: 5520, y: 3200, members: [
      { id: "l105", key: "thorn-chestnut", level: 11, x: 5520, y: 3200 },
    ] },
    { id: "s88", key: "slate-pangolin", level: 15, x: 5640, y: 3440, members: [
      { id: "l106", key: "slate-pangolin", level: 15, x: 5640, y: 3440 },
    ] },
    { id: "s89", key: "thorn-chestnut", level: 10, x: 7200, y: 3020, members: [
      { id: "l107", key: "thorn-chestnut", level: 10, x: 7200, y: 3020 },
    ] },
    { id: "s90", key: "thorn-chestnut", level: 10, x: 7200, y: 3400, members: [
      { id: "l108", key: "thorn-chestnut", level: 10, x: 7200, y: 3400 },
    ] },
    { id: "s91", key: "maple-fang", level: 17, x: 500, y: 3740, members: [
      { id: "l109", key: "maple-fang", level: 17, x: 500, y: 3740 },
    ] },
    { id: "s92", key: "maple-fang", level: 17, x: 910, y: 3780, members: [
      { id: "l110", key: "maple-fang", level: 17, x: 980, y: 3780 },
      { id: "l111", key: "maple-fang", level: 17, x: 840, y: 3780 },
    ] },
    { id: "s93", key: "maple-fang", level: 16, x: 1520, y: 3860, members: [
      { id: "l112", key: "maple-fang", level: 16, x: 1520, y: 3860 },
    ] },
    { id: "s94", key: "maple-fang", level: 16, x: 1840, y: 3850, members: [
      { id: "l113", key: "maple-fang", level: 16, x: 1780, y: 3820 },
      { id: "l114", key: "maple-fang", level: 16, x: 1900, y: 3880 },
    ] },
    { id: "s95", key: "maple-fang", level: 15, x: 2040, y: 3800, members: [
      { id: "l115", key: "maple-fang", level: 15, x: 2040, y: 3800 },
    ] },
    { id: "s96", key: "maple-fang", level: 16, x: 2240, y: 3600, members: [
      { id: "l116", key: "maple-fang", level: 16, x: 2240, y: 3600 },
    ] },
    { id: "s97", key: "maple-fang", level: 16, x: 2320, y: 3880, members: [
      { id: "l117", key: "maple-fang", level: 16, x: 2320, y: 3880 },
    ] },
    { id: "s98", key: "slate-pangolin", level: 15, x: 3140, y: 3720, members: [
      { id: "l118", key: "slate-pangolin", level: 15, x: 3140, y: 3720 },
    ] },
    { id: "s99", key: "slate-pangolin", level: 15, x: 3900, y: 3760, members: [
      { id: "l119", key: "slate-pangolin", level: 15, x: 3900, y: 3760 },
    ] },
    { id: "s100", key: "slate-pangolin", level: 15, x: 5620, y: 3700, members: [
      { id: "l120", key: "slate-pangolin", level: 15, x: 5620, y: 3700 },
    ] },
    { id: "s101", key: "thorn-chestnut", level: 11, x: 6540, y: 3780, members: [
      { id: "l121", key: "thorn-chestnut", level: 11, x: 6540, y: 3780 },
    ] },
    { id: "s102", key: "thorn-chestnut", level: 10, x: 7180, y: 3780, members: [
      { id: "l122", key: "thorn-chestnut", level: 10, x: 7180, y: 3780 },
    ] },
  ],
  // watchtower-01: 42 ตัว (เดี่ยว 26 · คู่ 8) · รวมกับฝูง 40 = 82
  "watchtower-01": [
    { id: "s1", key: "tower-sheaf-reaper", level: 25, x: 3430, y: 690, members: [
      { id: "l1", key: "tower-sheaf-reaper", level: 25, x: 3430, y: 690 },
    ] },
    { id: "s2", key: "tower-pennant-bat", level: 23, x: 3590, y: 370, members: [
      { id: "l2", key: "tower-pennant-bat", level: 23, x: 3590, y: 370 },
    ] },
    { id: "s3", key: "tower-pennant-bat", level: 23, x: 3710, y: 630, members: [
      { id: "l3", key: "tower-pennant-bat", level: 23, x: 3710, y: 630 },
    ] },
    { id: "s4", key: "tower-pennant-bat", level: 23, x: 4130, y: 590, members: [
      { id: "l4", key: "tower-pennant-bat", level: 23, x: 4130, y: 590 },
    ] },
    { id: "s5", key: "tower-cistern-toad", level: 21, x: 400, y: 1030, members: [
      { id: "l5", key: "tower-cistern-toad", level: 21, x: 330, y: 1030 },
      { id: "l6", key: "tower-cistern-toad", level: 21, x: 470, y: 1030 },
    ] },
    { id: "s6", key: "tower-cistern-toad", level: 23, x: 630, y: 1030, members: [
      { id: "l7", key: "tower-cistern-toad", level: 23, x: 630, y: 1030 },
    ] },
    { id: "s7", key: "tower-blossom-mantis", level: 22, x: 2020, y: 990, members: [
      { id: "l8", key: "tower-blossom-mantis", level: 22, x: 2070, y: 950 },
      { id: "l9", key: "tower-blossom-mantis", level: 22, x: 1970, y: 1030 },
    ] },
    { id: "s8", key: "tower-blossom-mantis", level: 22, x: 2310, y: 1190, members: [
      { id: "l10", key: "tower-blossom-mantis", level: 22, x: 2310, y: 1190 },
    ] },
    { id: "s9", key: "tower-roof-mole", level: 23, x: 2430, y: 1430, members: [
      { id: "l11", key: "tower-roof-mole", level: 23, x: 2430, y: 1430 },
    ] },
    { id: "s10", key: "tower-blossom-mantis", level: 22, x: 2690, y: 1310, members: [
      { id: "l12", key: "tower-blossom-mantis", level: 22, x: 2690, y: 1310 },
    ] },
    { id: "s11", key: "tower-blossom-mantis", level: 21, x: 2960, y: 1370, members: [
      { id: "l13", key: "tower-blossom-mantis", level: 21, x: 2930, y: 1310 },
      { id: "l14", key: "tower-blossom-mantis", level: 21, x: 2990, y: 1430 },
    ] },
    { id: "s12", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1400, members: [
      { id: "l15", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1470 },
      { id: "l16", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1330 },
    ] },
    { id: "s13", key: "tower-pennant-bat", level: 23, x: 3350, y: 1030, members: [
      { id: "l17", key: "tower-pennant-bat", level: 23, x: 3350, y: 1030 },
    ] },
    { id: "s14", key: "tower-pennant-bat", level: 23, x: 3350, y: 1270, members: [
      { id: "l18", key: "tower-pennant-bat", level: 23, x: 3350, y: 1270 },
    ] },
    { id: "s15", key: "tower-sheaf-reaper", level: 25, x: 3490, y: 1430, members: [
      { id: "l19", key: "tower-sheaf-reaper", level: 25, x: 3490, y: 1430 },
    ] },
    { id: "s16", key: "tower-pennant-bat", level: 23, x: 3630, y: 1210, members: [
      { id: "l20", key: "tower-pennant-bat", level: 23, x: 3630, y: 1210 },
    ] },
    { id: "s17", key: "tower-sheaf-reaper", level: 25, x: 3650, y: 950, members: [
      { id: "l21", key: "tower-sheaf-reaper", level: 25, x: 3650, y: 950 },
    ] },
    { id: "s18", key: "tower-pennant-bat", level: 23, x: 3830, y: 1350, members: [
      { id: "l22", key: "tower-pennant-bat", level: 23, x: 3830, y: 1350 },
    ] },
    { id: "s19", key: "tower-roof-mole", level: 25, x: 1470, y: 1920, members: [
      { id: "l23", key: "tower-roof-mole", level: 25, x: 1470, y: 1850 },
      { id: "l24", key: "tower-roof-mole", level: 25, x: 1470, y: 1990 },
    ] },
    { id: "s20", key: "tower-hearth-boar", level: 26, x: 1710, y: 2090, members: [
      { id: "l25", key: "tower-hearth-boar", level: 26, x: 1710, y: 2090 },
    ] },
    { id: "s21", key: "tower-roof-mole", level: 24, x: 1930, y: 2070, members: [
      { id: "l26", key: "tower-roof-mole", level: 24, x: 1930, y: 2070 },
    ] },
    { id: "s22", key: "tower-roof-mole", level: 24, x: 2090, y: 1910, members: [
      { id: "l27", key: "tower-roof-mole", level: 24, x: 2090, y: 1910 },
    ] },
    { id: "s23", key: "tower-blossom-mantis", level: 22, x: 2350, y: 1690, members: [
      { id: "l28", key: "tower-blossom-mantis", level: 22, x: 2350, y: 1690 },
    ] },
    { id: "s24", key: "tower-roof-mole", level: 23, x: 2650, y: 1510, members: [
      { id: "l29", key: "tower-roof-mole", level: 23, x: 2650, y: 1510 },
    ] },
    { id: "s25", key: "tower-sheaf-reaper", level: 25, x: 2740, y: 1970, members: [
      { id: "l30", key: "tower-sheaf-reaper", level: 25, x: 2770, y: 2030 },
      { id: "l31", key: "tower-sheaf-reaper", level: 25, x: 2710, y: 1910 },
    ] },
    { id: "s26", key: "tower-sheaf-reaper", level: 25, x: 2810, y: 1790, members: [
      { id: "l32", key: "tower-sheaf-reaper", level: 25, x: 2810, y: 1790 },
    ] },
    { id: "s27", key: "tower-blossom-mantis", level: 22, x: 2850, y: 1490, members: [
      { id: "l33", key: "tower-blossom-mantis", level: 22, x: 2850, y: 1490 },
    ] },
    { id: "s28", key: "tower-sheaf-reaper", level: 25, x: 3080, y: 1850, members: [
      { id: "l34", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1850 },
      { id: "l35", key: "tower-sheaf-reaper", level: 25, x: 3010, y: 1850 },
    ] },
    { id: "s29", key: "tower-sheaf-reaper", level: 25, x: 3310, y: 1670, members: [
      { id: "l36", key: "tower-sheaf-reaper", level: 25, x: 3310, y: 1670 },
    ] },
    { id: "s30", key: "tower-pennant-bat", level: 23, x: 4080, y: 1830, members: [
      { id: "l37", key: "tower-pennant-bat", level: 23, x: 4110, y: 1770 },
      { id: "l38", key: "tower-pennant-bat", level: 23, x: 4050, y: 1890 },
    ] },
    { id: "s31", key: "tower-hearth-boar", level: 26, x: 830, y: 2370, members: [
      { id: "l39", key: "tower-hearth-boar", level: 26, x: 830, y: 2370 },
    ] },
    { id: "s32", key: "tower-hearth-boar", level: 26, x: 970, y: 2190, members: [
      { id: "l40", key: "tower-hearth-boar", level: 26, x: 970, y: 2190 },
    ] },
    { id: "s33", key: "tower-hearth-boar", level: 26, x: 1790, y: 2350, members: [
      { id: "l41", key: "tower-hearth-boar", level: 26, x: 1790, y: 2350 },
    ] },
    { id: "s34", key: "tower-sheaf-reaper", level: 25, x: 3530, y: 2310, members: [
      { id: "l42", key: "tower-sheaf-reaper", level: 25, x: 3530, y: 2310 },
    ] },
  ],
  // windmill-bluff-01: 56 ตัว (เดี่ยว 34 · คู่ 11) · รวมกับฝูง 46 = 102
  "windmill-bluff-01": [
    { id: "s1", key: "mill-samara-scorpion", level: 32, x: 430, y: 590, members: [
      { id: "l1", key: "mill-samara-scorpion", level: 32, x: 430, y: 590 },
    ] },
    { id: "s2", key: "mill-samara-scorpion", level: 33, x: 840, y: 350, members: [
      { id: "l2", key: "mill-samara-scorpion", level: 33, x: 910, y: 350 },
      { id: "l3", key: "mill-samara-scorpion", level: 33, x: 770, y: 350 },
    ] },
    { id: "s3", key: "mill-samara-scorpion", level: 33, x: 930, y: 610, members: [
      { id: "l4", key: "mill-samara-scorpion", level: 33, x: 930, y: 610 },
    ] },
    { id: "s4", key: "mill-samara-scorpion", level: 33, x: 1630, y: 370, members: [
      { id: "l5", key: "mill-samara-scorpion", level: 33, x: 1630, y: 370 },
    ] },
    { id: "s5", key: "mill-dew-lynx", level: 35, x: 3830, y: 680, members: [
      { id: "l6", key: "mill-dew-lynx", level: 35, x: 3830, y: 750 },
      { id: "l7", key: "mill-dew-lynx", level: 35, x: 3830, y: 610 },
    ] },
    { id: "s6", key: "mill-wind-kite", level: 34, x: 3910, y: 350, members: [
      { id: "l8", key: "mill-wind-kite", level: 34, x: 3910, y: 350 },
    ] },
    { id: "s7", key: "mill-dew-lynx", level: 36, x: 4060, y: 390, members: [
      { id: "l9", key: "mill-dew-lynx", level: 36, x: 4110, y: 350 },
      { id: "l10", key: "mill-dew-lynx", level: 36, x: 4010, y: 430 },
    ] },
    { id: "s8", key: "mill-samara-scorpion", level: 32, x: 370, y: 1030, members: [
      { id: "l11", key: "mill-samara-scorpion", level: 32, x: 370, y: 1030 },
    ] },
    { id: "s9", key: "mill-samara-scorpion", level: 32, x: 530, y: 760, members: [
      { id: "l12", key: "mill-samara-scorpion", level: 32, x: 530, y: 830 },
      { id: "l13", key: "mill-samara-scorpion", level: 32, x: 530, y: 690 },
    ] },
    { id: "s10", key: "mill-samara-scorpion", level: 33, x: 2070, y: 1150, members: [
      { id: "l14", key: "mill-samara-scorpion", level: 33, x: 2070, y: 1150 },
    ] },
    { id: "s11", key: "mill-dew-lynx", level: 36, x: 3570, y: 790, members: [
      { id: "l15", key: "mill-dew-lynx", level: 36, x: 3570, y: 790 },
    ] },
    { id: "s12", key: "mill-dew-lynx", level: 35, x: 3590, y: 1050, members: [
      { id: "l16", key: "mill-dew-lynx", level: 35, x: 3590, y: 1050 },
    ] },
    { id: "s13", key: "mill-wind-kite", level: 34, x: 3670, y: 1260, members: [
      { id: "l17", key: "mill-wind-kite", level: 34, x: 3670, y: 1330 },
      { id: "l18", key: "mill-wind-kite", level: 34, x: 3670, y: 1190 },
    ] },
    { id: "s14", key: "mill-wind-kite", level: 34, x: 3890, y: 1170, members: [
      { id: "l19", key: "mill-wind-kite", level: 34, x: 3890, y: 1170 },
    ] },
    { id: "s15", key: "mill-wind-kite", level: 34, x: 3930, y: 1430, members: [
      { id: "l20", key: "mill-wind-kite", level: 34, x: 3930, y: 1430 },
    ] },
    { id: "s16", key: "mill-flour-mimic", level: 31, x: 350, y: 2070, members: [
      { id: "l21", key: "mill-flour-mimic", level: 31, x: 350, y: 2070 },
    ] },
    { id: "s17", key: "mill-flour-mimic", level: 31, x: 370, y: 1850, members: [
      { id: "l22", key: "mill-flour-mimic", level: 31, x: 370, y: 1850 },
    ] },
    { id: "s18", key: "mill-flour-mimic", level: 31, x: 900, y: 1990, members: [
      { id: "l23", key: "mill-flour-mimic", level: 31, x: 830, y: 1990 },
      { id: "l24", key: "mill-flour-mimic", level: 31, x: 970, y: 1990 },
    ] },
    { id: "s19", key: "mill-flour-mimic", level: 31, x: 1050, y: 1490, members: [
      { id: "l25", key: "mill-flour-mimic", level: 31, x: 1050, y: 1490 },
    ] },
    { id: "s20", key: "mill-flour-mimic", level: 32, x: 1130, y: 1790, members: [
      { id: "l26", key: "mill-flour-mimic", level: 32, x: 1130, y: 1790 },
    ] },
    { id: "s21", key: "mill-flour-mimic", level: 32, x: 1270, y: 1550, members: [
      { id: "l27", key: "mill-flour-mimic", level: 32, x: 1270, y: 1550 },
    ] },
    { id: "s22", key: "mill-flour-mimic", level: 33, x: 1470, y: 1530, members: [
      { id: "l28", key: "mill-flour-mimic", level: 33, x: 1470, y: 1530 },
    ] },
    { id: "s23", key: "mill-flour-mimic", level: 32, x: 1620, y: 1910, members: [
      { id: "l29", key: "mill-flour-mimic", level: 32, x: 1550, y: 1910 },
      { id: "l30", key: "mill-flour-mimic", level: 32, x: 1690, y: 1910 },
    ] },
    { id: "s24", key: "mill-samara-scorpion", level: 33, x: 1730, y: 1570, members: [
      { id: "l31", key: "mill-samara-scorpion", level: 33, x: 1730, y: 1570 },
    ] },
    { id: "s25", key: "mill-flour-mimic", level: 32, x: 1730, y: 2150, members: [
      { id: "l32", key: "mill-flour-mimic", level: 32, x: 1730, y: 2150 },
    ] },
    { id: "s26", key: "mill-samara-scorpion", level: 33, x: 1950, y: 1710, members: [
      { id: "l33", key: "mill-samara-scorpion", level: 33, x: 1950, y: 1710 },
    ] },
    { id: "s27", key: "mill-samara-scorpion", level: 33, x: 1950, y: 1990, members: [
      { id: "l34", key: "mill-samara-scorpion", level: 33, x: 1950, y: 1990 },
    ] },
    { id: "s28", key: "mill-mill-fist", level: 36, x: 2430, y: 1910, members: [
      { id: "l35", key: "mill-mill-fist", level: 36, x: 2430, y: 1910 },
    ] },
    { id: "s29", key: "mill-mill-fist", level: 36, x: 3210, y: 1770, members: [
      { id: "l36", key: "mill-mill-fist", level: 36, x: 3210, y: 1770 },
    ] },
    { id: "s30", key: "mill-shale-gecko", level: 33, x: 3490, y: 2030, members: [
      { id: "l37", key: "mill-shale-gecko", level: 33, x: 3490, y: 2030 },
    ] },
    { id: "s31", key: "mill-mill-fist", level: 36, x: 3550, y: 1620, members: [
      { id: "l38", key: "mill-mill-fist", level: 36, x: 3490, y: 1630 },
      { id: "l39", key: "mill-mill-fist", level: 36, x: 3610, y: 1610 },
    ] },
    { id: "s32", key: "mill-mill-fist", level: 36, x: 3710, y: 1850, members: [
      { id: "l40", key: "mill-mill-fist", level: 36, x: 3710, y: 1850 },
    ] },
    { id: "s33", key: "mill-mill-fist", level: 37, x: 4400, y: 2130, members: [
      { id: "l41", key: "mill-mill-fist", level: 37, x: 4470, y: 2130 },
      { id: "l42", key: "mill-mill-fist", level: 37, x: 4330, y: 2130 },
    ] },
    { id: "s34", key: "mill-flour-mimic", level: 31, x: 510, y: 2450, members: [
      { id: "l43", key: "mill-flour-mimic", level: 31, x: 510, y: 2450 },
    ] },
    { id: "s35", key: "mill-flour-mimic", level: 31, x: 650, y: 2250, members: [
      { id: "l44", key: "mill-flour-mimic", level: 31, x: 650, y: 2250 },
    ] },
    { id: "s36", key: "mill-flour-mimic", level: 31, x: 890, y: 2390, members: [
      { id: "l45", key: "mill-flour-mimic", level: 31, x: 890, y: 2390 },
    ] },
    { id: "s37", key: "mill-flour-mimic", level: 31, x: 1070, y: 2170, members: [
      { id: "l46", key: "mill-flour-mimic", level: 31, x: 1070, y: 2170 },
    ] },
    { id: "s38", key: "mill-flour-mimic", level: 31, x: 1250, y: 2450, members: [
      { id: "l47", key: "mill-flour-mimic", level: 31, x: 1250, y: 2450 },
    ] },
    { id: "s39", key: "mill-flour-mimic", level: 31, x: 1310, y: 2190, members: [
      { id: "l48", key: "mill-flour-mimic", level: 31, x: 1310, y: 2190 },
    ] },
    { id: "s40", key: "mill-flour-mimic", level: 32, x: 1590, y: 2430, members: [
      { id: "l49", key: "mill-flour-mimic", level: 32, x: 1590, y: 2430 },
    ] },
    { id: "s41", key: "mill-shale-gecko", level: 32, x: 1930, y: 2450, members: [
      { id: "l50", key: "mill-shale-gecko", level: 32, x: 1930, y: 2450 },
    ] },
    { id: "s42", key: "mill-shale-gecko", level: 32, x: 2190, y: 2210, members: [
      { id: "l51", key: "mill-shale-gecko", level: 32, x: 2190, y: 2210 },
    ] },
    { id: "s43", key: "mill-shale-gecko", level: 32, x: 2990, y: 2350, members: [
      { id: "l52", key: "mill-shale-gecko", level: 32, x: 2990, y: 2350 },
    ] },
    { id: "s44", key: "mill-mill-fist", level: 36, x: 3210, y: 2220, members: [
      { id: "l53", key: "mill-mill-fist", level: 36, x: 3210, y: 2150 },
      { id: "l54", key: "mill-mill-fist", level: 36, x: 3210, y: 2290 },
    ] },
    { id: "s45", key: "mill-shale-gecko", level: 31, x: 3340, y: 2430, members: [
      { id: "l55", key: "mill-shale-gecko", level: 31, x: 3270, y: 2430 },
      { id: "l56", key: "mill-shale-gecko", level: 31, x: 3410, y: 2430 },
    ] },
  ],
  // bell-pines-01: 115 ตัว (เดี่ยว 69 · คู่ 23) · รวมกับฝูง 95 = 210
  "bell-pines-01": [
    { id: "s1", key: "maple-fang", level: 15, x: 600, y: 560, members: [
      { id: "l1", key: "maple-fang", level: 15, x: 600, y: 560 },
    ] },
    { id: "s2", key: "slate-pangolin", level: 14, x: 2680, y: 680, members: [
      { id: "l2", key: "slate-pangolin", level: 14, x: 2680, y: 680 },
    ] },
    { id: "s3", key: "slate-pangolin", level: 14, x: 3130, y: 500, members: [
      { id: "l3", key: "slate-pangolin", level: 14, x: 3060, y: 500 },
      { id: "l4", key: "slate-pangolin", level: 14, x: 3200, y: 500 },
    ] },
    { id: "s4", key: "log-grub", level: 14, x: 4260, y: 580, members: [
      { id: "l5", key: "log-grub", level: 14, x: 4260, y: 580 },
    ] },
    { id: "s5", key: "log-grub", level: 14, x: 4640, y: 500, members: [
      { id: "l6", key: "log-grub", level: 14, x: 4640, y: 500 },
    ] },
    { id: "s6", key: "rookie-goblin", level: 12, x: 4910, y: 500, members: [
      { id: "l7", key: "rookie-goblin", level: 12, x: 4980, y: 500 },
      { id: "l8", key: "rookie-goblin", level: 12, x: 4840, y: 500 },
    ] },
    { id: "s7", key: "rookie-goblin", level: 12, x: 6600, y: 640, members: [
      { id: "l9", key: "rookie-goblin", level: 12, x: 6600, y: 640 },
    ] },
    { id: "s8", key: "rookie-goblin", level: 12, x: 7150, y: 600, members: [
      { id: "l10", key: "rookie-goblin", level: 12, x: 7220, y: 600 },
      { id: "l11", key: "rookie-goblin", level: 12, x: 7080, y: 600 },
    ] },
    { id: "s9", key: "maple-fang", level: 15, x: 460, y: 750, members: [
      { id: "l12", key: "maple-fang", level: 15, x: 460, y: 820 },
      { id: "l13", key: "maple-fang", level: 15, x: 460, y: 680 },
    ] },
    { id: "s10", key: "slate-pangolin", level: 15, x: 920, y: 740, members: [
      { id: "l14", key: "slate-pangolin", level: 15, x: 920, y: 740 },
    ] },
    { id: "s11", key: "maple-fang", level: 15, x: 1140, y: 1180, members: [
      { id: "l15", key: "maple-fang", level: 15, x: 1140, y: 1180 },
    ] },
    { id: "s12", key: "slate-pangolin", level: 15, x: 1680, y: 1040, members: [
      { id: "l16", key: "slate-pangolin", level: 15, x: 1680, y: 1040 },
    ] },
    { id: "s13", key: "slate-pangolin", level: 15, x: 1990, y: 1340, members: [
      { id: "l17", key: "slate-pangolin", level: 15, x: 2060, y: 1340 },
      { id: "l18", key: "slate-pangolin", level: 15, x: 1920, y: 1340 },
    ] },
    { id: "s14", key: "slate-pangolin", level: 15, x: 2440, y: 1000, members: [
      { id: "l19", key: "slate-pangolin", level: 15, x: 2440, y: 1000 },
    ] },
    { id: "s15", key: "slate-pangolin", level: 14, x: 3040, y: 940, members: [
      { id: "l20", key: "slate-pangolin", level: 14, x: 3040, y: 940 },
    ] },
    { id: "s16", key: "slate-pangolin", level: 14, x: 3420, y: 760, members: [
      { id: "l21", key: "slate-pangolin", level: 14, x: 3420, y: 760 },
    ] },
    { id: "s17", key: "slate-pangolin", level: 15, x: 3720, y: 1220, members: [
      { id: "l22", key: "slate-pangolin", level: 15, x: 3720, y: 1220 },
    ] },
    { id: "s18", key: "log-grub", level: 14, x: 4040, y: 960, members: [
      { id: "l23", key: "log-grub", level: 14, x: 4040, y: 960 },
    ] },
    { id: "s19", key: "log-grub", level: 14, x: 4280, y: 1280, members: [
      { id: "l24", key: "log-grub", level: 14, x: 4280, y: 1280 },
    ] },
    { id: "s20", key: "log-grub", level: 14, x: 4380, y: 990, members: [
      { id: "l25", key: "log-grub", level: 14, x: 4380, y: 920 },
      { id: "l26", key: "log-grub", level: 14, x: 4380, y: 1060 },
    ] },
    { id: "s21", key: "log-grub", level: 14, x: 4680, y: 1200, members: [
      { id: "l27", key: "log-grub", level: 14, x: 4680, y: 1200 },
    ] },
    { id: "s22", key: "log-grub", level: 14, x: 4790, y: 920, members: [
      { id: "l28", key: "log-grub", level: 14, x: 4720, y: 920 },
      { id: "l29", key: "log-grub", level: 14, x: 4860, y: 920 },
    ] },
    { id: "s23", key: "log-grub", level: 14, x: 4980, y: 1250, members: [
      { id: "l30", key: "log-grub", level: 14, x: 4980, y: 1320 },
      { id: "l31", key: "log-grub", level: 14, x: 4980, y: 1180 },
    ] },
    { id: "s24", key: "rookie-goblin", level: 12, x: 5420, y: 1300, members: [
      { id: "l32", key: "rookie-goblin", level: 12, x: 5420, y: 1300 },
    ] },
    { id: "s25", key: "rookie-goblin", level: 12, x: 6040, y: 1320, members: [
      { id: "l33", key: "rookie-goblin", level: 12, x: 6040, y: 1320 },
    ] },
    { id: "s26", key: "rookie-goblin", level: 12, x: 6460, y: 940, members: [
      { id: "l34", key: "rookie-goblin", level: 12, x: 6460, y: 940 },
    ] },
    { id: "s27", key: "rookie-goblin", level: 12, x: 6840, y: 920, members: [
      { id: "l35", key: "rookie-goblin", level: 12, x: 6840, y: 920 },
    ] },
    { id: "s28", key: "rookie-goblin", level: 12, x: 6980, y: 1280, members: [
      { id: "l36", key: "rookie-goblin", level: 12, x: 6980, y: 1280 },
    ] },
    { id: "s29", key: "rookie-goblin", level: 12, x: 7220, y: 1010, members: [
      { id: "l37", key: "rookie-goblin", level: 12, x: 7220, y: 1080 },
      { id: "l38", key: "rookie-goblin", level: 12, x: 7220, y: 940 },
    ] },
    { id: "s30", key: "maple-fang", level: 15, x: 480, y: 1660, members: [
      { id: "l39", key: "maple-fang", level: 15, x: 480, y: 1660 },
    ] },
    { id: "s31", key: "maple-fang", level: 15, x: 740, y: 1560, members: [
      { id: "l40", key: "maple-fang", level: 15, x: 740, y: 1560 },
    ] },
    { id: "s32", key: "maple-fang", level: 15, x: 1020, y: 1590, members: [
      { id: "l41", key: "maple-fang", level: 15, x: 1020, y: 1520 },
      { id: "l42", key: "maple-fang", level: 15, x: 1020, y: 1660 },
    ] },
    { id: "s33", key: "maple-fang", level: 15, x: 1160, y: 1900, members: [
      { id: "l43", key: "maple-fang", level: 15, x: 1160, y: 1900 },
    ] },
    { id: "s34", key: "bank-finskip", level: 14, x: 1480, y: 1800, members: [
      { id: "l44", key: "bank-finskip", level: 14, x: 1480, y: 1800 },
    ] },
    { id: "s35", key: "bank-finskip", level: 14, x: 1720, y: 2060, members: [
      { id: "l45", key: "bank-finskip", level: 14, x: 1720, y: 2060 },
    ] },
    { id: "s36", key: "maple-fang", level: 15, x: 1780, y: 1700, members: [
      { id: "l46", key: "maple-fang", level: 15, x: 1780, y: 1700 },
    ] },
    { id: "s37", key: "slate-pangolin", level: 15, x: 2940, y: 2000, members: [
      { id: "l47", key: "slate-pangolin", level: 15, x: 2940, y: 2000 },
    ] },
    { id: "s38", key: "log-grub", level: 13, x: 3460, y: 1640, members: [
      { id: "l48", key: "log-grub", level: 13, x: 3460, y: 1640 },
    ] },
    { id: "s39", key: "log-grub", level: 13, x: 3840, y: 1920, members: [
      { id: "l49", key: "log-grub", level: 13, x: 3840, y: 1920 },
    ] },
    { id: "s40", key: "log-grub", level: 14, x: 3980, y: 1560, members: [
      { id: "l50", key: "log-grub", level: 14, x: 3980, y: 1560 },
    ] },
    { id: "s41", key: "log-grub", level: 14, x: 4660, y: 1500, members: [
      { id: "l51", key: "log-grub", level: 14, x: 4660, y: 1500 },
    ] },
    { id: "s42", key: "rookie-goblin", level: 12, x: 5420, y: 1720, members: [
      { id: "l52", key: "rookie-goblin", level: 12, x: 5420, y: 1720 },
    ] },
    { id: "s43", key: "log-grub", level: 13, x: 5520, y: 2110, members: [
      { id: "l53", key: "log-grub", level: 13, x: 5580, y: 2080 },
      { id: "l54", key: "log-grub", level: 13, x: 5460, y: 2140 },
    ] },
    { id: "s44", key: "rookie-goblin", level: 12, x: 5690, y: 1440, members: [
      { id: "l55", key: "rookie-goblin", level: 12, x: 5700, y: 1380 },
      { id: "l56", key: "rookie-goblin", level: 12, x: 5680, y: 1500 },
    ] },
    { id: "s45", key: "rookie-goblin", level: 12, x: 5800, y: 1660, members: [
      { id: "l57", key: "rookie-goblin", level: 12, x: 5800, y: 1660 },
    ] },
    { id: "s46", key: "rookie-goblin", level: 12, x: 6020, y: 1920, members: [
      { id: "l58", key: "rookie-goblin", level: 12, x: 6020, y: 1920 },
    ] },
    { id: "s47", key: "rookie-goblin", level: 12, x: 6150, y: 1540, members: [
      { id: "l59", key: "rookie-goblin", level: 12, x: 6220, y: 1540 },
      { id: "l60", key: "rookie-goblin", level: 12, x: 6080, y: 1540 },
    ] },
    { id: "s48", key: "rookie-goblin", level: 12, x: 6300, y: 1860, members: [
      { id: "l61", key: "rookie-goblin", level: 12, x: 6300, y: 1860 },
    ] },
    { id: "s49", key: "rookie-goblin", level: 12, x: 6680, y: 1980, members: [
      { id: "l62", key: "rookie-goblin", level: 12, x: 6680, y: 1980 },
    ] },
    { id: "s50", key: "rookie-goblin", level: 12, x: 7160, y: 1610, members: [
      { id: "l63", key: "rookie-goblin", level: 12, x: 7160, y: 1680 },
      { id: "l64", key: "rookie-goblin", level: 12, x: 7160, y: 1540 },
    ] },
    { id: "s51", key: "maple-fang", level: 15, x: 580, y: 2420, members: [
      { id: "l65", key: "maple-fang", level: 15, x: 580, y: 2420 },
    ] },
    { id: "s52", key: "bank-finskip", level: 14, x: 2310, y: 2240, members: [
      { id: "l66", key: "bank-finskip", level: 14, x: 2380, y: 2240 },
      { id: "l67", key: "bank-finskip", level: 14, x: 2240, y: 2240 },
    ] },
    { id: "s53", key: "bank-finskip", level: 14, x: 2620, y: 2710, members: [
      { id: "l68", key: "bank-finskip", level: 14, x: 2560, y: 2680 },
      { id: "l69", key: "bank-finskip", level: 14, x: 2680, y: 2740 },
    ] },
    { id: "s54", key: "slate-pangolin", level: 15, x: 2920, y: 2340, members: [
      { id: "l70", key: "slate-pangolin", level: 15, x: 2920, y: 2340 },
    ] },
    { id: "s55", key: "log-grub", level: 13, x: 3200, y: 2620, members: [
      { id: "l71", key: "log-grub", level: 13, x: 3200, y: 2620 },
    ] },
    { id: "s56", key: "log-grub", level: 13, x: 3240, y: 2240, members: [
      { id: "l72", key: "log-grub", level: 13, x: 3240, y: 2240 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 11, x: 3540, y: 2800, members: [
      { id: "l73", key: "thorn-chestnut", level: 11, x: 3540, y: 2800 },
    ] },
    { id: "s58", key: "thorn-chestnut", level: 11, x: 3920, y: 2740, members: [
      { id: "l74", key: "thorn-chestnut", level: 11, x: 3920, y: 2740 },
    ] },
    { id: "s59", key: "log-grub", level: 13, x: 4120, y: 2480, members: [
      { id: "l75", key: "log-grub", level: 13, x: 4120, y: 2480 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 11, x: 4200, y: 2780, members: [
      { id: "l76", key: "thorn-chestnut", level: 11, x: 4200, y: 2780 },
    ] },
    { id: "s61", key: "log-grub", level: 13, x: 4420, y: 2500, members: [
      { id: "l77", key: "log-grub", level: 13, x: 4420, y: 2500 },
    ] },
    { id: "s62", key: "log-grub", level: 13, x: 4640, y: 2180, members: [
      { id: "l78", key: "log-grub", level: 13, x: 4640, y: 2180 },
    ] },
    { id: "s63", key: "thorn-chestnut", level: 11, x: 5220, y: 2310, members: [
      { id: "l79", key: "thorn-chestnut", level: 11, x: 5220, y: 2380 },
      { id: "l80", key: "thorn-chestnut", level: 11, x: 5220, y: 2240 },
    ] },
    { id: "s64", key: "thorn-chestnut", level: 11, x: 5340, y: 2640, members: [
      { id: "l81", key: "thorn-chestnut", level: 11, x: 5340, y: 2640 },
    ] },
    { id: "s65", key: "maple-fang", level: 15, x: 540, y: 2950, members: [
      { id: "l82", key: "maple-fang", level: 15, x: 540, y: 3020 },
      { id: "l83", key: "maple-fang", level: 15, x: 540, y: 2880 },
    ] },
    { id: "s66", key: "maple-fang", level: 15, x: 910, y: 3480, members: [
      { id: "l84", key: "maple-fang", level: 15, x: 840, y: 3480 },
      { id: "l85", key: "maple-fang", level: 15, x: 980, y: 3480 },
    ] },
    { id: "s67", key: "maple-fang", level: 15, x: 920, y: 3200, members: [
      { id: "l86", key: "maple-fang", level: 15, x: 920, y: 3200 },
    ] },
    { id: "s68", key: "maple-fang", level: 15, x: 1220, y: 3000, members: [
      { id: "l87", key: "maple-fang", level: 15, x: 1220, y: 3000 },
    ] },
    { id: "s69", key: "bank-finskip", level: 14, x: 2100, y: 3340, members: [
      { id: "l88", key: "bank-finskip", level: 14, x: 2100, y: 3340 },
    ] },
    { id: "s70", key: "bank-finskip", level: 14, x: 2400, y: 2980, members: [
      { id: "l89", key: "bank-finskip", level: 14, x: 2400, y: 2980 },
    ] },
    { id: "s71", key: "bank-finskip", level: 14, x: 2560, y: 3280, members: [
      { id: "l90", key: "bank-finskip", level: 14, x: 2560, y: 3280 },
    ] },
    { id: "s72", key: "bank-finskip", level: 14, x: 2780, y: 3060, members: [
      { id: "l91", key: "bank-finskip", level: 14, x: 2780, y: 3060 },
    ] },
    { id: "s73", key: "bank-finskip", level: 13, x: 3080, y: 3500, members: [
      { id: "l92", key: "bank-finskip", level: 13, x: 3080, y: 3500 },
    ] },
    { id: "s74", key: "bank-finskip", level: 13, x: 3260, y: 2920, members: [
      { id: "l93", key: "bank-finskip", level: 13, x: 3260, y: 2920 },
    ] },
    { id: "s75", key: "bank-finskip", level: 13, x: 3400, y: 3160, members: [
      { id: "l94", key: "bank-finskip", level: 13, x: 3400, y: 3160 },
    ] },
    { id: "s76", key: "thorn-chestnut", level: 11, x: 3700, y: 3040, members: [
      { id: "l95", key: "thorn-chestnut", level: 11, x: 3700, y: 3040 },
    ] },
    { id: "s77", key: "thorn-chestnut", level: 12, x: 3940, y: 3180, members: [
      { id: "l96", key: "thorn-chestnut", level: 12, x: 3940, y: 3180 },
    ] },
    { id: "s78", key: "thorn-chestnut", level: 12, x: 4220, y: 3160, members: [
      { id: "l97", key: "thorn-chestnut", level: 12, x: 4220, y: 3160 },
    ] },
    { id: "s79", key: "thorn-chestnut", level: 11, x: 4510, y: 2940, members: [
      { id: "l98", key: "thorn-chestnut", level: 11, x: 4440, y: 2940 },
      { id: "l99", key: "thorn-chestnut", level: 11, x: 4580, y: 2940 },
    ] },
    { id: "s80", key: "thorn-chestnut", level: 11, x: 4670, y: 3140, members: [
      { id: "l100", key: "thorn-chestnut", level: 11, x: 4700, y: 3200 },
      { id: "l101", key: "thorn-chestnut", level: 11, x: 4640, y: 3080 },
    ] },
    { id: "s81", key: "thorn-chestnut", level: 11, x: 5170, y: 3280, members: [
      { id: "l102", key: "thorn-chestnut", level: 11, x: 5100, y: 3280 },
      { id: "l103", key: "thorn-chestnut", level: 11, x: 5240, y: 3280 },
    ] },
    { id: "s82", key: "thorn-chestnut", level: 11, x: 5440, y: 3180, members: [
      { id: "l104", key: "thorn-chestnut", level: 11, x: 5440, y: 3180 },
    ] },
    { id: "s83", key: "thorn-chestnut", level: 11, x: 5780, y: 3140, members: [
      { id: "l105", key: "thorn-chestnut", level: 11, x: 5780, y: 3140 },
    ] },
    { id: "s84", key: "rookie-goblin", level: 12, x: 6640, y: 2920, members: [
      { id: "l106", key: "rookie-goblin", level: 12, x: 6640, y: 2920 },
    ] },
    { id: "s85", key: "maple-fang", level: 15, x: 880, y: 3800, members: [
      { id: "l107", key: "maple-fang", level: 15, x: 880, y: 3800 },
    ] },
    { id: "s86", key: "maple-fang", level: 15, x: 1100, y: 3620, members: [
      { id: "l108", key: "maple-fang", level: 15, x: 1100, y: 3620 },
    ] },
    { id: "s87", key: "bank-finskip", level: 14, x: 1460, y: 3780, members: [
      { id: "l109", key: "bank-finskip", level: 14, x: 1460, y: 3780 },
    ] },
    { id: "s88", key: "bank-finskip", level: 14, x: 1800, y: 3800, members: [
      { id: "l110", key: "bank-finskip", level: 14, x: 1800, y: 3800 },
    ] },
    { id: "s89", key: "bank-finskip", level: 14, x: 2180, y: 3710, members: [
      { id: "l111", key: "bank-finskip", level: 14, x: 2180, y: 3780 },
      { id: "l112", key: "bank-finskip", level: 14, x: 2180, y: 3640 },
    ] },
    { id: "s90", key: "bank-finskip", level: 13, x: 3120, y: 3800, members: [
      { id: "l113", key: "bank-finskip", level: 13, x: 3120, y: 3800 },
    ] },
    { id: "s91", key: "thorn-chestnut", level: 11, x: 3380, y: 3660, members: [
      { id: "l114", key: "thorn-chestnut", level: 11, x: 3380, y: 3660 },
    ] },
    { id: "s92", key: "thorn-chestnut", level: 11, x: 5640, y: 3600, members: [
      { id: "l115", key: "thorn-chestnut", level: 11, x: 5640, y: 3600 },
    ] },
  ],
  // crystal-cavern-01: 69 ตัว (เดี่ยว 45 · คู่ 12) · รวมกับฝูง 57 = 126
  "crystal-cavern-01": [
    { id: "s1", key: "acorn-beetle", level: 9, x: 1980, y: 440, members: [
      { id: "l1", key: "acorn-beetle", level: 9, x: 1980, y: 440 },
    ] },
    { id: "s2", key: "acorn-beetle", level: 9, x: 2340, y: 520, members: [
      { id: "l2", key: "acorn-beetle", level: 9, x: 2340, y: 520 },
    ] },
    { id: "s3", key: "acorn-beetle", level: 9, x: 2680, y: 420, members: [
      { id: "l3", key: "acorn-beetle", level: 9, x: 2680, y: 420 },
    ] },
    { id: "s4", key: "acorn-beetle", level: 8, x: 2960, y: 500, members: [
      { id: "l4", key: "acorn-beetle", level: 8, x: 2960, y: 500 },
    ] },
    { id: "s5", key: "rookie-goblin", level: 9, x: 3260, y: 400, members: [
      { id: "l5", key: "rookie-goblin", level: 9, x: 3260, y: 400 },
    ] },
    { id: "s6", key: "rookie-goblin", level: 9, x: 3500, y: 660, members: [
      { id: "l6", key: "rookie-goblin", level: 9, x: 3500, y: 660 },
    ] },
    { id: "s7", key: "rookie-goblin", level: 10, x: 4360, y: 440, members: [
      { id: "l7", key: "rookie-goblin", level: 10, x: 4360, y: 440 },
    ] },
    { id: "s8", key: "rookie-goblin", level: 10, x: 5080, y: 500, members: [
      { id: "l8", key: "rookie-goblin", level: 10, x: 5080, y: 500 },
    ] },
    { id: "s9", key: "acorn-beetle", level: 8, x: 830, y: 800, members: [
      { id: "l9", key: "acorn-beetle", level: 8, x: 900, y: 800 },
      { id: "l10", key: "acorn-beetle", level: 8, x: 760, y: 800 },
    ] },
    { id: "s10", key: "acorn-beetle", level: 8, x: 860, y: 1120, members: [
      { id: "l11", key: "acorn-beetle", level: 8, x: 860, y: 1120 },
    ] },
    { id: "s11", key: "acorn-beetle", level: 8, x: 1080, y: 980, members: [
      { id: "l12", key: "acorn-beetle", level: 8, x: 1080, y: 980 },
    ] },
    { id: "s12", key: "pebble-crab", level: 8, x: 1200, y: 1240, members: [
      { id: "l13", key: "pebble-crab", level: 8, x: 1200, y: 1240 },
    ] },
    { id: "s13", key: "acorn-beetle", level: 8, x: 1300, y: 760, members: [
      { id: "l14", key: "acorn-beetle", level: 8, x: 1300, y: 760 },
    ] },
    { id: "s14", key: "pebble-crab", level: 8, x: 1400, y: 1080, members: [
      { id: "l15", key: "pebble-crab", level: 8, x: 1400, y: 1080 },
    ] },
    { id: "s15", key: "pebble-crab", level: 8, x: 1500, y: 1320, members: [
      { id: "l16", key: "pebble-crab", level: 8, x: 1500, y: 1320 },
    ] },
    { id: "s16", key: "acorn-beetle", level: 9, x: 1660, y: 960, members: [
      { id: "l17", key: "acorn-beetle", level: 9, x: 1660, y: 960 },
    ] },
    { id: "s17", key: "pebble-crab", level: 8, x: 1720, y: 1200, members: [
      { id: "l18", key: "pebble-crab", level: 8, x: 1720, y: 1200 },
    ] },
    { id: "s18", key: "acorn-beetle", level: 9, x: 1820, y: 740, members: [
      { id: "l19", key: "acorn-beetle", level: 9, x: 1820, y: 740 },
    ] },
    { id: "s19", key: "acorn-beetle", level: 9, x: 1920, y: 1040, members: [
      { id: "l20", key: "acorn-beetle", level: 9, x: 1920, y: 1040 },
    ] },
    { id: "s20", key: "acorn-beetle", level: 9, x: 2060, y: 800, members: [
      { id: "l21", key: "acorn-beetle", level: 9, x: 2060, y: 800 },
    ] },
    { id: "s21", key: "acorn-beetle", level: 9, x: 2220, y: 990, members: [
      { id: "l22", key: "acorn-beetle", level: 9, x: 2160, y: 1000 },
      { id: "l23", key: "acorn-beetle", level: 9, x: 2280, y: 980 },
    ] },
    { id: "s22", key: "acorn-beetle", level: 9, x: 2360, y: 880, members: [
      { id: "l24", key: "acorn-beetle", level: 9, x: 2360, y: 880 },
    ] },
    { id: "s23", key: "acorn-beetle", level: 9, x: 2360, y: 1100, members: [
      { id: "l25", key: "acorn-beetle", level: 9, x: 2360, y: 1100 },
    ] },
    { id: "s24", key: "rookie-goblin", level: 9, x: 3700, y: 980, members: [
      { id: "l26", key: "rookie-goblin", level: 9, x: 3700, y: 980 },
    ] },
    { id: "s25", key: "rookie-goblin", level: 9, x: 3880, y: 1140, members: [
      { id: "l27", key: "rookie-goblin", level: 9, x: 3880, y: 1140 },
    ] },
    { id: "s26", key: "rookie-goblin", level: 9, x: 4000, y: 900, members: [
      { id: "l28", key: "rookie-goblin", level: 9, x: 4000, y: 900 },
    ] },
    { id: "s27", key: "rookie-goblin", level: 10, x: 4200, y: 720, members: [
      { id: "l29", key: "rookie-goblin", level: 10, x: 4200, y: 720 },
    ] },
    { id: "s28", key: "rookie-goblin", level: 10, x: 4250, y: 1040, members: [
      { id: "l30", key: "rookie-goblin", level: 10, x: 4180, y: 1040 },
      { id: "l31", key: "rookie-goblin", level: 10, x: 4320, y: 1040 },
    ] },
    { id: "s29", key: "rookie-goblin", level: 10, x: 4380, y: 1340, members: [
      { id: "l32", key: "rookie-goblin", level: 10, x: 4380, y: 1340 },
    ] },
    { id: "s30", key: "rookie-goblin", level: 10, x: 4460, y: 900, members: [
      { id: "l33", key: "rookie-goblin", level: 10, x: 4460, y: 900 },
    ] },
    { id: "s31", key: "rookie-goblin", level: 10, x: 4540, y: 1120, members: [
      { id: "l34", key: "rookie-goblin", level: 10, x: 4540, y: 1120 },
    ] },
    { id: "s32", key: "thorn-chestnut", level: 10, x: 4600, y: 1420, members: [
      { id: "l35", key: "thorn-chestnut", level: 10, x: 4600, y: 1420 },
    ] },
    { id: "s33", key: "rookie-goblin", level: 10, x: 4760, y: 1030, members: [
      { id: "l36", key: "rookie-goblin", level: 10, x: 4760, y: 1100 },
      { id: "l37", key: "rookie-goblin", level: 10, x: 4760, y: 960 },
    ] },
    { id: "s34", key: "pebble-crab", level: 8, x: 1130, y: 1960, members: [
      { id: "l38", key: "pebble-crab", level: 8, x: 1060, y: 1960 },
      { id: "l39", key: "pebble-crab", level: 8, x: 1200, y: 1960 },
    ] },
    { id: "s35", key: "pebble-crab", level: 8, x: 1460, y: 1730, members: [
      { id: "l40", key: "pebble-crab", level: 8, x: 1460, y: 1800 },
      { id: "l41", key: "pebble-crab", level: 8, x: 1460, y: 1660 },
    ] },
    { id: "s36", key: "pebble-crab", level: 8, x: 1690, y: 1740, members: [
      { id: "l42", key: "pebble-crab", level: 8, x: 1760, y: 1740 },
      { id: "l43", key: "pebble-crab", level: 8, x: 1620, y: 1740 },
    ] },
    { id: "s37", key: "pebble-crab", level: 8, x: 1770, y: 2140, members: [
      { id: "l44", key: "pebble-crab", level: 8, x: 1840, y: 2140 },
      { id: "l45", key: "pebble-crab", level: 8, x: 1700, y: 2140 },
    ] },
    { id: "s38", key: "pebble-crab", level: 8, x: 2080, y: 2020, members: [
      { id: "l46", key: "pebble-crab", level: 8, x: 2080, y: 2020 },
    ] },
    { id: "s39", key: "pebble-crab", level: 8, x: 2860, y: 1580, members: [
      { id: "l47", key: "pebble-crab", level: 8, x: 2860, y: 1580 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 10, x: 3080, y: 1600, members: [
      { id: "l48", key: "thorn-chestnut", level: 10, x: 3080, y: 1600 },
    ] },
    { id: "s41", key: "rookie-goblin", level: 10, x: 3340, y: 1620, members: [
      { id: "l49", key: "rookie-goblin", level: 10, x: 3340, y: 1620 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 10, x: 3560, y: 1760, members: [
      { id: "l50", key: "thorn-chestnut", level: 10, x: 3560, y: 1760 },
    ] },
    { id: "s43", key: "rookie-goblin", level: 10, x: 3660, y: 1500, members: [
      { id: "l51", key: "rookie-goblin", level: 10, x: 3660, y: 1500 },
    ] },
    { id: "s44", key: "thorn-chestnut", level: 10, x: 3740, y: 1920, members: [
      { id: "l52", key: "thorn-chestnut", level: 10, x: 3740, y: 1920 },
    ] },
    { id: "s45", key: "thorn-chestnut", level: 10, x: 4300, y: 2030, members: [
      { id: "l53", key: "thorn-chestnut", level: 10, x: 4300, y: 2100 },
      { id: "l54", key: "thorn-chestnut", level: 10, x: 4300, y: 1960 },
    ] },
    { id: "s46", key: "thorn-chestnut", level: 10, x: 4470, y: 1700, members: [
      { id: "l55", key: "thorn-chestnut", level: 10, x: 4440, y: 1760 },
      { id: "l56", key: "thorn-chestnut", level: 10, x: 4500, y: 1640 },
    ] },
    { id: "s47", key: "thorn-chestnut", level: 10, x: 4820, y: 2120, members: [
      { id: "l57", key: "thorn-chestnut", level: 10, x: 4820, y: 2120 },
    ] },
    { id: "s48", key: "thorn-chestnut", level: 10, x: 5220, y: 2140, members: [
      { id: "l58", key: "thorn-chestnut", level: 10, x: 5220, y: 2140 },
    ] },
    { id: "s49", key: "pebble-crab", level: 8, x: 1560, y: 2160, members: [
      { id: "l59", key: "pebble-crab", level: 8, x: 1560, y: 2160 },
    ] },
    { id: "s50", key: "pebble-crab", level: 8, x: 2160, y: 2260, members: [
      { id: "l60", key: "pebble-crab", level: 8, x: 2160, y: 2260 },
    ] },
    { id: "s51", key: "pebble-crab", level: 8, x: 2400, y: 2460, members: [
      { id: "l61", key: "pebble-crab", level: 8, x: 2400, y: 2460 },
    ] },
    { id: "s52", key: "thorn-chestnut", level: 10, x: 3240, y: 2560, members: [
      { id: "l62", key: "thorn-chestnut", level: 10, x: 3240, y: 2560 },
    ] },
    { id: "s53", key: "thorn-chestnut", level: 10, x: 3470, y: 2400, members: [
      { id: "l63", key: "thorn-chestnut", level: 10, x: 3400, y: 2400 },
      { id: "l64", key: "thorn-chestnut", level: 10, x: 3540, y: 2400 },
    ] },
    { id: "s54", key: "thorn-chestnut", level: 10, x: 3580, y: 2540, members: [
      { id: "l65", key: "thorn-chestnut", level: 10, x: 3580, y: 2540 },
    ] },
    { id: "s55", key: "thorn-chestnut", level: 10, x: 3660, y: 2260, members: [
      { id: "l66", key: "thorn-chestnut", level: 10, x: 3660, y: 2260 },
    ] },
    { id: "s56", key: "thorn-chestnut", level: 10, x: 3980, y: 2200, members: [
      { id: "l67", key: "thorn-chestnut", level: 10, x: 3980, y: 2200 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 10, x: 4550, y: 2500, members: [
      { id: "l68", key: "thorn-chestnut", level: 10, x: 4480, y: 2500 },
      { id: "l69", key: "thorn-chestnut", level: 10, x: 4620, y: 2500 },
    ] },
  ],
  // embercliff-flats-01: 103 ตัว (เดี่ยว 67 · คู่ 18) · รวมกับฝูง 85 = 188
  "embercliff-flats-01": [
    { id: "s1", key: "mill-wind-kite", level: 35, x: 380, y: 630, members: [
      { id: "l1", key: "mill-wind-kite", level: 35, x: 380, y: 630 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 35, x: 1560, y: 330, members: [
      { id: "l2", key: "mill-wind-kite", level: 35, x: 1560, y: 330 },
    ] },
    { id: "s3", key: "mill-wind-kite", level: 35, x: 1560, y: 630, members: [
      { id: "l3", key: "mill-wind-kite", level: 35, x: 1560, y: 630 },
    ] },
    { id: "s4", key: "mill-shale-gecko", level: 32, x: 4620, y: 330, members: [
      { id: "l4", key: "mill-shale-gecko", level: 32, x: 4620, y: 330 },
    ] },
    { id: "s5", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 590, members: [
      { id: "l5", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 590 },
    ] },
    { id: "s6", key: "camp-red-bluff-bison", level: 30, x: 6830, y: 690, members: [
      { id: "l6", key: "camp-red-bluff-bison", level: 30, x: 6900, y: 690 },
      { id: "l7", key: "camp-red-bluff-bison", level: 30, x: 6760, y: 690 },
    ] },
    { id: "s7", key: "mill-wind-kite", level: 35, x: 380, y: 970, members: [
      { id: "l8", key: "mill-wind-kite", level: 35, x: 380, y: 970 },
    ] },
    { id: "s8", key: "mill-wind-kite", level: 35, x: 660, y: 1230, members: [
      { id: "l9", key: "mill-wind-kite", level: 35, x: 660, y: 1230 },
    ] },
    { id: "s9", key: "mill-wind-kite", level: 35, x: 1060, y: 1230, members: [
      { id: "l10", key: "mill-wind-kite", level: 35, x: 1060, y: 1230 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 35, x: 1340, y: 790, members: [
      { id: "l11", key: "mill-wind-kite", level: 35, x: 1340, y: 790 },
    ] },
    { id: "s11", key: "mill-wind-kite", level: 35, x: 1520, y: 1080, members: [
      { id: "l12", key: "mill-wind-kite", level: 35, x: 1520, y: 1150 },
      { id: "l13", key: "mill-wind-kite", level: 35, x: 1520, y: 1010 },
    ] },
    { id: "s12", key: "mill-wind-kite", level: 35, x: 2100, y: 1150, members: [
      { id: "l14", key: "mill-wind-kite", level: 35, x: 2100, y: 1150 },
    ] },
    { id: "s13", key: "mill-wind-kite", level: 35, x: 2160, y: 810, members: [
      { id: "l15", key: "mill-wind-kite", level: 35, x: 2160, y: 810 },
    ] },
    { id: "s14", key: "mill-wind-kite", level: 35, x: 2390, y: 1150, members: [
      { id: "l16", key: "mill-wind-kite", level: 35, x: 2460, y: 1150 },
      { id: "l17", key: "mill-wind-kite", level: 35, x: 2320, y: 1150 },
    ] },
    { id: "s15", key: "mill-wind-kite", level: 35, x: 2500, y: 850, members: [
      { id: "l18", key: "mill-wind-kite", level: 35, x: 2500, y: 850 },
    ] },
    { id: "s16", key: "mill-wind-kite", level: 34, x: 2910, y: 1130, members: [
      { id: "l19", key: "mill-wind-kite", level: 34, x: 2840, y: 1130 },
      { id: "l20", key: "mill-wind-kite", level: 34, x: 2980, y: 1130 },
    ] },
    { id: "s17", key: "mill-shale-gecko", level: 33, x: 3230, y: 1150, members: [
      { id: "l21", key: "mill-shale-gecko", level: 33, x: 3300, y: 1150 },
      { id: "l22", key: "mill-shale-gecko", level: 33, x: 3160, y: 1150 },
    ] },
    { id: "s18", key: "mill-shale-gecko", level: 33, x: 3260, y: 1430, members: [
      { id: "l23", key: "mill-shale-gecko", level: 33, x: 3260, y: 1430 },
    ] },
    { id: "s19", key: "camp-coal-pot", level: 30, x: 4660, y: 870, members: [
      { id: "l24", key: "camp-coal-pot", level: 30, x: 4660, y: 870 },
    ] },
    { id: "s20", key: "mill-shale-gecko", level: 32, x: 5270, y: 970, members: [
      { id: "l25", key: "mill-shale-gecko", level: 32, x: 5340, y: 970 },
      { id: "l26", key: "mill-shale-gecko", level: 32, x: 5200, y: 970 },
    ] },
    { id: "s21", key: "camp-red-bluff-bison", level: 30, x: 5580, y: 750, members: [
      { id: "l27", key: "camp-red-bluff-bison", level: 30, x: 5580, y: 750 },
    ] },
    { id: "s22", key: "camp-coal-pot", level: 30, x: 5600, y: 1390, members: [
      { id: "l28", key: "camp-coal-pot", level: 30, x: 5600, y: 1390 },
    ] },
    { id: "s23", key: "camp-red-bluff-bison", level: 30, x: 6380, y: 1350, members: [
      { id: "l29", key: "camp-red-bluff-bison", level: 30, x: 6380, y: 1350 },
    ] },
    { id: "s24", key: "camp-red-bluff-bison", level: 30, x: 6460, y: 1020, members: [
      { id: "l30", key: "camp-red-bluff-bison", level: 30, x: 6460, y: 1090 },
      { id: "l31", key: "camp-red-bluff-bison", level: 30, x: 6460, y: 950 },
    ] },
    { id: "s25", key: "camp-red-bluff-bison", level: 30, x: 6680, y: 850, members: [
      { id: "l32", key: "camp-red-bluff-bison", level: 30, x: 6680, y: 850 },
    ] },
    { id: "s26", key: "camp-red-bluff-bison", level: 30, x: 6740, y: 1290, members: [
      { id: "l33", key: "camp-red-bluff-bison", level: 30, x: 6740, y: 1290 },
    ] },
    { id: "s27", key: "camp-red-bluff-bison", level: 30, x: 7180, y: 870, members: [
      { id: "l34", key: "camp-red-bluff-bison", level: 30, x: 7240, y: 890 },
      { id: "l35", key: "camp-red-bluff-bison", level: 30, x: 7120, y: 850 },
    ] },
    { id: "s28", key: "mill-dew-lynx", level: 35, x: 900, y: 1750, members: [
      { id: "l36", key: "mill-dew-lynx", level: 35, x: 900, y: 1750 },
    ] },
    { id: "s29", key: "mill-dew-lynx", level: 35, x: 1000, y: 2150, members: [
      { id: "l37", key: "mill-dew-lynx", level: 35, x: 1000, y: 2150 },
    ] },
    { id: "s30", key: "mill-dew-lynx", level: 35, x: 1220, y: 1670, members: [
      { id: "l38", key: "mill-dew-lynx", level: 35, x: 1220, y: 1670 },
    ] },
    { id: "s31", key: "mill-wind-kite", level: 35, x: 1400, y: 1470, members: [
      { id: "l39", key: "mill-wind-kite", level: 35, x: 1400, y: 1470 },
    ] },
    { id: "s32", key: "mill-dew-lynx", level: 35, x: 1420, y: 2070, members: [
      { id: "l40", key: "mill-dew-lynx", level: 35, x: 1420, y: 2070 },
    ] },
    { id: "s33", key: "mill-samara-scorpion", level: 34, x: 2970, y: 2010, members: [
      { id: "l41", key: "mill-samara-scorpion", level: 34, x: 2900, y: 2010 },
      { id: "l42", key: "mill-samara-scorpion", level: 34, x: 3040, y: 2010 },
    ] },
    { id: "s34", key: "mill-shale-gecko", level: 33, x: 3300, y: 2000, members: [
      { id: "l43", key: "mill-shale-gecko", level: 33, x: 3300, y: 2070 },
      { id: "l44", key: "mill-shale-gecko", level: 33, x: 3300, y: 1930 },
    ] },
    { id: "s35", key: "camp-coal-pot", level: 30, x: 5460, y: 2090, members: [
      { id: "l45", key: "camp-coal-pot", level: 30, x: 5460, y: 2090 },
    ] },
    { id: "s36", key: "camp-red-bluff-bison", level: 30, x: 5700, y: 1790, members: [
      { id: "l46", key: "camp-red-bluff-bison", level: 30, x: 5700, y: 1790 },
    ] },
    { id: "s37", key: "camp-coal-pot", level: 30, x: 5780, y: 2150, members: [
      { id: "l47", key: "camp-coal-pot", level: 30, x: 5780, y: 2150 },
    ] },
    { id: "s38", key: "camp-red-bluff-bison", level: 30, x: 6020, y: 1570, members: [
      { id: "l48", key: "camp-red-bluff-bison", level: 30, x: 6020, y: 1570 },
    ] },
    { id: "s39", key: "camp-red-bluff-bison", level: 30, x: 6040, y: 1890, members: [
      { id: "l49", key: "camp-red-bluff-bison", level: 30, x: 6040, y: 1890 },
    ] },
    { id: "s40", key: "camp-red-bluff-bison", level: 30, x: 6940, y: 1610, members: [
      { id: "l50", key: "camp-red-bluff-bison", level: 30, x: 6940, y: 1610 },
    ] },
    { id: "s41", key: "mill-dew-lynx", level: 35, x: 380, y: 2670, members: [
      { id: "l51", key: "mill-dew-lynx", level: 35, x: 380, y: 2670 },
    ] },
    { id: "s42", key: "mill-dew-lynx", level: 35, x: 1740, y: 2170, members: [
      { id: "l52", key: "mill-dew-lynx", level: 35, x: 1740, y: 2170 },
    ] },
    { id: "s43", key: "mill-samara-scorpion", level: 34, x: 1980, y: 2310, members: [
      { id: "l53", key: "mill-samara-scorpion", level: 34, x: 1980, y: 2310 },
    ] },
    { id: "s44", key: "mill-samara-scorpion", level: 34, x: 2220, y: 2570, members: [
      { id: "l54", key: "mill-samara-scorpion", level: 34, x: 2220, y: 2570 },
    ] },
    { id: "s45", key: "mill-samara-scorpion", level: 34, x: 2320, y: 2290, members: [
      { id: "l55", key: "mill-samara-scorpion", level: 34, x: 2320, y: 2290 },
    ] },
    { id: "s46", key: "mill-samara-scorpion", level: 34, x: 2500, y: 2610, members: [
      { id: "l56", key: "mill-samara-scorpion", level: 34, x: 2500, y: 2610 },
    ] },
    { id: "s47", key: "mill-samara-scorpion", level: 34, x: 2670, y: 2330, members: [
      { id: "l57", key: "mill-samara-scorpion", level: 34, x: 2740, y: 2330 },
      { id: "l58", key: "mill-samara-scorpion", level: 34, x: 2600, y: 2330 },
    ] },
    { id: "s48", key: "mill-samara-scorpion", level: 34, x: 3010, y: 2730, members: [
      { id: "l59", key: "mill-samara-scorpion", level: 34, x: 3080, y: 2730 },
      { id: "l60", key: "mill-samara-scorpion", level: 34, x: 2940, y: 2730 },
    ] },
    { id: "s49", key: "mill-shale-gecko", level: 33, x: 3220, y: 2490, members: [
      { id: "l61", key: "mill-shale-gecko", level: 33, x: 3220, y: 2490 },
    ] },
    { id: "s50", key: "mill-shale-gecko", level: 33, x: 3500, y: 2830, members: [
      { id: "l62", key: "mill-shale-gecko", level: 33, x: 3500, y: 2830 },
    ] },
    { id: "s51", key: "mill-shale-gecko", level: 32, x: 4310, y: 2790, members: [
      { id: "l63", key: "mill-shale-gecko", level: 32, x: 4240, y: 2790 },
      { id: "l64", key: "mill-shale-gecko", level: 32, x: 4380, y: 2790 },
    ] },
    { id: "s52", key: "camp-coal-pot", level: 30, x: 5800, y: 2530, members: [
      { id: "l65", key: "camp-coal-pot", level: 30, x: 5800, y: 2530 },
    ] },
    { id: "s53", key: "camp-coal-pot", level: 30, x: 5870, y: 2810, members: [
      { id: "l66", key: "camp-coal-pot", level: 30, x: 5800, y: 2810 },
      { id: "l67", key: "camp-coal-pot", level: 30, x: 5940, y: 2810 },
    ] },
    { id: "s54", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 2250, members: [
      { id: "l68", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 2250 },
    ] },
    { id: "s55", key: "camp-red-bluff-bison", level: 31, x: 6220, y: 2650, members: [
      { id: "l69", key: "camp-red-bluff-bison", level: 31, x: 6220, y: 2650 },
    ] },
    { id: "s56", key: "camp-red-bluff-bison", level: 30, x: 6500, y: 2210, members: [
      { id: "l70", key: "camp-red-bluff-bison", level: 30, x: 6500, y: 2210 },
    ] },
    { id: "s57", key: "camp-red-bluff-bison", level: 30, x: 7040, y: 2790, members: [
      { id: "l71", key: "camp-red-bluff-bison", level: 30, x: 7040, y: 2790 },
    ] },
    { id: "s58", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 2730, members: [
      { id: "l72", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 2730 },
    ] },
    { id: "s59", key: "mill-dew-lynx", level: 35, x: 1270, y: 3450, members: [
      { id: "l73", key: "mill-dew-lynx", level: 35, x: 1200, y: 3450 },
      { id: "l74", key: "mill-dew-lynx", level: 35, x: 1340, y: 3450 },
    ] },
    { id: "s60", key: "mill-samara-scorpion", level: 34, x: 1880, y: 3450, members: [
      { id: "l75", key: "mill-samara-scorpion", level: 34, x: 1880, y: 3450 },
    ] },
    { id: "s61", key: "mill-samara-scorpion", level: 34, x: 2600, y: 2890, members: [
      { id: "l76", key: "mill-samara-scorpion", level: 34, x: 2600, y: 2890 },
    ] },
    { id: "s62", key: "mill-samara-scorpion", level: 33, x: 2660, y: 3490, members: [
      { id: "l77", key: "mill-samara-scorpion", level: 33, x: 2660, y: 3490 },
    ] },
    { id: "s63", key: "mill-samara-scorpion", level: 33, x: 3180, y: 3530, members: [
      { id: "l78", key: "mill-samara-scorpion", level: 33, x: 3180, y: 3530 },
    ] },
    { id: "s64", key: "mill-shale-gecko", level: 33, x: 3420, y: 3260, members: [
      { id: "l79", key: "mill-shale-gecko", level: 33, x: 3420, y: 3330 },
      { id: "l80", key: "mill-shale-gecko", level: 33, x: 3420, y: 3190 },
    ] },
    { id: "s65", key: "mill-shale-gecko", level: 32, x: 3820, y: 3570, members: [
      { id: "l81", key: "mill-shale-gecko", level: 32, x: 3820, y: 3570 },
    ] },
    { id: "s66", key: "camp-coal-pot", level: 30, x: 4740, y: 2950, members: [
      { id: "l82", key: "camp-coal-pot", level: 30, x: 4740, y: 2950 },
    ] },
    { id: "s67", key: "camp-coal-pot", level: 30, x: 4860, y: 3410, members: [
      { id: "l83", key: "camp-coal-pot", level: 30, x: 4860, y: 3410 },
    ] },
    { id: "s68", key: "camp-coal-pot", level: 30, x: 5300, y: 3320, members: [
      { id: "l84", key: "camp-coal-pot", level: 30, x: 5300, y: 3390 },
      { id: "l85", key: "camp-coal-pot", level: 30, x: 5300, y: 3250 },
    ] },
    { id: "s69", key: "camp-coal-pot", level: 30, x: 5780, y: 3370, members: [
      { id: "l86", key: "camp-coal-pot", level: 30, x: 5780, y: 3370 },
    ] },
    { id: "s70", key: "camp-red-bluff-bison", level: 31, x: 6000, y: 2990, members: [
      { id: "l87", key: "camp-red-bluff-bison", level: 31, x: 6000, y: 2990 },
    ] },
    { id: "s71", key: "camp-coal-pot", level: 30, x: 6110, y: 3290, members: [
      { id: "l88", key: "camp-coal-pot", level: 30, x: 6180, y: 3290 },
      { id: "l89", key: "camp-coal-pot", level: 30, x: 6040, y: 3290 },
    ] },
    { id: "s72", key: "camp-coal-pot", level: 30, x: 6280, y: 2910, members: [
      { id: "l90", key: "camp-coal-pot", level: 30, x: 6280, y: 2910 },
    ] },
    { id: "s73", key: "camp-coal-pot", level: 30, x: 6440, y: 3510, members: [
      { id: "l91", key: "camp-coal-pot", level: 30, x: 6440, y: 3510 },
    ] },
    { id: "s74", key: "camp-coal-pot", level: 30, x: 6480, y: 3090, members: [
      { id: "l92", key: "camp-coal-pot", level: 30, x: 6480, y: 3090 },
    ] },
    { id: "s75", key: "camp-coal-pot", level: 30, x: 6760, y: 3350, members: [
      { id: "l93", key: "camp-coal-pot", level: 30, x: 6760, y: 3350 },
    ] },
    { id: "s76", key: "camp-red-bluff-bison", level: 30, x: 6860, y: 2990, members: [
      { id: "l94", key: "camp-red-bluff-bison", level: 30, x: 6860, y: 2990 },
    ] },
    { id: "s77", key: "camp-red-bluff-bison", level: 30, x: 7040, y: 3430, members: [
      { id: "l95", key: "camp-red-bluff-bison", level: 30, x: 7040, y: 3430 },
    ] },
    { id: "s78", key: "camp-red-bluff-bison", level: 30, x: 7240, y: 3230, members: [
      { id: "l96", key: "camp-red-bluff-bison", level: 30, x: 7240, y: 3230 },
    ] },
    { id: "s79", key: "mill-dew-lynx", level: 35, x: 2080, y: 3630, members: [
      { id: "l97", key: "mill-dew-lynx", level: 35, x: 2080, y: 3630 },
    ] },
    { id: "s80", key: "mill-dew-lynx", level: 35, x: 2080, y: 3930, members: [
      { id: "l98", key: "mill-dew-lynx", level: 35, x: 2080, y: 3930 },
    ] },
    { id: "s81", key: "mill-samara-scorpion", level: 33, x: 2380, y: 3650, members: [
      { id: "l99", key: "mill-samara-scorpion", level: 33, x: 2380, y: 3650 },
    ] },
    { id: "s82", key: "mill-samara-scorpion", level: 33, x: 2860, y: 3730, members: [
      { id: "l100", key: "mill-samara-scorpion", level: 33, x: 2860, y: 3730 },
    ] },
    { id: "s83", key: "mill-shale-gecko", level: 32, x: 4160, y: 3830, members: [
      { id: "l101", key: "mill-shale-gecko", level: 32, x: 4160, y: 3830 },
    ] },
    { id: "s84", key: "mill-shale-gecko", level: 32, x: 4400, y: 3690, members: [
      { id: "l102", key: "mill-shale-gecko", level: 32, x: 4400, y: 3690 },
    ] },
    { id: "s85", key: "camp-coal-pot", level: 30, x: 6660, y: 3910, members: [
      { id: "l103", key: "camp-coal-pot", level: 30, x: 6660, y: 3910 },
    ] },
  ],
  // frostglass-basin-01: 124 ตัว (เดี่ยว 78 · คู่ 23) · รวมกับฝูง 101 = 225
  "frostglass-basin-01": [
    { id: "s1", key: "mill-dew-lynx", level: 36, x: 420, y: 530, members: [
      { id: "l1", key: "mill-dew-lynx", level: 36, x: 420, y: 530 },
    ] },
    { id: "s2", key: "mill-dew-lynx", level: 36, x: 680, y: 690, members: [
      { id: "l2", key: "mill-dew-lynx", level: 36, x: 680, y: 690 },
    ] },
    { id: "s3", key: "grove-amber-cleft", level: 37, x: 2140, y: 350, members: [
      { id: "l3", key: "grove-amber-cleft", level: 37, x: 2140, y: 350 },
    ] },
    { id: "s4", key: "grove-amber-cleft", level: 37, x: 2280, y: 630, members: [
      { id: "l4", key: "grove-amber-cleft", level: 37, x: 2280, y: 630 },
    ] },
    { id: "s5", key: "grove-amber-cleft", level: 37, x: 2620, y: 510, members: [
      { id: "l5", key: "grove-amber-cleft", level: 37, x: 2620, y: 510 },
    ] },
    { id: "s6", key: "grove-amber-cleft", level: 37, x: 3200, y: 640, members: [
      { id: "l6", key: "grove-amber-cleft", level: 37, x: 3200, y: 710 },
      { id: "l7", key: "grove-amber-cleft", level: 37, x: 3200, y: 570 },
    ] },
    { id: "s7", key: "grove-amber-cleft", level: 37, x: 3500, y: 390, members: [
      { id: "l8", key: "grove-amber-cleft", level: 37, x: 3500, y: 390 },
    ] },
    { id: "s8", key: "grove-birch-whistler", level: 40, x: 4610, y: 410, members: [
      { id: "l9", key: "grove-birch-whistler", level: 40, x: 4580, y: 350 },
      { id: "l10", key: "grove-birch-whistler", level: 40, x: 4640, y: 470 },
    ] },
    { id: "s9", key: "grove-birch-whistler", level: 40, x: 5620, y: 570, members: [
      { id: "l11", key: "grove-birch-whistler", level: 40, x: 5620, y: 570 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 40, x: 5920, y: 510, members: [
      { id: "l12", key: "grove-birch-whistler", level: 40, x: 5920, y: 510 },
    ] },
    { id: "s11", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550, members: [
      { id: "l13", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550 },
    ] },
    { id: "s12", key: "mill-dew-lynx", level: 36, x: 420, y: 850, members: [
      { id: "l14", key: "mill-dew-lynx", level: 36, x: 420, y: 850 },
    ] },
    { id: "s13", key: "mill-dew-lynx", level: 36, x: 440, y: 1310, members: [
      { id: "l15", key: "mill-dew-lynx", level: 36, x: 440, y: 1310 },
    ] },
    { id: "s14", key: "mill-dew-lynx", level: 36, x: 820, y: 950, members: [
      { id: "l16", key: "mill-dew-lynx", level: 36, x: 820, y: 950 },
    ] },
    { id: "s15", key: "mill-dew-lynx", level: 36, x: 840, y: 1410, members: [
      { id: "l17", key: "mill-dew-lynx", level: 36, x: 840, y: 1410 },
    ] },
    { id: "s16", key: "grove-amber-cleft", level: 37, x: 1050, y: 870, members: [
      { id: "l18", key: "grove-amber-cleft", level: 37, x: 1120, y: 870 },
      { id: "l19", key: "grove-amber-cleft", level: 37, x: 980, y: 870 },
    ] },
    { id: "s17", key: "grove-amber-cleft", level: 37, x: 1800, y: 750, members: [
      { id: "l20", key: "grove-amber-cleft", level: 37, x: 1800, y: 750 },
    ] },
    { id: "s18", key: "grove-amber-cleft", level: 37, x: 2560, y: 1370, members: [
      { id: "l21", key: "grove-amber-cleft", level: 37, x: 2560, y: 1370 },
    ] },
    { id: "s19", key: "grove-amber-cleft", level: 37, x: 2580, y: 930, members: [
      { id: "l22", key: "grove-amber-cleft", level: 37, x: 2580, y: 930 },
    ] },
    { id: "s20", key: "grove-amber-cleft", level: 38, x: 3500, y: 950, members: [
      { id: "l23", key: "grove-amber-cleft", level: 38, x: 3500, y: 950 },
    ] },
    { id: "s21", key: "grove-birch-whistler", level: 40, x: 3880, y: 930, members: [
      { id: "l24", key: "grove-birch-whistler", level: 40, x: 3880, y: 930 },
    ] },
    { id: "s22", key: "grove-birch-whistler", level: 40, x: 4080, y: 1270, members: [
      { id: "l25", key: "grove-birch-whistler", level: 40, x: 4080, y: 1270 },
    ] },
    { id: "s23", key: "grove-birch-whistler", level: 40, x: 4090, y: 990, members: [
      { id: "l26", key: "grove-birch-whistler", level: 40, x: 4160, y: 990 },
      { id: "l27", key: "grove-birch-whistler", level: 40, x: 4020, y: 990 },
    ] },
    { id: "s24", key: "grove-birch-whistler", level: 40, x: 4400, y: 790, members: [
      { id: "l28", key: "grove-birch-whistler", level: 40, x: 4400, y: 790 },
    ] },
    { id: "s25", key: "grove-birch-whistler", level: 40, x: 4490, y: 1190, members: [
      { id: "l29", key: "grove-birch-whistler", level: 40, x: 4560, y: 1190 },
      { id: "l30", key: "grove-birch-whistler", level: 40, x: 4420, y: 1190 },
    ] },
    { id: "s26", key: "grove-birch-whistler", level: 40, x: 4930, y: 950, members: [
      { id: "l31", key: "grove-birch-whistler", level: 40, x: 4860, y: 950 },
      { id: "l32", key: "grove-birch-whistler", level: 40, x: 5000, y: 950 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 40, x: 5200, y: 910, members: [
      { id: "l33", key: "grove-birch-whistler", level: 40, x: 5200, y: 910 },
    ] },
    { id: "s28", key: "grove-birch-whistler", level: 40, x: 5620, y: 950, members: [
      { id: "l34", key: "grove-birch-whistler", level: 40, x: 5620, y: 950 },
    ] },
    { id: "s29", key: "grove-heartroot-wraith", level: 41, x: 6500, y: 1110, members: [
      { id: "l35", key: "grove-heartroot-wraith", level: 41, x: 6500, y: 1110 },
    ] },
    { id: "s30", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1050, members: [
      { id: "l36", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1050 },
    ] },
    { id: "s31", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 960, members: [
      { id: "l37", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 890 },
      { id: "l38", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 1030 },
    ] },
    { id: "s32", key: "grove-heartroot-wraith", level: 41, x: 7410, y: 1140, members: [
      { id: "l39", key: "grove-heartroot-wraith", level: 41, x: 7460, y: 1150 },
      { id: "l40", key: "grove-heartroot-wraith", level: 41, x: 7360, y: 1130 },
    ] },
    { id: "s33", key: "mill-dew-lynx", level: 36, x: 1080, y: 1940, members: [
      { id: "l41", key: "mill-dew-lynx", level: 36, x: 1080, y: 2010 },
      { id: "l42", key: "mill-dew-lynx", level: 36, x: 1080, y: 1870 },
    ] },
    { id: "s34", key: "mill-dew-lynx", level: 36, x: 1140, y: 1570, members: [
      { id: "l43", key: "mill-dew-lynx", level: 36, x: 1140, y: 1570 },
    ] },
    { id: "s35", key: "grove-amber-cleft", level: 37, x: 2040, y: 2050, members: [
      { id: "l44", key: "grove-amber-cleft", level: 37, x: 2040, y: 2050 },
    ] },
    { id: "s36", key: "grove-amber-cleft", level: 37, x: 2200, y: 1520, members: [
      { id: "l45", key: "grove-amber-cleft", level: 37, x: 2260, y: 1550 },
      { id: "l46", key: "grove-amber-cleft", level: 37, x: 2140, y: 1490 },
    ] },
    { id: "s37", key: "grove-amber-cleft", level: 37, x: 2920, y: 1690, members: [
      { id: "l47", key: "grove-amber-cleft", level: 37, x: 2920, y: 1690 },
    ] },
    { id: "s38", key: "grove-amber-cleft", level: 38, x: 3280, y: 1630, members: [
      { id: "l48", key: "grove-amber-cleft", level: 38, x: 3280, y: 1630 },
    ] },
    { id: "s39", key: "grove-amber-cleft", level: 38, x: 3280, y: 2030, members: [
      { id: "l49", key: "grove-amber-cleft", level: 38, x: 3280, y: 2030 },
    ] },
    { id: "s40", key: "grove-timber-sawyer", level: 38, x: 3600, y: 2050, members: [
      { id: "l50", key: "grove-timber-sawyer", level: 38, x: 3600, y: 2050 },
    ] },
    { id: "s41", key: "grove-timber-sawyer", level: 38, x: 3840, y: 1850, members: [
      { id: "l51", key: "grove-timber-sawyer", level: 38, x: 3840, y: 1850 },
    ] },
    { id: "s42", key: "grove-birch-whistler", level: 39, x: 4140, y: 1690, members: [
      { id: "l52", key: "grove-birch-whistler", level: 39, x: 4140, y: 1690 },
    ] },
    { id: "s43", key: "grove-birch-whistler", level: 40, x: 4540, y: 2020, members: [
      { id: "l53", key: "grove-birch-whistler", level: 40, x: 4560, y: 2070 },
      { id: "l54", key: "grove-birch-whistler", level: 40, x: 4520, y: 1970 },
    ] },
    { id: "s44", key: "grove-birch-whistler", level: 39, x: 4660, y: 1790, members: [
      { id: "l55", key: "grove-birch-whistler", level: 39, x: 4660, y: 1790 },
    ] },
    { id: "s45", key: "grove-goldfish-bell", level: 38, x: 4900, y: 2150, members: [
      { id: "l56", key: "grove-goldfish-bell", level: 38, x: 4900, y: 2150 },
    ] },
    { id: "s46", key: "grove-goldfish-bell", level: 38, x: 5360, y: 2150, members: [
      { id: "l57", key: "grove-goldfish-bell", level: 38, x: 5360, y: 2150 },
    ] },
    { id: "s47", key: "grove-heartroot-wraith", level: 41, x: 6260, y: 2030, members: [
      { id: "l58", key: "grove-heartroot-wraith", level: 41, x: 6260, y: 2030 },
    ] },
    { id: "s48", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 2010, members: [
      { id: "l59", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 2010 },
    ] },
    { id: "s49", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1830, members: [
      { id: "l60", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1830 },
    ] },
    { id: "s50", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 2150, members: [
      { id: "l61", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 2150 },
    ] },
    { id: "s51", key: "mill-dew-lynx", level: 36, x: 600, y: 2830, members: [
      { id: "l62", key: "mill-dew-lynx", level: 36, x: 600, y: 2830 },
    ] },
    { id: "s52", key: "mill-dew-lynx", level: 36, x: 1320, y: 2430, members: [
      { id: "l63", key: "mill-dew-lynx", level: 36, x: 1320, y: 2430 },
    ] },
    { id: "s53", key: "mill-dew-lynx", level: 36, x: 1540, y: 2190, members: [
      { id: "l64", key: "mill-dew-lynx", level: 36, x: 1540, y: 2190 },
    ] },
    { id: "s54", key: "mill-dew-lynx", level: 36, x: 1800, y: 2710, members: [
      { id: "l65", key: "mill-dew-lynx", level: 36, x: 1800, y: 2710 },
    ] },
    { id: "s55", key: "mill-dew-lynx", level: 36, x: 1890, y: 2410, members: [
      { id: "l66", key: "mill-dew-lynx", level: 36, x: 1960, y: 2410 },
      { id: "l67", key: "mill-dew-lynx", level: 36, x: 1820, y: 2410 },
    ] },
    { id: "s56", key: "grove-timber-sawyer", level: 38, x: 2200, y: 2730, members: [
      { id: "l68", key: "grove-timber-sawyer", level: 38, x: 2200, y: 2730 },
    ] },
    { id: "s57", key: "grove-amber-cleft", level: 37, x: 2280, y: 2450, members: [
      { id: "l69", key: "grove-amber-cleft", level: 37, x: 2280, y: 2450 },
    ] },
    { id: "s58", key: "grove-timber-sawyer", level: 38, x: 2500, y: 2670, members: [
      { id: "l70", key: "grove-timber-sawyer", level: 38, x: 2500, y: 2670 },
    ] },
    { id: "s59", key: "grove-amber-cleft", level: 37, x: 2950, y: 2430, members: [
      { id: "l71", key: "grove-amber-cleft", level: 37, x: 3020, y: 2430 },
      { id: "l72", key: "grove-amber-cleft", level: 37, x: 2880, y: 2430 },
    ] },
    { id: "s60", key: "grove-timber-sawyer", level: 38, x: 3320, y: 2370, members: [
      { id: "l73", key: "grove-timber-sawyer", level: 38, x: 3320, y: 2370 },
    ] },
    { id: "s61", key: "grove-timber-sawyer", level: 38, x: 3640, y: 2370, members: [
      { id: "l74", key: "grove-timber-sawyer", level: 38, x: 3640, y: 2370 },
    ] },
    { id: "s62", key: "grove-goldfish-bell", level: 37, x: 3850, y: 2490, members: [
      { id: "l75", key: "grove-goldfish-bell", level: 37, x: 3920, y: 2490 },
      { id: "l76", key: "grove-goldfish-bell", level: 37, x: 3780, y: 2490 },
    ] },
    { id: "s63", key: "grove-timber-sawyer", level: 38, x: 3880, y: 2790, members: [
      { id: "l77", key: "grove-timber-sawyer", level: 38, x: 3880, y: 2790 },
    ] },
    { id: "s64", key: "grove-goldfish-bell", level: 37, x: 4370, y: 2790, members: [
      { id: "l78", key: "grove-goldfish-bell", level: 37, x: 4300, y: 2790 },
      { id: "l79", key: "grove-goldfish-bell", level: 37, x: 4440, y: 2790 },
    ] },
    { id: "s65", key: "grove-goldfish-bell", level: 38, x: 4750, y: 2590, members: [
      { id: "l80", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2590 },
      { id: "l81", key: "grove-goldfish-bell", level: 38, x: 4820, y: 2590 },
    ] },
    { id: "s66", key: "grove-goldfish-bell", level: 38, x: 5100, y: 2370, members: [
      { id: "l82", key: "grove-goldfish-bell", level: 38, x: 5100, y: 2370 },
    ] },
    { id: "s67", key: "grove-timber-sawyer", level: 39, x: 5640, y: 2490, members: [
      { id: "l83", key: "grove-timber-sawyer", level: 39, x: 5640, y: 2490 },
    ] },
    { id: "s68", key: "grove-birch-whistler", level: 40, x: 5860, y: 2170, members: [
      { id: "l84", key: "grove-birch-whistler", level: 40, x: 5860, y: 2170 },
    ] },
    { id: "s69", key: "grove-heartroot-wraith", level: 41, x: 6330, y: 2490, members: [
      { id: "l85", key: "grove-heartroot-wraith", level: 41, x: 6360, y: 2430 },
      { id: "l86", key: "grove-heartroot-wraith", level: 41, x: 6300, y: 2550 },
    ] },
    { id: "s70", key: "grove-heartroot-wraith", level: 41, x: 6840, y: 2650, members: [
      { id: "l87", key: "grove-heartroot-wraith", level: 41, x: 6840, y: 2650 },
    ] },
    { id: "s71", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 2170, members: [
      { id: "l88", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 2170 },
    ] },
    { id: "s72", key: "mill-dew-lynx", level: 36, x: 400, y: 3230, members: [
      { id: "l89", key: "mill-dew-lynx", level: 36, x: 400, y: 3230 },
    ] },
    { id: "s73", key: "mill-dew-lynx", level: 36, x: 760, y: 3370, members: [
      { id: "l90", key: "mill-dew-lynx", level: 36, x: 760, y: 3370 },
    ] },
    { id: "s74", key: "mill-dew-lynx", level: 36, x: 1560, y: 2890, members: [
      { id: "l91", key: "mill-dew-lynx", level: 36, x: 1560, y: 2890 },
    ] },
    { id: "s75", key: "mill-dew-lynx", level: 36, x: 1600, y: 3370, members: [
      { id: "l92", key: "mill-dew-lynx", level: 36, x: 1600, y: 3370 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 38, x: 2820, y: 3110, members: [
      { id: "l93", key: "grove-timber-sawyer", level: 38, x: 2820, y: 3110 },
    ] },
    { id: "s77", key: "grove-timber-sawyer", level: 38, x: 2940, y: 3410, members: [
      { id: "l94", key: "grove-timber-sawyer", level: 38, x: 2940, y: 3410 },
    ] },
    { id: "s78", key: "grove-timber-sawyer", level: 38, x: 3670, y: 2930, members: [
      { id: "l95", key: "grove-timber-sawyer", level: 38, x: 3600, y: 2930 },
      { id: "l96", key: "grove-timber-sawyer", level: 38, x: 3740, y: 2930 },
    ] },
    { id: "s79", key: "grove-timber-sawyer", level: 38, x: 3740, y: 3210, members: [
      { id: "l97", key: "grove-timber-sawyer", level: 38, x: 3740, y: 3210 },
    ] },
    { id: "s80", key: "grove-timber-sawyer", level: 39, x: 3940, y: 3070, members: [
      { id: "l98", key: "grove-timber-sawyer", level: 39, x: 3940, y: 3070 },
    ] },
    { id: "s81", key: "grove-goldfish-bell", level: 38, x: 4810, y: 3280, members: [
      { id: "l99", key: "grove-goldfish-bell", level: 38, x: 4860, y: 3250 },
      { id: "l100", key: "grove-goldfish-bell", level: 38, x: 4760, y: 3310 },
    ] },
    { id: "s82", key: "grove-goldfish-bell", level: 38, x: 5340, y: 3150, members: [
      { id: "l101", key: "grove-goldfish-bell", level: 38, x: 5340, y: 3150 },
    ] },
    { id: "s83", key: "grove-goldfish-bell", level: 38, x: 5700, y: 2910, members: [
      { id: "l102", key: "grove-goldfish-bell", level: 38, x: 5700, y: 2910 },
    ] },
    { id: "s84", key: "grove-goldfish-bell", level: 38, x: 5730, y: 3350, members: [
      { id: "l103", key: "grove-goldfish-bell", level: 38, x: 5800, y: 3350 },
      { id: "l104", key: "grove-goldfish-bell", level: 38, x: 5660, y: 3350 },
    ] },
    { id: "s85", key: "grove-goldfish-bell", level: 38, x: 5880, y: 3590, members: [
      { id: "l105", key: "grove-goldfish-bell", level: 38, x: 5880, y: 3590 },
    ] },
    { id: "s86", key: "grove-goldfish-bell", level: 38, x: 6040, y: 3150, members: [
      { id: "l106", key: "grove-goldfish-bell", level: 38, x: 6040, y: 3150 },
    ] },
    { id: "s87", key: "grove-goldfish-bell", level: 38, x: 6240, y: 3370, members: [
      { id: "l107", key: "grove-goldfish-bell", level: 38, x: 6240, y: 3370 },
    ] },
    { id: "s88", key: "grove-goldfish-bell", level: 38, x: 6520, y: 3590, members: [
      { id: "l108", key: "grove-goldfish-bell", level: 38, x: 6520, y: 3590 },
    ] },
    { id: "s89", key: "grove-goldfish-bell", level: 38, x: 6900, y: 3570, members: [
      { id: "l109", key: "grove-goldfish-bell", level: 38, x: 6900, y: 3570 },
    ] },
    { id: "s90", key: "grove-heartroot-wraith", level: 41, x: 6950, y: 3030, members: [
      { id: "l110", key: "grove-heartroot-wraith", level: 41, x: 7020, y: 3030 },
      { id: "l111", key: "grove-heartroot-wraith", level: 41, x: 6880, y: 3030 },
    ] },
    { id: "s91", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 3530, members: [
      { id: "l112", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 3530 },
    ] },
    { id: "s92", key: "grove-heartroot-wraith", level: 41, x: 7250, y: 3150, members: [
      { id: "l113", key: "grove-heartroot-wraith", level: 41, x: 7280, y: 3210 },
      { id: "l114", key: "grove-heartroot-wraith", level: 41, x: 7220, y: 3090 },
    ] },
    { id: "s93", key: "grove-heartroot-wraith", level: 41, x: 7460, y: 2950, members: [
      { id: "l115", key: "grove-heartroot-wraith", level: 41, x: 7460, y: 2950 },
    ] },
    { id: "s94", key: "mill-dew-lynx", level: 36, x: 1270, y: 4030, members: [
      { id: "l116", key: "mill-dew-lynx", level: 36, x: 1320, y: 4030 },
      { id: "l117", key: "mill-dew-lynx", level: 36, x: 1220, y: 4030 },
    ] },
    { id: "s95", key: "grove-timber-sawyer", level: 38, x: 2080, y: 3630, members: [
      { id: "l118", key: "grove-timber-sawyer", level: 38, x: 2080, y: 3630 },
    ] },
    { id: "s96", key: "grove-timber-sawyer", level: 38, x: 2340, y: 3930, members: [
      { id: "l119", key: "grove-timber-sawyer", level: 38, x: 2340, y: 3930 },
    ] },
    { id: "s97", key: "grove-timber-sawyer", level: 39, x: 3940, y: 3990, members: [
      { id: "l120", key: "grove-timber-sawyer", level: 39, x: 3940, y: 3990 },
    ] },
    { id: "s98", key: "grove-goldfish-bell", level: 38, x: 4200, y: 4030, members: [
      { id: "l121", key: "grove-goldfish-bell", level: 38, x: 4200, y: 4030 },
    ] },
    { id: "s99", key: "grove-timber-sawyer", level: 39, x: 4240, y: 3770, members: [
      { id: "l122", key: "grove-timber-sawyer", level: 39, x: 4240, y: 3770 },
    ] },
    { id: "s100", key: "grove-goldfish-bell", level: 38, x: 5140, y: 3690, members: [
      { id: "l123", key: "grove-goldfish-bell", level: 38, x: 5140, y: 3690 },
    ] },
    { id: "s101", key: "grove-goldfish-bell", level: 38, x: 7200, y: 3950, members: [
      { id: "l124", key: "grove-goldfish-bell", level: 38, x: 7200, y: 3950 },
    ] },
  ],
  // ironwhorl-quarry-01: 109 ตัว (เดี่ยว 67 · คู่ 21) · รวมกับฝูง 89 = 198
  "ironwhorl-quarry-01": [
    { id: "s1", key: "mill-shale-gecko", level: 32, x: 1000, y: 390, members: [
      { id: "l1", key: "mill-shale-gecko", level: 32, x: 1000, y: 390 },
    ] },
    { id: "s2", key: "mill-shale-gecko", level: 32, x: 1130, y: 710, members: [
      { id: "l2", key: "mill-shale-gecko", level: 32, x: 1200, y: 710 },
      { id: "l3", key: "mill-shale-gecko", level: 32, x: 1060, y: 710 },
    ] },
    { id: "s3", key: "mill-flour-mimic", level: 32, x: 1730, y: 370, members: [
      { id: "l4", key: "mill-flour-mimic", level: 32, x: 1660, y: 370 },
      { id: "l5", key: "mill-flour-mimic", level: 32, x: 1800, y: 370 },
    ] },
    { id: "s4", key: "mill-flour-mimic", level: 33, x: 2040, y: 370, members: [
      { id: "l6", key: "mill-flour-mimic", level: 33, x: 2040, y: 370 },
    ] },
    { id: "s5", key: "mill-flour-mimic", level: 32, x: 3060, y: 530, members: [
      { id: "l7", key: "mill-flour-mimic", level: 32, x: 3060, y: 530 },
    ] },
    { id: "s6", key: "mill-flour-mimic", level: 32, x: 3380, y: 350, members: [
      { id: "l8", key: "mill-flour-mimic", level: 32, x: 3380, y: 350 },
    ] },
    { id: "s7", key: "mill-flour-mimic", level: 32, x: 4260, y: 650, members: [
      { id: "l9", key: "mill-flour-mimic", level: 32, x: 4260, y: 650 },
    ] },
    { id: "s8", key: "mill-mill-fist", level: 36, x: 5170, y: 530, members: [
      { id: "l10", key: "mill-mill-fist", level: 36, x: 5240, y: 530 },
      { id: "l11", key: "mill-mill-fist", level: 36, x: 5100, y: 530 },
    ] },
    { id: "s9", key: "mill-mill-fist", level: 36, x: 5660, y: 330, members: [
      { id: "l12", key: "mill-mill-fist", level: 36, x: 5660, y: 330 },
    ] },
    { id: "s10", key: "mill-mill-fist", level: 36, x: 5880, y: 590, members: [
      { id: "l13", key: "mill-mill-fist", level: 36, x: 5880, y: 590 },
    ] },
    { id: "s11", key: "grove-amber-cleft", level: 37, x: 7200, y: 330, members: [
      { id: "l14", key: "grove-amber-cleft", level: 37, x: 7200, y: 330 },
    ] },
    { id: "s12", key: "mill-shale-gecko", level: 32, x: 640, y: 790, members: [
      { id: "l15", key: "mill-shale-gecko", level: 32, x: 640, y: 790 },
    ] },
    { id: "s13", key: "mill-shale-gecko", level: 32, x: 820, y: 1250, members: [
      { id: "l16", key: "mill-shale-gecko", level: 32, x: 820, y: 1250 },
    ] },
    { id: "s14", key: "mill-shale-gecko", level: 32, x: 940, y: 850, members: [
      { id: "l17", key: "mill-shale-gecko", level: 32, x: 940, y: 850 },
    ] },
    { id: "s15", key: "mill-shale-gecko", level: 32, x: 1240, y: 1070, members: [
      { id: "l18", key: "mill-shale-gecko", level: 32, x: 1240, y: 1070 },
    ] },
    { id: "s16", key: "mill-shale-gecko", level: 32, x: 1530, y: 1270, members: [
      { id: "l19", key: "mill-shale-gecko", level: 32, x: 1600, y: 1270 },
      { id: "l20", key: "mill-shale-gecko", level: 32, x: 1460, y: 1270 },
    ] },
    { id: "s17", key: "mill-shale-gecko", level: 32, x: 1960, y: 1420, members: [
      { id: "l21", key: "mill-shale-gecko", level: 32, x: 1960, y: 1490 },
      { id: "l22", key: "mill-shale-gecko", level: 32, x: 1960, y: 1350 },
    ] },
    { id: "s18", key: "mill-flour-mimic", level: 33, x: 2140, y: 720, members: [
      { id: "l23", key: "mill-flour-mimic", level: 33, x: 2080, y: 690 },
      { id: "l24", key: "mill-flour-mimic", level: 33, x: 2200, y: 750 },
    ] },
    { id: "s19", key: "mill-flour-mimic", level: 33, x: 2380, y: 970, members: [
      { id: "l25", key: "mill-flour-mimic", level: 33, x: 2380, y: 970 },
    ] },
    { id: "s20", key: "mill-flour-mimic", level: 32, x: 3020, y: 990, members: [
      { id: "l26", key: "mill-flour-mimic", level: 32, x: 3020, y: 990 },
    ] },
    { id: "s21", key: "mill-flour-mimic", level: 32, x: 3480, y: 990, members: [
      { id: "l27", key: "mill-flour-mimic", level: 32, x: 3480, y: 990 },
    ] },
    { id: "s22", key: "mill-flour-mimic", level: 32, x: 3980, y: 1290, members: [
      { id: "l28", key: "mill-flour-mimic", level: 32, x: 3980, y: 1290 },
    ] },
    { id: "s23", key: "mill-flour-mimic", level: 32, x: 4100, y: 1030, members: [
      { id: "l29", key: "mill-flour-mimic", level: 32, x: 4100, y: 1030 },
    ] },
    { id: "s24", key: "mill-mill-fist", level: 35, x: 4440, y: 1110, members: [
      { id: "l30", key: "mill-mill-fist", level: 35, x: 4440, y: 1110 },
    ] },
    { id: "s25", key: "mill-mill-fist", level: 36, x: 4820, y: 1270, members: [
      { id: "l31", key: "mill-mill-fist", level: 36, x: 4820, y: 1270 },
    ] },
    { id: "s26", key: "mill-mill-fist", level: 36, x: 4920, y: 870, members: [
      { id: "l32", key: "mill-mill-fist", level: 36, x: 4920, y: 870 },
    ] },
    { id: "s27", key: "mill-mill-fist", level: 36, x: 5200, y: 990, members: [
      { id: "l33", key: "mill-mill-fist", level: 36, x: 5200, y: 990 },
    ] },
    { id: "s28", key: "mill-mill-fist", level: 36, x: 5220, y: 1430, members: [
      { id: "l34", key: "mill-mill-fist", level: 36, x: 5220, y: 1430 },
    ] },
    { id: "s29", key: "mill-mill-fist", level: 36, x: 5410, y: 770, members: [
      { id: "l35", key: "mill-mill-fist", level: 36, x: 5480, y: 770 },
      { id: "l36", key: "mill-mill-fist", level: 36, x: 5340, y: 770 },
    ] },
    { id: "s30", key: "grove-timber-sawyer", level: 37, x: 5690, y: 1270, members: [
      { id: "l37", key: "grove-timber-sawyer", level: 37, x: 5760, y: 1270 },
      { id: "l38", key: "grove-timber-sawyer", level: 37, x: 5620, y: 1270 },
    ] },
    { id: "s31", key: "mill-mill-fist", level: 36, x: 5790, y: 950, members: [
      { id: "l39", key: "mill-mill-fist", level: 36, x: 5860, y: 950 },
      { id: "l40", key: "mill-mill-fist", level: 36, x: 5720, y: 950 },
    ] },
    { id: "s32", key: "grove-amber-cleft", level: 37, x: 6080, y: 1350, members: [
      { id: "l41", key: "grove-amber-cleft", level: 37, x: 6080, y: 1350 },
    ] },
    { id: "s33", key: "grove-timber-sawyer", level: 37, x: 6280, y: 1110, members: [
      { id: "l42", key: "grove-timber-sawyer", level: 37, x: 6280, y: 1110 },
    ] },
    { id: "s34", key: "grove-amber-cleft", level: 37, x: 7060, y: 1250, members: [
      { id: "l43", key: "grove-amber-cleft", level: 37, x: 7060, y: 1250 },
    ] },
    { id: "s35", key: "mill-shale-gecko", level: 32, x: 660, y: 1550, members: [
      { id: "l44", key: "mill-shale-gecko", level: 32, x: 660, y: 1550 },
    ] },
    { id: "s36", key: "mill-shale-gecko", level: 32, x: 1140, y: 2030, members: [
      { id: "l45", key: "mill-shale-gecko", level: 32, x: 1140, y: 2030 },
    ] },
    { id: "s37", key: "mill-shale-gecko", level: 32, x: 1420, y: 1790, members: [
      { id: "l46", key: "mill-shale-gecko", level: 32, x: 1420, y: 1790 },
    ] },
    { id: "s38", key: "mill-shale-gecko", level: 33, x: 1600, y: 2070, members: [
      { id: "l47", key: "mill-shale-gecko", level: 33, x: 1600, y: 2070 },
    ] },
    { id: "s39", key: "mill-mill-fist", level: 35, x: 3940, y: 1790, members: [
      { id: "l48", key: "mill-mill-fist", level: 35, x: 3940, y: 1790 },
    ] },
    { id: "s40", key: "mill-mill-fist", level: 35, x: 3940, y: 2090, members: [
      { id: "l49", key: "mill-mill-fist", level: 35, x: 3940, y: 2090 },
    ] },
    { id: "s41", key: "mill-mill-fist", level: 35, x: 4340, y: 1550, members: [
      { id: "l50", key: "mill-mill-fist", level: 35, x: 4340, y: 1550 },
    ] },
    { id: "s42", key: "mill-mill-fist", level: 35, x: 4440, y: 1830, members: [
      { id: "l51", key: "mill-mill-fist", level: 35, x: 4440, y: 1830 },
    ] },
    { id: "s43", key: "grove-timber-sawyer", level: 37, x: 5340, y: 1950, members: [
      { id: "l52", key: "grove-timber-sawyer", level: 37, x: 5340, y: 1950 },
    ] },
    { id: "s44", key: "grove-amber-cleft", level: 37, x: 5620, y: 2090, members: [
      { id: "l53", key: "grove-amber-cleft", level: 37, x: 5620, y: 2090 },
    ] },
    { id: "s45", key: "grove-timber-sawyer", level: 37, x: 5990, y: 2110, members: [
      { id: "l54", key: "grove-timber-sawyer", level: 37, x: 6060, y: 2110 },
      { id: "l55", key: "grove-timber-sawyer", level: 37, x: 5920, y: 2110 },
    ] },
    { id: "s46", key: "grove-amber-cleft", level: 37, x: 6340, y: 1610, members: [
      { id: "l56", key: "grove-amber-cleft", level: 37, x: 6340, y: 1610 },
    ] },
    { id: "s47", key: "grove-amber-cleft", level: 37, x: 6520, y: 1870, members: [
      { id: "l57", key: "grove-amber-cleft", level: 37, x: 6520, y: 1870 },
    ] },
    { id: "s48", key: "grove-timber-sawyer", level: 37, x: 6640, y: 2130, members: [
      { id: "l58", key: "grove-timber-sawyer", level: 37, x: 6640, y: 2130 },
    ] },
    { id: "s49", key: "grove-amber-cleft", level: 37, x: 7180, y: 1570, members: [
      { id: "l59", key: "grove-amber-cleft", level: 37, x: 7180, y: 1570 },
    ] },
    { id: "s50", key: "mill-shale-gecko", level: 32, x: 620, y: 2310, members: [
      { id: "l60", key: "mill-shale-gecko", level: 32, x: 620, y: 2310 },
    ] },
    { id: "s51", key: "mill-shale-gecko", level: 32, x: 900, y: 2610, members: [
      { id: "l61", key: "mill-shale-gecko", level: 32, x: 900, y: 2610 },
    ] },
    { id: "s52", key: "mill-shale-gecko", level: 33, x: 1220, y: 2370, members: [
      { id: "l62", key: "mill-shale-gecko", level: 33, x: 1220, y: 2370 },
    ] },
    { id: "s53", key: "mill-shale-gecko", level: 33, x: 1810, y: 2370, members: [
      { id: "l63", key: "mill-shale-gecko", level: 33, x: 1840, y: 2430 },
      { id: "l64", key: "mill-shale-gecko", level: 33, x: 1780, y: 2310 },
    ] },
    { id: "s54", key: "mill-samara-scorpion", level: 34, x: 2440, y: 2870, members: [
      { id: "l65", key: "mill-samara-scorpion", level: 34, x: 2440, y: 2870 },
    ] },
    { id: "s55", key: "mill-samara-scorpion", level: 34, x: 2780, y: 2730, members: [
      { id: "l66", key: "mill-samara-scorpion", level: 34, x: 2780, y: 2730 },
    ] },
    { id: "s56", key: "mill-samara-scorpion", level: 34, x: 3420, y: 2810, members: [
      { id: "l67", key: "mill-samara-scorpion", level: 34, x: 3420, y: 2810 },
    ] },
    { id: "s57", key: "mill-flour-mimic", level: 32, x: 3480, y: 2490, members: [
      { id: "l68", key: "mill-flour-mimic", level: 32, x: 3480, y: 2490 },
    ] },
    { id: "s58", key: "mill-flour-mimic", level: 32, x: 3550, y: 2170, members: [
      { id: "l69", key: "mill-flour-mimic", level: 32, x: 3620, y: 2170 },
      { id: "l70", key: "mill-flour-mimic", level: 32, x: 3480, y: 2170 },
    ] },
    { id: "s59", key: "mill-flour-mimic", level: 32, x: 3800, y: 2590, members: [
      { id: "l71", key: "mill-flour-mimic", level: 32, x: 3800, y: 2590 },
    ] },
    { id: "s60", key: "mill-mill-fist", level: 35, x: 4140, y: 2380, members: [
      { id: "l72", key: "mill-mill-fist", level: 35, x: 4140, y: 2450 },
      { id: "l73", key: "mill-mill-fist", level: 35, x: 4140, y: 2310 },
    ] },
    { id: "s61", key: "grove-amber-cleft", level: 37, x: 4180, y: 2790, members: [
      { id: "l74", key: "grove-amber-cleft", level: 37, x: 4180, y: 2790 },
    ] },
    { id: "s62", key: "mill-mill-fist", level: 35, x: 4360, y: 2190, members: [
      { id: "l75", key: "mill-mill-fist", level: 35, x: 4360, y: 2190 },
    ] },
    { id: "s63", key: "grove-amber-cleft", level: 37, x: 4780, y: 2270, members: [
      { id: "l76", key: "grove-amber-cleft", level: 37, x: 4780, y: 2270 },
    ] },
    { id: "s64", key: "grove-timber-sawyer", level: 37, x: 5150, y: 2210, members: [
      { id: "l77", key: "grove-timber-sawyer", level: 37, x: 5080, y: 2210 },
      { id: "l78", key: "grove-timber-sawyer", level: 37, x: 5220, y: 2210 },
    ] },
    { id: "s65", key: "grove-timber-sawyer", level: 37, x: 5220, y: 2620, members: [
      { id: "l79", key: "grove-timber-sawyer", level: 37, x: 5220, y: 2690 },
      { id: "l80", key: "grove-timber-sawyer", level: 37, x: 5220, y: 2550 },
    ] },
    { id: "s66", key: "grove-timber-sawyer", level: 37, x: 5460, y: 2350, members: [
      { id: "l81", key: "grove-timber-sawyer", level: 37, x: 5460, y: 2350 },
    ] },
    { id: "s67", key: "grove-amber-cleft", level: 37, x: 5780, y: 2710, members: [
      { id: "l82", key: "grove-amber-cleft", level: 37, x: 5780, y: 2710 },
    ] },
    { id: "s68", key: "grove-timber-sawyer", level: 37, x: 5940, y: 2430, members: [
      { id: "l83", key: "grove-timber-sawyer", level: 37, x: 5940, y: 2430 },
    ] },
    { id: "s69", key: "mill-samara-scorpion", level: 34, x: 1100, y: 3020, members: [
      { id: "l84", key: "mill-samara-scorpion", level: 34, x: 1100, y: 3090 },
      { id: "l85", key: "mill-samara-scorpion", level: 34, x: 1100, y: 2950 },
    ] },
    { id: "s70", key: "mill-samara-scorpion", level: 34, x: 1450, y: 3230, members: [
      { id: "l86", key: "mill-samara-scorpion", level: 34, x: 1520, y: 3230 },
      { id: "l87", key: "mill-samara-scorpion", level: 34, x: 1380, y: 3230 },
    ] },
    { id: "s71", key: "mill-samara-scorpion", level: 34, x: 2760, y: 3490, members: [
      { id: "l88", key: "mill-samara-scorpion", level: 34, x: 2760, y: 3490 },
    ] },
    { id: "s72", key: "mill-samara-scorpion", level: 34, x: 2850, y: 3150, members: [
      { id: "l89", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3150 },
      { id: "l90", key: "mill-samara-scorpion", level: 34, x: 2920, y: 3150 },
    ] },
    { id: "s73", key: "mill-samara-scorpion", level: 34, x: 3160, y: 2950, members: [
      { id: "l91", key: "mill-samara-scorpion", level: 34, x: 3160, y: 2950 },
    ] },
    { id: "s74", key: "mill-samara-scorpion", level: 34, x: 3320, y: 3570, members: [
      { id: "l92", key: "mill-samara-scorpion", level: 34, x: 3320, y: 3570 },
    ] },
    { id: "s75", key: "mill-samara-scorpion", level: 34, x: 3960, y: 3010, members: [
      { id: "l93", key: "mill-samara-scorpion", level: 34, x: 3960, y: 3010 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 37, x: 3960, y: 3490, members: [
      { id: "l94", key: "grove-timber-sawyer", level: 37, x: 3960, y: 3490 },
    ] },
    { id: "s77", key: "grove-timber-sawyer", level: 37, x: 4200, y: 3290, members: [
      { id: "l95", key: "grove-timber-sawyer", level: 37, x: 4200, y: 3290 },
    ] },
    { id: "s78", key: "grove-timber-sawyer", level: 37, x: 4550, y: 3230, members: [
      { id: "l96", key: "grove-timber-sawyer", level: 37, x: 4620, y: 3230 },
      { id: "l97", key: "grove-timber-sawyer", level: 37, x: 4480, y: 3230 },
    ] },
    { id: "s79", key: "grove-timber-sawyer", level: 37, x: 5100, y: 3090, members: [
      { id: "l98", key: "grove-timber-sawyer", level: 37, x: 5100, y: 3090 },
    ] },
    { id: "s80", key: "grove-amber-cleft", level: 37, x: 6180, y: 3350, members: [
      { id: "l99", key: "grove-amber-cleft", level: 37, x: 6180, y: 3350 },
    ] },
    { id: "s81", key: "grove-amber-cleft", level: 37, x: 6670, y: 3230, members: [
      { id: "l100", key: "grove-amber-cleft", level: 37, x: 6640, y: 3290 },
      { id: "l101", key: "grove-amber-cleft", level: 37, x: 6700, y: 3170 },
    ] },
    { id: "s82", key: "grove-timber-sawyer", level: 37, x: 6780, y: 3050, members: [
      { id: "l102", key: "grove-timber-sawyer", level: 37, x: 6780, y: 3050 },
    ] },
    { id: "s83", key: "mill-samara-scorpion", level: 34, x: 380, y: 3830, members: [
      { id: "l103", key: "mill-samara-scorpion", level: 34, x: 380, y: 3830 },
    ] },
    { id: "s84", key: "mill-samara-scorpion", level: 34, x: 3050, y: 3850, members: [
      { id: "l104", key: "mill-samara-scorpion", level: 34, x: 3120, y: 3850 },
      { id: "l105", key: "mill-samara-scorpion", level: 34, x: 2980, y: 3850 },
    ] },
    { id: "s85", key: "mill-samara-scorpion", level: 34, x: 3500, y: 3850, members: [
      { id: "l106", key: "mill-samara-scorpion", level: 34, x: 3500, y: 3850 },
    ] },
    { id: "s86", key: "grove-amber-cleft", level: 37, x: 3900, y: 3790, members: [
      { id: "l107", key: "grove-amber-cleft", level: 37, x: 3900, y: 3790 },
    ] },
    { id: "s87", key: "grove-amber-cleft", level: 37, x: 4240, y: 3850, members: [
      { id: "l108", key: "grove-amber-cleft", level: 37, x: 4240, y: 3850 },
    ] },
    { id: "s88", key: "grove-amber-cleft", level: 37, x: 6080, y: 3710, members: [
      { id: "l109", key: "grove-amber-cleft", level: 37, x: 6080, y: 3710 },
    ] },
  ],
  // moon-mirror-01: 109 ตัว (เดี่ยว 67 · คู่ 21) · รวมกับฝูง 86 = 195
  "moon-mirror-01": [
    { id: "s1", key: "longwing-hornet", level: 12, x: 940, y: 440, members: [
      { id: "l1", key: "longwing-hornet", level: 12, x: 940, y: 440 },
    ] },
    { id: "s2", key: "longwing-hornet", level: 12, x: 3900, y: 440, members: [
      { id: "l2", key: "longwing-hornet", level: 12, x: 3900, y: 440 },
    ] },
    { id: "s3", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 460, members: [
      { id: "l3", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 460 },
    ] },
    { id: "s4", key: "stairs-ringtail-civet", level: 16, x: 6900, y: 400, members: [
      { id: "l4", key: "stairs-ringtail-civet", level: 16, x: 6900, y: 400 },
    ] },
    { id: "s5", key: "stairs-ringtail-civet", level: 16, x: 7040, y: 660, members: [
      { id: "l5", key: "stairs-ringtail-civet", level: 16, x: 7040, y: 660 },
    ] },
    { id: "s6", key: "stairs-ringtail-civet", level: 16, x: 7240, y: 400, members: [
      { id: "l6", key: "stairs-ringtail-civet", level: 16, x: 7240, y: 400 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 12, x: 2620, y: 780, members: [
      { id: "l7", key: "longwing-hornet", level: 12, x: 2620, y: 780 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 12, x: 3580, y: 1020, members: [
      { id: "l8", key: "longwing-hornet", level: 12, x: 3580, y: 1020 },
    ] },
    { id: "s9", key: "longwing-hornet", level: 12, x: 3840, y: 760, members: [
      { id: "l9", key: "longwing-hornet", level: 12, x: 3840, y: 760 },
    ] },
    { id: "s10", key: "longwing-hornet", level: 12, x: 3920, y: 1180, members: [
      { id: "l10", key: "longwing-hornet", level: 12, x: 3920, y: 1180 },
    ] },
    { id: "s11", key: "longwing-hornet", level: 12, x: 4260, y: 1260, members: [
      { id: "l11", key: "longwing-hornet", level: 12, x: 4260, y: 1260 },
    ] },
    { id: "s12", key: "longwing-hornet", level: 12, x: 4420, y: 960, members: [
      { id: "l12", key: "longwing-hornet", level: 12, x: 4420, y: 960 },
    ] },
    { id: "s13", key: "log-grub", level: 14, x: 4880, y: 960, members: [
      { id: "l13", key: "log-grub", level: 14, x: 4880, y: 960 },
    ] },
    { id: "s14", key: "longwing-hornet", level: 12, x: 4980, y: 1150, members: [
      { id: "l14", key: "longwing-hornet", level: 12, x: 4980, y: 1220 },
      { id: "l15", key: "longwing-hornet", level: 12, x: 4980, y: 1080 },
    ] },
    { id: "s15", key: "log-grub", level: 14, x: 5220, y: 780, members: [
      { id: "l16", key: "log-grub", level: 14, x: 5220, y: 780 },
    ] },
    { id: "s16", key: "log-grub", level: 14, x: 5260, y: 1220, members: [
      { id: "l17", key: "log-grub", level: 14, x: 5260, y: 1220 },
    ] },
    { id: "s17", key: "log-grub", level: 14, x: 5430, y: 1380, members: [
      { id: "l18", key: "log-grub", level: 14, x: 5400, y: 1440 },
      { id: "l19", key: "log-grub", level: 14, x: 5460, y: 1320 },
    ] },
    { id: "s18", key: "longwing-hornet", level: 12, x: 5620, y: 1220, members: [
      { id: "l20", key: "longwing-hornet", level: 12, x: 5620, y: 1220 },
    ] },
    { id: "s19", key: "stairs-ringtail-civet", level: 16, x: 6040, y: 1240, members: [
      { id: "l21", key: "stairs-ringtail-civet", level: 16, x: 6040, y: 1240 },
    ] },
    { id: "s20", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 840, members: [
      { id: "l22", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 840 },
    ] },
    { id: "s21", key: "stairs-ringtail-civet", level: 16, x: 6410, y: 1160, members: [
      { id: "l23", key: "stairs-ringtail-civet", level: 16, x: 6480, y: 1160 },
      { id: "l24", key: "stairs-ringtail-civet", level: 16, x: 6340, y: 1160 },
    ] },
    { id: "s22", key: "stairs-ringtail-civet", level: 16, x: 6750, y: 1400, members: [
      { id: "l25", key: "stairs-ringtail-civet", level: 16, x: 6820, y: 1400 },
      { id: "l26", key: "stairs-ringtail-civet", level: 16, x: 6680, y: 1400 },
    ] },
    { id: "s23", key: "stairs-ringtail-civet", level: 16, x: 6800, y: 840, members: [
      { id: "l27", key: "stairs-ringtail-civet", level: 16, x: 6800, y: 840 },
    ] },
    { id: "s24", key: "stairs-ringtail-civet", level: 16, x: 7280, y: 740, members: [
      { id: "l28", key: "stairs-ringtail-civet", level: 16, x: 7280, y: 740 },
    ] },
    { id: "s25", key: "bank-finskip", level: 13, x: 3320, y: 1880, members: [
      { id: "l29", key: "bank-finskip", level: 13, x: 3320, y: 1880 },
    ] },
    { id: "s26", key: "bank-finskip", level: 13, x: 3430, y: 2080, members: [
      { id: "l30", key: "bank-finskip", level: 13, x: 3500, y: 2080 },
      { id: "l31", key: "bank-finskip", level: 13, x: 3360, y: 2080 },
    ] },
    { id: "s27", key: "longwing-hornet", level: 12, x: 4080, y: 1610, members: [
      { id: "l32", key: "longwing-hornet", level: 12, x: 4080, y: 1680 },
      { id: "l33", key: "longwing-hornet", level: 12, x: 4080, y: 1540 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 4170, y: 1920, members: [
      { id: "l34", key: "log-grub", level: 14, x: 4200, y: 1980 },
      { id: "l35", key: "log-grub", level: 14, x: 4140, y: 1860 },
    ] },
    { id: "s29", key: "log-grub", level: 14, x: 4900, y: 1840, members: [
      { id: "l36", key: "log-grub", level: 14, x: 4900, y: 1840 },
    ] },
    { id: "s30", key: "log-grub", level: 14, x: 5280, y: 1720, members: [
      { id: "l37", key: "log-grub", level: 14, x: 5280, y: 1720 },
    ] },
    { id: "s31", key: "maple-fang", level: 15, x: 5540, y: 1980, members: [
      { id: "l38", key: "maple-fang", level: 15, x: 5540, y: 1980 },
    ] },
    { id: "s32", key: "maple-fang", level: 15, x: 6190, y: 1960, members: [
      { id: "l39", key: "maple-fang", level: 15, x: 6260, y: 1960 },
      { id: "l40", key: "maple-fang", level: 15, x: 6120, y: 1960 },
    ] },
    { id: "s33", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 1540, members: [
      { id: "l41", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 1540 },
    ] },
    { id: "s34", key: "stairs-ringtail-civet", level: 16, x: 6500, y: 1680, members: [
      { id: "l42", key: "stairs-ringtail-civet", level: 16, x: 6500, y: 1680 },
    ] },
    { id: "s35", key: "stairs-ringtail-civet", level: 16, x: 6760, y: 1740, members: [
      { id: "l43", key: "stairs-ringtail-civet", level: 16, x: 6760, y: 1740 },
    ] },
    { id: "s36", key: "maple-fang", level: 16, x: 6960, y: 1860, members: [
      { id: "l44", key: "maple-fang", level: 16, x: 6960, y: 1860 },
    ] },
    { id: "s37", key: "maple-fang", level: 16, x: 7100, y: 1560, members: [
      { id: "l45", key: "maple-fang", level: 16, x: 7100, y: 1560 },
    ] },
    { id: "s38", key: "maple-fang", level: 16, x: 7200, y: 1900, members: [
      { id: "l46", key: "maple-fang", level: 16, x: 7200, y: 1900 },
    ] },
    { id: "s39", key: "bank-finskip", level: 14, x: 1880, y: 2270, members: [
      { id: "l47", key: "bank-finskip", level: 14, x: 1880, y: 2340 },
      { id: "l48", key: "bank-finskip", level: 14, x: 1880, y: 2200 },
    ] },
    { id: "s40", key: "bank-finskip", level: 13, x: 2120, y: 2400, members: [
      { id: "l49", key: "bank-finskip", level: 13, x: 2120, y: 2400 },
    ] },
    { id: "s41", key: "bank-finskip", level: 13, x: 2400, y: 2310, members: [
      { id: "l50", key: "bank-finskip", level: 13, x: 2400, y: 2380 },
      { id: "l51", key: "bank-finskip", level: 13, x: 2400, y: 2240 },
    ] },
    { id: "s42", key: "bank-finskip", level: 13, x: 2630, y: 2400, members: [
      { id: "l52", key: "bank-finskip", level: 13, x: 2700, y: 2400 },
      { id: "l53", key: "bank-finskip", level: 13, x: 2560, y: 2400 },
    ] },
    { id: "s43", key: "bank-finskip", level: 13, x: 2970, y: 2200, members: [
      { id: "l54", key: "bank-finskip", level: 13, x: 2900, y: 2200 },
      { id: "l55", key: "bank-finskip", level: 13, x: 3040, y: 2200 },
    ] },
    { id: "s44", key: "bank-finskip", level: 13, x: 3260, y: 2360, members: [
      { id: "l56", key: "bank-finskip", level: 13, x: 3260, y: 2360 },
    ] },
    { id: "s45", key: "bank-finskip", level: 13, x: 3260, y: 2760, members: [
      { id: "l57", key: "bank-finskip", level: 13, x: 3260, y: 2760 },
    ] },
    { id: "s46", key: "bank-finskip", level: 13, x: 3520, y: 2490, members: [
      { id: "l58", key: "bank-finskip", level: 13, x: 3520, y: 2560 },
      { id: "l59", key: "bank-finskip", level: 13, x: 3520, y: 2420 },
    ] },
    { id: "s47", key: "bank-finskip", level: 13, x: 3900, y: 2680, members: [
      { id: "l60", key: "bank-finskip", level: 13, x: 3900, y: 2680 },
    ] },
    { id: "s48", key: "log-grub", level: 14, x: 4940, y: 2640, members: [
      { id: "l61", key: "log-grub", level: 14, x: 4940, y: 2640 },
    ] },
    { id: "s49", key: "log-grub", level: 14, x: 5110, y: 2180, members: [
      { id: "l62", key: "log-grub", level: 14, x: 5180, y: 2180 },
      { id: "l63", key: "log-grub", level: 14, x: 5040, y: 2180 },
    ] },
    { id: "s50", key: "log-grub", level: 14, x: 5260, y: 2540, members: [
      { id: "l64", key: "log-grub", level: 14, x: 5260, y: 2540 },
    ] },
    { id: "s51", key: "log-grub", level: 14, x: 5480, y: 2300, members: [
      { id: "l65", key: "log-grub", level: 14, x: 5480, y: 2300 },
    ] },
    { id: "s52", key: "maple-fang", level: 16, x: 5600, y: 2690, members: [
      { id: "l66", key: "maple-fang", level: 16, x: 5600, y: 2760 },
      { id: "l67", key: "maple-fang", level: 16, x: 5600, y: 2620 },
    ] },
    { id: "s53", key: "maple-fang", level: 15, x: 5700, y: 2180, members: [
      { id: "l68", key: "maple-fang", level: 15, x: 5700, y: 2180 },
    ] },
    { id: "s54", key: "maple-fang", level: 15, x: 5700, y: 2460, members: [
      { id: "l69", key: "maple-fang", level: 15, x: 5700, y: 2460 },
    ] },
    { id: "s55", key: "maple-fang", level: 15, x: 5960, y: 2660, members: [
      { id: "l70", key: "maple-fang", level: 15, x: 5960, y: 2660 },
    ] },
    { id: "s56", key: "maple-fang", level: 15, x: 5980, y: 2300, members: [
      { id: "l71", key: "maple-fang", level: 15, x: 5980, y: 2300 },
    ] },
    { id: "s57", key: "maple-fang", level: 16, x: 7240, y: 2660, members: [
      { id: "l72", key: "maple-fang", level: 16, x: 7240, y: 2660 },
    ] },
    { id: "s58", key: "bank-finskip", level: 14, x: 760, y: 3440, members: [
      { id: "l73", key: "bank-finskip", level: 14, x: 760, y: 3440 },
    ] },
    { id: "s59", key: "bank-finskip", level: 14, x: 1040, y: 3400, members: [
      { id: "l74", key: "bank-finskip", level: 14, x: 1040, y: 3400 },
    ] },
    { id: "s60", key: "bank-finskip", level: 14, x: 2040, y: 3540, members: [
      { id: "l75", key: "bank-finskip", level: 14, x: 2040, y: 3540 },
    ] },
    { id: "s61", key: "bank-finskip", level: 14, x: 3560, y: 3570, members: [
      { id: "l76", key: "bank-finskip", level: 14, x: 3560, y: 3500 },
      { id: "l77", key: "bank-finskip", level: 14, x: 3560, y: 3640 },
    ] },
    { id: "s62", key: "bank-finskip", level: 14, x: 3580, y: 2880, members: [
      { id: "l78", key: "bank-finskip", level: 14, x: 3580, y: 2880 },
    ] },
    { id: "s63", key: "bank-finskip", level: 14, x: 4120, y: 2940, members: [
      { id: "l79", key: "bank-finskip", level: 14, x: 4120, y: 2940 },
    ] },
    { id: "s64", key: "slate-pangolin", level: 16, x: 4540, y: 3470, members: [
      { id: "l80", key: "slate-pangolin", level: 16, x: 4540, y: 3540 },
      { id: "l81", key: "slate-pangolin", level: 16, x: 4540, y: 3400 },
    ] },
    { id: "s65", key: "log-grub", level: 14, x: 4780, y: 3220, members: [
      { id: "l82", key: "log-grub", level: 14, x: 4780, y: 3220 },
    ] },
    { id: "s66", key: "log-grub", level: 14, x: 4800, y: 2880, members: [
      { id: "l83", key: "log-grub", level: 14, x: 4800, y: 2880 },
    ] },
    { id: "s67", key: "slate-pangolin", level: 16, x: 4980, y: 3460, members: [
      { id: "l84", key: "slate-pangolin", level: 16, x: 4980, y: 3460 },
    ] },
    { id: "s68", key: "slate-pangolin", level: 15, x: 5660, y: 3180, members: [
      { id: "l85", key: "slate-pangolin", level: 15, x: 5660, y: 3180 },
    ] },
    { id: "s69", key: "slate-pangolin", level: 15, x: 5880, y: 2920, members: [
      { id: "l86", key: "slate-pangolin", level: 15, x: 5880, y: 2920 },
    ] },
    { id: "s70", key: "slate-pangolin", level: 16, x: 6810, y: 3320, members: [
      { id: "l87", key: "slate-pangolin", level: 16, x: 6740, y: 3320 },
      { id: "l88", key: "slate-pangolin", level: 16, x: 6880, y: 3320 },
    ] },
    { id: "s71", key: "maple-fang", level: 16, x: 6970, y: 2960, members: [
      { id: "l89", key: "maple-fang", level: 16, x: 6940, y: 2900 },
      { id: "l90", key: "maple-fang", level: 16, x: 7000, y: 3020 },
    ] },
    { id: "s72", key: "slate-pangolin", level: 16, x: 7180, y: 3420, members: [
      { id: "l91", key: "slate-pangolin", level: 16, x: 7180, y: 3420 },
    ] },
    { id: "s73", key: "maple-fang", level: 16, x: 7220, y: 3060, members: [
      { id: "l92", key: "maple-fang", level: 16, x: 7220, y: 3060 },
    ] },
    { id: "s74", key: "bank-finskip", level: 14, x: 440, y: 3660, members: [
      { id: "l93", key: "bank-finskip", level: 14, x: 440, y: 3660 },
    ] },
    { id: "s75", key: "bank-finskip", level: 14, x: 1260, y: 3880, members: [
      { id: "l94", key: "bank-finskip", level: 14, x: 1260, y: 3880 },
    ] },
    { id: "s76", key: "bank-finskip", level: 14, x: 2060, y: 3920, members: [
      { id: "l95", key: "bank-finskip", level: 14, x: 2060, y: 3920 },
    ] },
    { id: "s77", key: "bank-finskip", level: 14, x: 2420, y: 3680, members: [
      { id: "l96", key: "bank-finskip", level: 14, x: 2420, y: 3680 },
    ] },
    { id: "s78", key: "bank-finskip", level: 14, x: 2700, y: 3900, members: [
      { id: "l97", key: "bank-finskip", level: 14, x: 2700, y: 3900 },
    ] },
    { id: "s79", key: "bank-finskip", level: 14, x: 3620, y: 3920, members: [
      { id: "l98", key: "bank-finskip", level: 14, x: 3620, y: 3920 },
    ] },
    { id: "s80", key: "bank-finskip", level: 14, x: 3780, y: 3790, members: [
      { id: "l99", key: "bank-finskip", level: 14, x: 3780, y: 3720 },
      { id: "l100", key: "bank-finskip", level: 14, x: 3780, y: 3860 },
    ] },
    { id: "s81", key: "bank-finskip", level: 14, x: 3960, y: 3900, members: [
      { id: "l101", key: "bank-finskip", level: 14, x: 3960, y: 3900 },
    ] },
    { id: "s82", key: "slate-pangolin", level: 16, x: 5200, y: 3850, members: [
      { id: "l102", key: "slate-pangolin", level: 16, x: 5200, y: 3920 },
      { id: "l103", key: "slate-pangolin", level: 16, x: 5200, y: 3780 },
    ] },
    { id: "s83", key: "slate-pangolin", level: 16, x: 5480, y: 3700, members: [
      { id: "l104", key: "slate-pangolin", level: 16, x: 5480, y: 3700 },
    ] },
    { id: "s84", key: "slate-pangolin", level: 16, x: 5800, y: 3900, members: [
      { id: "l105", key: "slate-pangolin", level: 16, x: 5800, y: 3900 },
    ] },
    { id: "s85", key: "slate-pangolin", level: 16, x: 6180, y: 3900, members: [
      { id: "l106", key: "slate-pangolin", level: 16, x: 6180, y: 3900 },
    ] },
    { id: "s86", key: "slate-pangolin", level: 16, x: 6480, y: 3920, members: [
      { id: "l107", key: "slate-pangolin", level: 16, x: 6480, y: 3920 },
    ] },
    { id: "s87", key: "slate-pangolin", level: 16, x: 6740, y: 3800, members: [
      { id: "l108", key: "slate-pangolin", level: 16, x: 6740, y: 3800 },
    ] },
    { id: "s88", key: "slate-pangolin", level: 16, x: 6920, y: 3600, members: [
      { id: "l109", key: "slate-pangolin", level: 16, x: 6920, y: 3600 },
    ] },
  ],
  // plum-ridge-01: 123 ตัว (เดี่ยว 77 · คู่ 23) · รวมกับฝูง 97 = 220
  "plum-ridge-01": [
    { id: "s1", key: "stairs-hidden-pear", level: 16, x: 540, y: 500, members: [
      { id: "l1", key: "stairs-hidden-pear", level: 16, x: 540, y: 500 },
    ] },
    { id: "s2", key: "stairs-hidden-pear", level: 16, x: 1840, y: 520, members: [
      { id: "l2", key: "stairs-hidden-pear", level: 16, x: 1840, y: 520 },
    ] },
    { id: "s3", key: "stairs-hidden-pear", level: 16, x: 2080, y: 690, members: [
      { id: "l3", key: "stairs-hidden-pear", level: 16, x: 2080, y: 760 },
      { id: "l4", key: "stairs-hidden-pear", level: 16, x: 2080, y: 620 },
    ] },
    { id: "s4", key: "stairs-hidden-pear", level: 16, x: 2380, y: 520, members: [
      { id: "l5", key: "stairs-hidden-pear", level: 16, x: 2380, y: 520 },
    ] },
    { id: "s5", key: "stairs-hidden-pear", level: 16, x: 2660, y: 600, members: [
      { id: "l6", key: "stairs-hidden-pear", level: 16, x: 2660, y: 600 },
    ] },
    { id: "s6", key: "log-grub", level: 14, x: 2900, y: 480, members: [
      { id: "l7", key: "log-grub", level: 14, x: 2900, y: 480 },
    ] },
    { id: "s7", key: "log-grub", level: 14, x: 3340, y: 480, members: [
      { id: "l8", key: "log-grub", level: 14, x: 3340, y: 480 },
    ] },
    { id: "s8", key: "rookie-goblin", level: 12, x: 3570, y: 560, members: [
      { id: "l9", key: "rookie-goblin", level: 12, x: 3640, y: 560 },
      { id: "l10", key: "rookie-goblin", level: 12, x: 3500, y: 560 },
    ] },
    { id: "s9", key: "rookie-goblin", level: 12, x: 4540, y: 500, members: [
      { id: "l11", key: "rookie-goblin", level: 12, x: 4540, y: 500 },
    ] },
    { id: "s10", key: "rookie-goblin", level: 12, x: 4780, y: 660, members: [
      { id: "l12", key: "rookie-goblin", level: 12, x: 4780, y: 660 },
    ] },
    { id: "s11", key: "rookie-goblin", level: 12, x: 5020, y: 500, members: [
      { id: "l13", key: "rookie-goblin", level: 12, x: 5020, y: 500 },
    ] },
    { id: "s12", key: "rookie-goblin", level: 12, x: 5380, y: 480, members: [
      { id: "l14", key: "rookie-goblin", level: 12, x: 5380, y: 480 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 5900, y: 540, members: [
      { id: "l15", key: "rookie-goblin", level: 12, x: 5900, y: 540 },
    ] },
    { id: "s14", key: "rookie-goblin", level: 12, x: 6300, y: 680, members: [
      { id: "l16", key: "rookie-goblin", level: 12, x: 6300, y: 680 },
    ] },
    { id: "s15", key: "thorn-chestnut", level: 12, x: 7420, y: 580, members: [
      { id: "l17", key: "thorn-chestnut", level: 12, x: 7420, y: 580 },
    ] },
    { id: "s16", key: "stairs-hidden-pear", level: 16, x: 460, y: 1200, members: [
      { id: "l18", key: "stairs-hidden-pear", level: 16, x: 460, y: 1200 },
    ] },
    { id: "s17", key: "stairs-hidden-pear", level: 16, x: 1300, y: 1140, members: [
      { id: "l19", key: "stairs-hidden-pear", level: 16, x: 1300, y: 1140 },
    ] },
    { id: "s18", key: "stairs-hidden-pear", level: 16, x: 2930, y: 1180, members: [
      { id: "l20", key: "stairs-hidden-pear", level: 16, x: 2860, y: 1180 },
      { id: "l21", key: "stairs-hidden-pear", level: 16, x: 3000, y: 1180 },
    ] },
    { id: "s19", key: "log-grub", level: 14, x: 3020, y: 880, members: [
      { id: "l22", key: "log-grub", level: 14, x: 3020, y: 880 },
    ] },
    { id: "s20", key: "log-grub", level: 14, x: 3340, y: 1290, members: [
      { id: "l23", key: "log-grub", level: 14, x: 3340, y: 1360 },
      { id: "l24", key: "log-grub", level: 14, x: 3340, y: 1220 },
    ] },
    { id: "s21", key: "log-grub", level: 14, x: 3500, y: 1040, members: [
      { id: "l25", key: "log-grub", level: 14, x: 3500, y: 1040 },
    ] },
    { id: "s22", key: "rookie-goblin", level: 12, x: 3700, y: 860, members: [
      { id: "l26", key: "rookie-goblin", level: 12, x: 3700, y: 860 },
    ] },
    { id: "s23", key: "rookie-goblin", level: 12, x: 4600, y: 900, members: [
      { id: "l27", key: "rookie-goblin", level: 12, x: 4600, y: 900 },
    ] },
    { id: "s24", key: "rookie-goblin", level: 12, x: 5720, y: 1320, members: [
      { id: "l28", key: "rookie-goblin", level: 12, x: 5720, y: 1320 },
    ] },
    { id: "s25", key: "rookie-goblin", level: 12, x: 6020, y: 820, members: [
      { id: "l29", key: "rookie-goblin", level: 12, x: 6020, y: 820 },
    ] },
    { id: "s26", key: "thorn-chestnut", level: 12, x: 6580, y: 1230, members: [
      { id: "l30", key: "thorn-chestnut", level: 12, x: 6580, y: 1300 },
      { id: "l31", key: "thorn-chestnut", level: 12, x: 6580, y: 1160 },
    ] },
    { id: "s27", key: "thorn-chestnut", level: 12, x: 6980, y: 1140, members: [
      { id: "l32", key: "thorn-chestnut", level: 12, x: 6980, y: 1140 },
    ] },
    { id: "s28", key: "thorn-chestnut", level: 12, x: 7180, y: 860, members: [
      { id: "l33", key: "thorn-chestnut", level: 12, x: 7180, y: 860 },
    ] },
    { id: "s29", key: "thorn-chestnut", level: 12, x: 7400, y: 1060, members: [
      { id: "l34", key: "thorn-chestnut", level: 12, x: 7400, y: 1060 },
    ] },
    { id: "s30", key: "stairs-hidden-pear", level: 16, x: 460, y: 1600, members: [
      { id: "l35", key: "stairs-hidden-pear", level: 16, x: 460, y: 1600 },
    ] },
    { id: "s31", key: "maple-fang", level: 16, x: 670, y: 1770, members: [
      { id: "l36", key: "maple-fang", level: 16, x: 680, y: 1820 },
      { id: "l37", key: "maple-fang", level: 16, x: 660, y: 1720 },
    ] },
    { id: "s32", key: "stairs-hidden-pear", level: 16, x: 1240, y: 1860, members: [
      { id: "l38", key: "stairs-hidden-pear", level: 16, x: 1240, y: 1860 },
    ] },
    { id: "s33", key: "stairs-hidden-pear", level: 16, x: 1460, y: 1520, members: [
      { id: "l39", key: "stairs-hidden-pear", level: 16, x: 1460, y: 1520 },
    ] },
    { id: "s34", key: "log-grub", level: 14, x: 3740, y: 1440, members: [
      { id: "l40", key: "log-grub", level: 14, x: 3740, y: 1440 },
    ] },
    { id: "s35", key: "log-grub", level: 14, x: 4060, y: 1780, members: [
      { id: "l41", key: "log-grub", level: 14, x: 4060, y: 1780 },
    ] },
    { id: "s36", key: "rookie-goblin", level: 12, x: 4460, y: 1440, members: [
      { id: "l42", key: "rookie-goblin", level: 12, x: 4460, y: 1440 },
    ] },
    { id: "s37", key: "rookie-goblin", level: 12, x: 5100, y: 1520, members: [
      { id: "l43", key: "rookie-goblin", level: 12, x: 5100, y: 1520 },
    ] },
    { id: "s38", key: "rookie-goblin", level: 12, x: 5140, y: 1830, members: [
      { id: "l44", key: "rookie-goblin", level: 12, x: 5140, y: 1900 },
      { id: "l45", key: "rookie-goblin", level: 12, x: 5140, y: 1760 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 13, x: 5570, y: 1620, members: [
      { id: "l46", key: "longwing-hornet", level: 13, x: 5640, y: 1620 },
      { id: "l47", key: "longwing-hornet", level: 13, x: 5500, y: 1620 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 12, x: 5940, y: 1910, members: [
      { id: "l48", key: "thorn-chestnut", level: 12, x: 5940, y: 1980 },
      { id: "l49", key: "thorn-chestnut", level: 12, x: 5940, y: 1840 },
    ] },
    { id: "s41", key: "thorn-chestnut", level: 12, x: 6260, y: 2000, members: [
      { id: "l50", key: "thorn-chestnut", level: 12, x: 6260, y: 2000 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 12, x: 6300, y: 1680, members: [
      { id: "l51", key: "thorn-chestnut", level: 12, x: 6300, y: 1680 },
    ] },
    { id: "s43", key: "thorn-chestnut", level: 12, x: 6560, y: 2000, members: [
      { id: "l52", key: "thorn-chestnut", level: 12, x: 6560, y: 2000 },
    ] },
    { id: "s44", key: "thorn-chestnut", level: 12, x: 6840, y: 1680, members: [
      { id: "l53", key: "thorn-chestnut", level: 12, x: 6840, y: 1680 },
    ] },
    { id: "s45", key: "maple-fang", level: 16, x: 800, y: 2610, members: [
      { id: "l54", key: "maple-fang", level: 16, x: 740, y: 2580 },
      { id: "l55", key: "maple-fang", level: 16, x: 860, y: 2640 },
    ] },
    { id: "s46", key: "maple-fang", level: 16, x: 1240, y: 2740, members: [
      { id: "l56", key: "maple-fang", level: 16, x: 1240, y: 2740 },
    ] },
    { id: "s47", key: "maple-fang", level: 16, x: 1420, y: 2350, members: [
      { id: "l57", key: "maple-fang", level: 16, x: 1420, y: 2420 },
      { id: "l58", key: "maple-fang", level: 16, x: 1420, y: 2280 },
    ] },
    { id: "s48", key: "maple-fang", level: 16, x: 1620, y: 2600, members: [
      { id: "l59", key: "maple-fang", level: 16, x: 1620, y: 2600 },
    ] },
    { id: "s49", key: "stairs-hidden-pear", level: 16, x: 1630, y: 2300, members: [
      { id: "l60", key: "stairs-hidden-pear", level: 16, x: 1700, y: 2300 },
      { id: "l61", key: "stairs-hidden-pear", level: 16, x: 1560, y: 2300 },
    ] },
    { id: "s50", key: "maple-fang", level: 16, x: 1940, y: 2630, members: [
      { id: "l62", key: "maple-fang", level: 16, x: 1940, y: 2700 },
      { id: "l63", key: "maple-fang", level: 16, x: 1940, y: 2560 },
    ] },
    { id: "s51", key: "log-grub", level: 14, x: 2760, y: 2480, members: [
      { id: "l64", key: "log-grub", level: 14, x: 2760, y: 2480 },
    ] },
    { id: "s52", key: "log-grub", level: 14, x: 2960, y: 2780, members: [
      { id: "l65", key: "log-grub", level: 14, x: 2960, y: 2780 },
    ] },
    { id: "s53", key: "stairs-hidden-pear", level: 16, x: 3100, y: 2500, members: [
      { id: "l66", key: "stairs-hidden-pear", level: 16, x: 3100, y: 2500 },
    ] },
    { id: "s54", key: "log-grub", level: 14, x: 3440, y: 2540, members: [
      { id: "l67", key: "log-grub", level: 14, x: 3440, y: 2540 },
    ] },
    { id: "s55", key: "log-grub", level: 14, x: 3700, y: 2720, members: [
      { id: "l68", key: "log-grub", level: 14, x: 3700, y: 2720 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 4620, y: 2720, members: [
      { id: "l69", key: "log-grub", level: 14, x: 4620, y: 2720 },
    ] },
    { id: "s57", key: "longwing-hornet", level: 13, x: 5440, y: 2180, members: [
      { id: "l70", key: "longwing-hornet", level: 13, x: 5440, y: 2180 },
    ] },
    { id: "s58", key: "longwing-hornet", level: 13, x: 5490, y: 2600, members: [
      { id: "l71", key: "longwing-hornet", level: 13, x: 5520, y: 2660 },
      { id: "l72", key: "longwing-hornet", level: 13, x: 5460, y: 2540 },
    ] },
    { id: "s59", key: "thorn-chestnut", level: 12, x: 6340, y: 2620, members: [
      { id: "l73", key: "thorn-chestnut", level: 12, x: 6340, y: 2620 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 12, x: 6460, y: 2240, members: [
      { id: "l74", key: "thorn-chestnut", level: 12, x: 6460, y: 2240 },
    ] },
    { id: "s61", key: "thorn-chestnut", level: 12, x: 7280, y: 2580, members: [
      { id: "l75", key: "thorn-chestnut", level: 12, x: 7280, y: 2580 },
    ] },
    { id: "s62", key: "maple-fang", level: 16, x: 460, y: 2880, members: [
      { id: "l76", key: "maple-fang", level: 16, x: 460, y: 2880 },
    ] },
    { id: "s63", key: "maple-fang", level: 16, x: 460, y: 3300, members: [
      { id: "l77", key: "maple-fang", level: 16, x: 460, y: 3300 },
    ] },
    { id: "s64", key: "maple-fang", level: 15, x: 1650, y: 3460, members: [
      { id: "l78", key: "maple-fang", level: 15, x: 1580, y: 3460 },
      { id: "l79", key: "maple-fang", level: 15, x: 1720, y: 3460 },
    ] },
    { id: "s65", key: "log-grub", level: 14, x: 2440, y: 2890, members: [
      { id: "l80", key: "log-grub", level: 14, x: 2500, y: 2860 },
      { id: "l81", key: "log-grub", level: 14, x: 2380, y: 2920 },
    ] },
    { id: "s66", key: "stairs-hidden-pear", level: 16, x: 2560, y: 3400, members: [
      { id: "l82", key: "stairs-hidden-pear", level: 16, x: 2560, y: 3400 },
    ] },
    { id: "s67", key: "stairs-hidden-pear", level: 16, x: 2600, y: 3140, members: [
      { id: "l83", key: "stairs-hidden-pear", level: 16, x: 2600, y: 3140 },
    ] },
    { id: "s68", key: "stairs-hidden-pear", level: 16, x: 2860, y: 3080, members: [
      { id: "l84", key: "stairs-hidden-pear", level: 16, x: 2860, y: 3080 },
    ] },
    { id: "s69", key: "stairs-hidden-pear", level: 16, x: 2860, y: 3440, members: [
      { id: "l85", key: "stairs-hidden-pear", level: 16, x: 2860, y: 3440 },
    ] },
    { id: "s70", key: "log-grub", level: 14, x: 3200, y: 3290, members: [
      { id: "l86", key: "log-grub", level: 14, x: 3200, y: 3360 },
      { id: "l87", key: "log-grub", level: 14, x: 3200, y: 3220 },
    ] },
    { id: "s71", key: "longwing-hornet", level: 13, x: 3820, y: 3520, members: [
      { id: "l88", key: "longwing-hornet", level: 13, x: 3820, y: 3520 },
    ] },
    { id: "s72", key: "log-grub", level: 14, x: 3980, y: 3220, members: [
      { id: "l89", key: "log-grub", level: 14, x: 3980, y: 3220 },
    ] },
    { id: "s73", key: "longwing-hornet", level: 13, x: 4140, y: 3520, members: [
      { id: "l90", key: "longwing-hornet", level: 13, x: 4140, y: 3520 },
    ] },
    { id: "s74", key: "longwing-hornet", level: 13, x: 4420, y: 3320, members: [
      { id: "l91", key: "longwing-hornet", level: 13, x: 4420, y: 3320 },
    ] },
    { id: "s75", key: "longwing-hornet", level: 13, x: 4660, y: 3080, members: [
      { id: "l92", key: "longwing-hornet", level: 13, x: 4660, y: 3080 },
    ] },
    { id: "s76", key: "longwing-hornet", level: 13, x: 4680, y: 3460, members: [
      { id: "l93", key: "longwing-hornet", level: 13, x: 4680, y: 3460 },
    ] },
    { id: "s77", key: "longwing-hornet", level: 13, x: 4960, y: 3180, members: [
      { id: "l94", key: "longwing-hornet", level: 13, x: 4960, y: 3180 },
    ] },
    { id: "s78", key: "longwing-hornet", level: 13, x: 5020, y: 2920, members: [
      { id: "l95", key: "longwing-hornet", level: 13, x: 5020, y: 2920 },
    ] },
    { id: "s79", key: "longwing-hornet", level: 13, x: 5520, y: 3500, members: [
      { id: "l96", key: "longwing-hornet", level: 13, x: 5520, y: 3500 },
    ] },
    { id: "s80", key: "longwing-hornet", level: 13, x: 5800, y: 2970, members: [
      { id: "l97", key: "longwing-hornet", level: 13, x: 5800, y: 2900 },
      { id: "l98", key: "longwing-hornet", level: 13, x: 5800, y: 3040 },
    ] },
    { id: "s81", key: "longwing-hornet", level: 13, x: 5860, y: 3360, members: [
      { id: "l99", key: "longwing-hornet", level: 13, x: 5860, y: 3360 },
    ] },
    { id: "s82", key: "longwing-hornet", level: 13, x: 6380, y: 3440, members: [
      { id: "l100", key: "longwing-hornet", level: 13, x: 6380, y: 3440 },
    ] },
    { id: "s83", key: "longwing-hornet", level: 13, x: 6640, y: 3120, members: [
      { id: "l101", key: "longwing-hornet", level: 13, x: 6640, y: 3120 },
    ] },
    { id: "s84", key: "thorn-chestnut", level: 12, x: 7120, y: 2920, members: [
      { id: "l102", key: "thorn-chestnut", level: 12, x: 7120, y: 2920 },
    ] },
    { id: "s85", key: "thorn-chestnut", level: 12, x: 7160, y: 3360, members: [
      { id: "l103", key: "thorn-chestnut", level: 12, x: 7160, y: 3360 },
    ] },
    { id: "s86", key: "thorn-chestnut", level: 12, x: 7420, y: 3140, members: [
      { id: "l104", key: "thorn-chestnut", level: 12, x: 7420, y: 3140 },
    ] },
    { id: "s87", key: "maple-fang", level: 16, x: 520, y: 3920, members: [
      { id: "l105", key: "maple-fang", level: 16, x: 520, y: 3920 },
    ] },
    { id: "s88", key: "maple-fang", level: 16, x: 540, y: 3600, members: [
      { id: "l106", key: "maple-fang", level: 16, x: 540, y: 3600 },
    ] },
    { id: "s89", key: "maple-fang", level: 16, x: 770, y: 3920, members: [
      { id: "l107", key: "maple-fang", level: 16, x: 840, y: 3920 },
      { id: "l108", key: "maple-fang", level: 16, x: 700, y: 3920 },
    ] },
    { id: "s90", key: "maple-fang", level: 16, x: 860, y: 3620, members: [
      { id: "l109", key: "maple-fang", level: 16, x: 860, y: 3620 },
    ] },
    { id: "s91", key: "maple-fang", level: 16, x: 1120, y: 3920, members: [
      { id: "l110", key: "maple-fang", level: 16, x: 1120, y: 3920 },
    ] },
    { id: "s92", key: "maple-fang", level: 16, x: 1420, y: 3760, members: [
      { id: "l111", key: "maple-fang", level: 16, x: 1420, y: 3760 },
    ] },
    { id: "s93", key: "maple-fang", level: 16, x: 1760, y: 3790, members: [
      { id: "l112", key: "maple-fang", level: 16, x: 1760, y: 3860 },
      { id: "l113", key: "maple-fang", level: 16, x: 1760, y: 3720 },
    ] },
    { id: "s94", key: "maple-fang", level: 16, x: 2090, y: 3820, members: [
      { id: "l114", key: "maple-fang", level: 16, x: 2160, y: 3820 },
      { id: "l115", key: "maple-fang", level: 16, x: 2020, y: 3820 },
    ] },
    { id: "s95", key: "maple-fang", level: 16, x: 2560, y: 3840, members: [
      { id: "l116", key: "maple-fang", level: 16, x: 2560, y: 3840 },
    ] },
    { id: "s96", key: "stairs-hidden-pear", level: 16, x: 2940, y: 3720, members: [
      { id: "l117", key: "stairs-hidden-pear", level: 16, x: 2940, y: 3720 },
    ] },
    { id: "s97", key: "log-grub", level: 14, x: 3860, y: 3920, members: [
      { id: "l118", key: "log-grub", level: 14, x: 3860, y: 3920 },
    ] },
    { id: "s98", key: "longwing-hornet", level: 13, x: 4190, y: 3920, members: [
      { id: "l119", key: "longwing-hornet", level: 13, x: 4260, y: 3920 },
      { id: "l120", key: "longwing-hornet", level: 13, x: 4120, y: 3920 },
    ] },
    { id: "s99", key: "longwing-hornet", level: 13, x: 4640, y: 3840, members: [
      { id: "l121", key: "longwing-hornet", level: 13, x: 4640, y: 3840 },
    ] },
    { id: "s100", key: "longwing-hornet", level: 13, x: 5490, y: 3840, members: [
      { id: "l122", key: "longwing-hornet", level: 13, x: 5420, y: 3840 },
      { id: "l123", key: "longwing-hornet", level: 13, x: 5560, y: 3840 },
    ] },
  ],
  // pollen-bells-01: 99 ตัว (เดี่ยว 61 · คู่ 19) · รวมกับฝูง 81 = 180
  "pollen-bells-01": [
    { id: "s1", key: "acorn-beetle", level: 8, x: 960, y: 350, members: [
      { id: "l1", key: "acorn-beetle", level: 8, x: 960, y: 350 },
    ] },
    { id: "s2", key: "bank-finskip", level: 12, x: 1340, y: 390, members: [
      { id: "l2", key: "bank-finskip", level: 12, x: 1340, y: 390 },
    ] },
    { id: "s3", key: "acorn-beetle", level: 8, x: 1580, y: 330, members: [
      { id: "l3", key: "acorn-beetle", level: 8, x: 1580, y: 330 },
    ] },
    { id: "s4", key: "bank-finskip", level: 12, x: 1780, y: 490, members: [
      { id: "l4", key: "bank-finskip", level: 12, x: 1780, y: 490 },
    ] },
    { id: "s5", key: "longwing-hornet", level: 11, x: 3240, y: 690, members: [
      { id: "l5", key: "longwing-hornet", level: 11, x: 3240, y: 690 },
    ] },
    { id: "s6", key: "longwing-hornet", level: 12, x: 4120, y: 370, members: [
      { id: "l6", key: "longwing-hornet", level: 12, x: 4120, y: 370 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 12, x: 4280, y: 560, members: [
      { id: "l7", key: "longwing-hornet", level: 12, x: 4280, y: 630 },
      { id: "l8", key: "longwing-hornet", level: 12, x: 4280, y: 490 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 12, x: 5180, y: 330, members: [
      { id: "l9", key: "longwing-hornet", level: 12, x: 5180, y: 330 },
    ] },
    { id: "s9", key: "acorn-beetle", level: 8, x: 380, y: 930, members: [
      { id: "l10", key: "acorn-beetle", level: 8, x: 380, y: 930 },
    ] },
    { id: "s10", key: "acorn-beetle", level: 8, x: 500, y: 1150, members: [
      { id: "l11", key: "acorn-beetle", level: 8, x: 500, y: 1150 },
    ] },
    { id: "s11", key: "acorn-beetle", level: 8, x: 700, y: 990, members: [
      { id: "l12", key: "acorn-beetle", level: 8, x: 700, y: 990 },
    ] },
    { id: "s12", key: "acorn-beetle", level: 8, x: 900, y: 770, members: [
      { id: "l13", key: "acorn-beetle", level: 8, x: 900, y: 770 },
    ] },
    { id: "s13", key: "bank-finskip", level: 12, x: 2020, y: 810, members: [
      { id: "l14", key: "bank-finskip", level: 12, x: 2020, y: 810 },
    ] },
    { id: "s14", key: "bank-finskip", level: 12, x: 2440, y: 1000, members: [
      { id: "l15", key: "bank-finskip", level: 12, x: 2440, y: 1070 },
      { id: "l16", key: "bank-finskip", level: 12, x: 2440, y: 930 },
    ] },
    { id: "s15", key: "bank-finskip", level: 12, x: 2680, y: 1150, members: [
      { id: "l17", key: "bank-finskip", level: 12, x: 2680, y: 1150 },
    ] },
    { id: "s16", key: "longwing-hornet", level: 11, x: 2840, y: 890, members: [
      { id: "l18", key: "longwing-hornet", level: 11, x: 2840, y: 890 },
    ] },
    { id: "s17", key: "thorn-chestnut", level: 10, x: 2900, y: 1310, members: [
      { id: "l19", key: "thorn-chestnut", level: 10, x: 2900, y: 1310 },
    ] },
    { id: "s18", key: "longwing-hornet", level: 11, x: 3140, y: 990, members: [
      { id: "l20", key: "longwing-hornet", level: 11, x: 3140, y: 990 },
    ] },
    { id: "s19", key: "longwing-hornet", level: 11, x: 3680, y: 790, members: [
      { id: "l21", key: "longwing-hornet", level: 11, x: 3680, y: 790 },
    ] },
    { id: "s20", key: "longwing-hornet", level: 12, x: 3900, y: 1090, members: [
      { id: "l22", key: "longwing-hornet", level: 12, x: 3900, y: 1090 },
    ] },
    { id: "s21", key: "longwing-hornet", level: 12, x: 4020, y: 850, members: [
      { id: "l23", key: "longwing-hornet", level: 12, x: 4020, y: 850 },
    ] },
    { id: "s22", key: "longwing-hornet", level: 12, x: 4080, y: 1340, members: [
      { id: "l24", key: "longwing-hornet", level: 12, x: 4080, y: 1410 },
      { id: "l25", key: "longwing-hornet", level: 12, x: 4080, y: 1270 },
    ] },
    { id: "s23", key: "longwing-hornet", level: 12, x: 4260, y: 890, members: [
      { id: "l26", key: "longwing-hornet", level: 12, x: 4260, y: 890 },
    ] },
    { id: "s24", key: "longwing-hornet", level: 12, x: 4480, y: 790, members: [
      { id: "l27", key: "longwing-hornet", level: 12, x: 4480, y: 790 },
    ] },
    { id: "s25", key: "rookie-goblin", level: 12, x: 4800, y: 910, members: [
      { id: "l28", key: "rookie-goblin", level: 12, x: 4800, y: 910 },
    ] },
    { id: "s26", key: "longwing-hornet", level: 12, x: 5080, y: 730, members: [
      { id: "l29", key: "longwing-hornet", level: 12, x: 5080, y: 730 },
    ] },
    { id: "s27", key: "rookie-goblin", level: 12, x: 5280, y: 740, members: [
      { id: "l30", key: "rookie-goblin", level: 12, x: 5340, y: 770 },
      { id: "l31", key: "rookie-goblin", level: 12, x: 5220, y: 710 },
    ] },
    { id: "s28", key: "rookie-goblin", level: 12, x: 5720, y: 1230, members: [
      { id: "l32", key: "rookie-goblin", level: 12, x: 5720, y: 1230 },
    ] },
    { id: "s29", key: "rookie-goblin", level: 12, x: 5820, y: 1030, members: [
      { id: "l33", key: "rookie-goblin", level: 12, x: 5820, y: 1030 },
    ] },
    { id: "s30", key: "acorn-beetle", level: 8, x: 380, y: 1460, members: [
      { id: "l34", key: "acorn-beetle", level: 8, x: 380, y: 1530 },
      { id: "l35", key: "acorn-beetle", level: 8, x: 380, y: 1390 },
    ] },
    { id: "s31", key: "acorn-beetle", level: 8, x: 600, y: 1940, members: [
      { id: "l36", key: "acorn-beetle", level: 8, x: 600, y: 1870 },
      { id: "l37", key: "acorn-beetle", level: 8, x: 600, y: 2010 },
    ] },
    { id: "s32", key: "bank-finskip", level: 12, x: 1640, y: 2090, members: [
      { id: "l38", key: "bank-finskip", level: 12, x: 1640, y: 2090 },
    ] },
    { id: "s33", key: "bank-finskip", level: 12, x: 2100, y: 1650, members: [
      { id: "l39", key: "bank-finskip", level: 12, x: 2100, y: 1650 },
    ] },
    { id: "s34", key: "bank-finskip", level: 12, x: 2100, y: 2050, members: [
      { id: "l40", key: "bank-finskip", level: 12, x: 2100, y: 2050 },
    ] },
    { id: "s35", key: "bank-finskip", level: 12, x: 2320, y: 1970, members: [
      { id: "l41", key: "bank-finskip", level: 12, x: 2320, y: 1970 },
    ] },
    { id: "s36", key: "bank-finskip", level: 12, x: 2520, y: 1560, members: [
      { id: "l42", key: "bank-finskip", level: 12, x: 2520, y: 1630 },
      { id: "l43", key: "bank-finskip", level: 12, x: 2520, y: 1490 },
    ] },
    { id: "s37", key: "thorn-chestnut", level: 10, x: 2800, y: 1670, members: [
      { id: "l44", key: "thorn-chestnut", level: 10, x: 2800, y: 1670 },
    ] },
    { id: "s38", key: "thorn-chestnut", level: 11, x: 3580, y: 2060, members: [
      { id: "l45", key: "thorn-chestnut", level: 11, x: 3580, y: 1990 },
      { id: "l46", key: "thorn-chestnut", level: 11, x: 3580, y: 2130 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 12, x: 4320, y: 2090, members: [
      { id: "l47", key: "longwing-hornet", level: 12, x: 4320, y: 2090 },
    ] },
    { id: "s40", key: "longwing-hornet", level: 12, x: 4330, y: 1710, members: [
      { id: "l48", key: "longwing-hornet", level: 12, x: 4300, y: 1650 },
      { id: "l49", key: "longwing-hornet", level: 12, x: 4360, y: 1770 },
    ] },
    { id: "s41", key: "rookie-goblin", level: 12, x: 4520, y: 1840, members: [
      { id: "l50", key: "rookie-goblin", level: 12, x: 4520, y: 1910 },
      { id: "l51", key: "rookie-goblin", level: 12, x: 4520, y: 1770 },
    ] },
    { id: "s42", key: "rookie-goblin", level: 12, x: 4780, y: 1810, members: [
      { id: "l52", key: "rookie-goblin", level: 12, x: 4780, y: 1810 },
    ] },
    { id: "s43", key: "rookie-goblin", level: 12, x: 4900, y: 1590, members: [
      { id: "l53", key: "rookie-goblin", level: 12, x: 4900, y: 1590 },
    ] },
    { id: "s44", key: "acorn-beetle", level: 9, x: 760, y: 2690, members: [
      { id: "l54", key: "acorn-beetle", level: 9, x: 760, y: 2690 },
    ] },
    { id: "s45", key: "bank-finskip", level: 12, x: 1020, y: 2590, members: [
      { id: "l55", key: "bank-finskip", level: 12, x: 1020, y: 2590 },
    ] },
    { id: "s46", key: "acorn-beetle", level: 8, x: 1260, y: 2710, members: [
      { id: "l56", key: "acorn-beetle", level: 8, x: 1260, y: 2710 },
    ] },
    { id: "s47", key: "acorn-beetle", level: 8, x: 1480, y: 2450, members: [
      { id: "l57", key: "acorn-beetle", level: 8, x: 1480, y: 2450 },
    ] },
    { id: "s48", key: "thorn-chestnut", level: 10, x: 1480, y: 2850, members: [
      { id: "l58", key: "thorn-chestnut", level: 10, x: 1480, y: 2850 },
    ] },
    { id: "s49", key: "bank-finskip", level: 12, x: 1740, y: 2390, members: [
      { id: "l59", key: "bank-finskip", level: 12, x: 1740, y: 2390 },
    ] },
    { id: "s50", key: "bank-finskip", level: 12, x: 1760, y: 2670, members: [
      { id: "l60", key: "bank-finskip", level: 12, x: 1760, y: 2670 },
    ] },
    { id: "s51", key: "thorn-chestnut", level: 10, x: 1980, y: 2270, members: [
      { id: "l61", key: "thorn-chestnut", level: 10, x: 1980, y: 2270 },
    ] },
    { id: "s52", key: "bank-finskip", level: 12, x: 2060, y: 2690, members: [
      { id: "l62", key: "bank-finskip", level: 12, x: 2060, y: 2690 },
    ] },
    { id: "s53", key: "thorn-chestnut", level: 10, x: 2260, y: 2830, members: [
      { id: "l63", key: "thorn-chestnut", level: 10, x: 2260, y: 2830 },
    ] },
    { id: "s54", key: "thorn-chestnut", level: 10, x: 2400, y: 2500, members: [
      { id: "l64", key: "thorn-chestnut", level: 10, x: 2400, y: 2570 },
      { id: "l65", key: "thorn-chestnut", level: 10, x: 2400, y: 2430 },
    ] },
    { id: "s55", key: "thorn-chestnut", level: 10, x: 2820, y: 2650, members: [
      { id: "l66", key: "thorn-chestnut", level: 10, x: 2820, y: 2650 },
    ] },
    { id: "s56", key: "thorn-chestnut", level: 11, x: 3110, y: 2470, members: [
      { id: "l67", key: "thorn-chestnut", level: 11, x: 3080, y: 2530 },
      { id: "l68", key: "thorn-chestnut", level: 11, x: 3140, y: 2410 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 11, x: 3320, y: 2170, members: [
      { id: "l69", key: "thorn-chestnut", level: 11, x: 3320, y: 2170 },
    ] },
    { id: "s58", key: "thorn-chestnut", level: 11, x: 3440, y: 2730, members: [
      { id: "l70", key: "thorn-chestnut", level: 11, x: 3440, y: 2730 },
    ] },
    { id: "s59", key: "thorn-chestnut", level: 11, x: 3460, y: 2300, members: [
      { id: "l71", key: "thorn-chestnut", level: 11, x: 3460, y: 2370 },
      { id: "l72", key: "thorn-chestnut", level: 11, x: 3460, y: 2230 },
    ] },
    { id: "s60", key: "longwing-hornet", level: 12, x: 3720, y: 2250, members: [
      { id: "l73", key: "longwing-hornet", level: 12, x: 3720, y: 2250 },
    ] },
    { id: "s61", key: "rookie-goblin", level: 12, x: 4240, y: 2350, members: [
      { id: "l74", key: "rookie-goblin", level: 12, x: 4240, y: 2350 },
    ] },
    { id: "s62", key: "longwing-hornet", level: 12, x: 4340, y: 2810, members: [
      { id: "l75", key: "longwing-hornet", level: 12, x: 4340, y: 2810 },
    ] },
    { id: "s63", key: "rookie-goblin", level: 12, x: 4540, y: 2530, members: [
      { id: "l76", key: "rookie-goblin", level: 12, x: 4540, y: 2530 },
    ] },
    { id: "s64", key: "rookie-goblin", level: 12, x: 4610, y: 2210, members: [
      { id: "l77", key: "rookie-goblin", level: 12, x: 4680, y: 2210 },
      { id: "l78", key: "rookie-goblin", level: 12, x: 4540, y: 2210 },
    ] },
    { id: "s65", key: "rookie-goblin", level: 12, x: 4790, y: 2510, members: [
      { id: "l79", key: "rookie-goblin", level: 12, x: 4860, y: 2510 },
      { id: "l80", key: "rookie-goblin", level: 12, x: 4720, y: 2510 },
    ] },
    { id: "s66", key: "rookie-goblin", level: 12, x: 5200, y: 2590, members: [
      { id: "l81", key: "rookie-goblin", level: 12, x: 5200, y: 2590 },
    ] },
    { id: "s67", key: "rookie-goblin", level: 12, x: 5400, y: 2790, members: [
      { id: "l82", key: "rookie-goblin", level: 12, x: 5400, y: 2790 },
    ] },
    { id: "s68", key: "rookie-goblin", level: 12, x: 5460, y: 2390, members: [
      { id: "l83", key: "rookie-goblin", level: 12, x: 5460, y: 2390 },
    ] },
    { id: "s69", key: "rookie-goblin", level: 12, x: 5600, y: 2170, members: [
      { id: "l84", key: "rookie-goblin", level: 12, x: 5600, y: 2170 },
    ] },
    { id: "s70", key: "acorn-beetle", level: 9, x: 380, y: 3090, members: [
      { id: "l85", key: "acorn-beetle", level: 9, x: 380, y: 3090 },
    ] },
    { id: "s71", key: "acorn-beetle", level: 9, x: 540, y: 2920, members: [
      { id: "l86", key: "acorn-beetle", level: 9, x: 600, y: 2890 },
      { id: "l87", key: "acorn-beetle", level: 9, x: 480, y: 2950 },
    ] },
    { id: "s72", key: "acorn-beetle", level: 8, x: 1480, y: 3150, members: [
      { id: "l88", key: "acorn-beetle", level: 8, x: 1480, y: 3150 },
    ] },
    { id: "s73", key: "thorn-chestnut", level: 10, x: 2280, y: 3130, members: [
      { id: "l89", key: "thorn-chestnut", level: 10, x: 2280, y: 3130 },
    ] },
    { id: "s74", key: "thorn-chestnut", level: 11, x: 3610, y: 2970, members: [
      { id: "l90", key: "thorn-chestnut", level: 11, x: 3540, y: 2970 },
      { id: "l91", key: "thorn-chestnut", level: 11, x: 3680, y: 2970 },
    ] },
    { id: "s75", key: "thorn-chestnut", level: 11, x: 3720, y: 3150, members: [
      { id: "l92", key: "thorn-chestnut", level: 11, x: 3720, y: 3150 },
    ] },
    { id: "s76", key: "thorn-chestnut", level: 11, x: 4000, y: 3070, members: [
      { id: "l93", key: "thorn-chestnut", level: 11, x: 4000, y: 3070 },
    ] },
    { id: "s77", key: "thorn-chestnut", level: 11, x: 4240, y: 3130, members: [
      { id: "l94", key: "thorn-chestnut", level: 11, x: 4240, y: 3130 },
    ] },
    { id: "s78", key: "rookie-goblin", level: 12, x: 5180, y: 2980, members: [
      { id: "l95", key: "rookie-goblin", level: 12, x: 5180, y: 3050 },
      { id: "l96", key: "rookie-goblin", level: 12, x: 5180, y: 2910 },
    ] },
    { id: "s79", key: "rookie-goblin", level: 12, x: 5560, y: 3060, members: [
      { id: "l97", key: "rookie-goblin", level: 12, x: 5560, y: 3130 },
      { id: "l98", key: "rookie-goblin", level: 12, x: 5560, y: 2990 },
    ] },
    { id: "s80", key: "rookie-goblin", level: 12, x: 5820, y: 3110, members: [
      { id: "l99", key: "rookie-goblin", level: 12, x: 5820, y: 3110 },
    ] },
  ],
  // shadowveil-pavilion-01: 119 ตัว (เดี่ยว 81 · คู่ 19) · รวมกับฝูง 98 = 217
  "shadowveil-pavilion-01": [
    { id: "s1", key: "grove-birch-whistler", level: 40, x: 1480, y: 400, members: [
      { id: "l1", key: "grove-birch-whistler", level: 40, x: 1480, y: 400 },
    ] },
    { id: "s2", key: "grove-birch-whistler", level: 40, x: 4600, y: 420, members: [
      { id: "l2", key: "grove-birch-whistler", level: 40, x: 4600, y: 420 },
    ] },
    { id: "s3", key: "grove-birch-whistler", level: 40, x: 560, y: 1300, members: [
      { id: "l3", key: "grove-birch-whistler", level: 40, x: 560, y: 1300 },
    ] },
    { id: "s4", key: "grove-birch-whistler", level: 40, x: 1960, y: 980, members: [
      { id: "l4", key: "grove-birch-whistler", level: 40, x: 1960, y: 980 },
    ] },
    { id: "s5", key: "grove-birch-whistler", level: 40, x: 4440, y: 840, members: [
      { id: "l5", key: "grove-birch-whistler", level: 40, x: 4440, y: 840 },
    ] },
    { id: "s6", key: "grove-cinder-stag", level: 41, x: 4680, y: 860, members: [
      { id: "l6", key: "grove-cinder-stag", level: 41, x: 4680, y: 860 },
    ] },
    { id: "s7", key: "grove-cinder-stag", level: 41, x: 5360, y: 1300, members: [
      { id: "l7", key: "grove-cinder-stag", level: 41, x: 5360, y: 1300 },
    ] },
    { id: "s8", key: "grove-cinder-stag", level: 41, x: 6040, y: 980, members: [
      { id: "l8", key: "grove-cinder-stag", level: 41, x: 6040, y: 980 },
    ] },
    { id: "s9", key: "grove-cinder-stag", level: 41, x: 6100, y: 760, members: [
      { id: "l9", key: "grove-cinder-stag", level: 41, x: 6100, y: 760 },
    ] },
    { id: "s10", key: "grove-amber-cleft", level: 39, x: 6360, y: 1380, members: [
      { id: "l10", key: "grove-amber-cleft", level: 39, x: 6360, y: 1380 },
    ] },
    { id: "s11", key: "grove-amber-cleft", level: 39, x: 6600, y: 780, members: [
      { id: "l11", key: "grove-amber-cleft", level: 39, x: 6600, y: 780 },
    ] },
    { id: "s12", key: "grove-amber-cleft", level: 39, x: 6680, y: 990, members: [
      { id: "l12", key: "grove-amber-cleft", level: 39, x: 6680, y: 1060 },
      { id: "l13", key: "grove-amber-cleft", level: 39, x: 6680, y: 920 },
    ] },
    { id: "s13", key: "grove-amber-cleft", level: 39, x: 6960, y: 980, members: [
      { id: "l14", key: "grove-amber-cleft", level: 39, x: 6960, y: 980 },
    ] },
    { id: "s14", key: "grove-amber-cleft", level: 39, x: 7190, y: 960, members: [
      { id: "l15", key: "grove-amber-cleft", level: 39, x: 7260, y: 960 },
      { id: "l16", key: "grove-amber-cleft", level: 39, x: 7120, y: 960 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 39, x: 7210, y: 1420, members: [
      { id: "l17", key: "grove-amber-cleft", level: 39, x: 7260, y: 1440 },
      { id: "l18", key: "grove-amber-cleft", level: 39, x: 7160, y: 1400 },
    ] },
    { id: "s16", key: "grove-amber-cleft", level: 39, x: 7580, y: 1030, members: [
      { id: "l19", key: "grove-amber-cleft", level: 39, x: 7580, y: 1100 },
      { id: "l20", key: "grove-amber-cleft", level: 39, x: 7580, y: 960 },
    ] },
    { id: "s17", key: "grove-amber-cleft", level: 39, x: 8200, y: 1360, members: [
      { id: "l21", key: "grove-amber-cleft", level: 39, x: 8200, y: 1360 },
    ] },
    { id: "s18", key: "grove-birch-whistler", level: 40, x: 440, y: 1500, members: [
      { id: "l22", key: "grove-birch-whistler", level: 40, x: 440, y: 1500 },
    ] },
    { id: "s19", key: "grove-heartroot-wraith", level: 42, x: 1500, y: 2080, members: [
      { id: "l23", key: "grove-heartroot-wraith", level: 42, x: 1500, y: 2080 },
    ] },
    { id: "s20", key: "grove-birch-whistler", level: 40, x: 1680, y: 1880, members: [
      { id: "l24", key: "grove-birch-whistler", level: 40, x: 1680, y: 1880 },
    ] },
    { id: "s21", key: "grove-birch-whistler", level: 40, x: 2250, y: 1900, members: [
      { id: "l25", key: "grove-birch-whistler", level: 40, x: 2180, y: 1900 },
      { id: "l26", key: "grove-birch-whistler", level: 40, x: 2320, y: 1900 },
    ] },
    { id: "s22", key: "grove-heartroot-wraith", level: 42, x: 2460, y: 1680, members: [
      { id: "l27", key: "grove-heartroot-wraith", level: 42, x: 2460, y: 1680 },
    ] },
    { id: "s23", key: "grove-birch-whistler", level: 40, x: 2520, y: 1920, members: [
      { id: "l28", key: "grove-birch-whistler", level: 40, x: 2520, y: 1920 },
    ] },
    { id: "s24", key: "grove-birch-whistler", level: 40, x: 2700, y: 1620, members: [
      { id: "l29", key: "grove-birch-whistler", level: 40, x: 2700, y: 1620 },
    ] },
    { id: "s25", key: "grove-heartroot-wraith", level: 41, x: 2800, y: 1900, members: [
      { id: "l30", key: "grove-heartroot-wraith", level: 41, x: 2800, y: 1900 },
    ] },
    { id: "s26", key: "grove-heartroot-wraith", level: 41, x: 3260, y: 2080, members: [
      { id: "l31", key: "grove-heartroot-wraith", level: 41, x: 3260, y: 2080 },
    ] },
    { id: "s27", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 2140, members: [
      { id: "l32", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 2140 },
    ] },
    { id: "s28", key: "grove-heartroot-wraith", level: 41, x: 3860, y: 2020, members: [
      { id: "l33", key: "grove-heartroot-wraith", level: 41, x: 3860, y: 2020 },
    ] },
    { id: "s29", key: "grove-cinder-stag", level: 40, x: 4080, y: 2100, members: [
      { id: "l34", key: "grove-cinder-stag", level: 40, x: 4080, y: 2100 },
    ] },
    { id: "s30", key: "grove-cinder-stag", level: 40, x: 4330, y: 1960, members: [
      { id: "l35", key: "grove-cinder-stag", level: 40, x: 4400, y: 1960 },
      { id: "l36", key: "grove-cinder-stag", level: 40, x: 4260, y: 1960 },
    ] },
    { id: "s31", key: "grove-cinder-stag", level: 40, x: 4560, y: 1660, members: [
      { id: "l37", key: "grove-cinder-stag", level: 40, x: 4560, y: 1660 },
    ] },
    { id: "s32", key: "grove-cinder-stag", level: 40, x: 4660, y: 1940, members: [
      { id: "l38", key: "grove-cinder-stag", level: 40, x: 4660, y: 1940 },
    ] },
    { id: "s33", key: "grove-cinder-stag", level: 40, x: 4920, y: 2030, members: [
      { id: "l39", key: "grove-cinder-stag", level: 40, x: 4920, y: 2100 },
      { id: "l40", key: "grove-cinder-stag", level: 40, x: 4920, y: 1960 },
    ] },
    { id: "s34", key: "grove-birch-whistler", level: 40, x: 5200, y: 1770, members: [
      { id: "l41", key: "grove-birch-whistler", level: 40, x: 5200, y: 1840 },
      { id: "l42", key: "grove-birch-whistler", level: 40, x: 5200, y: 1700 },
    ] },
    { id: "s35", key: "grove-cinder-stag", level: 40, x: 5260, y: 2120, members: [
      { id: "l43", key: "grove-cinder-stag", level: 40, x: 5260, y: 2120 },
    ] },
    { id: "s36", key: "grove-cinder-stag", level: 40, x: 5360, y: 1600, members: [
      { id: "l44", key: "grove-cinder-stag", level: 40, x: 5360, y: 1600 },
    ] },
    { id: "s37", key: "grove-cinder-stag", level: 41, x: 6060, y: 1620, members: [
      { id: "l45", key: "grove-cinder-stag", level: 41, x: 6000, y: 1600 },
      { id: "l46", key: "grove-cinder-stag", level: 41, x: 6120, y: 1640 },
    ] },
    { id: "s38", key: "grove-amber-cleft", level: 39, x: 8320, y: 1920, members: [
      { id: "l47", key: "grove-amber-cleft", level: 39, x: 8320, y: 1920 },
    ] },
    { id: "s39", key: "grove-amber-cleft", level: 39, x: 8500, y: 1440, members: [
      { id: "l48", key: "grove-amber-cleft", level: 39, x: 8500, y: 1440 },
    ] },
    { id: "s40", key: "grove-birch-whistler", level: 40, x: 940, y: 2640, members: [
      { id: "l49", key: "grove-birch-whistler", level: 40, x: 940, y: 2640 },
    ] },
    { id: "s41", key: "grove-birch-whistler", level: 40, x: 1020, y: 2400, members: [
      { id: "l50", key: "grove-birch-whistler", level: 40, x: 1020, y: 2400 },
    ] },
    { id: "s42", key: "grove-heartroot-wraith", level: 42, x: 1220, y: 2580, members: [
      { id: "l51", key: "grove-heartroot-wraith", level: 42, x: 1220, y: 2580 },
    ] },
    { id: "s43", key: "grove-heartroot-wraith", level: 42, x: 1360, y: 2380, members: [
      { id: "l52", key: "grove-heartroot-wraith", level: 42, x: 1360, y: 2380 },
    ] },
    { id: "s44", key: "grove-heartroot-wraith", level: 42, x: 1600, y: 2360, members: [
      { id: "l53", key: "grove-heartroot-wraith", level: 42, x: 1600, y: 2360 },
    ] },
    { id: "s45", key: "grove-heartroot-wraith", level: 41, x: 3220, y: 2500, members: [
      { id: "l54", key: "grove-heartroot-wraith", level: 41, x: 3220, y: 2500 },
    ] },
    { id: "s46", key: "grove-cinder-stag", level: 40, x: 3220, y: 2760, members: [
      { id: "l55", key: "grove-cinder-stag", level: 40, x: 3220, y: 2760 },
    ] },
    { id: "s47", key: "grove-cinder-stag", level: 40, x: 6020, y: 2440, members: [
      { id: "l56", key: "grove-cinder-stag", level: 40, x: 6020, y: 2440 },
    ] },
    { id: "s48", key: "grove-amber-cleft", level: 39, x: 6540, y: 2600, members: [
      { id: "l57", key: "grove-amber-cleft", level: 39, x: 6540, y: 2600 },
    ] },
    { id: "s49", key: "grove-amber-cleft", level: 39, x: 6940, y: 2700, members: [
      { id: "l58", key: "grove-amber-cleft", level: 39, x: 6940, y: 2700 },
    ] },
    { id: "s50", key: "grove-amber-cleft", level: 39, x: 7200, y: 2820, members: [
      { id: "l59", key: "grove-amber-cleft", level: 39, x: 7200, y: 2820 },
    ] },
    { id: "s51", key: "grove-amber-cleft", level: 39, x: 7340, y: 2620, members: [
      { id: "l60", key: "grove-amber-cleft", level: 39, x: 7340, y: 2620 },
    ] },
    { id: "s52", key: "grove-amber-cleft", level: 39, x: 7560, y: 2780, members: [
      { id: "l61", key: "grove-amber-cleft", level: 39, x: 7560, y: 2780 },
    ] },
    { id: "s53", key: "grove-amber-cleft", level: 39, x: 7780, y: 2620, members: [
      { id: "l62", key: "grove-amber-cleft", level: 39, x: 7780, y: 2620 },
    ] },
    { id: "s54", key: "grove-amber-cleft", level: 39, x: 8440, y: 2840, members: [
      { id: "l63", key: "grove-amber-cleft", level: 39, x: 8440, y: 2840 },
    ] },
    { id: "s55", key: "grove-amber-cleft", level: 39, x: 8540, y: 2640, members: [
      { id: "l64", key: "grove-amber-cleft", level: 39, x: 8540, y: 2640 },
    ] },
    { id: "s56", key: "grove-heartroot-wraith", level: 42, x: 500, y: 3200, members: [
      { id: "l65", key: "grove-heartroot-wraith", level: 42, x: 500, y: 3200 },
    ] },
    { id: "s57", key: "grove-timber-sawyer", level: 39, x: 680, y: 3460, members: [
      { id: "l66", key: "grove-timber-sawyer", level: 39, x: 680, y: 3460 },
    ] },
    { id: "s58", key: "grove-heartroot-wraith", level: 42, x: 840, y: 2880, members: [
      { id: "l67", key: "grove-heartroot-wraith", level: 42, x: 840, y: 2880 },
    ] },
    { id: "s59", key: "grove-birch-whistler", level: 40, x: 840, y: 3200, members: [
      { id: "l68", key: "grove-birch-whistler", level: 40, x: 840, y: 3200 },
    ] },
    { id: "s60", key: "grove-birch-whistler", level: 40, x: 1140, y: 2920, members: [
      { id: "l69", key: "grove-birch-whistler", level: 40, x: 1140, y: 2920 },
    ] },
    { id: "s61", key: "grove-heartroot-wraith", level: 42, x: 1140, y: 3290, members: [
      { id: "l70", key: "grove-heartroot-wraith", level: 42, x: 1140, y: 3360 },
      { id: "l71", key: "grove-heartroot-wraith", level: 42, x: 1140, y: 3220 },
    ] },
    { id: "s62", key: "grove-birch-whistler", level: 40, x: 2700, y: 3080, members: [
      { id: "l72", key: "grove-birch-whistler", level: 40, x: 2700, y: 3080 },
    ] },
    { id: "s63", key: "grove-cinder-stag", level: 40, x: 2960, y: 2940, members: [
      { id: "l73", key: "grove-cinder-stag", level: 40, x: 2960, y: 2940 },
    ] },
    { id: "s64", key: "grove-cinder-stag", level: 40, x: 5520, y: 3040, members: [
      { id: "l74", key: "grove-cinder-stag", level: 40, x: 5520, y: 3040 },
    ] },
    { id: "s65", key: "grove-amber-cleft", level: 39, x: 6340, y: 3310, members: [
      { id: "l75", key: "grove-amber-cleft", level: 39, x: 6400, y: 3340 },
      { id: "l76", key: "grove-amber-cleft", level: 39, x: 6280, y: 3280 },
    ] },
    { id: "s66", key: "grove-amber-cleft", level: 39, x: 6680, y: 3300, members: [
      { id: "l77", key: "grove-amber-cleft", level: 39, x: 6680, y: 3300 },
    ] },
    { id: "s67", key: "grove-amber-cleft", level: 39, x: 6820, y: 2900, members: [
      { id: "l78", key: "grove-amber-cleft", level: 39, x: 6820, y: 2900 },
    ] },
    { id: "s68", key: "grove-amber-cleft", level: 39, x: 7700, y: 3000, members: [
      { id: "l79", key: "grove-amber-cleft", level: 39, x: 7700, y: 3000 },
    ] },
    { id: "s69", key: "grove-amber-cleft", level: 39, x: 8380, y: 3050, members: [
      { id: "l80", key: "grove-amber-cleft", level: 39, x: 8320, y: 3080 },
      { id: "l81", key: "grove-amber-cleft", level: 39, x: 8440, y: 3020 },
    ] },
    { id: "s70", key: "grove-birch-whistler", level: 40, x: 540, y: 3660, members: [
      { id: "l82", key: "grove-birch-whistler", level: 40, x: 540, y: 3660 },
    ] },
    { id: "s71", key: "grove-heartroot-wraith", level: 42, x: 760, y: 4020, members: [
      { id: "l83", key: "grove-heartroot-wraith", level: 42, x: 760, y: 4020 },
    ] },
    { id: "s72", key: "grove-heartroot-wraith", level: 42, x: 780, y: 3740, members: [
      { id: "l84", key: "grove-heartroot-wraith", level: 42, x: 780, y: 3740 },
    ] },
    { id: "s73", key: "grove-heartroot-wraith", level: 41, x: 1720, y: 4080, members: [
      { id: "l85", key: "grove-heartroot-wraith", level: 41, x: 1720, y: 4080 },
    ] },
    { id: "s74", key: "grove-heartroot-wraith", level: 41, x: 1780, y: 3700, members: [
      { id: "l86", key: "grove-heartroot-wraith", level: 41, x: 1780, y: 3700 },
    ] },
    { id: "s75", key: "grove-timber-sawyer", level: 39, x: 2340, y: 3760, members: [
      { id: "l87", key: "grove-timber-sawyer", level: 39, x: 2340, y: 3760 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 39, x: 2620, y: 3800, members: [
      { id: "l88", key: "grove-timber-sawyer", level: 39, x: 2620, y: 3800 },
    ] },
    { id: "s77", key: "grove-timber-sawyer", level: 39, x: 2790, y: 3900, members: [
      { id: "l89", key: "grove-timber-sawyer", level: 39, x: 2860, y: 3900 },
      { id: "l90", key: "grove-timber-sawyer", level: 39, x: 2720, y: 3900 },
    ] },
    { id: "s78", key: "grove-timber-sawyer", level: 39, x: 3500, y: 4170, members: [
      { id: "l91", key: "grove-timber-sawyer", level: 39, x: 3500, y: 4100 },
      { id: "l92", key: "grove-timber-sawyer", level: 39, x: 3500, y: 4240 },
    ] },
    { id: "s79", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4310, members: [
      { id: "l93", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4380 },
      { id: "l94", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4240 },
    ] },
    { id: "s80", key: "grove-timber-sawyer", level: 39, x: 4420, y: 3740, members: [
      { id: "l95", key: "grove-timber-sawyer", level: 39, x: 4420, y: 3740 },
    ] },
    { id: "s81", key: "grove-timber-sawyer", level: 39, x: 4440, y: 4000, members: [
      { id: "l96", key: "grove-timber-sawyer", level: 39, x: 4440, y: 4000 },
    ] },
    { id: "s82", key: "grove-timber-sawyer", level: 39, x: 4640, y: 3660, members: [
      { id: "l97", key: "grove-timber-sawyer", level: 39, x: 4640, y: 3660 },
    ] },
    { id: "s83", key: "grove-timber-sawyer", level: 39, x: 4980, y: 3620, members: [
      { id: "l98", key: "grove-timber-sawyer", level: 39, x: 4980, y: 3620 },
    ] },
    { id: "s84", key: "grove-timber-sawyer", level: 39, x: 5620, y: 4140, members: [
      { id: "l99", key: "grove-timber-sawyer", level: 39, x: 5620, y: 4140 },
    ] },
    { id: "s85", key: "grove-timber-sawyer", level: 39, x: 5720, y: 3820, members: [
      { id: "l100", key: "grove-timber-sawyer", level: 39, x: 5720, y: 3820 },
    ] },
    { id: "s86", key: "grove-amber-cleft", level: 39, x: 6680, y: 4160, members: [
      { id: "l101", key: "grove-amber-cleft", level: 39, x: 6680, y: 4160 },
    ] },
    { id: "s87", key: "grove-amber-cleft", level: 39, x: 6850, y: 3610, members: [
      { id: "l102", key: "grove-amber-cleft", level: 39, x: 6880, y: 3660 },
      { id: "l103", key: "grove-amber-cleft", level: 39, x: 6820, y: 3560 },
    ] },
    { id: "s88", key: "grove-amber-cleft", level: 39, x: 7160, y: 3920, members: [
      { id: "l104", key: "grove-amber-cleft", level: 39, x: 7160, y: 3920 },
    ] },
    { id: "s89", key: "grove-amber-cleft", level: 39, x: 7220, y: 4200, members: [
      { id: "l105", key: "grove-amber-cleft", level: 39, x: 7220, y: 4200 },
    ] },
    { id: "s90", key: "grove-amber-cleft", level: 39, x: 7420, y: 3930, members: [
      { id: "l106", key: "grove-amber-cleft", level: 39, x: 7420, y: 4000 },
      { id: "l107", key: "grove-amber-cleft", level: 39, x: 7420, y: 3860 },
    ] },
    { id: "s91", key: "grove-amber-cleft", level: 39, x: 7600, y: 3840, members: [
      { id: "l108", key: "grove-amber-cleft", level: 39, x: 7600, y: 3840 },
    ] },
    { id: "s92", key: "grove-amber-cleft", level: 39, x: 7780, y: 3930, members: [
      { id: "l109", key: "grove-amber-cleft", level: 39, x: 7840, y: 3960 },
      { id: "l110", key: "grove-amber-cleft", level: 39, x: 7720, y: 3900 },
    ] },
    { id: "s93", key: "grove-amber-cleft", level: 39, x: 7980, y: 4140, members: [
      { id: "l111", key: "grove-amber-cleft", level: 39, x: 7980, y: 4140 },
    ] },
    { id: "s94", key: "grove-amber-cleft", level: 39, x: 8380, y: 4080, members: [
      { id: "l112", key: "grove-amber-cleft", level: 39, x: 8380, y: 4080 },
    ] },
    { id: "s95", key: "grove-timber-sawyer", level: 39, x: 1780, y: 4480, members: [
      { id: "l113", key: "grove-timber-sawyer", level: 39, x: 1780, y: 4480 },
    ] },
    { id: "s96", key: "grove-timber-sawyer", level: 39, x: 3080, y: 4460, members: [
      { id: "l114", key: "grove-timber-sawyer", level: 39, x: 3080, y: 4460 },
    ] },
    { id: "s97", key: "grove-timber-sawyer", level: 39, x: 3740, y: 4480, members: [
      { id: "l115", key: "grove-timber-sawyer", level: 39, x: 3740, y: 4480 },
    ] },
    { id: "s98", key: "grove-timber-sawyer", level: 39, x: 5760, y: 4440, members: [
      { id: "l116", key: "grove-timber-sawyer", level: 39, x: 5760, y: 4440 },
    ] },
    { id: "s99", key: "grove-timber-sawyer", level: 39, x: 6100, y: 4450, members: [
      { id: "l117", key: "grove-timber-sawyer", level: 39, x: 6160, y: 4420 },
      { id: "l118", key: "grove-timber-sawyer", level: 39, x: 6040, y: 4480 },
    ] },
    { id: "s100", key: "grove-amber-cleft", level: 39, x: 7100, y: 4420, members: [
      { id: "l119", key: "grove-amber-cleft", level: 39, x: 7100, y: 4420 },
    ] },
  ],
  // spirit-wreck-01: 108 ตัว (เดี่ยว 68 · คู่ 20) · รวมกับฝูง 88 = 196
  "spirit-wreck-01": [
    { id: "s1", key: "mill-wind-kite", level: 34, x: 1120, y: 400, members: [
      { id: "l1", key: "mill-wind-kite", level: 34, x: 1120, y: 400 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 34, x: 1940, y: 450, members: [
      { id: "l2", key: "mill-wind-kite", level: 34, x: 1940, y: 520 },
      { id: "l3", key: "mill-wind-kite", level: 34, x: 1940, y: 380 },
    ] },
    { id: "s3", key: "mill-dew-lynx", level: 35, x: 3250, y: 540, members: [
      { id: "l4", key: "mill-dew-lynx", level: 35, x: 3320, y: 540 },
      { id: "l5", key: "mill-dew-lynx", level: 35, x: 3180, y: 540 },
    ] },
    { id: "s4", key: "grove-goldfish-bell", level: 37, x: 4180, y: 440, members: [
      { id: "l6", key: "grove-goldfish-bell", level: 37, x: 4180, y: 440 },
    ] },
    { id: "s5", key: "grove-goldfish-bell", level: 37, x: 5480, y: 380, members: [
      { id: "l7", key: "grove-goldfish-bell", level: 37, x: 5480, y: 380 },
    ] },
    { id: "s6", key: "grove-goldfish-bell", level: 37, x: 5700, y: 700, members: [
      { id: "l8", key: "grove-goldfish-bell", level: 37, x: 5700, y: 700 },
    ] },
    { id: "s7", key: "grove-goldfish-bell", level: 37, x: 5780, y: 380, members: [
      { id: "l9", key: "grove-goldfish-bell", level: 37, x: 5780, y: 380 },
    ] },
    { id: "s8", key: "grove-amber-cleft", level: 38, x: 6500, y: 400, members: [
      { id: "l10", key: "grove-amber-cleft", level: 38, x: 6500, y: 400 },
    ] },
    { id: "s9", key: "mill-wind-kite", level: 34, x: 420, y: 920, members: [
      { id: "l11", key: "mill-wind-kite", level: 34, x: 420, y: 920 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 35, x: 500, y: 1360, members: [
      { id: "l12", key: "mill-wind-kite", level: 35, x: 500, y: 1360 },
    ] },
    { id: "s11", key: "mill-wind-kite", level: 34, x: 810, y: 1040, members: [
      { id: "l13", key: "mill-wind-kite", level: 34, x: 740, y: 1040 },
      { id: "l14", key: "mill-wind-kite", level: 34, x: 880, y: 1040 },
    ] },
    { id: "s12", key: "mill-wind-kite", level: 34, x: 900, y: 800, members: [
      { id: "l15", key: "mill-wind-kite", level: 34, x: 900, y: 800 },
    ] },
    { id: "s13", key: "mill-wind-kite", level: 35, x: 980, y: 1200, members: [
      { id: "l16", key: "mill-wind-kite", level: 35, x: 980, y: 1200 },
    ] },
    { id: "s14", key: "mill-wind-kite", level: 34, x: 1460, y: 1300, members: [
      { id: "l17", key: "mill-wind-kite", level: 34, x: 1460, y: 1300 },
    ] },
    { id: "s15", key: "mill-dew-lynx", level: 35, x: 1820, y: 1400, members: [
      { id: "l18", key: "mill-dew-lynx", level: 35, x: 1820, y: 1400 },
    ] },
    { id: "s16", key: "mill-wind-kite", level: 34, x: 2260, y: 740, members: [
      { id: "l19", key: "mill-wind-kite", level: 34, x: 2260, y: 740 },
    ] },
    { id: "s17", key: "mill-dew-lynx", level: 35, x: 2900, y: 1080, members: [
      { id: "l20", key: "mill-dew-lynx", level: 35, x: 2900, y: 1080 },
    ] },
    { id: "s18", key: "mill-dew-lynx", level: 35, x: 3010, y: 720, members: [
      { id: "l21", key: "mill-dew-lynx", level: 35, x: 2940, y: 720 },
      { id: "l22", key: "mill-dew-lynx", level: 35, x: 3080, y: 720 },
    ] },
    { id: "s19", key: "mill-dew-lynx", level: 35, x: 3260, y: 1180, members: [
      { id: "l23", key: "mill-dew-lynx", level: 35, x: 3260, y: 1180 },
    ] },
    { id: "s20", key: "grove-goldfish-bell", level: 37, x: 3420, y: 880, members: [
      { id: "l24", key: "grove-goldfish-bell", level: 37, x: 3420, y: 880 },
    ] },
    { id: "s21", key: "grove-goldfish-bell", level: 37, x: 5380, y: 840, members: [
      { id: "l25", key: "grove-goldfish-bell", level: 37, x: 5380, y: 840 },
    ] },
    { id: "s22", key: "grove-goldfish-bell", level: 37, x: 6040, y: 800, members: [
      { id: "l26", key: "grove-goldfish-bell", level: 37, x: 6040, y: 800 },
    ] },
    { id: "s23", key: "grove-amber-cleft", level: 38, x: 6240, y: 1260, members: [
      { id: "l27", key: "grove-amber-cleft", level: 38, x: 6240, y: 1260 },
    ] },
    { id: "s24", key: "grove-amber-cleft", level: 39, x: 6680, y: 1430, members: [
      { id: "l28", key: "grove-amber-cleft", level: 39, x: 6680, y: 1360 },
      { id: "l29", key: "grove-amber-cleft", level: 39, x: 6680, y: 1500 },
    ] },
    { id: "s25", key: "grove-amber-cleft", level: 38, x: 6880, y: 840, members: [
      { id: "l30", key: "grove-amber-cleft", level: 38, x: 6880, y: 840 },
    ] },
    { id: "s26", key: "grove-amber-cleft", level: 39, x: 7120, y: 1100, members: [
      { id: "l31", key: "grove-amber-cleft", level: 39, x: 7120, y: 1100 },
    ] },
    { id: "s27", key: "mill-wind-kite", level: 35, x: 760, y: 1480, members: [
      { id: "l32", key: "mill-wind-kite", level: 35, x: 760, y: 1480 },
    ] },
    { id: "s28", key: "mill-wind-kite", level: 35, x: 1120, y: 1580, members: [
      { id: "l33", key: "mill-wind-kite", level: 35, x: 1120, y: 1580 },
    ] },
    { id: "s29", key: "mill-wind-kite", level: 35, x: 1180, y: 1890, members: [
      { id: "l34", key: "mill-wind-kite", level: 35, x: 1180, y: 1960 },
      { id: "l35", key: "mill-wind-kite", level: 35, x: 1180, y: 1820 },
    ] },
    { id: "s30", key: "mill-wind-kite", level: 34, x: 1600, y: 1680, members: [
      { id: "l36", key: "mill-wind-kite", level: 34, x: 1600, y: 1680 },
    ] },
    { id: "s31", key: "mill-dew-lynx", level: 35, x: 2080, y: 1560, members: [
      { id: "l37", key: "mill-dew-lynx", level: 35, x: 2080, y: 1560 },
    ] },
    { id: "s32", key: "mill-dew-lynx", level: 35, x: 2700, y: 1500, members: [
      { id: "l38", key: "mill-dew-lynx", level: 35, x: 2700, y: 1500 },
    ] },
    { id: "s33", key: "mill-dew-lynx", level: 36, x: 2820, y: 2120, members: [
      { id: "l39", key: "mill-dew-lynx", level: 36, x: 2820, y: 2120 },
    ] },
    { id: "s34", key: "grove-amber-cleft", level: 39, x: 6300, y: 1540, members: [
      { id: "l40", key: "grove-amber-cleft", level: 39, x: 6300, y: 1540 },
    ] },
    { id: "s35", key: "grove-amber-cleft", level: 39, x: 6500, y: 1820, members: [
      { id: "l41", key: "grove-amber-cleft", level: 39, x: 6500, y: 1820 },
    ] },
    { id: "s36", key: "grove-birch-whistler", level: 38, x: 1000, y: 2800, members: [
      { id: "l42", key: "grove-birch-whistler", level: 38, x: 1000, y: 2800 },
    ] },
    { id: "s37", key: "mill-dew-lynx", level: 35, x: 1360, y: 2490, members: [
      { id: "l43", key: "mill-dew-lynx", level: 35, x: 1320, y: 2440 },
      { id: "l44", key: "mill-dew-lynx", level: 35, x: 1400, y: 2540 },
    ] },
    { id: "s38", key: "grove-birch-whistler", level: 38, x: 1710, y: 2640, members: [
      { id: "l45", key: "grove-birch-whistler", level: 38, x: 1780, y: 2640 },
      { id: "l46", key: "grove-birch-whistler", level: 38, x: 1640, y: 2640 },
    ] },
    { id: "s39", key: "mill-dew-lynx", level: 36, x: 2100, y: 2220, members: [
      { id: "l47", key: "mill-dew-lynx", level: 36, x: 2100, y: 2220 },
    ] },
    { id: "s40", key: "mill-dew-lynx", level: 36, x: 2100, y: 2780, members: [
      { id: "l48", key: "mill-dew-lynx", level: 36, x: 2100, y: 2780 },
    ] },
    { id: "s41", key: "mill-dew-lynx", level: 36, x: 2900, y: 2330, members: [
      { id: "l49", key: "mill-dew-lynx", level: 36, x: 2900, y: 2400 },
      { id: "l50", key: "mill-dew-lynx", level: 36, x: 2900, y: 2260 },
    ] },
    { id: "s42", key: "mill-dew-lynx", level: 35, x: 3060, y: 2680, members: [
      { id: "l51", key: "mill-dew-lynx", level: 35, x: 3060, y: 2680 },
    ] },
    { id: "s43", key: "mill-dew-lynx", level: 35, x: 3180, y: 2280, members: [
      { id: "l52", key: "mill-dew-lynx", level: 35, x: 3180, y: 2280 },
    ] },
    { id: "s44", key: "mill-dew-lynx", level: 35, x: 3460, y: 2320, members: [
      { id: "l53", key: "mill-dew-lynx", level: 35, x: 3460, y: 2320 },
    ] },
    { id: "s45", key: "grove-birch-whistler", level: 38, x: 3460, y: 2840, members: [
      { id: "l54", key: "grove-birch-whistler", level: 38, x: 3460, y: 2840 },
    ] },
    { id: "s46", key: "grove-timber-sawyer", level: 38, x: 3540, y: 2560, members: [
      { id: "l55", key: "grove-timber-sawyer", level: 38, x: 3540, y: 2560 },
    ] },
    { id: "s47", key: "grove-timber-sawyer", level: 38, x: 3780, y: 2820, members: [
      { id: "l56", key: "grove-timber-sawyer", level: 38, x: 3780, y: 2820 },
    ] },
    { id: "s48", key: "mill-dew-lynx", level: 35, x: 3800, y: 2320, members: [
      { id: "l57", key: "mill-dew-lynx", level: 35, x: 3800, y: 2320 },
    ] },
    { id: "s49", key: "grove-goldfish-bell", level: 37, x: 3990, y: 2620, members: [
      { id: "l58", key: "grove-goldfish-bell", level: 37, x: 4060, y: 2620 },
      { id: "l59", key: "grove-goldfish-bell", level: 37, x: 3920, y: 2620 },
    ] },
    { id: "s50", key: "grove-goldfish-bell", level: 37, x: 4370, y: 2340, members: [
      { id: "l60", key: "grove-goldfish-bell", level: 37, x: 4440, y: 2340 },
      { id: "l61", key: "grove-goldfish-bell", level: 37, x: 4300, y: 2340 },
    ] },
    { id: "s51", key: "grove-timber-sawyer", level: 38, x: 4540, y: 2780, members: [
      { id: "l62", key: "grove-timber-sawyer", level: 38, x: 4540, y: 2780 },
    ] },
    { id: "s52", key: "grove-timber-sawyer", level: 39, x: 4840, y: 2440, members: [
      { id: "l63", key: "grove-timber-sawyer", level: 39, x: 4900, y: 2420 },
      { id: "l64", key: "grove-timber-sawyer", level: 39, x: 4780, y: 2460 },
    ] },
    { id: "s53", key: "grove-timber-sawyer", level: 39, x: 5280, y: 2440, members: [
      { id: "l65", key: "grove-timber-sawyer", level: 39, x: 5280, y: 2440 },
    ] },
    { id: "s54", key: "grove-timber-sawyer", level: 39, x: 5360, y: 2780, members: [
      { id: "l66", key: "grove-timber-sawyer", level: 39, x: 5360, y: 2780 },
    ] },
    { id: "s55", key: "grove-timber-sawyer", level: 39, x: 5580, y: 2420, members: [
      { id: "l67", key: "grove-timber-sawyer", level: 39, x: 5580, y: 2420 },
    ] },
    { id: "s56", key: "grove-timber-sawyer", level: 39, x: 5780, y: 2760, members: [
      { id: "l68", key: "grove-timber-sawyer", level: 39, x: 5780, y: 2760 },
    ] },
    { id: "s57", key: "grove-amber-cleft", level: 39, x: 5860, y: 2460, members: [
      { id: "l69", key: "grove-amber-cleft", level: 39, x: 5860, y: 2460 },
    ] },
    { id: "s58", key: "grove-amber-cleft", level: 39, x: 6160, y: 2440, members: [
      { id: "l70", key: "grove-amber-cleft", level: 39, x: 6160, y: 2440 },
    ] },
    { id: "s59", key: "grove-amber-cleft", level: 39, x: 6550, y: 2180, members: [
      { id: "l71", key: "grove-amber-cleft", level: 39, x: 6480, y: 2180 },
      { id: "l72", key: "grove-amber-cleft", level: 39, x: 6620, y: 2180 },
    ] },
    { id: "s60", key: "grove-birch-whistler", level: 38, x: 940, y: 3200, members: [
      { id: "l73", key: "grove-birch-whistler", level: 38, x: 940, y: 3200 },
    ] },
    { id: "s61", key: "grove-birch-whistler", level: 38, x: 1020, y: 3460, members: [
      { id: "l74", key: "grove-birch-whistler", level: 38, x: 1020, y: 3460 },
    ] },
    { id: "s62", key: "grove-birch-whistler", level: 38, x: 1400, y: 2900, members: [
      { id: "l75", key: "grove-birch-whistler", level: 38, x: 1400, y: 2900 },
    ] },
    { id: "s63", key: "grove-birch-whistler", level: 38, x: 1420, y: 3230, members: [
      { id: "l76", key: "grove-birch-whistler", level: 38, x: 1420, y: 3300 },
      { id: "l77", key: "grove-birch-whistler", level: 38, x: 1420, y: 3160 },
    ] },
    { id: "s64", key: "grove-birch-whistler", level: 38, x: 1860, y: 3100, members: [
      { id: "l78", key: "grove-birch-whistler", level: 38, x: 1860, y: 3100 },
    ] },
    { id: "s65", key: "grove-birch-whistler", level: 38, x: 1980, y: 3270, members: [
      { id: "l79", key: "grove-birch-whistler", level: 38, x: 1980, y: 3340 },
      { id: "l80", key: "grove-birch-whistler", level: 38, x: 1980, y: 3200 },
    ] },
    { id: "s66", key: "mill-dew-lynx", level: 35, x: 2900, y: 3060, members: [
      { id: "l81", key: "mill-dew-lynx", level: 35, x: 2900, y: 3060 },
    ] },
    { id: "s67", key: "grove-birch-whistler", level: 38, x: 3160, y: 3370, members: [
      { id: "l82", key: "grove-birch-whistler", level: 38, x: 3160, y: 3440 },
      { id: "l83", key: "grove-birch-whistler", level: 38, x: 3160, y: 3300 },
    ] },
    { id: "s68", key: "grove-birch-whistler", level: 38, x: 3360, y: 3100, members: [
      { id: "l84", key: "grove-birch-whistler", level: 38, x: 3360, y: 3100 },
    ] },
    { id: "s69", key: "grove-birch-whistler", level: 38, x: 3540, y: 3440, members: [
      { id: "l85", key: "grove-birch-whistler", level: 38, x: 3540, y: 3440 },
    ] },
    { id: "s70", key: "grove-timber-sawyer", level: 38, x: 3900, y: 3540, members: [
      { id: "l86", key: "grove-timber-sawyer", level: 38, x: 3900, y: 3540 },
    ] },
    { id: "s71", key: "grove-timber-sawyer", level: 38, x: 4600, y: 3400, members: [
      { id: "l87", key: "grove-timber-sawyer", level: 38, x: 4600, y: 3400 },
    ] },
    { id: "s72", key: "grove-timber-sawyer", level: 39, x: 4740, y: 3160, members: [
      { id: "l88", key: "grove-timber-sawyer", level: 39, x: 4740, y: 3160 },
    ] },
    { id: "s73", key: "grove-timber-sawyer", level: 39, x: 5010, y: 3380, members: [
      { id: "l89", key: "grove-timber-sawyer", level: 39, x: 5080, y: 3380 },
      { id: "l90", key: "grove-timber-sawyer", level: 39, x: 4940, y: 3380 },
    ] },
    { id: "s74", key: "grove-timber-sawyer", level: 39, x: 5340, y: 3520, members: [
      { id: "l91", key: "grove-timber-sawyer", level: 39, x: 5340, y: 3520 },
    ] },
    { id: "s75", key: "grove-timber-sawyer", level: 39, x: 5970, y: 3230, members: [
      { id: "l92", key: "grove-timber-sawyer", level: 39, x: 5960, y: 3180 },
      { id: "l93", key: "grove-timber-sawyer", level: 39, x: 5980, y: 3280 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 39, x: 6180, y: 3340, members: [
      { id: "l94", key: "grove-timber-sawyer", level: 39, x: 6180, y: 3340 },
    ] },
    { id: "s77", key: "grove-timber-sawyer", level: 39, x: 6540, y: 3500, members: [
      { id: "l95", key: "grove-timber-sawyer", level: 39, x: 6540, y: 3500 },
    ] },
    { id: "s78", key: "grove-amber-cleft", level: 39, x: 6680, y: 3060, members: [
      { id: "l96", key: "grove-amber-cleft", level: 39, x: 6680, y: 3060 },
    ] },
    { id: "s79", key: "grove-amber-cleft", level: 39, x: 6960, y: 3340, members: [
      { id: "l97", key: "grove-amber-cleft", level: 39, x: 6960, y: 3340 },
    ] },
    { id: "s80", key: "grove-birch-whistler", level: 38, x: 1160, y: 3700, members: [
      { id: "l98", key: "grove-birch-whistler", level: 38, x: 1160, y: 3700 },
    ] },
    { id: "s81", key: "grove-birch-whistler", level: 38, x: 2110, y: 3660, members: [
      { id: "l99", key: "grove-birch-whistler", level: 38, x: 2140, y: 3720 },
      { id: "l100", key: "grove-birch-whistler", level: 38, x: 2080, y: 3600 },
    ] },
    { id: "s82", key: "grove-birch-whistler", level: 38, x: 2480, y: 3800, members: [
      { id: "l101", key: "grove-birch-whistler", level: 38, x: 2480, y: 3800 },
    ] },
    { id: "s83", key: "grove-birch-whistler", level: 38, x: 3280, y: 3780, members: [
      { id: "l102", key: "grove-birch-whistler", level: 38, x: 3280, y: 3780 },
    ] },
    { id: "s84", key: "grove-timber-sawyer", level: 38, x: 3740, y: 3820, members: [
      { id: "l103", key: "grove-timber-sawyer", level: 38, x: 3740, y: 3820 },
    ] },
    { id: "s85", key: "grove-timber-sawyer", level: 38, x: 4200, y: 3640, members: [
      { id: "l104", key: "grove-timber-sawyer", level: 38, x: 4200, y: 3640 },
    ] },
    { id: "s86", key: "grove-timber-sawyer", level: 38, x: 4480, y: 3820, members: [
      { id: "l105", key: "grove-timber-sawyer", level: 38, x: 4480, y: 3820 },
    ] },
    { id: "s87", key: "grove-timber-sawyer", level: 39, x: 4830, y: 3800, members: [
      { id: "l106", key: "grove-timber-sawyer", level: 39, x: 4900, y: 3800 },
      { id: "l107", key: "grove-timber-sawyer", level: 39, x: 4760, y: 3800 },
    ] },
    { id: "s88", key: "grove-timber-sawyer", level: 39, x: 6700, y: 3800, members: [
      { id: "l108", key: "grove-timber-sawyer", level: 39, x: 6700, y: 3800 },
    ] },
  ],
  // sun-ruins-01: 102 ตัว (เดี่ยว 66 · คู่ 18) · รวมกับฝูง 83 = 185
  "sun-ruins-01": [
    { id: "s1", key: "stairs-gale-hawk", level: 18, x: 420, y: 480, members: [
      { id: "l1", key: "stairs-gale-hawk", level: 18, x: 420, y: 480 },
    ] },
    { id: "s2", key: "stairs-gale-hawk", level: 18, x: 580, y: 700, members: [
      { id: "l2", key: "stairs-gale-hawk", level: 18, x: 580, y: 700 },
    ] },
    { id: "s3", key: "maple-fang", level: 17, x: 2820, y: 440, members: [
      { id: "l3", key: "maple-fang", level: 17, x: 2820, y: 440 },
    ] },
    { id: "s4", key: "maple-fang", level: 17, x: 3110, y: 640, members: [
      { id: "l4", key: "maple-fang", level: 17, x: 3040, y: 640 },
      { id: "l5", key: "maple-fang", level: 17, x: 3180, y: 640 },
    ] },
    { id: "s5", key: "maple-fang", level: 17, x: 3220, y: 480, members: [
      { id: "l6", key: "maple-fang", level: 17, x: 3220, y: 480 },
    ] },
    { id: "s6", key: "maple-fang", level: 17, x: 3420, y: 700, members: [
      { id: "l7", key: "maple-fang", level: 17, x: 3420, y: 700 },
    ] },
    { id: "s7", key: "maple-fang", level: 16, x: 3600, y: 460, members: [
      { id: "l8", key: "maple-fang", level: 16, x: 3600, y: 460 },
    ] },
    { id: "s8", key: "maple-fang", level: 16, x: 3980, y: 440, members: [
      { id: "l9", key: "maple-fang", level: 16, x: 3980, y: 440 },
    ] },
    { id: "s9", key: "maple-fang", level: 16, x: 4210, y: 440, members: [
      { id: "l10", key: "maple-fang", level: 16, x: 4280, y: 440 },
      { id: "l11", key: "maple-fang", level: 16, x: 4140, y: 440 },
    ] },
    { id: "s10", key: "maple-fang", level: 16, x: 4460, y: 640, members: [
      { id: "l12", key: "maple-fang", level: 16, x: 4460, y: 640 },
    ] },
    { id: "s11", key: "slate-pangolin", level: 15, x: 6360, y: 440, members: [
      { id: "l13", key: "slate-pangolin", level: 15, x: 6360, y: 440 },
    ] },
    { id: "s12", key: "slate-pangolin", level: 15, x: 6680, y: 460, members: [
      { id: "l14", key: "slate-pangolin", level: 15, x: 6680, y: 460 },
    ] },
    { id: "s13", key: "stairs-gale-hawk", level: 18, x: 580, y: 980, members: [
      { id: "l15", key: "stairs-gale-hawk", level: 18, x: 580, y: 980 },
    ] },
    { id: "s14", key: "stairs-gale-hawk", level: 18, x: 1320, y: 1320, members: [
      { id: "l16", key: "stairs-gale-hawk", level: 18, x: 1320, y: 1320 },
    ] },
    { id: "s15", key: "stairs-gale-hawk", level: 18, x: 1940, y: 1280, members: [
      { id: "l17", key: "stairs-gale-hawk", level: 18, x: 1920, y: 1220 },
      { id: "l18", key: "stairs-gale-hawk", level: 18, x: 1960, y: 1340 },
    ] },
    { id: "s16", key: "maple-fang", level: 16, x: 3810, y: 880, members: [
      { id: "l19", key: "maple-fang", level: 16, x: 3780, y: 940 },
      { id: "l20", key: "maple-fang", level: 16, x: 3840, y: 820 },
    ] },
    { id: "s17", key: "slate-pangolin", level: 15, x: 4960, y: 1380, members: [
      { id: "l21", key: "slate-pangolin", level: 15, x: 4960, y: 1380 },
    ] },
    { id: "s18", key: "slate-pangolin", level: 15, x: 5320, y: 1180, members: [
      { id: "l22", key: "slate-pangolin", level: 15, x: 5320, y: 1180 },
    ] },
    { id: "s19", key: "log-grub", level: 14, x: 5580, y: 1280, members: [
      { id: "l23", key: "log-grub", level: 14, x: 5580, y: 1280 },
    ] },
    { id: "s20", key: "log-grub", level: 14, x: 5820, y: 1140, members: [
      { id: "l24", key: "log-grub", level: 14, x: 5820, y: 1140 },
    ] },
    { id: "s21", key: "log-grub", level: 14, x: 6680, y: 980, members: [
      { id: "l25", key: "log-grub", level: 14, x: 6680, y: 980 },
    ] },
    { id: "s22", key: "stairs-gale-hawk", level: 18, x: 460, y: 1480, members: [
      { id: "l26", key: "stairs-gale-hawk", level: 18, x: 460, y: 1480 },
    ] },
    { id: "s23", key: "stairs-gale-hawk", level: 18, x: 720, y: 1490, members: [
      { id: "l27", key: "stairs-gale-hawk", level: 18, x: 720, y: 1420 },
      { id: "l28", key: "stairs-gale-hawk", level: 18, x: 720, y: 1560 },
    ] },
    { id: "s24", key: "stairs-gale-hawk", level: 18, x: 970, y: 1600, members: [
      { id: "l29", key: "stairs-gale-hawk", level: 18, x: 1040, y: 1600 },
      { id: "l30", key: "stairs-gale-hawk", level: 18, x: 900, y: 1600 },
    ] },
    { id: "s25", key: "stairs-gale-hawk", level: 18, x: 1320, y: 1640, members: [
      { id: "l31", key: "stairs-gale-hawk", level: 18, x: 1320, y: 1640 },
    ] },
    { id: "s26", key: "stairs-wavefin-viper", level: 18, x: 1580, y: 1980, members: [
      { id: "l32", key: "stairs-wavefin-viper", level: 18, x: 1580, y: 1980 },
    ] },
    { id: "s27", key: "stairs-wavefin-viper", level: 18, x: 1840, y: 1960, members: [
      { id: "l33", key: "stairs-wavefin-viper", level: 18, x: 1840, y: 1960 },
    ] },
    { id: "s28", key: "stairs-wavefin-viper", level: 17, x: 2120, y: 1980, members: [
      { id: "l34", key: "stairs-wavefin-viper", level: 17, x: 2120, y: 1980 },
    ] },
    { id: "s29", key: "maple-fang", level: 17, x: 2220, y: 1600, members: [
      { id: "l35", key: "maple-fang", level: 17, x: 2220, y: 1600 },
    ] },
    { id: "s30", key: "stairs-ringtail-civet", level: 16, x: 3500, y: 1980, members: [
      { id: "l36", key: "stairs-ringtail-civet", level: 16, x: 3500, y: 1980 },
    ] },
    { id: "s31", key: "stairs-ringtail-civet", level: 16, x: 3680, y: 2120, members: [
      { id: "l37", key: "stairs-ringtail-civet", level: 16, x: 3680, y: 2120 },
    ] },
    { id: "s32", key: "maple-fang", level: 16, x: 3760, y: 1460, members: [
      { id: "l38", key: "maple-fang", level: 16, x: 3760, y: 1460 },
    ] },
    { id: "s33", key: "slate-pangolin", level: 15, x: 3900, y: 1840, members: [
      { id: "l39", key: "slate-pangolin", level: 15, x: 3900, y: 1840 },
    ] },
    { id: "s34", key: "slate-pangolin", level: 15, x: 3920, y: 2140, members: [
      { id: "l40", key: "slate-pangolin", level: 15, x: 3920, y: 2140 },
    ] },
    { id: "s35", key: "slate-pangolin", level: 15, x: 4080, y: 1460, members: [
      { id: "l41", key: "slate-pangolin", level: 15, x: 4080, y: 1460 },
    ] },
    { id: "s36", key: "slate-pangolin", level: 15, x: 4240, y: 2080, members: [
      { id: "l42", key: "slate-pangolin", level: 15, x: 4240, y: 2080 },
    ] },
    { id: "s37", key: "slate-pangolin", level: 15, x: 4450, y: 2100, members: [
      { id: "l43", key: "slate-pangolin", level: 15, x: 4520, y: 2100 },
      { id: "l44", key: "slate-pangolin", level: 15, x: 4380, y: 2100 },
    ] },
    { id: "s38", key: "slate-pangolin", level: 15, x: 4920, y: 1920, members: [
      { id: "l45", key: "slate-pangolin", level: 15, x: 4920, y: 1920 },
    ] },
    { id: "s39", key: "slate-pangolin", level: 15, x: 4990, y: 1720, members: [
      { id: "l46", key: "slate-pangolin", level: 15, x: 5020, y: 1660 },
      { id: "l47", key: "slate-pangolin", level: 15, x: 4960, y: 1780 },
    ] },
    { id: "s40", key: "log-grub", level: 14, x: 6050, y: 1460, members: [
      { id: "l48", key: "log-grub", level: 14, x: 5980, y: 1460 },
      { id: "l49", key: "log-grub", level: 14, x: 6120, y: 1460 },
    ] },
    { id: "s41", key: "stairs-wavefin-viper", level: 18, x: 420, y: 2600, members: [
      { id: "l50", key: "stairs-wavefin-viper", level: 18, x: 420, y: 2600 },
    ] },
    { id: "s42", key: "stairs-wavefin-viper", level: 18, x: 460, y: 2310, members: [
      { id: "l51", key: "stairs-wavefin-viper", level: 18, x: 460, y: 2380 },
      { id: "l52", key: "stairs-wavefin-viper", level: 18, x: 460, y: 2240 },
    ] },
    { id: "s43", key: "stairs-wavefin-viper", level: 18, x: 680, y: 2460, members: [
      { id: "l53", key: "stairs-wavefin-viper", level: 18, x: 680, y: 2460 },
    ] },
    { id: "s44", key: "stairs-wavefin-viper", level: 18, x: 900, y: 2580, members: [
      { id: "l54", key: "stairs-wavefin-viper", level: 18, x: 900, y: 2580 },
    ] },
    { id: "s45", key: "stairs-wavefin-viper", level: 18, x: 1140, y: 2440, members: [
      { id: "l55", key: "stairs-wavefin-viper", level: 18, x: 1140, y: 2440 },
    ] },
    { id: "s46", key: "stairs-wavefin-viper", level: 18, x: 1440, y: 2320, members: [
      { id: "l56", key: "stairs-wavefin-viper", level: 18, x: 1440, y: 2320 },
    ] },
    { id: "s47", key: "stairs-wavefin-viper", level: 18, x: 1700, y: 2180, members: [
      { id: "l57", key: "stairs-wavefin-viper", level: 18, x: 1700, y: 2180 },
    ] },
    { id: "s48", key: "stairs-wavefin-viper", level: 17, x: 1820, y: 2440, members: [
      { id: "l58", key: "stairs-wavefin-viper", level: 17, x: 1820, y: 2440 },
    ] },
    { id: "s49", key: "stairs-wavefin-viper", level: 17, x: 1960, y: 2180, members: [
      { id: "l59", key: "stairs-wavefin-viper", level: 17, x: 1960, y: 2180 },
    ] },
    { id: "s50", key: "stairs-wavefin-viper", level: 17, x: 2380, y: 2180, members: [
      { id: "l60", key: "stairs-wavefin-viper", level: 17, x: 2380, y: 2180 },
    ] },
    { id: "s51", key: "stairs-ringtail-civet", level: 17, x: 2670, y: 2420, members: [
      { id: "l61", key: "stairs-ringtail-civet", level: 17, x: 2740, y: 2420 },
      { id: "l62", key: "stairs-ringtail-civet", level: 17, x: 2600, y: 2420 },
    ] },
    { id: "s52", key: "stairs-ringtail-civet", level: 17, x: 3060, y: 2580, members: [
      { id: "l63", key: "stairs-ringtail-civet", level: 17, x: 3060, y: 2580 },
    ] },
    { id: "s53", key: "stairs-ringtail-civet", level: 16, x: 3450, y: 2300, members: [
      { id: "l64", key: "stairs-ringtail-civet", level: 16, x: 3380, y: 2300 },
      { id: "l65", key: "stairs-ringtail-civet", level: 16, x: 3520, y: 2300 },
    ] },
    { id: "s54", key: "stairs-ringtail-civet", level: 16, x: 3820, y: 2460, members: [
      { id: "l66", key: "stairs-ringtail-civet", level: 16, x: 3820, y: 2460 },
    ] },
    { id: "s55", key: "log-grub", level: 14, x: 6440, y: 2720, members: [
      { id: "l67", key: "log-grub", level: 14, x: 6440, y: 2720 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 6680, y: 2860, members: [
      { id: "l68", key: "log-grub", level: 14, x: 6680, y: 2860 },
    ] },
    { id: "s57", key: "stairs-wavefin-viper", level: 18, x: 440, y: 3220, members: [
      { id: "l69", key: "stairs-wavefin-viper", level: 18, x: 440, y: 3220 },
    ] },
    { id: "s58", key: "stairs-wavefin-viper", level: 18, x: 440, y: 3500, members: [
      { id: "l70", key: "stairs-wavefin-viper", level: 18, x: 440, y: 3500 },
    ] },
    { id: "s59", key: "stairs-wavefin-viper", level: 18, x: 580, y: 2910, members: [
      { id: "l71", key: "stairs-wavefin-viper", level: 18, x: 580, y: 2840 },
      { id: "l72", key: "stairs-wavefin-viper", level: 18, x: 580, y: 2980 },
    ] },
    { id: "s60", key: "stairs-wavefin-viper", level: 18, x: 660, y: 3400, members: [
      { id: "l73", key: "stairs-wavefin-viper", level: 18, x: 660, y: 3400 },
    ] },
    { id: "s61", key: "stairs-wavefin-viper", level: 18, x: 820, y: 3240, members: [
      { id: "l74", key: "stairs-wavefin-viper", level: 18, x: 820, y: 3240 },
    ] },
    { id: "s62", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2980, members: [
      { id: "l75", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2980 },
    ] },
    { id: "s63", key: "stairs-wavefin-viper", level: 18, x: 970, y: 3500, members: [
      { id: "l76", key: "stairs-wavefin-viper", level: 18, x: 1040, y: 3500 },
      { id: "l77", key: "stairs-wavefin-viper", level: 18, x: 900, y: 3500 },
    ] },
    { id: "s64", key: "stairs-wavefin-viper", level: 18, x: 1400, y: 3480, members: [
      { id: "l78", key: "stairs-wavefin-viper", level: 18, x: 1400, y: 3480 },
    ] },
    { id: "s65", key: "stairs-wavefin-viper", level: 18, x: 1800, y: 3440, members: [
      { id: "l79", key: "stairs-wavefin-viper", level: 18, x: 1800, y: 3440 },
    ] },
    { id: "s66", key: "stairs-wavefin-viper", level: 18, x: 2000, y: 3340, members: [
      { id: "l80", key: "stairs-wavefin-viper", level: 18, x: 2000, y: 3340 },
    ] },
    { id: "s67", key: "stairs-wavefin-viper", level: 18, x: 2200, y: 3480, members: [
      { id: "l81", key: "stairs-wavefin-viper", level: 18, x: 2200, y: 3480 },
    ] },
    { id: "s68", key: "stairs-wavefin-viper", level: 18, x: 2260, y: 3220, members: [
      { id: "l82", key: "stairs-wavefin-viper", level: 18, x: 2260, y: 3220 },
    ] },
    { id: "s69", key: "stairs-ringtail-civet", level: 17, x: 2500, y: 3080, members: [
      { id: "l83", key: "stairs-ringtail-civet", level: 17, x: 2500, y: 3080 },
    ] },
    { id: "s70", key: "stairs-ringtail-civet", level: 17, x: 2590, y: 3380, members: [
      { id: "l84", key: "stairs-ringtail-civet", level: 17, x: 2660, y: 3380 },
      { id: "l85", key: "stairs-ringtail-civet", level: 17, x: 2520, y: 3380 },
    ] },
    { id: "s71", key: "stairs-ringtail-civet", level: 17, x: 2620, y: 2890, members: [
      { id: "l86", key: "stairs-ringtail-civet", level: 17, x: 2620, y: 2820 },
      { id: "l87", key: "stairs-ringtail-civet", level: 17, x: 2620, y: 2960 },
    ] },
    { id: "s72", key: "stairs-ringtail-civet", level: 17, x: 3010, y: 3490, members: [
      { id: "l88", key: "stairs-ringtail-civet", level: 17, x: 3060, y: 3480 },
      { id: "l89", key: "stairs-ringtail-civet", level: 17, x: 2960, y: 3500 },
    ] },
    { id: "s73", key: "stairs-ringtail-civet", level: 17, x: 3360, y: 3500, members: [
      { id: "l90", key: "stairs-ringtail-civet", level: 17, x: 3360, y: 3500 },
    ] },
    { id: "s74", key: "stairs-ringtail-civet", level: 17, x: 3400, y: 3140, members: [
      { id: "l91", key: "stairs-ringtail-civet", level: 17, x: 3400, y: 3140 },
    ] },
    { id: "s75", key: "stairs-ringtail-civet", level: 16, x: 3680, y: 3410, members: [
      { id: "l92", key: "stairs-ringtail-civet", level: 16, x: 3680, y: 3480 },
      { id: "l93", key: "stairs-ringtail-civet", level: 16, x: 3680, y: 3340 },
    ] },
    { id: "s76", key: "stairs-ringtail-civet", level: 16, x: 3820, y: 3060, members: [
      { id: "l94", key: "stairs-ringtail-civet", level: 16, x: 3820, y: 3060 },
    ] },
    { id: "s77", key: "stairs-ringtail-civet", level: 16, x: 4300, y: 3060, members: [
      { id: "l95", key: "stairs-ringtail-civet", level: 16, x: 4300, y: 3060 },
    ] },
    { id: "s78", key: "stairs-ringtail-civet", level: 16, x: 4480, y: 3360, members: [
      { id: "l96", key: "stairs-ringtail-civet", level: 16, x: 4480, y: 3360 },
    ] },
    { id: "s79", key: "stairs-ringtail-civet", level: 16, x: 5000, y: 3500, members: [
      { id: "l97", key: "stairs-ringtail-civet", level: 16, x: 5000, y: 3500 },
    ] },
    { id: "s80", key: "log-grub", level: 14, x: 5180, y: 3180, members: [
      { id: "l98", key: "log-grub", level: 14, x: 5180, y: 3180 },
    ] },
    { id: "s81", key: "log-grub", level: 15, x: 5520, y: 3320, members: [
      { id: "l99", key: "log-grub", level: 15, x: 5520, y: 3320 },
    ] },
    { id: "s82", key: "log-grub", level: 15, x: 5640, y: 3080, members: [
      { id: "l100", key: "log-grub", level: 15, x: 5640, y: 3080 },
    ] },
    { id: "s83", key: "log-grub", level: 15, x: 5800, y: 3280, members: [
      { id: "l101", key: "log-grub", level: 15, x: 5800, y: 3280 },
    ] },
    { id: "s84", key: "log-grub", level: 15, x: 6020, y: 3460, members: [
      { id: "l102", key: "log-grub", level: 15, x: 6020, y: 3460 },
    ] },
  ],
  // thunder-plateau-01: 116 ตัว (เดี่ยว 74 · คู่ 21) · รวมกับฝูง 95 = 211
  "thunder-plateau-01": [
    { id: "s1", key: "camp-gale-wheel", level: 29, x: 870, y: 480, members: [
      { id: "l1", key: "camp-gale-wheel", level: 29, x: 870, y: 480 },
    ] },
    { id: "s2", key: "camp-gale-wheel", level: 29, x: 1900, y: 680, members: [
      { id: "l2", key: "camp-gale-wheel", level: 29, x: 1830, y: 680 },
      { id: "l3", key: "camp-gale-wheel", level: 29, x: 1970, y: 680 },
    ] },
    { id: "s3", key: "camp-gale-wheel", level: 29, x: 2150, y: 690, members: [
      { id: "l4", key: "camp-gale-wheel", level: 29, x: 2150, y: 760 },
      { id: "l5", key: "camp-gale-wheel", level: 29, x: 2150, y: 620 },
    ] },
    { id: "s4", key: "camp-provision-rat", level: 27, x: 2370, y: 300, members: [
      { id: "l6", key: "camp-provision-rat", level: 27, x: 2370, y: 300 },
    ] },
    { id: "s5", key: "camp-provision-rat", level: 27, x: 2410, y: 620, members: [
      { id: "l7", key: "camp-provision-rat", level: 27, x: 2410, y: 620 },
    ] },
    { id: "s6", key: "camp-provision-rat", level: 27, x: 2670, y: 320, members: [
      { id: "l8", key: "camp-provision-rat", level: 27, x: 2670, y: 320 },
    ] },
    { id: "s7", key: "camp-provision-rat", level: 27, x: 2690, y: 620, members: [
      { id: "l9", key: "camp-provision-rat", level: 27, x: 2690, y: 620 },
    ] },
    { id: "s8", key: "camp-provision-rat", level: 27, x: 2970, y: 300, members: [
      { id: "l10", key: "camp-provision-rat", level: 27, x: 2970, y: 300 },
    ] },
    { id: "s9", key: "camp-provision-rat", level: 28, x: 4030, y: 520, members: [
      { id: "l11", key: "camp-provision-rat", level: 28, x: 4030, y: 520 },
    ] },
    { id: "s10", key: "camp-provision-rat", level: 28, x: 4970, y: 300, members: [
      { id: "l12", key: "camp-provision-rat", level: 28, x: 4970, y: 300 },
    ] },
    { id: "s11", key: "mill-shale-gecko", level: 31, x: 5350, y: 500, members: [
      { id: "l13", key: "mill-shale-gecko", level: 31, x: 5350, y: 500 },
    ] },
    { id: "s12", key: "mill-shale-gecko", level: 31, x: 5770, y: 570, members: [
      { id: "l14", key: "mill-shale-gecko", level: 31, x: 5770, y: 640 },
      { id: "l15", key: "mill-shale-gecko", level: 31, x: 5770, y: 500 },
    ] },
    { id: "s13", key: "mill-shale-gecko", level: 32, x: 6610, y: 300, members: [
      { id: "l16", key: "mill-shale-gecko", level: 32, x: 6610, y: 300 },
    ] },
    { id: "s14", key: "camp-gale-wheel", level: 29, x: 720, y: 1220, members: [
      { id: "l17", key: "camp-gale-wheel", level: 29, x: 650, y: 1220 },
      { id: "l18", key: "camp-gale-wheel", level: 29, x: 790, y: 1220 },
    ] },
    { id: "s15", key: "camp-gale-wheel", level: 29, x: 940, y: 1000, members: [
      { id: "l19", key: "camp-gale-wheel", level: 29, x: 1010, y: 1000 },
      { id: "l20", key: "camp-gale-wheel", level: 29, x: 870, y: 1000 },
    ] },
    { id: "s16", key: "camp-gale-wheel", level: 30, x: 1140, y: 1320, members: [
      { id: "l21", key: "camp-gale-wheel", level: 30, x: 1210, y: 1320 },
      { id: "l22", key: "camp-gale-wheel", level: 30, x: 1070, y: 1320 },
    ] },
    { id: "s17", key: "camp-gale-wheel", level: 29, x: 1250, y: 840, members: [
      { id: "l23", key: "camp-gale-wheel", level: 29, x: 1250, y: 840 },
    ] },
    { id: "s18", key: "camp-gale-wheel", level: 30, x: 2050, y: 1140, members: [
      { id: "l24", key: "camp-gale-wheel", level: 30, x: 2050, y: 1140 },
    ] },
    { id: "s19", key: "camp-provision-rat", level: 27, x: 2870, y: 900, members: [
      { id: "l25", key: "camp-provision-rat", level: 27, x: 2870, y: 900 },
    ] },
    { id: "s20", key: "camp-provision-rat", level: 27, x: 3170, y: 760, members: [
      { id: "l26", key: "camp-provision-rat", level: 27, x: 3170, y: 760 },
    ] },
    { id: "s21", key: "camp-provision-rat", level: 27, x: 3890, y: 880, members: [
      { id: "l27", key: "camp-provision-rat", level: 27, x: 3890, y: 880 },
    ] },
    { id: "s22", key: "camp-provision-rat", level: 28, x: 4350, y: 860, members: [
      { id: "l28", key: "camp-provision-rat", level: 28, x: 4350, y: 860 },
    ] },
    { id: "s23", key: "camp-provision-rat", level: 27, x: 4710, y: 1240, members: [
      { id: "l29", key: "camp-provision-rat", level: 27, x: 4710, y: 1240 },
    ] },
    { id: "s24", key: "camp-provision-rat", level: 28, x: 4750, y: 860, members: [
      { id: "l30", key: "camp-provision-rat", level: 28, x: 4750, y: 860 },
    ] },
    { id: "s25", key: "mill-shale-gecko", level: 31, x: 5070, y: 1220, members: [
      { id: "l31", key: "mill-shale-gecko", level: 31, x: 5070, y: 1220 },
    ] },
    { id: "s26", key: "mill-shale-gecko", level: 31, x: 5170, y: 840, members: [
      { id: "l32", key: "mill-shale-gecko", level: 31, x: 5170, y: 840 },
    ] },
    { id: "s27", key: "mill-shale-gecko", level: 31, x: 5370, y: 1400, members: [
      { id: "l33", key: "mill-shale-gecko", level: 31, x: 5370, y: 1400 },
    ] },
    { id: "s28", key: "mill-shale-gecko", level: 31, x: 5530, y: 980, members: [
      { id: "l34", key: "mill-shale-gecko", level: 31, x: 5530, y: 980 },
    ] },
    { id: "s29", key: "mill-shale-gecko", level: 31, x: 6010, y: 980, members: [
      { id: "l35", key: "mill-shale-gecko", level: 31, x: 6010, y: 980 },
    ] },
    { id: "s30", key: "mill-shale-gecko", level: 31, x: 6290, y: 780, members: [
      { id: "l36", key: "mill-shale-gecko", level: 31, x: 6290, y: 780 },
    ] },
    { id: "s31", key: "mill-shale-gecko", level: 32, x: 6350, y: 1240, members: [
      { id: "l37", key: "mill-shale-gecko", level: 32, x: 6350, y: 1240 },
    ] },
    { id: "s32", key: "mill-shale-gecko", level: 32, x: 6630, y: 1160, members: [
      { id: "l38", key: "mill-shale-gecko", level: 32, x: 6630, y: 1160 },
    ] },
    { id: "s33", key: "mill-shale-gecko", level: 32, x: 6790, y: 1400, members: [
      { id: "l39", key: "mill-shale-gecko", level: 32, x: 6790, y: 1400 },
    ] },
    { id: "s34", key: "camp-gale-wheel", level: 30, x: 580, y: 1500, members: [
      { id: "l40", key: "camp-gale-wheel", level: 30, x: 510, y: 1500 },
      { id: "l41", key: "camp-gale-wheel", level: 30, x: 650, y: 1500 },
    ] },
    { id: "s35", key: "camp-gale-wheel", level: 30, x: 1390, y: 2020, members: [
      { id: "l42", key: "camp-gale-wheel", level: 30, x: 1390, y: 2020 },
    ] },
    { id: "s36", key: "camp-gale-wheel", level: 30, x: 1530, y: 1720, members: [
      { id: "l43", key: "camp-gale-wheel", level: 30, x: 1530, y: 1720 },
    ] },
    { id: "s37", key: "camp-pollen-maw", level: 29, x: 1650, y: 2080, members: [
      { id: "l44", key: "camp-pollen-maw", level: 29, x: 1650, y: 2080 },
    ] },
    { id: "s38", key: "camp-gale-wheel", level: 30, x: 1890, y: 1920, members: [
      { id: "l45", key: "camp-gale-wheel", level: 30, x: 1890, y: 1920 },
    ] },
    { id: "s39", key: "camp-gale-wheel", level: 30, x: 2100, y: 1600, members: [
      { id: "l46", key: "camp-gale-wheel", level: 30, x: 2070, y: 1540 },
      { id: "l47", key: "camp-gale-wheel", level: 30, x: 2130, y: 1660 },
    ] },
    { id: "s40", key: "camp-pollen-maw", level: 28, x: 2590, y: 1820, members: [
      { id: "l48", key: "camp-pollen-maw", level: 28, x: 2590, y: 1820 },
    ] },
    { id: "s41", key: "camp-red-bluff-bison", level: 30, x: 2870, y: 2060, members: [
      { id: "l49", key: "camp-red-bluff-bison", level: 30, x: 2870, y: 2060 },
    ] },
    { id: "s42", key: "camp-red-bluff-bison", level: 30, x: 4570, y: 1890, members: [
      { id: "l50", key: "camp-red-bluff-bison", level: 30, x: 4510, y: 1920 },
      { id: "l51", key: "camp-red-bluff-bison", level: 30, x: 4630, y: 1860 },
    ] },
    { id: "s43", key: "camp-coal-pot", level: 30, x: 4900, y: 1860, members: [
      { id: "l52", key: "camp-coal-pot", level: 30, x: 4970, y: 1860 },
      { id: "l53", key: "camp-coal-pot", level: 30, x: 4830, y: 1860 },
    ] },
    { id: "s44", key: "mill-shale-gecko", level: 31, x: 4910, y: 1540, members: [
      { id: "l54", key: "mill-shale-gecko", level: 31, x: 4910, y: 1540 },
    ] },
    { id: "s45", key: "camp-coal-pot", level: 30, x: 5330, y: 1860, members: [
      { id: "l55", key: "camp-coal-pot", level: 30, x: 5330, y: 1860 },
    ] },
    { id: "s46", key: "camp-coal-pot", level: 30, x: 5530, y: 2080, members: [
      { id: "l56", key: "camp-coal-pot", level: 30, x: 5530, y: 2080 },
    ] },
    { id: "s47", key: "mill-shale-gecko", level: 32, x: 5590, y: 1740, members: [
      { id: "l57", key: "mill-shale-gecko", level: 32, x: 5590, y: 1740 },
    ] },
    { id: "s48", key: "camp-coal-pot", level: 30, x: 5900, y: 2000, members: [
      { id: "l58", key: "camp-coal-pot", level: 30, x: 5970, y: 2000 },
      { id: "l59", key: "camp-coal-pot", level: 30, x: 5830, y: 2000 },
    ] },
    { id: "s49", key: "mill-shale-gecko", level: 32, x: 6230, y: 1700, members: [
      { id: "l60", key: "mill-shale-gecko", level: 32, x: 6230, y: 1700 },
    ] },
    { id: "s50", key: "camp-coal-pot", level: 30, x: 6250, y: 2060, members: [
      { id: "l61", key: "camp-coal-pot", level: 30, x: 6250, y: 2060 },
    ] },
    { id: "s51", key: "camp-pollen-maw", level: 29, x: 330, y: 2580, members: [
      { id: "l62", key: "camp-pollen-maw", level: 29, x: 330, y: 2580 },
    ] },
    { id: "s52", key: "camp-gale-wheel", level: 30, x: 550, y: 2340, members: [
      { id: "l63", key: "camp-gale-wheel", level: 30, x: 550, y: 2340 },
    ] },
    { id: "s53", key: "camp-gale-wheel", level: 30, x: 1040, y: 2180, members: [
      { id: "l64", key: "camp-gale-wheel", level: 30, x: 1110, y: 2180 },
      { id: "l65", key: "camp-gale-wheel", level: 30, x: 970, y: 2180 },
    ] },
    { id: "s54", key: "camp-pollen-maw", level: 29, x: 1290, y: 2680, members: [
      { id: "l66", key: "camp-pollen-maw", level: 29, x: 1290, y: 2680 },
    ] },
    { id: "s55", key: "camp-pollen-maw", level: 29, x: 1510, y: 2320, members: [
      { id: "l67", key: "camp-pollen-maw", level: 29, x: 1510, y: 2320 },
    ] },
    { id: "s56", key: "camp-pollen-maw", level: 29, x: 1910, y: 2240, members: [
      { id: "l68", key: "camp-pollen-maw", level: 29, x: 1910, y: 2240 },
    ] },
    { id: "s57", key: "camp-gale-wheel", level: 30, x: 2250, y: 2160, members: [
      { id: "l69", key: "camp-gale-wheel", level: 30, x: 2250, y: 2160 },
    ] },
    { id: "s58", key: "camp-pollen-maw", level: 29, x: 2270, y: 2680, members: [
      { id: "l70", key: "camp-pollen-maw", level: 29, x: 2270, y: 2680 },
    ] },
    { id: "s59", key: "camp-red-bluff-bison", level: 30, x: 3200, y: 2420, members: [
      { id: "l71", key: "camp-red-bluff-bison", level: 30, x: 3130, y: 2420 },
      { id: "l72", key: "camp-red-bluff-bison", level: 30, x: 3270, y: 2420 },
    ] },
    { id: "s60", key: "camp-red-bluff-bison", level: 30, x: 3310, y: 2160, members: [
      { id: "l73", key: "camp-red-bluff-bison", level: 30, x: 3310, y: 2160 },
    ] },
    { id: "s61", key: "camp-red-bluff-bison", level: 30, x: 3430, y: 2500, members: [
      { id: "l74", key: "camp-red-bluff-bison", level: 30, x: 3430, y: 2500 },
    ] },
    { id: "s62", key: "camp-red-bluff-bison", level: 30, x: 3450, y: 2860, members: [
      { id: "l75", key: "camp-red-bluff-bison", level: 30, x: 3450, y: 2860 },
    ] },
    { id: "s63", key: "camp-red-bluff-bison", level: 30, x: 3830, y: 2580, members: [
      { id: "l76", key: "camp-red-bluff-bison", level: 30, x: 3830, y: 2580 },
    ] },
    { id: "s64", key: "camp-red-bluff-bison", level: 30, x: 3850, y: 2300, members: [
      { id: "l77", key: "camp-red-bluff-bison", level: 30, x: 3850, y: 2300 },
    ] },
    { id: "s65", key: "camp-red-bluff-bison", level: 31, x: 4070, y: 2760, members: [
      { id: "l78", key: "camp-red-bluff-bison", level: 31, x: 4070, y: 2760 },
    ] },
    { id: "s66", key: "camp-red-bluff-bison", level: 30, x: 4130, y: 2240, members: [
      { id: "l79", key: "camp-red-bluff-bison", level: 30, x: 4130, y: 2240 },
    ] },
    { id: "s67", key: "camp-red-bluff-bison", level: 31, x: 4330, y: 2420, members: [
      { id: "l80", key: "camp-red-bluff-bison", level: 31, x: 4330, y: 2420 },
    ] },
    { id: "s68", key: "camp-red-bluff-bison", level: 31, x: 4670, y: 2320, members: [
      { id: "l81", key: "camp-red-bluff-bison", level: 31, x: 4670, y: 2320 },
    ] },
    { id: "s69", key: "mill-shale-gecko", level: 31, x: 4970, y: 2180, members: [
      { id: "l82", key: "mill-shale-gecko", level: 31, x: 4970, y: 2180 },
    ] },
    { id: "s70", key: "camp-coal-pot", level: 30, x: 5230, y: 2340, members: [
      { id: "l83", key: "camp-coal-pot", level: 30, x: 5230, y: 2340 },
    ] },
    { id: "s71", key: "camp-coal-pot", level: 30, x: 5310, y: 2810, members: [
      { id: "l84", key: "camp-coal-pot", level: 30, x: 5310, y: 2880 },
      { id: "l85", key: "camp-coal-pot", level: 30, x: 5310, y: 2740 },
    ] },
    { id: "s72", key: "camp-coal-pot", level: 30, x: 6140, y: 2340, members: [
      { id: "l86", key: "camp-coal-pot", level: 30, x: 6210, y: 2340 },
      { id: "l87", key: "camp-coal-pot", level: 30, x: 6070, y: 2340 },
    ] },
    { id: "s73", key: "camp-coal-pot", level: 30, x: 6790, y: 2260, members: [
      { id: "l88", key: "camp-coal-pot", level: 30, x: 6790, y: 2260 },
    ] },
    { id: "s74", key: "camp-pollen-maw", level: 28, x: 460, y: 2980, members: [
      { id: "l89", key: "camp-pollen-maw", level: 28, x: 530, y: 2980 },
      { id: "l90", key: "camp-pollen-maw", level: 28, x: 390, y: 2980 },
    ] },
    { id: "s75", key: "camp-pollen-maw", level: 28, x: 1080, y: 3080, members: [
      { id: "l91", key: "camp-pollen-maw", level: 28, x: 1050, y: 3140 },
      { id: "l92", key: "camp-pollen-maw", level: 28, x: 1110, y: 3020 },
    ] },
    { id: "s76", key: "camp-pollen-maw", level: 28, x: 1350, y: 3300, members: [
      { id: "l93", key: "camp-pollen-maw", level: 28, x: 1350, y: 3300 },
    ] },
    { id: "s77", key: "camp-pollen-maw", level: 29, x: 2030, y: 2880, members: [
      { id: "l94", key: "camp-pollen-maw", level: 29, x: 2030, y: 2880 },
    ] },
    { id: "s78", key: "camp-pollen-maw", level: 29, x: 2030, y: 3570, members: [
      { id: "l95", key: "camp-pollen-maw", level: 29, x: 2030, y: 3640 },
      { id: "l96", key: "camp-pollen-maw", level: 29, x: 2030, y: 3500 },
    ] },
    { id: "s79", key: "camp-pollen-maw", level: 29, x: 2910, y: 3060, members: [
      { id: "l97", key: "camp-pollen-maw", level: 29, x: 2910, y: 3060 },
    ] },
    { id: "s80", key: "camp-red-bluff-bison", level: 31, x: 3190, y: 3000, members: [
      { id: "l98", key: "camp-red-bluff-bison", level: 31, x: 3190, y: 3000 },
    ] },
    { id: "s81", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 3280, members: [
      { id: "l99", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 3280 },
    ] },
    { id: "s82", key: "camp-red-bluff-bison", level: 31, x: 3630, y: 3160, members: [
      { id: "l100", key: "camp-red-bluff-bison", level: 31, x: 3630, y: 3160 },
    ] },
    { id: "s83", key: "camp-red-bluff-bison", level: 31, x: 3890, y: 2930, members: [
      { id: "l101", key: "camp-red-bluff-bison", level: 31, x: 3830, y: 2960 },
      { id: "l102", key: "camp-red-bluff-bison", level: 31, x: 3950, y: 2900 },
    ] },
    { id: "s84", key: "camp-red-bluff-bison", level: 31, x: 4390, y: 3260, members: [
      { id: "l103", key: "camp-red-bluff-bison", level: 31, x: 4390, y: 3260 },
    ] },
    { id: "s85", key: "camp-coal-pot", level: 30, x: 4470, y: 3540, members: [
      { id: "l104", key: "camp-coal-pot", level: 30, x: 4470, y: 3540 },
    ] },
    { id: "s86", key: "camp-red-bluff-bison", level: 31, x: 4610, y: 3060, members: [
      { id: "l105", key: "camp-red-bluff-bison", level: 31, x: 4610, y: 3060 },
    ] },
    { id: "s87", key: "camp-coal-pot", level: 30, x: 6250, y: 3190, members: [
      { id: "l106", key: "camp-coal-pot", level: 30, x: 6250, y: 3260 },
      { id: "l107", key: "camp-coal-pot", level: 30, x: 6250, y: 3120 },
    ] },
    { id: "s88", key: "camp-coal-pot", level: 30, x: 6790, y: 3080, members: [
      { id: "l108", key: "camp-coal-pot", level: 30, x: 6790, y: 3080 },
    ] },
    { id: "s89", key: "camp-pollen-maw", level: 29, x: 1610, y: 3620, members: [
      { id: "l109", key: "camp-pollen-maw", level: 29, x: 1610, y: 3620 },
    ] },
    { id: "s90", key: "camp-pollen-maw", level: 29, x: 2450, y: 3620, members: [
      { id: "l110", key: "camp-pollen-maw", level: 29, x: 2450, y: 3620 },
    ] },
    { id: "s91", key: "camp-red-bluff-bison", level: 31, x: 3490, y: 3680, members: [
      { id: "l111", key: "camp-red-bluff-bison", level: 31, x: 3490, y: 3680 },
    ] },
    { id: "s92", key: "camp-red-bluff-bison", level: 31, x: 3870, y: 3680, members: [
      { id: "l112", key: "camp-red-bluff-bison", level: 31, x: 3870, y: 3680 },
    ] },
    { id: "s93", key: "camp-coal-pot", level: 30, x: 5580, y: 3680, members: [
      { id: "l113", key: "camp-coal-pot", level: 30, x: 5650, y: 3680 },
      { id: "l114", key: "camp-coal-pot", level: 30, x: 5510, y: 3680 },
    ] },
    { id: "s94", key: "camp-coal-pot", level: 30, x: 6050, y: 3640, members: [
      { id: "l115", key: "camp-coal-pot", level: 30, x: 6050, y: 3640 },
    ] },
    { id: "s95", key: "camp-coal-pot", level: 30, x: 6330, y: 3640, members: [
      { id: "l116", key: "camp-coal-pot", level: 30, x: 6330, y: 3640 },
    ] },
  ],
  // wildwood-01: 147 ตัว (เดี่ยว 91 · คู่ 28) · รวมกับฝูง 118 = 265
  "wildwood-01": [
    { id: "s1", key: "stairs-wavefin-viper", level: 19, x: 500, y: 540, members: [
      { id: "l1", key: "stairs-wavefin-viper", level: 19, x: 500, y: 540 },
    ] },
    { id: "s2", key: "stairs-wavefin-viper", level: 19, x: 2980, y: 580, members: [
      { id: "l2", key: "stairs-wavefin-viper", level: 19, x: 2980, y: 580 },
    ] },
    { id: "s3", key: "stairs-wavefin-viper", level: 19, x: 3460, y: 540, members: [
      { id: "l3", key: "stairs-wavefin-viper", level: 19, x: 3460, y: 540 },
    ] },
    { id: "s4", key: "stairs-wavefin-viper", level: 19, x: 4320, y: 540, members: [
      { id: "l4", key: "stairs-wavefin-viper", level: 19, x: 4320, y: 540 },
    ] },
    { id: "s5", key: "stairs-gale-hawk", level: 19, x: 6320, y: 600, members: [
      { id: "l5", key: "stairs-gale-hawk", level: 19, x: 6320, y: 600 },
    ] },
    { id: "s6", key: "stairs-gale-hawk", level: 18, x: 6800, y: 600, members: [
      { id: "l6", key: "stairs-gale-hawk", level: 18, x: 6800, y: 600 },
    ] },
    { id: "s7", key: "stairs-gale-hawk", level: 18, x: 7460, y: 700, members: [
      { id: "l7", key: "stairs-gale-hawk", level: 18, x: 7460, y: 700 },
    ] },
    { id: "s8", key: "stairs-gale-hawk", level: 18, x: 7800, y: 620, members: [
      { id: "l8", key: "stairs-gale-hawk", level: 18, x: 7800, y: 620 },
    ] },
    { id: "s9", key: "stairs-gale-hawk", level: 18, x: 8720, y: 630, members: [
      { id: "l9", key: "stairs-gale-hawk", level: 18, x: 8720, y: 560 },
      { id: "l10", key: "stairs-gale-hawk", level: 18, x: 8720, y: 700 },
    ] },
    { id: "s10", key: "stairs-gale-hawk", level: 18, x: 9240, y: 540, members: [
      { id: "l11", key: "stairs-gale-hawk", level: 18, x: 9240, y: 540 },
    ] },
    { id: "s11", key: "stairs-gale-hawk", level: 18, x: 9580, y: 660, members: [
      { id: "l12", key: "stairs-gale-hawk", level: 18, x: 9580, y: 660 },
    ] },
    { id: "s12", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 820, members: [
      { id: "l13", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 820 },
    ] },
    { id: "s13", key: "stairs-wavefin-viper", level: 19, x: 3370, y: 880, members: [
      { id: "l14", key: "stairs-wavefin-viper", level: 19, x: 3440, y: 880 },
      { id: "l15", key: "stairs-wavefin-viper", level: 19, x: 3300, y: 880 },
    ] },
    { id: "s14", key: "stairs-gale-hawk", level: 18, x: 4740, y: 880, members: [
      { id: "l16", key: "stairs-gale-hawk", level: 18, x: 4740, y: 880 },
    ] },
    { id: "s15", key: "stairs-gale-hawk", level: 19, x: 5860, y: 830, members: [
      { id: "l17", key: "stairs-gale-hawk", level: 19, x: 5860, y: 900 },
      { id: "l18", key: "stairs-gale-hawk", level: 19, x: 5860, y: 760 },
    ] },
    { id: "s16", key: "stairs-gale-hawk", level: 19, x: 6520, y: 1040, members: [
      { id: "l19", key: "stairs-gale-hawk", level: 19, x: 6520, y: 1040 },
    ] },
    { id: "s17", key: "stairs-gale-hawk", level: 18, x: 7740, y: 1040, members: [
      { id: "l20", key: "stairs-gale-hawk", level: 18, x: 7740, y: 1040 },
    ] },
    { id: "s18", key: "stairs-gale-hawk", level: 18, x: 8240, y: 1300, members: [
      { id: "l21", key: "stairs-gale-hawk", level: 18, x: 8240, y: 1300 },
    ] },
    { id: "s19", key: "stairs-gale-hawk", level: 18, x: 8600, y: 1220, members: [
      { id: "l22", key: "stairs-gale-hawk", level: 18, x: 8600, y: 1220 },
    ] },
    { id: "s20", key: "maple-fang", level: 16, x: 9580, y: 1000, members: [
      { id: "l23", key: "maple-fang", level: 16, x: 9580, y: 1000 },
    ] },
    { id: "s21", key: "maple-fang", level: 16, x: 9580, y: 1360, members: [
      { id: "l24", key: "maple-fang", level: 16, x: 9580, y: 1360 },
    ] },
    { id: "s22", key: "stairs-wavefin-viper", level: 19, x: 620, y: 1480, members: [
      { id: "l25", key: "stairs-wavefin-viper", level: 19, x: 620, y: 1480 },
    ] },
    { id: "s23", key: "stairs-wavefin-viper", level: 19, x: 1270, y: 1780, members: [
      { id: "l26", key: "stairs-wavefin-viper", level: 19, x: 1340, y: 1780 },
      { id: "l27", key: "stairs-wavefin-viper", level: 19, x: 1200, y: 1780 },
    ] },
    { id: "s24", key: "stairs-sunhorn-ram", level: 20, x: 1340, y: 2140, members: [
      { id: "l28", key: "stairs-sunhorn-ram", level: 20, x: 1340, y: 2140 },
    ] },
    { id: "s25", key: "stairs-wavefin-viper", level: 19, x: 2180, y: 2140, members: [
      { id: "l29", key: "stairs-wavefin-viper", level: 19, x: 2180, y: 2140 },
    ] },
    { id: "s26", key: "stairs-gale-hawk", level: 18, x: 5840, y: 1950, members: [
      { id: "l30", key: "stairs-gale-hawk", level: 18, x: 5840, y: 1880 },
      { id: "l31", key: "stairs-gale-hawk", level: 18, x: 5840, y: 2020 },
    ] },
    { id: "s27", key: "stairs-gale-hawk", level: 18, x: 6420, y: 1960, members: [
      { id: "l32", key: "stairs-gale-hawk", level: 18, x: 6420, y: 1960 },
    ] },
    { id: "s28", key: "stairs-gale-hawk", level: 18, x: 6740, y: 1570, members: [
      { id: "l33", key: "stairs-gale-hawk", level: 18, x: 6740, y: 1640 },
      { id: "l34", key: "stairs-gale-hawk", level: 18, x: 6740, y: 1500 },
    ] },
    { id: "s29", key: "stairs-gale-hawk", level: 18, x: 7260, y: 1640, members: [
      { id: "l35", key: "stairs-gale-hawk", level: 18, x: 7260, y: 1640 },
    ] },
    { id: "s30", key: "stairs-gale-hawk", level: 18, x: 7340, y: 1940, members: [
      { id: "l36", key: "stairs-gale-hawk", level: 18, x: 7340, y: 1940 },
    ] },
    { id: "s31", key: "stairs-gale-hawk", level: 18, x: 7720, y: 1500, members: [
      { id: "l37", key: "stairs-gale-hawk", level: 18, x: 7720, y: 1500 },
    ] },
    { id: "s32", key: "maple-fang", level: 16, x: 7760, y: 2030, members: [
      { id: "l38", key: "maple-fang", level: 16, x: 7760, y: 1960 },
      { id: "l39", key: "maple-fang", level: 16, x: 7760, y: 2100 },
    ] },
    { id: "s33", key: "maple-fang", level: 16, x: 8100, y: 1720, members: [
      { id: "l40", key: "maple-fang", level: 16, x: 8100, y: 1720 },
    ] },
    { id: "s34", key: "maple-fang", level: 16, x: 8660, y: 1660, members: [
      { id: "l41", key: "maple-fang", level: 16, x: 8660, y: 1660 },
    ] },
    { id: "s35", key: "maple-fang", level: 16, x: 8680, y: 2120, members: [
      { id: "l42", key: "maple-fang", level: 16, x: 8680, y: 2120 },
    ] },
    { id: "s36", key: "maple-fang", level: 16, x: 9000, y: 1520, members: [
      { id: "l43", key: "maple-fang", level: 16, x: 9000, y: 1520 },
    ] },
    { id: "s37", key: "maple-fang", level: 16, x: 9060, y: 1900, members: [
      { id: "l44", key: "maple-fang", level: 16, x: 9060, y: 1900 },
    ] },
    { id: "s38", key: "maple-fang", level: 16, x: 9410, y: 1620, members: [
      { id: "l45", key: "maple-fang", level: 16, x: 9340, y: 1620 },
      { id: "l46", key: "maple-fang", level: 16, x: 9480, y: 1620 },
    ] },
    { id: "s39", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2420, members: [
      { id: "l47", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2420 },
    ] },
    { id: "s40", key: "stairs-sunhorn-ram", level: 20, x: 920, y: 2560, members: [
      { id: "l48", key: "stairs-sunhorn-ram", level: 20, x: 920, y: 2560 },
    ] },
    { id: "s41", key: "stairs-sunhorn-ram", level: 20, x: 1260, y: 2430, members: [
      { id: "l49", key: "stairs-sunhorn-ram", level: 20, x: 1260, y: 2500 },
      { id: "l50", key: "stairs-sunhorn-ram", level: 20, x: 1260, y: 2360 },
    ] },
    { id: "s42", key: "stairs-sunhorn-ram", level: 20, x: 1540, y: 2700, members: [
      { id: "l51", key: "stairs-sunhorn-ram", level: 20, x: 1540, y: 2700 },
    ] },
    { id: "s43", key: "stairs-wavefin-viper", level: 19, x: 1910, y: 2400, members: [
      { id: "l52", key: "stairs-wavefin-viper", level: 19, x: 1840, y: 2400 },
      { id: "l53", key: "stairs-wavefin-viper", level: 19, x: 1980, y: 2400 },
    ] },
    { id: "s44", key: "stairs-sunhorn-ram", level: 20, x: 2200, y: 2600, members: [
      { id: "l54", key: "stairs-sunhorn-ram", level: 20, x: 2200, y: 2600 },
    ] },
    { id: "s45", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2780, members: [
      { id: "l55", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2780 },
    ] },
    { id: "s46", key: "stairs-wavefin-viper", level: 19, x: 2590, y: 2300, members: [
      { id: "l56", key: "stairs-wavefin-viper", level: 19, x: 2660, y: 2300 },
      { id: "l57", key: "stairs-wavefin-viper", level: 19, x: 2520, y: 2300 },
    ] },
    { id: "s47", key: "stairs-gale-hawk", level: 18, x: 6100, y: 2310, members: [
      { id: "l58", key: "stairs-gale-hawk", level: 18, x: 6100, y: 2380 },
      { id: "l59", key: "stairs-gale-hawk", level: 18, x: 6100, y: 2240 },
    ] },
    { id: "s48", key: "stairs-hidden-pear", level: 17, x: 6220, y: 2740, members: [
      { id: "l60", key: "stairs-hidden-pear", level: 17, x: 6220, y: 2740 },
    ] },
    { id: "s49", key: "stairs-hidden-pear", level: 17, x: 6560, y: 2600, members: [
      { id: "l61", key: "stairs-hidden-pear", level: 17, x: 6560, y: 2600 },
    ] },
    { id: "s50", key: "maple-fang", level: 16, x: 7160, y: 2540, members: [
      { id: "l62", key: "maple-fang", level: 16, x: 7160, y: 2540 },
    ] },
    { id: "s51", key: "maple-fang", level: 16, x: 7710, y: 2440, members: [
      { id: "l63", key: "maple-fang", level: 16, x: 7640, y: 2440 },
      { id: "l64", key: "maple-fang", level: 16, x: 7780, y: 2440 },
    ] },
    { id: "s52", key: "maple-fang", level: 16, x: 8030, y: 2580, members: [
      { id: "l65", key: "maple-fang", level: 16, x: 8100, y: 2580 },
      { id: "l66", key: "maple-fang", level: 16, x: 7960, y: 2580 },
    ] },
    { id: "s53", key: "maple-fang", level: 16, x: 8860, y: 2420, members: [
      { id: "l67", key: "maple-fang", level: 16, x: 8860, y: 2420 },
    ] },
    { id: "s54", key: "maple-fang", level: 16, x: 9110, y: 2320, members: [
      { id: "l68", key: "maple-fang", level: 16, x: 9180, y: 2320 },
      { id: "l69", key: "maple-fang", level: 16, x: 9040, y: 2320 },
    ] },
    { id: "s55", key: "maple-fang", level: 16, x: 9540, y: 2760, members: [
      { id: "l70", key: "maple-fang", level: 16, x: 9540, y: 2760 },
    ] },
    { id: "s56", key: "stairs-sunhorn-ram", level: 20, x: 560, y: 3580, members: [
      { id: "l71", key: "stairs-sunhorn-ram", level: 20, x: 560, y: 3580 },
    ] },
    { id: "s57", key: "stairs-sunhorn-ram", level: 20, x: 740, y: 3280, members: [
      { id: "l72", key: "stairs-sunhorn-ram", level: 20, x: 740, y: 3280 },
    ] },
    { id: "s58", key: "stairs-sunhorn-ram", level: 20, x: 1140, y: 3100, members: [
      { id: "l73", key: "stairs-sunhorn-ram", level: 20, x: 1140, y: 3100 },
    ] },
    { id: "s59", key: "stairs-sunhorn-ram", level: 20, x: 1340, y: 3560, members: [
      { id: "l74", key: "stairs-sunhorn-ram", level: 20, x: 1340, y: 3560 },
    ] },
    { id: "s60", key: "stairs-sunhorn-ram", level: 20, x: 1640, y: 3140, members: [
      { id: "l75", key: "stairs-sunhorn-ram", level: 20, x: 1640, y: 3140 },
    ] },
    { id: "s61", key: "stairs-wavefin-viper", level: 19, x: 2360, y: 3120, members: [
      { id: "l76", key: "stairs-wavefin-viper", level: 19, x: 2360, y: 3120 },
    ] },
    { id: "s62", key: "stairs-ember-squirrel", level: 20, x: 2420, y: 3580, members: [
      { id: "l77", key: "stairs-ember-squirrel", level: 20, x: 2420, y: 3580 },
    ] },
    { id: "s63", key: "stairs-ember-squirrel", level: 20, x: 2700, y: 3220, members: [
      { id: "l78", key: "stairs-ember-squirrel", level: 20, x: 2700, y: 3220 },
    ] },
    { id: "s64", key: "stairs-ember-squirrel", level: 20, x: 3140, y: 3260, members: [
      { id: "l79", key: "stairs-ember-squirrel", level: 20, x: 3140, y: 3260 },
    ] },
    { id: "s65", key: "stairs-ember-squirrel", level: 20, x: 3580, y: 3320, members: [
      { id: "l80", key: "stairs-ember-squirrel", level: 20, x: 3580, y: 3320 },
    ] },
    { id: "s66", key: "stairs-ember-squirrel", level: 19, x: 4520, y: 3480, members: [
      { id: "l81", key: "stairs-ember-squirrel", level: 19, x: 4520, y: 3480 },
    ] },
    { id: "s67", key: "stairs-hidden-pear", level: 17, x: 5440, y: 2980, members: [
      { id: "l82", key: "stairs-hidden-pear", level: 17, x: 5440, y: 2980 },
    ] },
    { id: "s68", key: "stairs-hidden-pear", level: 17, x: 5510, y: 3340, members: [
      { id: "l83", key: "stairs-hidden-pear", level: 17, x: 5580, y: 3340 },
      { id: "l84", key: "stairs-hidden-pear", level: 17, x: 5440, y: 3340 },
    ] },
    { id: "s69", key: "stairs-hidden-pear", level: 17, x: 5860, y: 2880, members: [
      { id: "l85", key: "stairs-hidden-pear", level: 17, x: 5860, y: 2880 },
    ] },
    { id: "s70", key: "stairs-hidden-pear", level: 17, x: 6740, y: 2960, members: [
      { id: "l86", key: "stairs-hidden-pear", level: 17, x: 6740, y: 2960 },
    ] },
    { id: "s71", key: "stairs-hidden-pear", level: 17, x: 6740, y: 3520, members: [
      { id: "l87", key: "stairs-hidden-pear", level: 17, x: 6740, y: 3520 },
    ] },
    { id: "s72", key: "maple-fang", level: 16, x: 7980, y: 3020, members: [
      { id: "l88", key: "maple-fang", level: 16, x: 7980, y: 3020 },
    ] },
    { id: "s73", key: "maple-fang", level: 16, x: 8560, y: 3320, members: [
      { id: "l89", key: "maple-fang", level: 16, x: 8560, y: 3320 },
    ] },
    { id: "s74", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 4260, members: [
      { id: "l90", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 4260 },
    ] },
    { id: "s75", key: "stairs-ember-squirrel", level: 20, x: 2820, y: 4080, members: [
      { id: "l91", key: "stairs-ember-squirrel", level: 20, x: 2820, y: 4080 },
    ] },
    { id: "s76", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 3630, members: [
      { id: "l92", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 3700 },
      { id: "l93", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 3560 },
    ] },
    { id: "s77", key: "stairs-ember-squirrel", level: 20, x: 3120, y: 4260, members: [
      { id: "l94", key: "stairs-ember-squirrel", level: 20, x: 3120, y: 4260 },
    ] },
    { id: "s78", key: "stairs-ember-squirrel", level: 20, x: 3320, y: 3770, members: [
      { id: "l95", key: "stairs-ember-squirrel", level: 20, x: 3320, y: 3840 },
      { id: "l96", key: "stairs-ember-squirrel", level: 20, x: 3320, y: 3700 },
    ] },
    { id: "s79", key: "stairs-ember-squirrel", level: 19, x: 3520, y: 4280, members: [
      { id: "l97", key: "stairs-ember-squirrel", level: 19, x: 3520, y: 4280 },
    ] },
    { id: "s80", key: "stairs-ember-squirrel", level: 19, x: 4530, y: 4000, members: [
      { id: "l98", key: "stairs-ember-squirrel", level: 19, x: 4600, y: 4000 },
      { id: "l99", key: "stairs-ember-squirrel", level: 19, x: 4460, y: 4000 },
    ] },
    { id: "s81", key: "stairs-hidden-pear", level: 17, x: 5000, y: 4120, members: [
      { id: "l100", key: "stairs-hidden-pear", level: 17, x: 5000, y: 4120 },
    ] },
    { id: "s82", key: "stairs-hidden-pear", level: 17, x: 5420, y: 3940, members: [
      { id: "l101", key: "stairs-hidden-pear", level: 17, x: 5420, y: 3940 },
    ] },
    { id: "s83", key: "stairs-hidden-pear", level: 17, x: 5860, y: 3780, members: [
      { id: "l102", key: "stairs-hidden-pear", level: 17, x: 5860, y: 3780 },
    ] },
    { id: "s84", key: "stairs-hidden-pear", level: 17, x: 5880, y: 4220, members: [
      { id: "l103", key: "stairs-hidden-pear", level: 17, x: 5880, y: 4220 },
    ] },
    { id: "s85", key: "stairs-hidden-pear", level: 17, x: 6340, y: 3800, members: [
      { id: "l104", key: "stairs-hidden-pear", level: 17, x: 6340, y: 3800 },
    ] },
    { id: "s86", key: "maple-fang", level: 17, x: 8530, y: 4180, members: [
      { id: "l105", key: "maple-fang", level: 17, x: 8460, y: 4180 },
      { id: "l106", key: "maple-fang", level: 17, x: 8600, y: 4180 },
    ] },
    { id: "s87", key: "maple-fang", level: 17, x: 8940, y: 3830, members: [
      { id: "l107", key: "maple-fang", level: 17, x: 8940, y: 3760 },
      { id: "l108", key: "maple-fang", level: 17, x: 8940, y: 3900 },
    ] },
    { id: "s88", key: "maple-fang", level: 16, x: 9330, y: 3780, members: [
      { id: "l109", key: "maple-fang", level: 16, x: 9260, y: 3780 },
      { id: "l110", key: "maple-fang", level: 16, x: 9400, y: 3780 },
    ] },
    { id: "s89", key: "maple-fang", level: 16, x: 9480, y: 4120, members: [
      { id: "l111", key: "maple-fang", level: 16, x: 9480, y: 4120 },
    ] },
    { id: "s90", key: "maple-fang", level: 16, x: 9580, y: 3660, members: [
      { id: "l112", key: "maple-fang", level: 16, x: 9580, y: 3660 },
    ] },
    { id: "s91", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4490, members: [
      { id: "l113", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4420 },
      { id: "l114", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4560 },
    ] },
    { id: "s92", key: "stairs-sunhorn-ram", level: 20, x: 1000, y: 4540, members: [
      { id: "l115", key: "stairs-sunhorn-ram", level: 20, x: 1000, y: 4540 },
    ] },
    { id: "s93", key: "stairs-ember-squirrel", level: 20, x: 2080, y: 4640, members: [
      { id: "l116", key: "stairs-ember-squirrel", level: 20, x: 2080, y: 4640 },
    ] },
    { id: "s94", key: "stairs-ember-squirrel", level: 20, x: 3100, y: 4700, members: [
      { id: "l117", key: "stairs-ember-squirrel", level: 20, x: 3100, y: 4700 },
    ] },
    { id: "s95", key: "stairs-ember-squirrel", level: 19, x: 3440, y: 4800, members: [
      { id: "l118", key: "stairs-ember-squirrel", level: 19, x: 3440, y: 4800 },
    ] },
    { id: "s96", key: "stairs-ember-squirrel", level: 19, x: 3820, y: 4500, members: [
      { id: "l119", key: "stairs-ember-squirrel", level: 19, x: 3820, y: 4500 },
    ] },
    { id: "s97", key: "stairs-ember-squirrel", level: 19, x: 4100, y: 4740, members: [
      { id: "l120", key: "stairs-ember-squirrel", level: 19, x: 4100, y: 4740 },
    ] },
    { id: "s98", key: "stairs-ember-squirrel", level: 19, x: 4300, y: 4440, members: [
      { id: "l121", key: "stairs-ember-squirrel", level: 19, x: 4300, y: 4440 },
    ] },
    { id: "s99", key: "stairs-ember-squirrel", level: 19, x: 4640, y: 4800, members: [
      { id: "l122", key: "stairs-ember-squirrel", level: 19, x: 4640, y: 4800 },
    ] },
    { id: "s100", key: "stairs-hidden-pear", level: 17, x: 4840, y: 4500, members: [
      { id: "l123", key: "stairs-hidden-pear", level: 17, x: 4840, y: 4500 },
    ] },
    { id: "s101", key: "stairs-hidden-pear", level: 17, x: 6160, y: 4480, members: [
      { id: "l124", key: "stairs-hidden-pear", level: 17, x: 6160, y: 4480 },
    ] },
    { id: "s102", key: "stairs-hidden-pear", level: 17, x: 6580, y: 4580, members: [
      { id: "l125", key: "stairs-hidden-pear", level: 17, x: 6580, y: 4580 },
    ] },
    { id: "s103", key: "stairs-hidden-pear", level: 17, x: 7050, y: 4980, members: [
      { id: "l126", key: "stairs-hidden-pear", level: 17, x: 7120, y: 4980 },
      { id: "l127", key: "stairs-hidden-pear", level: 17, x: 6980, y: 4980 },
    ] },
    { id: "s104", key: "stairs-hidden-pear", level: 17, x: 7100, y: 4480, members: [
      { id: "l128", key: "stairs-hidden-pear", level: 17, x: 7100, y: 4480 },
    ] },
    { id: "s105", key: "stairs-hidden-pear", level: 17, x: 7400, y: 4680, members: [
      { id: "l129", key: "stairs-hidden-pear", level: 17, x: 7400, y: 4680 },
    ] },
    { id: "s106", key: "stairs-hidden-pear", level: 17, x: 8400, y: 4540, members: [
      { id: "l130", key: "stairs-hidden-pear", level: 17, x: 8400, y: 4540 },
    ] },
    { id: "s107", key: "stairs-hidden-pear", level: 17, x: 8470, y: 4980, members: [
      { id: "l131", key: "stairs-hidden-pear", level: 17, x: 8540, y: 4980 },
      { id: "l132", key: "stairs-hidden-pear", level: 17, x: 8400, y: 4980 },
    ] },
    { id: "s108", key: "maple-fang", level: 17, x: 8860, y: 4380, members: [
      { id: "l133", key: "maple-fang", level: 17, x: 8860, y: 4380 },
    ] },
    { id: "s109", key: "maple-fang", level: 16, x: 8960, y: 4980, members: [
      { id: "l134", key: "maple-fang", level: 16, x: 8960, y: 4980 },
    ] },
    { id: "s110", key: "maple-fang", level: 16, x: 9240, y: 4580, members: [
      { id: "l135", key: "maple-fang", level: 16, x: 9240, y: 4580 },
    ] },
    { id: "s111", key: "maple-fang", level: 16, x: 9580, y: 4640, members: [
      { id: "l136", key: "maple-fang", level: 16, x: 9580, y: 4640 },
    ] },
    { id: "s112", key: "stairs-sunhorn-ram", level: 20, x: 1510, y: 5100, members: [
      { id: "l137", key: "stairs-sunhorn-ram", level: 20, x: 1440, y: 5100 },
      { id: "l138", key: "stairs-sunhorn-ram", level: 20, x: 1580, y: 5100 },
    ] },
    { id: "s113", key: "stairs-ember-squirrel", level: 20, x: 1870, y: 5100, members: [
      { id: "l139", key: "stairs-ember-squirrel", level: 20, x: 1940, y: 5100 },
      { id: "l140", key: "stairs-ember-squirrel", level: 20, x: 1800, y: 5100 },
    ] },
    { id: "s114", key: "stairs-ember-squirrel", level: 20, x: 3000, y: 5100, members: [
      { id: "l141", key: "stairs-ember-squirrel", level: 20, x: 3000, y: 5100 },
    ] },
    { id: "s115", key: "stairs-ember-squirrel", level: 19, x: 3800, y: 5080, members: [
      { id: "l142", key: "stairs-ember-squirrel", level: 19, x: 3800, y: 5080 },
    ] },
    { id: "s116", key: "stairs-ember-squirrel", level: 19, x: 4820, y: 5060, members: [
      { id: "l143", key: "stairs-ember-squirrel", level: 19, x: 4820, y: 5060 },
    ] },
    { id: "s117", key: "stairs-hidden-pear", level: 17, x: 5680, y: 5040, members: [
      { id: "l144", key: "stairs-hidden-pear", level: 17, x: 5680, y: 5040 },
    ] },
    { id: "s118", key: "stairs-hidden-pear", level: 17, x: 7650, y: 5100, members: [
      { id: "l145", key: "stairs-hidden-pear", level: 17, x: 7720, y: 5100 },
      { id: "l146", key: "stairs-hidden-pear", level: 17, x: 7580, y: 5100 },
    ] },
    { id: "s119", key: "stairs-hidden-pear", level: 17, x: 8060, y: 5060, members: [
      { id: "l147", key: "stairs-hidden-pear", level: 17, x: 8060, y: 5060 },
    ] },
  ],
  // wind-rise-01: 99 ตัว (เดี่ยว 61 · คู่ 19) · รวมกับฝูง 81 = 180
  "wind-rise-01": [
    { id: "s1", key: "slate-pangolin", level: 14, x: 880, y: 370, members: [
      { id: "l1", key: "slate-pangolin", level: 14, x: 880, y: 370 },
    ] },
    { id: "s2", key: "longwing-hornet", level: 13, x: 1160, y: 650, members: [
      { id: "l2", key: "longwing-hornet", level: 13, x: 1160, y: 650 },
    ] },
    { id: "s3", key: "slate-pangolin", level: 14, x: 1180, y: 360, members: [
      { id: "l3", key: "slate-pangolin", level: 14, x: 1120, y: 390 },
      { id: "l4", key: "slate-pangolin", level: 14, x: 1240, y: 330 },
    ] },
    { id: "s4", key: "slate-pangolin", level: 14, x: 1380, y: 410, members: [
      { id: "l5", key: "slate-pangolin", level: 14, x: 1380, y: 410 },
    ] },
    { id: "s5", key: "slate-pangolin", level: 14, x: 1700, y: 330, members: [
      { id: "l6", key: "slate-pangolin", level: 14, x: 1700, y: 330 },
    ] },
    { id: "s6", key: "slate-pangolin", level: 14, x: 2020, y: 330, members: [
      { id: "l7", key: "slate-pangolin", level: 14, x: 2020, y: 330 },
    ] },
    { id: "s7", key: "slate-pangolin", level: 14, x: 3240, y: 330, members: [
      { id: "l8", key: "slate-pangolin", level: 14, x: 3240, y: 330 },
    ] },
    { id: "s8", key: "slate-pangolin", level: 14, x: 3420, y: 610, members: [
      { id: "l9", key: "slate-pangolin", level: 14, x: 3420, y: 610 },
    ] },
    { id: "s9", key: "longwing-hornet", level: 13, x: 3460, y: 330, members: [
      { id: "l10", key: "longwing-hornet", level: 13, x: 3460, y: 330 },
    ] },
    { id: "s10", key: "log-grub", level: 14, x: 5140, y: 350, members: [
      { id: "l11", key: "log-grub", level: 14, x: 5140, y: 350 },
    ] },
    { id: "s11", key: "log-grub", level: 14, x: 5240, y: 690, members: [
      { id: "l12", key: "log-grub", level: 14, x: 5240, y: 690 },
    ] },
    { id: "s12", key: "log-grub", level: 14, x: 6120, y: 670, members: [
      { id: "l13", key: "log-grub", level: 14, x: 6120, y: 670 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 380, y: 1130, members: [
      { id: "l14", key: "rookie-goblin", level: 12, x: 380, y: 1130 },
    ] },
    { id: "s14", key: "rookie-goblin", level: 12, x: 560, y: 1280, members: [
      { id: "l15", key: "rookie-goblin", level: 12, x: 560, y: 1350 },
      { id: "l16", key: "rookie-goblin", level: 12, x: 560, y: 1210 },
    ] },
    { id: "s15", key: "slate-pangolin", level: 14, x: 780, y: 890, members: [
      { id: "l17", key: "slate-pangolin", level: 14, x: 780, y: 890 },
    ] },
    { id: "s16", key: "rookie-goblin", level: 12, x: 800, y: 1310, members: [
      { id: "l18", key: "rookie-goblin", level: 12, x: 800, y: 1310 },
    ] },
    { id: "s17", key: "rookie-goblin", level: 12, x: 1060, y: 1420, members: [
      { id: "l19", key: "rookie-goblin", level: 12, x: 1060, y: 1490 },
      { id: "l20", key: "rookie-goblin", level: 12, x: 1060, y: 1350 },
    ] },
    { id: "s18", key: "slate-pangolin", level: 14, x: 1080, y: 950, members: [
      { id: "l21", key: "slate-pangolin", level: 14, x: 1080, y: 950 },
    ] },
    { id: "s19", key: "slate-pangolin", level: 14, x: 1440, y: 790, members: [
      { id: "l22", key: "slate-pangolin", level: 14, x: 1440, y: 790 },
    ] },
    { id: "s20", key: "longwing-hornet", level: 12, x: 2710, y: 1230, members: [
      { id: "l23", key: "longwing-hornet", level: 12, x: 2640, y: 1230 },
      { id: "l24", key: "longwing-hornet", level: 12, x: 2780, y: 1230 },
    ] },
    { id: "s21", key: "longwing-hornet", level: 12, x: 3240, y: 1370, members: [
      { id: "l25", key: "longwing-hornet", level: 12, x: 3240, y: 1370 },
    ] },
    { id: "s22", key: "longwing-hornet", level: 13, x: 3360, y: 1090, members: [
      { id: "l26", key: "longwing-hornet", level: 13, x: 3360, y: 1090 },
    ] },
    { id: "s23", key: "slate-pangolin", level: 14, x: 3560, y: 830, members: [
      { id: "l27", key: "slate-pangolin", level: 14, x: 3560, y: 830 },
    ] },
    { id: "s24", key: "longwing-hornet", level: 13, x: 3840, y: 950, members: [
      { id: "l28", key: "longwing-hornet", level: 13, x: 3840, y: 950 },
    ] },
    { id: "s25", key: "log-grub", level: 14, x: 4140, y: 1150, members: [
      { id: "l29", key: "log-grub", level: 14, x: 4140, y: 1150 },
    ] },
    { id: "s26", key: "log-grub", level: 14, x: 4990, y: 1390, members: [
      { id: "l30", key: "log-grub", level: 14, x: 4920, y: 1390 },
      { id: "l31", key: "log-grub", level: 14, x: 5060, y: 1390 },
    ] },
    { id: "s27", key: "log-grub", level: 14, x: 5620, y: 1380, members: [
      { id: "l32", key: "log-grub", level: 14, x: 5560, y: 1370 },
      { id: "l33", key: "log-grub", level: 14, x: 5680, y: 1390 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 5680, y: 810, members: [
      { id: "l34", key: "log-grub", level: 14, x: 5680, y: 810 },
    ] },
    { id: "s29", key: "rookie-goblin", level: 12, x: 860, y: 1850, members: [
      { id: "l35", key: "rookie-goblin", level: 12, x: 860, y: 1850 },
    ] },
    { id: "s30", key: "rookie-goblin", level: 12, x: 1040, y: 2010, members: [
      { id: "l36", key: "rookie-goblin", level: 12, x: 1040, y: 2010 },
    ] },
    { id: "s31", key: "rookie-goblin", level: 12, x: 1160, y: 1810, members: [
      { id: "l37", key: "rookie-goblin", level: 12, x: 1160, y: 1810 },
    ] },
    { id: "s32", key: "rookie-goblin", level: 11, x: 1300, y: 2090, members: [
      { id: "l38", key: "rookie-goblin", level: 11, x: 1300, y: 2090 },
    ] },
    { id: "s33", key: "rookie-goblin", level: 11, x: 1460, y: 1770, members: [
      { id: "l39", key: "rookie-goblin", level: 11, x: 1460, y: 1770 },
    ] },
    { id: "s34", key: "rookie-goblin", level: 11, x: 1760, y: 1920, members: [
      { id: "l40", key: "rookie-goblin", level: 11, x: 1760, y: 1990 },
      { id: "l41", key: "rookie-goblin", level: 11, x: 1760, y: 1850 },
    ] },
    { id: "s35", key: "longwing-hornet", level: 12, x: 1940, y: 2130, members: [
      { id: "l42", key: "longwing-hornet", level: 12, x: 1940, y: 2130 },
    ] },
    { id: "s36", key: "longwing-hornet", level: 12, x: 2170, y: 1970, members: [
      { id: "l43", key: "longwing-hornet", level: 12, x: 2240, y: 1970 },
      { id: "l44", key: "longwing-hornet", level: 12, x: 2100, y: 1970 },
    ] },
    { id: "s37", key: "longwing-hornet", level: 12, x: 2320, y: 1690, members: [
      { id: "l45", key: "longwing-hornet", level: 12, x: 2380, y: 1690 },
      { id: "l46", key: "longwing-hornet", level: 12, x: 2260, y: 1690 },
    ] },
    { id: "s38", key: "longwing-hornet", level: 12, x: 2540, y: 2120, members: [
      { id: "l47", key: "longwing-hornet", level: 12, x: 2540, y: 2190 },
      { id: "l48", key: "longwing-hornet", level: 12, x: 2540, y: 2050 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 12, x: 2980, y: 2140, members: [
      { id: "l49", key: "longwing-hornet", level: 12, x: 3040, y: 2110 },
      { id: "l50", key: "longwing-hornet", level: 12, x: 2920, y: 2170 },
    ] },
    { id: "s40", key: "log-grub", level: 13, x: 4070, y: 1870, members: [
      { id: "l51", key: "log-grub", level: 13, x: 4140, y: 1870 },
      { id: "l52", key: "log-grub", level: 13, x: 4000, y: 1870 },
    ] },
    { id: "s41", key: "log-grub", level: 13, x: 4080, y: 1550, members: [
      { id: "l53", key: "log-grub", level: 13, x: 4080, y: 1550 },
    ] },
    { id: "s42", key: "log-grub", level: 13, x: 4440, y: 1890, members: [
      { id: "l54", key: "log-grub", level: 13, x: 4440, y: 1890 },
    ] },
    { id: "s43", key: "log-grub", level: 13, x: 4620, y: 2050, members: [
      { id: "l55", key: "log-grub", level: 13, x: 4620, y: 2050 },
    ] },
    { id: "s44", key: "log-grub", level: 13, x: 4790, y: 1950, members: [
      { id: "l56", key: "log-grub", level: 13, x: 4860, y: 1950 },
      { id: "l57", key: "log-grub", level: 13, x: 4720, y: 1950 },
    ] },
    { id: "s45", key: "log-grub", level: 13, x: 4860, y: 1690, members: [
      { id: "l58", key: "log-grub", level: 13, x: 4860, y: 1690 },
    ] },
    { id: "s46", key: "log-grub", level: 13, x: 5100, y: 2010, members: [
      { id: "l59", key: "log-grub", level: 13, x: 5100, y: 2010 },
    ] },
    { id: "s47", key: "log-grub", level: 13, x: 5120, y: 1730, members: [
      { id: "l60", key: "log-grub", level: 13, x: 5120, y: 1730 },
    ] },
    { id: "s48", key: "log-grub", level: 14, x: 5220, y: 1490, members: [
      { id: "l61", key: "log-grub", level: 14, x: 5220, y: 1490 },
    ] },
    { id: "s49", key: "rookie-goblin", level: 12, x: 400, y: 2530, members: [
      { id: "l62", key: "rookie-goblin", level: 12, x: 400, y: 2530 },
    ] },
    { id: "s50", key: "rookie-goblin", level: 12, x: 540, y: 2320, members: [
      { id: "l63", key: "rookie-goblin", level: 12, x: 480, y: 2290 },
      { id: "l64", key: "rookie-goblin", level: 12, x: 600, y: 2350 },
    ] },
    { id: "s51", key: "rookie-goblin", level: 12, x: 600, y: 2850, members: [
      { id: "l65", key: "rookie-goblin", level: 12, x: 600, y: 2850 },
    ] },
    { id: "s52", key: "rookie-goblin", level: 12, x: 640, y: 2610, members: [
      { id: "l66", key: "rookie-goblin", level: 12, x: 640, y: 2610 },
    ] },
    { id: "s53", key: "rookie-goblin", level: 12, x: 700, y: 2210, members: [
      { id: "l67", key: "rookie-goblin", level: 12, x: 700, y: 2210 },
    ] },
    { id: "s54", key: "rookie-goblin", level: 11, x: 1360, y: 2850, members: [
      { id: "l68", key: "rookie-goblin", level: 11, x: 1360, y: 2850 },
    ] },
    { id: "s55", key: "rookie-goblin", level: 11, x: 1620, y: 2660, members: [
      { id: "l69", key: "rookie-goblin", level: 11, x: 1620, y: 2730 },
      { id: "l70", key: "rookie-goblin", level: 11, x: 1620, y: 2590 },
    ] },
    { id: "s56", key: "rookie-goblin", level: 11, x: 1740, y: 2290, members: [
      { id: "l71", key: "rookie-goblin", level: 11, x: 1740, y: 2290 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 10, x: 1820, y: 2830, members: [
      { id: "l72", key: "thorn-chestnut", level: 10, x: 1820, y: 2830 },
    ] },
    { id: "s58", key: "thorn-chestnut", level: 10, x: 2520, y: 2470, members: [
      { id: "l73", key: "thorn-chestnut", level: 10, x: 2520, y: 2470 },
    ] },
    { id: "s59", key: "thorn-chestnut", level: 10, x: 2760, y: 2430, members: [
      { id: "l74", key: "thorn-chestnut", level: 10, x: 2760, y: 2430 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 10, x: 2820, y: 2850, members: [
      { id: "l75", key: "thorn-chestnut", level: 10, x: 2820, y: 2850 },
    ] },
    { id: "s61", key: "thorn-chestnut", level: 10, x: 3420, y: 2850, members: [
      { id: "l76", key: "thorn-chestnut", level: 10, x: 3420, y: 2850 },
    ] },
    { id: "s62", key: "thorn-chestnut", level: 11, x: 3760, y: 2710, members: [
      { id: "l77", key: "thorn-chestnut", level: 11, x: 3760, y: 2710 },
    ] },
    { id: "s63", key: "thorn-chestnut", level: 10, x: 4080, y: 2170, members: [
      { id: "l78", key: "thorn-chestnut", level: 10, x: 4080, y: 2170 },
    ] },
    { id: "s64", key: "thorn-chestnut", level: 11, x: 4120, y: 2560, members: [
      { id: "l79", key: "thorn-chestnut", level: 11, x: 4120, y: 2630 },
      { id: "l80", key: "thorn-chestnut", level: 11, x: 4120, y: 2490 },
    ] },
    { id: "s65", key: "log-grub", level: 14, x: 5620, y: 2830, members: [
      { id: "l81", key: "log-grub", level: 14, x: 5620, y: 2830 },
    ] },
    { id: "s66", key: "log-grub", level: 14, x: 5850, y: 2190, members: [
      { id: "l82", key: "log-grub", level: 14, x: 5900, y: 2230 },
      { id: "l83", key: "log-grub", level: 14, x: 5800, y: 2150 },
    ] },
    { id: "s67", key: "log-grub", level: 14, x: 6140, y: 2210, members: [
      { id: "l84", key: "log-grub", level: 14, x: 6140, y: 2210 },
    ] },
    { id: "s68", key: "rookie-goblin", level: 11, x: 900, y: 3050, members: [
      { id: "l85", key: "rookie-goblin", level: 11, x: 900, y: 3050 },
    ] },
    { id: "s69", key: "rookie-goblin", level: 11, x: 1020, y: 3330, members: [
      { id: "l86", key: "rookie-goblin", level: 11, x: 1020, y: 3330 },
    ] },
    { id: "s70", key: "thorn-chestnut", level: 10, x: 1920, y: 3150, members: [
      { id: "l87", key: "thorn-chestnut", level: 10, x: 1920, y: 3150 },
    ] },
    { id: "s71", key: "thorn-chestnut", level: 10, x: 2180, y: 3260, members: [
      { id: "l88", key: "thorn-chestnut", level: 10, x: 2180, y: 3330 },
      { id: "l89", key: "thorn-chestnut", level: 10, x: 2180, y: 3190 },
    ] },
    { id: "s72", key: "thorn-chestnut", level: 10, x: 2300, y: 2940, members: [
      { id: "l90", key: "thorn-chestnut", level: 10, x: 2240, y: 2970 },
      { id: "l91", key: "thorn-chestnut", level: 10, x: 2360, y: 2910 },
    ] },
    { id: "s73", key: "thorn-chestnut", level: 11, x: 4140, y: 2990, members: [
      { id: "l92", key: "thorn-chestnut", level: 11, x: 4140, y: 2990 },
    ] },
    { id: "s74", key: "thorn-chestnut", level: 11, x: 4400, y: 3230, members: [
      { id: "l93", key: "thorn-chestnut", level: 11, x: 4400, y: 3230 },
    ] },
    { id: "s75", key: "thorn-chestnut", level: 11, x: 4640, y: 3210, members: [
      { id: "l94", key: "thorn-chestnut", level: 11, x: 4640, y: 3210 },
    ] },
    { id: "s76", key: "log-grub", level: 14, x: 5480, y: 3290, members: [
      { id: "l95", key: "log-grub", level: 14, x: 5480, y: 3290 },
    ] },
    { id: "s77", key: "log-grub", level: 14, x: 5540, y: 3050, members: [
      { id: "l96", key: "log-grub", level: 14, x: 5540, y: 3050 },
    ] },
    { id: "s78", key: "log-grub", level: 14, x: 5760, y: 3210, members: [
      { id: "l97", key: "log-grub", level: 14, x: 5760, y: 3210 },
    ] },
    { id: "s79", key: "log-grub", level: 14, x: 5800, y: 2990, members: [
      { id: "l98", key: "log-grub", level: 14, x: 5800, y: 2990 },
    ] },
    { id: "s80", key: "log-grub", level: 14, x: 6140, y: 3110, members: [
      { id: "l99", key: "log-grub", level: 14, x: 6140, y: 3110 },
    ] },
  ],
};
