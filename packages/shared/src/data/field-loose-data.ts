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
  // amber-root-01: 184 ตัว (เดี่ยว 118 · คู่ 33) · รวมกับฝูง 150 = 334
  "amber-root-01": [
    { id: "s1", key: "grove-cinder-stag", level: 41, x: 790, y: 590, members: [
      { id: "l1", key: "grove-cinder-stag", level: 41, x: 720, y: 590 },
      { id: "l2", key: "grove-cinder-stag", level: 41, x: 860, y: 590 },
    ] },
    { id: "s2", key: "grove-cinder-stag", level: 41, x: 1800, y: 570, members: [
      { id: "l3", key: "grove-cinder-stag", level: 41, x: 1800, y: 570 },
    ] },
    { id: "s3", key: "grove-cinder-stag", level: 41, x: 2140, y: 590, members: [
      { id: "l4", key: "grove-cinder-stag", level: 41, x: 2140, y: 590 },
    ] },
    { id: "s4", key: "grove-cinder-stag", level: 41, x: 2290, y: 670, members: [
      { id: "l5", key: "grove-cinder-stag", level: 41, x: 2320, y: 730 },
      { id: "l6", key: "grove-cinder-stag", level: 41, x: 2260, y: 610 },
    ] },
    { id: "s5", key: "grove-cinder-stag", level: 41, x: 2840, y: 660, members: [
      { id: "l7", key: "grove-cinder-stag", level: 41, x: 2900, y: 630 },
      { id: "l8", key: "grove-cinder-stag", level: 41, x: 2780, y: 690 },
    ] },
    { id: "s6", key: "grove-birch-whistler", level: 40, x: 5240, y: 570, members: [
      { id: "l9", key: "grove-birch-whistler", level: 40, x: 5240, y: 570 },
    ] },
    { id: "s7", key: "grove-birch-whistler", level: 40, x: 5420, y: 650, members: [
      { id: "l10", key: "grove-birch-whistler", level: 40, x: 5420, y: 650 },
    ] },
    { id: "s8", key: "grove-birch-whistler", level: 40, x: 6180, y: 630, members: [
      { id: "l11", key: "grove-birch-whistler", level: 40, x: 6180, y: 630 },
    ] },
    { id: "s9", key: "grove-birch-whistler", level: 40, x: 6460, y: 590, members: [
      { id: "l12", key: "grove-birch-whistler", level: 40, x: 6460, y: 590 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 40, x: 7220, y: 570, members: [
      { id: "l13", key: "grove-birch-whistler", level: 40, x: 7220, y: 570 },
    ] },
    { id: "s11", key: "grove-cinder-stag", level: 41, x: 660, y: 1090, members: [
      { id: "l14", key: "grove-cinder-stag", level: 41, x: 660, y: 1090 },
    ] },
    { id: "s12", key: "grove-cinder-stag", level: 41, x: 800, y: 1390, members: [
      { id: "l15", key: "grove-cinder-stag", level: 41, x: 800, y: 1390 },
    ] },
    { id: "s13", key: "grove-cinder-stag", level: 40, x: 860, y: 930, members: [
      { id: "l16", key: "grove-cinder-stag", level: 40, x: 860, y: 930 },
    ] },
    { id: "s14", key: "grove-cinder-stag", level: 40, x: 1140, y: 1250, members: [
      { id: "l17", key: "grove-cinder-stag", level: 40, x: 1140, y: 1250 },
    ] },
    { id: "s15", key: "grove-cinder-stag", level: 41, x: 1860, y: 1410, members: [
      { id: "l18", key: "grove-cinder-stag", level: 41, x: 1860, y: 1410 },
    ] },
    { id: "s16", key: "grove-cinder-stag", level: 40, x: 2360, y: 1010, members: [
      { id: "l19", key: "grove-cinder-stag", level: 40, x: 2360, y: 1010 },
    ] },
    { id: "s17", key: "grove-cinder-stag", level: 40, x: 2520, y: 1330, members: [
      { id: "l20", key: "grove-cinder-stag", level: 40, x: 2520, y: 1330 },
    ] },
    { id: "s18", key: "grove-cinder-stag", level: 41, x: 2640, y: 990, members: [
      { id: "l21", key: "grove-cinder-stag", level: 41, x: 2640, y: 990 },
    ] },
    { id: "s19", key: "grove-cinder-stag", level: 40, x: 3220, y: 1370, members: [
      { id: "l22", key: "grove-cinder-stag", level: 40, x: 3220, y: 1370 },
    ] },
    { id: "s20", key: "grove-cinder-stag", level: 40, x: 3240, y: 890, members: [
      { id: "l23", key: "grove-cinder-stag", level: 40, x: 3240, y: 890 },
    ] },
    { id: "s21", key: "grove-heartroot-wraith", level: 41, x: 3440, y: 1090, members: [
      { id: "l24", key: "grove-heartroot-wraith", level: 41, x: 3440, y: 1090 },
    ] },
    { id: "s22", key: "grove-cinder-stag", level: 40, x: 3520, y: 790, members: [
      { id: "l25", key: "grove-cinder-stag", level: 40, x: 3520, y: 790 },
    ] },
    { id: "s23", key: "grove-heartroot-wraith", level: 41, x: 3670, y: 990, members: [
      { id: "l26", key: "grove-heartroot-wraith", level: 41, x: 3740, y: 990 },
      { id: "l27", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 990 },
    ] },
    { id: "s24", key: "grove-heartroot-wraith", level: 41, x: 3670, y: 1270, members: [
      { id: "l28", key: "grove-heartroot-wraith", level: 41, x: 3740, y: 1270 },
      { id: "l29", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 1270 },
    ] },
    { id: "s25", key: "grove-heartroot-wraith", level: 41, x: 3980, y: 1130, members: [
      { id: "l30", key: "grove-heartroot-wraith", level: 41, x: 3980, y: 1130 },
    ] },
    { id: "s26", key: "grove-heartroot-wraith", level: 41, x: 4480, y: 1110, members: [
      { id: "l31", key: "grove-heartroot-wraith", level: 41, x: 4480, y: 1110 },
    ] },
    { id: "s27", key: "grove-heartroot-wraith", level: 41, x: 4680, y: 930, members: [
      { id: "l32", key: "grove-heartroot-wraith", level: 41, x: 4680, y: 930 },
    ] },
    { id: "s28", key: "grove-heartroot-wraith", level: 41, x: 5420, y: 2220, members: [
      { id: "l33", key: "grove-heartroot-wraith", level: 41, x: 5420, y: 2290 },
      { id: "l34", key: "grove-heartroot-wraith", level: 41, x: 5420, y: 2150 },
    ] },
    { id: "s29", key: "grove-birch-whistler", level: 39, x: 5020, y: 920, members: [
      { id: "l35", key: "grove-birch-whistler", level: 39, x: 5020, y: 990 },
      { id: "l36", key: "grove-birch-whistler", level: 39, x: 5020, y: 850 },
    ] },
    { id: "s30", key: "grove-birch-whistler", level: 39, x: 5260, y: 1370, members: [
      { id: "l37", key: "grove-birch-whistler", level: 39, x: 5260, y: 1370 },
    ] },
    { id: "s31", key: "grove-birch-whistler", level: 39, x: 5760, y: 1350, members: [
      { id: "l38", key: "grove-birch-whistler", level: 39, x: 5760, y: 1350 },
    ] },
    { id: "s32", key: "grove-birch-whistler", level: 40, x: 5880, y: 910, members: [
      { id: "l39", key: "grove-birch-whistler", level: 40, x: 5880, y: 910 },
    ] },
    { id: "s33", key: "grove-birch-whistler", level: 39, x: 5960, y: 1190, members: [
      { id: "l40", key: "grove-birch-whistler", level: 39, x: 5960, y: 1190 },
    ] },
    { id: "s34", key: "grove-birch-whistler", level: 39, x: 6160, y: 1030, members: [
      { id: "l41", key: "grove-birch-whistler", level: 39, x: 6160, y: 1030 },
    ] },
    { id: "s35", key: "grove-birch-whistler", level: 40, x: 7260, y: 830, members: [
      { id: "l42", key: "grove-birch-whistler", level: 40, x: 7260, y: 830 },
    ] },
    { id: "s36", key: "grove-birch-whistler", level: 39, x: 7300, y: 1410, members: [
      { id: "l43", key: "grove-birch-whistler", level: 39, x: 7300, y: 1410 },
    ] },
    { id: "s37", key: "grove-birch-whistler", level: 40, x: 7540, y: 1270, members: [
      { id: "l44", key: "grove-birch-whistler", level: 40, x: 7540, y: 1270 },
    ] },
    { id: "s38", key: "grove-birch-whistler", level: 40, x: 7730, y: 1110, members: [
      { id: "l45", key: "grove-birch-whistler", level: 40, x: 7720, y: 1050 },
      { id: "l46", key: "grove-birch-whistler", level: 40, x: 7740, y: 1170 },
    ] },
    { id: "s39", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1350, members: [
      { id: "l47", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1350 },
    ] },
    { id: "s40", key: "grove-cinder-stag", level: 41, x: 660, y: 1850, members: [
      { id: "l48", key: "grove-cinder-stag", level: 41, x: 660, y: 1850 },
    ] },
    { id: "s41", key: "grove-cinder-stag", level: 41, x: 920, y: 2010, members: [
      { id: "l49", key: "grove-cinder-stag", level: 41, x: 920, y: 2010 },
    ] },
    { id: "s42", key: "grove-cinder-stag", level: 40, x: 1060, y: 1790, members: [
      { id: "l50", key: "grove-cinder-stag", level: 40, x: 1060, y: 1790 },
    ] },
    { id: "s43", key: "grove-cinder-stag", level: 40, x: 1080, y: 1510, members: [
      { id: "l51", key: "grove-cinder-stag", level: 40, x: 1080, y: 1510 },
    ] },
    { id: "s44", key: "grove-cinder-stag", level: 40, x: 1320, y: 1710, members: [
      { id: "l52", key: "grove-cinder-stag", level: 40, x: 1320, y: 1710 },
    ] },
    { id: "s45", key: "grove-cinder-stag", level: 40, x: 1720, y: 1690, members: [
      { id: "l53", key: "grove-cinder-stag", level: 40, x: 1720, y: 1690 },
    ] },
    { id: "s46", key: "grove-cinder-stag", level: 40, x: 2080, y: 1750, members: [
      { id: "l54", key: "grove-cinder-stag", level: 40, x: 2080, y: 1750 },
    ] },
    { id: "s47", key: "grove-cinder-stag", level: 40, x: 2140, y: 1470, members: [
      { id: "l55", key: "grove-cinder-stag", level: 40, x: 2140, y: 1470 },
    ] },
    { id: "s48", key: "grove-cinder-stag", level: 40, x: 2280, y: 1690, members: [
      { id: "l56", key: "grove-cinder-stag", level: 40, x: 2280, y: 1690 },
    ] },
    { id: "s49", key: "grove-cinder-stag", level: 40, x: 2760, y: 1510, members: [
      { id: "l57", key: "grove-cinder-stag", level: 40, x: 2760, y: 1510 },
    ] },
    { id: "s50", key: "grove-cinder-stag", level: 40, x: 2800, y: 1820, members: [
      { id: "l58", key: "grove-cinder-stag", level: 40, x: 2800, y: 1890 },
      { id: "l59", key: "grove-cinder-stag", level: 40, x: 2800, y: 1750 },
    ] },
    { id: "s51", key: "grove-heartroot-wraith", level: 41, x: 3360, y: 1940, members: [
      { id: "l60", key: "grove-heartroot-wraith", level: 41, x: 3360, y: 1870 },
      { id: "l61", key: "grove-heartroot-wraith", level: 41, x: 3360, y: 2010 },
    ] },
    { id: "s52", key: "grove-heartroot-wraith", level: 41, x: 3620, y: 1950, members: [
      { id: "l62", key: "grove-heartroot-wraith", level: 41, x: 3620, y: 1950 },
    ] },
    { id: "s53", key: "grove-heartroot-wraith", level: 41, x: 3800, y: 1440, members: [
      { id: "l63", key: "grove-heartroot-wraith", level: 41, x: 3860, y: 1470 },
      { id: "l64", key: "grove-heartroot-wraith", level: 41, x: 3740, y: 1410 },
    ] },
    { id: "s54", key: "grove-heartroot-wraith", level: 41, x: 4940, y: 2060, members: [
      { id: "l65", key: "grove-heartroot-wraith", level: 41, x: 4880, y: 2030 },
      { id: "l66", key: "grove-heartroot-wraith", level: 41, x: 5000, y: 2090 },
    ] },
    { id: "s55", key: "grove-heartroot-wraith", level: 41, x: 5100, y: 2010, members: [
      { id: "l67", key: "grove-heartroot-wraith", level: 41, x: 5100, y: 2010 },
    ] },
    { id: "s56", key: "grove-birch-whistler", level: 39, x: 5500, y: 1470, members: [
      { id: "l68", key: "grove-birch-whistler", level: 39, x: 5500, y: 1470 },
    ] },
    { id: "s57", key: "grove-birch-whistler", level: 39, x: 5830, y: 1730, members: [
      { id: "l69", key: "grove-birch-whistler", level: 39, x: 5900, y: 1730 },
      { id: "l70", key: "grove-birch-whistler", level: 39, x: 5760, y: 1730 },
    ] },
    { id: "s58", key: "grove-birch-whistler", level: 39, x: 5900, y: 2010, members: [
      { id: "l71", key: "grove-birch-whistler", level: 39, x: 5900, y: 2010 },
    ] },
    { id: "s59", key: "grove-birch-whistler", level: 39, x: 5960, y: 1490, members: [
      { id: "l72", key: "grove-birch-whistler", level: 39, x: 5960, y: 1490 },
    ] },
    { id: "s60", key: "grove-birch-whistler", level: 39, x: 6240, y: 1630, members: [
      { id: "l73", key: "grove-birch-whistler", level: 39, x: 6240, y: 1630 },
    ] },
    { id: "s61", key: "grove-birch-whistler", level: 39, x: 6240, y: 1890, members: [
      { id: "l74", key: "grove-birch-whistler", level: 39, x: 6240, y: 1890 },
    ] },
    { id: "s62", key: "grove-birch-whistler", level: 39, x: 6440, y: 1570, members: [
      { id: "l75", key: "grove-birch-whistler", level: 39, x: 6440, y: 1570 },
    ] },
    { id: "s63", key: "grove-timber-sawyer", level: 38, x: 6450, y: 2090, members: [
      { id: "l76", key: "grove-timber-sawyer", level: 38, x: 6480, y: 2150 },
      { id: "l77", key: "grove-timber-sawyer", level: 38, x: 6420, y: 2030 },
    ] },
    { id: "s64", key: "grove-birch-whistler", level: 39, x: 6500, y: 1770, members: [
      { id: "l78", key: "grove-birch-whistler", level: 39, x: 6500, y: 1770 },
    ] },
    { id: "s65", key: "grove-birch-whistler", level: 38, x: 6710, y: 1450, members: [
      { id: "l79", key: "grove-birch-whistler", level: 38, x: 6640, y: 1450 },
      { id: "l80", key: "grove-birch-whistler", level: 38, x: 6780, y: 1450 },
    ] },
    { id: "s66", key: "grove-timber-sawyer", level: 38, x: 6640, y: 1970, members: [
      { id: "l81", key: "grove-timber-sawyer", level: 38, x: 6640, y: 1970 },
    ] },
    { id: "s67", key: "grove-birch-whistler", level: 39, x: 6820, y: 1690, members: [
      { id: "l82", key: "grove-birch-whistler", level: 39, x: 6820, y: 1690 },
    ] },
    { id: "s68", key: "grove-birch-whistler", level: 40, x: 7100, y: 1670, members: [
      { id: "l83", key: "grove-birch-whistler", level: 40, x: 7100, y: 1670 },
    ] },
    { id: "s69", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1730, members: [
      { id: "l84", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1730 },
    ] },
    { id: "s70", key: "grove-goldfish-bell", level: 38, x: 900, y: 2770, members: [
      { id: "l85", key: "grove-goldfish-bell", level: 38, x: 900, y: 2770 },
    ] },
    { id: "s71", key: "grove-goldfish-bell", level: 37, x: 1700, y: 2690, members: [
      { id: "l86", key: "grove-goldfish-bell", level: 37, x: 1700, y: 2690 },
    ] },
    { id: "s72", key: "grove-cinder-stag", level: 40, x: 1710, y: 2270, members: [
      { id: "l87", key: "grove-cinder-stag", level: 40, x: 1660, y: 2230 },
      { id: "l88", key: "grove-cinder-stag", level: 40, x: 1760, y: 2310 },
    ] },
    { id: "s73", key: "grove-cinder-stag", level: 40, x: 1720, y: 2470, members: [
      { id: "l89", key: "grove-cinder-stag", level: 40, x: 1720, y: 2470 },
    ] },
    { id: "s74", key: "grove-goldfish-bell", level: 37, x: 2040, y: 2630, members: [
      { id: "l90", key: "grove-goldfish-bell", level: 37, x: 2040, y: 2630 },
    ] },
    { id: "s75", key: "grove-cinder-stag", level: 40, x: 2140, y: 2290, members: [
      { id: "l91", key: "grove-cinder-stag", level: 40, x: 2140, y: 2290 },
    ] },
    { id: "s76", key: "grove-goldfish-bell", level: 37, x: 2240, y: 2490, members: [
      { id: "l92", key: "grove-goldfish-bell", level: 37, x: 2240, y: 2490 },
    ] },
    { id: "s77", key: "grove-goldfish-bell", level: 37, x: 2300, y: 2730, members: [
      { id: "l93", key: "grove-goldfish-bell", level: 37, x: 2300, y: 2730 },
    ] },
    { id: "s78", key: "grove-cinder-stag", level: 40, x: 2380, y: 2290, members: [
      { id: "l94", key: "grove-cinder-stag", level: 40, x: 2380, y: 2290 },
    ] },
    { id: "s79", key: "grove-goldfish-bell", level: 37, x: 2460, y: 2490, members: [
      { id: "l95", key: "grove-goldfish-bell", level: 37, x: 2460, y: 2490 },
    ] },
    { id: "s80", key: "grove-goldfish-bell", level: 37, x: 2580, y: 2670, members: [
      { id: "l96", key: "grove-goldfish-bell", level: 37, x: 2580, y: 2670 },
    ] },
    { id: "s81", key: "grove-cinder-stag", level: 40, x: 2740, y: 2270, members: [
      { id: "l97", key: "grove-cinder-stag", level: 40, x: 2740, y: 2270 },
    ] },
    { id: "s82", key: "grove-goldfish-bell", level: 37, x: 2780, y: 2530, members: [
      { id: "l98", key: "grove-goldfish-bell", level: 37, x: 2780, y: 2530 },
    ] },
    { id: "s83", key: "grove-goldfish-bell", level: 36, x: 2780, y: 2810, members: [
      { id: "l99", key: "grove-goldfish-bell", level: 36, x: 2780, y: 2810 },
    ] },
    { id: "s84", key: "grove-goldfish-bell", level: 37, x: 3000, y: 2430, members: [
      { id: "l100", key: "grove-goldfish-bell", level: 37, x: 3000, y: 2430 },
    ] },
    { id: "s85", key: "grove-heartroot-wraith", level: 40, x: 3040, y: 2800, members: [
      { id: "l101", key: "grove-heartroot-wraith", level: 40, x: 3040, y: 2870 },
      { id: "l102", key: "grove-heartroot-wraith", level: 40, x: 3040, y: 2730 },
    ] },
    { id: "s86", key: "grove-heartroot-wraith", level: 41, x: 3360, y: 2190, members: [
      { id: "l103", key: "grove-heartroot-wraith", level: 41, x: 3360, y: 2190 },
    ] },
    { id: "s87", key: "grove-heartroot-wraith", level: 40, x: 3610, y: 2390, members: [
      { id: "l104", key: "grove-heartroot-wraith", level: 40, x: 3580, y: 2450 },
      { id: "l105", key: "grove-heartroot-wraith", level: 40, x: 3640, y: 2330 },
    ] },
    { id: "s88", key: "grove-heartroot-wraith", level: 41, x: 3700, y: 2170, members: [
      { id: "l106", key: "grove-heartroot-wraith", level: 41, x: 3700, y: 2170 },
    ] },
    { id: "s89", key: "grove-heartroot-wraith", level: 41, x: 4640, y: 2590, members: [
      { id: "l107", key: "grove-heartroot-wraith", level: 41, x: 4640, y: 2590 },
    ] },
    { id: "s90", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 2610, members: [
      { id: "l108", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 2610 },
    ] },
    { id: "s91", key: "grove-heartroot-wraith", level: 41, x: 5220, y: 2250, members: [
      { id: "l109", key: "grove-heartroot-wraith", level: 41, x: 5220, y: 2250 },
    ] },
    { id: "s92", key: "grove-amber-cleft", level: 37, x: 5230, y: 2390, members: [
      { id: "l110", key: "grove-amber-cleft", level: 37, x: 5300, y: 2390 },
      { id: "l111", key: "grove-amber-cleft", level: 37, x: 5160, y: 2390 },
    ] },
    { id: "s93", key: "grove-amber-cleft", level: 37, x: 6140, y: 2510, members: [
      { id: "l112", key: "grove-amber-cleft", level: 37, x: 6140, y: 2510 },
    ] },
    { id: "s94", key: "grove-timber-sawyer", level: 38, x: 6320, y: 2650, members: [
      { id: "l113", key: "grove-timber-sawyer", level: 38, x: 6320, y: 2650 },
    ] },
    { id: "s95", key: "grove-amber-cleft", level: 38, x: 6610, y: 2530, members: [
      { id: "l114", key: "grove-amber-cleft", level: 38, x: 6540, y: 2530 },
      { id: "l115", key: "grove-amber-cleft", level: 38, x: 6680, y: 2530 },
    ] },
    { id: "s96", key: "grove-timber-sawyer", level: 38, x: 6420, y: 2350, members: [
      { id: "l116", key: "grove-timber-sawyer", level: 38, x: 6420, y: 2350 },
    ] },
    { id: "s97", key: "grove-timber-sawyer", level: 38, x: 6930, y: 2830, members: [
      { id: "l117", key: "grove-timber-sawyer", level: 38, x: 6980, y: 2870 },
      { id: "l118", key: "grove-timber-sawyer", level: 38, x: 6880, y: 2790 },
    ] },
    { id: "s98", key: "grove-timber-sawyer", level: 38, x: 6960, y: 2590, members: [
      { id: "l119", key: "grove-timber-sawyer", level: 38, x: 6960, y: 2590 },
    ] },
    { id: "s99", key: "grove-timber-sawyer", level: 37, x: 7220, y: 2850, members: [
      { id: "l120", key: "grove-timber-sawyer", level: 37, x: 7220, y: 2850 },
    ] },
    { id: "s100", key: "grove-timber-sawyer", level: 37, x: 7280, y: 2570, members: [
      { id: "l121", key: "grove-timber-sawyer", level: 37, x: 7280, y: 2570 },
    ] },
    { id: "s101", key: "grove-timber-sawyer", level: 38, x: 7460, y: 2810, members: [
      { id: "l122", key: "grove-timber-sawyer", level: 38, x: 7460, y: 2810 },
    ] },
    { id: "s102", key: "grove-timber-sawyer", level: 38, x: 7520, y: 2570, members: [
      { id: "l123", key: "grove-timber-sawyer", level: 38, x: 7520, y: 2570 },
    ] },
    { id: "s103", key: "grove-goldfish-bell", level: 38, x: 680, y: 2950, members: [
      { id: "l124", key: "grove-goldfish-bell", level: 38, x: 680, y: 2950 },
    ] },
    { id: "s104", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2930, members: [
      { id: "l125", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2930 },
    ] },
    { id: "s105", key: "grove-goldfish-bell", level: 37, x: 1940, y: 3210, members: [
      { id: "l126", key: "grove-goldfish-bell", level: 37, x: 1940, y: 3210 },
    ] },
    { id: "s106", key: "grove-goldfish-bell", level: 37, x: 2040, y: 2990, members: [
      { id: "l127", key: "grove-goldfish-bell", level: 37, x: 2040, y: 2990 },
    ] },
    { id: "s107", key: "grove-goldfish-bell", level: 37, x: 2180, y: 3510, members: [
      { id: "l128", key: "grove-goldfish-bell", level: 37, x: 2180, y: 3510 },
    ] },
    { id: "s108", key: "grove-goldfish-bell", level: 37, x: 2560, y: 3390, members: [
      { id: "l129", key: "grove-goldfish-bell", level: 37, x: 2560, y: 3390 },
    ] },
    { id: "s109", key: "grove-goldfish-bell", level: 37, x: 2600, y: 2990, members: [
      { id: "l130", key: "grove-goldfish-bell", level: 37, x: 2600, y: 2990 },
    ] },
    { id: "s110", key: "grove-goldfish-bell", level: 36, x: 3080, y: 3110, members: [
      { id: "l131", key: "grove-goldfish-bell", level: 36, x: 3080, y: 3110 },
    ] },
    { id: "s111", key: "grove-heartroot-wraith", level: 40, x: 3280, y: 2950, members: [
      { id: "l132", key: "grove-heartroot-wraith", level: 40, x: 3280, y: 2950 },
    ] },
    { id: "s112", key: "grove-heartroot-wraith", level: 40, x: 3550, y: 2930, members: [
      { id: "l133", key: "grove-heartroot-wraith", level: 40, x: 3620, y: 2930 },
      { id: "l134", key: "grove-heartroot-wraith", level: 40, x: 3480, y: 2930 },
    ] },
    { id: "s113", key: "grove-heartroot-wraith", level: 40, x: 3850, y: 3110, members: [
      { id: "l135", key: "grove-heartroot-wraith", level: 40, x: 3920, y: 3110 },
      { id: "l136", key: "grove-heartroot-wraith", level: 40, x: 3780, y: 3110 },
    ] },
    { id: "s114", key: "grove-heartroot-wraith", level: 40, x: 4160, y: 3240, members: [
      { id: "l137", key: "grove-heartroot-wraith", level: 40, x: 4100, y: 3270 },
      { id: "l138", key: "grove-heartroot-wraith", level: 40, x: 4220, y: 3210 },
    ] },
    { id: "s115", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3250, members: [
      { id: "l139", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3250 },
    ] },
    { id: "s116", key: "grove-heartroot-wraith", level: 41, x: 4620, y: 3150, members: [
      { id: "l140", key: "grove-heartroot-wraith", level: 41, x: 4620, y: 3150 },
    ] },
    { id: "s117", key: "grove-heartroot-wraith", level: 40, x: 4650, y: 3570, members: [
      { id: "l141", key: "grove-heartroot-wraith", level: 40, x: 4580, y: 3570 },
      { id: "l142", key: "grove-heartroot-wraith", level: 40, x: 4720, y: 3570 },
    ] },
    { id: "s118", key: "grove-heartroot-wraith", level: 41, x: 5020, y: 3310, members: [
      { id: "l143", key: "grove-heartroot-wraith", level: 41, x: 5020, y: 3310 },
    ] },
    { id: "s119", key: "grove-heartroot-wraith", level: 41, x: 5140, y: 2950, members: [
      { id: "l144", key: "grove-heartroot-wraith", level: 41, x: 5140, y: 2950 },
    ] },
    { id: "s120", key: "grove-heartroot-wraith", level: 41, x: 5240, y: 3240, members: [
      { id: "l145", key: "grove-heartroot-wraith", level: 41, x: 5240, y: 3170 },
      { id: "l146", key: "grove-heartroot-wraith", level: 41, x: 5240, y: 3310 },
    ] },
    { id: "s121", key: "grove-amber-cleft", level: 36, x: 5260, y: 3550, members: [
      { id: "l147", key: "grove-amber-cleft", level: 36, x: 5260, y: 3550 },
    ] },
    { id: "s122", key: "grove-heartroot-wraith", level: 41, x: 5400, y: 2890, members: [
      { id: "l148", key: "grove-heartroot-wraith", level: 41, x: 5400, y: 2890 },
    ] },
    { id: "s123", key: "grove-amber-cleft", level: 37, x: 5000, y: 2810, members: [
      { id: "l149", key: "grove-amber-cleft", level: 37, x: 5000, y: 2810 },
    ] },
    { id: "s124", key: "grove-amber-cleft", level: 37, x: 5760, y: 3590, members: [
      { id: "l150", key: "grove-amber-cleft", level: 37, x: 5760, y: 3590 },
    ] },
    { id: "s125", key: "grove-amber-cleft", level: 37, x: 5880, y: 3170, members: [
      { id: "l151", key: "grove-amber-cleft", level: 37, x: 5880, y: 3170 },
    ] },
    { id: "s126", key: "grove-timber-sawyer", level: 38, x: 6690, y: 2890, members: [
      { id: "l152", key: "grove-timber-sawyer", level: 38, x: 6760, y: 2890 },
      { id: "l153", key: "grove-timber-sawyer", level: 38, x: 6620, y: 2890 },
    ] },
    { id: "s127", key: "grove-timber-sawyer", level: 38, x: 7340, y: 3590, members: [
      { id: "l154", key: "grove-timber-sawyer", level: 38, x: 7340, y: 3590 },
    ] },
    { id: "s128", key: "grove-timber-sawyer", level: 38, x: 7720, y: 2940, members: [
      { id: "l155", key: "grove-timber-sawyer", level: 38, x: 7720, y: 2870 },
      { id: "l156", key: "grove-timber-sawyer", level: 38, x: 7720, y: 3010 },
    ] },
    { id: "s129", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010, members: [
      { id: "l157", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010 },
    ] },
    { id: "s130", key: "grove-goldfish-bell", level: 38, x: 690, y: 3810, members: [
      { id: "l158", key: "grove-goldfish-bell", level: 38, x: 660, y: 3770 },
      { id: "l159", key: "grove-goldfish-bell", level: 38, x: 720, y: 3850 },
    ] },
    { id: "s131", key: "grove-goldfish-bell", level: 37, x: 900, y: 3930, members: [
      { id: "l160", key: "grove-goldfish-bell", level: 37, x: 900, y: 3930 },
    ] },
    { id: "s132", key: "grove-goldfish-bell", level: 36, x: 1510, y: 3930, members: [
      { id: "l161", key: "grove-goldfish-bell", level: 36, x: 1580, y: 3930 },
      { id: "l162", key: "grove-goldfish-bell", level: 36, x: 1440, y: 3930 },
    ] },
    { id: "s133", key: "grove-goldfish-bell", level: 37, x: 1920, y: 3630, members: [
      { id: "l163", key: "grove-goldfish-bell", level: 37, x: 1920, y: 3630 },
    ] },
    { id: "s134", key: "grove-goldfish-bell", level: 38, x: 1920, y: 3850, members: [
      { id: "l164", key: "grove-goldfish-bell", level: 38, x: 1920, y: 3850 },
    ] },
    { id: "s135", key: "grove-goldfish-bell", level: 38, x: 2100, y: 4010, members: [
      { id: "l165", key: "grove-goldfish-bell", level: 38, x: 2100, y: 4010 },
    ] },
    { id: "s136", key: "grove-goldfish-bell", level: 37, x: 2260, y: 3830, members: [
      { id: "l166", key: "grove-goldfish-bell", level: 37, x: 2260, y: 3830 },
    ] },
    { id: "s137", key: "grove-goldfish-bell", level: 37, x: 2600, y: 3950, members: [
      { id: "l167", key: "grove-goldfish-bell", level: 37, x: 2600, y: 3950 },
    ] },
    { id: "s138", key: "grove-goldfish-bell", level: 36, x: 2820, y: 4010, members: [
      { id: "l168", key: "grove-goldfish-bell", level: 36, x: 2820, y: 4010 },
    ] },
    { id: "s139", key: "grove-goldfish-bell", level: 36, x: 2840, y: 3650, members: [
      { id: "l169", key: "grove-goldfish-bell", level: 36, x: 2840, y: 3650 },
    ] },
    { id: "s140", key: "grove-heartroot-wraith", level: 40, x: 3540, y: 3860, members: [
      { id: "l170", key: "grove-heartroot-wraith", level: 40, x: 3540, y: 3930 },
      { id: "l171", key: "grove-heartroot-wraith", level: 40, x: 3540, y: 3790 },
    ] },
    { id: "s141", key: "grove-heartroot-wraith", level: 40, x: 3780, y: 3930, members: [
      { id: "l172", key: "grove-heartroot-wraith", level: 40, x: 3780, y: 3930 },
    ] },
    { id: "s142", key: "grove-heartroot-wraith", level: 40, x: 4620, y: 3890, members: [
      { id: "l173", key: "grove-heartroot-wraith", level: 40, x: 4620, y: 3890 },
    ] },
    { id: "s143", key: "grove-amber-cleft", level: 36, x: 5280, y: 4010, members: [
      { id: "l174", key: "grove-amber-cleft", level: 36, x: 5280, y: 4010 },
    ] },
    { id: "s144", key: "grove-amber-cleft", level: 37, x: 6000, y: 3770, members: [
      { id: "l175", key: "grove-amber-cleft", level: 37, x: 6000, y: 3770 },
    ] },
    { id: "s145", key: "grove-amber-cleft", level: 37, x: 6260, y: 3890, members: [
      { id: "l176", key: "grove-amber-cleft", level: 37, x: 6260, y: 3890 },
    ] },
    { id: "s146", key: "grove-amber-cleft", level: 36, x: 6440, y: 3730, members: [
      { id: "l177", key: "grove-amber-cleft", level: 36, x: 6440, y: 3730 },
    ] },
    { id: "s147", key: "grove-amber-cleft", level: 37, x: 6520, y: 3990, members: [
      { id: "l178", key: "grove-amber-cleft", level: 37, x: 6520, y: 3990 },
    ] },
    { id: "s148", key: "grove-amber-cleft", level: 37, x: 6660, y: 3750, members: [
      { id: "l179", key: "grove-amber-cleft", level: 37, x: 6660, y: 3750 },
    ] },
    { id: "s149", key: "grove-amber-cleft", level: 38, x: 6720, y: 3990, members: [
      { id: "l180", key: "grove-amber-cleft", level: 38, x: 6780, y: 4010 },
      { id: "l181", key: "grove-amber-cleft", level: 38, x: 6660, y: 3970 },
    ] },
    { id: "s150", key: "grove-amber-cleft", level: 38, x: 7460, y: 3900, members: [
      { id: "l182", key: "grove-amber-cleft", level: 38, x: 7460, y: 3970 },
      { id: "l183", key: "grove-amber-cleft", level: 38, x: 7460, y: 3830 },
    ] },
    { id: "s151", key: "grove-amber-cleft", level: 38, x: 7740, y: 3630, members: [
      { id: "l184", key: "grove-amber-cleft", level: 38, x: 7740, y: 3630 },
    ] },
  ],
  // caravan-camp-01: 180 ตัว (เดี่ยว 108 · คู่ 36) · รวมกับฝูง 145 = 325
  "caravan-camp-01": [
    { id: "s1", key: "camp-undertow", level: 27, x: 1300, y: 720, members: [
      { id: "l1", key: "camp-undertow", level: 27, x: 1300, y: 720 },
    ] },
    { id: "s2", key: "camp-undertow", level: 27, x: 1670, y: 600, members: [
      { id: "l2", key: "camp-undertow", level: 27, x: 1600, y: 600 },
      { id: "l3", key: "camp-undertow", level: 27, x: 1740, y: 600 },
    ] },
    { id: "s3", key: "camp-undertow", level: 27, x: 2000, y: 640, members: [
      { id: "l4", key: "camp-undertow", level: 27, x: 2000, y: 640 },
    ] },
    { id: "s4", key: "camp-undertow", level: 27, x: 2240, y: 580, members: [
      { id: "l5", key: "camp-undertow", level: 27, x: 2240, y: 580 },
    ] },
    { id: "s5", key: "camp-undertow", level: 27, x: 2420, y: 590, members: [
      { id: "l6", key: "camp-undertow", level: 27, x: 2480, y: 560 },
      { id: "l7", key: "camp-undertow", level: 27, x: 2360, y: 620 },
    ] },
    { id: "s6", key: "camp-undertow", level: 27, x: 3030, y: 600, members: [
      { id: "l8", key: "camp-undertow", level: 27, x: 3100, y: 600 },
      { id: "l9", key: "camp-undertow", level: 27, x: 2960, y: 600 },
    ] },
    { id: "s7", key: "camp-coal-pot", level: 29, x: 3560, y: 560, members: [
      { id: "l10", key: "camp-coal-pot", level: 29, x: 3560, y: 560 },
    ] },
    { id: "s8", key: "camp-gale-wheel", level: 30, x: 5280, y: 580, members: [
      { id: "l11", key: "camp-gale-wheel", level: 30, x: 5280, y: 580 },
    ] },
    { id: "s9", key: "camp-gale-wheel", level: 31, x: 5960, y: 560, members: [
      { id: "l12", key: "camp-gale-wheel", level: 31, x: 5960, y: 560 },
    ] },
    { id: "s10", key: "camp-gale-wheel", level: 31, x: 6340, y: 560, members: [
      { id: "l13", key: "camp-gale-wheel", level: 31, x: 6340, y: 560 },
    ] },
    { id: "s11", key: "camp-gale-wheel", level: 31, x: 7320, y: 660, members: [
      { id: "l14", key: "camp-gale-wheel", level: 31, x: 7320, y: 660 },
    ] },
    { id: "s12", key: "camp-provision-rat", level: 26, x: 560, y: 940, members: [
      { id: "l15", key: "camp-provision-rat", level: 26, x: 560, y: 940 },
    ] },
    { id: "s13", key: "camp-provision-rat", level: 26, x: 900, y: 980, members: [
      { id: "l16", key: "camp-provision-rat", level: 26, x: 900, y: 980 },
    ] },
    { id: "s14", key: "camp-provision-rat", level: 26, x: 980, y: 1320, members: [
      { id: "l17", key: "camp-provision-rat", level: 26, x: 980, y: 1320 },
    ] },
    { id: "s15", key: "camp-undertow", level: 27, x: 1040, y: 760, members: [
      { id: "l18", key: "camp-undertow", level: 27, x: 1040, y: 760 },
    ] },
    { id: "s16", key: "camp-undertow", level: 27, x: 1260, y: 960, members: [
      { id: "l19", key: "camp-undertow", level: 27, x: 1260, y: 960 },
    ] },
    { id: "s17", key: "camp-provision-rat", level: 27, x: 1300, y: 1420, members: [
      { id: "l20", key: "camp-provision-rat", level: 27, x: 1300, y: 1420 },
    ] },
    { id: "s18", key: "camp-undertow", level: 26, x: 1460, y: 1160, members: [
      { id: "l21", key: "camp-undertow", level: 26, x: 1460, y: 1160 },
    ] },
    { id: "s19", key: "camp-undertow", level: 27, x: 1560, y: 940, members: [
      { id: "l22", key: "camp-undertow", level: 27, x: 1560, y: 940 },
    ] },
    { id: "s20", key: "camp-undertow", level: 27, x: 1650, y: 1420, members: [
      { id: "l23", key: "camp-undertow", level: 27, x: 1720, y: 1420 },
      { id: "l24", key: "camp-undertow", level: 27, x: 1580, y: 1420 },
    ] },
    { id: "s21", key: "camp-undertow", level: 28, x: 2180, y: 840, members: [
      { id: "l25", key: "camp-undertow", level: 28, x: 2180, y: 840 },
    ] },
    { id: "s22", key: "camp-undertow", level: 28, x: 2240, y: 1150, members: [
      { id: "l26", key: "camp-undertow", level: 28, x: 2240, y: 1220 },
      { id: "l27", key: "camp-undertow", level: 28, x: 2240, y: 1080 },
    ] },
    { id: "s23", key: "camp-undertow", level: 28, x: 2500, y: 1360, members: [
      { id: "l28", key: "camp-undertow", level: 28, x: 2500, y: 1360 },
    ] },
    { id: "s24", key: "camp-undertow", level: 27, x: 2580, y: 1160, members: [
      { id: "l29", key: "camp-undertow", level: 27, x: 2640, y: 1180 },
      { id: "l30", key: "camp-undertow", level: 27, x: 2520, y: 1140 },
    ] },
    { id: "s25", key: "camp-undertow", level: 27, x: 3080, y: 900, members: [
      { id: "l31", key: "camp-undertow", level: 27, x: 3080, y: 900 },
    ] },
    { id: "s26", key: "camp-undertow", level: 27, x: 3260, y: 1120, members: [
      { id: "l32", key: "camp-undertow", level: 27, x: 3260, y: 1120 },
    ] },
    { id: "s27", key: "camp-undertow", level: 27, x: 3440, y: 880, members: [
      { id: "l33", key: "camp-undertow", level: 27, x: 3440, y: 880 },
    ] },
    { id: "s28", key: "camp-coal-pot", level: 29, x: 3700, y: 940, members: [
      { id: "l34", key: "camp-coal-pot", level: 29, x: 3700, y: 940 },
    ] },
    { id: "s29", key: "camp-coal-pot", level: 29, x: 4180, y: 1400, members: [
      { id: "l35", key: "camp-coal-pot", level: 29, x: 4180, y: 1400 },
    ] },
    { id: "s30", key: "camp-coal-pot", level: 29, x: 4450, y: 1420, members: [
      { id: "l36", key: "camp-coal-pot", level: 29, x: 4520, y: 1420 },
      { id: "l37", key: "camp-coal-pot", level: 29, x: 4380, y: 1420 },
    ] },
    { id: "s31", key: "camp-coal-pot", level: 29, x: 4480, y: 880, members: [
      { id: "l38", key: "camp-coal-pot", level: 29, x: 4480, y: 880 },
    ] },
    { id: "s32", key: "camp-coal-pot", level: 29, x: 4500, y: 1100, members: [
      { id: "l39", key: "camp-coal-pot", level: 29, x: 4500, y: 1100 },
    ] },
    { id: "s33", key: "camp-coal-pot", level: 29, x: 4880, y: 1000, members: [
      { id: "l40", key: "camp-coal-pot", level: 29, x: 4880, y: 1000 },
    ] },
    { id: "s34", key: "camp-coal-pot", level: 29, x: 4900, y: 1320, members: [
      { id: "l41", key: "camp-coal-pot", level: 29, x: 4900, y: 1320 },
    ] },
    { id: "s35", key: "camp-gale-wheel", level: 30, x: 5100, y: 800, members: [
      { id: "l42", key: "camp-gale-wheel", level: 30, x: 5100, y: 800 },
    ] },
    { id: "s36", key: "camp-gale-wheel", level: 30, x: 5160, y: 1120, members: [
      { id: "l43", key: "camp-gale-wheel", level: 30, x: 5160, y: 1120 },
    ] },
    { id: "s37", key: "camp-gale-wheel", level: 30, x: 5390, y: 1120, members: [
      { id: "l44", key: "camp-gale-wheel", level: 30, x: 5420, y: 1180 },
      { id: "l45", key: "camp-gale-wheel", level: 30, x: 5360, y: 1060 },
    ] },
    { id: "s38", key: "camp-gale-wheel", level: 30, x: 5800, y: 1260, members: [
      { id: "l46", key: "camp-gale-wheel", level: 30, x: 5800, y: 1260 },
    ] },
    { id: "s39", key: "camp-gale-wheel", level: 30, x: 5980, y: 840, members: [
      { id: "l47", key: "camp-gale-wheel", level: 30, x: 5980, y: 840 },
    ] },
    { id: "s40", key: "camp-gale-wheel", level: 30, x: 6060, y: 1420, members: [
      { id: "l48", key: "camp-gale-wheel", level: 30, x: 6060, y: 1420 },
    ] },
    { id: "s41", key: "camp-gale-wheel", level: 30, x: 6180, y: 1110, members: [
      { id: "l49", key: "camp-gale-wheel", level: 30, x: 6180, y: 1180 },
      { id: "l50", key: "camp-gale-wheel", level: 30, x: 6180, y: 1040 },
    ] },
    { id: "s42", key: "camp-gale-wheel", level: 30, x: 6310, y: 920, members: [
      { id: "l51", key: "camp-gale-wheel", level: 30, x: 6240, y: 920 },
      { id: "l52", key: "camp-gale-wheel", level: 30, x: 6380, y: 920 },
    ] },
    { id: "s43", key: "camp-gale-wheel", level: 30, x: 6770, y: 1000, members: [
      { id: "l53", key: "camp-gale-wheel", level: 30, x: 6700, y: 1000 },
      { id: "l54", key: "camp-gale-wheel", level: 30, x: 6840, y: 1000 },
    ] },
    { id: "s44", key: "camp-gale-wheel", level: 31, x: 7060, y: 860, members: [
      { id: "l55", key: "camp-gale-wheel", level: 31, x: 7060, y: 860 },
    ] },
    { id: "s45", key: "camp-gale-wheel", level: 31, x: 7260, y: 1040, members: [
      { id: "l56", key: "camp-gale-wheel", level: 31, x: 7260, y: 1040 },
    ] },
    { id: "s46", key: "camp-gale-wheel", level: 31, x: 7340, y: 1340, members: [
      { id: "l57", key: "camp-gale-wheel", level: 31, x: 7340, y: 1340 },
    ] },
    { id: "s47", key: "camp-gale-wheel", level: 31, x: 7620, y: 1350, members: [
      { id: "l58", key: "camp-gale-wheel", level: 31, x: 7620, y: 1420 },
      { id: "l59", key: "camp-gale-wheel", level: 31, x: 7620, y: 1280 },
    ] },
    { id: "s48", key: "camp-provision-rat", level: 27, x: 600, y: 1800, members: [
      { id: "l60", key: "camp-provision-rat", level: 27, x: 600, y: 1800 },
    ] },
    { id: "s49", key: "camp-provision-rat", level: 27, x: 830, y: 1700, members: [
      { id: "l61", key: "camp-provision-rat", level: 27, x: 860, y: 1760 },
      { id: "l62", key: "camp-provision-rat", level: 27, x: 800, y: 1640 },
    ] },
    { id: "s50", key: "camp-provision-rat", level: 27, x: 1290, y: 1640, members: [
      { id: "l63", key: "camp-provision-rat", level: 27, x: 1220, y: 1640 },
      { id: "l64", key: "camp-provision-rat", level: 27, x: 1360, y: 1640 },
    ] },
    { id: "s51", key: "camp-provision-rat", level: 27, x: 1460, y: 1840, members: [
      { id: "l65", key: "camp-provision-rat", level: 27, x: 1460, y: 1840 },
    ] },
    { id: "s52", key: "camp-provision-rat", level: 28, x: 1510, y: 2140, members: [
      { id: "l66", key: "camp-provision-rat", level: 28, x: 1580, y: 2140 },
      { id: "l67", key: "camp-provision-rat", level: 28, x: 1440, y: 2140 },
    ] },
    { id: "s53", key: "camp-provision-rat", level: 27, x: 1760, y: 1740, members: [
      { id: "l68", key: "camp-provision-rat", level: 27, x: 1760, y: 1740 },
    ] },
    { id: "s54", key: "camp-provision-rat", level: 27, x: 2020, y: 1820, members: [
      { id: "l69", key: "camp-provision-rat", level: 27, x: 2020, y: 1820 },
    ] },
    { id: "s55", key: "camp-provision-rat", level: 27, x: 2080, y: 2080, members: [
      { id: "l70", key: "camp-provision-rat", level: 27, x: 2080, y: 2080 },
    ] },
    { id: "s56", key: "camp-undertow", level: 28, x: 2120, y: 1560, members: [
      { id: "l71", key: "camp-undertow", level: 28, x: 2120, y: 1560 },
    ] },
    { id: "s57", key: "camp-undertow", level: 28, x: 2360, y: 1780, members: [
      { id: "l72", key: "camp-undertow", level: 28, x: 2360, y: 1780 },
    ] },
    { id: "s58", key: "camp-undertow", level: 27, x: 2460, y: 2100, members: [
      { id: "l73", key: "camp-undertow", level: 27, x: 2460, y: 2100 },
    ] },
    { id: "s59", key: "camp-coal-pot", level: 29, x: 4140, y: 1660, members: [
      { id: "l74", key: "camp-coal-pot", level: 29, x: 4140, y: 1660 },
    ] },
    { id: "s60", key: "camp-coal-pot", level: 29, x: 4730, y: 2100, members: [
      { id: "l75", key: "camp-coal-pot", level: 29, x: 4660, y: 2100 },
      { id: "l76", key: "camp-coal-pot", level: 29, x: 4800, y: 2100 },
    ] },
    { id: "s61", key: "camp-gale-wheel", level: 30, x: 4930, y: 1680, members: [
      { id: "l77", key: "camp-gale-wheel", level: 30, x: 5000, y: 1680 },
      { id: "l78", key: "camp-gale-wheel", level: 30, x: 4860, y: 1680 },
    ] },
    { id: "s62", key: "camp-gale-wheel", level: 30, x: 5010, y: 2140, members: [
      { id: "l79", key: "camp-gale-wheel", level: 30, x: 5080, y: 2140 },
      { id: "l80", key: "camp-gale-wheel", level: 30, x: 4940, y: 2140 },
    ] },
    { id: "s63", key: "camp-gale-wheel", level: 30, x: 5160, y: 1460, members: [
      { id: "l81", key: "camp-gale-wheel", level: 30, x: 5160, y: 1460 },
    ] },
    { id: "s64", key: "camp-gale-wheel", level: 30, x: 5380, y: 1860, members: [
      { id: "l82", key: "camp-gale-wheel", level: 30, x: 5380, y: 1860 },
    ] },
    { id: "s65", key: "camp-gale-wheel", level: 30, x: 5700, y: 1820, members: [
      { id: "l83", key: "camp-gale-wheel", level: 30, x: 5700, y: 1820 },
    ] },
    { id: "s66", key: "camp-gale-wheel", level: 30, x: 5860, y: 2140, members: [
      { id: "l84", key: "camp-gale-wheel", level: 30, x: 5860, y: 2140 },
    ] },
    { id: "s67", key: "camp-gale-wheel", level: 30, x: 5890, y: 1600, members: [
      { id: "l85", key: "camp-gale-wheel", level: 30, x: 5820, y: 1600 },
      { id: "l86", key: "camp-gale-wheel", level: 30, x: 5960, y: 1600 },
    ] },
    { id: "s68", key: "camp-gale-wheel", level: 30, x: 6220, y: 1660, members: [
      { id: "l87", key: "camp-gale-wheel", level: 30, x: 6220, y: 1660 },
    ] },
    { id: "s69", key: "camp-gale-wheel", level: 30, x: 6420, y: 1820, members: [
      { id: "l88", key: "camp-gale-wheel", level: 30, x: 6420, y: 1820 },
    ] },
    { id: "s70", key: "camp-gale-wheel", level: 30, x: 6480, y: 2140, members: [
      { id: "l89", key: "camp-gale-wheel", level: 30, x: 6480, y: 2140 },
    ] },
    { id: "s71", key: "camp-gale-wheel", level: 30, x: 7050, y: 1660, members: [
      { id: "l90", key: "camp-gale-wheel", level: 30, x: 7120, y: 1660 },
      { id: "l91", key: "camp-gale-wheel", level: 30, x: 6980, y: 1660 },
    ] },
    { id: "s72", key: "camp-gale-wheel", level: 30, x: 6780, y: 1640, members: [
      { id: "l92", key: "camp-gale-wheel", level: 30, x: 6780, y: 1640 },
    ] },
    { id: "s73", key: "camp-provision-rat", level: 26, x: 560, y: 2660, members: [
      { id: "l93", key: "camp-provision-rat", level: 26, x: 560, y: 2660 },
    ] },
    { id: "s74", key: "camp-provision-rat", level: 27, x: 1660, y: 2480, members: [
      { id: "l94", key: "camp-provision-rat", level: 27, x: 1660, y: 2480 },
    ] },
    { id: "s75", key: "camp-pollen-maw", level: 28, x: 2620, y: 2720, members: [
      { id: "l95", key: "camp-pollen-maw", level: 28, x: 2620, y: 2720 },
    ] },
    { id: "s76", key: "camp-pollen-maw", level: 28, x: 2410, y: 2560, members: [
      { id: "l96", key: "camp-pollen-maw", level: 28, x: 2440, y: 2620 },
      { id: "l97", key: "camp-pollen-maw", level: 28, x: 2380, y: 2500 },
    ] },
    { id: "s77", key: "camp-undertow", level: 27, x: 2480, y: 2380, members: [
      { id: "l98", key: "camp-undertow", level: 27, x: 2480, y: 2380 },
    ] },
    { id: "s78", key: "camp-coal-pot", level: 29, x: 2760, y: 2420, members: [
      { id: "l99", key: "camp-coal-pot", level: 29, x: 2760, y: 2420 },
    ] },
    { id: "s79", key: "camp-coal-pot", level: 29, x: 2990, y: 2540, members: [
      { id: "l100", key: "camp-coal-pot", level: 29, x: 3060, y: 2540 },
      { id: "l101", key: "camp-coal-pot", level: 29, x: 2920, y: 2540 },
    ] },
    { id: "s80", key: "camp-coal-pot", level: 29, x: 3540, y: 2480, members: [
      { id: "l102", key: "camp-coal-pot", level: 29, x: 3540, y: 2480 },
    ] },
    { id: "s81", key: "camp-coal-pot", level: 29, x: 3780, y: 2580, members: [
      { id: "l103", key: "camp-coal-pot", level: 29, x: 3780, y: 2580 },
    ] },
    { id: "s82", key: "camp-coal-pot", level: 29, x: 4280, y: 2620, members: [
      { id: "l104", key: "camp-coal-pot", level: 29, x: 4280, y: 2620 },
    ] },
    { id: "s83", key: "camp-coal-pot", level: 29, x: 4460, y: 2360, members: [
      { id: "l105", key: "camp-coal-pot", level: 29, x: 4460, y: 2360 },
    ] },
    { id: "s84", key: "camp-coal-pot", level: 29, x: 4820, y: 2420, members: [
      { id: "l106", key: "camp-coal-pot", level: 29, x: 4820, y: 2420 },
    ] },
    { id: "s85", key: "camp-coal-pot", level: 29, x: 5220, y: 2800, members: [
      { id: "l107", key: "camp-coal-pot", level: 29, x: 5220, y: 2800 },
    ] },
    { id: "s86", key: "camp-coal-pot", level: 29, x: 5230, y: 2580, members: [
      { id: "l108", key: "camp-coal-pot", level: 29, x: 5300, y: 2580 },
      { id: "l109", key: "camp-coal-pot", level: 29, x: 5160, y: 2580 },
    ] },
    { id: "s87", key: "camp-gale-wheel", level: 30, x: 5340, y: 2220, members: [
      { id: "l110", key: "camp-gale-wheel", level: 30, x: 5340, y: 2220 },
    ] },
    { id: "s88", key: "camp-gale-wheel", level: 30, x: 5620, y: 2160, members: [
      { id: "l111", key: "camp-gale-wheel", level: 30, x: 5620, y: 2160 },
    ] },
    { id: "s89", key: "camp-red-bluff-bison", level: 31, x: 5660, y: 2650, members: [
      { id: "l112", key: "camp-red-bluff-bison", level: 31, x: 5660, y: 2720 },
      { id: "l113", key: "camp-red-bluff-bison", level: 31, x: 5660, y: 2580 },
    ] },
    { id: "s90", key: "camp-red-bluff-bison", level: 32, x: 6090, y: 2420, members: [
      { id: "l114", key: "camp-red-bluff-bison", level: 32, x: 6160, y: 2420 },
      { id: "l115", key: "camp-red-bluff-bison", level: 32, x: 6020, y: 2420 },
    ] },
    { id: "s91", key: "camp-red-bluff-bison", level: 31, x: 6300, y: 2680, members: [
      { id: "l116", key: "camp-red-bluff-bison", level: 31, x: 6300, y: 2680 },
    ] },
    { id: "s92", key: "camp-gale-wheel", level: 31, x: 6420, y: 2440, members: [
      { id: "l117", key: "camp-gale-wheel", level: 31, x: 6420, y: 2440 },
    ] },
    { id: "s93", key: "camp-red-bluff-bison", level: 31, x: 6680, y: 2800, members: [
      { id: "l118", key: "camp-red-bluff-bison", level: 31, x: 6680, y: 2800 },
    ] },
    { id: "s94", key: "camp-red-bluff-bison", level: 32, x: 6820, y: 2420, members: [
      { id: "l119", key: "camp-red-bluff-bison", level: 32, x: 6820, y: 2420 },
    ] },
    { id: "s95", key: "camp-red-bluff-bison", level: 31, x: 7440, y: 2700, members: [
      { id: "l120", key: "camp-red-bluff-bison", level: 31, x: 7440, y: 2700 },
    ] },
    { id: "s96", key: "camp-pollen-maw", level: 27, x: 1460, y: 3120, members: [
      { id: "l121", key: "camp-pollen-maw", level: 27, x: 1460, y: 3120 },
    ] },
    { id: "s97", key: "camp-provision-rat", level: 26, x: 1520, y: 3480, members: [
      { id: "l122", key: "camp-provision-rat", level: 26, x: 1520, y: 3480 },
    ] },
    { id: "s98", key: "camp-pollen-maw", level: 27, x: 1720, y: 2890, members: [
      { id: "l123", key: "camp-pollen-maw", level: 27, x: 1720, y: 2820 },
      { id: "l124", key: "camp-pollen-maw", level: 27, x: 1720, y: 2960 },
    ] },
    { id: "s99", key: "camp-pollen-maw", level: 28, x: 1760, y: 3220, members: [
      { id: "l125", key: "camp-pollen-maw", level: 28, x: 1760, y: 3220 },
    ] },
    { id: "s100", key: "camp-pollen-maw", level: 28, x: 1820, y: 3490, members: [
      { id: "l126", key: "camp-pollen-maw", level: 28, x: 1820, y: 3560 },
      { id: "l127", key: "camp-pollen-maw", level: 28, x: 1820, y: 3420 },
    ] },
    { id: "s101", key: "camp-pollen-maw", level: 28, x: 1960, y: 3240, members: [
      { id: "l128", key: "camp-pollen-maw", level: 28, x: 1960, y: 3240 },
    ] },
    { id: "s102", key: "camp-pollen-maw", level: 27, x: 2160, y: 3360, members: [
      { id: "l129", key: "camp-pollen-maw", level: 27, x: 2160, y: 3360 },
    ] },
    { id: "s103", key: "camp-pollen-maw", level: 28, x: 2880, y: 3240, members: [
      { id: "l130", key: "camp-pollen-maw", level: 28, x: 2880, y: 3240 },
    ] },
    { id: "s104", key: "camp-pollen-maw", level: 28, x: 3220, y: 3090, members: [
      { id: "l131", key: "camp-pollen-maw", level: 28, x: 3220, y: 3160 },
      { id: "l132", key: "camp-pollen-maw", level: 28, x: 3220, y: 3020 },
    ] },
    { id: "s105", key: "camp-pollen-maw", level: 28, x: 3320, y: 3560, members: [
      { id: "l133", key: "camp-pollen-maw", level: 28, x: 3320, y: 3560 },
    ] },
    { id: "s106", key: "camp-pollen-maw", level: 28, x: 3460, y: 3280, members: [
      { id: "l134", key: "camp-pollen-maw", level: 28, x: 3460, y: 3280 },
    ] },
    { id: "s107", key: "camp-coal-pot", level: 29, x: 3740, y: 2880, members: [
      { id: "l135", key: "camp-coal-pot", level: 29, x: 3740, y: 2880 },
    ] },
    { id: "s108", key: "camp-coal-pot", level: 29, x: 4400, y: 2890, members: [
      { id: "l136", key: "camp-coal-pot", level: 29, x: 4400, y: 2960 },
      { id: "l137", key: "camp-coal-pot", level: 29, x: 4400, y: 2820 },
    ] },
    { id: "s109", key: "camp-coal-pot", level: 29, x: 4540, y: 3180, members: [
      { id: "l138", key: "camp-coal-pot", level: 29, x: 4540, y: 3180 },
    ] },
    { id: "s110", key: "camp-pollen-maw", level: 28, x: 4560, y: 3500, members: [
      { id: "l139", key: "camp-pollen-maw", level: 28, x: 4560, y: 3500 },
    ] },
    { id: "s111", key: "camp-coal-pot", level: 29, x: 5160, y: 3120, members: [
      { id: "l140", key: "camp-coal-pot", level: 29, x: 5160, y: 3120 },
    ] },
    { id: "s112", key: "camp-red-bluff-bison", level: 31, x: 5400, y: 2980, members: [
      { id: "l141", key: "camp-red-bluff-bison", level: 31, x: 5400, y: 2980 },
    ] },
    { id: "s113", key: "camp-red-bluff-bison", level: 31, x: 5600, y: 3240, members: [
      { id: "l142", key: "camp-red-bluff-bison", level: 31, x: 5600, y: 3240 },
    ] },
    { id: "s114", key: "camp-red-bluff-bison", level: 31, x: 5760, y: 2960, members: [
      { id: "l143", key: "camp-red-bluff-bison", level: 31, x: 5760, y: 2960 },
    ] },
    { id: "s115", key: "camp-red-bluff-bison", level: 32, x: 5900, y: 3240, members: [
      { id: "l144", key: "camp-red-bluff-bison", level: 32, x: 5900, y: 3240 },
    ] },
    { id: "s116", key: "camp-red-bluff-bison", level: 32, x: 6000, y: 3000, members: [
      { id: "l145", key: "camp-red-bluff-bison", level: 32, x: 6000, y: 3000 },
    ] },
    { id: "s117", key: "camp-red-bluff-bison", level: 32, x: 6220, y: 3430, members: [
      { id: "l146", key: "camp-red-bluff-bison", level: 32, x: 6220, y: 3500 },
      { id: "l147", key: "camp-red-bluff-bison", level: 32, x: 6220, y: 3360 },
    ] },
    { id: "s118", key: "camp-red-bluff-bison", level: 31, x: 6240, y: 2920, members: [
      { id: "l148", key: "camp-red-bluff-bison", level: 31, x: 6240, y: 2920 },
    ] },
    { id: "s119", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 3570, members: [
      { id: "l149", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 3640 },
      { id: "l150", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 3500 },
    ] },
    { id: "s120", key: "camp-red-bluff-bison", level: 31, x: 6780, y: 3260, members: [
      { id: "l151", key: "camp-red-bluff-bison", level: 31, x: 6780, y: 3260 },
    ] },
    { id: "s121", key: "camp-red-bluff-bison", level: 30, x: 6900, y: 2950, members: [
      { id: "l152", key: "camp-red-bluff-bison", level: 30, x: 6900, y: 3020 },
      { id: "l153", key: "camp-red-bluff-bison", level: 30, x: 6900, y: 2880 },
    ] },
    { id: "s122", key: "camp-red-bluff-bison", level: 32, x: 7360, y: 3130, members: [
      { id: "l154", key: "camp-red-bluff-bison", level: 32, x: 7400, y: 3180 },
      { id: "l155", key: "camp-red-bluff-bison", level: 32, x: 7320, y: 3080 },
    ] },
    { id: "s123", key: "camp-pollen-maw", level: 27, x: 1120, y: 3980, members: [
      { id: "l156", key: "camp-pollen-maw", level: 27, x: 1120, y: 3980 },
    ] },
    { id: "s124", key: "camp-pollen-maw", level: 28, x: 1860, y: 3940, members: [
      { id: "l157", key: "camp-pollen-maw", level: 28, x: 1860, y: 3940 },
    ] },
    { id: "s125", key: "camp-pollen-maw", level: 28, x: 2540, y: 3740, members: [
      { id: "l158", key: "camp-pollen-maw", level: 28, x: 2540, y: 3740 },
    ] },
    { id: "s126", key: "camp-pollen-maw", level: 28, x: 2740, y: 3980, members: [
      { id: "l159", key: "camp-pollen-maw", level: 28, x: 2740, y: 3980 },
    ] },
    { id: "s127", key: "camp-pollen-maw", level: 28, x: 3060, y: 4000, members: [
      { id: "l160", key: "camp-pollen-maw", level: 28, x: 3060, y: 4000 },
    ] },
    { id: "s128", key: "camp-pollen-maw", level: 28, x: 3260, y: 3820, members: [
      { id: "l161", key: "camp-pollen-maw", level: 28, x: 3260, y: 3820 },
    ] },
    { id: "s129", key: "camp-pollen-maw", level: 28, x: 3440, y: 4000, members: [
      { id: "l162", key: "camp-pollen-maw", level: 28, x: 3440, y: 4000 },
    ] },
    { id: "s130", key: "camp-pollen-maw", level: 28, x: 3650, y: 4000, members: [
      { id: "l163", key: "camp-pollen-maw", level: 28, x: 3720, y: 4000 },
      { id: "l164", key: "camp-pollen-maw", level: 28, x: 3580, y: 4000 },
    ] },
    { id: "s131", key: "camp-pollen-maw", level: 28, x: 4920, y: 3940, members: [
      { id: "l165", key: "camp-pollen-maw", level: 28, x: 4920, y: 3940 },
    ] },
    { id: "s132", key: "camp-red-bluff-bison", level: 31, x: 5130, y: 3720, members: [
      { id: "l166", key: "camp-red-bluff-bison", level: 31, x: 5060, y: 3720 },
      { id: "l167", key: "camp-red-bluff-bison", level: 31, x: 5200, y: 3720 },
    ] },
    { id: "s133", key: "camp-red-bluff-bison", level: 31, x: 5160, y: 4000, members: [
      { id: "l168", key: "camp-red-bluff-bison", level: 31, x: 5160, y: 4000 },
    ] },
    { id: "s134", key: "camp-red-bluff-bison", level: 31, x: 5420, y: 3960, members: [
      { id: "l169", key: "camp-red-bluff-bison", level: 31, x: 5420, y: 3960 },
    ] },
    { id: "s135", key: "camp-red-bluff-bison", level: 31, x: 5540, y: 3700, members: [
      { id: "l170", key: "camp-red-bluff-bison", level: 31, x: 5540, y: 3700 },
    ] },
    { id: "s136", key: "camp-red-bluff-bison", level: 32, x: 5680, y: 3960, members: [
      { id: "l171", key: "camp-red-bluff-bison", level: 32, x: 5680, y: 3960 },
    ] },
    { id: "s137", key: "camp-red-bluff-bison", level: 32, x: 5780, y: 3600, members: [
      { id: "l172", key: "camp-red-bluff-bison", level: 32, x: 5780, y: 3600 },
    ] },
    { id: "s138", key: "camp-red-bluff-bison", level: 32, x: 5940, y: 4000, members: [
      { id: "l173", key: "camp-red-bluff-bison", level: 32, x: 5940, y: 4000 },
    ] },
    { id: "s139", key: "camp-red-bluff-bison", level: 32, x: 6040, y: 3760, members: [
      { id: "l174", key: "camp-red-bluff-bison", level: 32, x: 6040, y: 3760 },
    ] },
    { id: "s140", key: "camp-red-bluff-bison", level: 31, x: 6380, y: 3680, members: [
      { id: "l175", key: "camp-red-bluff-bison", level: 31, x: 6380, y: 3680 },
    ] },
    { id: "s141", key: "camp-red-bluff-bison", level: 32, x: 6620, y: 3940, members: [
      { id: "l176", key: "camp-red-bluff-bison", level: 32, x: 6620, y: 3940 },
    ] },
    { id: "s142", key: "camp-red-bluff-bison", level: 31, x: 6940, y: 3600, members: [
      { id: "l177", key: "camp-red-bluff-bison", level: 31, x: 6940, y: 3600 },
    ] },
    { id: "s143", key: "camp-red-bluff-bison", level: 31, x: 7220, y: 3620, members: [
      { id: "l178", key: "camp-red-bluff-bison", level: 31, x: 7220, y: 3620 },
    ] },
    { id: "s144", key: "camp-red-bluff-bison", level: 32, x: 7420, y: 3930, members: [
      { id: "l179", key: "camp-red-bluff-bison", level: 32, x: 7420, y: 4000 },
      { id: "l180", key: "camp-red-bluff-bison", level: 32, x: 7420, y: 3860 },
    ] },
  ],
  // forest-stairs-01: 100 ตัว (เดี่ยว 62 · คู่ 19) · รวมกับฝูง 80 = 180
  "forest-stairs-01": [
    { id: "s1", key: "stairs-wavefin-viper", level: 17, x: 1920, y: 1670, members: [
      { id: "l1", key: "stairs-wavefin-viper", level: 17, x: 1920, y: 1600 },
      { id: "l2", key: "stairs-wavefin-viper", level: 17, x: 1920, y: 1740 },
    ] },
    { id: "s2", key: "stairs-wavefin-viper", level: 17, x: 1680, y: 780, members: [
      { id: "l3", key: "stairs-wavefin-viper", level: 17, x: 1680, y: 780 },
    ] },
    { id: "s3", key: "stairs-wavefin-viper", level: 17, x: 2100, y: 710, members: [
      { id: "l4", key: "stairs-wavefin-viper", level: 17, x: 2140, y: 760 },
      { id: "l5", key: "stairs-wavefin-viper", level: 17, x: 2060, y: 660 },
    ] },
    { id: "s4", key: "stairs-hidden-pear", level: 16, x: 2800, y: 440, members: [
      { id: "l6", key: "stairs-hidden-pear", level: 16, x: 2800, y: 440 },
    ] },
    { id: "s5", key: "stairs-ringtail-civet", level: 16, x: 3700, y: 420, members: [
      { id: "l7", key: "stairs-ringtail-civet", level: 16, x: 3700, y: 420 },
    ] },
    { id: "s6", key: "stairs-ringtail-civet", level: 16, x: 4020, y: 400, members: [
      { id: "l8", key: "stairs-ringtail-civet", level: 16, x: 4020, y: 400 },
    ] },
    { id: "s7", key: "stairs-ringtail-civet", level: 17, x: 4340, y: 420, members: [
      { id: "l9", key: "stairs-ringtail-civet", level: 17, x: 4400, y: 440 },
      { id: "l10", key: "stairs-ringtail-civet", level: 17, x: 4280, y: 400 },
    ] },
    { id: "s8", key: "stairs-ringtail-civet", level: 17, x: 4580, y: 780, members: [
      { id: "l11", key: "stairs-ringtail-civet", level: 17, x: 4580, y: 780 },
    ] },
    { id: "s9", key: "stairs-ringtail-civet", level: 17, x: 5500, y: 400, members: [
      { id: "l12", key: "stairs-ringtail-civet", level: 17, x: 5500, y: 400 },
    ] },
    { id: "s10", key: "stairs-ringtail-civet", level: 18, x: 5760, y: 600, members: [
      { id: "l13", key: "stairs-ringtail-civet", level: 18, x: 5760, y: 600 },
    ] },
    { id: "s11", key: "stairs-wavefin-viper", level: 17, x: 480, y: 1140, members: [
      { id: "l14", key: "stairs-wavefin-viper", level: 17, x: 480, y: 1140 },
    ] },
    { id: "s12", key: "stairs-wavefin-viper", level: 19, x: 1210, y: 980, members: [
      { id: "l15", key: "stairs-wavefin-viper", level: 19, x: 1180, y: 1020 },
      { id: "l16", key: "stairs-wavefin-viper", level: 19, x: 1240, y: 940 },
    ] },
    { id: "s13", key: "stairs-wavefin-viper", level: 17, x: 1790, y: 1380, members: [
      { id: "l17", key: "stairs-wavefin-viper", level: 17, x: 1860, y: 1380 },
      { id: "l18", key: "stairs-wavefin-viper", level: 17, x: 1720, y: 1380 },
    ] },
    { id: "s14", key: "stairs-wavefin-viper", level: 17, x: 1880, y: 780, members: [
      { id: "l19", key: "stairs-wavefin-viper", level: 17, x: 1880, y: 780 },
    ] },
    { id: "s15", key: "stairs-ember-squirrel", level: 19, x: 2090, y: 1360, members: [
      { id: "l20", key: "stairs-ember-squirrel", level: 19, x: 2160, y: 1360 },
      { id: "l21", key: "stairs-ember-squirrel", level: 19, x: 2020, y: 1360 },
    ] },
    { id: "s16", key: "stairs-wavefin-viper", level: 17, x: 2360, y: 860, members: [
      { id: "l22", key: "stairs-wavefin-viper", level: 17, x: 2360, y: 860 },
    ] },
    { id: "s17", key: "stairs-hidden-pear", level: 16, x: 2400, y: 1060, members: [
      { id: "l23", key: "stairs-hidden-pear", level: 16, x: 2400, y: 1060 },
    ] },
    { id: "s18", key: "stairs-hidden-pear", level: 16, x: 3260, y: 900, members: [
      { id: "l24", key: "stairs-hidden-pear", level: 16, x: 3260, y: 900 },
    ] },
    { id: "s19", key: "stairs-hidden-pear", level: 16, x: 3540, y: 580, members: [
      { id: "l25", key: "stairs-hidden-pear", level: 16, x: 3540, y: 580 },
    ] },
    { id: "s20", key: "stairs-hidden-pear", level: 16, x: 3420, y: 760, members: [
      { id: "l26", key: "stairs-hidden-pear", level: 16, x: 3420, y: 760 },
    ] },
    { id: "s21", key: "stairs-hidden-pear", level: 17, x: 3700, y: 1420, members: [
      { id: "l27", key: "stairs-hidden-pear", level: 17, x: 3700, y: 1420 },
    ] },
    { id: "s22", key: "stairs-hidden-pear", level: 17, x: 3740, y: 800, members: [
      { id: "l28", key: "stairs-hidden-pear", level: 17, x: 3740, y: 800 },
    ] },
    { id: "s23", key: "stairs-hidden-pear", level: 16, x: 3820, y: 1200, members: [
      { id: "l29", key: "stairs-hidden-pear", level: 16, x: 3820, y: 1200 },
    ] },
    { id: "s24", key: "stairs-hidden-pear", level: 17, x: 4020, y: 1420, members: [
      { id: "l30", key: "stairs-hidden-pear", level: 17, x: 4020, y: 1420 },
    ] },
    { id: "s25", key: "stairs-hidden-pear", level: 17, x: 4100, y: 1060, members: [
      { id: "l31", key: "stairs-hidden-pear", level: 17, x: 4100, y: 1060 },
    ] },
    { id: "s26", key: "stairs-ringtail-civet", level: 17, x: 4300, y: 1300, members: [
      { id: "l32", key: "stairs-ringtail-civet", level: 17, x: 4300, y: 1300 },
    ] },
    { id: "s27", key: "stairs-ringtail-civet", level: 17, x: 4520, y: 1100, members: [
      { id: "l33", key: "stairs-ringtail-civet", level: 17, x: 4520, y: 1100 },
    ] },
    { id: "s28", key: "stairs-ringtail-civet", level: 17, x: 4740, y: 1410, members: [
      { id: "l34", key: "stairs-ringtail-civet", level: 17, x: 4740, y: 1480 },
      { id: "l35", key: "stairs-ringtail-civet", level: 17, x: 4740, y: 1340 },
    ] },
    { id: "s29", key: "stairs-ringtail-civet", level: 17, x: 5000, y: 1360, members: [
      { id: "l36", key: "stairs-ringtail-civet", level: 17, x: 5000, y: 1360 },
    ] },
    { id: "s30", key: "stairs-ringtail-civet", level: 17, x: 5180, y: 1200, members: [
      { id: "l37", key: "stairs-ringtail-civet", level: 17, x: 5180, y: 1200 },
    ] },
    { id: "s31", key: "stairs-ringtail-civet", level: 18, x: 5190, y: 900, members: [
      { id: "l38", key: "stairs-ringtail-civet", level: 18, x: 5140, y: 940 },
      { id: "l39", key: "stairs-ringtail-civet", level: 18, x: 5240, y: 860 },
    ] },
    { id: "s32", key: "stairs-ringtail-civet", level: 17, x: 5400, y: 790, members: [
      { id: "l40", key: "stairs-ringtail-civet", level: 17, x: 5360, y: 840 },
      { id: "l41", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 740 },
    ] },
    { id: "s33", key: "stairs-sunhorn-ram", level: 21, x: 530, y: 2000, members: [
      { id: "l42", key: "stairs-sunhorn-ram", level: 21, x: 460, y: 2000 },
      { id: "l43", key: "stairs-sunhorn-ram", level: 21, x: 600, y: 2000 },
    ] },
    { id: "s34", key: "stairs-ember-squirrel", level: 20, x: 840, y: 1980, members: [
      { id: "l44", key: "stairs-ember-squirrel", level: 20, x: 840, y: 1980 },
    ] },
    { id: "s35", key: "stairs-ember-squirrel", level: 20, x: 1340, y: 1760, members: [
      { id: "l45", key: "stairs-ember-squirrel", level: 20, x: 1340, y: 1760 },
    ] },
    { id: "s36", key: "stairs-wavefin-viper", level: 18, x: 1430, y: 1480, members: [
      { id: "l46", key: "stairs-wavefin-viper", level: 18, x: 1360, y: 1480 },
      { id: "l47", key: "stairs-wavefin-viper", level: 18, x: 1500, y: 1480 },
    ] },
    { id: "s37", key: "stairs-wavefin-viper", level: 17, x: 1700, y: 1740, members: [
      { id: "l48", key: "stairs-wavefin-viper", level: 17, x: 1700, y: 1740 },
    ] },
    { id: "s38", key: "stairs-ember-squirrel", level: 19, x: 2060, y: 1740, members: [
      { id: "l49", key: "stairs-ember-squirrel", level: 19, x: 2060, y: 1740 },
    ] },
    { id: "s39", key: "stairs-ember-squirrel", level: 19, x: 2300, y: 1720, members: [
      { id: "l50", key: "stairs-ember-squirrel", level: 19, x: 2300, y: 1720 },
    ] },
    { id: "s40", key: "stairs-wavefin-viper", level: 17, x: 2380, y: 1480, members: [
      { id: "l51", key: "stairs-wavefin-viper", level: 17, x: 2380, y: 1480 },
    ] },
    { id: "s41", key: "stairs-ember-squirrel", level: 19, x: 2400, y: 1920, members: [
      { id: "l52", key: "stairs-ember-squirrel", level: 19, x: 2400, y: 1920 },
    ] },
    { id: "s42", key: "stairs-hidden-pear", level: 16, x: 3100, y: 2120, members: [
      { id: "l53", key: "stairs-hidden-pear", level: 16, x: 3100, y: 2120 },
    ] },
    { id: "s43", key: "stairs-hidden-pear", level: 16, x: 3360, y: 1700, members: [
      { id: "l54", key: "stairs-hidden-pear", level: 16, x: 3360, y: 1700 },
    ] },
    { id: "s44", key: "stairs-gale-hawk", level: 18, x: 3500, y: 1960, members: [
      { id: "l55", key: "stairs-gale-hawk", level: 18, x: 3500, y: 1960 },
    ] },
    { id: "s45", key: "stairs-hidden-pear", level: 17, x: 3940, y: 1770, members: [
      { id: "l56", key: "stairs-hidden-pear", level: 17, x: 3940, y: 1840 },
      { id: "l57", key: "stairs-hidden-pear", level: 17, x: 3940, y: 1700 },
    ] },
    { id: "s46", key: "stairs-hidden-pear", level: 17, x: 4010, y: 2000, members: [
      { id: "l58", key: "stairs-hidden-pear", level: 17, x: 3980, y: 2060 },
      { id: "l59", key: "stairs-hidden-pear", level: 17, x: 4040, y: 1940 },
    ] },
    { id: "s47", key: "stairs-hidden-pear", level: 17, x: 4270, y: 1680, members: [
      { id: "l60", key: "stairs-hidden-pear", level: 17, x: 4340, y: 1680 },
      { id: "l61", key: "stairs-hidden-pear", level: 17, x: 4200, y: 1680 },
    ] },
    { id: "s48", key: "stairs-hidden-pear", level: 17, x: 4420, y: 1960, members: [
      { id: "l62", key: "stairs-hidden-pear", level: 17, x: 4420, y: 1960 },
    ] },
    { id: "s49", key: "stairs-ringtail-civet", level: 17, x: 4640, y: 1880, members: [
      { id: "l63", key: "stairs-ringtail-civet", level: 17, x: 4640, y: 1880 },
    ] },
    { id: "s50", key: "stairs-gale-hawk", level: 19, x: 4840, y: 2060, members: [
      { id: "l64", key: "stairs-gale-hawk", level: 19, x: 4840, y: 2060 },
    ] },
    { id: "s51", key: "stairs-gale-hawk", level: 19, x: 4900, y: 1740, members: [
      { id: "l65", key: "stairs-gale-hawk", level: 19, x: 4900, y: 1740 },
    ] },
    { id: "s52", key: "stairs-ringtail-civet", level: 18, x: 5640, y: 1940, members: [
      { id: "l66", key: "stairs-ringtail-civet", level: 18, x: 5640, y: 1940 },
    ] },
    { id: "s53", key: "stairs-sunhorn-ram", level: 21, x: 780, y: 2320, members: [
      { id: "l67", key: "stairs-sunhorn-ram", level: 21, x: 780, y: 2320 },
    ] },
    { id: "s54", key: "stairs-sunhorn-ram", level: 21, x: 1040, y: 2500, members: [
      { id: "l68", key: "stairs-sunhorn-ram", level: 21, x: 1040, y: 2500 },
    ] },
    { id: "s55", key: "stairs-sunhorn-ram", level: 22, x: 1140, y: 2700, members: [
      { id: "l69", key: "stairs-sunhorn-ram", level: 22, x: 1140, y: 2700 },
    ] },
    { id: "s56", key: "stairs-ember-squirrel", level: 20, x: 1460, y: 2160, members: [
      { id: "l70", key: "stairs-ember-squirrel", level: 20, x: 1460, y: 2160 },
    ] },
    { id: "s57", key: "stairs-ember-squirrel", level: 21, x: 1700, y: 2240, members: [
      { id: "l71", key: "stairs-ember-squirrel", level: 21, x: 1700, y: 2240 },
    ] },
    { id: "s58", key: "stairs-ember-squirrel", level: 20, x: 2320, y: 2720, members: [
      { id: "l72", key: "stairs-ember-squirrel", level: 20, x: 2320, y: 2720 },
    ] },
    { id: "s59", key: "stairs-ember-squirrel", level: 20, x: 2000, y: 2740, members: [
      { id: "l73", key: "stairs-ember-squirrel", level: 20, x: 2000, y: 2740 },
    ] },
    { id: "s60", key: "stairs-ember-squirrel", level: 20, x: 2520, y: 2380, members: [
      { id: "l74", key: "stairs-ember-squirrel", level: 20, x: 2520, y: 2380 },
    ] },
    { id: "s61", key: "stairs-ember-squirrel", level: 20, x: 2500, y: 2600, members: [
      { id: "l75", key: "stairs-ember-squirrel", level: 20, x: 2500, y: 2600 },
    ] },
    { id: "s62", key: "stairs-ember-squirrel", level: 19, x: 2740, y: 2360, members: [
      { id: "l76", key: "stairs-ember-squirrel", level: 19, x: 2740, y: 2360 },
    ] },
    { id: "s63", key: "stairs-ember-squirrel", level: 20, x: 3060, y: 2420, members: [
      { id: "l77", key: "stairs-ember-squirrel", level: 20, x: 3060, y: 2420 },
    ] },
    { id: "s64", key: "stairs-gale-hawk", level: 19, x: 3380, y: 2340, members: [
      { id: "l78", key: "stairs-gale-hawk", level: 19, x: 3380, y: 2340 },
    ] },
    { id: "s65", key: "stairs-gale-hawk", level: 19, x: 3800, y: 2220, members: [
      { id: "l79", key: "stairs-gale-hawk", level: 19, x: 3800, y: 2220 },
    ] },
    { id: "s66", key: "stairs-gale-hawk", level: 19, x: 3900, y: 2420, members: [
      { id: "l80", key: "stairs-gale-hawk", level: 19, x: 3900, y: 2420 },
    ] },
    { id: "s67", key: "stairs-gale-hawk", level: 19, x: 4060, y: 2580, members: [
      { id: "l81", key: "stairs-gale-hawk", level: 19, x: 4060, y: 2580 },
    ] },
    { id: "s68", key: "stairs-gale-hawk", level: 19, x: 4500, y: 2630, members: [
      { id: "l82", key: "stairs-gale-hawk", level: 19, x: 4500, y: 2700 },
      { id: "l83", key: "stairs-gale-hawk", level: 19, x: 4500, y: 2560 },
    ] },
    { id: "s69", key: "stairs-gale-hawk", level: 19, x: 4600, y: 2160, members: [
      { id: "l84", key: "stairs-gale-hawk", level: 19, x: 4600, y: 2160 },
    ] },
    { id: "s70", key: "stairs-gale-hawk", level: 19, x: 5120, y: 2260, members: [
      { id: "l85", key: "stairs-gale-hawk", level: 19, x: 5120, y: 2260 },
    ] },
    { id: "s71", key: "stairs-gale-hawk", level: 20, x: 4740, y: 2730, members: [
      { id: "l86", key: "stairs-gale-hawk", level: 20, x: 4800, y: 2700 },
      { id: "l87", key: "stairs-gale-hawk", level: 20, x: 4680, y: 2760 },
    ] },
    { id: "s72", key: "stairs-gale-hawk", level: 20, x: 5480, y: 2160, members: [
      { id: "l88", key: "stairs-gale-hawk", level: 20, x: 5480, y: 2160 },
    ] },
    { id: "s73", key: "stairs-gale-hawk", level: 19, x: 5480, y: 2400, members: [
      { id: "l89", key: "stairs-gale-hawk", level: 19, x: 5480, y: 2400 },
    ] },
    { id: "s74", key: "stairs-gale-hawk", level: 20, x: 5760, y: 2200, members: [
      { id: "l90", key: "stairs-gale-hawk", level: 20, x: 5760, y: 2200 },
    ] },
    { id: "s75", key: "stairs-sunhorn-ram", level: 21, x: 1880, y: 2980, members: [
      { id: "l91", key: "stairs-sunhorn-ram", level: 21, x: 1880, y: 2980 },
    ] },
    { id: "s76", key: "stairs-sunhorn-ram", level: 21, x: 2180, y: 2950, members: [
      { id: "l92", key: "stairs-sunhorn-ram", level: 21, x: 2180, y: 3020 },
      { id: "l93", key: "stairs-sunhorn-ram", level: 21, x: 2180, y: 2880 },
    ] },
    { id: "s77", key: "stairs-sunhorn-ram", level: 21, x: 2460, y: 2970, members: [
      { id: "l94", key: "stairs-sunhorn-ram", level: 21, x: 2460, y: 3040 },
      { id: "l95", key: "stairs-sunhorn-ram", level: 21, x: 2460, y: 2900 },
    ] },
    { id: "s78", key: "stairs-gale-hawk", level: 19, x: 3740, y: 2940, members: [
      { id: "l96", key: "stairs-gale-hawk", level: 19, x: 3740, y: 2940 },
    ] },
    { id: "s79", key: "stairs-gale-hawk", level: 19, x: 4000, y: 2940, members: [
      { id: "l97", key: "stairs-gale-hawk", level: 19, x: 4000, y: 2940 },
    ] },
    { id: "s80", key: "stairs-gale-hawk", level: 19, x: 4320, y: 3040, members: [
      { id: "l98", key: "stairs-gale-hawk", level: 19, x: 4320, y: 3040 },
    ] },
    { id: "s81", key: "stairs-gale-hawk", level: 19, x: 4610, y: 2980, members: [
      { id: "l99", key: "stairs-gale-hawk", level: 19, x: 4680, y: 2980 },
      { id: "l100", key: "stairs-gale-hawk", level: 19, x: 4540, y: 2980 },
    ] },
  ],
  // hollowwood-01: 191 ตัว (เดี่ยว 127 · คู่ 32) · รวมกับฝูง 111 = 302
  "hollowwood-01": [
    { id: "s1", key: "bank-finskip", level: 12, x: 2120, y: 540, members: [
      { id: "l1", key: "bank-finskip", level: 12, x: 2120, y: 540 },
    ] },
    { id: "s2", key: "log-grub", level: 14, x: 3420, y: 560, members: [
      { id: "l2", key: "log-grub", level: 14, x: 3420, y: 560 },
    ] },
    { id: "s3", key: "longwing-hornet", level: 12, x: 3900, y: 520, members: [
      { id: "l3", key: "longwing-hornet", level: 12, x: 3900, y: 520 },
    ] },
    { id: "s4", key: "longwing-hornet", level: 12, x: 4540, y: 580, members: [
      { id: "l4", key: "longwing-hornet", level: 12, x: 4540, y: 580 },
    ] },
    { id: "s5", key: "longwing-hornet", level: 12, x: 5060, y: 600, members: [
      { id: "l5", key: "longwing-hornet", level: 12, x: 5060, y: 600 },
    ] },
    { id: "s6", key: "longwing-hornet", level: 12, x: 5660, y: 610, members: [
      { id: "l6", key: "longwing-hornet", level: 12, x: 5600, y: 580 },
      { id: "l7", key: "longwing-hornet", level: 12, x: 5720, y: 640 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 12, x: 6500, y: 1260, members: [
      { id: "l8", key: "longwing-hornet", level: 12, x: 6500, y: 1260 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 12, x: 6160, y: 700, members: [
      { id: "l9", key: "longwing-hornet", level: 12, x: 6160, y: 700 },
    ] },
    { id: "s9", key: "longwing-hornet", level: 12, x: 5900, y: 1460, members: [
      { id: "l10", key: "longwing-hornet", level: 12, x: 5900, y: 1460 },
    ] },
    { id: "s10", key: "bank-finskip", level: 14, x: 520, y: 1080, members: [
      { id: "l11", key: "bank-finskip", level: 14, x: 520, y: 1080 },
    ] },
    { id: "s11", key: "bank-finskip", level: 14, x: 590, y: 1240, members: [
      { id: "l12", key: "bank-finskip", level: 14, x: 560, y: 1300 },
      { id: "l13", key: "bank-finskip", level: 14, x: 620, y: 1180 },
    ] },
    { id: "s12", key: "bank-finskip", level: 14, x: 820, y: 1000, members: [
      { id: "l14", key: "bank-finskip", level: 14, x: 820, y: 1000 },
    ] },
    { id: "s13", key: "bank-finskip", level: 14, x: 820, y: 1340, members: [
      { id: "l15", key: "bank-finskip", level: 14, x: 820, y: 1340 },
    ] },
    { id: "s14", key: "bank-finskip", level: 14, x: 1200, y: 1240, members: [
      { id: "l16", key: "bank-finskip", level: 14, x: 1200, y: 1240 },
    ] },
    { id: "s15", key: "bank-finskip", level: 14, x: 2160, y: 1060, members: [
      { id: "l17", key: "bank-finskip", level: 14, x: 2160, y: 1060 },
    ] },
    { id: "s16", key: "bank-finskip", level: 12, x: 1930, y: 1000, members: [
      { id: "l18", key: "bank-finskip", level: 12, x: 1980, y: 960 },
      { id: "l19", key: "bank-finskip", level: 12, x: 1880, y: 1040 },
    ] },
    { id: "s17", key: "bank-finskip", level: 13, x: 2280, y: 760, members: [
      { id: "l20", key: "bank-finskip", level: 13, x: 2280, y: 760 },
    ] },
    { id: "s18", key: "bank-finskip", level: 13, x: 2340, y: 1160, members: [
      { id: "l21", key: "bank-finskip", level: 13, x: 2340, y: 1160 },
    ] },
    { id: "s19", key: "bank-finskip", level: 13, x: 2520, y: 780, members: [
      { id: "l22", key: "bank-finskip", level: 13, x: 2520, y: 780 },
    ] },
    { id: "s20", key: "bank-finskip", level: 13, x: 2580, y: 1160, members: [
      { id: "l23", key: "bank-finskip", level: 13, x: 2580, y: 1160 },
    ] },
    { id: "s21", key: "bank-finskip", level: 13, x: 2780, y: 1060, members: [
      { id: "l24", key: "bank-finskip", level: 13, x: 2780, y: 1060 },
    ] },
    { id: "s22", key: "bank-finskip", level: 13, x: 2860, y: 1260, members: [
      { id: "l25", key: "bank-finskip", level: 13, x: 2860, y: 1260 },
    ] },
    { id: "s23", key: "bank-finskip", level: 13, x: 3610, y: 840, members: [
      { id: "l26", key: "bank-finskip", level: 13, x: 3540, y: 840 },
      { id: "l27", key: "bank-finskip", level: 13, x: 3680, y: 840 },
    ] },
    { id: "s24", key: "log-grub", level: 14, x: 3680, y: 1100, members: [
      { id: "l28", key: "log-grub", level: 14, x: 3680, y: 1100 },
    ] },
    { id: "s25", key: "log-grub", level: 14, x: 3880, y: 1240, members: [
      { id: "l29", key: "log-grub", level: 14, x: 3880, y: 1240 },
    ] },
    { id: "s26", key: "longwing-hornet", level: 12, x: 4040, y: 1020, members: [
      { id: "l30", key: "longwing-hornet", level: 12, x: 4040, y: 1020 },
    ] },
    { id: "s27", key: "longwing-hornet", level: 12, x: 4180, y: 1360, members: [
      { id: "l31", key: "longwing-hornet", level: 12, x: 4180, y: 1360 },
    ] },
    { id: "s28", key: "longwing-hornet", level: 12, x: 4280, y: 740, members: [
      { id: "l32", key: "longwing-hornet", level: 12, x: 4280, y: 740 },
    ] },
    { id: "s29", key: "longwing-hornet", level: 12, x: 4300, y: 1020, members: [
      { id: "l33", key: "longwing-hornet", level: 12, x: 4300, y: 1020 },
    ] },
    { id: "s30", key: "longwing-hornet", level: 12, x: 4500, y: 820, members: [
      { id: "l34", key: "longwing-hornet", level: 12, x: 4500, y: 820 },
    ] },
    { id: "s31", key: "longwing-hornet", level: 12, x: 4500, y: 1200, members: [
      { id: "l35", key: "longwing-hornet", level: 12, x: 4500, y: 1200 },
    ] },
    { id: "s32", key: "longwing-hornet", level: 13, x: 4780, y: 1060, members: [
      { id: "l36", key: "longwing-hornet", level: 13, x: 4780, y: 1060 },
    ] },
    { id: "s33", key: "longwing-hornet", level: 12, x: 4820, y: 740, members: [
      { id: "l37", key: "longwing-hornet", level: 12, x: 4820, y: 740 },
    ] },
    { id: "s34", key: "longwing-hornet", level: 12, x: 5360, y: 1300, members: [
      { id: "l38", key: "longwing-hornet", level: 12, x: 5360, y: 1300 },
    ] },
    { id: "s35", key: "longwing-hornet", level: 11, x: 5600, y: 1030, members: [
      { id: "l39", key: "longwing-hornet", level: 11, x: 5640, y: 980 },
      { id: "l40", key: "longwing-hornet", level: 11, x: 5560, y: 1080 },
    ] },
    { id: "s36", key: "longwing-hornet", level: 12, x: 6020, y: 900, members: [
      { id: "l41", key: "longwing-hornet", level: 12, x: 6020, y: 900 },
    ] },
    { id: "s37", key: "longwing-hornet", level: 12, x: 6140, y: 1080, members: [
      { id: "l42", key: "longwing-hornet", level: 12, x: 6140, y: 1080 },
    ] },
    { id: "s38", key: "thorn-chestnut", level: 11, x: 6300, y: 1320, members: [
      { id: "l43", key: "thorn-chestnut", level: 11, x: 6300, y: 1320 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 11, x: 6340, y: 780, members: [
      { id: "l44", key: "longwing-hornet", level: 11, x: 6340, y: 780 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 11, x: 6520, y: 1060, members: [
      { id: "l45", key: "thorn-chestnut", level: 11, x: 6520, y: 1060 },
    ] },
    { id: "s41", key: "thorn-chestnut", level: 11, x: 6700, y: 1300, members: [
      { id: "l46", key: "thorn-chestnut", level: 11, x: 6700, y: 1300 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 10, x: 6740, y: 1040, members: [
      { id: "l47", key: "thorn-chestnut", level: 10, x: 6740, y: 1040 },
    ] },
    { id: "s43", key: "thorn-chestnut", level: 10, x: 6760, y: 730, members: [
      { id: "l48", key: "thorn-chestnut", level: 10, x: 6760, y: 800 },
      { id: "l49", key: "thorn-chestnut", level: 10, x: 6760, y: 660 },
    ] },
    { id: "s44", key: "thorn-chestnut", level: 10, x: 7180, y: 1380, members: [
      { id: "l50", key: "thorn-chestnut", level: 10, x: 7180, y: 1380 },
    ] },
    { id: "s45", key: "thorn-chestnut", level: 10, x: 7240, y: 860, members: [
      { id: "l51", key: "thorn-chestnut", level: 10, x: 7240, y: 860 },
    ] },
    { id: "s46", key: "bank-finskip", level: 14, x: 460, y: 1500, members: [
      { id: "l52", key: "bank-finskip", level: 14, x: 460, y: 1500 },
    ] },
    { id: "s47", key: "bank-finskip", level: 14, x: 780, y: 1620, members: [
      { id: "l53", key: "bank-finskip", level: 14, x: 720, y: 1640 },
      { id: "l54", key: "bank-finskip", level: 14, x: 840, y: 1600 },
    ] },
    { id: "s48", key: "bank-finskip", level: 14, x: 960, y: 1660, members: [
      { id: "l55", key: "bank-finskip", level: 14, x: 960, y: 1660 },
    ] },
    { id: "s49", key: "bank-finskip", level: 14, x: 1220, y: 1860, members: [
      { id: "l56", key: "bank-finskip", level: 14, x: 1220, y: 1860 },
    ] },
    { id: "s50", key: "log-grub", level: 15, x: 1280, y: 2150, members: [
      { id: "l57", key: "log-grub", level: 15, x: 1220, y: 2120 },
      { id: "l58", key: "log-grub", level: 15, x: 1340, y: 2180 },
    ] },
    { id: "s51", key: "log-grub", level: 15, x: 1680, y: 2080, members: [
      { id: "l59", key: "log-grub", level: 15, x: 1680, y: 2080 },
    ] },
    { id: "s52", key: "bank-finskip", level: 13, x: 1880, y: 1700, members: [
      { id: "l60", key: "bank-finskip", level: 13, x: 1880, y: 1700 },
    ] },
    { id: "s53", key: "log-grub", level: 13, x: 3220, y: 1940, members: [
      { id: "l61", key: "log-grub", level: 13, x: 3220, y: 1940 },
    ] },
    { id: "s54", key: "log-grub", level: 14, x: 3460, y: 1920, members: [
      { id: "l62", key: "log-grub", level: 14, x: 3460, y: 1920 },
    ] },
    { id: "s55", key: "log-grub", level: 14, x: 3860, y: 1470, members: [
      { id: "l63", key: "log-grub", level: 14, x: 3860, y: 1400 },
      { id: "l64", key: "log-grub", level: 14, x: 3860, y: 1540 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 4880, y: 2440, members: [
      { id: "l65", key: "log-grub", level: 14, x: 4880, y: 2440 },
    ] },
    { id: "s57", key: "longwing-hornet", level: 12, x: 4340, y: 1740, members: [
      { id: "l66", key: "longwing-hornet", level: 12, x: 4340, y: 1740 },
    ] },
    { id: "s58", key: "slate-pangolin", level: 15, x: 4380, y: 2020, members: [
      { id: "l67", key: "slate-pangolin", level: 15, x: 4380, y: 2020 },
    ] },
    { id: "s59", key: "longwing-hornet", level: 12, x: 4420, y: 1480, members: [
      { id: "l68", key: "longwing-hornet", level: 12, x: 4420, y: 1480 },
    ] },
    { id: "s60", key: "longwing-hornet", level: 12, x: 4640, y: 1500, members: [
      { id: "l69", key: "longwing-hornet", level: 12, x: 4640, y: 1500 },
    ] },
    { id: "s61", key: "longwing-hornet", level: 12, x: 4670, y: 1940, members: [
      { id: "l70", key: "longwing-hornet", level: 12, x: 4640, y: 1880 },
      { id: "l71", key: "longwing-hornet", level: 12, x: 4700, y: 2000 },
    ] },
    { id: "s62", key: "longwing-hornet", level: 12, x: 4900, y: 1600, members: [
      { id: "l72", key: "longwing-hornet", level: 12, x: 4900, y: 1600 },
    ] },
    { id: "s63", key: "longwing-hornet", level: 12, x: 5280, y: 1620, members: [
      { id: "l73", key: "longwing-hornet", level: 12, x: 5280, y: 1620 },
    ] },
    { id: "s64", key: "longwing-hornet", level: 12, x: 5300, y: 2140, members: [
      { id: "l74", key: "longwing-hornet", level: 12, x: 5300, y: 2140 },
    ] },
    { id: "s65", key: "longwing-hornet", level: 12, x: 5540, y: 1860, members: [
      { id: "l75", key: "longwing-hornet", level: 12, x: 5540, y: 1860 },
    ] },
    { id: "s66", key: "thorn-chestnut", level: 11, x: 5640, y: 2080, members: [
      { id: "l76", key: "thorn-chestnut", level: 11, x: 5640, y: 2080 },
    ] },
    { id: "s67", key: "thorn-chestnut", level: 12, x: 5980, y: 1660, members: [
      { id: "l77", key: "thorn-chestnut", level: 12, x: 5980, y: 1660 },
    ] },
    { id: "s68", key: "longwing-hornet", level: 11, x: 6050, y: 2020, members: [
      { id: "l78", key: "longwing-hornet", level: 11, x: 5980, y: 2020 },
      { id: "l79", key: "longwing-hornet", level: 11, x: 6120, y: 2020 },
    ] },
    { id: "s69", key: "longwing-hornet", level: 11, x: 6280, y: 1530, members: [
      { id: "l80", key: "longwing-hornet", level: 11, x: 6220, y: 1560 },
      { id: "l81", key: "longwing-hornet", level: 11, x: 6340, y: 1500 },
    ] },
    { id: "s70", key: "thorn-chestnut", level: 12, x: 6320, y: 1960, members: [
      { id: "l82", key: "thorn-chestnut", level: 12, x: 6320, y: 1960 },
    ] },
    { id: "s71", key: "thorn-chestnut", level: 11, x: 6380, y: 1720, members: [
      { id: "l83", key: "thorn-chestnut", level: 11, x: 6380, y: 1720 },
    ] },
    { id: "s72", key: "thorn-chestnut", level: 11, x: 6560, y: 1840, members: [
      { id: "l84", key: "thorn-chestnut", level: 11, x: 6560, y: 1840 },
    ] },
    { id: "s73", key: "thorn-chestnut", level: 11, x: 6600, y: 1580, members: [
      { id: "l85", key: "thorn-chestnut", level: 11, x: 6600, y: 1580 },
    ] },
    { id: "s74", key: "thorn-chestnut", level: 11, x: 6740, y: 1960, members: [
      { id: "l86", key: "thorn-chestnut", level: 11, x: 6740, y: 1960 },
    ] },
    { id: "s75", key: "thorn-chestnut", level: 11, x: 6880, y: 1450, members: [
      { id: "l87", key: "thorn-chestnut", level: 11, x: 6880, y: 1520 },
      { id: "l88", key: "thorn-chestnut", level: 11, x: 6880, y: 1380 },
    ] },
    { id: "s76", key: "maple-fang", level: 17, x: 480, y: 2780, members: [
      { id: "l89", key: "maple-fang", level: 17, x: 480, y: 2780 },
    ] },
    { id: "s77", key: "maple-fang", level: 17, x: 640, y: 2570, members: [
      { id: "l90", key: "maple-fang", level: 17, x: 640, y: 2500 },
      { id: "l91", key: "maple-fang", level: 17, x: 640, y: 2640 },
    ] },
    { id: "s78", key: "maple-fang", level: 17, x: 870, y: 2860, members: [
      { id: "l92", key: "maple-fang", level: 17, x: 920, y: 2820 },
      { id: "l93", key: "maple-fang", level: 17, x: 820, y: 2900 },
    ] },
    { id: "s79", key: "bank-finskip", level: 14, x: 1020, y: 2430, members: [
      { id: "l94", key: "bank-finskip", level: 14, x: 1080, y: 2400 },
      { id: "l95", key: "bank-finskip", level: 14, x: 960, y: 2460 },
    ] },
    { id: "s80", key: "maple-fang", level: 17, x: 1100, y: 2680, members: [
      { id: "l96", key: "maple-fang", level: 17, x: 1100, y: 2680 },
    ] },
    { id: "s81", key: "maple-fang", level: 17, x: 1380, y: 2720, members: [
      { id: "l97", key: "maple-fang", level: 17, x: 1380, y: 2720 },
    ] },
    { id: "s82", key: "bank-finskip", level: 14, x: 1520, y: 2240, members: [
      { id: "l98", key: "bank-finskip", level: 14, x: 1580, y: 2260 },
      { id: "l99", key: "bank-finskip", level: 14, x: 1460, y: 2220 },
    ] },
    { id: "s83", key: "log-grub", level: 15, x: 1600, y: 2520, members: [
      { id: "l100", key: "log-grub", level: 15, x: 1600, y: 2520 },
    ] },
    { id: "s84", key: "maple-fang", level: 16, x: 1800, y: 2740, members: [
      { id: "l101", key: "maple-fang", level: 16, x: 1800, y: 2740 },
    ] },
    { id: "s85", key: "log-grub", level: 15, x: 1840, y: 2260, members: [
      { id: "l102", key: "log-grub", level: 15, x: 1840, y: 2260 },
    ] },
    { id: "s86", key: "log-grub", level: 15, x: 2410, y: 2180, members: [
      { id: "l103", key: "log-grub", level: 15, x: 2480, y: 2180 },
      { id: "l104", key: "log-grub", level: 15, x: 2340, y: 2180 },
    ] },
    { id: "s87", key: "log-grub", level: 14, x: 2640, y: 2620, members: [
      { id: "l105", key: "log-grub", level: 14, x: 2640, y: 2680 },
      { id: "l106", key: "log-grub", level: 14, x: 2640, y: 2560 },
    ] },
    { id: "s88", key: "log-grub", level: 14, x: 2740, y: 2500, members: [
      { id: "l107", key: "log-grub", level: 14, x: 2740, y: 2500 },
    ] },
    { id: "s89", key: "log-grub", level: 14, x: 2780, y: 2160, members: [
      { id: "l108", key: "log-grub", level: 14, x: 2780, y: 2160 },
    ] },
    { id: "s90", key: "log-grub", level: 13, x: 3060, y: 2520, members: [
      { id: "l109", key: "log-grub", level: 13, x: 3060, y: 2520 },
    ] },
    { id: "s91", key: "log-grub", level: 13, x: 3240, y: 2240, members: [
      { id: "l110", key: "log-grub", level: 13, x: 3240, y: 2240 },
    ] },
    { id: "s92", key: "log-grub", level: 14, x: 3280, y: 2480, members: [
      { id: "l111", key: "log-grub", level: 14, x: 3280, y: 2480 },
    ] },
    { id: "s93", key: "slate-pangolin", level: 15, x: 3300, y: 2740, members: [
      { id: "l112", key: "slate-pangolin", level: 15, x: 3300, y: 2740 },
    ] },
    { id: "s94", key: "log-grub", level: 14, x: 3460, y: 2320, members: [
      { id: "l113", key: "log-grub", level: 14, x: 3460, y: 2320 },
    ] },
    { id: "s95", key: "log-grub", level: 14, x: 3680, y: 2620, members: [
      { id: "l114", key: "log-grub", level: 14, x: 3680, y: 2620 },
    ] },
    { id: "s96", key: "slate-pangolin", level: 15, x: 4040, y: 2560, members: [
      { id: "l115", key: "slate-pangolin", level: 15, x: 4040, y: 2560 },
    ] },
    { id: "s97", key: "slate-pangolin", level: 15, x: 4220, y: 2860, members: [
      { id: "l116", key: "slate-pangolin", level: 15, x: 4220, y: 2860 },
    ] },
    { id: "s98", key: "slate-pangolin", level: 15, x: 4400, y: 2260, members: [
      { id: "l117", key: "slate-pangolin", level: 15, x: 4400, y: 2260 },
    ] },
    { id: "s99", key: "slate-pangolin", level: 15, x: 4690, y: 2280, members: [
      { id: "l118", key: "slate-pangolin", level: 15, x: 4760, y: 2280 },
      { id: "l119", key: "slate-pangolin", level: 15, x: 4620, y: 2280 },
    ] },
    { id: "s100", key: "slate-pangolin", level: 15, x: 4700, y: 2520, members: [
      { id: "l120", key: "slate-pangolin", level: 15, x: 4700, y: 2520 },
    ] },
    { id: "s101", key: "slate-pangolin", level: 15, x: 5210, y: 2500, members: [
      { id: "l121", key: "slate-pangolin", level: 15, x: 5280, y: 2500 },
      { id: "l122", key: "slate-pangolin", level: 15, x: 5140, y: 2500 },
    ] },
    { id: "s102", key: "slate-pangolin", level: 15, x: 5540, y: 2820, members: [
      { id: "l123", key: "slate-pangolin", level: 15, x: 5540, y: 2820 },
    ] },
    { id: "s103", key: "thorn-chestnut", level: 11, x: 5580, y: 2480, members: [
      { id: "l124", key: "thorn-chestnut", level: 11, x: 5580, y: 2480 },
    ] },
    { id: "s104", key: "thorn-chestnut", level: 12, x: 6100, y: 2280, members: [
      { id: "l125", key: "thorn-chestnut", level: 12, x: 6100, y: 2280 },
    ] },
    { id: "s105", key: "thorn-chestnut", level: 11, x: 6170, y: 2820, members: [
      { id: "l126", key: "thorn-chestnut", level: 11, x: 6240, y: 2820 },
      { id: "l127", key: "thorn-chestnut", level: 11, x: 6100, y: 2820 },
    ] },
    { id: "s106", key: "thorn-chestnut", level: 11, x: 6700, y: 2260, members: [
      { id: "l128", key: "thorn-chestnut", level: 11, x: 6700, y: 2260 },
    ] },
    { id: "s107", key: "thorn-chestnut", level: 11, x: 6820, y: 2460, members: [
      { id: "l129", key: "thorn-chestnut", level: 11, x: 6820, y: 2460 },
    ] },
    { id: "s108", key: "thorn-chestnut", level: 11, x: 6880, y: 2680, members: [
      { id: "l130", key: "thorn-chestnut", level: 11, x: 6880, y: 2680 },
    ] },
    { id: "s109", key: "thorn-chestnut", level: 10, x: 7160, y: 2580, members: [
      { id: "l131", key: "thorn-chestnut", level: 10, x: 7160, y: 2580 },
    ] },
    { id: "s110", key: "maple-fang", level: 17, x: 480, y: 3020, members: [
      { id: "l132", key: "maple-fang", level: 17, x: 480, y: 3020 },
    ] },
    { id: "s111", key: "maple-fang", level: 17, x: 480, y: 3510, members: [
      { id: "l133", key: "maple-fang", level: 17, x: 480, y: 3440 },
      { id: "l134", key: "maple-fang", level: 17, x: 480, y: 3580 },
    ] },
    { id: "s112", key: "maple-fang", level: 17, x: 720, y: 3040, members: [
      { id: "l135", key: "maple-fang", level: 17, x: 720, y: 3040 },
    ] },
    { id: "s113", key: "maple-fang", level: 17, x: 820, y: 3380, members: [
      { id: "l136", key: "maple-fang", level: 17, x: 820, y: 3380 },
    ] },
    { id: "s114", key: "maple-fang", level: 17, x: 680, y: 3240, members: [
      { id: "l137", key: "maple-fang", level: 17, x: 680, y: 3240 },
    ] },
    { id: "s115", key: "maple-fang", level: 17, x: 2080, y: 2300, members: [
      { id: "l138", key: "maple-fang", level: 17, x: 2080, y: 2300 },
    ] },
    { id: "s116", key: "maple-fang", level: 16, x: 1650, y: 3500, members: [
      { id: "l139", key: "maple-fang", level: 16, x: 1720, y: 3500 },
      { id: "l140", key: "maple-fang", level: 16, x: 1580, y: 3500 },
    ] },
    { id: "s117", key: "maple-fang", level: 15, x: 1860, y: 3040, members: [
      { id: "l141", key: "maple-fang", level: 15, x: 1860, y: 3040 },
    ] },
    { id: "s118", key: "maple-fang", level: 15, x: 1940, y: 3500, members: [
      { id: "l142", key: "maple-fang", level: 15, x: 1940, y: 3500 },
    ] },
    { id: "s119", key: "log-grub", level: 15, x: 2060, y: 2940, members: [
      { id: "l143", key: "log-grub", level: 15, x: 2060, y: 2940 },
    ] },
    { id: "s120", key: "log-grub", level: 15, x: 2380, y: 3240, members: [
      { id: "l144", key: "log-grub", level: 15, x: 2380, y: 3240 },
    ] },
    { id: "s121", key: "log-grub", level: 15, x: 2560, y: 3520, members: [
      { id: "l145", key: "log-grub", level: 15, x: 2560, y: 3520 },
    ] },
    { id: "s122", key: "slate-pangolin", level: 16, x: 2600, y: 3070, members: [
      { id: "l146", key: "slate-pangolin", level: 16, x: 2600, y: 3140 },
      { id: "l147", key: "slate-pangolin", level: 16, x: 2600, y: 3000 },
    ] },
    { id: "s123", key: "slate-pangolin", level: 15, x: 2860, y: 3420, members: [
      { id: "l148", key: "slate-pangolin", level: 15, x: 2860, y: 3420 },
    ] },
    { id: "s124", key: "slate-pangolin", level: 15, x: 2980, y: 3030, members: [
      { id: "l149", key: "slate-pangolin", level: 15, x: 2980, y: 2960 },
      { id: "l150", key: "slate-pangolin", level: 15, x: 2980, y: 3100 },
    ] },
    { id: "s125", key: "slate-pangolin", level: 15, x: 3140, y: 3390, members: [
      { id: "l151", key: "slate-pangolin", level: 15, x: 3200, y: 3420 },
      { id: "l152", key: "slate-pangolin", level: 15, x: 3080, y: 3360 },
    ] },
    { id: "s126", key: "log-grub", level: 14, x: 3280, y: 3140, members: [
      { id: "l153", key: "log-grub", level: 14, x: 3280, y: 3140 },
    ] },
    { id: "s127", key: "slate-pangolin", level: 15, x: 3520, y: 2960, members: [
      { id: "l154", key: "slate-pangolin", level: 15, x: 3520, y: 2960 },
    ] },
    { id: "s128", key: "slate-pangolin", level: 16, x: 3600, y: 3220, members: [
      { id: "l155", key: "slate-pangolin", level: 16, x: 3600, y: 3220 },
    ] },
    { id: "s129", key: "slate-pangolin", level: 14, x: 4120, y: 3120, members: [
      { id: "l156", key: "slate-pangolin", level: 14, x: 4120, y: 3120 },
    ] },
    { id: "s130", key: "slate-pangolin", level: 14, x: 4220, y: 3380, members: [
      { id: "l157", key: "slate-pangolin", level: 14, x: 4220, y: 3380 },
    ] },
    { id: "s131", key: "slate-pangolin", level: 14, x: 4420, y: 3120, members: [
      { id: "l158", key: "slate-pangolin", level: 14, x: 4420, y: 3120 },
    ] },
    { id: "s132", key: "slate-pangolin", level: 15, x: 4580, y: 3380, members: [
      { id: "l159", key: "slate-pangolin", level: 15, x: 4580, y: 3380 },
    ] },
    { id: "s133", key: "slate-pangolin", level: 15, x: 4760, y: 3560, members: [
      { id: "l160", key: "slate-pangolin", level: 15, x: 4760, y: 3560 },
    ] },
    { id: "s134", key: "slate-pangolin", level: 15, x: 4980, y: 3380, members: [
      { id: "l161", key: "slate-pangolin", level: 15, x: 4980, y: 3380 },
    ] },
    { id: "s135", key: "slate-pangolin", level: 15, x: 5560, y: 3200, members: [
      { id: "l162", key: "slate-pangolin", level: 15, x: 5560, y: 3200 },
    ] },
    { id: "s136", key: "thorn-chestnut", level: 10, x: 6000, y: 3420, members: [
      { id: "l163", key: "thorn-chestnut", level: 10, x: 6000, y: 3420 },
    ] },
    { id: "s137", key: "thorn-chestnut", level: 10, x: 6190, y: 3380, members: [
      { id: "l164", key: "thorn-chestnut", level: 10, x: 6240, y: 3340 },
      { id: "l165", key: "thorn-chestnut", level: 10, x: 6140, y: 3420 },
    ] },
    { id: "s138", key: "thorn-chestnut", level: 10, x: 6440, y: 3020, members: [
      { id: "l166", key: "thorn-chestnut", level: 10, x: 6440, y: 3020 },
    ] },
    { id: "s139", key: "thorn-chestnut", level: 10, x: 6520, y: 3440, members: [
      { id: "l167", key: "thorn-chestnut", level: 10, x: 6520, y: 3440 },
    ] },
    { id: "s140", key: "thorn-chestnut", level: 10, x: 7160, y: 3180, members: [
      { id: "l168", key: "thorn-chestnut", level: 10, x: 7160, y: 3180 },
    ] },
    { id: "s141", key: "thorn-chestnut", level: 10, x: 7200, y: 2960, members: [
      { id: "l169", key: "thorn-chestnut", level: 10, x: 7200, y: 2960 },
    ] },
    { id: "s142", key: "thorn-chestnut", level: 10, x: 7220, y: 3400, members: [
      { id: "l170", key: "thorn-chestnut", level: 10, x: 7220, y: 3400 },
    ] },
    { id: "s143", key: "maple-fang", level: 17, x: 500, y: 3880, members: [
      { id: "l171", key: "maple-fang", level: 17, x: 500, y: 3880 },
    ] },
    { id: "s144", key: "maple-fang", level: 17, x: 700, y: 3640, members: [
      { id: "l172", key: "maple-fang", level: 17, x: 700, y: 3640 },
    ] },
    { id: "s145", key: "maple-fang", level: 17, x: 800, y: 3840, members: [
      { id: "l173", key: "maple-fang", level: 17, x: 800, y: 3840 },
    ] },
    { id: "s146", key: "maple-fang", level: 17, x: 1080, y: 3760, members: [
      { id: "l174", key: "maple-fang", level: 17, x: 1080, y: 3760 },
    ] },
    { id: "s147", key: "maple-fang", level: 16, x: 1380, y: 3860, members: [
      { id: "l175", key: "maple-fang", level: 16, x: 1380, y: 3860 },
    ] },
    { id: "s148", key: "maple-fang", level: 16, x: 1600, y: 3880, members: [
      { id: "l176", key: "maple-fang", level: 16, x: 1600, y: 3880 },
    ] },
    { id: "s149", key: "maple-fang", level: 16, x: 1870, y: 3820, members: [
      { id: "l177", key: "maple-fang", level: 16, x: 1820, y: 3860 },
      { id: "l178", key: "maple-fang", level: 16, x: 1920, y: 3780 },
    ] },
    { id: "s150", key: "maple-fang", level: 16, x: 2120, y: 3880, members: [
      { id: "l179", key: "maple-fang", level: 16, x: 2120, y: 3880 },
    ] },
    { id: "s151", key: "maple-fang", level: 16, x: 2280, y: 3650, members: [
      { id: "l180", key: "maple-fang", level: 16, x: 2280, y: 3580 },
      { id: "l181", key: "maple-fang", level: 16, x: 2280, y: 3720 },
    ] },
    { id: "s152", key: "maple-fang", level: 16, x: 2460, y: 3880, members: [
      { id: "l182", key: "maple-fang", level: 16, x: 2460, y: 3880 },
    ] },
    { id: "s153", key: "slate-pangolin", level: 15, x: 3000, y: 3880, members: [
      { id: "l183", key: "slate-pangolin", level: 15, x: 3000, y: 3880 },
    ] },
    { id: "s154", key: "slate-pangolin", level: 15, x: 3140, y: 3740, members: [
      { id: "l184", key: "slate-pangolin", level: 15, x: 3140, y: 3740 },
    ] },
    { id: "s155", key: "slate-pangolin", level: 15, x: 2800, y: 3530, members: [
      { id: "l185", key: "slate-pangolin", level: 15, x: 2740, y: 3500 },
      { id: "l186", key: "slate-pangolin", level: 15, x: 2860, y: 3560 },
    ] },
    { id: "s156", key: "slate-pangolin", level: 15, x: 5520, y: 3820, members: [
      { id: "l187", key: "slate-pangolin", level: 15, x: 5520, y: 3820 },
    ] },
    { id: "s157", key: "thorn-chestnut", level: 11, x: 6340, y: 3830, members: [
      { id: "l188", key: "thorn-chestnut", level: 11, x: 6340, y: 3880 },
      { id: "l189", key: "thorn-chestnut", level: 11, x: 6340, y: 3780 },
    ] },
    { id: "s158", key: "thorn-chestnut", level: 10, x: 6600, y: 3660, members: [
      { id: "l190", key: "thorn-chestnut", level: 10, x: 6600, y: 3660 },
    ] },
    { id: "s159", key: "thorn-chestnut", level: 10, x: 7220, y: 3740, members: [
      { id: "l191", key: "thorn-chestnut", level: 10, x: 7220, y: 3740 },
    ] },
  ],
  // watchtower-01: 56 ตัว (เดี่ยว 34 · คู่ 11) · รวมกับฝูง 45 = 101
  "watchtower-01": [
    { id: "s1", key: "tower-cistern-toad", level: 23, x: 1990, y: 350, members: [
      { id: "l1", key: "tower-cistern-toad", level: 23, x: 1990, y: 350 },
    ] },
    { id: "s2", key: "tower-blossom-mantis", level: 21, x: 2910, y: 610, members: [
      { id: "l2", key: "tower-blossom-mantis", level: 21, x: 2910, y: 610 },
    ] },
    { id: "s3", key: "tower-pennant-bat", level: 23, x: 3370, y: 590, members: [
      { id: "l3", key: "tower-pennant-bat", level: 23, x: 3370, y: 590 },
    ] },
    { id: "s4", key: "tower-pennant-bat", level: 23, x: 2950, y: 1290, members: [
      { id: "l4", key: "tower-pennant-bat", level: 23, x: 2950, y: 1290 },
    ] },
    { id: "s5", key: "tower-pennant-bat", level: 23, x: 4430, y: 1770, members: [
      { id: "l5", key: "tower-pennant-bat", level: 23, x: 4430, y: 1770 },
    ] },
    { id: "s6", key: "tower-cistern-toad", level: 23, x: 330, y: 990, members: [
      { id: "l6", key: "tower-cistern-toad", level: 23, x: 330, y: 990 },
    ] },
    { id: "s7", key: "tower-cistern-toad", level: 23, x: 1230, y: 1890, members: [
      { id: "l7", key: "tower-cistern-toad", level: 23, x: 1230, y: 1890 },
    ] },
    { id: "s8", key: "tower-cistern-toad", level: 23, x: 1710, y: 850, members: [
      { id: "l8", key: "tower-cistern-toad", level: 23, x: 1710, y: 850 },
    ] },
    { id: "s9", key: "tower-cistern-toad", level: 23, x: 2030, y: 980, members: [
      { id: "l9", key: "tower-cistern-toad", level: 23, x: 1990, y: 1030 },
      { id: "l10", key: "tower-cistern-toad", level: 23, x: 2070, y: 930 },
    ] },
    { id: "s10", key: "tower-blossom-mantis", level: 22, x: 2270, y: 1150, members: [
      { id: "l11", key: "tower-blossom-mantis", level: 22, x: 2270, y: 1150 },
    ] },
    { id: "s11", key: "tower-blossom-mantis", level: 22, x: 2570, y: 1430, members: [
      { id: "l12", key: "tower-blossom-mantis", level: 22, x: 2570, y: 1430 },
    ] },
    { id: "s12", key: "tower-blossom-mantis", level: 22, x: 2660, y: 1190, members: [
      { id: "l13", key: "tower-blossom-mantis", level: 22, x: 2730, y: 1190 },
      { id: "l14", key: "tower-blossom-mantis", level: 22, x: 2590, y: 1190 },
    ] },
    { id: "s13", key: "tower-blossom-mantis", level: 21, x: 3090, y: 1060, members: [
      { id: "l15", key: "tower-blossom-mantis", level: 21, x: 3050, y: 1110 },
      { id: "l16", key: "tower-blossom-mantis", level: 21, x: 3130, y: 1010 },
    ] },
    { id: "s14", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1380, members: [
      { id: "l17", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1450 },
      { id: "l18", key: "tower-sheaf-reaper", level: 25, x: 3150, y: 1310 },
    ] },
    { id: "s15", key: "tower-blossom-mantis", level: 22, x: 3290, y: 790, members: [
      { id: "l19", key: "tower-blossom-mantis", level: 22, x: 3290, y: 790 },
    ] },
    { id: "s16", key: "tower-pennant-bat", level: 23, x: 3290, y: 1070, members: [
      { id: "l20", key: "tower-pennant-bat", level: 23, x: 3290, y: 1070 },
    ] },
    { id: "s17", key: "tower-pennant-bat", level: 23, x: 3370, y: 1330, members: [
      { id: "l21", key: "tower-pennant-bat", level: 23, x: 3370, y: 1330 },
    ] },
    { id: "s18", key: "tower-sheaf-reaper", level: 25, x: 3550, y: 1430, members: [
      { id: "l22", key: "tower-sheaf-reaper", level: 25, x: 3550, y: 1430 },
    ] },
    { id: "s19", key: "tower-pennant-bat", level: 23, x: 3570, y: 1030, members: [
      { id: "l23", key: "tower-pennant-bat", level: 23, x: 3570, y: 1030 },
    ] },
    { id: "s20", key: "tower-pennant-bat", level: 23, x: 3670, y: 790, members: [
      { id: "l24", key: "tower-pennant-bat", level: 23, x: 3670, y: 790 },
    ] },
    { id: "s21", key: "tower-pennant-bat", level: 23, x: 3710, y: 1190, members: [
      { id: "l25", key: "tower-pennant-bat", level: 23, x: 3710, y: 1190 },
    ] },
    { id: "s22", key: "tower-pennant-bat", level: 22, x: 3870, y: 1310, members: [
      { id: "l26", key: "tower-pennant-bat", level: 22, x: 3870, y: 1310 },
    ] },
    { id: "s23", key: "tower-hearth-boar", level: 26, x: 1150, y: 2030, members: [
      { id: "l27", key: "tower-hearth-boar", level: 26, x: 1150, y: 2030 },
    ] },
    { id: "s24", key: "tower-cistern-toad", level: 23, x: 1290, y: 1710, members: [
      { id: "l28", key: "tower-cistern-toad", level: 23, x: 1290, y: 1710 },
    ] },
    { id: "s25", key: "tower-hearth-boar", level: 26, x: 1430, y: 1920, members: [
      { id: "l29", key: "tower-hearth-boar", level: 26, x: 1430, y: 1990 },
      { id: "l30", key: "tower-hearth-boar", level: 26, x: 1430, y: 1850 },
    ] },
    { id: "s26", key: "tower-cistern-toad", level: 23, x: 2370, y: 1350, members: [
      { id: "l31", key: "tower-cistern-toad", level: 23, x: 2370, y: 1350 },
    ] },
    { id: "s27", key: "tower-roof-mole", level: 24, x: 1770, y: 2030, members: [
      { id: "l32", key: "tower-roof-mole", level: 24, x: 1770, y: 2030 },
    ] },
    { id: "s28", key: "tower-roof-mole", level: 24, x: 1950, y: 2040, members: [
      { id: "l33", key: "tower-roof-mole", level: 24, x: 1950, y: 2110 },
      { id: "l34", key: "tower-roof-mole", level: 24, x: 1950, y: 1970 },
    ] },
    { id: "s29", key: "tower-roof-mole", level: 24, x: 2070, y: 1910, members: [
      { id: "l35", key: "tower-roof-mole", level: 24, x: 2070, y: 1910 },
    ] },
    { id: "s30", key: "tower-roof-mole", level: 24, x: 2310, y: 1730, members: [
      { id: "l36", key: "tower-roof-mole", level: 24, x: 2310, y: 1730 },
    ] },
    { id: "s31", key: "tower-sheaf-reaper", level: 25, x: 2750, y: 1790, members: [
      { id: "l37", key: "tower-sheaf-reaper", level: 25, x: 2750, y: 1790 },
    ] },
    { id: "s32", key: "tower-sheaf-reaper", level: 25, x: 2790, y: 2090, members: [
      { id: "l38", key: "tower-sheaf-reaper", level: 25, x: 2790, y: 2090 },
    ] },
    { id: "s33", key: "tower-blossom-mantis", level: 22, x: 2830, y: 1490, members: [
      { id: "l39", key: "tower-blossom-mantis", level: 22, x: 2830, y: 1490 },
    ] },
    { id: "s34", key: "tower-sheaf-reaper", level: 25, x: 3320, y: 930, members: [
      { id: "l40", key: "tower-sheaf-reaper", level: 25, x: 3390, y: 930 },
      { id: "l41", key: "tower-sheaf-reaper", level: 25, x: 3250, y: 930 },
    ] },
    { id: "s35", key: "tower-sheaf-reaper", level: 25, x: 3470, y: 1650, members: [
      { id: "l42", key: "tower-sheaf-reaper", level: 25, x: 3470, y: 1650 },
    ] },
    { id: "s36", key: "tower-sheaf-reaper", level: 24, x: 3430, y: 2090, members: [
      { id: "l43", key: "tower-sheaf-reaper", level: 24, x: 3430, y: 2090 },
    ] },
    { id: "s37", key: "tower-sheaf-reaper", level: 26, x: 3790, y: 2130, members: [
      { id: "l44", key: "tower-sheaf-reaper", level: 26, x: 3790, y: 2130 },
    ] },
    { id: "s38", key: "tower-pennant-bat", level: 23, x: 3850, y: 1590, members: [
      { id: "l45", key: "tower-pennant-bat", level: 23, x: 3850, y: 1590 },
    ] },
    { id: "s39", key: "tower-sheaf-reaper", level: 25, x: 4040, y: 1770, members: [
      { id: "l46", key: "tower-sheaf-reaper", level: 25, x: 4110, y: 1770 },
      { id: "l47", key: "tower-sheaf-reaper", level: 25, x: 3970, y: 1770 },
    ] },
    { id: "s40", key: "tower-pennant-bat", level: 23, x: 4050, y: 2010, members: [
      { id: "l48", key: "tower-pennant-bat", level: 23, x: 4050, y: 2010 },
    ] },
    { id: "s41", key: "tower-hearth-boar", level: 26, x: 850, y: 2370, members: [
      { id: "l49", key: "tower-hearth-boar", level: 26, x: 850, y: 2370 },
    ] },
    { id: "s42", key: "tower-hearth-boar", level: 26, x: 950, y: 2180, members: [
      { id: "l50", key: "tower-hearth-boar", level: 26, x: 950, y: 2110 },
      { id: "l51", key: "tower-hearth-boar", level: 26, x: 950, y: 2250 },
    ] },
    { id: "s43", key: "tower-hearth-boar", level: 26, x: 1720, y: 2270, members: [
      { id: "l52", key: "tower-hearth-boar", level: 26, x: 1790, y: 2270 },
      { id: "l53", key: "tower-hearth-boar", level: 26, x: 1650, y: 2270 },
    ] },
    { id: "s44", key: "tower-sheaf-reaper", level: 25, x: 2800, y: 2280, members: [
      { id: "l54", key: "tower-sheaf-reaper", level: 25, x: 2770, y: 2330 },
      { id: "l55", key: "tower-sheaf-reaper", level: 25, x: 2830, y: 2230 },
    ] },
    { id: "s45", key: "tower-sheaf-reaper", level: 24, x: 3510, y: 2270, members: [
      { id: "l56", key: "tower-sheaf-reaper", level: 24, x: 3510, y: 2270 },
    ] },
  ],
  // windmill-bluff-01: 64 ตัว (เดี่ยว 40 · คู่ 12) · รวมกับฝูง 53 = 117
  "windmill-bluff-01": [
    { id: "s1", key: "mill-flour-mimic", level: 31, x: 550, y: 570, members: [
      { id: "l1", key: "mill-flour-mimic", level: 31, x: 550, y: 570 },
    ] },
    { id: "s2", key: "mill-samara-scorpion", level: 33, x: 750, y: 350, members: [
      { id: "l2", key: "mill-samara-scorpion", level: 33, x: 750, y: 350 },
    ] },
    { id: "s3", key: "mill-samara-scorpion", level: 33, x: 970, y: 640, members: [
      { id: "l3", key: "mill-samara-scorpion", level: 33, x: 970, y: 710 },
      { id: "l4", key: "mill-samara-scorpion", level: 33, x: 970, y: 570 },
    ] },
    { id: "s4", key: "mill-samara-scorpion", level: 33, x: 1190, y: 390, members: [
      { id: "l5", key: "mill-samara-scorpion", level: 33, x: 1190, y: 390 },
    ] },
    { id: "s5", key: "mill-samara-scorpion", level: 33, x: 990, y: 350, members: [
      { id: "l6", key: "mill-samara-scorpion", level: 33, x: 990, y: 350 },
    ] },
    { id: "s6", key: "mill-samara-scorpion", level: 34, x: 1910, y: 950, members: [
      { id: "l7", key: "mill-samara-scorpion", level: 34, x: 1910, y: 950 },
    ] },
    { id: "s7", key: "mill-samara-scorpion", level: 33, x: 1210, y: 890, members: [
      { id: "l8", key: "mill-samara-scorpion", level: 33, x: 1210, y: 890 },
    ] },
    { id: "s8", key: "mill-dew-lynx", level: 36, x: 3590, y: 570, members: [
      { id: "l9", key: "mill-dew-lynx", level: 36, x: 3590, y: 570 },
    ] },
    { id: "s9", key: "mill-dew-lynx", level: 35, x: 3700, y: 350, members: [
      { id: "l10", key: "mill-dew-lynx", level: 35, x: 3630, y: 350 },
      { id: "l11", key: "mill-dew-lynx", level: 35, x: 3770, y: 350 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 34, x: 3850, y: 540, members: [
      { id: "l12", key: "mill-wind-kite", level: 34, x: 3850, y: 610 },
      { id: "l13", key: "mill-wind-kite", level: 34, x: 3850, y: 470 },
    ] },
    { id: "s11", key: "mill-dew-lynx", level: 36, x: 4130, y: 350, members: [
      { id: "l14", key: "mill-dew-lynx", level: 36, x: 4130, y: 350 },
    ] },
    { id: "s12", key: "mill-samara-scorpion", level: 32, x: 350, y: 1030, members: [
      { id: "l15", key: "mill-samara-scorpion", level: 32, x: 350, y: 1030 },
    ] },
    { id: "s13", key: "mill-samara-scorpion", level: 32, x: 370, y: 730, members: [
      { id: "l16", key: "mill-samara-scorpion", level: 32, x: 370, y: 730 },
    ] },
    { id: "s14", key: "mill-samara-scorpion", level: 32, x: 610, y: 870, members: [
      { id: "l17", key: "mill-samara-scorpion", level: 32, x: 610, y: 870 },
    ] },
    { id: "s15", key: "mill-samara-scorpion", level: 33, x: 1390, y: 1010, members: [
      { id: "l18", key: "mill-samara-scorpion", level: 33, x: 1390, y: 1010 },
    ] },
    { id: "s16", key: "mill-flour-mimic", level: 33, x: 1390, y: 1290, members: [
      { id: "l19", key: "mill-flour-mimic", level: 33, x: 1390, y: 1290 },
    ] },
    { id: "s17", key: "mill-samara-scorpion", level: 33, x: 1690, y: 770, members: [
      { id: "l20", key: "mill-samara-scorpion", level: 33, x: 1690, y: 770 },
    ] },
    { id: "s18", key: "mill-samara-scorpion", level: 33, x: 2110, y: 1150, members: [
      { id: "l21", key: "mill-samara-scorpion", level: 33, x: 2110, y: 1150 },
    ] },
    { id: "s19", key: "mill-dew-lynx", level: 36, x: 3550, y: 810, members: [
      { id: "l22", key: "mill-dew-lynx", level: 36, x: 3550, y: 810 },
    ] },
    { id: "s20", key: "mill-mill-fist", level: 36, x: 3590, y: 1090, members: [
      { id: "l23", key: "mill-mill-fist", level: 36, x: 3590, y: 1090 },
    ] },
    { id: "s21", key: "mill-wind-kite", level: 34, x: 3730, y: 930, members: [
      { id: "l24", key: "mill-wind-kite", level: 34, x: 3730, y: 930 },
    ] },
    { id: "s22", key: "mill-wind-kite", level: 33, x: 3890, y: 1050, members: [
      { id: "l25", key: "mill-wind-kite", level: 33, x: 3890, y: 1050 },
    ] },
    { id: "s23", key: "mill-wind-kite", level: 33, x: 4070, y: 870, members: [
      { id: "l26", key: "mill-wind-kite", level: 33, x: 4070, y: 870 },
    ] },
    { id: "s24", key: "mill-wind-kite", level: 34, x: 4410, y: 1410, members: [
      { id: "l27", key: "mill-wind-kite", level: 34, x: 4410, y: 1410 },
    ] },
    { id: "s25", key: "mill-flour-mimic", level: 31, x: 750, y: 2290, members: [
      { id: "l28", key: "mill-flour-mimic", level: 31, x: 750, y: 2290 },
    ] },
    { id: "s26", key: "mill-flour-mimic", level: 31, x: 370, y: 2050, members: [
      { id: "l29", key: "mill-flour-mimic", level: 31, x: 350, y: 2110 },
      { id: "l30", key: "mill-flour-mimic", level: 31, x: 390, y: 1990 },
    ] },
    { id: "s27", key: "mill-flour-mimic", level: 31, x: 790, y: 2010, members: [
      { id: "l31", key: "mill-flour-mimic", level: 31, x: 790, y: 2010 },
    ] },
    { id: "s28", key: "mill-flour-mimic", level: 32, x: 1030, y: 1910, members: [
      { id: "l32", key: "mill-flour-mimic", level: 32, x: 1030, y: 1910 },
    ] },
    { id: "s29", key: "mill-flour-mimic", level: 31, x: 1040, y: 1490, members: [
      { id: "l33", key: "mill-flour-mimic", level: 31, x: 970, y: 1490 },
      { id: "l34", key: "mill-flour-mimic", level: 31, x: 1110, y: 1490 },
    ] },
    { id: "s30", key: "mill-flour-mimic", level: 32, x: 1230, y: 1710, members: [
      { id: "l35", key: "mill-flour-mimic", level: 32, x: 1230, y: 1710 },
    ] },
    { id: "s31", key: "mill-flour-mimic", level: 32, x: 1520, y: 1950, members: [
      { id: "l36", key: "mill-flour-mimic", level: 32, x: 1490, y: 2010 },
      { id: "l37", key: "mill-flour-mimic", level: 32, x: 1550, y: 1890 },
    ] },
    { id: "s32", key: "mill-shale-gecko", level: 33, x: 1580, y: 1550, members: [
      { id: "l38", key: "mill-shale-gecko", level: 33, x: 1650, y: 1550 },
      { id: "l39", key: "mill-shale-gecko", level: 33, x: 1510, y: 1550 },
    ] },
    { id: "s33", key: "mill-mill-fist", level: 36, x: 2110, y: 1810, members: [
      { id: "l40", key: "mill-mill-fist", level: 36, x: 2110, y: 1810 },
    ] },
    { id: "s34", key: "mill-dew-lynx", level: 35, x: 2470, y: 1910, members: [
      { id: "l41", key: "mill-dew-lynx", level: 35, x: 2470, y: 1910 },
    ] },
    { id: "s35", key: "mill-mill-fist", level: 36, x: 3210, y: 1890, members: [
      { id: "l42", key: "mill-mill-fist", level: 36, x: 3210, y: 1890 },
    ] },
    { id: "s36", key: "mill-shale-gecko", level: 32, x: 3430, y: 2110, members: [
      { id: "l43", key: "mill-shale-gecko", level: 32, x: 3430, y: 2110 },
    ] },
    { id: "s37", key: "mill-mill-fist", level: 36, x: 3470, y: 1630, members: [
      { id: "l44", key: "mill-mill-fist", level: 36, x: 3470, y: 1630 },
    ] },
    { id: "s38", key: "mill-mill-fist", level: 36, x: 3690, y: 1870, members: [
      { id: "l45", key: "mill-mill-fist", level: 36, x: 3690, y: 1870 },
    ] },
    { id: "s39", key: "mill-mill-fist", level: 36, x: 4090, y: 1950, members: [
      { id: "l46", key: "mill-mill-fist", level: 36, x: 4030, y: 1930 },
      { id: "l47", key: "mill-mill-fist", level: 36, x: 4150, y: 1970 },
    ] },
    { id: "s40", key: "mill-wind-kite", level: 35, x: 4190, y: 2090, members: [
      { id: "l48", key: "mill-wind-kite", level: 35, x: 4190, y: 2090 },
    ] },
    { id: "s41", key: "mill-shale-gecko", level: 34, x: 4490, y: 2130, members: [
      { id: "l49", key: "mill-shale-gecko", level: 34, x: 4490, y: 2130 },
    ] },
    { id: "s42", key: "mill-wind-kite", level: 35, x: 4520, y: 1730, members: [
      { id: "l50", key: "mill-wind-kite", level: 35, x: 4550, y: 1790 },
      { id: "l51", key: "mill-wind-kite", level: 35, x: 4490, y: 1670 },
    ] },
    { id: "s43", key: "mill-flour-mimic", level: 31, x: 950, y: 2450, members: [
      { id: "l52", key: "mill-flour-mimic", level: 31, x: 950, y: 2450 },
    ] },
    { id: "s44", key: "mill-flour-mimic", level: 31, x: 980, y: 2170, members: [
      { id: "l53", key: "mill-flour-mimic", level: 31, x: 1050, y: 2170 },
      { id: "l54", key: "mill-flour-mimic", level: 31, x: 910, y: 2170 },
    ] },
    { id: "s45", key: "mill-flour-mimic", level: 31, x: 1350, y: 2340, members: [
      { id: "l55", key: "mill-flour-mimic", level: 31, x: 1350, y: 2410 },
      { id: "l56", key: "mill-flour-mimic", level: 31, x: 1350, y: 2270 },
    ] },
    { id: "s46", key: "mill-flour-mimic", level: 32, x: 1670, y: 2190, members: [
      { id: "l57", key: "mill-flour-mimic", level: 32, x: 1670, y: 2190 },
    ] },
    { id: "s47", key: "mill-shale-gecko", level: 32, x: 1290, y: 2070, members: [
      { id: "l58", key: "mill-shale-gecko", level: 32, x: 1290, y: 2070 },
    ] },
    { id: "s48", key: "mill-mill-fist", level: 36, x: 2190, y: 2180, members: [
      { id: "l59", key: "mill-mill-fist", level: 36, x: 2190, y: 2250 },
      { id: "l60", key: "mill-mill-fist", level: 36, x: 2190, y: 2110 },
    ] },
    { id: "s49", key: "mill-shale-gecko", level: 32, x: 2970, y: 2310, members: [
      { id: "l61", key: "mill-shale-gecko", level: 32, x: 2970, y: 2310 },
    ] },
    { id: "s50", key: "mill-shale-gecko", level: 31, x: 3210, y: 2450, members: [
      { id: "l62", key: "mill-shale-gecko", level: 31, x: 3210, y: 2450 },
    ] },
    { id: "s51", key: "mill-shale-gecko", level: 32, x: 3230, y: 2210, members: [
      { id: "l63", key: "mill-shale-gecko", level: 32, x: 3230, y: 2210 },
    ] },
    { id: "s52", key: "mill-shale-gecko", level: 33, x: 3550, y: 2390, members: [
      { id: "l64", key: "mill-shale-gecko", level: 33, x: 3550, y: 2390 },
    ] },
  ],
  // bell-pines-01: 159 ตัว (เดี่ยว 101 · คู่ 29) · รวมกับฝูง 128 = 287
  "bell-pines-01": [
    { id: "s1", key: "maple-fang", level: 15, x: 560, y: 500, members: [
      { id: "l1", key: "maple-fang", level: 15, x: 560, y: 500 },
    ] },
    { id: "s2", key: "slate-pangolin", level: 15, x: 2440, y: 580, members: [
      { id: "l2", key: "slate-pangolin", level: 15, x: 2440, y: 580 },
    ] },
    { id: "s3", key: "slate-pangolin", level: 14, x: 2720, y: 500, members: [
      { id: "l3", key: "slate-pangolin", level: 14, x: 2720, y: 500 },
    ] },
    { id: "s4", key: "slate-pangolin", level: 14, x: 3000, y: 520, members: [
      { id: "l4", key: "slate-pangolin", level: 14, x: 3000, y: 520 },
    ] },
    { id: "s5", key: "slate-pangolin", level: 14, x: 3430, y: 500, members: [
      { id: "l5", key: "slate-pangolin", level: 14, x: 3500, y: 500 },
      { id: "l6", key: "slate-pangolin", level: 14, x: 3360, y: 500 },
    ] },
    { id: "s6", key: "slate-pangolin", level: 15, x: 4280, y: 520, members: [
      { id: "l7", key: "slate-pangolin", level: 15, x: 4280, y: 520 },
    ] },
    { id: "s7", key: "log-grub", level: 14, x: 4520, y: 640, members: [
      { id: "l8", key: "log-grub", level: 14, x: 4520, y: 640 },
    ] },
    { id: "s8", key: "log-grub", level: 14, x: 4960, y: 500, members: [
      { id: "l9", key: "log-grub", level: 14, x: 4960, y: 500 },
    ] },
    { id: "s9", key: "rookie-goblin", level: 12, x: 5720, y: 500, members: [
      { id: "l10", key: "rookie-goblin", level: 12, x: 5720, y: 500 },
    ] },
    { id: "s10", key: "rookie-goblin", level: 12, x: 6540, y: 560, members: [
      { id: "l11", key: "rookie-goblin", level: 12, x: 6540, y: 560 },
    ] },
    { id: "s11", key: "rookie-goblin", level: 12, x: 6900, y: 500, members: [
      { id: "l12", key: "rookie-goblin", level: 12, x: 6900, y: 500 },
    ] },
    { id: "s12", key: "rookie-goblin", level: 12, x: 7200, y: 680, members: [
      { id: "l13", key: "rookie-goblin", level: 12, x: 7200, y: 680 },
    ] },
    { id: "s13", key: "maple-fang", level: 15, x: 460, y: 840, members: [
      { id: "l14", key: "maple-fang", level: 15, x: 460, y: 840 },
    ] },
    { id: "s14", key: "slate-pangolin", level: 15, x: 970, y: 740, members: [
      { id: "l15", key: "slate-pangolin", level: 15, x: 900, y: 740 },
      { id: "l16", key: "slate-pangolin", level: 15, x: 1040, y: 740 },
    ] },
    { id: "s15", key: "maple-fang", level: 15, x: 1160, y: 1130, members: [
      { id: "l17", key: "maple-fang", level: 15, x: 1160, y: 1200 },
      { id: "l18", key: "maple-fang", level: 15, x: 1160, y: 1060 },
    ] },
    { id: "s16", key: "slate-pangolin", level: 15, x: 1660, y: 730, members: [
      { id: "l19", key: "slate-pangolin", level: 15, x: 1660, y: 660 },
      { id: "l20", key: "slate-pangolin", level: 15, x: 1660, y: 800 },
    ] },
    { id: "s17", key: "slate-pangolin", level: 15, x: 1680, y: 1050, members: [
      { id: "l21", key: "slate-pangolin", level: 15, x: 1680, y: 1120 },
      { id: "l22", key: "slate-pangolin", level: 15, x: 1680, y: 980 },
    ] },
    { id: "s18", key: "slate-pangolin", level: 15, x: 2280, y: 980, members: [
      { id: "l23", key: "slate-pangolin", level: 15, x: 2280, y: 980 },
    ] },
    { id: "s19", key: "slate-pangolin", level: 15, x: 2340, y: 1240, members: [
      { id: "l24", key: "slate-pangolin", level: 15, x: 2340, y: 1240 },
    ] },
    { id: "s20", key: "slate-pangolin", level: 14, x: 2960, y: 860, members: [
      { id: "l25", key: "slate-pangolin", level: 14, x: 2960, y: 860 },
    ] },
    { id: "s21", key: "slate-pangolin", level: 14, x: 3360, y: 820, members: [
      { id: "l26", key: "slate-pangolin", level: 14, x: 3360, y: 820 },
    ] },
    { id: "s22", key: "slate-pangolin", level: 14, x: 3600, y: 1040, members: [
      { id: "l27", key: "slate-pangolin", level: 14, x: 3600, y: 1040 },
    ] },
    { id: "s23", key: "log-grub", level: 14, x: 3820, y: 1280, members: [
      { id: "l28", key: "log-grub", level: 14, x: 3820, y: 1280 },
    ] },
    { id: "s24", key: "log-grub", level: 14, x: 4080, y: 1030, members: [
      { id: "l29", key: "log-grub", level: 14, x: 4080, y: 960 },
      { id: "l30", key: "log-grub", level: 14, x: 4080, y: 1100 },
    ] },
    { id: "s25", key: "log-grub", level: 14, x: 4280, y: 1300, members: [
      { id: "l31", key: "log-grub", level: 14, x: 4280, y: 1300 },
    ] },
    { id: "s26", key: "log-grub", level: 14, x: 4400, y: 960, members: [
      { id: "l32", key: "log-grub", level: 14, x: 4400, y: 960 },
    ] },
    { id: "s27", key: "log-grub", level: 14, x: 4780, y: 1080, members: [
      { id: "l33", key: "log-grub", level: 14, x: 4780, y: 1080 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 4820, y: 800, members: [
      { id: "l34", key: "log-grub", level: 14, x: 4820, y: 800 },
    ] },
    { id: "s29", key: "log-grub", level: 14, x: 4980, y: 1290, members: [
      { id: "l35", key: "log-grub", level: 14, x: 4980, y: 1360 },
      { id: "l36", key: "log-grub", level: 14, x: 4980, y: 1220 },
    ] },
    { id: "s30", key: "log-grub", level: 14, x: 5100, y: 1100, members: [
      { id: "l37", key: "log-grub", level: 14, x: 5100, y: 1100 },
    ] },
    { id: "s31", key: "rookie-goblin", level: 12, x: 6500, y: 840, members: [
      { id: "l38", key: "rookie-goblin", level: 12, x: 6500, y: 840 },
    ] },
    { id: "s32", key: "rookie-goblin", level: 12, x: 6880, y: 900, members: [
      { id: "l39", key: "rookie-goblin", level: 12, x: 6880, y: 900 },
    ] },
    { id: "s33", key: "rookie-goblin", level: 12, x: 6980, y: 1280, members: [
      { id: "l40", key: "rookie-goblin", level: 12, x: 6980, y: 1280 },
    ] },
    { id: "s34", key: "rookie-goblin", level: 12, x: 7220, y: 1020, members: [
      { id: "l41", key: "rookie-goblin", level: 12, x: 7220, y: 1020 },
    ] },
    { id: "s35", key: "rookie-goblin", level: 12, x: 7220, y: 1400, members: [
      { id: "l42", key: "rookie-goblin", level: 12, x: 7220, y: 1400 },
    ] },
    { id: "s36", key: "maple-fang", level: 15, x: 480, y: 1660, members: [
      { id: "l43", key: "maple-fang", level: 15, x: 480, y: 1660 },
    ] },
    { id: "s37", key: "maple-fang", level: 15, x: 680, y: 1460, members: [
      { id: "l44", key: "maple-fang", level: 15, x: 680, y: 1460 },
    ] },
    { id: "s38", key: "maple-fang", level: 15, x: 980, y: 1480, members: [
      { id: "l45", key: "maple-fang", level: 15, x: 980, y: 1480 },
    ] },
    { id: "s39", key: "maple-fang", level: 15, x: 1080, y: 1870, members: [
      { id: "l46", key: "maple-fang", level: 15, x: 1080, y: 1940 },
      { id: "l47", key: "maple-fang", level: 15, x: 1080, y: 1800 },
    ] },
    { id: "s40", key: "maple-fang", level: 15, x: 1350, y: 1780, members: [
      { id: "l48", key: "maple-fang", level: 15, x: 1420, y: 1780 },
      { id: "l49", key: "maple-fang", level: 15, x: 1280, y: 1780 },
    ] },
    { id: "s41", key: "bank-finskip", level: 14, x: 1640, y: 2040, members: [
      { id: "l50", key: "bank-finskip", level: 14, x: 1640, y: 2040 },
    ] },
    { id: "s42", key: "slate-pangolin", level: 15, x: 1780, y: 1680, members: [
      { id: "l51", key: "slate-pangolin", level: 15, x: 1780, y: 1680 },
    ] },
    { id: "s43", key: "maple-fang", level: 15, x: 1880, y: 2020, members: [
      { id: "l52", key: "maple-fang", level: 15, x: 1880, y: 2020 },
    ] },
    { id: "s44", key: "slate-pangolin", level: 15, x: 2020, y: 1600, members: [
      { id: "l53", key: "slate-pangolin", level: 15, x: 2020, y: 1600 },
    ] },
    { id: "s45", key: "slate-pangolin", level: 15, x: 2600, y: 2140, members: [
      { id: "l54", key: "slate-pangolin", level: 15, x: 2600, y: 2140 },
    ] },
    { id: "s46", key: "slate-pangolin", level: 15, x: 2330, y: 2380, members: [
      { id: "l55", key: "slate-pangolin", level: 15, x: 2260, y: 2380 },
      { id: "l56", key: "slate-pangolin", level: 15, x: 2400, y: 2380 },
    ] },
    { id: "s47", key: "log-grub", level: 13, x: 3280, y: 1980, members: [
      { id: "l57", key: "log-grub", level: 13, x: 3280, y: 1980 },
    ] },
    { id: "s48", key: "log-grub", level: 13, x: 3480, y: 1620, members: [
      { id: "l58", key: "log-grub", level: 13, x: 3480, y: 1620 },
    ] },
    { id: "s49", key: "log-grub", level: 13, x: 3680, y: 1650, members: [
      { id: "l59", key: "log-grub", level: 13, x: 3740, y: 1680 },
      { id: "l60", key: "log-grub", level: 13, x: 3620, y: 1620 },
    ] },
    { id: "s50", key: "log-grub", level: 13, x: 3860, y: 1920, members: [
      { id: "l61", key: "log-grub", level: 13, x: 3860, y: 1920 },
    ] },
    { id: "s51", key: "log-grub", level: 14, x: 3940, y: 1540, members: [
      { id: "l62", key: "log-grub", level: 14, x: 3940, y: 1540 },
    ] },
    { id: "s52", key: "log-grub", level: 14, x: 4230, y: 1660, members: [
      { id: "l63", key: "log-grub", level: 14, x: 4280, y: 1620 },
      { id: "l64", key: "log-grub", level: 14, x: 4180, y: 1700 },
    ] },
    { id: "s53", key: "log-grub", level: 14, x: 4580, y: 1930, members: [
      { id: "l65", key: "log-grub", level: 14, x: 4580, y: 1860 },
      { id: "l66", key: "log-grub", level: 14, x: 4580, y: 2000 },
    ] },
    { id: "s54", key: "log-grub", level: 14, x: 4700, y: 1480, members: [
      { id: "l67", key: "log-grub", level: 14, x: 4700, y: 1480 },
    ] },
    { id: "s55", key: "log-grub", level: 14, x: 5280, y: 1540, members: [
      { id: "l68", key: "log-grub", level: 14, x: 5280, y: 1540 },
    ] },
    { id: "s56", key: "log-grub", level: 13, x: 5300, y: 1900, members: [
      { id: "l69", key: "log-grub", level: 13, x: 5300, y: 1900 },
    ] },
    { id: "s57", key: "rookie-goblin", level: 12, x: 5580, y: 2140, members: [
      { id: "l70", key: "rookie-goblin", level: 12, x: 5580, y: 2140 },
    ] },
    { id: "s58", key: "rookie-goblin", level: 12, x: 5680, y: 1500, members: [
      { id: "l71", key: "rookie-goblin", level: 12, x: 5680, y: 1500 },
    ] },
    { id: "s59", key: "rookie-goblin", level: 12, x: 5680, y: 1840, members: [
      { id: "l72", key: "rookie-goblin", level: 12, x: 5680, y: 1840 },
    ] },
    { id: "s60", key: "rookie-goblin", level: 12, x: 5960, y: 1820, members: [
      { id: "l73", key: "rookie-goblin", level: 12, x: 5960, y: 1820 },
    ] },
    { id: "s61", key: "rookie-goblin", level: 12, x: 6300, y: 1900, members: [
      { id: "l74", key: "rookie-goblin", level: 12, x: 6300, y: 1900 },
    ] },
    { id: "s62", key: "rookie-goblin", level: 12, x: 6500, y: 1700, members: [
      { id: "l75", key: "rookie-goblin", level: 12, x: 6500, y: 1700 },
    ] },
    { id: "s63", key: "rookie-goblin", level: 12, x: 6700, y: 1920, members: [
      { id: "l76", key: "rookie-goblin", level: 12, x: 6700, y: 1920 },
    ] },
    { id: "s64", key: "rookie-goblin", level: 12, x: 6800, y: 1520, members: [
      { id: "l77", key: "rookie-goblin", level: 12, x: 6800, y: 1520 },
    ] },
    { id: "s65", key: "rookie-goblin", level: 12, x: 7200, y: 1640, members: [
      { id: "l78", key: "rookie-goblin", level: 12, x: 7200, y: 1640 },
    ] },
    { id: "s66", key: "maple-fang", level: 15, x: 500, y: 2460, members: [
      { id: "l79", key: "maple-fang", level: 15, x: 500, y: 2460 },
    ] },
    { id: "s67", key: "maple-fang", level: 15, x: 560, y: 2800, members: [
      { id: "l80", key: "maple-fang", level: 15, x: 560, y: 2800 },
    ] },
    { id: "s68", key: "maple-fang", level: 15, x: 740, y: 2580, members: [
      { id: "l81", key: "maple-fang", level: 15, x: 740, y: 2580 },
    ] },
    { id: "s69", key: "maple-fang", level: 15, x: 1100, y: 2260, members: [
      { id: "l82", key: "maple-fang", level: 15, x: 1100, y: 2260 },
    ] },
    { id: "s70", key: "bank-finskip", level: 14, x: 2120, y: 2230, members: [
      { id: "l83", key: "bank-finskip", level: 14, x: 2120, y: 2300 },
      { id: "l84", key: "bank-finskip", level: 14, x: 2120, y: 2160 },
    ] },
    { id: "s71", key: "bank-finskip", level: 14, x: 2360, y: 2520, members: [
      { id: "l85", key: "bank-finskip", level: 14, x: 2360, y: 2520 },
    ] },
    { id: "s72", key: "bank-finskip", level: 14, x: 2380, y: 2240, members: [
      { id: "l86", key: "bank-finskip", level: 14, x: 2380, y: 2240 },
    ] },
    { id: "s73", key: "bank-finskip", level: 14, x: 2560, y: 2680, members: [
      { id: "l87", key: "bank-finskip", level: 14, x: 2560, y: 2680 },
    ] },
    { id: "s74", key: "bank-finskip", level: 14, x: 2600, y: 2380, members: [
      { id: "l88", key: "bank-finskip", level: 14, x: 2600, y: 2380 },
    ] },
    { id: "s75", key: "bank-finskip", level: 14, x: 3010, y: 2300, members: [
      { id: "l89", key: "bank-finskip", level: 14, x: 2940, y: 2300 },
      { id: "l90", key: "bank-finskip", level: 14, x: 3080, y: 2300 },
    ] },
    { id: "s76", key: "bank-finskip", level: 13, x: 3160, y: 2640, members: [
      { id: "l91", key: "bank-finskip", level: 13, x: 3160, y: 2640 },
    ] },
    { id: "s77", key: "bank-finskip", level: 13, x: 3420, y: 2800, members: [
      { id: "l92", key: "bank-finskip", level: 13, x: 3420, y: 2800 },
    ] },
    { id: "s78", key: "thorn-chestnut", level: 11, x: 3800, y: 2760, members: [
      { id: "l93", key: "thorn-chestnut", level: 11, x: 3800, y: 2760 },
    ] },
    { id: "s79", key: "log-grub", level: 13, x: 4220, y: 2860, members: [
      { id: "l94", key: "log-grub", level: 13, x: 4220, y: 2860 },
    ] },
    { id: "s80", key: "thorn-chestnut", level: 11, x: 4620, y: 2710, members: [
      { id: "l95", key: "thorn-chestnut", level: 11, x: 4620, y: 2640 },
      { id: "l96", key: "thorn-chestnut", level: 11, x: 4620, y: 2780 },
    ] },
    { id: "s81", key: "log-grub", level: 13, x: 4640, y: 2230, members: [
      { id: "l97", key: "log-grub", level: 13, x: 4640, y: 2300 },
      { id: "l98", key: "log-grub", level: 13, x: 4640, y: 2160 },
    ] },
    { id: "s82", key: "thorn-chestnut", level: 11, x: 5070, y: 2400, members: [
      { id: "l99", key: "thorn-chestnut", level: 11, x: 5000, y: 2400 },
      { id: "l100", key: "thorn-chestnut", level: 11, x: 5140, y: 2400 },
    ] },
    { id: "s83", key: "thorn-chestnut", level: 11, x: 5300, y: 2320, members: [
      { id: "l101", key: "thorn-chestnut", level: 11, x: 5300, y: 2320 },
    ] },
    { id: "s84", key: "thorn-chestnut", level: 11, x: 5340, y: 2600, members: [
      { id: "l102", key: "thorn-chestnut", level: 11, x: 5340, y: 2600 },
    ] },
    { id: "s85", key: "rookie-goblin", level: 12, x: 6100, y: 2160, members: [
      { id: "l103", key: "rookie-goblin", level: 12, x: 6100, y: 2160 },
    ] },
    { id: "s86", key: "thorn-chestnut", level: 11, x: 6120, y: 2760, members: [
      { id: "l104", key: "thorn-chestnut", level: 11, x: 6120, y: 2760 },
    ] },
    { id: "s87", key: "rookie-goblin", level: 12, x: 6380, y: 2800, members: [
      { id: "l105", key: "rookie-goblin", level: 12, x: 6380, y: 2800 },
    ] },
    { id: "s88", key: "rookie-goblin", level: 12, x: 6520, y: 2160, members: [
      { id: "l106", key: "rookie-goblin", level: 12, x: 6460, y: 2140 },
      { id: "l107", key: "rookie-goblin", level: 12, x: 6580, y: 2180 },
    ] },
    { id: "s89", key: "rookie-goblin", level: 12, x: 6700, y: 2600, members: [
      { id: "l108", key: "rookie-goblin", level: 12, x: 6700, y: 2600 },
    ] },
    { id: "s90", key: "rookie-goblin", level: 12, x: 6920, y: 2840, members: [
      { id: "l109", key: "rookie-goblin", level: 12, x: 6920, y: 2840 },
    ] },
    { id: "s91", key: "maple-fang", level: 15, x: 520, y: 3340, members: [
      { id: "l110", key: "maple-fang", level: 15, x: 520, y: 3340 },
    ] },
    { id: "s92", key: "maple-fang", level: 15, x: 620, y: 3100, members: [
      { id: "l111", key: "maple-fang", level: 15, x: 620, y: 3100 },
    ] },
    { id: "s93", key: "bank-finskip", level: 14, x: 780, y: 3380, members: [
      { id: "l112", key: "bank-finskip", level: 14, x: 780, y: 3380 },
    ] },
    { id: "s94", key: "maple-fang", level: 15, x: 900, y: 2980, members: [
      { id: "l113", key: "maple-fang", level: 15, x: 900, y: 2980 },
    ] },
    { id: "s95", key: "maple-fang", level: 15, x: 1100, y: 3300, members: [
      { id: "l114", key: "maple-fang", level: 15, x: 1100, y: 3300 },
    ] },
    { id: "s96", key: "maple-fang", level: 15, x: 1310, y: 3000, members: [
      { id: "l115", key: "maple-fang", level: 15, x: 1240, y: 3000 },
      { id: "l116", key: "maple-fang", level: 15, x: 1380, y: 3000 },
    ] },
    { id: "s97", key: "bank-finskip", level: 14, x: 1540, y: 3540, members: [
      { id: "l117", key: "bank-finskip", level: 14, x: 1540, y: 3540 },
    ] },
    { id: "s98", key: "bank-finskip", level: 14, x: 1760, y: 3000, members: [
      { id: "l118", key: "bank-finskip", level: 14, x: 1760, y: 3000 },
    ] },
    { id: "s99", key: "bank-finskip", level: 14, x: 1780, y: 3480, members: [
      { id: "l119", key: "bank-finskip", level: 14, x: 1780, y: 3480 },
    ] },
    { id: "s100", key: "bank-finskip", level: 14, x: 2420, y: 2940, members: [
      { id: "l120", key: "bank-finskip", level: 14, x: 2420, y: 2940 },
    ] },
    { id: "s101", key: "bank-finskip", level: 14, x: 2460, y: 3540, members: [
      { id: "l121", key: "bank-finskip", level: 14, x: 2460, y: 3540 },
    ] },
    { id: "s102", key: "bank-finskip", level: 14, x: 2620, y: 3280, members: [
      { id: "l122", key: "bank-finskip", level: 14, x: 2620, y: 3280 },
    ] },
    { id: "s103", key: "bank-finskip", level: 14, x: 2860, y: 3420, members: [
      { id: "l123", key: "bank-finskip", level: 14, x: 2860, y: 3420 },
    ] },
    { id: "s104", key: "bank-finskip", level: 14, x: 2880, y: 2980, members: [
      { id: "l124", key: "bank-finskip", level: 14, x: 2880, y: 2980 },
    ] },
    { id: "s105", key: "thorn-chestnut", level: 11, x: 3180, y: 3220, members: [
      { id: "l125", key: "thorn-chestnut", level: 11, x: 3180, y: 3220 },
    ] },
    { id: "s106", key: "thorn-chestnut", level: 12, x: 3520, y: 3540, members: [
      { id: "l126", key: "thorn-chestnut", level: 12, x: 3520, y: 3540 },
    ] },
    { id: "s107", key: "log-grub", level: 13, x: 3860, y: 3020, members: [
      { id: "l127", key: "log-grub", level: 13, x: 3860, y: 3020 },
    ] },
    { id: "s108", key: "thorn-chestnut", level: 12, x: 3950, y: 3300, members: [
      { id: "l128", key: "thorn-chestnut", level: 12, x: 3920, y: 3360 },
      { id: "l129", key: "thorn-chestnut", level: 12, x: 3980, y: 3240 },
    ] },
    { id: "s109", key: "thorn-chestnut", level: 12, x: 4120, y: 3180, members: [
      { id: "l130", key: "thorn-chestnut", level: 12, x: 4120, y: 3180 },
    ] },
    { id: "s110", key: "thorn-chestnut", level: 11, x: 4510, y: 2960, members: [
      { id: "l131", key: "thorn-chestnut", level: 11, x: 4440, y: 2960 },
      { id: "l132", key: "thorn-chestnut", level: 11, x: 4580, y: 2960 },
    ] },
    { id: "s111", key: "thorn-chestnut", level: 11, x: 4740, y: 3460, members: [
      { id: "l133", key: "thorn-chestnut", level: 11, x: 4740, y: 3460 },
    ] },
    { id: "s112", key: "thorn-chestnut", level: 11, x: 4780, y: 3180, members: [
      { id: "l134", key: "thorn-chestnut", level: 11, x: 4780, y: 3180 },
    ] },
    { id: "s113", key: "thorn-chestnut", level: 11, x: 5120, y: 3280, members: [
      { id: "l135", key: "thorn-chestnut", level: 11, x: 5120, y: 3280 },
    ] },
    { id: "s114", key: "thorn-chestnut", level: 11, x: 5340, y: 2900, members: [
      { id: "l136", key: "thorn-chestnut", level: 11, x: 5340, y: 2900 },
    ] },
    { id: "s115", key: "thorn-chestnut", level: 11, x: 5340, y: 3520, members: [
      { id: "l137", key: "thorn-chestnut", level: 11, x: 5340, y: 3520 },
    ] },
    { id: "s116", key: "thorn-chestnut", level: 11, x: 5440, y: 3200, members: [
      { id: "l138", key: "thorn-chestnut", level: 11, x: 5440, y: 3200 },
    ] },
    { id: "s117", key: "thorn-chestnut", level: 11, x: 5310, y: 3060, members: [
      { id: "l139", key: "thorn-chestnut", level: 11, x: 5380, y: 3060 },
      { id: "l140", key: "thorn-chestnut", level: 11, x: 5240, y: 3060 },
    ] },
    { id: "s118", key: "thorn-chestnut", level: 11, x: 5860, y: 3310, members: [
      { id: "l141", key: "thorn-chestnut", level: 11, x: 5860, y: 3380 },
      { id: "l142", key: "thorn-chestnut", level: 11, x: 5860, y: 3240 },
    ] },
    { id: "s119", key: "thorn-chestnut", level: 11, x: 6420, y: 3280, members: [
      { id: "l143", key: "thorn-chestnut", level: 11, x: 6420, y: 3280 },
    ] },
    { id: "s120", key: "rookie-goblin", level: 12, x: 6600, y: 2940, members: [
      { id: "l144", key: "rookie-goblin", level: 12, x: 6600, y: 2940 },
    ] },
    { id: "s121", key: "thorn-chestnut", level: 11, x: 6720, y: 3350, members: [
      { id: "l145", key: "thorn-chestnut", level: 11, x: 6660, y: 3320 },
      { id: "l146", key: "thorn-chestnut", level: 11, x: 6780, y: 3380 },
    ] },
    { id: "s122", key: "rookie-goblin", level: 12, x: 7160, y: 2880, members: [
      { id: "l147", key: "rookie-goblin", level: 12, x: 7220, y: 2900 },
      { id: "l148", key: "rookie-goblin", level: 12, x: 7100, y: 2860 },
    ] },
    { id: "s123", key: "thorn-chestnut", level: 11, x: 7220, y: 3400, members: [
      { id: "l149", key: "thorn-chestnut", level: 11, x: 7220, y: 3400 },
    ] },
    { id: "s124", key: "maple-fang", level: 15, x: 1220, y: 3600, members: [
      { id: "l150", key: "maple-fang", level: 15, x: 1220, y: 3600 },
    ] },
    { id: "s125", key: "bank-finskip", level: 14, x: 1440, y: 3780, members: [
      { id: "l151", key: "bank-finskip", level: 14, x: 1440, y: 3780 },
    ] },
    { id: "s126", key: "bank-finskip", level: 14, x: 1850, y: 3760, members: [
      { id: "l152", key: "bank-finskip", level: 14, x: 1780, y: 3760 },
      { id: "l153", key: "bank-finskip", level: 14, x: 1920, y: 3760 },
    ] },
    { id: "s127", key: "bank-finskip", level: 14, x: 2240, y: 3660, members: [
      { id: "l154", key: "bank-finskip", level: 14, x: 2240, y: 3660 },
    ] },
    { id: "s128", key: "bank-finskip", level: 13, x: 3420, y: 3780, members: [
      { id: "l155", key: "bank-finskip", level: 13, x: 3420, y: 3780 },
    ] },
    { id: "s129", key: "thorn-chestnut", level: 12, x: 4170, y: 3740, members: [
      { id: "l156", key: "thorn-chestnut", level: 12, x: 4200, y: 3800 },
      { id: "l157", key: "thorn-chestnut", level: 12, x: 4140, y: 3680 },
    ] },
    { id: "s130", key: "thorn-chestnut", level: 11, x: 5440, y: 2230, members: [
      { id: "l158", key: "thorn-chestnut", level: 11, x: 5440, y: 2300 },
      { id: "l159", key: "thorn-chestnut", level: 11, x: 5440, y: 2160 },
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
    { id: "s10", key: "acorn-beetle", level: 8, x: 1280, y: 1420, members: [
      { id: "l11", key: "acorn-beetle", level: 8, x: 1280, y: 1420 },
    ] },
    { id: "s11", key: "acorn-beetle", level: 8, x: 1060, y: 920, members: [
      { id: "l12", key: "acorn-beetle", level: 8, x: 1060, y: 920 },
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
    { id: "s39", key: "pebble-crab", level: 8, x: 3700, y: 1300, members: [
      { id: "l47", key: "pebble-crab", level: 8, x: 3700, y: 1300 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 10, x: 2540, y: 560, members: [
      { id: "l48", key: "thorn-chestnut", level: 10, x: 2540, y: 560 },
    ] },
    { id: "s41", key: "rookie-goblin", level: 10, x: 3340, y: 1620, members: [
      { id: "l49", key: "rookie-goblin", level: 10, x: 3340, y: 1620 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 10, x: 4360, y: 2660, members: [
      { id: "l50", key: "thorn-chestnut", level: 10, x: 4360, y: 2660 },
    ] },
    { id: "s43", key: "rookie-goblin", level: 10, x: 3660, y: 1500, members: [
      { id: "l51", key: "rookie-goblin", level: 10, x: 3660, y: 1500 },
    ] },
    { id: "s44", key: "thorn-chestnut", level: 10, x: 3920, y: 1960, members: [
      { id: "l52", key: "thorn-chestnut", level: 10, x: 3920, y: 1960 },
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
    { id: "s55", key: "thorn-chestnut", level: 10, x: 4840, y: 1280, members: [
      { id: "l66", key: "thorn-chestnut", level: 10, x: 4840, y: 1280 },
    ] },
    { id: "s56", key: "thorn-chestnut", level: 10, x: 3980, y: 2200, members: [
      { id: "l67", key: "thorn-chestnut", level: 10, x: 3980, y: 2200 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 10, x: 4550, y: 2500, members: [
      { id: "l68", key: "thorn-chestnut", level: 10, x: 4480, y: 2500 },
      { id: "l69", key: "thorn-chestnut", level: 10, x: 4620, y: 2500 },
    ] },
  ],
  // embercliff-flats-01: 143 ตัว (เดี่ยว 89 · คู่ 27) · รวมกับฝูง 116 = 259
  "embercliff-flats-01": [
    { id: "s1", key: "mill-wind-kite", level: 35, x: 1100, y: 400, members: [
      { id: "l1", key: "mill-wind-kite", level: 35, x: 1100, y: 470 },
      { id: "l2", key: "mill-wind-kite", level: 35, x: 1100, y: 330 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 35, x: 1500, y: 630, members: [
      { id: "l3", key: "mill-wind-kite", level: 35, x: 1500, y: 630 },
    ] },
    { id: "s3", key: "mill-wind-kite", level: 35, x: 1560, y: 330, members: [
      { id: "l4", key: "mill-wind-kite", level: 35, x: 1560, y: 330 },
    ] },
    { id: "s4", key: "mill-shale-gecko", level: 32, x: 5360, y: 330, members: [
      { id: "l5", key: "mill-shale-gecko", level: 32, x: 5360, y: 330 },
    ] },
    { id: "s5", key: "mill-shale-gecko", level: 32, x: 4980, y: 670, members: [
      { id: "l6", key: "mill-shale-gecko", level: 32, x: 4980, y: 670 },
    ] },
    { id: "s6", key: "mill-shale-gecko", level: 32, x: 5200, y: 690, members: [
      { id: "l7", key: "mill-shale-gecko", level: 32, x: 5200, y: 690 },
    ] },
    { id: "s7", key: "camp-coal-pot", level: 30, x: 5420, y: 570, members: [
      { id: "l8", key: "camp-coal-pot", level: 30, x: 5420, y: 570 },
    ] },
    { id: "s8", key: "camp-red-bluff-bison", level: 30, x: 6150, y: 610, members: [
      { id: "l9", key: "camp-red-bluff-bison", level: 30, x: 6220, y: 610 },
      { id: "l10", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 610 },
    ] },
    { id: "s9", key: "camp-red-bluff-bison", level: 30, x: 6760, y: 590, members: [
      { id: "l11", key: "camp-red-bluff-bison", level: 30, x: 6760, y: 590 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 35, x: 680, y: 1290, members: [
      { id: "l12", key: "mill-wind-kite", level: 35, x: 680, y: 1290 },
    ] },
    { id: "s11", key: "mill-wind-kite", level: 35, x: 1080, y: 1290, members: [
      { id: "l13", key: "mill-wind-kite", level: 35, x: 1080, y: 1290 },
    ] },
    { id: "s12", key: "mill-wind-kite", level: 35, x: 1340, y: 830, members: [
      { id: "l14", key: "mill-wind-kite", level: 35, x: 1340, y: 830 },
    ] },
    { id: "s13", key: "mill-wind-kite", level: 35, x: 1400, y: 1250, members: [
      { id: "l15", key: "mill-wind-kite", level: 35, x: 1400, y: 1250 },
    ] },
    { id: "s14", key: "mill-wind-kite", level: 35, x: 1540, y: 950, members: [
      { id: "l16", key: "mill-wind-kite", level: 35, x: 1540, y: 950 },
    ] },
    { id: "s15", key: "mill-wind-kite", level: 35, x: 1860, y: 1350, members: [
      { id: "l17", key: "mill-wind-kite", level: 35, x: 1860, y: 1350 },
    ] },
    { id: "s16", key: "mill-wind-kite", level: 35, x: 2050, y: 930, members: [
      { id: "l18", key: "mill-wind-kite", level: 35, x: 1980, y: 930 },
      { id: "l19", key: "mill-wind-kite", level: 35, x: 2120, y: 930 },
    ] },
    { id: "s17", key: "mill-wind-kite", level: 35, x: 2160, y: 1150, members: [
      { id: "l20", key: "mill-wind-kite", level: 35, x: 2160, y: 1150 },
    ] },
    { id: "s18", key: "mill-wind-kite", level: 35, x: 2220, y: 770, members: [
      { id: "l21", key: "mill-wind-kite", level: 35, x: 2220, y: 770 },
    ] },
    { id: "s19", key: "mill-wind-kite", level: 35, x: 2430, y: 1150, members: [
      { id: "l22", key: "mill-wind-kite", level: 35, x: 2500, y: 1150 },
      { id: "l23", key: "mill-wind-kite", level: 35, x: 2360, y: 1150 },
    ] },
    { id: "s20", key: "mill-wind-kite", level: 35, x: 2520, y: 890, members: [
      { id: "l24", key: "mill-wind-kite", level: 35, x: 2520, y: 890 },
    ] },
    { id: "s21", key: "mill-wind-kite", level: 34, x: 2840, y: 1130, members: [
      { id: "l25", key: "mill-wind-kite", level: 34, x: 2840, y: 1130 },
    ] },
    { id: "s22", key: "mill-shale-gecko", level: 33, x: 3180, y: 1410, members: [
      { id: "l26", key: "mill-shale-gecko", level: 33, x: 3180, y: 1410 },
    ] },
    { id: "s23", key: "mill-shale-gecko", level: 33, x: 3260, y: 1130, members: [
      { id: "l27", key: "mill-shale-gecko", level: 33, x: 3260, y: 1130 },
    ] },
    { id: "s24", key: "mill-shale-gecko", level: 32, x: 5420, y: 770, members: [
      { id: "l28", key: "mill-shale-gecko", level: 32, x: 5420, y: 770 },
    ] },
    { id: "s25", key: "camp-coal-pot", level: 30, x: 5250, y: 950, members: [
      { id: "l29", key: "camp-coal-pot", level: 30, x: 5320, y: 950 },
      { id: "l30", key: "camp-coal-pot", level: 30, x: 5180, y: 950 },
    ] },
    { id: "s26", key: "camp-coal-pot", level: 30, x: 5460, y: 1190, members: [
      { id: "l31", key: "camp-coal-pot", level: 30, x: 5460, y: 1190 },
    ] },
    { id: "s27", key: "camp-red-bluff-bison", level: 30, x: 5660, y: 1010, members: [
      { id: "l32", key: "camp-red-bluff-bison", level: 30, x: 5660, y: 1010 },
    ] },
    { id: "s28", key: "camp-red-bluff-bison", level: 30, x: 5720, y: 790, members: [
      { id: "l33", key: "camp-red-bluff-bison", level: 30, x: 5720, y: 790 },
    ] },
    { id: "s29", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 850, members: [
      { id: "l34", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 850 },
    ] },
    { id: "s30", key: "camp-red-bluff-bison", level: 30, x: 6320, y: 890, members: [
      { id: "l35", key: "camp-red-bluff-bison", level: 30, x: 6320, y: 890 },
    ] },
    { id: "s31", key: "camp-red-bluff-bison", level: 30, x: 6400, y: 1330, members: [
      { id: "l36", key: "camp-red-bluff-bison", level: 30, x: 6400, y: 1330 },
    ] },
    { id: "s32", key: "camp-red-bluff-bison", level: 30, x: 6910, y: 1230, members: [
      { id: "l37", key: "camp-red-bluff-bison", level: 30, x: 6980, y: 1230 },
      { id: "l38", key: "camp-red-bluff-bison", level: 30, x: 6840, y: 1230 },
    ] },
    { id: "s33", key: "camp-red-bluff-bison", level: 30, x: 7000, y: 780, members: [
      { id: "l39", key: "camp-red-bluff-bison", level: 30, x: 7000, y: 850 },
      { id: "l40", key: "camp-red-bluff-bison", level: 30, x: 7000, y: 710 },
    ] },
    { id: "s34", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 890, members: [
      { id: "l41", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 890 },
    ] },
    { id: "s35", key: "mill-dew-lynx", level: 35, x: 730, y: 1470, members: [
      { id: "l42", key: "mill-dew-lynx", level: 35, x: 800, y: 1470 },
      { id: "l43", key: "mill-dew-lynx", level: 35, x: 660, y: 1470 },
    ] },
    { id: "s36", key: "mill-dew-lynx", level: 35, x: 920, y: 1720, members: [
      { id: "l44", key: "mill-dew-lynx", level: 35, x: 920, y: 1790 },
      { id: "l45", key: "mill-dew-lynx", level: 35, x: 920, y: 1650 },
    ] },
    { id: "s37", key: "mill-dew-lynx", level: 35, x: 1300, y: 1690, members: [
      { id: "l46", key: "mill-dew-lynx", level: 35, x: 1300, y: 1690 },
    ] },
    { id: "s38", key: "mill-wind-kite", level: 35, x: 1410, y: 1510, members: [
      { id: "l47", key: "mill-wind-kite", level: 35, x: 1480, y: 1510 },
      { id: "l48", key: "mill-wind-kite", level: 35, x: 1340, y: 1510 },
    ] },
    { id: "s39", key: "mill-dew-lynx", level: 35, x: 1410, y: 1990, members: [
      { id: "l49", key: "mill-dew-lynx", level: 35, x: 1340, y: 1990 },
      { id: "l50", key: "mill-dew-lynx", level: 35, x: 1480, y: 1990 },
    ] },
    { id: "s40", key: "mill-dew-lynx", level: 35, x: 1860, y: 2090, members: [
      { id: "l51", key: "mill-dew-lynx", level: 35, x: 1860, y: 2090 },
    ] },
    { id: "s41", key: "mill-shale-gecko", level: 33, x: 3100, y: 1750, members: [
      { id: "l52", key: "mill-shale-gecko", level: 33, x: 3100, y: 1750 },
    ] },
    { id: "s42", key: "mill-shale-gecko", level: 33, x: 3280, y: 1930, members: [
      { id: "l53", key: "mill-shale-gecko", level: 33, x: 3280, y: 1930 },
    ] },
    { id: "s43", key: "camp-coal-pot", level: 30, x: 5460, y: 2110, members: [
      { id: "l54", key: "camp-coal-pot", level: 30, x: 5460, y: 2110 },
    ] },
    { id: "s44", key: "camp-coal-pot", level: 30, x: 5540, y: 1500, members: [
      { id: "l55", key: "camp-coal-pot", level: 30, x: 5540, y: 1430 },
      { id: "l56", key: "camp-coal-pot", level: 30, x: 5540, y: 1570 },
    ] },
    { id: "s45", key: "camp-red-bluff-bison", level: 30, x: 5620, y: 1810, members: [
      { id: "l57", key: "camp-red-bluff-bison", level: 30, x: 5620, y: 1810 },
    ] },
    { id: "s46", key: "camp-red-bluff-bison", level: 30, x: 5840, y: 1890, members: [
      { id: "l58", key: "camp-red-bluff-bison", level: 30, x: 5840, y: 1890 },
    ] },
    { id: "s47", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 1550, members: [
      { id: "l59", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 1550 },
    ] },
    { id: "s48", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 1860, members: [
      { id: "l60", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 1930 },
      { id: "l61", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 1790 },
    ] },
    { id: "s49", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 1470, members: [
      { id: "l62", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 1470 },
    ] },
    { id: "s50", key: "camp-red-bluff-bison", level: 30, x: 6800, y: 1450, members: [
      { id: "l63", key: "camp-red-bluff-bison", level: 30, x: 6800, y: 1450 },
    ] },
    { id: "s51", key: "camp-red-bluff-bison", level: 30, x: 7020, y: 1610, members: [
      { id: "l64", key: "camp-red-bluff-bison", level: 30, x: 7020, y: 1610 },
    ] },
    { id: "s52", key: "camp-red-bluff-bison", level: 30, x: 7280, y: 1690, members: [
      { id: "l65", key: "camp-red-bluff-bison", level: 30, x: 7280, y: 1690 },
    ] },
    { id: "s53", key: "mill-dew-lynx", level: 35, x: 380, y: 2670, members: [
      { id: "l66", key: "mill-dew-lynx", level: 35, x: 380, y: 2670 },
    ] },
    { id: "s54", key: "mill-dew-lynx", level: 35, x: 990, y: 2170, members: [
      { id: "l67", key: "mill-dew-lynx", level: 35, x: 1060, y: 2170 },
      { id: "l68", key: "mill-dew-lynx", level: 35, x: 920, y: 2170 },
    ] },
    { id: "s55", key: "mill-dew-lynx", level: 35, x: 1580, y: 2170, members: [
      { id: "l69", key: "mill-dew-lynx", level: 35, x: 1580, y: 2170 },
    ] },
    { id: "s56", key: "mill-samara-scorpion", level: 34, x: 2080, y: 2550, members: [
      { id: "l70", key: "mill-samara-scorpion", level: 34, x: 2020, y: 2530 },
      { id: "l71", key: "mill-samara-scorpion", level: 34, x: 2140, y: 2570 },
    ] },
    { id: "s57", key: "mill-samara-scorpion", level: 34, x: 2240, y: 2290, members: [
      { id: "l72", key: "mill-samara-scorpion", level: 34, x: 2240, y: 2290 },
    ] },
    { id: "s58", key: "mill-samara-scorpion", level: 34, x: 2520, y: 2610, members: [
      { id: "l73", key: "mill-samara-scorpion", level: 34, x: 2520, y: 2610 },
    ] },
    { id: "s59", key: "mill-samara-scorpion", level: 34, x: 2540, y: 2310, members: [
      { id: "l74", key: "mill-samara-scorpion", level: 34, x: 2540, y: 2310 },
    ] },
    { id: "s60", key: "mill-samara-scorpion", level: 34, x: 2880, y: 2790, members: [
      { id: "l75", key: "mill-samara-scorpion", level: 34, x: 2880, y: 2790 },
    ] },
    { id: "s61", key: "mill-samara-scorpion", level: 34, x: 3060, y: 2490, members: [
      { id: "l76", key: "mill-samara-scorpion", level: 34, x: 3060, y: 2490 },
    ] },
    { id: "s62", key: "mill-shale-gecko", level: 33, x: 3180, y: 2170, members: [
      { id: "l77", key: "mill-shale-gecko", level: 33, x: 3180, y: 2170 },
    ] },
    { id: "s63", key: "mill-shale-gecko", level: 33, x: 3240, y: 2730, members: [
      { id: "l78", key: "mill-shale-gecko", level: 33, x: 3240, y: 2730 },
    ] },
    { id: "s64", key: "mill-shale-gecko", level: 33, x: 3580, y: 2790, members: [
      { id: "l79", key: "mill-shale-gecko", level: 33, x: 3580, y: 2790 },
    ] },
    { id: "s65", key: "camp-coal-pot", level: 30, x: 4320, y: 2790, members: [
      { id: "l80", key: "camp-coal-pot", level: 30, x: 4320, y: 2790 },
    ] },
    { id: "s66", key: "camp-coal-pot", level: 30, x: 5020, y: 2790, members: [
      { id: "l81", key: "camp-coal-pot", level: 30, x: 5020, y: 2790 },
    ] },
    { id: "s67", key: "camp-coal-pot", level: 30, x: 5620, y: 2310, members: [
      { id: "l82", key: "camp-coal-pot", level: 30, x: 5620, y: 2310 },
    ] },
    { id: "s68", key: "camp-coal-pot", level: 30, x: 5650, y: 2870, members: [
      { id: "l83", key: "camp-coal-pot", level: 30, x: 5620, y: 2930 },
      { id: "l84", key: "camp-coal-pot", level: 30, x: 5680, y: 2810 },
    ] },
    { id: "s69", key: "camp-coal-pot", level: 30, x: 5840, y: 2520, members: [
      { id: "l85", key: "camp-coal-pot", level: 30, x: 5840, y: 2590 },
      { id: "l86", key: "camp-coal-pot", level: 30, x: 5840, y: 2450 },
    ] },
    { id: "s70", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 2250, members: [
      { id: "l87", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 2250 },
    ] },
    { id: "s71", key: "camp-red-bluff-bison", level: 30, x: 6310, y: 2230, members: [
      { id: "l88", key: "camp-red-bluff-bison", level: 30, x: 6380, y: 2230 },
      { id: "l89", key: "camp-red-bluff-bison", level: 30, x: 6240, y: 2230 },
    ] },
    { id: "s72", key: "camp-red-bluff-bison", level: 31, x: 6320, y: 2670, members: [
      { id: "l90", key: "camp-red-bluff-bison", level: 31, x: 6320, y: 2670 },
    ] },
    { id: "s73", key: "camp-red-bluff-bison", level: 30, x: 6960, y: 2510, members: [
      { id: "l91", key: "camp-red-bluff-bison", level: 30, x: 6960, y: 2510 },
    ] },
    { id: "s74", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 2800, members: [
      { id: "l92", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 2870 },
      { id: "l93", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 2730 },
    ] },
    { id: "s75", key: "mill-dew-lynx", level: 35, x: 1500, y: 3470, members: [
      { id: "l94", key: "mill-dew-lynx", level: 35, x: 1500, y: 3470 },
    ] },
    { id: "s76", key: "mill-samara-scorpion", level: 34, x: 1880, y: 3450, members: [
      { id: "l95", key: "mill-samara-scorpion", level: 34, x: 1880, y: 3450 },
    ] },
    { id: "s77", key: "mill-samara-scorpion", level: 33, x: 2290, y: 3350, members: [
      { id: "l96", key: "mill-samara-scorpion", level: 33, x: 2360, y: 3350 },
      { id: "l97", key: "mill-samara-scorpion", level: 33, x: 2220, y: 3350 },
    ] },
    { id: "s78", key: "mill-samara-scorpion", level: 34, x: 2580, y: 2910, members: [
      { id: "l98", key: "mill-samara-scorpion", level: 34, x: 2580, y: 2910 },
    ] },
    { id: "s79", key: "mill-samara-scorpion", level: 33, x: 2620, y: 3200, members: [
      { id: "l99", key: "mill-samara-scorpion", level: 33, x: 2620, y: 3130 },
      { id: "l100", key: "mill-samara-scorpion", level: 33, x: 2620, y: 3270 },
    ] },
    { id: "s80", key: "mill-samara-scorpion", level: 33, x: 2660, y: 3410, members: [
      { id: "l101", key: "mill-samara-scorpion", level: 33, x: 2660, y: 3410 },
    ] },
    { id: "s81", key: "mill-samara-scorpion", level: 33, x: 2900, y: 3490, members: [
      { id: "l102", key: "mill-samara-scorpion", level: 33, x: 2900, y: 3490 },
    ] },
    { id: "s82", key: "mill-shale-gecko", level: 33, x: 3140, y: 3510, members: [
      { id: "l103", key: "mill-shale-gecko", level: 33, x: 3140, y: 3510 },
    ] },
    { id: "s83", key: "mill-samara-scorpion", level: 34, x: 3300, y: 3210, members: [
      { id: "l104", key: "mill-samara-scorpion", level: 34, x: 3300, y: 3210 },
    ] },
    { id: "s84", key: "mill-shale-gecko", level: 33, x: 3440, y: 3430, members: [
      { id: "l105", key: "mill-shale-gecko", level: 33, x: 3440, y: 3430 },
    ] },
    { id: "s85", key: "mill-shale-gecko", level: 33, x: 3570, y: 3050, members: [
      { id: "l106", key: "mill-shale-gecko", level: 33, x: 3500, y: 3050 },
      { id: "l107", key: "mill-shale-gecko", level: 33, x: 3640, y: 3050 },
    ] },
    { id: "s86", key: "mill-samara-scorpion", level: 34, x: 3620, y: 3590, members: [
      { id: "l108", key: "mill-samara-scorpion", level: 34, x: 3620, y: 3590 },
    ] },
    { id: "s87", key: "mill-shale-gecko", level: 33, x: 3700, y: 3330, members: [
      { id: "l109", key: "mill-shale-gecko", level: 33, x: 3700, y: 3330 },
    ] },
    { id: "s88", key: "mill-shale-gecko", level: 32, x: 3860, y: 3570, members: [
      { id: "l110", key: "mill-shale-gecko", level: 32, x: 3860, y: 3570 },
    ] },
    { id: "s89", key: "mill-shale-gecko", level: 33, x: 3900, y: 2910, members: [
      { id: "l111", key: "mill-shale-gecko", level: 33, x: 3900, y: 2910 },
    ] },
    { id: "s90", key: "mill-shale-gecko", level: 32, x: 4440, y: 3010, members: [
      { id: "l112", key: "mill-shale-gecko", level: 32, x: 4440, y: 3010 },
    ] },
    { id: "s91", key: "camp-coal-pot", level: 30, x: 4700, y: 2910, members: [
      { id: "l113", key: "camp-coal-pot", level: 30, x: 4700, y: 2910 },
    ] },
    { id: "s92", key: "camp-coal-pot", level: 30, x: 5000, y: 3220, members: [
      { id: "l114", key: "camp-coal-pot", level: 30, x: 5000, y: 3290 },
      { id: "l115", key: "camp-coal-pot", level: 30, x: 5000, y: 3150 },
    ] },
    { id: "s93", key: "camp-coal-pot", level: 30, x: 5240, y: 2990, members: [
      { id: "l116", key: "camp-coal-pot", level: 30, x: 5240, y: 2990 },
    ] },
    { id: "s94", key: "camp-coal-pot", level: 30, x: 5840, y: 3320, members: [
      { id: "l117", key: "camp-coal-pot", level: 30, x: 5840, y: 3390 },
      { id: "l118", key: "camp-coal-pot", level: 30, x: 5840, y: 3250 },
    ] },
    { id: "s95", key: "camp-coal-pot", level: 30, x: 6080, y: 3270, members: [
      { id: "l119", key: "camp-coal-pot", level: 30, x: 6080, y: 3270 },
    ] },
    { id: "s96", key: "camp-coal-pot", level: 30, x: 6300, y: 3370, members: [
      { id: "l120", key: "camp-coal-pot", level: 30, x: 6300, y: 3370 },
    ] },
    { id: "s97", key: "camp-red-bluff-bison", level: 31, x: 6440, y: 2990, members: [
      { id: "l121", key: "camp-red-bluff-bison", level: 31, x: 6440, y: 2990 },
    ] },
    { id: "s98", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 2980, members: [
      { id: "l122", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 3050 },
      { id: "l123", key: "camp-red-bluff-bison", level: 31, x: 6660, y: 2910 },
    ] },
    { id: "s99", key: "camp-red-bluff-bison", level: 30, x: 6880, y: 2930, members: [
      { id: "l124", key: "camp-red-bluff-bison", level: 30, x: 6880, y: 2930 },
    ] },
    { id: "s100", key: "camp-red-bluff-bison", level: 30, x: 7020, y: 3250, members: [
      { id: "l125", key: "camp-red-bluff-bison", level: 30, x: 7020, y: 3250 },
    ] },
    { id: "s101", key: "camp-red-bluff-bison", level: 30, x: 7100, y: 3510, members: [
      { id: "l126", key: "camp-red-bluff-bison", level: 30, x: 7100, y: 3510 },
    ] },
    { id: "s102", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 3290, members: [
      { id: "l127", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 3290 },
    ] },
    { id: "s103", key: "mill-dew-lynx", level: 35, x: 900, y: 3750, members: [
      { id: "l128", key: "mill-dew-lynx", level: 35, x: 900, y: 3750 },
    ] },
    { id: "s104", key: "mill-dew-lynx", level: 35, x: 1300, y: 3910, members: [
      { id: "l129", key: "mill-dew-lynx", level: 35, x: 1300, y: 3910 },
    ] },
    { id: "s105", key: "mill-dew-lynx", level: 35, x: 1340, y: 3670, members: [
      { id: "l130", key: "mill-dew-lynx", level: 35, x: 1340, y: 3670 },
    ] },
    { id: "s106", key: "mill-dew-lynx", level: 35, x: 1990, y: 3710, members: [
      { id: "l131", key: "mill-dew-lynx", level: 35, x: 1920, y: 3710 },
      { id: "l132", key: "mill-dew-lynx", level: 35, x: 2060, y: 3710 },
    ] },
    { id: "s107", key: "mill-dew-lynx", level: 35, x: 2080, y: 3930, members: [
      { id: "l133", key: "mill-dew-lynx", level: 35, x: 2080, y: 3930 },
    ] },
    { id: "s108", key: "mill-samara-scorpion", level: 33, x: 2400, y: 3650, members: [
      { id: "l134", key: "mill-samara-scorpion", level: 33, x: 2400, y: 3650 },
    ] },
    { id: "s109", key: "mill-samara-scorpion", level: 33, x: 2820, y: 3730, members: [
      { id: "l135", key: "mill-samara-scorpion", level: 33, x: 2820, y: 3730 },
    ] },
    { id: "s110", key: "mill-samara-scorpion", level: 33, x: 3100, y: 3810, members: [
      { id: "l136", key: "mill-samara-scorpion", level: 33, x: 3100, y: 3810 },
    ] },
    { id: "s111", key: "camp-coal-pot", level: 30, x: 4440, y: 3930, members: [
      { id: "l137", key: "camp-coal-pot", level: 30, x: 4440, y: 3930 },
    ] },
    { id: "s112", key: "camp-coal-pot", level: 30, x: 4540, y: 3670, members: [
      { id: "l138", key: "camp-coal-pot", level: 30, x: 4540, y: 3670 },
    ] },
    { id: "s113", key: "camp-coal-pot", level: 30, x: 5000, y: 3630, members: [
      { id: "l139", key: "camp-coal-pot", level: 30, x: 5000, y: 3630 },
    ] },
    { id: "s114", key: "camp-coal-pot", level: 30, x: 6440, y: 3650, members: [
      { id: "l140", key: "camp-coal-pot", level: 30, x: 6440, y: 3650 },
    ] },
    { id: "s115", key: "camp-coal-pot", level: 30, x: 6540, y: 3930, members: [
      { id: "l141", key: "camp-coal-pot", level: 30, x: 6540, y: 3930 },
    ] },
    { id: "s116", key: "camp-coal-pot", level: 30, x: 6810, y: 3870, members: [
      { id: "l142", key: "camp-coal-pot", level: 30, x: 6880, y: 3870 },
      { id: "l143", key: "camp-coal-pot", level: 30, x: 6740, y: 3870 },
    ] },
  ],
  // frostglass-basin-01: 167 ตัว (เดี่ยว 109 · คู่ 29) · รวมกับฝูง 133 = 300
  "frostglass-basin-01": [
    { id: "s1", key: "mill-dew-lynx", level: 36, x: 420, y: 330, members: [
      { id: "l1", key: "mill-dew-lynx", level: 36, x: 420, y: 330 },
    ] },
    { id: "s2", key: "mill-dew-lynx", level: 36, x: 660, y: 670, members: [
      { id: "l2", key: "mill-dew-lynx", level: 36, x: 660, y: 670 },
    ] },
    { id: "s3", key: "grove-amber-cleft", level: 37, x: 1920, y: 390, members: [
      { id: "l3", key: "grove-amber-cleft", level: 37, x: 1920, y: 390 },
    ] },
    { id: "s4", key: "grove-amber-cleft", level: 37, x: 2160, y: 370, members: [
      { id: "l4", key: "grove-amber-cleft", level: 37, x: 2160, y: 370 },
    ] },
    { id: "s5", key: "grove-amber-cleft", level: 37, x: 2180, y: 650, members: [
      { id: "l5", key: "grove-amber-cleft", level: 37, x: 2180, y: 650 },
    ] },
    { id: "s6", key: "grove-amber-cleft", level: 37, x: 2620, y: 490, members: [
      { id: "l6", key: "grove-amber-cleft", level: 37, x: 2620, y: 490 },
    ] },
    { id: "s7", key: "grove-amber-cleft", level: 37, x: 3180, y: 410, members: [
      { id: "l7", key: "grove-amber-cleft", level: 37, x: 3180, y: 410 },
    ] },
    { id: "s8", key: "grove-amber-cleft", level: 37, x: 3440, y: 590, members: [
      { id: "l8", key: "grove-amber-cleft", level: 37, x: 3440, y: 590 },
    ] },
    { id: "s9", key: "grove-amber-cleft", level: 37, x: 3540, y: 330, members: [
      { id: "l9", key: "grove-amber-cleft", level: 37, x: 3540, y: 330 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 40, x: 4560, y: 350, members: [
      { id: "l10", key: "grove-birch-whistler", level: 40, x: 4560, y: 350 },
    ] },
    { id: "s11", key: "grove-birch-whistler", level: 40, x: 5550, y: 590, members: [
      { id: "l11", key: "grove-birch-whistler", level: 40, x: 5620, y: 590 },
      { id: "l12", key: "grove-birch-whistler", level: 40, x: 5480, y: 590 },
    ] },
    { id: "s12", key: "grove-birch-whistler", level: 40, x: 6000, y: 570, members: [
      { id: "l13", key: "grove-birch-whistler", level: 40, x: 6000, y: 570 },
    ] },
    { id: "s13", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550, members: [
      { id: "l14", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550 },
    ] },
    { id: "s14", key: "mill-dew-lynx", level: 36, x: 380, y: 780, members: [
      { id: "l15", key: "mill-dew-lynx", level: 36, x: 380, y: 850 },
      { id: "l16", key: "mill-dew-lynx", level: 36, x: 380, y: 710 },
    ] },
    { id: "s15", key: "mill-dew-lynx", level: 36, x: 800, y: 1390, members: [
      { id: "l17", key: "mill-dew-lynx", level: 36, x: 800, y: 1390 },
    ] },
    { id: "s16", key: "mill-dew-lynx", level: 36, x: 920, y: 1030, members: [
      { id: "l18", key: "mill-dew-lynx", level: 36, x: 920, y: 1030 },
    ] },
    { id: "s17", key: "mill-dew-lynx", level: 36, x: 1140, y: 850, members: [
      { id: "l19", key: "mill-dew-lynx", level: 36, x: 1140, y: 850 },
    ] },
    { id: "s18", key: "grove-amber-cleft", level: 37, x: 1680, y: 1350, members: [
      { id: "l20", key: "grove-amber-cleft", level: 37, x: 1680, y: 1350 },
    ] },
    { id: "s19", key: "grove-amber-cleft", level: 37, x: 1740, y: 1010, members: [
      { id: "l21", key: "grove-amber-cleft", level: 37, x: 1740, y: 1010 },
    ] },
    { id: "s20", key: "grove-amber-cleft", level: 37, x: 1750, y: 750, members: [
      { id: "l22", key: "grove-amber-cleft", level: 37, x: 1820, y: 750 },
      { id: "l23", key: "grove-amber-cleft", level: 37, x: 1680, y: 750 },
    ] },
    { id: "s21", key: "grove-amber-cleft", level: 37, x: 2540, y: 910, members: [
      { id: "l24", key: "grove-amber-cleft", level: 37, x: 2540, y: 910 },
    ] },
    { id: "s22", key: "grove-amber-cleft", level: 37, x: 2620, y: 1350, members: [
      { id: "l25", key: "grove-amber-cleft", level: 37, x: 2620, y: 1350 },
    ] },
    { id: "s23", key: "grove-amber-cleft", level: 38, x: 3220, y: 1150, members: [
      { id: "l26", key: "grove-amber-cleft", level: 38, x: 3220, y: 1150 },
    ] },
    { id: "s24", key: "grove-amber-cleft", level: 38, x: 3500, y: 850, members: [
      { id: "l27", key: "grove-amber-cleft", level: 38, x: 3500, y: 850 },
    ] },
    { id: "s25", key: "grove-amber-cleft", level: 38, x: 3580, y: 1110, members: [
      { id: "l28", key: "grove-amber-cleft", level: 38, x: 3580, y: 1110 },
    ] },
    { id: "s26", key: "grove-birch-whistler", level: 40, x: 3880, y: 950, members: [
      { id: "l29", key: "grove-birch-whistler", level: 40, x: 3880, y: 950 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 40, x: 4040, y: 1270, members: [
      { id: "l30", key: "grove-birch-whistler", level: 40, x: 4040, y: 1270 },
    ] },
    { id: "s28", key: "grove-birch-whistler", level: 40, x: 4360, y: 1090, members: [
      { id: "l31", key: "grove-birch-whistler", level: 40, x: 4360, y: 1090 },
    ] },
    { id: "s29", key: "grove-birch-whistler", level: 40, x: 4380, y: 1370, members: [
      { id: "l32", key: "grove-birch-whistler", level: 40, x: 4380, y: 1370 },
    ] },
    { id: "s30", key: "grove-birch-whistler", level: 40, x: 4460, y: 750, members: [
      { id: "l33", key: "grove-birch-whistler", level: 40, x: 4460, y: 750 },
    ] },
    { id: "s31", key: "grove-birch-whistler", level: 40, x: 4600, y: 990, members: [
      { id: "l34", key: "grove-birch-whistler", level: 40, x: 4600, y: 990 },
    ] },
    { id: "s32", key: "grove-birch-whistler", level: 40, x: 4680, y: 1280, members: [
      { id: "l35", key: "grove-birch-whistler", level: 40, x: 4680, y: 1350 },
      { id: "l36", key: "grove-birch-whistler", level: 40, x: 4680, y: 1210 },
    ] },
    { id: "s33", key: "grove-birch-whistler", level: 40, x: 4840, y: 950, members: [
      { id: "l37", key: "grove-birch-whistler", level: 40, x: 4840, y: 950 },
    ] },
    { id: "s34", key: "grove-birch-whistler", level: 40, x: 5020, y: 750, members: [
      { id: "l38", key: "grove-birch-whistler", level: 40, x: 5020, y: 750 },
    ] },
    { id: "s35", key: "grove-birch-whistler", level: 40, x: 5240, y: 890, members: [
      { id: "l39", key: "grove-birch-whistler", level: 40, x: 5240, y: 890 },
    ] },
    { id: "s36", key: "grove-birch-whistler", level: 40, x: 5510, y: 910, members: [
      { id: "l40", key: "grove-birch-whistler", level: 40, x: 5580, y: 910 },
      { id: "l41", key: "grove-birch-whistler", level: 40, x: 5440, y: 910 },
    ] },
    { id: "s37", key: "grove-birch-whistler", level: 40, x: 5780, y: 790, members: [
      { id: "l42", key: "grove-birch-whistler", level: 40, x: 5780, y: 790 },
    ] },
    { id: "s38", key: "grove-heartroot-wraith", level: 41, x: 6340, y: 1270, members: [
      { id: "l43", key: "grove-heartroot-wraith", level: 41, x: 6340, y: 1270 },
    ] },
    { id: "s39", key: "grove-heartroot-wraith", level: 41, x: 6600, y: 1290, members: [
      { id: "l44", key: "grove-heartroot-wraith", level: 41, x: 6600, y: 1290 },
    ] },
    { id: "s40", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1050, members: [
      { id: "l45", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1050 },
    ] },
    { id: "s41", key: "grove-heartroot-wraith", level: 41, x: 7140, y: 1020, members: [
      { id: "l46", key: "grove-heartroot-wraith", level: 41, x: 7140, y: 950 },
      { id: "l47", key: "grove-heartroot-wraith", level: 41, x: 7140, y: 1090 },
    ] },
    { id: "s42", key: "grove-heartroot-wraith", level: 41, x: 7420, y: 1150, members: [
      { id: "l48", key: "grove-heartroot-wraith", level: 41, x: 7420, y: 1150 },
    ] },
    { id: "s43", key: "mill-dew-lynx", level: 36, x: 780, y: 1630, members: [
      { id: "l49", key: "mill-dew-lynx", level: 36, x: 780, y: 1630 },
    ] },
    { id: "s44", key: "mill-dew-lynx", level: 36, x: 1010, y: 1870, members: [
      { id: "l50", key: "mill-dew-lynx", level: 36, x: 1080, y: 1870 },
      { id: "l51", key: "mill-dew-lynx", level: 36, x: 940, y: 1870 },
    ] },
    { id: "s45", key: "mill-dew-lynx", level: 36, x: 1100, y: 1530, members: [
      { id: "l52", key: "mill-dew-lynx", level: 36, x: 1100, y: 1530 },
    ] },
    { id: "s46", key: "mill-dew-lynx", level: 36, x: 1290, y: 1990, members: [
      { id: "l53", key: "mill-dew-lynx", level: 36, x: 1360, y: 1990 },
      { id: "l54", key: "mill-dew-lynx", level: 36, x: 1220, y: 1990 },
    ] },
    { id: "s47", key: "mill-dew-lynx", level: 36, x: 1360, y: 1650, members: [
      { id: "l55", key: "mill-dew-lynx", level: 36, x: 1360, y: 1650 },
    ] },
    { id: "s48", key: "mill-dew-lynx", level: 36, x: 1640, y: 1990, members: [
      { id: "l56", key: "mill-dew-lynx", level: 36, x: 1640, y: 1990 },
    ] },
    { id: "s49", key: "grove-amber-cleft", level: 37, x: 1970, y: 2090, members: [
      { id: "l57", key: "grove-amber-cleft", level: 37, x: 2040, y: 2090 },
      { id: "l58", key: "grove-amber-cleft", level: 37, x: 1900, y: 2090 },
    ] },
    { id: "s50", key: "grove-amber-cleft", level: 37, x: 2220, y: 1940, members: [
      { id: "l59", key: "grove-amber-cleft", level: 37, x: 2220, y: 1870 },
      { id: "l60", key: "grove-amber-cleft", level: 37, x: 2220, y: 2010 },
    ] },
    { id: "s51", key: "grove-amber-cleft", level: 37, x: 2820, y: 1580, members: [
      { id: "l61", key: "grove-amber-cleft", level: 37, x: 2820, y: 1650 },
      { id: "l62", key: "grove-amber-cleft", level: 37, x: 2820, y: 1510 },
    ] },
    { id: "s52", key: "grove-amber-cleft", level: 37, x: 2880, y: 1900, members: [
      { id: "l63", key: "grove-amber-cleft", level: 37, x: 2880, y: 1970 },
      { id: "l64", key: "grove-amber-cleft", level: 37, x: 2880, y: 1830 },
    ] },
    { id: "s53", key: "grove-amber-cleft", level: 38, x: 3280, y: 1550, members: [
      { id: "l65", key: "grove-amber-cleft", level: 38, x: 3280, y: 1550 },
    ] },
    { id: "s54", key: "grove-timber-sawyer", level: 38, x: 3600, y: 2090, members: [
      { id: "l66", key: "grove-timber-sawyer", level: 38, x: 3600, y: 2090 },
    ] },
    { id: "s55", key: "grove-amber-cleft", level: 38, x: 3860, y: 1830, members: [
      { id: "l67", key: "grove-amber-cleft", level: 38, x: 3860, y: 1830 },
    ] },
    { id: "s56", key: "grove-amber-cleft", level: 38, x: 4440, y: 2290, members: [
      { id: "l68", key: "grove-amber-cleft", level: 38, x: 4440, y: 2290 },
    ] },
    { id: "s57", key: "grove-timber-sawyer", level: 39, x: 4560, y: 2110, members: [
      { id: "l69", key: "grove-timber-sawyer", level: 39, x: 4560, y: 2110 },
    ] },
    { id: "s58", key: "grove-birch-whistler", level: 39, x: 4640, y: 1790, members: [
      { id: "l70", key: "grove-birch-whistler", level: 39, x: 4640, y: 1790 },
    ] },
    { id: "s59", key: "grove-goldfish-bell", level: 38, x: 4900, y: 2150, members: [
      { id: "l71", key: "grove-goldfish-bell", level: 38, x: 4900, y: 2150 },
    ] },
    { id: "s60", key: "grove-goldfish-bell", level: 38, x: 5340, y: 2150, members: [
      { id: "l72", key: "grove-goldfish-bell", level: 38, x: 5340, y: 2150 },
    ] },
    { id: "s61", key: "grove-heartroot-wraith", level: 41, x: 6260, y: 1990, members: [
      { id: "l73", key: "grove-heartroot-wraith", level: 41, x: 6260, y: 1990 },
    ] },
    { id: "s62", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 1990, members: [
      { id: "l74", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 1990 },
    ] },
    { id: "s63", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1830, members: [
      { id: "l75", key: "grove-heartroot-wraith", level: 41, x: 6860, y: 1830 },
    ] },
    { id: "s64", key: "grove-heartroot-wraith", level: 41, x: 6880, y: 2150, members: [
      { id: "l76", key: "grove-heartroot-wraith", level: 41, x: 6880, y: 2150 },
    ] },
    { id: "s65", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 2090, members: [
      { id: "l77", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 2090 },
    ] },
    { id: "s66", key: "grove-heartroot-wraith", level: 41, x: 7400, y: 1530, members: [
      { id: "l78", key: "grove-heartroot-wraith", level: 41, x: 7400, y: 1530 },
    ] },
    { id: "s67", key: "mill-dew-lynx", level: 36, x: 1240, y: 2380, members: [
      { id: "l79", key: "mill-dew-lynx", level: 36, x: 1240, y: 2450 },
      { id: "l80", key: "mill-dew-lynx", level: 36, x: 1240, y: 2310 },
    ] },
    { id: "s68", key: "mill-dew-lynx", level: 36, x: 1460, y: 2630, members: [
      { id: "l81", key: "mill-dew-lynx", level: 36, x: 1460, y: 2630 },
    ] },
    { id: "s69", key: "mill-dew-lynx", level: 36, x: 1730, y: 2390, members: [
      { id: "l82", key: "mill-dew-lynx", level: 36, x: 1800, y: 2390 },
      { id: "l83", key: "mill-dew-lynx", level: 36, x: 1660, y: 2390 },
    ] },
    { id: "s70", key: "mill-dew-lynx", level: 36, x: 1740, y: 2770, members: [
      { id: "l84", key: "mill-dew-lynx", level: 36, x: 1740, y: 2770 },
    ] },
    { id: "s71", key: "mill-dew-lynx", level: 36, x: 1980, y: 2570, members: [
      { id: "l85", key: "mill-dew-lynx", level: 36, x: 1980, y: 2570 },
    ] },
    { id: "s72", key: "grove-timber-sawyer", level: 38, x: 2210, y: 2790, members: [
      { id: "l86", key: "grove-timber-sawyer", level: 38, x: 2280, y: 2790 },
      { id: "l87", key: "grove-timber-sawyer", level: 38, x: 2140, y: 2790 },
    ] },
    { id: "s73", key: "grove-timber-sawyer", level: 38, x: 2280, y: 2450, members: [
      { id: "l88", key: "grove-timber-sawyer", level: 38, x: 2280, y: 2450 },
    ] },
    { id: "s74", key: "grove-timber-sawyer", level: 38, x: 2600, y: 2650, members: [
      { id: "l89", key: "grove-timber-sawyer", level: 38, x: 2600, y: 2650 },
    ] },
    { id: "s75", key: "grove-amber-cleft", level: 37, x: 2730, y: 2450, members: [
      { id: "l90", key: "grove-amber-cleft", level: 37, x: 2800, y: 2450 },
      { id: "l91", key: "grove-amber-cleft", level: 37, x: 2660, y: 2450 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 38, x: 3060, y: 2240, members: [
      { id: "l92", key: "grove-timber-sawyer", level: 38, x: 3000, y: 2210 },
      { id: "l93", key: "grove-timber-sawyer", level: 38, x: 3120, y: 2270 },
    ] },
    { id: "s77", key: "grove-timber-sawyer", level: 38, x: 3080, y: 2470, members: [
      { id: "l94", key: "grove-timber-sawyer", level: 38, x: 3080, y: 2470 },
    ] },
    { id: "s78", key: "grove-goldfish-bell", level: 37, x: 3320, y: 2380, members: [
      { id: "l95", key: "grove-goldfish-bell", level: 37, x: 3380, y: 2350 },
      { id: "l96", key: "grove-goldfish-bell", level: 37, x: 3260, y: 2410 },
    ] },
    { id: "s79", key: "grove-goldfish-bell", level: 37, x: 3520, y: 2830, members: [
      { id: "l97", key: "grove-goldfish-bell", level: 37, x: 3520, y: 2830 },
    ] },
    { id: "s80", key: "grove-timber-sawyer", level: 38, x: 3840, y: 2860, members: [
      { id: "l98", key: "grove-timber-sawyer", level: 38, x: 3840, y: 2790 },
      { id: "l99", key: "grove-timber-sawyer", level: 38, x: 3840, y: 2930 },
    ] },
    { id: "s81", key: "grove-timber-sawyer", level: 38, x: 3880, y: 2220, members: [
      { id: "l100", key: "grove-timber-sawyer", level: 38, x: 3840, y: 2170 },
      { id: "l101", key: "grove-timber-sawyer", level: 38, x: 3920, y: 2270 },
    ] },
    { id: "s82", key: "grove-goldfish-bell", level: 37, x: 4100, y: 2830, members: [
      { id: "l102", key: "grove-goldfish-bell", level: 37, x: 4100, y: 2830 },
    ] },
    { id: "s83", key: "grove-goldfish-bell", level: 38, x: 4360, y: 2510, members: [
      { id: "l103", key: "grove-goldfish-bell", level: 38, x: 4360, y: 2510 },
    ] },
    { id: "s84", key: "grove-goldfish-bell", level: 38, x: 4420, y: 2850, members: [
      { id: "l104", key: "grove-goldfish-bell", level: 38, x: 4420, y: 2850 },
    ] },
    { id: "s85", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2590, members: [
      { id: "l105", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2590 },
    ] },
    { id: "s86", key: "grove-goldfish-bell", level: 38, x: 4980, y: 2470, members: [
      { id: "l106", key: "grove-goldfish-bell", level: 38, x: 4980, y: 2470 },
    ] },
    { id: "s87", key: "grove-birch-whistler", level: 40, x: 5240, y: 2390, members: [
      { id: "l107", key: "grove-birch-whistler", level: 40, x: 5240, y: 2390 },
    ] },
    { id: "s88", key: "grove-goldfish-bell", level: 38, x: 5560, y: 2410, members: [
      { id: "l108", key: "grove-goldfish-bell", level: 38, x: 5560, y: 2410 },
    ] },
    { id: "s89", key: "grove-birch-whistler", level: 40, x: 5820, y: 2190, members: [
      { id: "l109", key: "grove-birch-whistler", level: 40, x: 5820, y: 2190 },
    ] },
    { id: "s90", key: "grove-heartroot-wraith", level: 41, x: 6320, y: 2470, members: [
      { id: "l110", key: "grove-heartroot-wraith", level: 41, x: 6320, y: 2470 },
    ] },
    { id: "s91", key: "grove-heartroot-wraith", level: 41, x: 6640, y: 2580, members: [
      { id: "l111", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 2550 },
      { id: "l112", key: "grove-heartroot-wraith", level: 41, x: 6700, y: 2610 },
    ] },
    { id: "s92", key: "grove-heartroot-wraith", level: 41, x: 6840, y: 2590, members: [
      { id: "l113", key: "grove-heartroot-wraith", level: 41, x: 6840, y: 2590 },
    ] },
    { id: "s93", key: "grove-heartroot-wraith", level: 41, x: 7230, y: 2810, members: [
      { id: "l114", key: "grove-heartroot-wraith", level: 41, x: 7160, y: 2810 },
      { id: "l115", key: "grove-heartroot-wraith", level: 41, x: 7300, y: 2810 },
    ] },
    { id: "s94", key: "mill-dew-lynx", level: 36, x: 600, y: 2900, members: [
      { id: "l116", key: "mill-dew-lynx", level: 36, x: 600, y: 2830 },
      { id: "l117", key: "mill-dew-lynx", level: 36, x: 600, y: 2970 },
    ] },
    { id: "s95", key: "mill-dew-lynx", level: 36, x: 920, y: 3380, members: [
      { id: "l118", key: "mill-dew-lynx", level: 36, x: 960, y: 3330 },
      { id: "l119", key: "mill-dew-lynx", level: 36, x: 880, y: 3430 },
    ] },
    { id: "s96", key: "mill-dew-lynx", level: 36, x: 1200, y: 3310, members: [
      { id: "l120", key: "mill-dew-lynx", level: 36, x: 1200, y: 3310 },
    ] },
    { id: "s97", key: "mill-dew-lynx", level: 36, x: 1460, y: 2880, members: [
      { id: "l121", key: "mill-dew-lynx", level: 36, x: 1460, y: 2950 },
      { id: "l122", key: "mill-dew-lynx", level: 36, x: 1460, y: 2810 },
    ] },
    { id: "s98", key: "mill-dew-lynx", level: 36, x: 1520, y: 3290, members: [
      { id: "l123", key: "mill-dew-lynx", level: 36, x: 1520, y: 3290 },
    ] },
    { id: "s99", key: "mill-dew-lynx", level: 36, x: 1540, y: 3550, members: [
      { id: "l124", key: "mill-dew-lynx", level: 36, x: 1540, y: 3550 },
    ] },
    { id: "s100", key: "mill-dew-lynx", level: 36, x: 1740, y: 3110, members: [
      { id: "l125", key: "mill-dew-lynx", level: 36, x: 1740, y: 3110 },
    ] },
    { id: "s101", key: "grove-timber-sawyer", level: 38, x: 2080, y: 3590, members: [
      { id: "l126", key: "grove-timber-sawyer", level: 38, x: 2080, y: 3590 },
    ] },
    { id: "s102", key: "grove-timber-sawyer", level: 38, x: 2280, y: 3350, members: [
      { id: "l127", key: "grove-timber-sawyer", level: 38, x: 2280, y: 3350 },
    ] },
    { id: "s103", key: "grove-timber-sawyer", level: 38, x: 2360, y: 3090, members: [
      { id: "l128", key: "grove-timber-sawyer", level: 38, x: 2360, y: 3090 },
    ] },
    { id: "s104", key: "grove-timber-sawyer", level: 38, x: 2840, y: 3150, members: [
      { id: "l129", key: "grove-timber-sawyer", level: 38, x: 2840, y: 3150 },
    ] },
    { id: "s105", key: "grove-timber-sawyer", level: 38, x: 2980, y: 3450, members: [
      { id: "l130", key: "grove-timber-sawyer", level: 38, x: 2980, y: 3450 },
    ] },
    { id: "s106", key: "grove-timber-sawyer", level: 38, x: 3060, y: 3230, members: [
      { id: "l131", key: "grove-timber-sawyer", level: 38, x: 3060, y: 3230 },
    ] },
    { id: "s107", key: "grove-timber-sawyer", level: 38, x: 3320, y: 3210, members: [
      { id: "l132", key: "grove-timber-sawyer", level: 38, x: 3320, y: 3210 },
    ] },
    { id: "s108", key: "grove-goldfish-bell", level: 37, x: 3760, y: 3550, members: [
      { id: "l133", key: "grove-goldfish-bell", level: 37, x: 3760, y: 3550 },
    ] },
    { id: "s109", key: "grove-timber-sawyer", level: 39, x: 3960, y: 3030, members: [
      { id: "l134", key: "grove-timber-sawyer", level: 39, x: 3960, y: 3030 },
    ] },
    { id: "s110", key: "grove-timber-sawyer", level: 39, x: 4020, y: 3430, members: [
      { id: "l135", key: "grove-timber-sawyer", level: 39, x: 4020, y: 3430 },
    ] },
    { id: "s111", key: "grove-goldfish-bell", level: 38, x: 4600, y: 3430, members: [
      { id: "l136", key: "grove-goldfish-bell", level: 38, x: 4600, y: 3430 },
    ] },
    { id: "s112", key: "grove-goldfish-bell", level: 38, x: 4820, y: 3270, members: [
      { id: "l137", key: "grove-goldfish-bell", level: 38, x: 4820, y: 3270 },
    ] },
    { id: "s113", key: "grove-goldfish-bell", level: 38, x: 5000, y: 3490, members: [
      { id: "l138", key: "grove-goldfish-bell", level: 38, x: 5000, y: 3490 },
    ] },
    { id: "s114", key: "grove-goldfish-bell", level: 38, x: 5340, y: 3110, members: [
      { id: "l139", key: "grove-goldfish-bell", level: 38, x: 5340, y: 3110 },
    ] },
    { id: "s115", key: "grove-goldfish-bell", level: 38, x: 5360, y: 3530, members: [
      { id: "l140", key: "grove-goldfish-bell", level: 38, x: 5360, y: 3530 },
    ] },
    { id: "s116", key: "grove-goldfish-bell", level: 38, x: 5660, y: 3350, members: [
      { id: "l141", key: "grove-goldfish-bell", level: 38, x: 5660, y: 3350 },
    ] },
    { id: "s117", key: "grove-goldfish-bell", level: 38, x: 5760, y: 3570, members: [
      { id: "l142", key: "grove-goldfish-bell", level: 38, x: 5760, y: 3570 },
    ] },
    { id: "s118", key: "grove-goldfish-bell", level: 38, x: 6330, y: 3570, members: [
      { id: "l143", key: "grove-goldfish-bell", level: 38, x: 6260, y: 3570 },
      { id: "l144", key: "grove-goldfish-bell", level: 38, x: 6400, y: 3570 },
    ] },
    { id: "s119", key: "grove-goldfish-bell", level: 38, x: 6540, y: 3480, members: [
      { id: "l145", key: "grove-goldfish-bell", level: 38, x: 6540, y: 3550 },
      { id: "l146", key: "grove-goldfish-bell", level: 38, x: 6540, y: 3410 },
    ] },
    { id: "s120", key: "grove-heartroot-wraith", level: 41, x: 6720, y: 2970, members: [
      { id: "l147", key: "grove-heartroot-wraith", level: 41, x: 6720, y: 2970 },
    ] },
    { id: "s121", key: "grove-goldfish-bell", level: 38, x: 6900, y: 3570, members: [
      { id: "l148", key: "grove-goldfish-bell", level: 38, x: 6900, y: 3570 },
    ] },
    { id: "s122", key: "grove-heartroot-wraith", level: 41, x: 6980, y: 3050, members: [
      { id: "l149", key: "grove-heartroot-wraith", level: 41, x: 6980, y: 3050 },
    ] },
    { id: "s123", key: "grove-heartroot-wraith", level: 41, x: 7260, y: 3530, members: [
      { id: "l150", key: "grove-heartroot-wraith", level: 41, x: 7260, y: 3530 },
    ] },
    { id: "s124", key: "grove-heartroot-wraith", level: 41, x: 7300, y: 3230, members: [
      { id: "l151", key: "grove-heartroot-wraith", level: 41, x: 7300, y: 3230 },
    ] },
    { id: "s125", key: "grove-heartroot-wraith", level: 41, x: 7380, y: 2930, members: [
      { id: "l152", key: "grove-heartroot-wraith", level: 41, x: 7380, y: 2930 },
    ] },
    { id: "s126", key: "mill-dew-lynx", level: 36, x: 780, y: 4030, members: [
      { id: "l153", key: "mill-dew-lynx", level: 36, x: 780, y: 4030 },
    ] },
    { id: "s127", key: "mill-dew-lynx", level: 36, x: 1230, y: 4010, members: [
      { id: "l154", key: "mill-dew-lynx", level: 36, x: 1300, y: 4010 },
      { id: "l155", key: "mill-dew-lynx", level: 36, x: 1160, y: 4010 },
    ] },
    { id: "s128", key: "grove-timber-sawyer", level: 38, x: 2360, y: 3930, members: [
      { id: "l156", key: "grove-timber-sawyer", level: 38, x: 2360, y: 3930 },
    ] },
    { id: "s129", key: "grove-timber-sawyer", level: 38, x: 3120, y: 3730, members: [
      { id: "l157", key: "grove-timber-sawyer", level: 38, x: 3120, y: 3730 },
    ] },
    { id: "s130", key: "grove-timber-sawyer", level: 39, x: 3780, y: 4010, members: [
      { id: "l158", key: "grove-timber-sawyer", level: 39, x: 3780, y: 4010 },
    ] },
    { id: "s131", key: "grove-timber-sawyer", level: 39, x: 3960, y: 3790, members: [
      { id: "l159", key: "grove-timber-sawyer", level: 39, x: 3960, y: 3790 },
    ] },
    { id: "s132", key: "grove-timber-sawyer", level: 39, x: 4200, y: 3730, members: [
      { id: "l160", key: "grove-timber-sawyer", level: 39, x: 4200, y: 3730 },
    ] },
    { id: "s133", key: "grove-timber-sawyer", level: 39, x: 4200, y: 4030, members: [
      { id: "l161", key: "grove-timber-sawyer", level: 39, x: 4200, y: 4030 },
    ] },
    { id: "s134", key: "grove-timber-sawyer", level: 39, x: 4420, y: 3630, members: [
      { id: "l162", key: "grove-timber-sawyer", level: 39, x: 4420, y: 3630 },
    ] },
    { id: "s135", key: "grove-goldfish-bell", level: 38, x: 4660, y: 4010, members: [
      { id: "l163", key: "grove-goldfish-bell", level: 38, x: 4660, y: 4010 },
    ] },
    { id: "s136", key: "grove-goldfish-bell", level: 38, x: 5100, y: 3710, members: [
      { id: "l164", key: "grove-goldfish-bell", level: 38, x: 5100, y: 3710 },
    ] },
    { id: "s137", key: "grove-goldfish-bell", level: 38, x: 6020, y: 3650, members: [
      { id: "l165", key: "grove-goldfish-bell", level: 38, x: 6020, y: 3650 },
    ] },
    { id: "s138", key: "grove-heartroot-wraith", level: 41, x: 7250, y: 3960, members: [
      { id: "l166", key: "grove-heartroot-wraith", level: 41, x: 7300, y: 3970 },
      { id: "l167", key: "grove-heartroot-wraith", level: 41, x: 7200, y: 3950 },
    ] },
  ],
  // ironwhorl-quarry-01: 159 ตัว (เดี่ยว 99 · คู่ 30) · รวมกับฝูง 131 = 290
  "ironwhorl-quarry-01": [
    { id: "s1", key: "mill-shale-gecko", level: 32, x: 380, y: 630, members: [
      { id: "l1", key: "mill-shale-gecko", level: 32, x: 380, y: 630 },
    ] },
    { id: "s2", key: "mill-shale-gecko", level: 32, x: 1880, y: 610, members: [
      { id: "l2", key: "mill-shale-gecko", level: 32, x: 1880, y: 610 },
    ] },
    { id: "s3", key: "mill-shale-gecko", level: 32, x: 1580, y: 350, members: [
      { id: "l3", key: "mill-shale-gecko", level: 32, x: 1580, y: 350 },
    ] },
    { id: "s4", key: "mill-flour-mimic", level: 33, x: 1820, y: 410, members: [
      { id: "l4", key: "mill-flour-mimic", level: 33, x: 1820, y: 410 },
    ] },
    { id: "s5", key: "mill-flour-mimic", level: 33, x: 2060, y: 350, members: [
      { id: "l5", key: "mill-flour-mimic", level: 33, x: 2060, y: 350 },
    ] },
    { id: "s6", key: "mill-flour-mimic", level: 33, x: 2060, y: 690, members: [
      { id: "l6", key: "mill-flour-mimic", level: 33, x: 2060, y: 690 },
    ] },
    { id: "s7", key: "mill-flour-mimic", level: 33, x: 2300, y: 610, members: [
      { id: "l7", key: "mill-flour-mimic", level: 33, x: 2300, y: 610 },
    ] },
    { id: "s8", key: "mill-flour-mimic", level: 32, x: 3000, y: 650, members: [
      { id: "l8", key: "mill-flour-mimic", level: 32, x: 3000, y: 650 },
    ] },
    { id: "s9", key: "mill-flour-mimic", level: 32, x: 3080, y: 330, members: [
      { id: "l9", key: "mill-flour-mimic", level: 32, x: 3080, y: 330 },
    ] },
    { id: "s10", key: "mill-flour-mimic", level: 32, x: 3340, y: 650, members: [
      { id: "l10", key: "mill-flour-mimic", level: 32, x: 3340, y: 650 },
    ] },
    { id: "s11", key: "mill-flour-mimic", level: 32, x: 3380, y: 350, members: [
      { id: "l11", key: "mill-flour-mimic", level: 32, x: 3380, y: 350 },
    ] },
    { id: "s12", key: "mill-mill-fist", level: 36, x: 5020, y: 330, members: [
      { id: "l12", key: "mill-mill-fist", level: 36, x: 5020, y: 330 },
    ] },
    { id: "s13", key: "mill-mill-fist", level: 36, x: 5620, y: 330, members: [
      { id: "l13", key: "mill-mill-fist", level: 36, x: 5620, y: 330 },
    ] },
    { id: "s14", key: "mill-mill-fist", level: 36, x: 5860, y: 610, members: [
      { id: "l14", key: "mill-mill-fist", level: 36, x: 5860, y: 610 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 37, x: 7200, y: 400, members: [
      { id: "l15", key: "grove-amber-cleft", level: 37, x: 7200, y: 330 },
      { id: "l16", key: "grove-amber-cleft", level: 37, x: 7200, y: 470 },
    ] },
    { id: "s16", key: "mill-shale-gecko", level: 32, x: 640, y: 830, members: [
      { id: "l17", key: "mill-shale-gecko", level: 32, x: 620, y: 890 },
      { id: "l18", key: "mill-shale-gecko", level: 32, x: 660, y: 770 },
    ] },
    { id: "s17", key: "mill-shale-gecko", level: 32, x: 830, y: 1310, members: [
      { id: "l19", key: "mill-shale-gecko", level: 32, x: 760, y: 1310 },
      { id: "l20", key: "mill-shale-gecko", level: 32, x: 900, y: 1310 },
    ] },
    { id: "s18", key: "mill-shale-gecko", level: 32, x: 1040, y: 1090, members: [
      { id: "l21", key: "mill-shale-gecko", level: 32, x: 1040, y: 1090 },
    ] },
    { id: "s19", key: "mill-shale-gecko", level: 32, x: 1260, y: 740, members: [
      { id: "l22", key: "mill-shale-gecko", level: 32, x: 1260, y: 670 },
      { id: "l23", key: "mill-shale-gecko", level: 32, x: 1260, y: 810 },
    ] },
    { id: "s20", key: "mill-shale-gecko", level: 32, x: 1260, y: 1070, members: [
      { id: "l24", key: "mill-shale-gecko", level: 32, x: 1260, y: 1070 },
    ] },
    { id: "s21", key: "mill-shale-gecko", level: 32, x: 1360, y: 1270, members: [
      { id: "l25", key: "mill-shale-gecko", level: 32, x: 1360, y: 1270 },
    ] },
    { id: "s22", key: "mill-shale-gecko", level: 32, x: 1600, y: 1140, members: [
      { id: "l26", key: "mill-shale-gecko", level: 32, x: 1600, y: 1210 },
      { id: "l27", key: "mill-shale-gecko", level: 32, x: 1600, y: 1070 },
    ] },
    { id: "s23", key: "mill-flour-mimic", level: 33, x: 1940, y: 1070, members: [
      { id: "l28", key: "mill-flour-mimic", level: 33, x: 1940, y: 1070 },
    ] },
    { id: "s24", key: "mill-flour-mimic", level: 33, x: 2360, y: 990, members: [
      { id: "l29", key: "mill-flour-mimic", level: 33, x: 2360, y: 990 },
    ] },
    { id: "s25", key: "mill-flour-mimic", level: 32, x: 2840, y: 810, members: [
      { id: "l30", key: "mill-flour-mimic", level: 32, x: 2840, y: 810 },
    ] },
    { id: "s26", key: "mill-flour-mimic", level: 32, x: 3000, y: 990, members: [
      { id: "l31", key: "mill-flour-mimic", level: 32, x: 3000, y: 990 },
    ] },
    { id: "s27", key: "mill-flour-mimic", level: 32, x: 3480, y: 990, members: [
      { id: "l32", key: "mill-flour-mimic", level: 32, x: 3480, y: 990 },
    ] },
    { id: "s28", key: "mill-flour-mimic", level: 32, x: 3940, y: 1380, members: [
      { id: "l33", key: "mill-flour-mimic", level: 32, x: 3940, y: 1450 },
      { id: "l34", key: "mill-flour-mimic", level: 32, x: 3940, y: 1310 },
    ] },
    { id: "s29", key: "mill-mill-fist", level: 35, x: 4120, y: 1130, members: [
      { id: "l35", key: "mill-mill-fist", level: 35, x: 4120, y: 1130 },
    ] },
    { id: "s30", key: "mill-flour-mimic", level: 32, x: 4360, y: 770, members: [
      { id: "l36", key: "mill-flour-mimic", level: 32, x: 4360, y: 770 },
    ] },
    { id: "s31", key: "mill-mill-fist", level: 35, x: 4500, y: 1050, members: [
      { id: "l37", key: "mill-mill-fist", level: 35, x: 4500, y: 1050 },
    ] },
    { id: "s32", key: "mill-mill-fist", level: 35, x: 4500, y: 1350, members: [
      { id: "l38", key: "mill-mill-fist", level: 35, x: 4500, y: 1350 },
    ] },
    { id: "s33", key: "mill-mill-fist", level: 36, x: 4850, y: 1150, members: [
      { id: "l39", key: "mill-mill-fist", level: 36, x: 4920, y: 1150 },
      { id: "l40", key: "mill-mill-fist", level: 36, x: 4780, y: 1150 },
    ] },
    { id: "s34", key: "mill-mill-fist", level: 36, x: 4980, y: 860, members: [
      { id: "l41", key: "mill-mill-fist", level: 36, x: 4920, y: 890 },
      { id: "l42", key: "mill-mill-fist", level: 36, x: 5040, y: 830 },
    ] },
    { id: "s35", key: "mill-mill-fist", level: 36, x: 5160, y: 970, members: [
      { id: "l43", key: "mill-mill-fist", level: 36, x: 5160, y: 970 },
    ] },
    { id: "s36", key: "mill-mill-fist", level: 36, x: 5360, y: 1270, members: [
      { id: "l44", key: "mill-mill-fist", level: 36, x: 5360, y: 1270 },
    ] },
    { id: "s37", key: "mill-mill-fist", level: 36, x: 5570, y: 930, members: [
      { id: "l45", key: "mill-mill-fist", level: 36, x: 5500, y: 930 },
      { id: "l46", key: "mill-mill-fist", level: 36, x: 5640, y: 930 },
    ] },
    { id: "s38", key: "mill-mill-fist", level: 36, x: 5680, y: 1310, members: [
      { id: "l47", key: "mill-mill-fist", level: 36, x: 5680, y: 1310 },
    ] },
    { id: "s39", key: "mill-mill-fist", level: 36, x: 5780, y: 1030, members: [
      { id: "l48", key: "mill-mill-fist", level: 36, x: 5780, y: 1030 },
    ] },
    { id: "s40", key: "grove-timber-sawyer", level: 37, x: 6040, y: 1110, members: [
      { id: "l49", key: "grove-timber-sawyer", level: 37, x: 6040, y: 1110 },
    ] },
    { id: "s41", key: "grove-amber-cleft", level: 37, x: 6080, y: 1350, members: [
      { id: "l50", key: "grove-amber-cleft", level: 37, x: 6080, y: 1350 },
    ] },
    { id: "s42", key: "grove-timber-sawyer", level: 37, x: 5900, y: 1250, members: [
      { id: "l51", key: "grove-timber-sawyer", level: 37, x: 5900, y: 1250 },
    ] },
    { id: "s43", key: "grove-timber-sawyer", level: 37, x: 6340, y: 1430, members: [
      { id: "l52", key: "grove-timber-sawyer", level: 37, x: 6340, y: 1430 },
    ] },
    { id: "s44", key: "grove-amber-cleft", level: 37, x: 7080, y: 1250, members: [
      { id: "l53", key: "grove-amber-cleft", level: 37, x: 7080, y: 1250 },
    ] },
    { id: "s45", key: "mill-shale-gecko", level: 32, x: 620, y: 1570, members: [
      { id: "l54", key: "mill-shale-gecko", level: 32, x: 620, y: 1570 },
    ] },
    { id: "s46", key: "mill-shale-gecko", level: 32, x: 1140, y: 1830, members: [
      { id: "l55", key: "mill-shale-gecko", level: 32, x: 1140, y: 1830 },
    ] },
    { id: "s47", key: "mill-shale-gecko", level: 33, x: 1180, y: 2050, members: [
      { id: "l56", key: "mill-shale-gecko", level: 33, x: 1180, y: 2050 },
    ] },
    { id: "s48", key: "mill-shale-gecko", level: 32, x: 1420, y: 1490, members: [
      { id: "l57", key: "mill-shale-gecko", level: 32, x: 1420, y: 1490 },
    ] },
    { id: "s49", key: "mill-shale-gecko", level: 32, x: 1420, y: 1900, members: [
      { id: "l58", key: "mill-shale-gecko", level: 32, x: 1420, y: 1830 },
      { id: "l59", key: "mill-shale-gecko", level: 32, x: 1420, y: 1970 },
    ] },
    { id: "s50", key: "mill-shale-gecko", level: 33, x: 1660, y: 2050, members: [
      { id: "l60", key: "mill-shale-gecko", level: 33, x: 1660, y: 2050 },
    ] },
    { id: "s51", key: "mill-shale-gecko", level: 32, x: 1680, y: 1510, members: [
      { id: "l61", key: "mill-shale-gecko", level: 32, x: 1680, y: 1510 },
    ] },
    { id: "s52", key: "mill-shale-gecko", level: 32, x: 1940, y: 1450, members: [
      { id: "l62", key: "mill-shale-gecko", level: 32, x: 1940, y: 1450 },
    ] },
    { id: "s53", key: "mill-mill-fist", level: 35, x: 3960, y: 1830, members: [
      { id: "l63", key: "mill-mill-fist", level: 35, x: 3960, y: 1830 },
    ] },
    { id: "s54", key: "mill-mill-fist", level: 35, x: 4280, y: 1610, members: [
      { id: "l64", key: "mill-mill-fist", level: 35, x: 4280, y: 1610 },
    ] },
    { id: "s55", key: "mill-mill-fist", level: 35, x: 4420, y: 1810, members: [
      { id: "l65", key: "mill-mill-fist", level: 35, x: 4420, y: 1810 },
    ] },
    { id: "s56", key: "mill-mill-fist", level: 36, x: 4640, y: 1950, members: [
      { id: "l66", key: "mill-mill-fist", level: 36, x: 4640, y: 1950 },
    ] },
    { id: "s57", key: "grove-amber-cleft", level: 37, x: 4980, y: 2110, members: [
      { id: "l67", key: "grove-amber-cleft", level: 37, x: 4980, y: 2110 },
    ] },
    { id: "s58", key: "mill-mill-fist", level: 36, x: 5220, y: 1570, members: [
      { id: "l68", key: "mill-mill-fist", level: 36, x: 5220, y: 1570 },
    ] },
    { id: "s59", key: "grove-timber-sawyer", level: 37, x: 5400, y: 1750, members: [
      { id: "l69", key: "grove-timber-sawyer", level: 37, x: 5400, y: 1750 },
    ] },
    { id: "s60", key: "mill-mill-fist", level: 36, x: 5440, y: 1490, members: [
      { id: "l70", key: "mill-mill-fist", level: 36, x: 5440, y: 1490 },
    ] },
    { id: "s61", key: "grove-timber-sawyer", level: 37, x: 5620, y: 1980, members: [
      { id: "l71", key: "grove-timber-sawyer", level: 37, x: 5620, y: 1910 },
      { id: "l72", key: "grove-timber-sawyer", level: 37, x: 5620, y: 2050 },
    ] },
    { id: "s62", key: "grove-timber-sawyer", level: 37, x: 6020, y: 2040, members: [
      { id: "l73", key: "grove-timber-sawyer", level: 37, x: 6020, y: 2110 },
      { id: "l74", key: "grove-timber-sawyer", level: 37, x: 6020, y: 1970 },
    ] },
    { id: "s63", key: "grove-timber-sawyer", level: 37, x: 6140, y: 1560, members: [
      { id: "l75", key: "grove-timber-sawyer", level: 37, x: 6140, y: 1630 },
      { id: "l76", key: "grove-timber-sawyer", level: 37, x: 6140, y: 1490 },
    ] },
    { id: "s64", key: "grove-amber-cleft", level: 37, x: 6320, y: 1790, members: [
      { id: "l77", key: "grove-amber-cleft", level: 37, x: 6320, y: 1790 },
    ] },
    { id: "s65", key: "grove-amber-cleft", level: 37, x: 6550, y: 1770, members: [
      { id: "l78", key: "grove-amber-cleft", level: 37, x: 6620, y: 1770 },
      { id: "l79", key: "grove-amber-cleft", level: 37, x: 6480, y: 1770 },
    ] },
    { id: "s66", key: "grove-timber-sawyer", level: 37, x: 6640, y: 2130, members: [
      { id: "l80", key: "grove-timber-sawyer", level: 37, x: 6640, y: 2130 },
    ] },
    { id: "s67", key: "grove-amber-cleft", level: 37, x: 7200, y: 1570, members: [
      { id: "l81", key: "grove-amber-cleft", level: 37, x: 7200, y: 1570 },
    ] },
    { id: "s68", key: "mill-shale-gecko", level: 32, x: 600, y: 2310, members: [
      { id: "l82", key: "mill-shale-gecko", level: 32, x: 600, y: 2310 },
    ] },
    { id: "s69", key: "mill-shale-gecko", level: 32, x: 760, y: 2550, members: [
      { id: "l83", key: "mill-shale-gecko", level: 32, x: 760, y: 2550 },
    ] },
    { id: "s70", key: "mill-samara-scorpion", level: 34, x: 1220, y: 2870, members: [
      { id: "l84", key: "mill-samara-scorpion", level: 34, x: 1220, y: 2870 },
    ] },
    { id: "s71", key: "mill-shale-gecko", level: 33, x: 1420, y: 2450, members: [
      { id: "l85", key: "mill-shale-gecko", level: 33, x: 1420, y: 2450 },
    ] },
    { id: "s72", key: "mill-shale-gecko", level: 33, x: 1480, y: 2210, members: [
      { id: "l86", key: "mill-shale-gecko", level: 33, x: 1480, y: 2210 },
    ] },
    { id: "s73", key: "mill-samara-scorpion", level: 34, x: 1760, y: 2590, members: [
      { id: "l87", key: "mill-samara-scorpion", level: 34, x: 1760, y: 2590 },
    ] },
    { id: "s74", key: "mill-samara-scorpion", level: 34, x: 1810, y: 2310, members: [
      { id: "l88", key: "mill-samara-scorpion", level: 34, x: 1840, y: 2370 },
      { id: "l89", key: "mill-samara-scorpion", level: 34, x: 1780, y: 2250 },
    ] },
    { id: "s75", key: "mill-samara-scorpion", level: 34, x: 1940, y: 2850, members: [
      { id: "l90", key: "mill-samara-scorpion", level: 34, x: 1940, y: 2850 },
    ] },
    { id: "s76", key: "mill-shale-gecko", level: 33, x: 1980, y: 2500, members: [
      { id: "l91", key: "mill-shale-gecko", level: 33, x: 1980, y: 2570 },
      { id: "l92", key: "mill-shale-gecko", level: 33, x: 1980, y: 2430 },
    ] },
    { id: "s77", key: "mill-samara-scorpion", level: 34, x: 2300, y: 2830, members: [
      { id: "l93", key: "mill-samara-scorpion", level: 34, x: 2300, y: 2830 },
    ] },
    { id: "s78", key: "mill-samara-scorpion", level: 34, x: 2310, y: 3050, members: [
      { id: "l94", key: "mill-samara-scorpion", level: 34, x: 2260, y: 3010 },
      { id: "l95", key: "mill-samara-scorpion", level: 34, x: 2360, y: 3090 },
    ] },
    { id: "s79", key: "mill-samara-scorpion", level: 34, x: 2600, y: 2530, members: [
      { id: "l96", key: "mill-samara-scorpion", level: 34, x: 2600, y: 2530 },
    ] },
    { id: "s80", key: "mill-samara-scorpion", level: 34, x: 2740, y: 2710, members: [
      { id: "l97", key: "mill-samara-scorpion", level: 34, x: 2740, y: 2710 },
    ] },
    { id: "s81", key: "mill-samara-scorpion", level: 34, x: 2980, y: 2650, members: [
      { id: "l98", key: "mill-samara-scorpion", level: 34, x: 2980, y: 2650 },
    ] },
    { id: "s82", key: "mill-flour-mimic", level: 32, x: 3240, y: 2610, members: [
      { id: "l99", key: "mill-flour-mimic", level: 32, x: 3240, y: 2610 },
    ] },
    { id: "s83", key: "mill-samara-scorpion", level: 34, x: 3500, y: 2710, members: [
      { id: "l100", key: "mill-samara-scorpion", level: 34, x: 3500, y: 2710 },
    ] },
    { id: "s84", key: "mill-flour-mimic", level: 32, x: 3510, y: 2430, members: [
      { id: "l101", key: "mill-flour-mimic", level: 32, x: 3440, y: 2430 },
      { id: "l102", key: "mill-flour-mimic", level: 32, x: 3580, y: 2430 },
    ] },
    { id: "s85", key: "mill-flour-mimic", level: 32, x: 3710, y: 2650, members: [
      { id: "l103", key: "mill-flour-mimic", level: 32, x: 3740, y: 2590 },
      { id: "l104", key: "mill-flour-mimic", level: 32, x: 3680, y: 2710 },
    ] },
    { id: "s86", key: "mill-mill-fist", level: 35, x: 4120, y: 2280, members: [
      { id: "l105", key: "mill-mill-fist", level: 35, x: 4120, y: 2350 },
      { id: "l106", key: "mill-mill-fist", level: 35, x: 4120, y: 2210 },
    ] },
    { id: "s87", key: "mill-mill-fist", level: 35, x: 4400, y: 2160, members: [
      { id: "l107", key: "mill-mill-fist", level: 35, x: 4400, y: 2090 },
      { id: "l108", key: "mill-mill-fist", level: 35, x: 4400, y: 2230 },
    ] },
    { id: "s88", key: "grove-timber-sawyer", level: 37, x: 4780, y: 2280, members: [
      { id: "l109", key: "grove-timber-sawyer", level: 37, x: 4840, y: 2310 },
      { id: "l110", key: "grove-timber-sawyer", level: 37, x: 4720, y: 2250 },
    ] },
    { id: "s89", key: "grove-timber-sawyer", level: 37, x: 5180, y: 2690, members: [
      { id: "l111", key: "grove-timber-sawyer", level: 37, x: 5180, y: 2690 },
    ] },
    { id: "s90", key: "grove-timber-sawyer", level: 37, x: 5200, y: 2450, members: [
      { id: "l112", key: "grove-timber-sawyer", level: 37, x: 5200, y: 2450 },
    ] },
    { id: "s91", key: "grove-timber-sawyer", level: 37, x: 5570, y: 2330, members: [
      { id: "l113", key: "grove-timber-sawyer", level: 37, x: 5500, y: 2330 },
      { id: "l114", key: "grove-timber-sawyer", level: 37, x: 5640, y: 2330 },
    ] },
    { id: "s92", key: "grove-amber-cleft", level: 37, x: 5680, y: 2190, members: [
      { id: "l115", key: "grove-amber-cleft", level: 37, x: 5680, y: 2190 },
    ] },
    { id: "s93", key: "grove-timber-sawyer", level: 37, x: 5730, y: 2590, members: [
      { id: "l116", key: "grove-timber-sawyer", level: 37, x: 5700, y: 2650 },
      { id: "l117", key: "grove-timber-sawyer", level: 37, x: 5760, y: 2530 },
    ] },
    { id: "s94", key: "grove-amber-cleft", level: 37, x: 6000, y: 2390, members: [
      { id: "l118", key: "grove-amber-cleft", level: 37, x: 6000, y: 2390 },
    ] },
    { id: "s95", key: "grove-amber-cleft", level: 37, x: 6200, y: 2290, members: [
      { id: "l119", key: "grove-amber-cleft", level: 37, x: 6200, y: 2290 },
    ] },
    { id: "s96", key: "mill-samara-scorpion", level: 34, x: 1400, y: 3130, members: [
      { id: "l120", key: "mill-samara-scorpion", level: 34, x: 1400, y: 3130 },
    ] },
    { id: "s97", key: "mill-samara-scorpion", level: 34, x: 1700, y: 3160, members: [
      { id: "l121", key: "mill-samara-scorpion", level: 34, x: 1700, y: 3230 },
      { id: "l122", key: "mill-samara-scorpion", level: 34, x: 1700, y: 3090 },
    ] },
    { id: "s98", key: "mill-samara-scorpion", level: 34, x: 2380, y: 3450, members: [
      { id: "l123", key: "mill-samara-scorpion", level: 34, x: 2380, y: 3450 },
    ] },
    { id: "s99", key: "mill-samara-scorpion", level: 34, x: 2500, y: 2890, members: [
      { id: "l124", key: "mill-samara-scorpion", level: 34, x: 2500, y: 2890 },
    ] },
    { id: "s100", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3490, members: [
      { id: "l125", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3490 },
    ] },
    { id: "s101", key: "mill-samara-scorpion", level: 34, x: 2580, y: 3490, members: [
      { id: "l126", key: "mill-samara-scorpion", level: 34, x: 2580, y: 3490 },
    ] },
    { id: "s102", key: "mill-samara-scorpion", level: 34, x: 2820, y: 2530, members: [
      { id: "l127", key: "mill-samara-scorpion", level: 34, x: 2820, y: 2530 },
    ] },
    { id: "s103", key: "mill-samara-scorpion", level: 34, x: 3020, y: 3430, members: [
      { id: "l128", key: "mill-samara-scorpion", level: 34, x: 3020, y: 3430 },
    ] },
    { id: "s104", key: "mill-samara-scorpion", level: 34, x: 3180, y: 3250, members: [
      { id: "l129", key: "mill-samara-scorpion", level: 34, x: 3180, y: 3250 },
    ] },
    { id: "s105", key: "mill-samara-scorpion", level: 34, x: 3250, y: 2910, members: [
      { id: "l130", key: "mill-samara-scorpion", level: 34, x: 3180, y: 2910 },
      { id: "l131", key: "mill-samara-scorpion", level: 34, x: 3320, y: 2910 },
    ] },
    { id: "s106", key: "grove-amber-cleft", level: 37, x: 3670, y: 2950, members: [
      { id: "l132", key: "grove-amber-cleft", level: 37, x: 3740, y: 2950 },
      { id: "l133", key: "grove-amber-cleft", level: 37, x: 3600, y: 2950 },
    ] },
    { id: "s107", key: "grove-amber-cleft", level: 37, x: 3860, y: 3140, members: [
      { id: "l134", key: "grove-amber-cleft", level: 37, x: 3860, y: 3210 },
      { id: "l135", key: "grove-amber-cleft", level: 37, x: 3860, y: 3070 },
    ] },
    { id: "s108", key: "grove-timber-sawyer", level: 37, x: 3860, y: 3470, members: [
      { id: "l136", key: "grove-timber-sawyer", level: 37, x: 3860, y: 3470 },
    ] },
    { id: "s109", key: "grove-timber-sawyer", level: 37, x: 4120, y: 3570, members: [
      { id: "l137", key: "grove-timber-sawyer", level: 37, x: 4120, y: 3570 },
    ] },
    { id: "s110", key: "grove-timber-sawyer", level: 37, x: 4240, y: 2910, members: [
      { id: "l138", key: "grove-timber-sawyer", level: 37, x: 4240, y: 2910 },
    ] },
    { id: "s111", key: "grove-amber-cleft", level: 37, x: 4500, y: 3030, members: [
      { id: "l139", key: "grove-amber-cleft", level: 37, x: 4500, y: 3030 },
    ] },
    { id: "s112", key: "grove-timber-sawyer", level: 37, x: 4560, y: 3330, members: [
      { id: "l140", key: "grove-timber-sawyer", level: 37, x: 4560, y: 3330 },
    ] },
    { id: "s113", key: "grove-amber-cleft", level: 37, x: 4740, y: 3110, members: [
      { id: "l141", key: "grove-amber-cleft", level: 37, x: 4740, y: 3110 },
    ] },
    { id: "s114", key: "grove-timber-sawyer", level: 37, x: 4920, y: 2950, members: [
      { id: "l142", key: "grove-timber-sawyer", level: 37, x: 4920, y: 2950 },
    ] },
    { id: "s115", key: "grove-timber-sawyer", level: 37, x: 5080, y: 3110, members: [
      { id: "l143", key: "grove-timber-sawyer", level: 37, x: 5080, y: 3110 },
    ] },
    { id: "s116", key: "grove-amber-cleft", level: 37, x: 6120, y: 3330, members: [
      { id: "l144", key: "grove-amber-cleft", level: 37, x: 6120, y: 3330 },
    ] },
    { id: "s117", key: "grove-amber-cleft", level: 37, x: 6340, y: 3530, members: [
      { id: "l145", key: "grove-amber-cleft", level: 37, x: 6340, y: 3530 },
    ] },
    { id: "s118", key: "grove-amber-cleft", level: 37, x: 6380, y: 3290, members: [
      { id: "l146", key: "grove-amber-cleft", level: 37, x: 6380, y: 3290 },
    ] },
    { id: "s119", key: "grove-amber-cleft", level: 37, x: 6900, y: 3250, members: [
      { id: "l147", key: "grove-amber-cleft", level: 37, x: 6900, y: 3250 },
    ] },
    { id: "s120", key: "grove-amber-cleft", level: 37, x: 7040, y: 3050, members: [
      { id: "l148", key: "grove-amber-cleft", level: 37, x: 7040, y: 3050 },
    ] },
    { id: "s121", key: "mill-samara-scorpion", level: 34, x: 680, y: 3850, members: [
      { id: "l149", key: "mill-samara-scorpion", level: 34, x: 680, y: 3850 },
    ] },
    { id: "s122", key: "mill-samara-scorpion", level: 34, x: 2850, y: 3870, members: [
      { id: "l150", key: "mill-samara-scorpion", level: 34, x: 2920, y: 3870 },
      { id: "l151", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3870 },
    ] },
    { id: "s123", key: "mill-samara-scorpion", level: 34, x: 3480, y: 3610, members: [
      { id: "l152", key: "mill-samara-scorpion", level: 34, x: 3480, y: 3610 },
    ] },
    { id: "s124", key: "mill-samara-scorpion", level: 34, x: 3790, y: 3730, members: [
      { id: "l153", key: "mill-samara-scorpion", level: 34, x: 3720, y: 3730 },
      { id: "l154", key: "mill-samara-scorpion", level: 34, x: 3860, y: 3730 },
    ] },
    { id: "s125", key: "grove-amber-cleft", level: 37, x: 3940, y: 3850, members: [
      { id: "l155", key: "grove-amber-cleft", level: 37, x: 3940, y: 3850 },
    ] },
    { id: "s126", key: "grove-timber-sawyer", level: 37, x: 4240, y: 3830, members: [
      { id: "l156", key: "grove-timber-sawyer", level: 37, x: 4240, y: 3830 },
    ] },
    { id: "s127", key: "grove-amber-cleft", level: 37, x: 4440, y: 3650, members: [
      { id: "l157", key: "grove-amber-cleft", level: 37, x: 4440, y: 3650 },
    ] },
    { id: "s128", key: "grove-timber-sawyer", level: 37, x: 5500, y: 3870, members: [
      { id: "l158", key: "grove-timber-sawyer", level: 37, x: 5500, y: 3870 },
    ] },
    { id: "s129", key: "grove-timber-sawyer", level: 37, x: 6100, y: 3670, members: [
      { id: "l159", key: "grove-timber-sawyer", level: 37, x: 6100, y: 3670 },
    ] },
  ],
  // moon-mirror-01: 141 ตัว (เดี่ยว 87 · คู่ 27) · รวมกับฝูง 111 = 252
  "moon-mirror-01": [
    { id: "s1", key: "longwing-hornet", level: 12, x: 940, y: 440, members: [
      { id: "l1", key: "longwing-hornet", level: 12, x: 940, y: 440 },
    ] },
    { id: "s2", key: "longwing-hornet", level: 12, x: 3900, y: 440, members: [
      { id: "l2", key: "longwing-hornet", level: 12, x: 3900, y: 440 },
    ] },
    { id: "s3", key: "longwing-hornet", level: 13, x: 5180, y: 620, members: [
      { id: "l3", key: "longwing-hornet", level: 13, x: 5180, y: 620 },
    ] },
    { id: "s4", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 400, members: [
      { id: "l4", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 400 },
    ] },
    { id: "s5", key: "stairs-ringtail-civet", level: 16, x: 7300, y: 700, members: [
      { id: "l5", key: "stairs-ringtail-civet", level: 16, x: 7300, y: 700 },
    ] },
    { id: "s6", key: "bank-finskip", level: 14, x: 380, y: 800, members: [
      { id: "l6", key: "bank-finskip", level: 14, x: 380, y: 800 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 12, x: 2620, y: 780, members: [
      { id: "l7", key: "longwing-hornet", level: 12, x: 2620, y: 780 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 12, x: 2920, y: 800, members: [
      { id: "l8", key: "longwing-hornet", level: 12, x: 2920, y: 800 },
    ] },
    { id: "s9", key: "longwing-hornet", level: 12, x: 3740, y: 1000, members: [
      { id: "l9", key: "longwing-hornet", level: 12, x: 3740, y: 1000 },
    ] },
    { id: "s10", key: "longwing-hornet", level: 12, x: 3860, y: 740, members: [
      { id: "l10", key: "longwing-hornet", level: 12, x: 3860, y: 740 },
    ] },
    { id: "s11", key: "longwing-hornet", level: 12, x: 4020, y: 960, members: [
      { id: "l11", key: "longwing-hornet", level: 12, x: 4020, y: 960 },
    ] },
    { id: "s12", key: "longwing-hornet", level: 12, x: 4040, y: 1310, members: [
      { id: "l12", key: "longwing-hornet", level: 12, x: 4040, y: 1240 },
      { id: "l13", key: "longwing-hornet", level: 12, x: 4040, y: 1380 },
    ] },
    { id: "s13", key: "longwing-hornet", level: 12, x: 4360, y: 1300, members: [
      { id: "l14", key: "longwing-hornet", level: 12, x: 4360, y: 1300 },
    ] },
    { id: "s14", key: "longwing-hornet", level: 12, x: 4740, y: 1070, members: [
      { id: "l15", key: "longwing-hornet", level: 12, x: 4740, y: 1140 },
      { id: "l16", key: "longwing-hornet", level: 12, x: 4740, y: 1000 },
    ] },
    { id: "s15", key: "longwing-hornet", level: 13, x: 4800, y: 790, members: [
      { id: "l17", key: "longwing-hornet", level: 13, x: 4800, y: 860 },
      { id: "l18", key: "longwing-hornet", level: 13, x: 4800, y: 720 },
    ] },
    { id: "s16", key: "longwing-hornet", level: 12, x: 5000, y: 1280, members: [
      { id: "l19", key: "longwing-hornet", level: 12, x: 5000, y: 1280 },
    ] },
    { id: "s17", key: "stairs-ringtail-civet", level: 16, x: 5460, y: 1320, members: [
      { id: "l20", key: "stairs-ringtail-civet", level: 16, x: 5460, y: 1320 },
    ] },
    { id: "s18", key: "stairs-ringtail-civet", level: 16, x: 5770, y: 1180, members: [
      { id: "l21", key: "stairs-ringtail-civet", level: 16, x: 5840, y: 1180 },
      { id: "l22", key: "stairs-ringtail-civet", level: 16, x: 5700, y: 1180 },
    ] },
    { id: "s19", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 720, members: [
      { id: "l23", key: "stairs-ringtail-civet", level: 16, x: 6100, y: 720 },
    ] },
    { id: "s20", key: "stairs-ringtail-civet", level: 16, x: 6120, y: 1010, members: [
      { id: "l24", key: "stairs-ringtail-civet", level: 16, x: 6120, y: 1080 },
      { id: "l25", key: "stairs-ringtail-civet", level: 16, x: 6120, y: 940 },
    ] },
    { id: "s21", key: "stairs-ringtail-civet", level: 16, x: 6140, y: 1340, members: [
      { id: "l26", key: "stairs-ringtail-civet", level: 16, x: 6140, y: 1340 },
    ] },
    { id: "s22", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 860, members: [
      { id: "l27", key: "stairs-ringtail-civet", level: 16, x: 6280, y: 860 },
    ] },
    { id: "s23", key: "stairs-ringtail-civet", level: 16, x: 6500, y: 1180, members: [
      { id: "l28", key: "stairs-ringtail-civet", level: 16, x: 6500, y: 1180 },
    ] },
    { id: "s24", key: "stairs-ringtail-civet", level: 16, x: 6560, y: 800, members: [
      { id: "l29", key: "stairs-ringtail-civet", level: 16, x: 6560, y: 800 },
    ] },
    { id: "s25", key: "stairs-ringtail-civet", level: 16, x: 6700, y: 1080, members: [
      { id: "l30", key: "stairs-ringtail-civet", level: 16, x: 6700, y: 1080 },
    ] },
    { id: "s26", key: "stairs-ringtail-civet", level: 16, x: 6720, y: 1420, members: [
      { id: "l31", key: "stairs-ringtail-civet", level: 16, x: 6720, y: 1420 },
    ] },
    { id: "s27", key: "stairs-ringtail-civet", level: 16, x: 6820, y: 840, members: [
      { id: "l32", key: "stairs-ringtail-civet", level: 16, x: 6820, y: 840 },
    ] },
    { id: "s28", key: "stairs-ringtail-civet", level: 16, x: 7000, y: 1380, members: [
      { id: "l33", key: "stairs-ringtail-civet", level: 16, x: 7000, y: 1380 },
    ] },
    { id: "s29", key: "stairs-ringtail-civet", level: 16, x: 7050, y: 820, members: [
      { id: "l34", key: "stairs-ringtail-civet", level: 16, x: 7120, y: 820 },
      { id: "l35", key: "stairs-ringtail-civet", level: 16, x: 6980, y: 820 },
    ] },
    { id: "s30", key: "bank-finskip", level: 13, x: 1730, y: 2080, members: [
      { id: "l36", key: "bank-finskip", level: 13, x: 1700, y: 2020 },
      { id: "l37", key: "bank-finskip", level: 13, x: 1760, y: 2140 },
    ] },
    { id: "s31", key: "bank-finskip", level: 13, x: 1900, y: 1860, members: [
      { id: "l38", key: "bank-finskip", level: 13, x: 1900, y: 1860 },
    ] },
    { id: "s32", key: "bank-finskip", level: 13, x: 1940, y: 2120, members: [
      { id: "l39", key: "bank-finskip", level: 13, x: 1940, y: 2120 },
    ] },
    { id: "s33", key: "bank-finskip", level: 13, x: 3470, y: 1860, members: [
      { id: "l40", key: "bank-finskip", level: 13, x: 3400, y: 1860 },
      { id: "l41", key: "bank-finskip", level: 13, x: 3540, y: 1860 },
    ] },
    { id: "s34", key: "log-grub", level: 14, x: 4040, y: 1600, members: [
      { id: "l42", key: "log-grub", level: 14, x: 4040, y: 1600 },
    ] },
    { id: "s35", key: "log-grub", level: 14, x: 4220, y: 1940, members: [
      { id: "l43", key: "log-grub", level: 14, x: 4220, y: 1940 },
    ] },
    { id: "s36", key: "log-grub", level: 14, x: 4340, y: 1660, members: [
      { id: "l44", key: "log-grub", level: 14, x: 4340, y: 1660 },
    ] },
    { id: "s37", key: "log-grub", level: 14, x: 5470, y: 1580, members: [
      { id: "l45", key: "log-grub", level: 14, x: 5500, y: 1640 },
      { id: "l46", key: "log-grub", level: 14, x: 5440, y: 1520 },
    ] },
    { id: "s38", key: "log-grub", level: 14, x: 5290, y: 2000, members: [
      { id: "l47", key: "log-grub", level: 14, x: 5220, y: 2000 },
      { id: "l48", key: "log-grub", level: 14, x: 5360, y: 2000 },
    ] },
    { id: "s39", key: "log-grub", level: 14, x: 5300, y: 1730, members: [
      { id: "l49", key: "log-grub", level: 14, x: 5300, y: 1800 },
      { id: "l50", key: "log-grub", level: 14, x: 5300, y: 1660 },
    ] },
    { id: "s40", key: "log-grub", level: 14, x: 5620, y: 1900, members: [
      { id: "l51", key: "log-grub", level: 14, x: 5620, y: 1900 },
    ] },
    { id: "s41", key: "maple-fang", level: 15, x: 5880, y: 1960, members: [
      { id: "l52", key: "maple-fang", level: 15, x: 5880, y: 1960 },
    ] },
    { id: "s42", key: "stairs-ringtail-civet", level: 16, x: 6060, y: 1580, members: [
      { id: "l53", key: "stairs-ringtail-civet", level: 16, x: 6060, y: 1580 },
    ] },
    { id: "s43", key: "stairs-ringtail-civet", level: 16, x: 6240, y: 1830, members: [
      { id: "l54", key: "stairs-ringtail-civet", level: 16, x: 6240, y: 1900 },
      { id: "l55", key: "stairs-ringtail-civet", level: 16, x: 6240, y: 1760 },
    ] },
    { id: "s44", key: "stairs-ringtail-civet", level: 16, x: 6370, y: 1520, members: [
      { id: "l56", key: "stairs-ringtail-civet", level: 16, x: 6440, y: 1520 },
      { id: "l57", key: "stairs-ringtail-civet", level: 16, x: 6300, y: 1520 },
    ] },
    { id: "s45", key: "maple-fang", level: 15, x: 6500, y: 1780, members: [
      { id: "l58", key: "maple-fang", level: 15, x: 6500, y: 1780 },
    ] },
    { id: "s46", key: "maple-fang", level: 16, x: 7260, y: 1540, members: [
      { id: "l59", key: "maple-fang", level: 16, x: 7260, y: 1540 },
    ] },
    { id: "s47", key: "maple-fang", level: 16, x: 7280, y: 1760, members: [
      { id: "l60", key: "maple-fang", level: 16, x: 7260, y: 1820 },
      { id: "l61", key: "maple-fang", level: 16, x: 7300, y: 1700 },
    ] },
    { id: "s48", key: "bank-finskip", level: 13, x: 2180, y: 2220, members: [
      { id: "l62", key: "bank-finskip", level: 13, x: 2180, y: 2220 },
    ] },
    { id: "s49", key: "bank-finskip", level: 13, x: 2420, y: 2530, members: [
      { id: "l63", key: "bank-finskip", level: 13, x: 2420, y: 2600 },
      { id: "l64", key: "bank-finskip", level: 13, x: 2420, y: 2460 },
    ] },
    { id: "s50", key: "bank-finskip", level: 13, x: 2500, y: 2320, members: [
      { id: "l65", key: "bank-finskip", level: 13, x: 2500, y: 2320 },
    ] },
    { id: "s51", key: "bank-finskip", level: 13, x: 2680, y: 2520, members: [
      { id: "l66", key: "bank-finskip", level: 13, x: 2680, y: 2520 },
    ] },
    { id: "s52", key: "bank-finskip", level: 13, x: 2900, y: 2460, members: [
      { id: "l67", key: "bank-finskip", level: 13, x: 2900, y: 2460 },
    ] },
    { id: "s53", key: "bank-finskip", level: 13, x: 2920, y: 2200, members: [
      { id: "l68", key: "bank-finskip", level: 13, x: 2920, y: 2200 },
    ] },
    { id: "s54", key: "bank-finskip", level: 13, x: 3200, y: 2660, members: [
      { id: "l69", key: "bank-finskip", level: 13, x: 3200, y: 2660 },
    ] },
    { id: "s55", key: "bank-finskip", level: 13, x: 3260, y: 2300, members: [
      { id: "l70", key: "bank-finskip", level: 13, x: 3260, y: 2300 },
    ] },
    { id: "s56", key: "bank-finskip", level: 13, x: 3400, y: 2410, members: [
      { id: "l71", key: "bank-finskip", level: 13, x: 3400, y: 2480 },
      { id: "l72", key: "bank-finskip", level: 13, x: 3400, y: 2340 },
    ] },
    { id: "s57", key: "bank-finskip", level: 14, x: 3500, y: 2860, members: [
      { id: "l73", key: "bank-finskip", level: 14, x: 3500, y: 2860 },
    ] },
    { id: "s58", key: "bank-finskip", level: 13, x: 3520, y: 2180, members: [
      { id: "l74", key: "bank-finskip", level: 13, x: 3520, y: 2180 },
    ] },
    { id: "s59", key: "bank-finskip", level: 13, x: 3620, y: 2520, members: [
      { id: "l75", key: "bank-finskip", level: 13, x: 3620, y: 2520 },
    ] },
    { id: "s60", key: "bank-finskip", level: 13, x: 3940, y: 2680, members: [
      { id: "l76", key: "bank-finskip", level: 13, x: 3940, y: 2680 },
    ] },
    { id: "s61", key: "log-grub", level: 14, x: 4940, y: 2680, members: [
      { id: "l77", key: "log-grub", level: 14, x: 4940, y: 2680 },
    ] },
    { id: "s62", key: "log-grub", level: 14, x: 5110, y: 2240, members: [
      { id: "l78", key: "log-grub", level: 14, x: 5180, y: 2240 },
      { id: "l79", key: "log-grub", level: 14, x: 5040, y: 2240 },
    ] },
    { id: "s63", key: "maple-fang", level: 16, x: 5360, y: 2480, members: [
      { id: "l80", key: "maple-fang", level: 16, x: 5360, y: 2480 },
    ] },
    { id: "s64", key: "slate-pangolin", level: 15, x: 5400, y: 2730, members: [
      { id: "l81", key: "slate-pangolin", level: 15, x: 5340, y: 2760 },
      { id: "l82", key: "slate-pangolin", level: 15, x: 5460, y: 2700 },
    ] },
    { id: "s65", key: "maple-fang", level: 15, x: 5560, y: 2160, members: [
      { id: "l83", key: "maple-fang", level: 15, x: 5560, y: 2160 },
    ] },
    { id: "s66", key: "maple-fang", level: 16, x: 5600, y: 2780, members: [
      { id: "l84", key: "maple-fang", level: 16, x: 5600, y: 2780 },
    ] },
    { id: "s67", key: "maple-fang", level: 15, x: 5780, y: 2200, members: [
      { id: "l85", key: "maple-fang", level: 15, x: 5780, y: 2200 },
    ] },
    { id: "s68", key: "log-grub", level: 14, x: 5780, y: 2480, members: [
      { id: "l86", key: "log-grub", level: 14, x: 5780, y: 2480 },
    ] },
    { id: "s69", key: "maple-fang", level: 15, x: 6040, y: 2520, members: [
      { id: "l87", key: "maple-fang", level: 15, x: 6040, y: 2520 },
    ] },
    { id: "s70", key: "maple-fang", level: 15, x: 6180, y: 2220, members: [
      { id: "l88", key: "maple-fang", level: 15, x: 6180, y: 2220 },
    ] },
    { id: "s71", key: "maple-fang", level: 16, x: 7180, y: 2600, members: [
      { id: "l89", key: "maple-fang", level: 16, x: 7180, y: 2600 },
    ] },
    { id: "s72", key: "maple-fang", level: 16, x: 7200, y: 2860, members: [
      { id: "l90", key: "maple-fang", level: 16, x: 7200, y: 2860 },
    ] },
    { id: "s73", key: "bank-finskip", level: 14, x: 670, y: 3480, members: [
      { id: "l91", key: "bank-finskip", level: 14, x: 740, y: 3480 },
      { id: "l92", key: "bank-finskip", level: 14, x: 600, y: 3480 },
    ] },
    { id: "s74", key: "bank-finskip", level: 14, x: 1040, y: 3380, members: [
      { id: "l93", key: "bank-finskip", level: 14, x: 1040, y: 3380 },
    ] },
    { id: "s75", key: "bank-finskip", level: 14, x: 1280, y: 3560, members: [
      { id: "l94", key: "bank-finskip", level: 14, x: 1280, y: 3560 },
    ] },
    { id: "s76", key: "bank-finskip", level: 14, x: 1990, y: 3540, members: [
      { id: "l95", key: "bank-finskip", level: 14, x: 2060, y: 3540 },
      { id: "l96", key: "bank-finskip", level: 14, x: 1920, y: 3540 },
    ] },
    { id: "s77", key: "bank-finskip", level: 14, x: 3570, y: 3440, members: [
      { id: "l97", key: "bank-finskip", level: 14, x: 3500, y: 3440 },
      { id: "l98", key: "bank-finskip", level: 14, x: 3640, y: 3440 },
    ] },
    { id: "s78", key: "bank-finskip", level: 14, x: 3580, y: 3070, members: [
      { id: "l99", key: "bank-finskip", level: 14, x: 3580, y: 3140 },
      { id: "l100", key: "bank-finskip", level: 14, x: 3580, y: 3000 },
    ] },
    { id: "s79", key: "bank-finskip", level: 14, x: 3860, y: 3120, members: [
      { id: "l101", key: "bank-finskip", level: 14, x: 3860, y: 3120 },
    ] },
    { id: "s80", key: "bank-finskip", level: 14, x: 4140, y: 2940, members: [
      { id: "l102", key: "bank-finskip", level: 14, x: 4140, y: 2940 },
    ] },
    { id: "s81", key: "bank-finskip", level: 14, x: 4280, y: 3580, members: [
      { id: "l103", key: "bank-finskip", level: 14, x: 4280, y: 3580 },
    ] },
    { id: "s82", key: "log-grub", level: 14, x: 4440, y: 3180, members: [
      { id: "l104", key: "log-grub", level: 14, x: 4440, y: 3180 },
    ] },
    { id: "s83", key: "log-grub", level: 14, x: 4500, y: 3580, members: [
      { id: "l105", key: "log-grub", level: 14, x: 4500, y: 3580 },
    ] },
    { id: "s84", key: "log-grub", level: 14, x: 4640, y: 2960, members: [
      { id: "l106", key: "log-grub", level: 14, x: 4640, y: 2960 },
    ] },
    { id: "s85", key: "slate-pangolin", level: 16, x: 4760, y: 3220, members: [
      { id: "l107", key: "slate-pangolin", level: 16, x: 4760, y: 3220 },
    ] },
    { id: "s86", key: "slate-pangolin", level: 16, x: 4780, y: 3560, members: [
      { id: "l108", key: "slate-pangolin", level: 16, x: 4780, y: 3560 },
    ] },
    { id: "s87", key: "log-grub", level: 14, x: 4960, y: 3080, members: [
      { id: "l109", key: "log-grub", level: 14, x: 4960, y: 3080 },
    ] },
    { id: "s88", key: "log-grub", level: 14, x: 5000, y: 3380, members: [
      { id: "l110", key: "log-grub", level: 14, x: 5000, y: 3380 },
    ] },
    { id: "s89", key: "slate-pangolin", level: 15, x: 5680, y: 3200, members: [
      { id: "l111", key: "slate-pangolin", level: 15, x: 5680, y: 3200 },
    ] },
    { id: "s90", key: "slate-pangolin", level: 15, x: 5940, y: 2920, members: [
      { id: "l112", key: "slate-pangolin", level: 15, x: 5940, y: 2920 },
    ] },
    { id: "s91", key: "slate-pangolin", level: 16, x: 6670, y: 3440, members: [
      { id: "l113", key: "slate-pangolin", level: 16, x: 6640, y: 3500 },
      { id: "l114", key: "slate-pangolin", level: 16, x: 6700, y: 3380 },
    ] },
    { id: "s92", key: "maple-fang", level: 16, x: 6770, y: 3220, members: [
      { id: "l115", key: "maple-fang", level: 16, x: 6700, y: 3220 },
      { id: "l116", key: "maple-fang", level: 16, x: 6840, y: 3220 },
    ] },
    { id: "s93", key: "maple-fang", level: 16, x: 6940, y: 2880, members: [
      { id: "l117", key: "maple-fang", level: 16, x: 6940, y: 2880 },
    ] },
    { id: "s94", key: "slate-pangolin", level: 16, x: 7000, y: 3460, members: [
      { id: "l118", key: "slate-pangolin", level: 16, x: 7000, y: 3460 },
    ] },
    { id: "s95", key: "maple-fang", level: 16, x: 7160, y: 3100, members: [
      { id: "l119", key: "maple-fang", level: 16, x: 7160, y: 3100 },
    ] },
    { id: "s96", key: "maple-fang", level: 16, x: 7260, y: 3340, members: [
      { id: "l120", key: "maple-fang", level: 16, x: 7260, y: 3340 },
    ] },
    { id: "s97", key: "bank-finskip", level: 14, x: 440, y: 3730, members: [
      { id: "l121", key: "bank-finskip", level: 14, x: 440, y: 3800 },
      { id: "l122", key: "bank-finskip", level: 14, x: 440, y: 3660 },
    ] },
    { id: "s98", key: "bank-finskip", level: 14, x: 1040, y: 3640, members: [
      { id: "l123", key: "bank-finskip", level: 14, x: 1040, y: 3640 },
    ] },
    { id: "s99", key: "bank-finskip", level: 14, x: 1260, y: 3880, members: [
      { id: "l124", key: "bank-finskip", level: 14, x: 1260, y: 3880 },
    ] },
    { id: "s100", key: "bank-finskip", level: 14, x: 1940, y: 3920, members: [
      { id: "l125", key: "bank-finskip", level: 14, x: 1940, y: 3920 },
    ] },
    { id: "s101", key: "bank-finskip", level: 14, x: 2300, y: 3900, members: [
      { id: "l126", key: "bank-finskip", level: 14, x: 2300, y: 3900 },
    ] },
    { id: "s102", key: "bank-finskip", level: 14, x: 2440, y: 3680, members: [
      { id: "l127", key: "bank-finskip", level: 14, x: 2440, y: 3680 },
    ] },
    { id: "s103", key: "bank-finskip", level: 14, x: 2680, y: 3780, members: [
      { id: "l128", key: "bank-finskip", level: 14, x: 2680, y: 3780 },
    ] },
    { id: "s104", key: "bank-finskip", level: 14, x: 3480, y: 3700, members: [
      { id: "l129", key: "bank-finskip", level: 14, x: 3480, y: 3700 },
    ] },
    { id: "s105", key: "slate-pangolin", level: 16, x: 4440, y: 3860, members: [
      { id: "l130", key: "slate-pangolin", level: 16, x: 4440, y: 3860 },
    ] },
    { id: "s106", key: "slate-pangolin", level: 16, x: 5120, y: 3920, members: [
      { id: "l131", key: "slate-pangolin", level: 16, x: 5120, y: 3920 },
    ] },
    { id: "s107", key: "slate-pangolin", level: 16, x: 5200, y: 3600, members: [
      { id: "l132", key: "slate-pangolin", level: 16, x: 5200, y: 3600 },
    ] },
    { id: "s108", key: "slate-pangolin", level: 15, x: 5480, y: 3600, members: [
      { id: "l133", key: "slate-pangolin", level: 15, x: 5480, y: 3600 },
    ] },
    { id: "s109", key: "slate-pangolin", level: 16, x: 5480, y: 3880, members: [
      { id: "l134", key: "slate-pangolin", level: 16, x: 5480, y: 3880 },
    ] },
    { id: "s110", key: "slate-pangolin", level: 16, x: 5740, y: 3920, members: [
      { id: "l135", key: "slate-pangolin", level: 16, x: 5740, y: 3920 },
    ] },
    { id: "s111", key: "slate-pangolin", level: 16, x: 6070, y: 3900, members: [
      { id: "l136", key: "slate-pangolin", level: 16, x: 6000, y: 3900 },
      { id: "l137", key: "slate-pangolin", level: 16, x: 6140, y: 3900 },
    ] },
    { id: "s112", key: "slate-pangolin", level: 16, x: 6520, y: 3840, members: [
      { id: "l138", key: "slate-pangolin", level: 16, x: 6520, y: 3840 },
    ] },
    { id: "s113", key: "slate-pangolin", level: 16, x: 6860, y: 3660, members: [
      { id: "l139", key: "slate-pangolin", level: 16, x: 6860, y: 3660 },
    ] },
    { id: "s114", key: "slate-pangolin", level: 16, x: 6960, y: 3850, members: [
      { id: "l140", key: "slate-pangolin", level: 16, x: 6960, y: 3920 },
      { id: "l141", key: "slate-pangolin", level: 16, x: 6960, y: 3780 },
    ] },
  ],
  // plum-ridge-01: 177 ตัว (เดี่ยว 111 · คู่ 33) · รวมกับฝูง 139 = 316
  "plum-ridge-01": [
    { id: "s1", key: "stairs-hidden-pear", level: 16, x: 460, y: 480, members: [
      { id: "l1", key: "stairs-hidden-pear", level: 16, x: 460, y: 480 },
    ] },
    { id: "s2", key: "stairs-hidden-pear", level: 16, x: 860, y: 570, members: [
      { id: "l2", key: "stairs-hidden-pear", level: 16, x: 920, y: 540 },
      { id: "l3", key: "stairs-hidden-pear", level: 16, x: 800, y: 600 },
    ] },
    { id: "s3", key: "stairs-hidden-pear", level: 16, x: 1620, y: 480, members: [
      { id: "l4", key: "stairs-hidden-pear", level: 16, x: 1620, y: 480 },
    ] },
    { id: "s4", key: "stairs-hidden-pear", level: 16, x: 2400, y: 500, members: [
      { id: "l5", key: "stairs-hidden-pear", level: 16, x: 2400, y: 500 },
    ] },
    { id: "s5", key: "stairs-hidden-pear", level: 16, x: 2660, y: 580, members: [
      { id: "l6", key: "stairs-hidden-pear", level: 16, x: 2660, y: 580 },
    ] },
    { id: "s6", key: "stairs-hidden-pear", level: 16, x: 2900, y: 560, members: [
      { id: "l7", key: "stairs-hidden-pear", level: 16, x: 2900, y: 560 },
    ] },
    { id: "s7", key: "stairs-hidden-pear", level: 16, x: 3200, y: 520, members: [
      { id: "l8", key: "stairs-hidden-pear", level: 16, x: 3200, y: 520 },
    ] },
    { id: "s8", key: "log-grub", level: 14, x: 3480, y: 480, members: [
      { id: "l9", key: "log-grub", level: 14, x: 3480, y: 480 },
    ] },
    { id: "s9", key: "rookie-goblin", level: 12, x: 4590, y: 500, members: [
      { id: "l10", key: "rookie-goblin", level: 12, x: 4520, y: 500 },
      { id: "l11", key: "rookie-goblin", level: 12, x: 4660, y: 500 },
    ] },
    { id: "s10", key: "rookie-goblin", level: 12, x: 4900, y: 570, members: [
      { id: "l12", key: "rookie-goblin", level: 12, x: 4900, y: 640 },
      { id: "l13", key: "rookie-goblin", level: 12, x: 4900, y: 500 },
    ] },
    { id: "s11", key: "rookie-goblin", level: 12, x: 5220, y: 520, members: [
      { id: "l14", key: "rookie-goblin", level: 12, x: 5220, y: 520 },
    ] },
    { id: "s12", key: "rookie-goblin", level: 12, x: 5760, y: 560, members: [
      { id: "l15", key: "rookie-goblin", level: 12, x: 5700, y: 560 },
      { id: "l16", key: "rookie-goblin", level: 12, x: 5820, y: 560 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 5920, y: 500, members: [
      { id: "l17", key: "rookie-goblin", level: 12, x: 5920, y: 500 },
    ] },
    { id: "s14", key: "rookie-goblin", level: 12, x: 6300, y: 480, members: [
      { id: "l18", key: "rookie-goblin", level: 12, x: 6300, y: 480 },
    ] },
    { id: "s15", key: "rookie-goblin", level: 12, x: 7160, y: 680, members: [
      { id: "l19", key: "rookie-goblin", level: 12, x: 7160, y: 680 },
    ] },
    { id: "s16", key: "thorn-chestnut", level: 12, x: 7440, y: 480, members: [
      { id: "l20", key: "thorn-chestnut", level: 12, x: 7440, y: 480 },
    ] },
    { id: "s17", key: "stairs-hidden-pear", level: 16, x: 480, y: 1200, members: [
      { id: "l21", key: "stairs-hidden-pear", level: 16, x: 480, y: 1200 },
    ] },
    { id: "s18", key: "stairs-hidden-pear", level: 16, x: 510, y: 1020, members: [
      { id: "l22", key: "stairs-hidden-pear", level: 16, x: 480, y: 960 },
      { id: "l23", key: "stairs-hidden-pear", level: 16, x: 540, y: 1080 },
    ] },
    { id: "s19", key: "stairs-hidden-pear", level: 16, x: 720, y: 1340, members: [
      { id: "l24", key: "stairs-hidden-pear", level: 16, x: 720, y: 1340 },
    ] },
    { id: "s20", key: "stairs-hidden-pear", level: 16, x: 1000, y: 760, members: [
      { id: "l25", key: "stairs-hidden-pear", level: 16, x: 1000, y: 760 },
    ] },
    { id: "s21", key: "stairs-hidden-pear", level: 16, x: 1110, y: 1120, members: [
      { id: "l26", key: "stairs-hidden-pear", level: 16, x: 1060, y: 1080 },
      { id: "l27", key: "stairs-hidden-pear", level: 16, x: 1160, y: 1160 },
    ] },
    { id: "s22", key: "stairs-hidden-pear", level: 16, x: 1400, y: 1040, members: [
      { id: "l28", key: "stairs-hidden-pear", level: 16, x: 1400, y: 1040 },
    ] },
    { id: "s23", key: "stairs-hidden-pear", level: 16, x: 1600, y: 900, members: [
      { id: "l29", key: "stairs-hidden-pear", level: 16, x: 1600, y: 900 },
    ] },
    { id: "s24", key: "stairs-hidden-pear", level: 16, x: 2280, y: 720, members: [
      { id: "l30", key: "stairs-hidden-pear", level: 16, x: 2280, y: 720 },
    ] },
    { id: "s25", key: "stairs-hidden-pear", level: 16, x: 2720, y: 840, members: [
      { id: "l31", key: "stairs-hidden-pear", level: 16, x: 2720, y: 840 },
    ] },
    { id: "s26", key: "log-grub", level: 14, x: 2980, y: 860, members: [
      { id: "l32", key: "log-grub", level: 14, x: 2980, y: 860 },
    ] },
    { id: "s27", key: "stairs-hidden-pear", level: 16, x: 3280, y: 880, members: [
      { id: "l33", key: "stairs-hidden-pear", level: 16, x: 3280, y: 880 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 3360, y: 1290, members: [
      { id: "l34", key: "log-grub", level: 14, x: 3360, y: 1360 },
      { id: "l35", key: "log-grub", level: 14, x: 3360, y: 1220 },
    ] },
    { id: "s29", key: "log-grub", level: 14, x: 3540, y: 1040, members: [
      { id: "l36", key: "log-grub", level: 14, x: 3540, y: 1040 },
    ] },
    { id: "s30", key: "rookie-goblin", level: 12, x: 3660, y: 780, members: [
      { id: "l37", key: "rookie-goblin", level: 12, x: 3660, y: 780 },
    ] },
    { id: "s31", key: "log-grub", level: 14, x: 3780, y: 1200, members: [
      { id: "l38", key: "log-grub", level: 14, x: 3780, y: 1200 },
    ] },
    { id: "s32", key: "log-grub", level: 14, x: 4100, y: 1420, members: [
      { id: "l39", key: "log-grub", level: 14, x: 4100, y: 1420 },
    ] },
    { id: "s33", key: "rookie-goblin", level: 12, x: 4580, y: 900, members: [
      { id: "l40", key: "rookie-goblin", level: 12, x: 4580, y: 900 },
    ] },
    { id: "s34", key: "rookie-goblin", level: 12, x: 4820, y: 970, members: [
      { id: "l41", key: "rookie-goblin", level: 12, x: 4820, y: 1040 },
      { id: "l42", key: "rookie-goblin", level: 12, x: 4820, y: 900 },
    ] },
    { id: "s35", key: "rookie-goblin", level: 12, x: 5180, y: 780, members: [
      { id: "l43", key: "rookie-goblin", level: 12, x: 5180, y: 780 },
    ] },
    { id: "s36", key: "rookie-goblin", level: 12, x: 5700, y: 1340, members: [
      { id: "l44", key: "rookie-goblin", level: 12, x: 5700, y: 1340 },
    ] },
    { id: "s37", key: "rookie-goblin", level: 12, x: 6060, y: 820, members: [
      { id: "l45", key: "rookie-goblin", level: 12, x: 6060, y: 820 },
    ] },
    { id: "s38", key: "rookie-goblin", level: 12, x: 6300, y: 740, members: [
      { id: "l46", key: "rookie-goblin", level: 12, x: 6300, y: 740 },
    ] },
    { id: "s39", key: "thorn-chestnut", level: 12, x: 6900, y: 1200, members: [
      { id: "l47", key: "thorn-chestnut", level: 12, x: 6900, y: 1200 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 12, x: 7060, y: 1020, members: [
      { id: "l48", key: "thorn-chestnut", level: 12, x: 7060, y: 1020 },
    ] },
    { id: "s41", key: "thorn-chestnut", level: 12, x: 7140, y: 1320, members: [
      { id: "l49", key: "thorn-chestnut", level: 12, x: 7140, y: 1320 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 12, x: 7440, y: 1070, members: [
      { id: "l50", key: "thorn-chestnut", level: 12, x: 7440, y: 1000 },
      { id: "l51", key: "thorn-chestnut", level: 12, x: 7440, y: 1140 },
    ] },
    { id: "s43", key: "stairs-hidden-pear", level: 16, x: 480, y: 1620, members: [
      { id: "l52", key: "stairs-hidden-pear", level: 16, x: 480, y: 1620 },
    ] },
    { id: "s44", key: "maple-fang", level: 16, x: 670, y: 1770, members: [
      { id: "l53", key: "maple-fang", level: 16, x: 680, y: 1820 },
      { id: "l54", key: "maple-fang", level: 16, x: 660, y: 1720 },
    ] },
    { id: "s45", key: "stairs-hidden-pear", level: 16, x: 940, y: 1740, members: [
      { id: "l55", key: "stairs-hidden-pear", level: 16, x: 940, y: 1740 },
    ] },
    { id: "s46", key: "maple-fang", level: 16, x: 1440, y: 2120, members: [
      { id: "l56", key: "maple-fang", level: 16, x: 1440, y: 2120 },
    ] },
    { id: "s47", key: "stairs-hidden-pear", level: 16, x: 1680, y: 2060, members: [
      { id: "l57", key: "stairs-hidden-pear", level: 16, x: 1680, y: 2060 },
    ] },
    { id: "s48", key: "log-grub", level: 14, x: 3560, y: 1880, members: [
      { id: "l58", key: "log-grub", level: 14, x: 3560, y: 1880 },
    ] },
    { id: "s49", key: "log-grub", level: 14, x: 3760, y: 1550, members: [
      { id: "l59", key: "log-grub", level: 14, x: 3760, y: 1480 },
      { id: "l60", key: "log-grub", level: 14, x: 3760, y: 1620 },
    ] },
    { id: "s50", key: "log-grub", level: 14, x: 3960, y: 1710, members: [
      { id: "l61", key: "log-grub", level: 14, x: 4020, y: 1680 },
      { id: "l62", key: "log-grub", level: 14, x: 3900, y: 1740 },
    ] },
    { id: "s51", key: "log-grub", level: 14, x: 4100, y: 1920, members: [
      { id: "l63", key: "log-grub", level: 14, x: 4100, y: 1920 },
    ] },
    { id: "s52", key: "log-grub", level: 14, x: 4320, y: 1720, members: [
      { id: "l64", key: "log-grub", level: 14, x: 4320, y: 1720 },
    ] },
    { id: "s53", key: "rookie-goblin", level: 12, x: 4760, y: 1520, members: [
      { id: "l65", key: "rookie-goblin", level: 12, x: 4760, y: 1520 },
    ] },
    { id: "s54", key: "rookie-goblin", level: 12, x: 5180, y: 1860, members: [
      { id: "l66", key: "rookie-goblin", level: 12, x: 5180, y: 1860 },
    ] },
    { id: "s55", key: "longwing-hornet", level: 13, x: 5400, y: 2080, members: [
      { id: "l67", key: "longwing-hornet", level: 13, x: 5400, y: 2080 },
    ] },
    { id: "s56", key: "rookie-goblin", level: 12, x: 5560, y: 1590, members: [
      { id: "l68", key: "rookie-goblin", level: 12, x: 5560, y: 1660 },
      { id: "l69", key: "rookie-goblin", level: 12, x: 5560, y: 1520 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 12, x: 5720, y: 1920, members: [
      { id: "l70", key: "thorn-chestnut", level: 12, x: 5720, y: 1920 },
    ] },
    { id: "s58", key: "rookie-goblin", level: 12, x: 6000, y: 1720, members: [
      { id: "l71", key: "rookie-goblin", level: 12, x: 6000, y: 1720 },
    ] },
    { id: "s59", key: "thorn-chestnut", level: 12, x: 6050, y: 1980, members: [
      { id: "l72", key: "thorn-chestnut", level: 12, x: 5980, y: 1980 },
      { id: "l73", key: "thorn-chestnut", level: 12, x: 6120, y: 1980 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 12, x: 6260, y: 1950, members: [
      { id: "l74", key: "thorn-chestnut", level: 12, x: 6260, y: 2020 },
      { id: "l75", key: "thorn-chestnut", level: 12, x: 6260, y: 1880 },
    ] },
    { id: "s61", key: "thorn-chestnut", level: 12, x: 6330, y: 1600, members: [
      { id: "l76", key: "thorn-chestnut", level: 12, x: 6400, y: 1600 },
      { id: "l77", key: "thorn-chestnut", level: 12, x: 6260, y: 1600 },
    ] },
    { id: "s62", key: "thorn-chestnut", level: 12, x: 6640, y: 1820, members: [
      { id: "l78", key: "thorn-chestnut", level: 12, x: 6640, y: 1820 },
    ] },
    { id: "s63", key: "thorn-chestnut", level: 12, x: 6840, y: 1460, members: [
      { id: "l79", key: "thorn-chestnut", level: 12, x: 6840, y: 1460 },
    ] },
    { id: "s64", key: "maple-fang", level: 16, x: 460, y: 2840, members: [
      { id: "l80", key: "maple-fang", level: 16, x: 460, y: 2840 },
    ] },
    { id: "s65", key: "maple-fang", level: 16, x: 880, y: 2620, members: [
      { id: "l81", key: "maple-fang", level: 16, x: 880, y: 2620 },
    ] },
    { id: "s66", key: "maple-fang", level: 16, x: 910, y: 2860, members: [
      { id: "l82", key: "maple-fang", level: 16, x: 840, y: 2860 },
      { id: "l83", key: "maple-fang", level: 16, x: 980, y: 2860 },
    ] },
    { id: "s67", key: "maple-fang", level: 16, x: 1190, y: 2700, members: [
      { id: "l84", key: "maple-fang", level: 16, x: 1260, y: 2700 },
      { id: "l85", key: "maple-fang", level: 16, x: 1120, y: 2700 },
    ] },
    { id: "s68", key: "maple-fang", level: 16, x: 1660, y: 2680, members: [
      { id: "l86", key: "maple-fang", level: 16, x: 1660, y: 2680 },
    ] },
    { id: "s69", key: "stairs-hidden-pear", level: 16, x: 1960, y: 2760, members: [
      { id: "l87", key: "stairs-hidden-pear", level: 16, x: 1960, y: 2760 },
    ] },
    { id: "s70", key: "stairs-hidden-pear", level: 16, x: 1980, y: 2480, members: [
      { id: "l88", key: "stairs-hidden-pear", level: 16, x: 1980, y: 2480 },
    ] },
    { id: "s71", key: "stairs-hidden-pear", level: 16, x: 2240, y: 2720, members: [
      { id: "l89", key: "stairs-hidden-pear", level: 16, x: 2240, y: 2720 },
    ] },
    { id: "s72", key: "log-grub", level: 14, x: 2680, y: 2520, members: [
      { id: "l90", key: "log-grub", level: 14, x: 2680, y: 2520 },
    ] },
    { id: "s73", key: "log-grub", level: 14, x: 3020, y: 2500, members: [
      { id: "l91", key: "log-grub", level: 14, x: 3020, y: 2500 },
    ] },
    { id: "s74", key: "log-grub", level: 14, x: 3080, y: 2770, members: [
      { id: "l92", key: "log-grub", level: 14, x: 3080, y: 2840 },
      { id: "l93", key: "log-grub", level: 14, x: 3080, y: 2700 },
    ] },
    { id: "s75", key: "log-grub", level: 14, x: 3460, y: 2780, members: [
      { id: "l94", key: "log-grub", level: 14, x: 3460, y: 2780 },
    ] },
    { id: "s76", key: "log-grub", level: 14, x: 3680, y: 2740, members: [
      { id: "l95", key: "log-grub", level: 14, x: 3680, y: 2740 },
    ] },
    { id: "s77", key: "log-grub", level: 14, x: 3880, y: 2400, members: [
      { id: "l96", key: "log-grub", level: 14, x: 3880, y: 2400 },
    ] },
    { id: "s78", key: "log-grub", level: 14, x: 3920, y: 2600, members: [
      { id: "l97", key: "log-grub", level: 14, x: 3920, y: 2600 },
    ] },
    { id: "s79", key: "longwing-hornet", level: 13, x: 4740, y: 2520, members: [
      { id: "l98", key: "longwing-hornet", level: 13, x: 4740, y: 2520 },
    ] },
    { id: "s80", key: "longwing-hornet", level: 13, x: 4860, y: 2220, members: [
      { id: "l99", key: "longwing-hornet", level: 13, x: 4860, y: 2220 },
    ] },
    { id: "s81", key: "longwing-hornet", level: 13, x: 5280, y: 2210, members: [
      { id: "l100", key: "longwing-hornet", level: 13, x: 5280, y: 2280 },
      { id: "l101", key: "longwing-hornet", level: 13, x: 5280, y: 2140 },
    ] },
    { id: "s82", key: "thorn-chestnut", level: 12, x: 6080, y: 2660, members: [
      { id: "l102", key: "thorn-chestnut", level: 12, x: 6080, y: 2660 },
    ] },
    { id: "s83", key: "thorn-chestnut", level: 12, x: 6160, y: 2280, members: [
      { id: "l103", key: "thorn-chestnut", level: 12, x: 6160, y: 2280 },
    ] },
    { id: "s84", key: "thorn-chestnut", level: 12, x: 6640, y: 2360, members: [
      { id: "l104", key: "thorn-chestnut", level: 12, x: 6640, y: 2360 },
    ] },
    { id: "s85", key: "thorn-chestnut", level: 12, x: 6900, y: 2480, members: [
      { id: "l105", key: "thorn-chestnut", level: 12, x: 6900, y: 2480 },
    ] },
    { id: "s86", key: "thorn-chestnut", level: 12, x: 7270, y: 2700, members: [
      { id: "l106", key: "thorn-chestnut", level: 12, x: 7300, y: 2760 },
      { id: "l107", key: "thorn-chestnut", level: 12, x: 7240, y: 2640 },
    ] },
    { id: "s87", key: "thorn-chestnut", level: 12, x: 7300, y: 2520, members: [
      { id: "l108", key: "thorn-chestnut", level: 12, x: 7300, y: 2520 },
    ] },
    { id: "s88", key: "maple-fang", level: 16, x: 600, y: 3080, members: [
      { id: "l109", key: "maple-fang", level: 16, x: 600, y: 3080 },
    ] },
    { id: "s89", key: "maple-fang", level: 16, x: 640, y: 3360, members: [
      { id: "l110", key: "maple-fang", level: 16, x: 640, y: 3360 },
    ] },
    { id: "s90", key: "maple-fang", level: 15, x: 1560, y: 3440, members: [
      { id: "l111", key: "maple-fang", level: 15, x: 1560, y: 3440 },
    ] },
    { id: "s91", key: "maple-fang", level: 16, x: 1800, y: 3450, members: [
      { id: "l112", key: "maple-fang", level: 16, x: 1800, y: 3520 },
      { id: "l113", key: "maple-fang", level: 16, x: 1800, y: 3380 },
    ] },
    { id: "s92", key: "maple-fang", level: 16, x: 1960, y: 3030, members: [
      { id: "l114", key: "maple-fang", level: 16, x: 1900, y: 3060 },
      { id: "l115", key: "maple-fang", level: 16, x: 2020, y: 3000 },
    ] },
    { id: "s93", key: "maple-fang", level: 16, x: 2240, y: 3550, members: [
      { id: "l116", key: "maple-fang", level: 16, x: 2300, y: 3520 },
      { id: "l117", key: "maple-fang", level: 16, x: 2180, y: 3580 },
    ] },
    { id: "s94", key: "stairs-hidden-pear", level: 16, x: 2420, y: 2900, members: [
      { id: "l118", key: "stairs-hidden-pear", level: 16, x: 2420, y: 2900 },
    ] },
    { id: "s95", key: "stairs-hidden-pear", level: 16, x: 2520, y: 3460, members: [
      { id: "l119", key: "stairs-hidden-pear", level: 16, x: 2520, y: 3460 },
    ] },
    { id: "s96", key: "maple-fang", level: 16, x: 2560, y: 3110, members: [
      { id: "l120", key: "maple-fang", level: 16, x: 2560, y: 3180 },
      { id: "l121", key: "maple-fang", level: 16, x: 2560, y: 3040 },
    ] },
    { id: "s97", key: "stairs-hidden-pear", level: 16, x: 2800, y: 3080, members: [
      { id: "l122", key: "stairs-hidden-pear", level: 16, x: 2800, y: 3080 },
    ] },
    { id: "s98", key: "log-grub", level: 14, x: 2820, y: 3480, members: [
      { id: "l123", key: "log-grub", level: 14, x: 2820, y: 3480 },
    ] },
    { id: "s99", key: "log-grub", level: 14, x: 3060, y: 3400, members: [
      { id: "l124", key: "log-grub", level: 14, x: 3060, y: 3400 },
    ] },
    { id: "s100", key: "log-grub", level: 14, x: 3180, y: 3140, members: [
      { id: "l125", key: "log-grub", level: 14, x: 3180, y: 3140 },
    ] },
    { id: "s101", key: "log-grub", level: 14, x: 3320, y: 2920, members: [
      { id: "l126", key: "log-grub", level: 14, x: 3320, y: 2920 },
    ] },
    { id: "s102", key: "log-grub", level: 14, x: 3820, y: 2940, members: [
      { id: "l127", key: "log-grub", level: 14, x: 3820, y: 2940 },
    ] },
    { id: "s103", key: "log-grub", level: 14, x: 4240, y: 3540, members: [
      { id: "l128", key: "log-grub", level: 14, x: 4240, y: 3540 },
    ] },
    { id: "s104", key: "longwing-hornet", level: 13, x: 4380, y: 3320, members: [
      { id: "l129", key: "longwing-hornet", level: 13, x: 4380, y: 3320 },
    ] },
    { id: "s105", key: "longwing-hornet", level: 13, x: 4680, y: 3480, members: [
      { id: "l130", key: "longwing-hornet", level: 13, x: 4680, y: 3480 },
    ] },
    { id: "s106", key: "longwing-hornet", level: 13, x: 4940, y: 3180, members: [
      { id: "l131", key: "longwing-hornet", level: 13, x: 4940, y: 3180 },
    ] },
    { id: "s107", key: "longwing-hornet", level: 13, x: 5130, y: 2880, members: [
      { id: "l132", key: "longwing-hornet", level: 13, x: 5060, y: 2880 },
      { id: "l133", key: "longwing-hornet", level: 13, x: 5200, y: 2880 },
    ] },
    { id: "s108", key: "longwing-hornet", level: 13, x: 5460, y: 3500, members: [
      { id: "l134", key: "longwing-hornet", level: 13, x: 5460, y: 3500 },
    ] },
    { id: "s109", key: "longwing-hornet", level: 13, x: 5640, y: 3240, members: [
      { id: "l135", key: "longwing-hornet", level: 13, x: 5640, y: 3240 },
    ] },
    { id: "s110", key: "longwing-hornet", level: 13, x: 5820, y: 3420, members: [
      { id: "l136", key: "longwing-hornet", level: 13, x: 5820, y: 3420 },
    ] },
    { id: "s111", key: "longwing-hornet", level: 13, x: 6080, y: 3540, members: [
      { id: "l137", key: "longwing-hornet", level: 13, x: 6080, y: 3540 },
    ] },
    { id: "s112", key: "longwing-hornet", level: 13, x: 5610, y: 3380, members: [
      { id: "l138", key: "longwing-hornet", level: 13, x: 5540, y: 3380 },
      { id: "l139", key: "longwing-hornet", level: 13, x: 5680, y: 3380 },
    ] },
    { id: "s113", key: "longwing-hornet", level: 13, x: 6640, y: 3120, members: [
      { id: "l140", key: "longwing-hornet", level: 13, x: 6640, y: 3120 },
    ] },
    { id: "s114", key: "thorn-chestnut", level: 12, x: 6900, y: 3060, members: [
      { id: "l141", key: "thorn-chestnut", level: 12, x: 6900, y: 3060 },
    ] },
    { id: "s115", key: "thorn-chestnut", level: 12, x: 6940, y: 3280, members: [
      { id: "l142", key: "thorn-chestnut", level: 12, x: 6940, y: 3280 },
    ] },
    { id: "s116", key: "thorn-chestnut", level: 12, x: 7100, y: 2880, members: [
      { id: "l143", key: "thorn-chestnut", level: 12, x: 7100, y: 2880 },
    ] },
    { id: "s117", key: "thorn-chestnut", level: 12, x: 7200, y: 3320, members: [
      { id: "l144", key: "thorn-chestnut", level: 12, x: 7200, y: 3320 },
    ] },
    { id: "s118", key: "thorn-chestnut", level: 12, x: 7440, y: 3000, members: [
      { id: "l145", key: "thorn-chestnut", level: 12, x: 7440, y: 3000 },
    ] },
    { id: "s119", key: "thorn-chestnut", level: 12, x: 7440, y: 3300, members: [
      { id: "l146", key: "thorn-chestnut", level: 12, x: 7440, y: 3300 },
    ] },
    { id: "s120", key: "maple-fang", level: 16, x: 480, y: 3920, members: [
      { id: "l147", key: "maple-fang", level: 16, x: 480, y: 3920 },
    ] },
    { id: "s121", key: "maple-fang", level: 16, x: 580, y: 3660, members: [
      { id: "l148", key: "maple-fang", level: 16, x: 580, y: 3660 },
    ] },
    { id: "s122", key: "maple-fang", level: 16, x: 760, y: 3920, members: [
      { id: "l149", key: "maple-fang", level: 16, x: 760, y: 3920 },
    ] },
    { id: "s123", key: "maple-fang", level: 15, x: 1020, y: 3620, members: [
      { id: "l150", key: "maple-fang", level: 15, x: 1020, y: 3620 },
    ] },
    { id: "s124", key: "maple-fang", level: 16, x: 1140, y: 3920, members: [
      { id: "l151", key: "maple-fang", level: 16, x: 1140, y: 3920 },
    ] },
    { id: "s125", key: "maple-fang", level: 16, x: 1420, y: 3830, members: [
      { id: "l152", key: "maple-fang", level: 16, x: 1420, y: 3900 },
      { id: "l153", key: "maple-fang", level: 16, x: 1420, y: 3760 },
    ] },
    { id: "s126", key: "maple-fang", level: 16, x: 1750, y: 3860, members: [
      { id: "l154", key: "maple-fang", level: 16, x: 1820, y: 3860 },
      { id: "l155", key: "maple-fang", level: 16, x: 1680, y: 3860 },
    ] },
    { id: "s127", key: "maple-fang", level: 16, x: 2150, y: 3800, members: [
      { id: "l156", key: "maple-fang", level: 16, x: 2080, y: 3800 },
      { id: "l157", key: "maple-fang", level: 16, x: 2220, y: 3800 },
    ] },
    { id: "s128", key: "maple-fang", level: 16, x: 2300, y: 3920, members: [
      { id: "l158", key: "maple-fang", level: 16, x: 2300, y: 3920 },
    ] },
    { id: "s129", key: "maple-fang", level: 16, x: 2580, y: 3780, members: [
      { id: "l159", key: "maple-fang", level: 16, x: 2580, y: 3780 },
    ] },
    { id: "s130", key: "log-grub", level: 14, x: 2840, y: 3920, members: [
      { id: "l160", key: "log-grub", level: 14, x: 2840, y: 3920 },
    ] },
    { id: "s131", key: "maple-fang", level: 16, x: 3060, y: 3700, members: [
      { id: "l161", key: "maple-fang", level: 16, x: 3060, y: 3700 },
    ] },
    { id: "s132", key: "log-grub", level: 14, x: 3260, y: 3600, members: [
      { id: "l162", key: "log-grub", level: 14, x: 3260, y: 3600 },
    ] },
    { id: "s133", key: "log-grub", level: 14, x: 3680, y: 3680, members: [
      { id: "l163", key: "log-grub", level: 14, x: 3680, y: 3680 },
    ] },
    { id: "s134", key: "longwing-hornet", level: 13, x: 3700, y: 3920, members: [
      { id: "l164", key: "longwing-hornet", level: 13, x: 3700, y: 3920 },
    ] },
    { id: "s135", key: "longwing-hornet", level: 13, x: 3940, y: 3850, members: [
      { id: "l165", key: "longwing-hornet", level: 13, x: 3940, y: 3920 },
      { id: "l166", key: "longwing-hornet", level: 13, x: 3940, y: 3780 },
    ] },
    { id: "s136", key: "longwing-hornet", level: 13, x: 4150, y: 3880, members: [
      { id: "l167", key: "longwing-hornet", level: 13, x: 4220, y: 3880 },
      { id: "l168", key: "longwing-hornet", level: 13, x: 4080, y: 3880 },
    ] },
    { id: "s137", key: "longwing-hornet", level: 13, x: 4610, y: 3880, members: [
      { id: "l169", key: "longwing-hornet", level: 13, x: 4680, y: 3880 },
      { id: "l170", key: "longwing-hornet", level: 13, x: 4540, y: 3880 },
    ] },
    { id: "s138", key: "longwing-hornet", level: 13, x: 5460, y: 3840, members: [
      { id: "l171", key: "longwing-hornet", level: 13, x: 5460, y: 3840 },
    ] },
    { id: "s139", key: "longwing-hornet", level: 13, x: 5760, y: 3920, members: [
      { id: "l172", key: "longwing-hornet", level: 13, x: 5760, y: 3920 },
    ] },
    { id: "s140", key: "longwing-hornet", level: 13, x: 5880, y: 3700, members: [
      { id: "l173", key: "longwing-hornet", level: 13, x: 5880, y: 3700 },
    ] },
    { id: "s141", key: "thorn-chestnut", level: 12, x: 6440, y: 3660, members: [
      { id: "l174", key: "thorn-chestnut", level: 12, x: 6440, y: 3660 },
    ] },
    { id: "s142", key: "longwing-hornet", level: 13, x: 6540, y: 3880, members: [
      { id: "l175", key: "longwing-hornet", level: 13, x: 6540, y: 3880 },
    ] },
    { id: "s143", key: "longwing-hornet", level: 13, x: 6940, y: 3920, members: [
      { id: "l176", key: "longwing-hornet", level: 13, x: 6940, y: 3920 },
    ] },
    { id: "s144", key: "thorn-chestnut", level: 12, x: 7100, y: 3620, members: [
      { id: "l177", key: "thorn-chestnut", level: 12, x: 7100, y: 3620 },
    ] },
  ],
  // pollen-bells-01: 134 ตัว (เดี่ยว 82 · คู่ 26) · รวมกับฝูง 109 = 243
  "pollen-bells-01": [
    { id: "s1", key: "acorn-beetle", level: 8, x: 580, y: 650, members: [
      { id: "l1", key: "acorn-beetle", level: 8, x: 580, y: 650 },
    ] },
    { id: "s2", key: "acorn-beetle", level: 8, x: 740, y: 530, members: [
      { id: "l2", key: "acorn-beetle", level: 8, x: 740, y: 530 },
    ] },
    { id: "s3", key: "acorn-beetle", level: 8, x: 960, y: 430, members: [
      { id: "l3", key: "acorn-beetle", level: 8, x: 960, y: 430 },
    ] },
    { id: "s4", key: "bank-finskip", level: 12, x: 1340, y: 370, members: [
      { id: "l4", key: "bank-finskip", level: 12, x: 1340, y: 370 },
    ] },
    { id: "s5", key: "acorn-beetle", level: 8, x: 1560, y: 330, members: [
      { id: "l5", key: "acorn-beetle", level: 8, x: 1560, y: 330 },
    ] },
    { id: "s6", key: "bank-finskip", level: 12, x: 1720, y: 490, members: [
      { id: "l6", key: "bank-finskip", level: 12, x: 1720, y: 490 },
    ] },
    { id: "s7", key: "bank-finskip", level: 12, x: 1950, y: 470, members: [
      { id: "l7", key: "bank-finskip", level: 12, x: 1980, y: 530 },
      { id: "l8", key: "bank-finskip", level: 12, x: 1920, y: 410 },
    ] },
    { id: "s8", key: "bank-finskip", level: 12, x: 2180, y: 650, members: [
      { id: "l9", key: "bank-finskip", level: 12, x: 2180, y: 650 },
    ] },
    { id: "s9", key: "bank-finskip", level: 12, x: 2420, y: 670, members: [
      { id: "l10", key: "bank-finskip", level: 12, x: 2420, y: 670 },
    ] },
    { id: "s10", key: "longwing-hornet", level: 11, x: 3320, y: 510, members: [
      { id: "l11", key: "longwing-hornet", level: 11, x: 3320, y: 510 },
    ] },
    { id: "s11", key: "longwing-hornet", level: 11, x: 3460, y: 690, members: [
      { id: "l12", key: "longwing-hornet", level: 11, x: 3460, y: 690 },
    ] },
    { id: "s12", key: "longwing-hornet", level: 11, x: 3930, y: 590, members: [
      { id: "l13", key: "longwing-hornet", level: 11, x: 3860, y: 590 },
      { id: "l14", key: "longwing-hornet", level: 11, x: 4000, y: 590 },
    ] },
    { id: "s13", key: "longwing-hornet", level: 12, x: 4160, y: 530, members: [
      { id: "l15", key: "longwing-hornet", level: 12, x: 4160, y: 530 },
    ] },
    { id: "s14", key: "longwing-hornet", level: 12, x: 4300, y: 330, members: [
      { id: "l16", key: "longwing-hornet", level: 12, x: 4300, y: 330 },
    ] },
    { id: "s15", key: "longwing-hornet", level: 12, x: 4370, y: 590, members: [
      { id: "l17", key: "longwing-hornet", level: 12, x: 4440, y: 590 },
      { id: "l18", key: "longwing-hornet", level: 12, x: 4300, y: 590 },
    ] },
    { id: "s16", key: "longwing-hornet", level: 12, x: 4770, y: 670, members: [
      { id: "l19", key: "longwing-hornet", level: 12, x: 4840, y: 670 },
      { id: "l20", key: "longwing-hornet", level: 12, x: 4700, y: 670 },
    ] },
    { id: "s17", key: "longwing-hornet", level: 12, x: 5160, y: 350, members: [
      { id: "l21", key: "longwing-hornet", level: 12, x: 5160, y: 350 },
    ] },
    { id: "s18", key: "rookie-goblin", level: 12, x: 5500, y: 330, members: [
      { id: "l22", key: "rookie-goblin", level: 12, x: 5500, y: 330 },
    ] },
    { id: "s19", key: "acorn-beetle", level: 8, x: 780, y: 330, members: [
      { id: "l23", key: "acorn-beetle", level: 8, x: 780, y: 330 },
    ] },
    { id: "s20", key: "acorn-beetle", level: 8, x: 380, y: 1350, members: [
      { id: "l24", key: "acorn-beetle", level: 8, x: 380, y: 1350 },
    ] },
    { id: "s21", key: "acorn-beetle", level: 8, x: 600, y: 1130, members: [
      { id: "l25", key: "acorn-beetle", level: 8, x: 600, y: 1130 },
    ] },
    { id: "s22", key: "acorn-beetle", level: 8, x: 780, y: 830, members: [
      { id: "l26", key: "acorn-beetle", level: 8, x: 780, y: 830 },
    ] },
    { id: "s23", key: "acorn-beetle", level: 8, x: 940, y: 1070, members: [
      { id: "l27", key: "acorn-beetle", level: 8, x: 940, y: 1070 },
    ] },
    { id: "s24", key: "acorn-beetle", level: 8, x: 1100, y: 790, members: [
      { id: "l28", key: "acorn-beetle", level: 8, x: 1100, y: 790 },
    ] },
    { id: "s25", key: "bank-finskip", level: 12, x: 1920, y: 770, members: [
      { id: "l29", key: "bank-finskip", level: 12, x: 1920, y: 770 },
    ] },
    { id: "s26", key: "bank-finskip", level: 12, x: 2370, y: 970, members: [
      { id: "l30", key: "bank-finskip", level: 12, x: 2440, y: 970 },
      { id: "l31", key: "bank-finskip", level: 12, x: 2300, y: 970 },
    ] },
    { id: "s27", key: "bank-finskip", level: 12, x: 2380, y: 1250, members: [
      { id: "l32", key: "bank-finskip", level: 12, x: 2380, y: 1250 },
    ] },
    { id: "s28", key: "bank-finskip", level: 12, x: 2660, y: 1120, members: [
      { id: "l33", key: "bank-finskip", level: 12, x: 2660, y: 1190 },
      { id: "l34", key: "bank-finskip", level: 12, x: 2660, y: 1050 },
    ] },
    { id: "s29", key: "longwing-hornet", level: 11, x: 2920, y: 1000, members: [
      { id: "l35", key: "longwing-hornet", level: 11, x: 2920, y: 1070 },
      { id: "l36", key: "longwing-hornet", level: 11, x: 2920, y: 930 },
    ] },
    { id: "s30", key: "longwing-hornet", level: 11, x: 2980, y: 1310, members: [
      { id: "l37", key: "longwing-hornet", level: 11, x: 2980, y: 1310 },
    ] },
    { id: "s31", key: "longwing-hornet", level: 11, x: 3160, y: 730, members: [
      { id: "l38", key: "longwing-hornet", level: 11, x: 3160, y: 730 },
    ] },
    { id: "s32", key: "longwing-hornet", level: 11, x: 3160, y: 970, members: [
      { id: "l39", key: "longwing-hornet", level: 11, x: 3160, y: 970 },
    ] },
    { id: "s33", key: "longwing-hornet", level: 11, x: 3370, y: 1010, members: [
      { id: "l40", key: "longwing-hornet", level: 11, x: 3420, y: 970 },
      { id: "l41", key: "longwing-hornet", level: 11, x: 3320, y: 1050 },
    ] },
    { id: "s34", key: "longwing-hornet", level: 11, x: 3660, y: 910, members: [
      { id: "l42", key: "longwing-hornet", level: 11, x: 3660, y: 910 },
    ] },
    { id: "s35", key: "longwing-hornet", level: 12, x: 3880, y: 1250, members: [
      { id: "l43", key: "longwing-hornet", level: 12, x: 3880, y: 1250 },
    ] },
    { id: "s36", key: "longwing-hornet", level: 12, x: 4120, y: 1390, members: [
      { id: "l44", key: "longwing-hornet", level: 12, x: 4120, y: 1390 },
    ] },
    { id: "s37", key: "longwing-hornet", level: 12, x: 4480, y: 830, members: [
      { id: "l45", key: "longwing-hornet", level: 12, x: 4480, y: 830 },
    ] },
    { id: "s38", key: "rookie-goblin", level: 12, x: 4680, y: 1030, members: [
      { id: "l46", key: "rookie-goblin", level: 12, x: 4680, y: 1030 },
    ] },
    { id: "s39", key: "longwing-hornet", level: 12, x: 4900, y: 980, members: [
      { id: "l47", key: "longwing-hornet", level: 12, x: 4900, y: 1050 },
      { id: "l48", key: "longwing-hornet", level: 12, x: 4900, y: 910 },
    ] },
    { id: "s40", key: "rookie-goblin", level: 12, x: 5010, y: 1270, members: [
      { id: "l49", key: "rookie-goblin", level: 12, x: 5040, y: 1330 },
      { id: "l50", key: "rookie-goblin", level: 12, x: 4980, y: 1210 },
    ] },
    { id: "s41", key: "longwing-hornet", level: 12, x: 5540, y: 1010, members: [
      { id: "l51", key: "longwing-hornet", level: 12, x: 5540, y: 1010 },
    ] },
    { id: "s42", key: "rookie-goblin", level: 12, x: 4800, y: 1290, members: [
      { id: "l52", key: "rookie-goblin", level: 12, x: 4800, y: 1290 },
    ] },
    { id: "s43", key: "rookie-goblin", level: 12, x: 4030, y: 330, members: [
      { id: "l53", key: "rookie-goblin", level: 12, x: 4100, y: 330 },
      { id: "l54", key: "rookie-goblin", level: 12, x: 3960, y: 330 },
    ] },
    { id: "s44", key: "rookie-goblin", level: 12, x: 5600, y: 1210, members: [
      { id: "l55", key: "rookie-goblin", level: 12, x: 5600, y: 1210 },
    ] },
    { id: "s45", key: "rookie-goblin", level: 12, x: 5690, y: 810, members: [
      { id: "l56", key: "rookie-goblin", level: 12, x: 5760, y: 810 },
      { id: "l57", key: "rookie-goblin", level: 12, x: 5620, y: 810 },
    ] },
    { id: "s46", key: "rookie-goblin", level: 12, x: 5820, y: 1030, members: [
      { id: "l58", key: "rookie-goblin", level: 12, x: 5820, y: 1030 },
    ] },
    { id: "s47", key: "acorn-beetle", level: 9, x: 380, y: 2150, members: [
      { id: "l59", key: "acorn-beetle", level: 9, x: 380, y: 2150 },
    ] },
    { id: "s48", key: "acorn-beetle", level: 8, x: 420, y: 1730, members: [
      { id: "l60", key: "acorn-beetle", level: 8, x: 420, y: 1730 },
    ] },
    { id: "s49", key: "acorn-beetle", level: 8, x: 540, y: 1530, members: [
      { id: "l61", key: "acorn-beetle", level: 8, x: 540, y: 1530 },
    ] },
    { id: "s50", key: "acorn-beetle", level: 8, x: 600, y: 2070, members: [
      { id: "l62", key: "acorn-beetle", level: 8, x: 600, y: 2070 },
    ] },
    { id: "s51", key: "acorn-beetle", level: 8, x: 800, y: 1810, members: [
      { id: "l63", key: "acorn-beetle", level: 8, x: 800, y: 1810 },
    ] },
    { id: "s52", key: "bank-finskip", level: 12, x: 1830, y: 2090, members: [
      { id: "l64", key: "bank-finskip", level: 12, x: 1900, y: 2090 },
      { id: "l65", key: "bank-finskip", level: 12, x: 1760, y: 2090 },
    ] },
    { id: "s53", key: "bank-finskip", level: 12, x: 2480, y: 1870, members: [
      { id: "l66", key: "bank-finskip", level: 12, x: 2480, y: 1870 },
    ] },
    { id: "s54", key: "thorn-chestnut", level: 10, x: 2380, y: 2340, members: [
      { id: "l67", key: "thorn-chestnut", level: 10, x: 2380, y: 2410 },
      { id: "l68", key: "thorn-chestnut", level: 10, x: 2380, y: 2270 },
    ] },
    { id: "s55", key: "bank-finskip", level: 12, x: 2460, y: 2150, members: [
      { id: "l69", key: "bank-finskip", level: 12, x: 2460, y: 2150 },
    ] },
    { id: "s56", key: "longwing-hornet", level: 11, x: 2790, y: 1610, members: [
      { id: "l70", key: "longwing-hornet", level: 11, x: 2820, y: 1550 },
      { id: "l71", key: "longwing-hornet", level: 11, x: 2760, y: 1670 },
    ] },
    { id: "s57", key: "thorn-chestnut", level: 10, x: 2820, y: 1850, members: [
      { id: "l72", key: "thorn-chestnut", level: 10, x: 2820, y: 1850 },
    ] },
    { id: "s58", key: "longwing-hornet", level: 12, x: 3700, y: 1700, members: [
      { id: "l73", key: "longwing-hornet", level: 12, x: 3700, y: 1630 },
      { id: "l74", key: "longwing-hornet", level: 12, x: 3700, y: 1770 },
    ] },
    { id: "s59", key: "longwing-hornet", level: 12, x: 4100, y: 1630, members: [
      { id: "l75", key: "longwing-hornet", level: 12, x: 4100, y: 1630 },
    ] },
    { id: "s60", key: "rookie-goblin", level: 12, x: 4260, y: 1890, members: [
      { id: "l76", key: "rookie-goblin", level: 12, x: 4260, y: 1890 },
    ] },
    { id: "s61", key: "thorn-chestnut", level: 11, x: 4300, y: 2150, members: [
      { id: "l77", key: "thorn-chestnut", level: 11, x: 4300, y: 2150 },
    ] },
    { id: "s62", key: "rookie-goblin", level: 12, x: 4320, y: 1650, members: [
      { id: "l78", key: "rookie-goblin", level: 12, x: 4320, y: 1650 },
    ] },
    { id: "s63", key: "rookie-goblin", level: 12, x: 4560, y: 1870, members: [
      { id: "l79", key: "rookie-goblin", level: 12, x: 4560, y: 1870 },
    ] },
    { id: "s64", key: "rookie-goblin", level: 12, x: 4720, y: 2110, members: [
      { id: "l80", key: "rookie-goblin", level: 12, x: 4720, y: 2110 },
    ] },
    { id: "s65", key: "rookie-goblin", level: 12, x: 4810, y: 1570, members: [
      { id: "l81", key: "rookie-goblin", level: 12, x: 4880, y: 1570 },
      { id: "l82", key: "rookie-goblin", level: 12, x: 4740, y: 1570 },
    ] },
    { id: "s66", key: "rookie-goblin", level: 12, x: 4920, y: 1850, members: [
      { id: "l83", key: "rookie-goblin", level: 12, x: 4920, y: 1850 },
    ] },
    { id: "s67", key: "rookie-goblin", level: 12, x: 5440, y: 2050, members: [
      { id: "l84", key: "rookie-goblin", level: 12, x: 5440, y: 2050 },
    ] },
    { id: "s68", key: "rookie-goblin", level: 12, x: 5760, y: 2130, members: [
      { id: "l85", key: "rookie-goblin", level: 12, x: 5760, y: 2130 },
    ] },
    { id: "s69", key: "acorn-beetle", level: 9, x: 760, y: 2410, members: [
      { id: "l86", key: "acorn-beetle", level: 9, x: 760, y: 2410 },
    ] },
    { id: "s70", key: "bank-finskip", level: 12, x: 780, y: 2690, members: [
      { id: "l87", key: "bank-finskip", level: 12, x: 780, y: 2690 },
    ] },
    { id: "s71", key: "acorn-beetle", level: 9, x: 1020, y: 2810, members: [
      { id: "l88", key: "acorn-beetle", level: 9, x: 1020, y: 2810 },
    ] },
    { id: "s72", key: "acorn-beetle", level: 9, x: 1060, y: 2570, members: [
      { id: "l89", key: "acorn-beetle", level: 9, x: 1060, y: 2570 },
    ] },
    { id: "s73", key: "bank-finskip", level: 12, x: 1280, y: 2430, members: [
      { id: "l90", key: "bank-finskip", level: 12, x: 1280, y: 2430 },
    ] },
    { id: "s74", key: "bank-finskip", level: 12, x: 1300, y: 2740, members: [
      { id: "l91", key: "bank-finskip", level: 12, x: 1300, y: 2810 },
      { id: "l92", key: "bank-finskip", level: 12, x: 1300, y: 2670 },
    ] },
    { id: "s75", key: "bank-finskip", level: 12, x: 1420, y: 2230, members: [
      { id: "l93", key: "bank-finskip", level: 12, x: 1420, y: 2230 },
    ] },
    { id: "s76", key: "thorn-chestnut", level: 10, x: 1920, y: 2750, members: [
      { id: "l94", key: "thorn-chestnut", level: 10, x: 1920, y: 2750 },
    ] },
    { id: "s77", key: "bank-finskip", level: 12, x: 1940, y: 2410, members: [
      { id: "l95", key: "bank-finskip", level: 12, x: 1940, y: 2410 },
    ] },
    { id: "s78", key: "thorn-chestnut", level: 10, x: 2140, y: 2590, members: [
      { id: "l96", key: "thorn-chestnut", level: 10, x: 2140, y: 2590 },
    ] },
    { id: "s79", key: "bank-finskip", level: 12, x: 2160, y: 2250, members: [
      { id: "l97", key: "bank-finskip", level: 12, x: 2160, y: 2250 },
    ] },
    { id: "s80", key: "thorn-chestnut", level: 10, x: 2520, y: 2560, members: [
      { id: "l98", key: "thorn-chestnut", level: 10, x: 2520, y: 2630 },
      { id: "l99", key: "thorn-chestnut", level: 10, x: 2520, y: 2490 },
    ] },
    { id: "s81", key: "thorn-chestnut", level: 10, x: 2860, y: 2580, members: [
      { id: "l100", key: "thorn-chestnut", level: 10, x: 2860, y: 2650 },
      { id: "l101", key: "thorn-chestnut", level: 10, x: 2860, y: 2510 },
    ] },
    { id: "s82", key: "thorn-chestnut", level: 10, x: 3040, y: 2170, members: [
      { id: "l102", key: "thorn-chestnut", level: 10, x: 3040, y: 2170 },
    ] },
    { id: "s83", key: "thorn-chestnut", level: 11, x: 3080, y: 2450, members: [
      { id: "l103", key: "thorn-chestnut", level: 11, x: 3080, y: 2450 },
    ] },
    { id: "s84", key: "thorn-chestnut", level: 11, x: 3240, y: 2720, members: [
      { id: "l104", key: "thorn-chestnut", level: 11, x: 3180, y: 2690 },
      { id: "l105", key: "thorn-chestnut", level: 11, x: 3300, y: 2750 },
    ] },
    { id: "s85", key: "thorn-chestnut", level: 11, x: 3300, y: 2450, members: [
      { id: "l106", key: "thorn-chestnut", level: 11, x: 3300, y: 2450 },
    ] },
    { id: "s86", key: "thorn-chestnut", level: 11, x: 3420, y: 2670, members: [
      { id: "l107", key: "thorn-chestnut", level: 11, x: 3420, y: 2670 },
    ] },
    { id: "s87", key: "thorn-chestnut", level: 11, x: 3580, y: 2470, members: [
      { id: "l108", key: "thorn-chestnut", level: 11, x: 3580, y: 2470 },
    ] },
    { id: "s88", key: "thorn-chestnut", level: 11, x: 3800, y: 2230, members: [
      { id: "l109", key: "thorn-chestnut", level: 11, x: 3800, y: 2230 },
    ] },
    { id: "s89", key: "thorn-chestnut", level: 11, x: 3990, y: 2170, members: [
      { id: "l110", key: "thorn-chestnut", level: 11, x: 4060, y: 2170 },
      { id: "l111", key: "thorn-chestnut", level: 11, x: 3920, y: 2170 },
    ] },
    { id: "s90", key: "thorn-chestnut", level: 11, x: 4160, y: 2370, members: [
      { id: "l112", key: "thorn-chestnut", level: 11, x: 4160, y: 2370 },
    ] },
    { id: "s91", key: "thorn-chestnut", level: 11, x: 4180, y: 2790, members: [
      { id: "l113", key: "thorn-chestnut", level: 11, x: 4180, y: 2790 },
    ] },
    { id: "s92", key: "thorn-chestnut", level: 11, x: 4280, y: 2570, members: [
      { id: "l114", key: "thorn-chestnut", level: 11, x: 4280, y: 2570 },
    ] },
    { id: "s93", key: "longwing-hornet", level: 12, x: 4500, y: 2810, members: [
      { id: "l115", key: "longwing-hornet", level: 12, x: 4500, y: 2810 },
    ] },
    { id: "s94", key: "rookie-goblin", level: 12, x: 4840, y: 2330, members: [
      { id: "l116", key: "rookie-goblin", level: 12, x: 4840, y: 2330 },
    ] },
    { id: "s95", key: "rookie-goblin", level: 12, x: 4900, y: 2650, members: [
      { id: "l117", key: "rookie-goblin", level: 12, x: 4900, y: 2650 },
    ] },
    { id: "s96", key: "rookie-goblin", level: 12, x: 5240, y: 2500, members: [
      { id: "l118", key: "rookie-goblin", level: 12, x: 5240, y: 2570 },
      { id: "l119", key: "rookie-goblin", level: 12, x: 5240, y: 2430 },
    ] },
    { id: "s97", key: "rookie-goblin", level: 12, x: 5500, y: 2760, members: [
      { id: "l120", key: "rookie-goblin", level: 12, x: 5500, y: 2830 },
      { id: "l121", key: "rookie-goblin", level: 12, x: 5500, y: 2690 },
    ] },
    { id: "s98", key: "rookie-goblin", level: 12, x: 5560, y: 2350, members: [
      { id: "l122", key: "rookie-goblin", level: 12, x: 5560, y: 2350 },
    ] },
    { id: "s99", key: "bank-finskip", level: 12, x: 1480, y: 3110, members: [
      { id: "l123", key: "bank-finskip", level: 12, x: 1480, y: 3110 },
    ] },
    { id: "s100", key: "acorn-beetle", level: 8, x: 1620, y: 2910, members: [
      { id: "l124", key: "acorn-beetle", level: 8, x: 1620, y: 2910 },
    ] },
    { id: "s101", key: "thorn-chestnut", level: 10, x: 2200, y: 3150, members: [
      { id: "l125", key: "thorn-chestnut", level: 10, x: 2200, y: 3150 },
    ] },
    { id: "s102", key: "thorn-chestnut", level: 10, x: 2280, y: 2910, members: [
      { id: "l126", key: "thorn-chestnut", level: 10, x: 2280, y: 2910 },
    ] },
    { id: "s103", key: "thorn-chestnut", level: 11, x: 3580, y: 3030, members: [
      { id: "l127", key: "thorn-chestnut", level: 11, x: 3580, y: 3030 },
    ] },
    { id: "s104", key: "thorn-chestnut", level: 11, x: 3800, y: 2890, members: [
      { id: "l128", key: "thorn-chestnut", level: 11, x: 3800, y: 2890 },
    ] },
    { id: "s105", key: "thorn-chestnut", level: 11, x: 3820, y: 3130, members: [
      { id: "l129", key: "thorn-chestnut", level: 11, x: 3820, y: 3130 },
    ] },
    { id: "s106", key: "rookie-goblin", level: 12, x: 5070, y: 3090, members: [
      { id: "l130", key: "rookie-goblin", level: 12, x: 5100, y: 3150 },
      { id: "l131", key: "rookie-goblin", level: 12, x: 5040, y: 3030 },
    ] },
    { id: "s107", key: "rookie-goblin", level: 12, x: 5200, y: 2880, members: [
      { id: "l132", key: "rookie-goblin", level: 12, x: 5200, y: 2950 },
      { id: "l133", key: "rookie-goblin", level: 12, x: 5200, y: 2810 },
    ] },
    { id: "s108", key: "rookie-goblin", level: 12, x: 5580, y: 3110, members: [
      { id: "l134", key: "rookie-goblin", level: 12, x: 5580, y: 3110 },
    ] },
  ],
  // shadowveil-pavilion-01: 154 ตัว (เดี่ยว 102 · คู่ 26) · รวมกับฝูง 124 = 278
  "shadowveil-pavilion-01": [
    { id: "s1", key: "grove-heartroot-wraith", level: 42, x: 1500, y: 420, members: [
      { id: "l1", key: "grove-heartroot-wraith", level: 42, x: 1500, y: 420 },
    ] },
    { id: "s2", key: "grove-birch-whistler", level: 40, x: 4660, y: 420, members: [
      { id: "l2", key: "grove-birch-whistler", level: 40, x: 4660, y: 420 },
    ] },
    { id: "s3", key: "grove-amber-cleft", level: 39, x: 6560, y: 600, members: [
      { id: "l3", key: "grove-amber-cleft", level: 39, x: 6560, y: 600 },
    ] },
    { id: "s4", key: "grove-amber-cleft", level: 39, x: 7440, y: 660, members: [
      { id: "l4", key: "grove-amber-cleft", level: 39, x: 7440, y: 660 },
    ] },
    { id: "s5", key: "grove-birch-whistler", level: 40, x: 700, y: 1220, members: [
      { id: "l5", key: "grove-birch-whistler", level: 40, x: 700, y: 1220 },
    ] },
    { id: "s6", key: "grove-birch-whistler", level: 40, x: 1980, y: 980, members: [
      { id: "l6", key: "grove-birch-whistler", level: 40, x: 1980, y: 980 },
    ] },
    { id: "s7", key: "grove-heartroot-wraith", level: 42, x: 2460, y: 900, members: [
      { id: "l7", key: "grove-heartroot-wraith", level: 42, x: 2460, y: 900 },
    ] },
    { id: "s8", key: "grove-cinder-stag", level: 41, x: 4640, y: 860, members: [
      { id: "l8", key: "grove-cinder-stag", level: 41, x: 4640, y: 860 },
    ] },
    { id: "s9", key: "grove-cinder-stag", level: 40, x: 5120, y: 1380, members: [
      { id: "l9", key: "grove-cinder-stag", level: 40, x: 5120, y: 1380 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 40, x: 5300, y: 840, members: [
      { id: "l10", key: "grove-birch-whistler", level: 40, x: 5300, y: 840 },
    ] },
    { id: "s11", key: "grove-cinder-stag", level: 41, x: 5360, y: 1340, members: [
      { id: "l11", key: "grove-cinder-stag", level: 41, x: 5360, y: 1340 },
    ] },
    { id: "s12", key: "grove-cinder-stag", level: 41, x: 5380, y: 1030, members: [
      { id: "l12", key: "grove-cinder-stag", level: 41, x: 5380, y: 1100 },
      { id: "l13", key: "grove-cinder-stag", level: 41, x: 5380, y: 960 },
    ] },
    { id: "s13", key: "grove-cinder-stag", level: 41, x: 5960, y: 950, members: [
      { id: "l14", key: "grove-cinder-stag", level: 41, x: 5960, y: 1020 },
      { id: "l15", key: "grove-cinder-stag", level: 41, x: 5960, y: 880 },
    ] },
    { id: "s14", key: "grove-cinder-stag", level: 41, x: 6060, y: 780, members: [
      { id: "l16", key: "grove-cinder-stag", level: 41, x: 6060, y: 780 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 39, x: 6440, y: 1330, members: [
      { id: "l17", key: "grove-amber-cleft", level: 39, x: 6380, y: 1360 },
      { id: "l18", key: "grove-amber-cleft", level: 39, x: 6500, y: 1300 },
    ] },
    { id: "s16", key: "grove-amber-cleft", level: 39, x: 7040, y: 740, members: [
      { id: "l19", key: "grove-amber-cleft", level: 39, x: 7040, y: 740 },
    ] },
    { id: "s17", key: "grove-amber-cleft", level: 39, x: 7040, y: 1220, members: [
      { id: "l20", key: "grove-amber-cleft", level: 39, x: 7040, y: 1220 },
    ] },
    { id: "s18", key: "grove-amber-cleft", level: 39, x: 7060, y: 980, members: [
      { id: "l21", key: "grove-amber-cleft", level: 39, x: 7060, y: 980 },
    ] },
    { id: "s19", key: "grove-amber-cleft", level: 39, x: 7260, y: 840, members: [
      { id: "l22", key: "grove-amber-cleft", level: 39, x: 7260, y: 840 },
    ] },
    { id: "s20", key: "grove-amber-cleft", level: 39, x: 7820, y: 760, members: [
      { id: "l23", key: "grove-amber-cleft", level: 39, x: 7820, y: 760 },
    ] },
    { id: "s21", key: "grove-amber-cleft", level: 39, x: 8200, y: 1360, members: [
      { id: "l24", key: "grove-amber-cleft", level: 39, x: 8200, y: 1360 },
    ] },
    { id: "s22", key: "grove-heartroot-wraith", level: 42, x: 440, y: 1500, members: [
      { id: "l25", key: "grove-heartroot-wraith", level: 42, x: 440, y: 1500 },
    ] },
    { id: "s23", key: "grove-heartroot-wraith", level: 42, x: 1440, y: 2100, members: [
      { id: "l26", key: "grove-heartroot-wraith", level: 42, x: 1440, y: 2100 },
    ] },
    { id: "s24", key: "grove-heartroot-wraith", level: 42, x: 1450, y: 1880, members: [
      { id: "l27", key: "grove-heartroot-wraith", level: 42, x: 1380, y: 1880 },
      { id: "l28", key: "grove-heartroot-wraith", level: 42, x: 1520, y: 1880 },
    ] },
    { id: "s25", key: "grove-heartroot-wraith", level: 42, x: 1660, y: 1880, members: [
      { id: "l29", key: "grove-heartroot-wraith", level: 42, x: 1660, y: 1880 },
    ] },
    { id: "s26", key: "grove-birch-whistler", level: 40, x: 2180, y: 1680, members: [
      { id: "l30", key: "grove-birch-whistler", level: 40, x: 2180, y: 1680 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 40, x: 2390, y: 1880, members: [
      { id: "l31", key: "grove-birch-whistler", level: 40, x: 2460, y: 1880 },
      { id: "l32", key: "grove-birch-whistler", level: 40, x: 2320, y: 1880 },
    ] },
    { id: "s28", key: "grove-heartroot-wraith", level: 41, x: 2580, y: 2080, members: [
      { id: "l33", key: "grove-heartroot-wraith", level: 41, x: 2580, y: 2080 },
    ] },
    { id: "s29", key: "grove-birch-whistler", level: 40, x: 2620, y: 1560, members: [
      { id: "l34", key: "grove-birch-whistler", level: 40, x: 2620, y: 1560 },
    ] },
    { id: "s30", key: "grove-heartroot-wraith", level: 41, x: 2800, y: 2020, members: [
      { id: "l35", key: "grove-heartroot-wraith", level: 41, x: 2800, y: 2020 },
    ] },
    { id: "s31", key: "grove-birch-whistler", level: 40, x: 3260, y: 2020, members: [
      { id: "l36", key: "grove-birch-whistler", level: 40, x: 3260, y: 2020 },
    ] },
    { id: "s32", key: "grove-birch-whistler", level: 40, x: 3480, y: 2070, members: [
      { id: "l37", key: "grove-birch-whistler", level: 40, x: 3480, y: 2140 },
      { id: "l38", key: "grove-birch-whistler", level: 40, x: 3480, y: 2000 },
    ] },
    { id: "s33", key: "grove-heartroot-wraith", level: 41, x: 3780, y: 2080, members: [
      { id: "l39", key: "grove-heartroot-wraith", level: 41, x: 3780, y: 2080 },
    ] },
    { id: "s34", key: "grove-cinder-stag", level: 40, x: 4080, y: 2100, members: [
      { id: "l40", key: "grove-cinder-stag", level: 40, x: 4080, y: 2100 },
    ] },
    { id: "s35", key: "grove-cinder-stag", level: 40, x: 4320, y: 1900, members: [
      { id: "l41", key: "grove-cinder-stag", level: 40, x: 4320, y: 1900 },
    ] },
    { id: "s36", key: "grove-cinder-stag", level: 40, x: 4480, y: 2080, members: [
      { id: "l42", key: "grove-cinder-stag", level: 40, x: 4480, y: 2080 },
    ] },
    { id: "s37", key: "grove-birch-whistler", level: 40, x: 4580, y: 1660, members: [
      { id: "l43", key: "grove-birch-whistler", level: 40, x: 4580, y: 1660 },
    ] },
    { id: "s38", key: "grove-cinder-stag", level: 40, x: 4660, y: 1880, members: [
      { id: "l44", key: "grove-cinder-stag", level: 40, x: 4660, y: 1880 },
    ] },
    { id: "s39", key: "grove-cinder-stag", level: 40, x: 4780, y: 2080, members: [
      { id: "l45", key: "grove-cinder-stag", level: 40, x: 4780, y: 2080 },
    ] },
    { id: "s40", key: "grove-cinder-stag", level: 40, x: 4900, y: 1780, members: [
      { id: "l46", key: "grove-cinder-stag", level: 40, x: 4900, y: 1780 },
    ] },
    { id: "s41", key: "grove-cinder-stag", level: 40, x: 5000, y: 2020, members: [
      { id: "l47", key: "grove-cinder-stag", level: 40, x: 5000, y: 2020 },
    ] },
    { id: "s42", key: "grove-cinder-stag", level: 40, x: 5200, y: 2140, members: [
      { id: "l48", key: "grove-cinder-stag", level: 40, x: 5200, y: 2140 },
    ] },
    { id: "s43", key: "grove-cinder-stag", level: 40, x: 5280, y: 1720, members: [
      { id: "l49", key: "grove-cinder-stag", level: 40, x: 5280, y: 1720 },
    ] },
    { id: "s44", key: "grove-amber-cleft", level: 39, x: 7260, y: 1440, members: [
      { id: "l50", key: "grove-amber-cleft", level: 39, x: 7260, y: 1440 },
    ] },
    { id: "s45", key: "grove-amber-cleft", level: 39, x: 8320, y: 1920, members: [
      { id: "l51", key: "grove-amber-cleft", level: 39, x: 8320, y: 1920 },
    ] },
    { id: "s46", key: "grove-amber-cleft", level: 39, x: 8440, y: 1470, members: [
      { id: "l52", key: "grove-amber-cleft", level: 39, x: 8500, y: 1440 },
      { id: "l53", key: "grove-amber-cleft", level: 39, x: 8380, y: 1500 },
    ] },
    { id: "s47", key: "grove-birch-whistler", level: 40, x: 920, y: 2700, members: [
      { id: "l54", key: "grove-birch-whistler", level: 40, x: 920, y: 2700 },
    ] },
    { id: "s48", key: "grove-heartroot-wraith", level: 42, x: 1020, y: 2420, members: [
      { id: "l55", key: "grove-heartroot-wraith", level: 42, x: 1020, y: 2420 },
    ] },
    { id: "s49", key: "grove-birch-whistler", level: 40, x: 1160, y: 2760, members: [
      { id: "l56", key: "grove-birch-whistler", level: 40, x: 1160, y: 2760 },
    ] },
    { id: "s50", key: "grove-birch-whistler", level: 40, x: 1200, y: 2220, members: [
      { id: "l57", key: "grove-birch-whistler", level: 40, x: 1200, y: 2220 },
    ] },
    { id: "s51", key: "grove-heartroot-wraith", level: 42, x: 1300, y: 2540, members: [
      { id: "l58", key: "grove-heartroot-wraith", level: 42, x: 1300, y: 2540 },
    ] },
    { id: "s52", key: "grove-heartroot-wraith", level: 42, x: 1560, y: 2380, members: [
      { id: "l59", key: "grove-heartroot-wraith", level: 42, x: 1560, y: 2380 },
    ] },
    { id: "s53", key: "grove-birch-whistler", level: 40, x: 2700, y: 2840, members: [
      { id: "l60", key: "grove-birch-whistler", level: 40, x: 2700, y: 2840 },
    ] },
    { id: "s54", key: "grove-birch-whistler", level: 40, x: 3000, y: 2700, members: [
      { id: "l61", key: "grove-birch-whistler", level: 40, x: 3000, y: 2700 },
    ] },
    { id: "s55", key: "grove-cinder-stag", level: 40, x: 3220, y: 2750, members: [
      { id: "l62", key: "grove-cinder-stag", level: 40, x: 3220, y: 2820 },
      { id: "l63", key: "grove-cinder-stag", level: 40, x: 3220, y: 2680 },
    ] },
    { id: "s56", key: "grove-cinder-stag", level: 40, x: 5840, y: 2560, members: [
      { id: "l64", key: "grove-cinder-stag", level: 40, x: 5840, y: 2560 },
    ] },
    { id: "s57", key: "grove-amber-cleft", level: 39, x: 6140, y: 2440, members: [
      { id: "l65", key: "grove-amber-cleft", level: 39, x: 6140, y: 2440 },
    ] },
    { id: "s58", key: "grove-amber-cleft", level: 39, x: 6520, y: 2780, members: [
      { id: "l66", key: "grove-amber-cleft", level: 39, x: 6520, y: 2780 },
    ] },
    { id: "s59", key: "grove-amber-cleft", level: 39, x: 6680, y: 2600, members: [
      { id: "l67", key: "grove-amber-cleft", level: 39, x: 6680, y: 2600 },
    ] },
    { id: "s60", key: "grove-amber-cleft", level: 39, x: 7360, y: 2770, members: [
      { id: "l68", key: "grove-amber-cleft", level: 39, x: 7360, y: 2840 },
      { id: "l69", key: "grove-amber-cleft", level: 39, x: 7360, y: 2700 },
    ] },
    { id: "s61", key: "grove-amber-cleft", level: 39, x: 7610, y: 2600, members: [
      { id: "l70", key: "grove-amber-cleft", level: 39, x: 7540, y: 2600 },
      { id: "l71", key: "grove-amber-cleft", level: 39, x: 7680, y: 2600 },
    ] },
    { id: "s62", key: "grove-amber-cleft", level: 39, x: 7700, y: 2800, members: [
      { id: "l72", key: "grove-amber-cleft", level: 39, x: 7700, y: 2800 },
    ] },
    { id: "s63", key: "grove-amber-cleft", level: 39, x: 7960, y: 2530, members: [
      { id: "l73", key: "grove-amber-cleft", level: 39, x: 7960, y: 2600 },
      { id: "l74", key: "grove-amber-cleft", level: 39, x: 7960, y: 2460 },
    ] },
    { id: "s64", key: "grove-amber-cleft", level: 39, x: 8540, y: 2660, members: [
      { id: "l75", key: "grove-amber-cleft", level: 39, x: 8540, y: 2660 },
    ] },
    { id: "s65", key: "grove-birch-whistler", level: 40, x: 600, y: 3160, members: [
      { id: "l76", key: "grove-birch-whistler", level: 40, x: 600, y: 3160 },
    ] },
    { id: "s66", key: "grove-timber-sawyer", level: 39, x: 700, y: 3460, members: [
      { id: "l77", key: "grove-timber-sawyer", level: 39, x: 700, y: 3460 },
    ] },
    { id: "s67", key: "grove-heartroot-wraith", level: 42, x: 880, y: 3220, members: [
      { id: "l78", key: "grove-heartroot-wraith", level: 42, x: 880, y: 3220 },
    ] },
    { id: "s68", key: "grove-birch-whistler", level: 40, x: 960, y: 2940, members: [
      { id: "l79", key: "grove-birch-whistler", level: 40, x: 960, y: 2940 },
    ] },
    { id: "s69", key: "grove-heartroot-wraith", level: 42, x: 1140, y: 3360, members: [
      { id: "l80", key: "grove-heartroot-wraith", level: 42, x: 1140, y: 3360 },
    ] },
    { id: "s70", key: "grove-heartroot-wraith", level: 42, x: 1160, y: 3010, members: [
      { id: "l81", key: "grove-heartroot-wraith", level: 42, x: 1160, y: 3080 },
      { id: "l82", key: "grove-heartroot-wraith", level: 42, x: 1160, y: 2940 },
    ] },
    { id: "s71", key: "grove-birch-whistler", level: 40, x: 2680, y: 3060, members: [
      { id: "l83", key: "grove-birch-whistler", level: 40, x: 2680, y: 3060 },
    ] },
    { id: "s72", key: "grove-cinder-stag", level: 40, x: 2700, y: 3310, members: [
      { id: "l84", key: "grove-cinder-stag", level: 40, x: 2700, y: 3380 },
      { id: "l85", key: "grove-cinder-stag", level: 40, x: 2700, y: 3240 },
    ] },
    { id: "s73", key: "grove-birch-whistler", level: 40, x: 2920, y: 2880, members: [
      { id: "l86", key: "grove-birch-whistler", level: 40, x: 2920, y: 2880 },
    ] },
    { id: "s74", key: "grove-cinder-stag", level: 40, x: 2980, y: 3120, members: [
      { id: "l87", key: "grove-cinder-stag", level: 40, x: 2980, y: 3120 },
    ] },
    { id: "s75", key: "grove-birch-whistler", level: 40, x: 3160, y: 3050, members: [
      { id: "l88", key: "grove-birch-whistler", level: 40, x: 3200, y: 3100 },
      { id: "l89", key: "grove-birch-whistler", level: 40, x: 3120, y: 3000 },
    ] },
    { id: "s76", key: "grove-cinder-stag", level: 40, x: 5460, y: 3000, members: [
      { id: "l90", key: "grove-cinder-stag", level: 40, x: 5460, y: 3000 },
    ] },
    { id: "s77", key: "grove-cinder-stag", level: 40, x: 5520, y: 3190, members: [
      { id: "l91", key: "grove-cinder-stag", level: 40, x: 5520, y: 3260 },
      { id: "l92", key: "grove-cinder-stag", level: 40, x: 5520, y: 3120 },
    ] },
    { id: "s78", key: "grove-amber-cleft", level: 39, x: 6340, y: 3310, members: [
      { id: "l93", key: "grove-amber-cleft", level: 39, x: 6400, y: 3340 },
      { id: "l94", key: "grove-amber-cleft", level: 39, x: 6280, y: 3280 },
    ] },
    { id: "s79", key: "grove-amber-cleft", level: 39, x: 6700, y: 3280, members: [
      { id: "l95", key: "grove-amber-cleft", level: 39, x: 6700, y: 3280 },
    ] },
    { id: "s80", key: "grove-amber-cleft", level: 39, x: 6860, y: 2940, members: [
      { id: "l96", key: "grove-amber-cleft", level: 39, x: 6860, y: 2940 },
    ] },
    { id: "s81", key: "grove-amber-cleft", level: 39, x: 7420, y: 3080, members: [
      { id: "l97", key: "grove-amber-cleft", level: 39, x: 7420, y: 3080 },
    ] },
    { id: "s82", key: "grove-amber-cleft", level: 39, x: 7660, y: 3090, members: [
      { id: "l98", key: "grove-amber-cleft", level: 39, x: 7660, y: 3160 },
      { id: "l99", key: "grove-amber-cleft", level: 39, x: 7660, y: 3020 },
    ] },
    { id: "s83", key: "grove-amber-cleft", level: 39, x: 7880, y: 3560, members: [
      { id: "l100", key: "grove-amber-cleft", level: 39, x: 7880, y: 3560 },
    ] },
    { id: "s84", key: "grove-amber-cleft", level: 39, x: 8060, y: 3420, members: [
      { id: "l101", key: "grove-amber-cleft", level: 39, x: 8060, y: 3420 },
    ] },
    { id: "s85", key: "grove-amber-cleft", level: 39, x: 8420, y: 3000, members: [
      { id: "l102", key: "grove-amber-cleft", level: 39, x: 8420, y: 3000 },
    ] },
    { id: "s86", key: "grove-heartroot-wraith", level: 42, x: 540, y: 3680, members: [
      { id: "l103", key: "grove-heartroot-wraith", level: 42, x: 540, y: 3680 },
    ] },
    { id: "s87", key: "grove-heartroot-wraith", level: 42, x: 660, y: 4180, members: [
      { id: "l104", key: "grove-heartroot-wraith", level: 42, x: 660, y: 4180 },
    ] },
    { id: "s88", key: "grove-birch-whistler", level: 40, x: 740, y: 3940, members: [
      { id: "l105", key: "grove-birch-whistler", level: 40, x: 740, y: 3940 },
    ] },
    { id: "s89", key: "grove-heartroot-wraith", level: 42, x: 1520, y: 3700, members: [
      { id: "l106", key: "grove-heartroot-wraith", level: 42, x: 1520, y: 3700 },
    ] },
    { id: "s90", key: "grove-heartroot-wraith", level: 41, x: 1680, y: 4020, members: [
      { id: "l107", key: "grove-heartroot-wraith", level: 41, x: 1680, y: 4020 },
    ] },
    { id: "s91", key: "grove-birch-whistler", level: 40, x: 1780, y: 3700, members: [
      { id: "l108", key: "grove-birch-whistler", level: 40, x: 1780, y: 3700 },
    ] },
    { id: "s92", key: "grove-heartroot-wraith", level: 41, x: 1860, y: 4120, members: [
      { id: "l109", key: "grove-heartroot-wraith", level: 41, x: 1860, y: 4120 },
    ] },
    { id: "s93", key: "grove-heartroot-wraith", level: 41, x: 1940, y: 3830, members: [
      { id: "l110", key: "grove-heartroot-wraith", level: 41, x: 2000, y: 3800 },
      { id: "l111", key: "grove-heartroot-wraith", level: 41, x: 1880, y: 3860 },
    ] },
    { id: "s94", key: "grove-heartroot-wraith", level: 41, x: 2240, y: 3760, members: [
      { id: "l112", key: "grove-heartroot-wraith", level: 41, x: 2240, y: 3760 },
    ] },
    { id: "s95", key: "grove-heartroot-wraith", level: 41, x: 2400, y: 3920, members: [
      { id: "l113", key: "grove-heartroot-wraith", level: 41, x: 2400, y: 3920 },
    ] },
    { id: "s96", key: "grove-timber-sawyer", level: 39, x: 2600, y: 4200, members: [
      { id: "l114", key: "grove-timber-sawyer", level: 39, x: 2600, y: 4200 },
    ] },
    { id: "s97", key: "grove-timber-sawyer", level: 39, x: 2690, y: 3880, members: [
      { id: "l115", key: "grove-timber-sawyer", level: 39, x: 2760, y: 3880 },
      { id: "l116", key: "grove-timber-sawyer", level: 39, x: 2620, y: 3880 },
    ] },
    { id: "s98", key: "grove-timber-sawyer", level: 39, x: 3220, y: 2480, members: [
      { id: "l117", key: "grove-timber-sawyer", level: 39, x: 3220, y: 2480 },
    ] },
    { id: "s99", key: "grove-timber-sawyer", level: 39, x: 3440, y: 4290, members: [
      { id: "l118", key: "grove-timber-sawyer", level: 39, x: 3380, y: 4320 },
      { id: "l119", key: "grove-timber-sawyer", level: 39, x: 3500, y: 4260 },
    ] },
    { id: "s100", key: "grove-timber-sawyer", level: 39, x: 3500, y: 3980, members: [
      { id: "l120", key: "grove-timber-sawyer", level: 39, x: 3500, y: 3980 },
    ] },
    { id: "s101", key: "grove-timber-sawyer", level: 39, x: 4110, y: 4160, members: [
      { id: "l121", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4160 },
      { id: "l122", key: "grove-timber-sawyer", level: 39, x: 4040, y: 4160 },
    ] },
    { id: "s102", key: "grove-timber-sawyer", level: 39, x: 4340, y: 3620, members: [
      { id: "l123", key: "grove-timber-sawyer", level: 39, x: 4340, y: 3620 },
    ] },
    { id: "s103", key: "grove-timber-sawyer", level: 39, x: 4440, y: 3930, members: [
      { id: "l124", key: "grove-timber-sawyer", level: 39, x: 4440, y: 4000 },
      { id: "l125", key: "grove-timber-sawyer", level: 39, x: 4440, y: 3860 },
    ] },
    { id: "s104", key: "grove-timber-sawyer", level: 39, x: 4640, y: 3640, members: [
      { id: "l126", key: "grove-timber-sawyer", level: 39, x: 4640, y: 3640 },
    ] },
    { id: "s105", key: "grove-timber-sawyer", level: 39, x: 4820, y: 3980, members: [
      { id: "l127", key: "grove-timber-sawyer", level: 39, x: 4820, y: 3980 },
    ] },
    { id: "s106", key: "grove-timber-sawyer", level: 39, x: 4960, y: 3640, members: [
      { id: "l128", key: "grove-timber-sawyer", level: 39, x: 4960, y: 3640 },
    ] },
    { id: "s107", key: "grove-timber-sawyer", level: 39, x: 5060, y: 3840, members: [
      { id: "l129", key: "grove-timber-sawyer", level: 39, x: 5060, y: 3840 },
    ] },
    { id: "s108", key: "grove-timber-sawyer", level: 39, x: 5420, y: 3900, members: [
      { id: "l130", key: "grove-timber-sawyer", level: 39, x: 5420, y: 3900 },
    ] },
    { id: "s109", key: "grove-timber-sawyer", level: 39, x: 5710, y: 4100, members: [
      { id: "l131", key: "grove-timber-sawyer", level: 39, x: 5640, y: 4100 },
      { id: "l132", key: "grove-timber-sawyer", level: 39, x: 5780, y: 4100 },
    ] },
    { id: "s110", key: "grove-timber-sawyer", level: 39, x: 5740, y: 3800, members: [
      { id: "l133", key: "grove-timber-sawyer", level: 39, x: 5740, y: 3800 },
    ] },
    { id: "s111", key: "grove-cinder-stag", level: 40, x: 5960, y: 3660, members: [
      { id: "l134", key: "grove-cinder-stag", level: 40, x: 5960, y: 3660 },
    ] },
    { id: "s112", key: "grove-timber-sawyer", level: 39, x: 6380, y: 3940, members: [
      { id: "l135", key: "grove-timber-sawyer", level: 39, x: 6380, y: 3940 },
    ] },
    { id: "s113", key: "grove-amber-cleft", level: 39, x: 6580, y: 4200, members: [
      { id: "l136", key: "grove-amber-cleft", level: 39, x: 6580, y: 4200 },
    ] },
    { id: "s114", key: "grove-amber-cleft", level: 39, x: 6860, y: 3600, members: [
      { id: "l137", key: "grove-amber-cleft", level: 39, x: 6860, y: 3600 },
    ] },
    { id: "s115", key: "grove-amber-cleft", level: 39, x: 6980, y: 4300, members: [
      { id: "l138", key: "grove-amber-cleft", level: 39, x: 6980, y: 4300 },
    ] },
    { id: "s116", key: "grove-amber-cleft", level: 39, x: 7420, y: 4120, members: [
      { id: "l139", key: "grove-amber-cleft", level: 39, x: 7420, y: 4120 },
    ] },
    { id: "s117", key: "grove-amber-cleft", level: 39, x: 7980, y: 4050, members: [
      { id: "l140", key: "grove-amber-cleft", level: 39, x: 7980, y: 4120 },
      { id: "l141", key: "grove-amber-cleft", level: 39, x: 7980, y: 3980 },
    ] },
    { id: "s118", key: "grove-amber-cleft", level: 39, x: 8220, y: 3980, members: [
      { id: "l142", key: "grove-amber-cleft", level: 39, x: 8220, y: 3980 },
    ] },
    { id: "s119", key: "grove-amber-cleft", level: 39, x: 8420, y: 4100, members: [
      { id: "l143", key: "grove-amber-cleft", level: 39, x: 8420, y: 4100 },
    ] },
    { id: "s120", key: "grove-amber-cleft", level: 39, x: 8520, y: 3860, members: [
      { id: "l144", key: "grove-amber-cleft", level: 39, x: 8520, y: 3860 },
    ] },
    { id: "s121", key: "grove-timber-sawyer", level: 39, x: 1780, y: 4390, members: [
      { id: "l145", key: "grove-timber-sawyer", level: 39, x: 1780, y: 4460 },
      { id: "l146", key: "grove-timber-sawyer", level: 39, x: 1780, y: 4320 },
    ] },
    { id: "s122", key: "grove-timber-sawyer", level: 39, x: 3060, y: 4460, members: [
      { id: "l147", key: "grove-timber-sawyer", level: 39, x: 3060, y: 4460 },
    ] },
    { id: "s123", key: "grove-timber-sawyer", level: 39, x: 3620, y: 4380, members: [
      { id: "l148", key: "grove-timber-sawyer", level: 39, x: 3620, y: 4380 },
    ] },
    { id: "s124", key: "grove-timber-sawyer", level: 39, x: 4160, y: 4460, members: [
      { id: "l149", key: "grove-timber-sawyer", level: 39, x: 4160, y: 4460 },
    ] },
    { id: "s125", key: "grove-timber-sawyer", level: 39, x: 5720, y: 4480, members: [
      { id: "l150", key: "grove-timber-sawyer", level: 39, x: 5720, y: 4480 },
    ] },
    { id: "s126", key: "grove-timber-sawyer", level: 39, x: 6080, y: 4480, members: [
      { id: "l151", key: "grove-timber-sawyer", level: 39, x: 6080, y: 4480 },
    ] },
    { id: "s127", key: "grove-amber-cleft", level: 39, x: 7240, y: 4390, members: [
      { id: "l152", key: "grove-amber-cleft", level: 39, x: 7240, y: 4460 },
      { id: "l153", key: "grove-amber-cleft", level: 39, x: 7240, y: 4320 },
    ] },
    { id: "s128", key: "grove-amber-cleft", level: 39, x: 7920, y: 4340, members: [
      { id: "l154", key: "grove-amber-cleft", level: 39, x: 7920, y: 4340 },
    ] },
  ],
  // spirit-wreck-01: 141 ตัว (เดี่ยว 89 · คู่ 26) · รวมกับฝูง 111 = 252
  "spirit-wreck-01": [
    { id: "s1", key: "mill-wind-kite", level: 34, x: 820, y: 660, members: [
      { id: "l1", key: "mill-wind-kite", level: 34, x: 820, y: 660 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 34, x: 880, y: 380, members: [
      { id: "l2", key: "mill-wind-kite", level: 34, x: 880, y: 380 },
    ] },
    { id: "s3", key: "mill-wind-kite", level: 34, x: 1140, y: 440, members: [
      { id: "l3", key: "mill-wind-kite", level: 34, x: 1140, y: 440 },
    ] },
    { id: "s4", key: "mill-wind-kite", level: 34, x: 1940, y: 460, members: [
      { id: "l4", key: "mill-wind-kite", level: 34, x: 1940, y: 460 },
    ] },
    { id: "s5", key: "mill-wind-kite", level: 34, x: 2200, y: 420, members: [
      { id: "l5", key: "mill-wind-kite", level: 34, x: 2200, y: 420 },
    ] },
    { id: "s6", key: "mill-wind-kite", level: 34, x: 3020, y: 540, members: [
      { id: "l6", key: "mill-wind-kite", level: 34, x: 3020, y: 540 },
    ] },
    { id: "s7", key: "mill-dew-lynx", level: 35, x: 3360, y: 480, members: [
      { id: "l7", key: "mill-dew-lynx", level: 35, x: 3360, y: 480 },
    ] },
    { id: "s8", key: "grove-goldfish-bell", level: 37, x: 3280, y: 660, members: [
      { id: "l8", key: "grove-goldfish-bell", level: 37, x: 3280, y: 660 },
    ] },
    { id: "s9", key: "grove-goldfish-bell", level: 37, x: 4620, y: 460, members: [
      { id: "l9", key: "grove-goldfish-bell", level: 37, x: 4620, y: 460 },
    ] },
    { id: "s10", key: "grove-goldfish-bell", level: 37, x: 5480, y: 380, members: [
      { id: "l10", key: "grove-goldfish-bell", level: 37, x: 5480, y: 380 },
    ] },
    { id: "s11", key: "grove-goldfish-bell", level: 37, x: 5500, y: 640, members: [
      { id: "l11", key: "grove-goldfish-bell", level: 37, x: 5500, y: 640 },
    ] },
    { id: "s12", key: "grove-amber-cleft", level: 39, x: 5780, y: 380, members: [
      { id: "l12", key: "grove-amber-cleft", level: 39, x: 5780, y: 380 },
    ] },
    { id: "s13", key: "grove-goldfish-bell", level: 37, x: 6320, y: 400, members: [
      { id: "l13", key: "grove-goldfish-bell", level: 37, x: 6320, y: 400 },
    ] },
    { id: "s14", key: "grove-amber-cleft", level: 38, x: 6560, y: 380, members: [
      { id: "l14", key: "grove-amber-cleft", level: 38, x: 6560, y: 380 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 38, x: 6640, y: 570, members: [
      { id: "l15", key: "grove-amber-cleft", level: 38, x: 6640, y: 640 },
      { id: "l16", key: "grove-amber-cleft", level: 38, x: 6640, y: 500 },
    ] },
    { id: "s16", key: "mill-wind-kite", level: 34, x: 1080, y: 2370, members: [
      { id: "l17", key: "mill-wind-kite", level: 34, x: 1080, y: 2440 },
      { id: "l18", key: "mill-wind-kite", level: 34, x: 1080, y: 2300 },
    ] },
    { id: "s17", key: "mill-wind-kite", level: 35, x: 560, y: 1220, members: [
      { id: "l19", key: "mill-wind-kite", level: 35, x: 560, y: 1220 },
    ] },
    { id: "s18", key: "mill-wind-kite", level: 35, x: 800, y: 1420, members: [
      { id: "l20", key: "mill-wind-kite", level: 35, x: 800, y: 1420 },
    ] },
    { id: "s19", key: "mill-wind-kite", level: 34, x: 1120, y: 730, members: [
      { id: "l21", key: "mill-wind-kite", level: 34, x: 1180, y: 760 },
      { id: "l22", key: "mill-wind-kite", level: 34, x: 1060, y: 700 },
    ] },
    { id: "s20", key: "mill-wind-kite", level: 34, x: 1500, y: 1340, members: [
      { id: "l23", key: "mill-wind-kite", level: 34, x: 1500, y: 1340 },
    ] },
    { id: "s21", key: "mill-wind-kite", level: 34, x: 1820, y: 1360, members: [
      { id: "l24", key: "mill-wind-kite", level: 34, x: 1820, y: 1360 },
    ] },
    { id: "s22", key: "mill-wind-kite", level: 34, x: 1880, y: 1060, members: [
      { id: "l25", key: "mill-wind-kite", level: 34, x: 1880, y: 1060 },
    ] },
    { id: "s23", key: "mill-wind-kite", level: 34, x: 1990, y: 760, members: [
      { id: "l26", key: "mill-wind-kite", level: 34, x: 1920, y: 760 },
      { id: "l27", key: "mill-wind-kite", level: 34, x: 2060, y: 760 },
    ] },
    { id: "s24", key: "mill-wind-kite", level: 34, x: 2240, y: 760, members: [
      { id: "l28", key: "mill-wind-kite", level: 34, x: 2240, y: 760 },
    ] },
    { id: "s25", key: "mill-wind-kite", level: 34, x: 2800, y: 720, members: [
      { id: "l29", key: "mill-wind-kite", level: 34, x: 2800, y: 720 },
    ] },
    { id: "s26", key: "mill-dew-lynx", level: 35, x: 2940, y: 1000, members: [
      { id: "l30", key: "mill-dew-lynx", level: 35, x: 2940, y: 1000 },
    ] },
    { id: "s27", key: "mill-dew-lynx", level: 35, x: 3100, y: 760, members: [
      { id: "l31", key: "mill-dew-lynx", level: 35, x: 3100, y: 760 },
    ] },
    { id: "s28", key: "mill-dew-lynx", level: 35, x: 3200, y: 1240, members: [
      { id: "l32", key: "mill-dew-lynx", level: 35, x: 3200, y: 1240 },
    ] },
    { id: "s29", key: "grove-goldfish-bell", level: 37, x: 3370, y: 880, members: [
      { id: "l33", key: "grove-goldfish-bell", level: 37, x: 3420, y: 880 },
      { id: "l34", key: "grove-goldfish-bell", level: 37, x: 3320, y: 880 },
    ] },
    { id: "s30", key: "grove-goldfish-bell", level: 37, x: 5420, y: 860, members: [
      { id: "l35", key: "grove-goldfish-bell", level: 37, x: 5420, y: 860 },
    ] },
    { id: "s31", key: "grove-amber-cleft", level: 38, x: 6460, y: 1580, members: [
      { id: "l36", key: "grove-amber-cleft", level: 38, x: 6460, y: 1580 },
    ] },
    { id: "s32", key: "grove-amber-cleft", level: 38, x: 6240, y: 1260, members: [
      { id: "l37", key: "grove-amber-cleft", level: 38, x: 6240, y: 1260 },
    ] },
    { id: "s33", key: "grove-amber-cleft", level: 38, x: 6520, y: 1160, members: [
      { id: "l38", key: "grove-amber-cleft", level: 38, x: 6520, y: 1160 },
    ] },
    { id: "s34", key: "grove-amber-cleft", level: 39, x: 6660, y: 1400, members: [
      { id: "l39", key: "grove-amber-cleft", level: 39, x: 6660, y: 1400 },
    ] },
    { id: "s35", key: "grove-amber-cleft", level: 38, x: 6800, y: 930, members: [
      { id: "l40", key: "grove-amber-cleft", level: 38, x: 6800, y: 860 },
      { id: "l41", key: "grove-amber-cleft", level: 38, x: 6800, y: 1000 },
    ] },
    { id: "s36", key: "grove-amber-cleft", level: 39, x: 6880, y: 1300, members: [
      { id: "l42", key: "grove-amber-cleft", level: 39, x: 6880, y: 1300 },
    ] },
    { id: "s37", key: "grove-amber-cleft", level: 39, x: 7120, y: 970, members: [
      { id: "l43", key: "grove-amber-cleft", level: 39, x: 7120, y: 1040 },
      { id: "l44", key: "grove-amber-cleft", level: 39, x: 7120, y: 900 },
    ] },
    { id: "s38", key: "mill-wind-kite", level: 35, x: 440, y: 1440, members: [
      { id: "l45", key: "mill-wind-kite", level: 35, x: 440, y: 1440 },
    ] },
    { id: "s39", key: "mill-wind-kite", level: 35, x: 1190, y: 1660, members: [
      { id: "l46", key: "mill-wind-kite", level: 35, x: 1260, y: 1660 },
      { id: "l47", key: "mill-wind-kite", level: 35, x: 1120, y: 1660 },
    ] },
    { id: "s40", key: "mill-dew-lynx", level: 35, x: 1270, y: 2140, members: [
      { id: "l48", key: "mill-dew-lynx", level: 35, x: 1200, y: 2140 },
      { id: "l49", key: "mill-dew-lynx", level: 35, x: 1340, y: 2140 },
    ] },
    { id: "s41", key: "mill-dew-lynx", level: 35, x: 1620, y: 1660, members: [
      { id: "l50", key: "mill-dew-lynx", level: 35, x: 1620, y: 1660 },
    ] },
    { id: "s42", key: "mill-dew-lynx", level: 35, x: 1910, y: 1620, members: [
      { id: "l51", key: "mill-dew-lynx", level: 35, x: 1980, y: 1620 },
      { id: "l52", key: "mill-dew-lynx", level: 35, x: 1840, y: 1620 },
    ] },
    { id: "s43", key: "mill-dew-lynx", level: 36, x: 2040, y: 2000, members: [
      { id: "l53", key: "mill-dew-lynx", level: 36, x: 1980, y: 1980 },
      { id: "l54", key: "mill-dew-lynx", level: 36, x: 2100, y: 2020 },
    ] },
    { id: "s44", key: "mill-dew-lynx", level: 35, x: 2660, y: 1930, members: [
      { id: "l55", key: "mill-dew-lynx", level: 35, x: 2660, y: 1860 },
      { id: "l56", key: "mill-dew-lynx", level: 35, x: 2660, y: 2000 },
    ] },
    { id: "s45", key: "mill-dew-lynx", level: 35, x: 2700, y: 1500, members: [
      { id: "l57", key: "mill-dew-lynx", level: 35, x: 2700, y: 1500 },
    ] },
    { id: "s46", key: "mill-dew-lynx", level: 35, x: 2900, y: 1740, members: [
      { id: "l58", key: "mill-dew-lynx", level: 35, x: 2900, y: 1740 },
    ] },
    { id: "s47", key: "mill-dew-lynx", level: 35, x: 3260, y: 2040, members: [
      { id: "l59", key: "mill-dew-lynx", level: 35, x: 3260, y: 2040 },
    ] },
    { id: "s48", key: "grove-amber-cleft", level: 39, x: 6260, y: 1560, members: [
      { id: "l60", key: "grove-amber-cleft", level: 39, x: 6260, y: 1560 },
    ] },
    { id: "s49", key: "grove-amber-cleft", level: 39, x: 6460, y: 1860, members: [
      { id: "l61", key: "grove-amber-cleft", level: 39, x: 6460, y: 1860 },
    ] },
    { id: "s50", key: "grove-amber-cleft", level: 39, x: 6680, y: 1680, members: [
      { id: "l62", key: "grove-amber-cleft", level: 39, x: 6680, y: 1680 },
    ] },
    { id: "s51", key: "grove-amber-cleft", level: 39, x: 6720, y: 1920, members: [
      { id: "l63", key: "grove-amber-cleft", level: 39, x: 6720, y: 1920 },
    ] },
    { id: "s52", key: "grove-birch-whistler", level: 38, x: 550, y: 2700, members: [
      { id: "l64", key: "grove-birch-whistler", level: 38, x: 520, y: 2640 },
      { id: "l65", key: "grove-birch-whistler", level: 38, x: 580, y: 2760 },
    ] },
    { id: "s53", key: "grove-birch-whistler", level: 38, x: 1000, y: 2760, members: [
      { id: "l66", key: "grove-birch-whistler", level: 38, x: 1000, y: 2760 },
    ] },
    { id: "s54", key: "grove-birch-whistler", level: 38, x: 1300, y: 2760, members: [
      { id: "l67", key: "grove-birch-whistler", level: 38, x: 1300, y: 2760 },
    ] },
    { id: "s55", key: "grove-birch-whistler", level: 38, x: 1340, y: 2500, members: [
      { id: "l68", key: "grove-birch-whistler", level: 38, x: 1340, y: 2500 },
    ] },
    { id: "s56", key: "mill-dew-lynx", level: 35, x: 1620, y: 2620, members: [
      { id: "l69", key: "mill-dew-lynx", level: 35, x: 1620, y: 2620 },
    ] },
    { id: "s57", key: "grove-birch-whistler", level: 38, x: 1800, y: 2470, members: [
      { id: "l70", key: "grove-birch-whistler", level: 38, x: 1800, y: 2400 },
      { id: "l71", key: "grove-birch-whistler", level: 38, x: 1800, y: 2540 },
    ] },
    { id: "s58", key: "grove-birch-whistler", level: 38, x: 1980, y: 2820, members: [
      { id: "l72", key: "grove-birch-whistler", level: 38, x: 1980, y: 2820 },
    ] },
    { id: "s59", key: "grove-birch-whistler", level: 38, x: 2210, y: 2820, members: [
      { id: "l73", key: "grove-birch-whistler", level: 38, x: 2280, y: 2820 },
      { id: "l74", key: "grove-birch-whistler", level: 38, x: 2140, y: 2820 },
    ] },
    { id: "s60", key: "mill-dew-lynx", level: 36, x: 2520, y: 2240, members: [
      { id: "l75", key: "mill-dew-lynx", level: 36, x: 2520, y: 2240 },
    ] },
    { id: "s61", key: "mill-dew-lynx", level: 35, x: 2920, y: 2660, members: [
      { id: "l76", key: "mill-dew-lynx", level: 35, x: 2920, y: 2660 },
    ] },
    { id: "s62", key: "mill-dew-lynx", level: 35, x: 3200, y: 2460, members: [
      { id: "l77", key: "mill-dew-lynx", level: 35, x: 3200, y: 2460 },
    ] },
    { id: "s63", key: "mill-dew-lynx", level: 35, x: 3460, y: 2780, members: [
      { id: "l78", key: "mill-dew-lynx", level: 35, x: 3460, y: 2780 },
    ] },
    { id: "s64", key: "grove-timber-sawyer", level: 38, x: 3650, y: 2420, members: [
      { id: "l79", key: "grove-timber-sawyer", level: 38, x: 3720, y: 2420 },
      { id: "l80", key: "grove-timber-sawyer", level: 38, x: 3580, y: 2420 },
    ] },
    { id: "s65", key: "grove-goldfish-bell", level: 37, x: 3740, y: 2820, members: [
      { id: "l81", key: "grove-goldfish-bell", level: 37, x: 3740, y: 2820 },
    ] },
    { id: "s66", key: "grove-goldfish-bell", level: 37, x: 3940, y: 2670, members: [
      { id: "l82", key: "grove-goldfish-bell", level: 37, x: 3940, y: 2600 },
      { id: "l83", key: "grove-goldfish-bell", level: 37, x: 3940, y: 2740 },
    ] },
    { id: "s67", key: "grove-goldfish-bell", level: 37, x: 3960, y: 2320, members: [
      { id: "l84", key: "grove-goldfish-bell", level: 37, x: 3960, y: 2320 },
    ] },
    { id: "s68", key: "grove-timber-sawyer", level: 38, x: 4160, y: 2680, members: [
      { id: "l85", key: "grove-timber-sawyer", level: 38, x: 4160, y: 2680 },
    ] },
    { id: "s69", key: "grove-timber-sawyer", level: 39, x: 4290, y: 2320, members: [
      { id: "l86", key: "grove-timber-sawyer", level: 39, x: 4360, y: 2320 },
      { id: "l87", key: "grove-timber-sawyer", level: 39, x: 4220, y: 2320 },
    ] },
    { id: "s70", key: "grove-timber-sawyer", level: 38, x: 4540, y: 2780, members: [
      { id: "l88", key: "grove-timber-sawyer", level: 38, x: 4540, y: 2780 },
    ] },
    { id: "s71", key: "grove-goldfish-bell", level: 37, x: 4560, y: 2480, members: [
      { id: "l89", key: "grove-goldfish-bell", level: 37, x: 4560, y: 2480 },
    ] },
    { id: "s72", key: "grove-goldfish-bell", level: 37, x: 4800, y: 2420, members: [
      { id: "l90", key: "grove-goldfish-bell", level: 37, x: 4800, y: 2420 },
    ] },
    { id: "s73", key: "grove-timber-sawyer", level: 39, x: 5280, y: 2450, members: [
      { id: "l91", key: "grove-timber-sawyer", level: 39, x: 5220, y: 2480 },
      { id: "l92", key: "grove-timber-sawyer", level: 39, x: 5340, y: 2420 },
    ] },
    { id: "s74", key: "grove-timber-sawyer", level: 39, x: 5380, y: 2860, members: [
      { id: "l93", key: "grove-timber-sawyer", level: 39, x: 5380, y: 2860 },
    ] },
    { id: "s75", key: "grove-timber-sawyer", level: 39, x: 5940, y: 2720, members: [
      { id: "l94", key: "grove-timber-sawyer", level: 39, x: 5940, y: 2720 },
    ] },
    { id: "s76", key: "grove-timber-sawyer", level: 39, x: 6090, y: 2440, members: [
      { id: "l95", key: "grove-timber-sawyer", level: 39, x: 6160, y: 2440 },
      { id: "l96", key: "grove-timber-sawyer", level: 39, x: 6020, y: 2440 },
    ] },
    { id: "s77", key: "grove-amber-cleft", level: 39, x: 6520, y: 2220, members: [
      { id: "l97", key: "grove-amber-cleft", level: 39, x: 6520, y: 2220 },
    ] },
    { id: "s78", key: "grove-birch-whistler", level: 38, x: 420, y: 3460, members: [
      { id: "l98", key: "grove-birch-whistler", level: 38, x: 420, y: 3460 },
    ] },
    { id: "s79", key: "grove-birch-whistler", level: 38, x: 940, y: 3180, members: [
      { id: "l99", key: "grove-birch-whistler", level: 38, x: 940, y: 3180 },
    ] },
    { id: "s80", key: "grove-birch-whistler", level: 38, x: 960, y: 3480, members: [
      { id: "l100", key: "grove-birch-whistler", level: 38, x: 960, y: 3480 },
    ] },
    { id: "s81", key: "grove-birch-whistler", level: 38, x: 1400, y: 3460, members: [
      { id: "l101", key: "grove-birch-whistler", level: 38, x: 1400, y: 3460 },
    ] },
    { id: "s82", key: "grove-birch-whistler", level: 38, x: 1640, y: 2900, members: [
      { id: "l102", key: "grove-birch-whistler", level: 38, x: 1640, y: 2900 },
    ] },
    { id: "s83", key: "grove-birch-whistler", level: 38, x: 1860, y: 3150, members: [
      { id: "l103", key: "grove-birch-whistler", level: 38, x: 1860, y: 3220 },
      { id: "l104", key: "grove-birch-whistler", level: 38, x: 1860, y: 3080 },
    ] },
    { id: "s84", key: "grove-birch-whistler", level: 38, x: 2020, y: 3480, members: [
      { id: "l105", key: "grove-birch-whistler", level: 38, x: 2020, y: 3480 },
    ] },
    { id: "s85", key: "grove-birch-whistler", level: 38, x: 2140, y: 3100, members: [
      { id: "l106", key: "grove-birch-whistler", level: 38, x: 2140, y: 3100 },
    ] },
    { id: "s86", key: "grove-birch-whistler", level: 38, x: 2610, y: 3060, members: [
      { id: "l107", key: "grove-birch-whistler", level: 38, x: 2680, y: 3060 },
      { id: "l108", key: "grove-birch-whistler", level: 38, x: 2540, y: 3060 },
    ] },
    { id: "s87", key: "mill-dew-lynx", level: 35, x: 2820, y: 3280, members: [
      { id: "l109", key: "mill-dew-lynx", level: 35, x: 2820, y: 3280 },
    ] },
    { id: "s88", key: "grove-birch-whistler", level: 38, x: 2980, y: 3040, members: [
      { id: "l110", key: "grove-birch-whistler", level: 38, x: 2980, y: 3040 },
    ] },
    { id: "s89", key: "grove-birch-whistler", level: 38, x: 3200, y: 3400, members: [
      { id: "l111", key: "grove-birch-whistler", level: 38, x: 3200, y: 3400 },
    ] },
    { id: "s90", key: "mill-dew-lynx", level: 35, x: 3440, y: 3060, members: [
      { id: "l112", key: "mill-dew-lynx", level: 35, x: 3440, y: 3060 },
    ] },
    { id: "s91", key: "mill-dew-lynx", level: 36, x: 3520, y: 3360, members: [
      { id: "l113", key: "mill-dew-lynx", level: 36, x: 3520, y: 3360 },
    ] },
    { id: "s92", key: "grove-timber-sawyer", level: 38, x: 3930, y: 3560, members: [
      { id: "l114", key: "grove-timber-sawyer", level: 38, x: 4000, y: 3560 },
      { id: "l115", key: "grove-timber-sawyer", level: 38, x: 3860, y: 3560 },
    ] },
    { id: "s93", key: "grove-timber-sawyer", level: 38, x: 4440, y: 3540, members: [
      { id: "l116", key: "grove-timber-sawyer", level: 38, x: 4440, y: 3540 },
    ] },
    { id: "s94", key: "grove-timber-sawyer", level: 38, x: 4520, y: 3320, members: [
      { id: "l117", key: "grove-timber-sawyer", level: 38, x: 4520, y: 3320 },
    ] },
    { id: "s95", key: "grove-timber-sawyer", level: 39, x: 4700, y: 3020, members: [
      { id: "l118", key: "grove-timber-sawyer", level: 39, x: 4700, y: 3020 },
    ] },
    { id: "s96", key: "grove-timber-sawyer", level: 39, x: 5200, y: 3060, members: [
      { id: "l119", key: "grove-timber-sawyer", level: 39, x: 5200, y: 3060 },
    ] },
    { id: "s97", key: "grove-timber-sawyer", level: 39, x: 5240, y: 3370, members: [
      { id: "l120", key: "grove-timber-sawyer", level: 39, x: 5240, y: 3440 },
      { id: "l121", key: "grove-timber-sawyer", level: 39, x: 5240, y: 3300 },
    ] },
    { id: "s98", key: "grove-timber-sawyer", level: 39, x: 5500, y: 3460, members: [
      { id: "l122", key: "grove-timber-sawyer", level: 39, x: 5500, y: 3460 },
    ] },
    { id: "s99", key: "grove-timber-sawyer", level: 39, x: 5940, y: 3080, members: [
      { id: "l123", key: "grove-timber-sawyer", level: 39, x: 5940, y: 3080 },
    ] },
    { id: "s100", key: "grove-timber-sawyer", level: 39, x: 6030, y: 3480, members: [
      { id: "l124", key: "grove-timber-sawyer", level: 39, x: 5960, y: 3480 },
      { id: "l125", key: "grove-timber-sawyer", level: 39, x: 6100, y: 3480 },
    ] },
    { id: "s101", key: "grove-timber-sawyer", level: 39, x: 6180, y: 3340, members: [
      { id: "l126", key: "grove-timber-sawyer", level: 39, x: 6180, y: 3340 },
    ] },
    { id: "s102", key: "grove-timber-sawyer", level: 39, x: 6400, y: 3520, members: [
      { id: "l127", key: "grove-timber-sawyer", level: 39, x: 6400, y: 3520 },
    ] },
    { id: "s103", key: "grove-amber-cleft", level: 39, x: 6660, y: 2900, members: [
      { id: "l128", key: "grove-amber-cleft", level: 39, x: 6660, y: 2900 },
    ] },
    { id: "s104", key: "grove-amber-cleft", level: 39, x: 6900, y: 3320, members: [
      { id: "l129", key: "grove-amber-cleft", level: 39, x: 6900, y: 3320 },
    ] },
    { id: "s105", key: "grove-amber-cleft", level: 39, x: 7140, y: 3300, members: [
      { id: "l130", key: "grove-amber-cleft", level: 39, x: 7140, y: 3300 },
    ] },
    { id: "s106", key: "grove-birch-whistler", level: 38, x: 1160, y: 3660, members: [
      { id: "l131", key: "grove-birch-whistler", level: 38, x: 1160, y: 3660 },
    ] },
    { id: "s107", key: "grove-birch-whistler", level: 38, x: 2160, y: 3800, members: [
      { id: "l132", key: "grove-birch-whistler", level: 38, x: 2160, y: 3800 },
    ] },
    { id: "s108", key: "grove-birch-whistler", level: 38, x: 2460, y: 3780, members: [
      { id: "l133", key: "grove-birch-whistler", level: 38, x: 2460, y: 3780 },
    ] },
    { id: "s109", key: "mill-dew-lynx", level: 36, x: 3300, y: 3780, members: [
      { id: "l134", key: "mill-dew-lynx", level: 36, x: 3300, y: 3780 },
    ] },
    { id: "s110", key: "grove-birch-whistler", level: 38, x: 3680, y: 3800, members: [
      { id: "l135", key: "grove-birch-whistler", level: 38, x: 3680, y: 3800 },
    ] },
    { id: "s111", key: "grove-timber-sawyer", level: 38, x: 4260, y: 3820, members: [
      { id: "l136", key: "grove-timber-sawyer", level: 38, x: 4260, y: 3820 },
    ] },
    { id: "s112", key: "grove-timber-sawyer", level: 39, x: 4610, y: 3820, members: [
      { id: "l137", key: "grove-timber-sawyer", level: 39, x: 4680, y: 3820 },
      { id: "l138", key: "grove-timber-sawyer", level: 39, x: 4540, y: 3820 },
    ] },
    { id: "s113", key: "grove-timber-sawyer", level: 39, x: 5060, y: 3820, members: [
      { id: "l139", key: "grove-timber-sawyer", level: 39, x: 5060, y: 3820 },
    ] },
    { id: "s114", key: "grove-timber-sawyer", level: 39, x: 6580, y: 3740, members: [
      { id: "l140", key: "grove-timber-sawyer", level: 39, x: 6580, y: 3740 },
    ] },
    { id: "s115", key: "grove-timber-sawyer", level: 39, x: 6800, y: 3820, members: [
      { id: "l141", key: "grove-timber-sawyer", level: 39, x: 6800, y: 3820 },
    ] },
  ],
  // sun-ruins-01: 144 ตัว (เดี่ยว 88 · คู่ 28) · รวมกับฝูง 102 = 246
  "sun-ruins-01": [
    { id: "s1", key: "stairs-gale-hawk", level: 18, x: 460, y: 440, members: [
      { id: "l1", key: "stairs-gale-hawk", level: 18, x: 460, y: 440 },
    ] },
    { id: "s2", key: "maple-fang", level: 17, x: 2880, y: 500, members: [
      { id: "l2", key: "maple-fang", level: 17, x: 2880, y: 500 },
    ] },
    { id: "s3", key: "maple-fang", level: 17, x: 3180, y: 440, members: [
      { id: "l3", key: "maple-fang", level: 17, x: 3180, y: 440 },
    ] },
    { id: "s4", key: "maple-fang", level: 17, x: 3240, y: 660, members: [
      { id: "l4", key: "maple-fang", level: 17, x: 3240, y: 660 },
    ] },
    { id: "s5", key: "maple-fang", level: 16, x: 3500, y: 440, members: [
      { id: "l5", key: "maple-fang", level: 16, x: 3500, y: 440 },
    ] },
    { id: "s6", key: "maple-fang", level: 16, x: 3840, y: 440, members: [
      { id: "l6", key: "maple-fang", level: 16, x: 3840, y: 440 },
    ] },
    { id: "s7", key: "maple-fang", level: 16, x: 3920, y: 680, members: [
      { id: "l7", key: "maple-fang", level: 16, x: 3920, y: 680 },
    ] },
    { id: "s8", key: "maple-fang", level: 16, x: 4210, y: 460, members: [
      { id: "l8", key: "maple-fang", level: 16, x: 4280, y: 460 },
      { id: "l9", key: "maple-fang", level: 16, x: 4140, y: 460 },
    ] },
    { id: "s9", key: "maple-fang", level: 16, x: 5140, y: 1380, members: [
      { id: "l10", key: "maple-fang", level: 16, x: 5140, y: 1380 },
    ] },
    { id: "s10", key: "slate-pangolin", level: 15, x: 6020, y: 480, members: [
      { id: "l11", key: "slate-pangolin", level: 15, x: 6020, y: 480 },
    ] },
    { id: "s11", key: "log-grub", level: 14, x: 6360, y: 440, members: [
      { id: "l12", key: "log-grub", level: 14, x: 6360, y: 440 },
    ] },
    { id: "s12", key: "log-grub", level: 14, x: 6660, y: 460, members: [
      { id: "l13", key: "log-grub", level: 14, x: 6660, y: 460 },
    ] },
    { id: "s13", key: "stairs-gale-hawk", level: 18, x: 580, y: 740, members: [
      { id: "l14", key: "stairs-gale-hawk", level: 18, x: 580, y: 740 },
    ] },
    { id: "s14", key: "stairs-gale-hawk", level: 18, x: 600, y: 1020, members: [
      { id: "l15", key: "stairs-gale-hawk", level: 18, x: 600, y: 1020 },
    ] },
    { id: "s15", key: "stairs-gale-hawk", level: 18, x: 960, y: 1320, members: [
      { id: "l16", key: "stairs-gale-hawk", level: 18, x: 960, y: 1320 },
    ] },
    { id: "s16", key: "stairs-gale-hawk", level: 18, x: 1300, y: 1380, members: [
      { id: "l17", key: "stairs-gale-hawk", level: 18, x: 1300, y: 1380 },
    ] },
    { id: "s17", key: "stairs-gale-hawk", level: 18, x: 1580, y: 1320, members: [
      { id: "l18", key: "stairs-gale-hawk", level: 18, x: 1580, y: 1320 },
    ] },
    { id: "s18", key: "stairs-gale-hawk", level: 18, x: 2200, y: 1000, members: [
      { id: "l19", key: "stairs-gale-hawk", level: 18, x: 2200, y: 1000 },
    ] },
    { id: "s19", key: "maple-fang", level: 16, x: 3780, y: 880, members: [
      { id: "l20", key: "maple-fang", level: 16, x: 3780, y: 880 },
    ] },
    { id: "s20", key: "maple-fang", level: 16, x: 3940, y: 1150, members: [
      { id: "l21", key: "maple-fang", level: 16, x: 3940, y: 1080 },
      { id: "l22", key: "maple-fang", level: 16, x: 3940, y: 1220 },
    ] },
    { id: "s21", key: "maple-fang", level: 16, x: 4040, y: 1430, members: [
      { id: "l23", key: "maple-fang", level: 16, x: 4040, y: 1360 },
      { id: "l24", key: "maple-fang", level: 16, x: 4040, y: 1500 },
    ] },
    { id: "s22", key: "slate-pangolin", level: 15, x: 4430, y: 740, members: [
      { id: "l25", key: "slate-pangolin", level: 15, x: 4500, y: 740 },
      { id: "l26", key: "slate-pangolin", level: 15, x: 4360, y: 740 },
    ] },
    { id: "s23", key: "maple-fang", level: 16, x: 4580, y: 910, members: [
      { id: "l27", key: "maple-fang", level: 16, x: 4580, y: 980 },
      { id: "l28", key: "maple-fang", level: 16, x: 4580, y: 840 },
    ] },
    { id: "s24", key: "slate-pangolin", level: 15, x: 5360, y: 1280, members: [
      { id: "l29", key: "slate-pangolin", level: 15, x: 5360, y: 1280 },
    ] },
    { id: "s25", key: "log-grub", level: 14, x: 5720, y: 1220, members: [
      { id: "l30", key: "log-grub", level: 14, x: 5720, y: 1220 },
    ] },
    { id: "s26", key: "log-grub", level: 14, x: 5740, y: 910, members: [
      { id: "l31", key: "log-grub", level: 14, x: 5800, y: 900 },
      { id: "l32", key: "log-grub", level: 14, x: 5680, y: 920 },
    ] },
    { id: "s27", key: "slate-pangolin", level: 15, x: 6000, y: 1200, members: [
      { id: "l33", key: "slate-pangolin", level: 15, x: 6000, y: 1200 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 6120, y: 1380, members: [
      { id: "l34", key: "log-grub", level: 14, x: 6120, y: 1380 },
    ] },
    { id: "s29", key: "slate-pangolin", level: 15, x: 6480, y: 820, members: [
      { id: "l35", key: "slate-pangolin", level: 15, x: 6480, y: 820 },
    ] },
    { id: "s30", key: "log-grub", level: 14, x: 6490, y: 1180, members: [
      { id: "l36", key: "log-grub", level: 14, x: 6440, y: 1220 },
      { id: "l37", key: "log-grub", level: 14, x: 6540, y: 1140 },
    ] },
    { id: "s31", key: "log-grub", level: 14, x: 6660, y: 960, members: [
      { id: "l38", key: "log-grub", level: 14, x: 6660, y: 960 },
    ] },
    { id: "s32", key: "stairs-gale-hawk", level: 18, x: 460, y: 1520, members: [
      { id: "l39", key: "stairs-gale-hawk", level: 18, x: 460, y: 1520 },
    ] },
    { id: "s33", key: "stairs-gale-hawk", level: 18, x: 690, y: 1440, members: [
      { id: "l40", key: "stairs-gale-hawk", level: 18, x: 760, y: 1440 },
      { id: "l41", key: "stairs-gale-hawk", level: 18, x: 620, y: 1440 },
    ] },
    { id: "s34", key: "stairs-gale-hawk", level: 18, x: 760, y: 1680, members: [
      { id: "l42", key: "stairs-gale-hawk", level: 18, x: 760, y: 1680 },
    ] },
    { id: "s35", key: "stairs-gale-hawk", level: 18, x: 1020, y: 1600, members: [
      { id: "l43", key: "stairs-gale-hawk", level: 18, x: 1020, y: 1600 },
    ] },
    { id: "s36", key: "stairs-gale-hawk", level: 18, x: 1360, y: 1700, members: [
      { id: "l44", key: "stairs-gale-hawk", level: 18, x: 1360, y: 1700 },
    ] },
    { id: "s37", key: "stairs-gale-hawk", level: 18, x: 1540, y: 1920, members: [
      { id: "l45", key: "stairs-gale-hawk", level: 18, x: 1540, y: 1920 },
    ] },
    { id: "s38", key: "stairs-wavefin-viper", level: 18, x: 1800, y: 1980, members: [
      { id: "l46", key: "stairs-wavefin-viper", level: 18, x: 1800, y: 1980 },
    ] },
    { id: "s39", key: "stairs-wavefin-viper", level: 17, x: 2280, y: 1980, members: [
      { id: "l47", key: "stairs-wavefin-viper", level: 17, x: 2280, y: 1980 },
    ] },
    { id: "s40", key: "stairs-ringtail-civet", level: 16, x: 3580, y: 2010, members: [
      { id: "l48", key: "stairs-ringtail-civet", level: 16, x: 3580, y: 1940 },
      { id: "l49", key: "stairs-ringtail-civet", level: 16, x: 3580, y: 2080 },
    ] },
    { id: "s41", key: "maple-fang", level: 16, x: 3750, y: 1640, members: [
      { id: "l50", key: "maple-fang", level: 16, x: 3760, y: 1700 },
      { id: "l51", key: "maple-fang", level: 16, x: 3740, y: 1580 },
    ] },
    { id: "s42", key: "maple-fang", level: 16, x: 3800, y: 1480, members: [
      { id: "l52", key: "maple-fang", level: 16, x: 3800, y: 1480 },
    ] },
    { id: "s43", key: "stairs-ringtail-civet", level: 16, x: 3900, y: 2140, members: [
      { id: "l53", key: "stairs-ringtail-civet", level: 16, x: 3900, y: 2140 },
    ] },
    { id: "s44", key: "stairs-ringtail-civet", level: 16, x: 4000, y: 1790, members: [
      { id: "l54", key: "stairs-ringtail-civet", level: 16, x: 4000, y: 1860 },
      { id: "l55", key: "stairs-ringtail-civet", level: 16, x: 4000, y: 1720 },
    ] },
    { id: "s45", key: "slate-pangolin", level: 15, x: 4140, y: 2080, members: [
      { id: "l56", key: "slate-pangolin", level: 15, x: 4140, y: 2080 },
    ] },
    { id: "s46", key: "maple-fang", level: 16, x: 4200, y: 1640, members: [
      { id: "l57", key: "maple-fang", level: 16, x: 4200, y: 1640 },
    ] },
    { id: "s47", key: "slate-pangolin", level: 15, x: 4400, y: 2060, members: [
      { id: "l58", key: "slate-pangolin", level: 15, x: 4400, y: 2060 },
    ] },
    { id: "s48", key: "slate-pangolin", level: 15, x: 4560, y: 1840, members: [
      { id: "l59", key: "slate-pangolin", level: 15, x: 4560, y: 1840 },
    ] },
    { id: "s49", key: "slate-pangolin", level: 15, x: 4640, y: 2120, members: [
      { id: "l60", key: "slate-pangolin", level: 15, x: 4640, y: 2120 },
    ] },
    { id: "s50", key: "slate-pangolin", level: 15, x: 4840, y: 1480, members: [
      { id: "l61", key: "slate-pangolin", level: 15, x: 4840, y: 1480 },
    ] },
    { id: "s51", key: "slate-pangolin", level: 15, x: 4900, y: 1850, members: [
      { id: "l62", key: "slate-pangolin", level: 15, x: 4900, y: 1920 },
      { id: "l63", key: "slate-pangolin", level: 15, x: 4900, y: 1780 },
    ] },
    { id: "s52", key: "slate-pangolin", level: 15, x: 5040, y: 1650, members: [
      { id: "l64", key: "slate-pangolin", level: 15, x: 5100, y: 1620 },
      { id: "l65", key: "slate-pangolin", level: 15, x: 4980, y: 1680 },
    ] },
    { id: "s53", key: "log-grub", level: 14, x: 5260, y: 2040, members: [
      { id: "l66", key: "log-grub", level: 14, x: 5260, y: 2040 },
    ] },
    { id: "s54", key: "log-grub", level: 14, x: 5620, y: 1480, members: [
      { id: "l67", key: "log-grub", level: 14, x: 5620, y: 1480 },
    ] },
    { id: "s55", key: "log-grub", level: 14, x: 5660, y: 2320, members: [
      { id: "l68", key: "log-grub", level: 14, x: 5660, y: 2320 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 6680, y: 2080, members: [
      { id: "l69", key: "log-grub", level: 14, x: 6680, y: 2080 },
    ] },
    { id: "s57", key: "stairs-wavefin-viper", level: 18, x: 420, y: 2560, members: [
      { id: "l70", key: "stairs-wavefin-viper", level: 18, x: 420, y: 2560 },
    ] },
    { id: "s58", key: "stairs-wavefin-viper", level: 18, x: 560, y: 2260, members: [
      { id: "l71", key: "stairs-wavefin-viper", level: 18, x: 560, y: 2260 },
    ] },
    { id: "s59", key: "stairs-wavefin-viper", level: 18, x: 630, y: 2480, members: [
      { id: "l72", key: "stairs-wavefin-viper", level: 18, x: 700, y: 2480 },
      { id: "l73", key: "stairs-wavefin-viper", level: 18, x: 560, y: 2480 },
    ] },
    { id: "s60", key: "stairs-wavefin-viper", level: 18, x: 660, y: 2800, members: [
      { id: "l74", key: "stairs-wavefin-viper", level: 18, x: 660, y: 2800 },
    ] },
    { id: "s61", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2580, members: [
      { id: "l75", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2580 },
    ] },
    { id: "s62", key: "stairs-wavefin-viper", level: 18, x: 1210, y: 2440, members: [
      { id: "l76", key: "stairs-wavefin-viper", level: 18, x: 1140, y: 2440 },
      { id: "l77", key: "stairs-wavefin-viper", level: 18, x: 1280, y: 2440 },
    ] },
    { id: "s63", key: "stairs-wavefin-viper", level: 18, x: 1560, y: 2180, members: [
      { id: "l78", key: "stairs-wavefin-viper", level: 18, x: 1560, y: 2180 },
    ] },
    { id: "s64", key: "stairs-wavefin-viper", level: 17, x: 2100, y: 2200, members: [
      { id: "l79", key: "stairs-wavefin-viper", level: 17, x: 2100, y: 2200 },
    ] },
    { id: "s65", key: "stairs-wavefin-viper", level: 17, x: 2300, y: 2280, members: [
      { id: "l80", key: "stairs-wavefin-viper", level: 17, x: 2300, y: 2280 },
    ] },
    { id: "s66", key: "stairs-ringtail-civet", level: 17, x: 2560, y: 2640, members: [
      { id: "l81", key: "stairs-ringtail-civet", level: 17, x: 2560, y: 2640 },
    ] },
    { id: "s67", key: "stairs-ringtail-civet", level: 17, x: 2740, y: 2860, members: [
      { id: "l82", key: "stairs-ringtail-civet", level: 17, x: 2740, y: 2860 },
    ] },
    { id: "s68", key: "stairs-ringtail-civet", level: 17, x: 2860, y: 2660, members: [
      { id: "l83", key: "stairs-ringtail-civet", level: 17, x: 2860, y: 2660 },
    ] },
    { id: "s69", key: "stairs-ringtail-civet", level: 17, x: 3060, y: 2720, members: [
      { id: "l84", key: "stairs-ringtail-civet", level: 17, x: 3060, y: 2720 },
    ] },
    { id: "s70", key: "stairs-ringtail-civet", level: 17, x: 3080, y: 2500, members: [
      { id: "l85", key: "stairs-ringtail-civet", level: 17, x: 3080, y: 2500 },
    ] },
    { id: "s71", key: "stairs-ringtail-civet", level: 16, x: 3300, y: 2500, members: [
      { id: "l86", key: "stairs-ringtail-civet", level: 16, x: 3300, y: 2500 },
    ] },
    { id: "s72", key: "stairs-ringtail-civet", level: 16, x: 3380, y: 2300, members: [
      { id: "l87", key: "stairs-ringtail-civet", level: 16, x: 3380, y: 2300 },
    ] },
    { id: "s73", key: "stairs-ringtail-civet", level: 16, x: 3480, y: 2480, members: [
      { id: "l88", key: "stairs-ringtail-civet", level: 16, x: 3540, y: 2500 },
      { id: "l89", key: "stairs-ringtail-civet", level: 16, x: 3420, y: 2460 },
    ] },
    { id: "s74", key: "stairs-ringtail-civet", level: 16, x: 3670, y: 2220, members: [
      { id: "l90", key: "stairs-ringtail-civet", level: 16, x: 3640, y: 2280 },
      { id: "l91", key: "stairs-ringtail-civet", level: 16, x: 3700, y: 2160 },
    ] },
    { id: "s75", key: "stairs-ringtail-civet", level: 16, x: 3940, y: 2490, members: [
      { id: "l92", key: "stairs-ringtail-civet", level: 16, x: 3880, y: 2460 },
      { id: "l93", key: "stairs-ringtail-civet", level: 16, x: 4000, y: 2520 },
    ] },
    { id: "s76", key: "slate-pangolin", level: 15, x: 4480, y: 2320, members: [
      { id: "l94", key: "slate-pangolin", level: 15, x: 4480, y: 2320 },
    ] },
    { id: "s77", key: "slate-pangolin", level: 16, x: 4540, y: 2740, members: [
      { id: "l95", key: "slate-pangolin", level: 16, x: 4540, y: 2740 },
    ] },
    { id: "s78", key: "log-grub", level: 15, x: 5920, y: 2600, members: [
      { id: "l96", key: "log-grub", level: 15, x: 5920, y: 2600 },
    ] },
    { id: "s79", key: "log-grub", level: 14, x: 6220, y: 2460, members: [
      { id: "l97", key: "log-grub", level: 14, x: 6220, y: 2460 },
    ] },
    { id: "s80", key: "log-grub", level: 15, x: 6300, y: 2860, members: [
      { id: "l98", key: "log-grub", level: 15, x: 6320, y: 2920 },
      { id: "l99", key: "log-grub", level: 15, x: 6280, y: 2800 },
    ] },
    { id: "s81", key: "log-grub", level: 14, x: 6420, y: 2690, members: [
      { id: "l100", key: "log-grub", level: 14, x: 6400, y: 2640 },
      { id: "l101", key: "log-grub", level: 14, x: 6440, y: 2740 },
    ] },
    { id: "s82", key: "stairs-wavefin-viper", level: 18, x: 500, y: 3340, members: [
      { id: "l102", key: "stairs-wavefin-viper", level: 18, x: 500, y: 3340 },
    ] },
    { id: "s83", key: "stairs-wavefin-viper", level: 18, x: 540, y: 3040, members: [
      { id: "l103", key: "stairs-wavefin-viper", level: 18, x: 540, y: 3040 },
    ] },
    { id: "s84", key: "stairs-wavefin-viper", level: 18, x: 740, y: 3500, members: [
      { id: "l104", key: "stairs-wavefin-viper", level: 18, x: 740, y: 3500 },
    ] },
    { id: "s85", key: "stairs-wavefin-viper", level: 18, x: 850, y: 3200, members: [
      { id: "l105", key: "stairs-wavefin-viper", level: 18, x: 920, y: 3200 },
      { id: "l106", key: "stairs-wavefin-viper", level: 18, x: 780, y: 3200 },
    ] },
    { id: "s86", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2980, members: [
      { id: "l107", key: "stairs-wavefin-viper", level: 18, x: 920, y: 2980 },
    ] },
    { id: "s87", key: "stairs-wavefin-viper", level: 18, x: 940, y: 3470, members: [
      { id: "l108", key: "stairs-wavefin-viper", level: 18, x: 1000, y: 3500 },
      { id: "l109", key: "stairs-wavefin-viper", level: 18, x: 880, y: 3440 },
    ] },
    { id: "s88", key: "stairs-wavefin-viper", level: 18, x: 1240, y: 3500, members: [
      { id: "l110", key: "stairs-wavefin-viper", level: 18, x: 1240, y: 3500 },
    ] },
    { id: "s89", key: "stairs-wavefin-viper", level: 18, x: 1580, y: 3440, members: [
      { id: "l111", key: "stairs-wavefin-viper", level: 18, x: 1580, y: 3440 },
    ] },
    { id: "s90", key: "stairs-wavefin-viper", level: 18, x: 1920, y: 3180, members: [
      { id: "l112", key: "stairs-wavefin-viper", level: 18, x: 1980, y: 3160 },
      { id: "l113", key: "stairs-wavefin-viper", level: 18, x: 1860, y: 3200 },
    ] },
    { id: "s91", key: "stairs-wavefin-viper", level: 18, x: 1960, y: 3460, members: [
      { id: "l114", key: "stairs-wavefin-viper", level: 18, x: 1960, y: 3460 },
    ] },
    { id: "s92", key: "stairs-wavefin-viper", level: 17, x: 2200, y: 2880, members: [
      { id: "l115", key: "stairs-wavefin-viper", level: 17, x: 2200, y: 2880 },
    ] },
    { id: "s93", key: "stairs-wavefin-viper", level: 18, x: 2220, y: 3500, members: [
      { id: "l116", key: "stairs-wavefin-viper", level: 18, x: 2220, y: 3500 },
    ] },
    { id: "s94", key: "stairs-wavefin-viper", level: 18, x: 2280, y: 3270, members: [
      { id: "l117", key: "stairs-wavefin-viper", level: 18, x: 2220, y: 3240 },
      { id: "l118", key: "stairs-wavefin-viper", level: 18, x: 2340, y: 3300 },
    ] },
    { id: "s95", key: "stairs-ringtail-civet", level: 17, x: 2580, y: 3380, members: [
      { id: "l119", key: "stairs-ringtail-civet", level: 17, x: 2580, y: 3380 },
    ] },
    { id: "s96", key: "stairs-ringtail-civet", level: 17, x: 2820, y: 3340, members: [
      { id: "l120", key: "stairs-ringtail-civet", level: 17, x: 2820, y: 3340 },
    ] },
    { id: "s97", key: "stairs-ringtail-civet", level: 17, x: 3020, y: 3280, members: [
      { id: "l121", key: "stairs-ringtail-civet", level: 17, x: 3020, y: 3280 },
    ] },
    { id: "s98", key: "stairs-ringtail-civet", level: 17, x: 3080, y: 3480, members: [
      { id: "l122", key: "stairs-ringtail-civet", level: 17, x: 3080, y: 3480 },
    ] },
    { id: "s99", key: "stairs-ringtail-civet", level: 17, x: 3350, y: 3080, members: [
      { id: "l123", key: "stairs-ringtail-civet", level: 17, x: 3320, y: 3140 },
      { id: "l124", key: "stairs-ringtail-civet", level: 17, x: 3380, y: 3020 },
    ] },
    { id: "s100", key: "stairs-ringtail-civet", level: 17, x: 3520, y: 3410, members: [
      { id: "l125", key: "stairs-ringtail-civet", level: 17, x: 3520, y: 3480 },
      { id: "l126", key: "stairs-ringtail-civet", level: 17, x: 3520, y: 3340 },
    ] },
    { id: "s101", key: "stairs-ringtail-civet", level: 16, x: 3800, y: 3010, members: [
      { id: "l127", key: "stairs-ringtail-civet", level: 16, x: 3800, y: 3080 },
      { id: "l128", key: "stairs-ringtail-civet", level: 16, x: 3800, y: 2940 },
    ] },
    { id: "s102", key: "stairs-ringtail-civet", level: 16, x: 4100, y: 2900, members: [
      { id: "l129", key: "stairs-ringtail-civet", level: 16, x: 4100, y: 2900 },
    ] },
    { id: "s103", key: "stairs-ringtail-civet", level: 16, x: 4280, y: 3060, members: [
      { id: "l130", key: "stairs-ringtail-civet", level: 16, x: 4280, y: 3060 },
    ] },
    { id: "s104", key: "stairs-ringtail-civet", level: 16, x: 4480, y: 3360, members: [
      { id: "l131", key: "stairs-ringtail-civet", level: 16, x: 4480, y: 3360 },
    ] },
    { id: "s105", key: "stairs-ringtail-civet", level: 16, x: 4740, y: 3300, members: [
      { id: "l132", key: "stairs-ringtail-civet", level: 16, x: 4740, y: 3300 },
    ] },
    { id: "s106", key: "log-grub", level: 14, x: 4920, y: 3500, members: [
      { id: "l133", key: "log-grub", level: 14, x: 4920, y: 3500 },
    ] },
    { id: "s107", key: "slate-pangolin", level: 16, x: 5100, y: 3220, members: [
      { id: "l134", key: "slate-pangolin", level: 16, x: 5100, y: 3220 },
    ] },
    { id: "s108", key: "slate-pangolin", level: 15, x: 5380, y: 3220, members: [
      { id: "l135", key: "slate-pangolin", level: 15, x: 5380, y: 3220 },
    ] },
    { id: "s109", key: "slate-pangolin", level: 15, x: 5660, y: 3080, members: [
      { id: "l136", key: "slate-pangolin", level: 15, x: 5660, y: 3080 },
    ] },
    { id: "s110", key: "log-grub", level: 15, x: 5700, y: 3320, members: [
      { id: "l137", key: "log-grub", level: 15, x: 5700, y: 3320 },
    ] },
    { id: "s111", key: "slate-pangolin", level: 15, x: 5920, y: 3500, members: [
      { id: "l138", key: "slate-pangolin", level: 15, x: 5920, y: 3500 },
    ] },
    { id: "s112", key: "log-grub", level: 15, x: 6140, y: 3140, members: [
      { id: "l139", key: "log-grub", level: 15, x: 6140, y: 3140 },
    ] },
    { id: "s113", key: "log-grub", level: 14, x: 6200, y: 3430, members: [
      { id: "l140", key: "log-grub", level: 14, x: 6200, y: 3500 },
      { id: "l141", key: "log-grub", level: 14, x: 6200, y: 3360 },
    ] },
    { id: "s114", key: "log-grub", level: 14, x: 6400, y: 3120, members: [
      { id: "l142", key: "log-grub", level: 14, x: 6400, y: 3120 },
    ] },
    { id: "s115", key: "log-grub", level: 14, x: 6640, y: 2880, members: [
      { id: "l143", key: "log-grub", level: 14, x: 6640, y: 2880 },
    ] },
    { id: "s116", key: "log-grub", level: 14, x: 6680, y: 3140, members: [
      { id: "l144", key: "log-grub", level: 14, x: 6680, y: 3140 },
    ] },
  ],
  // thunder-plateau-01: 173 ตัว (เดี่ยว 107 · คู่ 33) · รวมกับฝูง 127 = 300
  "thunder-plateau-01": [
    { id: "s1", key: "camp-gale-wheel", level: 29, x: 490, y: 650, members: [
      { id: "l1", key: "camp-gale-wheel", level: 29, x: 550, y: 680 },
      { id: "l2", key: "camp-gale-wheel", level: 29, x: 430, y: 620 },
    ] },
    { id: "s2", key: "camp-gale-wheel", level: 29, x: 1790, y: 660, members: [
      { id: "l3", key: "camp-gale-wheel", level: 29, x: 1790, y: 660 },
    ] },
    { id: "s3", key: "camp-gale-wheel", level: 29, x: 2370, y: 420, members: [
      { id: "l4", key: "camp-gale-wheel", level: 29, x: 2370, y: 420 },
    ] },
    { id: "s4", key: "camp-provision-rat", level: 27, x: 2430, y: 700, members: [
      { id: "l5", key: "camp-provision-rat", level: 27, x: 2430, y: 700 },
    ] },
    { id: "s5", key: "camp-provision-rat", level: 27, x: 2750, y: 300, members: [
      { id: "l6", key: "camp-provision-rat", level: 27, x: 2750, y: 300 },
    ] },
    { id: "s6", key: "camp-provision-rat", level: 27, x: 3070, y: 460, members: [
      { id: "l7", key: "camp-provision-rat", level: 27, x: 3070, y: 460 },
    ] },
    { id: "s7", key: "camp-provision-rat", level: 28, x: 4050, y: 300, members: [
      { id: "l8", key: "camp-provision-rat", level: 28, x: 4050, y: 300 },
    ] },
    { id: "s8", key: "camp-provision-rat", level: 28, x: 4110, y: 680, members: [
      { id: "l9", key: "camp-provision-rat", level: 28, x: 4110, y: 680 },
    ] },
    { id: "s9", key: "camp-provision-rat", level: 28, x: 4250, y: 540, members: [
      { id: "l10", key: "camp-provision-rat", level: 28, x: 4250, y: 540 },
    ] },
    { id: "s10", key: "camp-provision-rat", level: 28, x: 4910, y: 400, members: [
      { id: "l11", key: "camp-provision-rat", level: 28, x: 4910, y: 400 },
    ] },
    { id: "s11", key: "mill-shale-gecko", level: 31, x: 5250, y: 680, members: [
      { id: "l12", key: "mill-shale-gecko", level: 31, x: 5250, y: 680 },
    ] },
    { id: "s12", key: "mill-shale-gecko", level: 31, x: 5310, y: 340, members: [
      { id: "l13", key: "mill-shale-gecko", level: 31, x: 5310, y: 340 },
    ] },
    { id: "s13", key: "mill-shale-gecko", level: 31, x: 5550, y: 390, members: [
      { id: "l14", key: "mill-shale-gecko", level: 31, x: 5550, y: 460 },
      { id: "l15", key: "mill-shale-gecko", level: 31, x: 5550, y: 320 },
    ] },
    { id: "s14", key: "mill-shale-gecko", level: 31, x: 5710, y: 640, members: [
      { id: "l16", key: "mill-shale-gecko", level: 31, x: 5710, y: 640 },
    ] },
    { id: "s15", key: "mill-shale-gecko", level: 31, x: 5750, y: 300, members: [
      { id: "l17", key: "mill-shale-gecko", level: 31, x: 5750, y: 300 },
    ] },
    { id: "s16", key: "mill-shale-gecko", level: 32, x: 6490, y: 600, members: [
      { id: "l18", key: "mill-shale-gecko", level: 32, x: 6490, y: 600 },
    ] },
    { id: "s17", key: "camp-gale-wheel", level: 30, x: 350, y: 1320, members: [
      { id: "l19", key: "camp-gale-wheel", level: 30, x: 350, y: 1320 },
    ] },
    { id: "s18", key: "camp-gale-wheel", level: 29, x: 650, y: 1220, members: [
      { id: "l20", key: "camp-gale-wheel", level: 29, x: 650, y: 1220 },
    ] },
    { id: "s19", key: "camp-gale-wheel", level: 29, x: 670, y: 980, members: [
      { id: "l21", key: "camp-gale-wheel", level: 29, x: 670, y: 980 },
    ] },
    { id: "s20", key: "camp-gale-wheel", level: 29, x: 810, y: 800, members: [
      { id: "l22", key: "camp-gale-wheel", level: 29, x: 810, y: 800 },
    ] },
    { id: "s21", key: "camp-gale-wheel", level: 29, x: 1610, y: 560, members: [
      { id: "l23", key: "camp-gale-wheel", level: 29, x: 1610, y: 560 },
    ] },
    { id: "s22", key: "camp-gale-wheel", level: 30, x: 1310, y: 1330, members: [
      { id: "l24", key: "camp-gale-wheel", level: 30, x: 1310, y: 1400 },
      { id: "l25", key: "camp-gale-wheel", level: 30, x: 1310, y: 1260 },
    ] },
    { id: "s23", key: "camp-gale-wheel", level: 29, x: 1890, y: 940, members: [
      { id: "l26", key: "camp-gale-wheel", level: 29, x: 1890, y: 940 },
    ] },
    { id: "s24", key: "camp-gale-wheel", level: 30, x: 2010, y: 1200, members: [
      { id: "l27", key: "camp-gale-wheel", level: 30, x: 2010, y: 1200 },
    ] },
    { id: "s25", key: "camp-gale-wheel", level: 29, x: 2150, y: 820, members: [
      { id: "l28", key: "camp-gale-wheel", level: 29, x: 2150, y: 820 },
    ] },
    { id: "s26", key: "camp-provision-rat", level: 27, x: 2730, y: 820, members: [
      { id: "l29", key: "camp-provision-rat", level: 27, x: 2730, y: 820 },
    ] },
    { id: "s27", key: "camp-provision-rat", level: 27, x: 3010, y: 900, members: [
      { id: "l30", key: "camp-provision-rat", level: 27, x: 3010, y: 900 },
    ] },
    { id: "s28", key: "camp-provision-rat", level: 27, x: 3930, y: 870, members: [
      { id: "l31", key: "camp-provision-rat", level: 27, x: 3870, y: 900 },
      { id: "l32", key: "camp-provision-rat", level: 27, x: 3990, y: 840 },
    ] },
    { id: "s29", key: "camp-provision-rat", level: 28, x: 4200, y: 880, members: [
      { id: "l33", key: "camp-provision-rat", level: 28, x: 4270, y: 880 },
      { id: "l34", key: "camp-provision-rat", level: 28, x: 4130, y: 880 },
    ] },
    { id: "s30", key: "camp-provision-rat", level: 28, x: 4480, y: 720, members: [
      { id: "l35", key: "camp-provision-rat", level: 28, x: 4550, y: 720 },
      { id: "l36", key: "camp-provision-rat", level: 28, x: 4410, y: 720 },
    ] },
    { id: "s31", key: "camp-provision-rat", level: 28, x: 4590, y: 1140, members: [
      { id: "l37", key: "camp-provision-rat", level: 28, x: 4590, y: 1140 },
    ] },
    { id: "s32", key: "camp-provision-rat", level: 27, x: 4710, y: 1380, members: [
      { id: "l38", key: "camp-provision-rat", level: 27, x: 4710, y: 1380 },
    ] },
    { id: "s33", key: "camp-provision-rat", level: 28, x: 4870, y: 820, members: [
      { id: "l39", key: "camp-provision-rat", level: 28, x: 4870, y: 820 },
    ] },
    { id: "s34", key: "camp-provision-rat", level: 27, x: 4890, y: 1060, members: [
      { id: "l40", key: "camp-provision-rat", level: 27, x: 4890, y: 1060 },
    ] },
    { id: "s35", key: "mill-shale-gecko", level: 31, x: 4950, y: 1280, members: [
      { id: "l41", key: "mill-shale-gecko", level: 31, x: 4950, y: 1280 },
    ] },
    { id: "s36", key: "mill-shale-gecko", level: 31, x: 5130, y: 1140, members: [
      { id: "l42", key: "mill-shale-gecko", level: 31, x: 5130, y: 1140 },
    ] },
    { id: "s37", key: "mill-shale-gecko", level: 31, x: 5370, y: 1340, members: [
      { id: "l43", key: "mill-shale-gecko", level: 31, x: 5370, y: 1340 },
    ] },
    { id: "s38", key: "mill-shale-gecko", level: 31, x: 5470, y: 1040, members: [
      { id: "l44", key: "mill-shale-gecko", level: 31, x: 5470, y: 1040 },
    ] },
    { id: "s39", key: "mill-shale-gecko", level: 31, x: 5490, y: 720, members: [
      { id: "l45", key: "mill-shale-gecko", level: 31, x: 5490, y: 720 },
    ] },
    { id: "s40", key: "mill-shale-gecko", level: 31, x: 5750, y: 1060, members: [
      { id: "l46", key: "mill-shale-gecko", level: 31, x: 5750, y: 1060 },
    ] },
    { id: "s41", key: "mill-shale-gecko", level: 31, x: 6210, y: 1340, members: [
      { id: "l47", key: "mill-shale-gecko", level: 31, x: 6210, y: 1340 },
    ] },
    { id: "s42", key: "mill-shale-gecko", level: 31, x: 6750, y: 1040, members: [
      { id: "l48", key: "mill-shale-gecko", level: 31, x: 6750, y: 1040 },
    ] },
    { id: "s43", key: "mill-shale-gecko", level: 32, x: 6430, y: 1340, members: [
      { id: "l49", key: "mill-shale-gecko", level: 32, x: 6430, y: 1340 },
    ] },
    { id: "s44", key: "mill-shale-gecko", level: 32, x: 6510, y: 1040, members: [
      { id: "l50", key: "mill-shale-gecko", level: 32, x: 6510, y: 1040 },
    ] },
    { id: "s45", key: "mill-shale-gecko", level: 32, x: 6710, y: 1310, members: [
      { id: "l51", key: "mill-shale-gecko", level: 32, x: 6710, y: 1380 },
      { id: "l52", key: "mill-shale-gecko", level: 32, x: 6710, y: 1240 },
    ] },
    { id: "s46", key: "camp-gale-wheel", level: 30, x: 510, y: 1520, members: [
      { id: "l53", key: "camp-gale-wheel", level: 30, x: 510, y: 1520 },
    ] },
    { id: "s47", key: "camp-gale-wheel", level: 30, x: 810, y: 1500, members: [
      { id: "l54", key: "camp-gale-wheel", level: 30, x: 810, y: 1500 },
    ] },
    { id: "s48", key: "camp-pollen-maw", level: 29, x: 1310, y: 2040, members: [
      { id: "l55", key: "camp-pollen-maw", level: 29, x: 1310, y: 2040 },
    ] },
    { id: "s49", key: "camp-gale-wheel", level: 30, x: 1590, y: 1540, members: [
      { id: "l56", key: "camp-gale-wheel", level: 30, x: 1590, y: 1540 },
    ] },
    { id: "s50", key: "camp-gale-wheel", level: 30, x: 1950, y: 1920, members: [
      { id: "l57", key: "camp-gale-wheel", level: 30, x: 1950, y: 1920 },
    ] },
    { id: "s51", key: "camp-gale-wheel", level: 30, x: 2150, y: 1700, members: [
      { id: "l58", key: "camp-gale-wheel", level: 30, x: 2150, y: 1700 },
    ] },
    { id: "s52", key: "camp-pollen-maw", level: 28, x: 2230, y: 1890, members: [
      { id: "l59", key: "camp-pollen-maw", level: 28, x: 2230, y: 1960 },
      { id: "l60", key: "camp-pollen-maw", level: 28, x: 2230, y: 1820 },
    ] },
    { id: "s53", key: "camp-gale-wheel", level: 30, x: 2370, y: 1560, members: [
      { id: "l61", key: "camp-gale-wheel", level: 30, x: 2370, y: 1560 },
    ] },
    { id: "s54", key: "camp-gale-wheel", level: 29, x: 2530, y: 1840, members: [
      { id: "l62", key: "camp-gale-wheel", level: 29, x: 2530, y: 1840 },
    ] },
    { id: "s55", key: "camp-red-bluff-bison", level: 30, x: 2880, y: 2060, members: [
      { id: "l63", key: "camp-red-bluff-bison", level: 30, x: 2930, y: 2060 },
      { id: "l64", key: "camp-red-bluff-bison", level: 30, x: 2830, y: 2060 },
    ] },
    { id: "s56", key: "camp-red-bluff-bison", level: 30, x: 4430, y: 2120, members: [
      { id: "l65", key: "camp-red-bluff-bison", level: 30, x: 4430, y: 2120 },
    ] },
    { id: "s57", key: "camp-red-bluff-bison", level: 30, x: 4570, y: 1900, members: [
      { id: "l66", key: "camp-red-bluff-bison", level: 30, x: 4570, y: 1900 },
    ] },
    { id: "s58", key: "camp-red-bluff-bison", level: 30, x: 4750, y: 2080, members: [
      { id: "l67", key: "camp-red-bluff-bison", level: 30, x: 4750, y: 2080 },
    ] },
    { id: "s59", key: "camp-red-bluff-bison", level: 30, x: 4830, y: 1740, members: [
      { id: "l68", key: "camp-red-bluff-bison", level: 30, x: 4830, y: 1740 },
    ] },
    { id: "s60", key: "mill-shale-gecko", level: 31, x: 5010, y: 1850, members: [
      { id: "l69", key: "mill-shale-gecko", level: 31, x: 5010, y: 1920 },
      { id: "l70", key: "mill-shale-gecko", level: 31, x: 5010, y: 1780 },
    ] },
    { id: "s61", key: "mill-shale-gecko", level: 31, x: 5090, y: 1530, members: [
      { id: "l71", key: "mill-shale-gecko", level: 31, x: 5090, y: 1600 },
      { id: "l72", key: "mill-shale-gecko", level: 31, x: 5090, y: 1460 },
    ] },
    { id: "s62", key: "mill-shale-gecko", level: 31, x: 5290, y: 1860, members: [
      { id: "l73", key: "mill-shale-gecko", level: 31, x: 5290, y: 1860 },
    ] },
    { id: "s63", key: "camp-coal-pot", level: 30, x: 5400, y: 2040, members: [
      { id: "l74", key: "camp-coal-pot", level: 30, x: 5370, y: 2100 },
      { id: "l75", key: "camp-coal-pot", level: 30, x: 5430, y: 1980 },
    ] },
    { id: "s64", key: "mill-shale-gecko", level: 31, x: 5510, y: 1740, members: [
      { id: "l76", key: "mill-shale-gecko", level: 31, x: 5510, y: 1740 },
    ] },
    { id: "s65", key: "camp-coal-pot", level: 30, x: 5650, y: 1920, members: [
      { id: "l77", key: "camp-coal-pot", level: 30, x: 5650, y: 1920 },
    ] },
    { id: "s66", key: "camp-coal-pot", level: 30, x: 5950, y: 2000, members: [
      { id: "l78", key: "camp-coal-pot", level: 30, x: 5950, y: 2000 },
    ] },
    { id: "s67", key: "mill-shale-gecko", level: 32, x: 6230, y: 1630, members: [
      { id: "l79", key: "mill-shale-gecko", level: 32, x: 6230, y: 1700 },
      { id: "l80", key: "mill-shale-gecko", level: 32, x: 6230, y: 1560 },
    ] },
    { id: "s68", key: "camp-coal-pot", level: 30, x: 6270, y: 2040, members: [
      { id: "l81", key: "camp-coal-pot", level: 30, x: 6270, y: 2040 },
    ] },
    { id: "s69", key: "camp-pollen-maw", level: 29, x: 330, y: 2340, members: [
      { id: "l82", key: "camp-pollen-maw", level: 29, x: 330, y: 2340 },
    ] },
    { id: "s70", key: "camp-gale-wheel", level: 30, x: 330, y: 2600, members: [
      { id: "l83", key: "camp-gale-wheel", level: 30, x: 330, y: 2600 },
    ] },
    { id: "s71", key: "camp-pollen-maw", level: 28, x: 370, y: 2820, members: [
      { id: "l84", key: "camp-pollen-maw", level: 28, x: 370, y: 2820 },
    ] },
    { id: "s72", key: "camp-pollen-maw", level: 28, x: 610, y: 2810, members: [
      { id: "l85", key: "camp-pollen-maw", level: 28, x: 590, y: 2760 },
      { id: "l86", key: "camp-pollen-maw", level: 28, x: 630, y: 2860 },
    ] },
    { id: "s73", key: "camp-pollen-maw", level: 29, x: 670, y: 2300, members: [
      { id: "l87", key: "camp-pollen-maw", level: 29, x: 670, y: 2300 },
    ] },
    { id: "s74", key: "camp-pollen-maw", level: 29, x: 1050, y: 2180, members: [
      { id: "l88", key: "camp-pollen-maw", level: 29, x: 1050, y: 2180 },
    ] },
    { id: "s75", key: "camp-pollen-maw", level: 29, x: 1460, y: 2780, members: [
      { id: "l89", key: "camp-pollen-maw", level: 29, x: 1410, y: 2800 },
      { id: "l90", key: "camp-pollen-maw", level: 29, x: 1510, y: 2760 },
    ] },
    { id: "s76", key: "camp-gale-wheel", level: 30, x: 1700, y: 2340, members: [
      { id: "l91", key: "camp-gale-wheel", level: 30, x: 1670, y: 2280 },
      { id: "l92", key: "camp-gale-wheel", level: 30, x: 1730, y: 2400 },
    ] },
    { id: "s77", key: "camp-gale-wheel", level: 30, x: 1990, y: 2250, members: [
      { id: "l93", key: "camp-gale-wheel", level: 30, x: 2050, y: 2220 },
      { id: "l94", key: "camp-gale-wheel", level: 30, x: 1930, y: 2280 },
    ] },
    { id: "s78", key: "camp-pollen-maw", level: 29, x: 2370, y: 2560, members: [
      { id: "l95", key: "camp-pollen-maw", level: 29, x: 2370, y: 2560 },
    ] },
    { id: "s79", key: "camp-gale-wheel", level: 29, x: 2430, y: 2190, members: [
      { id: "l96", key: "camp-gale-wheel", level: 29, x: 2430, y: 2120 },
      { id: "l97", key: "camp-gale-wheel", level: 29, x: 2430, y: 2260 },
    ] },
    { id: "s80", key: "camp-red-bluff-bison", level: 30, x: 3110, y: 2300, members: [
      { id: "l98", key: "camp-red-bluff-bison", level: 30, x: 3110, y: 2300 },
    ] },
    { id: "s81", key: "camp-red-bluff-bison", level: 30, x: 3210, y: 2580, members: [
      { id: "l99", key: "camp-red-bluff-bison", level: 30, x: 3210, y: 2580 },
    ] },
    { id: "s82", key: "camp-red-bluff-bison", level: 30, x: 3370, y: 2160, members: [
      { id: "l100", key: "camp-red-bluff-bison", level: 30, x: 3370, y: 2160 },
    ] },
    { id: "s83", key: "camp-red-bluff-bison", level: 30, x: 3390, y: 2440, members: [
      { id: "l101", key: "camp-red-bluff-bison", level: 30, x: 3390, y: 2440 },
    ] },
    { id: "s84", key: "camp-red-bluff-bison", level: 30, x: 3410, y: 2760, members: [
      { id: "l102", key: "camp-red-bluff-bison", level: 30, x: 3410, y: 2760 },
    ] },
    { id: "s85", key: "camp-red-bluff-bison", level: 30, x: 3670, y: 2160, members: [
      { id: "l103", key: "camp-red-bluff-bison", level: 30, x: 3670, y: 2160 },
    ] },
    { id: "s86", key: "camp-red-bluff-bison", level: 30, x: 3700, y: 2460, members: [
      { id: "l104", key: "camp-red-bluff-bison", level: 30, x: 3630, y: 2460 },
      { id: "l105", key: "camp-red-bluff-bison", level: 30, x: 3770, y: 2460 },
    ] },
    { id: "s87", key: "camp-red-bluff-bison", level: 30, x: 3710, y: 2780, members: [
      { id: "l106", key: "camp-red-bluff-bison", level: 30, x: 3710, y: 2780 },
    ] },
    { id: "s88", key: "camp-red-bluff-bison", level: 30, x: 3890, y: 2320, members: [
      { id: "l107", key: "camp-red-bluff-bison", level: 30, x: 3890, y: 2320 },
    ] },
    { id: "s89", key: "camp-red-bluff-bison", level: 30, x: 4140, y: 2320, members: [
      { id: "l108", key: "camp-red-bluff-bison", level: 30, x: 4210, y: 2320 },
      { id: "l109", key: "camp-red-bluff-bison", level: 30, x: 4070, y: 2320 },
    ] },
    { id: "s90", key: "camp-red-bluff-bison", level: 31, x: 4250, y: 2650, members: [
      { id: "l110", key: "camp-red-bluff-bison", level: 31, x: 4310, y: 2620 },
      { id: "l111", key: "camp-red-bluff-bison", level: 31, x: 4190, y: 2680 },
    ] },
    { id: "s91", key: "camp-red-bluff-bison", level: 31, x: 4590, y: 2300, members: [
      { id: "l112", key: "camp-red-bluff-bison", level: 31, x: 4590, y: 2300 },
    ] },
    { id: "s92", key: "camp-coal-pot", level: 30, x: 5030, y: 2190, members: [
      { id: "l113", key: "camp-coal-pot", level: 30, x: 4970, y: 2160 },
      { id: "l114", key: "camp-coal-pot", level: 30, x: 5090, y: 2220 },
    ] },
    { id: "s93", key: "camp-coal-pot", level: 30, x: 5270, y: 2540, members: [
      { id: "l115", key: "camp-coal-pot", level: 30, x: 5270, y: 2540 },
    ] },
    { id: "s94", key: "camp-coal-pot", level: 30, x: 5780, y: 2820, members: [
      { id: "l116", key: "camp-coal-pot", level: 30, x: 5850, y: 2820 },
      { id: "l117", key: "camp-coal-pot", level: 30, x: 5710, y: 2820 },
    ] },
    { id: "s95", key: "mill-shale-gecko", level: 32, x: 5830, y: 2260, members: [
      { id: "l118", key: "mill-shale-gecko", level: 32, x: 5830, y: 2260 },
    ] },
    { id: "s96", key: "camp-coal-pot", level: 30, x: 6130, y: 2380, members: [
      { id: "l119", key: "camp-coal-pot", level: 30, x: 6130, y: 2380 },
    ] },
    { id: "s97", key: "mill-shale-gecko", level: 32, x: 6340, y: 2300, members: [
      { id: "l120", key: "mill-shale-gecko", level: 32, x: 6410, y: 2300 },
      { id: "l121", key: "mill-shale-gecko", level: 32, x: 6270, y: 2300 },
    ] },
    { id: "s98", key: "camp-coal-pot", level: 30, x: 6690, y: 2240, members: [
      { id: "l122", key: "camp-coal-pot", level: 30, x: 6690, y: 2240 },
    ] },
    { id: "s99", key: "mill-shale-gecko", level: 32, x: 6790, y: 2580, members: [
      { id: "l123", key: "mill-shale-gecko", level: 32, x: 6790, y: 2580 },
    ] },
    { id: "s100", key: "camp-pollen-maw", level: 28, x: 330, y: 3040, members: [
      { id: "l124", key: "camp-pollen-maw", level: 28, x: 330, y: 3040 },
    ] },
    { id: "s101", key: "camp-pollen-maw", level: 28, x: 570, y: 3060, members: [
      { id: "l125", key: "camp-pollen-maw", level: 28, x: 570, y: 3060 },
    ] },
    { id: "s102", key: "camp-pollen-maw", level: 28, x: 790, y: 3300, members: [
      { id: "l126", key: "camp-pollen-maw", level: 28, x: 790, y: 3300 },
    ] },
    { id: "s103", key: "camp-pollen-maw", level: 28, x: 1370, y: 3320, members: [
      { id: "l127", key: "camp-pollen-maw", level: 28, x: 1370, y: 3320 },
    ] },
    { id: "s104", key: "camp-pollen-maw", level: 29, x: 1850, y: 3320, members: [
      { id: "l128", key: "camp-pollen-maw", level: 29, x: 1850, y: 3320 },
    ] },
    { id: "s105", key: "camp-pollen-maw", level: 29, x: 1890, y: 3580, members: [
      { id: "l129", key: "camp-pollen-maw", level: 29, x: 1890, y: 3580 },
    ] },
    { id: "s106", key: "camp-pollen-maw", level: 29, x: 1930, y: 3140, members: [
      { id: "l130", key: "camp-pollen-maw", level: 29, x: 1910, y: 3080 },
      { id: "l131", key: "camp-pollen-maw", level: 29, x: 1950, y: 3200 },
    ] },
    { id: "s107", key: "camp-pollen-maw", level: 29, x: 2110, y: 3570, members: [
      { id: "l132", key: "camp-pollen-maw", level: 29, x: 2110, y: 3640 },
      { id: "l133", key: "camp-pollen-maw", level: 29, x: 2110, y: 3500 },
    ] },
    { id: "s108", key: "camp-pollen-maw", level: 29, x: 2250, y: 3320, members: [
      { id: "l134", key: "camp-pollen-maw", level: 29, x: 2250, y: 3320 },
    ] },
    { id: "s109", key: "camp-pollen-maw", level: 29, x: 2670, y: 3420, members: [
      { id: "l135", key: "camp-pollen-maw", level: 29, x: 2670, y: 3420 },
    ] },
    { id: "s110", key: "camp-pollen-maw", level: 29, x: 2890, y: 3050, members: [
      { id: "l136", key: "camp-pollen-maw", level: 29, x: 2890, y: 3120 },
      { id: "l137", key: "camp-pollen-maw", level: 29, x: 2890, y: 2980 },
    ] },
    { id: "s111", key: "camp-pollen-maw", level: 29, x: 2930, y: 3340, members: [
      { id: "l138", key: "camp-pollen-maw", level: 29, x: 2930, y: 3340 },
    ] },
    { id: "s112", key: "camp-pollen-maw", level: 29, x: 3190, y: 3340, members: [
      { id: "l139", key: "camp-pollen-maw", level: 29, x: 3190, y: 3340 },
    ] },
    { id: "s113", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 2960, members: [
      { id: "l140", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 2960 },
    ] },
    { id: "s114", key: "camp-red-bluff-bison", level: 31, x: 3450, y: 3200, members: [
      { id: "l141", key: "camp-red-bluff-bison", level: 31, x: 3450, y: 3200 },
    ] },
    { id: "s115", key: "camp-red-bluff-bison", level: 31, x: 3670, y: 3120, members: [
      { id: "l142", key: "camp-red-bluff-bison", level: 31, x: 3670, y: 3120 },
    ] },
    { id: "s116", key: "camp-red-bluff-bison", level: 31, x: 3710, y: 3400, members: [
      { id: "l143", key: "camp-red-bluff-bison", level: 31, x: 3710, y: 3400 },
    ] },
    { id: "s117", key: "camp-red-bluff-bison", level: 31, x: 3930, y: 2980, members: [
      { id: "l144", key: "camp-red-bluff-bison", level: 31, x: 3930, y: 2980 },
    ] },
    { id: "s118", key: "camp-red-bluff-bison", level: 31, x: 4230, y: 3580, members: [
      { id: "l145", key: "camp-red-bluff-bison", level: 31, x: 4230, y: 3580 },
    ] },
    { id: "s119", key: "camp-red-bluff-bison", level: 31, x: 4330, y: 3260, members: [
      { id: "l146", key: "camp-red-bluff-bison", level: 31, x: 4330, y: 3260 },
    ] },
    { id: "s120", key: "camp-coal-pot", level: 30, x: 4510, y: 3510, members: [
      { id: "l147", key: "camp-coal-pot", level: 30, x: 4510, y: 3580 },
      { id: "l148", key: "camp-coal-pot", level: 30, x: 4510, y: 3440 },
    ] },
    { id: "s121", key: "camp-coal-pot", level: 30, x: 4810, y: 3580, members: [
      { id: "l149", key: "camp-coal-pot", level: 30, x: 4810, y: 3580 },
    ] },
    { id: "s122", key: "camp-coal-pot", level: 30, x: 5030, y: 2980, members: [
      { id: "l150", key: "camp-coal-pot", level: 30, x: 5030, y: 2980 },
    ] },
    { id: "s123", key: "camp-coal-pot", level: 30, x: 5270, y: 3560, members: [
      { id: "l151", key: "camp-coal-pot", level: 30, x: 5270, y: 3560 },
    ] },
    { id: "s124", key: "camp-coal-pot", level: 30, x: 5430, y: 3360, members: [
      { id: "l152", key: "camp-coal-pot", level: 30, x: 5430, y: 3360 },
    ] },
    { id: "s125", key: "camp-coal-pot", level: 30, x: 5970, y: 3380, members: [
      { id: "l153", key: "camp-coal-pot", level: 30, x: 5970, y: 3380 },
    ] },
    { id: "s126", key: "camp-coal-pot", level: 30, x: 6210, y: 3180, members: [
      { id: "l154", key: "camp-coal-pot", level: 30, x: 6210, y: 3180 },
    ] },
    { id: "s127", key: "camp-coal-pot", level: 30, x: 6390, y: 3440, members: [
      { id: "l155", key: "camp-coal-pot", level: 30, x: 6390, y: 3440 },
    ] },
    { id: "s128", key: "camp-coal-pot", level: 30, x: 6460, y: 3100, members: [
      { id: "l156", key: "camp-coal-pot", level: 30, x: 6530, y: 3100 },
      { id: "l157", key: "camp-coal-pot", level: 30, x: 6390, y: 3100 },
    ] },
    { id: "s129", key: "camp-coal-pot", level: 30, x: 6790, y: 2980, members: [
      { id: "l158", key: "camp-coal-pot", level: 30, x: 6790, y: 2980 },
    ] },
    { id: "s130", key: "camp-coal-pot", level: 30, x: 6790, y: 3190, members: [
      { id: "l159", key: "camp-coal-pot", level: 30, x: 6790, y: 3260 },
      { id: "l160", key: "camp-coal-pot", level: 30, x: 6790, y: 3120 },
    ] },
    { id: "s131", key: "camp-pollen-maw", level: 28, x: 690, y: 3640, members: [
      { id: "l161", key: "camp-pollen-maw", level: 28, x: 690, y: 3640 },
    ] },
    { id: "s132", key: "camp-pollen-maw", level: 29, x: 1390, y: 3680, members: [
      { id: "l162", key: "camp-pollen-maw", level: 29, x: 1390, y: 3680 },
    ] },
    { id: "s133", key: "camp-pollen-maw", level: 29, x: 1650, y: 3640, members: [
      { id: "l163", key: "camp-pollen-maw", level: 29, x: 1650, y: 3640 },
    ] },
    { id: "s134", key: "camp-pollen-maw", level: 29, x: 2490, y: 3600, members: [
      { id: "l164", key: "camp-pollen-maw", level: 29, x: 2490, y: 3600 },
    ] },
    { id: "s135", key: "camp-red-bluff-bison", level: 31, x: 3490, y: 3620, members: [
      { id: "l165", key: "camp-red-bluff-bison", level: 31, x: 3510, y: 3680 },
      { id: "l166", key: "camp-red-bluff-bison", level: 31, x: 3470, y: 3560 },
    ] },
    { id: "s136", key: "camp-red-bluff-bison", level: 31, x: 3800, y: 3680, members: [
      { id: "l167", key: "camp-red-bluff-bison", level: 31, x: 3870, y: 3680 },
      { id: "l168", key: "camp-red-bluff-bison", level: 31, x: 3730, y: 3680 },
    ] },
    { id: "s137", key: "camp-coal-pot", level: 30, x: 5560, y: 3680, members: [
      { id: "l169", key: "camp-coal-pot", level: 30, x: 5630, y: 3680 },
      { id: "l170", key: "camp-coal-pot", level: 30, x: 5490, y: 3680 },
    ] },
    { id: "s138", key: "camp-coal-pot", level: 30, x: 5850, y: 3620, members: [
      { id: "l171", key: "camp-coal-pot", level: 30, x: 5850, y: 3620 },
    ] },
    { id: "s139", key: "camp-coal-pot", level: 30, x: 6110, y: 3620, members: [
      { id: "l172", key: "camp-coal-pot", level: 30, x: 6110, y: 3620 },
    ] },
    { id: "s140", key: "camp-coal-pot", level: 30, x: 6450, y: 3660, members: [
      { id: "l173", key: "camp-coal-pot", level: 30, x: 6450, y: 3660 },
    ] },
  ],
  // wildwood-01: 257 ตัว (เดี่ยว 159 · คู่ 49) · รวมกับฝูง 207 = 464
  "wildwood-01": [
    { id: "s1", key: "stairs-wavefin-viper", level: 19, x: 520, y: 620, members: [
      { id: "l1", key: "stairs-wavefin-viper", level: 19, x: 520, y: 620 },
    ] },
    { id: "s2", key: "stairs-wavefin-viper", level: 19, x: 2910, y: 540, members: [
      { id: "l2", key: "stairs-wavefin-viper", level: 19, x: 2840, y: 540 },
      { id: "l3", key: "stairs-wavefin-viper", level: 19, x: 2980, y: 540 },
    ] },
    { id: "s3", key: "stairs-wavefin-viper", level: 19, x: 3160, y: 580, members: [
      { id: "l4", key: "stairs-wavefin-viper", level: 19, x: 3160, y: 580 },
    ] },
    { id: "s4", key: "stairs-wavefin-viper", level: 19, x: 3480, y: 540, members: [
      { id: "l5", key: "stairs-wavefin-viper", level: 19, x: 3480, y: 540 },
    ] },
    { id: "s5", key: "stairs-wavefin-viper", level: 19, x: 4300, y: 540, members: [
      { id: "l6", key: "stairs-wavefin-viper", level: 19, x: 4300, y: 540 },
    ] },
    { id: "s6", key: "stairs-gale-hawk", level: 19, x: 4560, y: 560, members: [
      { id: "l7", key: "stairs-gale-hawk", level: 19, x: 4560, y: 560 },
    ] },
    { id: "s7", key: "stairs-gale-hawk", level: 18, x: 4880, y: 580, members: [
      { id: "l8", key: "stairs-gale-hawk", level: 18, x: 4880, y: 580 },
    ] },
    { id: "s8", key: "stairs-gale-hawk", level: 19, x: 5700, y: 580, members: [
      { id: "l9", key: "stairs-gale-hawk", level: 19, x: 5700, y: 580 },
    ] },
    { id: "s9", key: "stairs-gale-hawk", level: 18, x: 6800, y: 540, members: [
      { id: "l10", key: "stairs-gale-hawk", level: 18, x: 6800, y: 540 },
    ] },
    { id: "s10", key: "stairs-gale-hawk", level: 18, x: 6640, y: 920, members: [
      { id: "l11", key: "stairs-gale-hawk", level: 18, x: 6640, y: 920 },
    ] },
    { id: "s11", key: "stairs-gale-hawk", level: 18, x: 7890, y: 540, members: [
      { id: "l12", key: "stairs-gale-hawk", level: 18, x: 7820, y: 540 },
      { id: "l13", key: "stairs-gale-hawk", level: 18, x: 7960, y: 540 },
    ] },
    { id: "s12", key: "stairs-gale-hawk", level: 18, x: 8720, y: 580, members: [
      { id: "l14", key: "stairs-gale-hawk", level: 18, x: 8720, y: 580 },
    ] },
    { id: "s13", key: "maple-fang", level: 16, x: 9480, y: 540, members: [
      { id: "l15", key: "maple-fang", level: 16, x: 9480, y: 540 },
    ] },
    { id: "s14", key: "stairs-wavefin-viper", level: 19, x: 600, y: 1110, members: [
      { id: "l16", key: "stairs-wavefin-viper", level: 19, x: 600, y: 1180 },
      { id: "l17", key: "stairs-wavefin-viper", level: 19, x: 600, y: 1040 },
    ] },
    { id: "s15", key: "stairs-wavefin-viper", level: 19, x: 860, y: 1340, members: [
      { id: "l18", key: "stairs-wavefin-viper", level: 19, x: 860, y: 1340 },
    ] },
    { id: "s16", key: "stairs-wavefin-viper", level: 19, x: 2520, y: 800, members: [
      { id: "l19", key: "stairs-wavefin-viper", level: 19, x: 2520, y: 800 },
    ] },
    { id: "s17", key: "stairs-wavefin-viper", level: 19, x: 3410, y: 880, members: [
      { id: "l20", key: "stairs-wavefin-viper", level: 19, x: 3480, y: 880 },
      { id: "l21", key: "stairs-wavefin-viper", level: 19, x: 3340, y: 880 },
    ] },
    { id: "s18", key: "stairs-wavefin-viper", level: 19, x: 4240, y: 880, members: [
      { id: "l22", key: "stairs-wavefin-viper", level: 19, x: 4240, y: 880 },
    ] },
    { id: "s19", key: "stairs-wavefin-viper", level: 19, x: 4720, y: 880, members: [
      { id: "l23", key: "stairs-wavefin-viper", level: 19, x: 4720, y: 880 },
    ] },
    { id: "s20", key: "stairs-gale-hawk", level: 19, x: 5420, y: 880, members: [
      { id: "l24", key: "stairs-gale-hawk", level: 19, x: 5420, y: 880 },
    ] },
    { id: "s21", key: "stairs-gale-hawk", level: 19, x: 5840, y: 970, members: [
      { id: "l25", key: "stairs-gale-hawk", level: 19, x: 5840, y: 1040 },
      { id: "l26", key: "stairs-gale-hawk", level: 19, x: 5840, y: 900 },
    ] },
    { id: "s22", key: "stairs-gale-hawk", level: 19, x: 5900, y: 1330, members: [
      { id: "l27", key: "stairs-gale-hawk", level: 19, x: 5860, y: 1380 },
      { id: "l28", key: "stairs-gale-hawk", level: 19, x: 5940, y: 1280 },
    ] },
    { id: "s23", key: "stairs-gale-hawk", level: 19, x: 6140, y: 1120, members: [
      { id: "l29", key: "stairs-gale-hawk", level: 19, x: 6140, y: 1120 },
    ] },
    { id: "s24", key: "stairs-gale-hawk", level: 18, x: 6460, y: 1340, members: [
      { id: "l30", key: "stairs-gale-hawk", level: 18, x: 6460, y: 1340 },
    ] },
    { id: "s25", key: "stairs-gale-hawk", level: 19, x: 6500, y: 1080, members: [
      { id: "l31", key: "stairs-gale-hawk", level: 19, x: 6500, y: 1080 },
    ] },
    { id: "s26", key: "stairs-gale-hawk", level: 18, x: 6720, y: 1190, members: [
      { id: "l32", key: "stairs-gale-hawk", level: 18, x: 6720, y: 1260 },
      { id: "l33", key: "stairs-gale-hawk", level: 18, x: 6720, y: 1120 },
    ] },
    { id: "s27", key: "stairs-gale-hawk", level: 18, x: 6910, y: 860, members: [
      { id: "l34", key: "stairs-gale-hawk", level: 18, x: 6840, y: 860 },
      { id: "l35", key: "stairs-gale-hawk", level: 18, x: 6980, y: 860 },
    ] },
    { id: "s28", key: "stairs-gale-hawk", level: 18, x: 7240, y: 780, members: [
      { id: "l36", key: "stairs-gale-hawk", level: 18, x: 7240, y: 780 },
    ] },
    { id: "s29", key: "stairs-gale-hawk", level: 18, x: 7480, y: 1120, members: [
      { id: "l37", key: "stairs-gale-hawk", level: 18, x: 7480, y: 1120 },
    ] },
    { id: "s30", key: "stairs-gale-hawk", level: 18, x: 7740, y: 1180, members: [
      { id: "l38", key: "stairs-gale-hawk", level: 18, x: 7740, y: 1180 },
    ] },
    { id: "s31", key: "stairs-gale-hawk", level: 18, x: 8240, y: 1280, members: [
      { id: "l39", key: "stairs-gale-hawk", level: 18, x: 8240, y: 1280 },
    ] },
    { id: "s32", key: "stairs-gale-hawk", level: 18, x: 8440, y: 1100, members: [
      { id: "l40", key: "stairs-gale-hawk", level: 18, x: 8440, y: 1100 },
    ] },
    { id: "s33", key: "stairs-gale-hawk", level: 18, x: 8620, y: 830, members: [
      { id: "l41", key: "stairs-gale-hawk", level: 18, x: 8620, y: 900 },
      { id: "l42", key: "stairs-gale-hawk", level: 18, x: 8620, y: 760 },
    ] },
    { id: "s34", key: "maple-fang", level: 16, x: 9100, y: 720, members: [
      { id: "l43", key: "maple-fang", level: 16, x: 9100, y: 720 },
    ] },
    { id: "s35", key: "maple-fang", level: 16, x: 9580, y: 920, members: [
      { id: "l44", key: "maple-fang", level: 16, x: 9580, y: 920 },
    ] },
    { id: "s36", key: "maple-fang", level: 16, x: 9580, y: 1410, members: [
      { id: "l45", key: "maple-fang", level: 16, x: 9580, y: 1480 },
      { id: "l46", key: "maple-fang", level: 16, x: 9580, y: 1340 },
    ] },
    { id: "s37", key: "stairs-wavefin-viper", level: 19, x: 640, y: 1500, members: [
      { id: "l47", key: "stairs-wavefin-viper", level: 19, x: 640, y: 1500 },
    ] },
    { id: "s38", key: "stairs-sunhorn-ram", level: 20, x: 860, y: 1860, members: [
      { id: "l48", key: "stairs-sunhorn-ram", level: 20, x: 860, y: 1860 },
    ] },
    { id: "s39", key: "stairs-wavefin-viper", level: 19, x: 880, y: 1600, members: [
      { id: "l49", key: "stairs-wavefin-viper", level: 19, x: 880, y: 1600 },
    ] },
    { id: "s40", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 1800, members: [
      { id: "l50", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 1800 },
    ] },
    { id: "s41", key: "stairs-wavefin-viper", level: 19, x: 1380, y: 2060, members: [
      { id: "l51", key: "stairs-wavefin-viper", level: 19, x: 1380, y: 2060 },
    ] },
    { id: "s42", key: "stairs-wavefin-viper", level: 19, x: 1580, y: 1780, members: [
      { id: "l52", key: "stairs-wavefin-viper", level: 19, x: 1580, y: 1780 },
    ] },
    { id: "s43", key: "stairs-wavefin-viper", level: 19, x: 2220, y: 2130, members: [
      { id: "l53", key: "stairs-wavefin-viper", level: 19, x: 2220, y: 2060 },
      { id: "l54", key: "stairs-wavefin-viper", level: 19, x: 2220, y: 2200 },
    ] },
    { id: "s44", key: "stairs-wavefin-viper", level: 19, x: 2280, y: 1780, members: [
      { id: "l55", key: "stairs-wavefin-viper", level: 19, x: 2280, y: 1780 },
    ] },
    { id: "s45", key: "stairs-gale-hawk", level: 18, x: 5840, y: 1840, members: [
      { id: "l56", key: "stairs-gale-hawk", level: 18, x: 5840, y: 1840 },
    ] },
    { id: "s46", key: "stairs-gale-hawk", level: 18, x: 6360, y: 1740, members: [
      { id: "l57", key: "stairs-gale-hawk", level: 18, x: 6360, y: 1740 },
    ] },
    { id: "s47", key: "stairs-gale-hawk", level: 18, x: 6440, y: 2000, members: [
      { id: "l58", key: "stairs-gale-hawk", level: 18, x: 6440, y: 2000 },
    ] },
    { id: "s48", key: "stairs-hidden-pear", level: 17, x: 6580, y: 2150, members: [
      { id: "l59", key: "stairs-hidden-pear", level: 17, x: 6580, y: 2220 },
      { id: "l60", key: "stairs-hidden-pear", level: 17, x: 6580, y: 2080 },
    ] },
    { id: "s49", key: "stairs-gale-hawk", level: 18, x: 6810, y: 1830, members: [
      { id: "l61", key: "stairs-gale-hawk", level: 18, x: 6860, y: 1800 },
      { id: "l62", key: "stairs-gale-hawk", level: 18, x: 6760, y: 1860 },
    ] },
    { id: "s50", key: "stairs-gale-hawk", level: 18, x: 7210, y: 2000, members: [
      { id: "l63", key: "stairs-gale-hawk", level: 18, x: 7280, y: 2000 },
      { id: "l64", key: "stairs-gale-hawk", level: 18, x: 7140, y: 2000 },
    ] },
    { id: "s51", key: "stairs-gale-hawk", level: 18, x: 7480, y: 2140, members: [
      { id: "l65", key: "stairs-gale-hawk", level: 18, x: 7480, y: 2140 },
    ] },
    { id: "s52", key: "stairs-gale-hawk", level: 18, x: 7580, y: 1760, members: [
      { id: "l66", key: "stairs-gale-hawk", level: 18, x: 7580, y: 1760 },
    ] },
    { id: "s53", key: "stairs-gale-hawk", level: 18, x: 7980, y: 1720, members: [
      { id: "l67", key: "stairs-gale-hawk", level: 18, x: 7980, y: 1720 },
    ] },
    { id: "s54", key: "stairs-gale-hawk", level: 18, x: 8260, y: 1660, members: [
      { id: "l68", key: "stairs-gale-hawk", level: 18, x: 8260, y: 1660 },
    ] },
    { id: "s55", key: "maple-fang", level: 16, x: 8500, y: 1680, members: [
      { id: "l69", key: "maple-fang", level: 16, x: 8500, y: 1680 },
    ] },
    { id: "s56", key: "maple-fang", level: 16, x: 8620, y: 1900, members: [
      { id: "l70", key: "maple-fang", level: 16, x: 8620, y: 1900 },
    ] },
    { id: "s57", key: "maple-fang", level: 16, x: 8900, y: 2140, members: [
      { id: "l71", key: "maple-fang", level: 16, x: 8900, y: 2140 },
    ] },
    { id: "s58", key: "maple-fang", level: 16, x: 9090, y: 1900, members: [
      { id: "l72", key: "maple-fang", level: 16, x: 9020, y: 1900 },
      { id: "l73", key: "maple-fang", level: 16, x: 9160, y: 1900 },
    ] },
    { id: "s59", key: "maple-fang", level: 16, x: 9100, y: 1540, members: [
      { id: "l74", key: "maple-fang", level: 16, x: 9100, y: 1540 },
    ] },
    { id: "s60", key: "maple-fang", level: 16, x: 9400, y: 1740, members: [
      { id: "l75", key: "maple-fang", level: 16, x: 9400, y: 1740 },
    ] },
    { id: "s61", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2460, members: [
      { id: "l76", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2460 },
    ] },
    { id: "s62", key: "stairs-sunhorn-ram", level: 20, x: 790, y: 2320, members: [
      { id: "l77", key: "stairs-sunhorn-ram", level: 20, x: 860, y: 2320 },
      { id: "l78", key: "stairs-sunhorn-ram", level: 20, x: 720, y: 2320 },
    ] },
    { id: "s63", key: "stairs-sunhorn-ram", level: 20, x: 840, y: 2620, members: [
      { id: "l79", key: "stairs-sunhorn-ram", level: 20, x: 840, y: 2620 },
    ] },
    { id: "s64", key: "stairs-sunhorn-ram", level: 20, x: 1080, y: 2720, members: [
      { id: "l80", key: "stairs-sunhorn-ram", level: 20, x: 1080, y: 2720 },
    ] },
    { id: "s65", key: "stairs-sunhorn-ram", level: 20, x: 1100, y: 2160, members: [
      { id: "l81", key: "stairs-sunhorn-ram", level: 20, x: 1100, y: 2160 },
    ] },
    { id: "s66", key: "stairs-sunhorn-ram", level: 20, x: 1600, y: 2660, members: [
      { id: "l82", key: "stairs-sunhorn-ram", level: 20, x: 1600, y: 2660 },
    ] },
    { id: "s67", key: "stairs-wavefin-viper", level: 19, x: 1680, y: 2200, members: [
      { id: "l83", key: "stairs-wavefin-viper", level: 19, x: 1680, y: 2200 },
    ] },
    { id: "s68", key: "stairs-sunhorn-ram", level: 20, x: 1760, y: 2840, members: [
      { id: "l84", key: "stairs-sunhorn-ram", level: 20, x: 1760, y: 2840 },
    ] },
    { id: "s69", key: "stairs-wavefin-viper", level: 19, x: 1840, y: 2480, members: [
      { id: "l85", key: "stairs-wavefin-viper", level: 19, x: 1840, y: 2480 },
    ] },
    { id: "s70", key: "stairs-wavefin-viper", level: 19, x: 1960, y: 2280, members: [
      { id: "l86", key: "stairs-wavefin-viper", level: 19, x: 1960, y: 2280 },
    ] },
    { id: "s71", key: "stairs-wavefin-viper", level: 19, x: 1960, y: 2680, members: [
      { id: "l87", key: "stairs-wavefin-viper", level: 19, x: 1960, y: 2680 },
    ] },
    { id: "s72", key: "stairs-wavefin-viper", level: 19, x: 2260, y: 2840, members: [
      { id: "l88", key: "stairs-wavefin-viper", level: 19, x: 2260, y: 2840 },
    ] },
    { id: "s73", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2860, members: [
      { id: "l89", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2860 },
    ] },
    { id: "s74", key: "stairs-wavefin-viper", level: 19, x: 2600, y: 2570, members: [
      { id: "l90", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2600 },
      { id: "l91", key: "stairs-wavefin-viper", level: 19, x: 2660, y: 2540 },
    ] },
    { id: "s75", key: "stairs-gale-hawk", level: 18, x: 5640, y: 2320, members: [
      { id: "l92", key: "stairs-gale-hawk", level: 18, x: 5640, y: 2320 },
    ] },
    { id: "s76", key: "stairs-gale-hawk", level: 18, x: 5830, y: 2580, members: [
      { id: "l93", key: "stairs-gale-hawk", level: 18, x: 5760, y: 2580 },
      { id: "l94", key: "stairs-gale-hawk", level: 18, x: 5900, y: 2580 },
    ] },
    { id: "s77", key: "stairs-hidden-pear", level: 17, x: 5900, y: 2860, members: [
      { id: "l95", key: "stairs-hidden-pear", level: 17, x: 5900, y: 2860 },
    ] },
    { id: "s78", key: "stairs-hidden-pear", level: 17, x: 6200, y: 2680, members: [
      { id: "l96", key: "stairs-hidden-pear", level: 17, x: 6200, y: 2680 },
    ] },
    { id: "s79", key: "stairs-gale-hawk", level: 18, x: 6360, y: 2400, members: [
      { id: "l97", key: "stairs-gale-hawk", level: 18, x: 6360, y: 2400 },
    ] },
    { id: "s80", key: "stairs-gale-hawk", level: 18, x: 6580, y: 2620, members: [
      { id: "l98", key: "stairs-gale-hawk", level: 18, x: 6580, y: 2620 },
    ] },
    { id: "s81", key: "stairs-gale-hawk", level: 18, x: 6900, y: 2480, members: [
      { id: "l99", key: "stairs-gale-hawk", level: 18, x: 6900, y: 2480 },
    ] },
    { id: "s82", key: "stairs-hidden-pear", level: 17, x: 7020, y: 2820, members: [
      { id: "l100", key: "stairs-hidden-pear", level: 17, x: 7020, y: 2820 },
    ] },
    { id: "s83", key: "stairs-gale-hawk", level: 18, x: 7280, y: 2480, members: [
      { id: "l101", key: "stairs-gale-hawk", level: 18, x: 7280, y: 2480 },
    ] },
    { id: "s84", key: "stairs-hidden-pear", level: 17, x: 7480, y: 2870, members: [
      { id: "l102", key: "stairs-hidden-pear", level: 17, x: 7420, y: 2840 },
      { id: "l103", key: "stairs-hidden-pear", level: 17, x: 7540, y: 2900 },
    ] },
    { id: "s85", key: "maple-fang", level: 16, x: 7680, y: 2660, members: [
      { id: "l104", key: "maple-fang", level: 16, x: 7680, y: 2660 },
    ] },
    { id: "s86", key: "maple-fang", level: 16, x: 7940, y: 2680, members: [
      { id: "l105", key: "maple-fang", level: 16, x: 7940, y: 2680 },
    ] },
    { id: "s87", key: "maple-fang", level: 16, x: 8040, y: 2400, members: [
      { id: "l106", key: "maple-fang", level: 16, x: 8040, y: 2400 },
    ] },
    { id: "s88", key: "maple-fang", level: 16, x: 8200, y: 2640, members: [
      { id: "l107", key: "maple-fang", level: 16, x: 8200, y: 2640 },
    ] },
    { id: "s89", key: "maple-fang", level: 16, x: 8540, y: 2480, members: [
      { id: "l108", key: "maple-fang", level: 16, x: 8540, y: 2480 },
    ] },
    { id: "s90", key: "maple-fang", level: 16, x: 8620, y: 2220, members: [
      { id: "l109", key: "maple-fang", level: 16, x: 8620, y: 2220 },
    ] },
    { id: "s91", key: "maple-fang", level: 16, x: 9200, y: 2240, members: [
      { id: "l110", key: "maple-fang", level: 16, x: 9200, y: 2240 },
    ] },
    { id: "s92", key: "maple-fang", level: 16, x: 9540, y: 2690, members: [
      { id: "l111", key: "maple-fang", level: 16, x: 9540, y: 2760 },
      { id: "l112", key: "maple-fang", level: 16, x: 9540, y: 2620 },
    ] },
    { id: "s93", key: "stairs-sunhorn-ram", level: 20, x: 520, y: 3280, members: [
      { id: "l113", key: "stairs-sunhorn-ram", level: 20, x: 520, y: 3280 },
    ] },
    { id: "s94", key: "stairs-sunhorn-ram", level: 20, x: 600, y: 3540, members: [
      { id: "l114", key: "stairs-sunhorn-ram", level: 20, x: 600, y: 3540 },
    ] },
    { id: "s95", key: "stairs-sunhorn-ram", level: 20, x: 860, y: 2920, members: [
      { id: "l115", key: "stairs-sunhorn-ram", level: 20, x: 860, y: 2920 },
    ] },
    { id: "s96", key: "stairs-sunhorn-ram", level: 20, x: 920, y: 3270, members: [
      { id: "l116", key: "stairs-sunhorn-ram", level: 20, x: 920, y: 3340 },
      { id: "l117", key: "stairs-sunhorn-ram", level: 20, x: 920, y: 3200 },
    ] },
    { id: "s97", key: "stairs-sunhorn-ram", level: 20, x: 1020, y: 3580, members: [
      { id: "l118", key: "stairs-sunhorn-ram", level: 20, x: 1020, y: 3580 },
    ] },
    { id: "s98", key: "stairs-sunhorn-ram", level: 20, x: 1080, y: 3000, members: [
      { id: "l119", key: "stairs-sunhorn-ram", level: 20, x: 1080, y: 3000 },
    ] },
    { id: "s99", key: "stairs-sunhorn-ram", level: 20, x: 1350, y: 2940, members: [
      { id: "l120", key: "stairs-sunhorn-ram", level: 20, x: 1420, y: 2940 },
      { id: "l121", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 2940 },
    ] },
    { id: "s100", key: "stairs-sunhorn-ram", level: 20, x: 1640, y: 3240, members: [
      { id: "l122", key: "stairs-sunhorn-ram", level: 20, x: 1640, y: 3240 },
    ] },
    { id: "s101", key: "stairs-sunhorn-ram", level: 20, x: 1900, y: 3140, members: [
      { id: "l123", key: "stairs-sunhorn-ram", level: 20, x: 1900, y: 3140 },
    ] },
    { id: "s102", key: "stairs-ember-squirrel", level: 20, x: 2230, y: 3160, members: [
      { id: "l124", key: "stairs-ember-squirrel", level: 20, x: 2300, y: 3160 },
      { id: "l125", key: "stairs-ember-squirrel", level: 20, x: 2160, y: 3160 },
    ] },
    { id: "s103", key: "stairs-sunhorn-ram", level: 20, x: 2380, y: 3410, members: [
      { id: "l126", key: "stairs-sunhorn-ram", level: 20, x: 2380, y: 3480 },
      { id: "l127", key: "stairs-sunhorn-ram", level: 20, x: 2380, y: 3340 },
    ] },
    { id: "s104", key: "stairs-sunhorn-ram", level: 20, x: 2580, y: 3160, members: [
      { id: "l128", key: "stairs-sunhorn-ram", level: 20, x: 2580, y: 3160 },
    ] },
    { id: "s105", key: "stairs-wavefin-viper", level: 19, x: 2800, y: 2940, members: [
      { id: "l129", key: "stairs-wavefin-viper", level: 19, x: 2800, y: 2940 },
    ] },
    { id: "s106", key: "stairs-ember-squirrel", level: 20, x: 2900, y: 3230, members: [
      { id: "l130", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 3200 },
      { id: "l131", key: "stairs-ember-squirrel", level: 20, x: 2960, y: 3260 },
    ] },
    { id: "s107", key: "stairs-ember-squirrel", level: 20, x: 3120, y: 3300, members: [
      { id: "l132", key: "stairs-ember-squirrel", level: 20, x: 3120, y: 3300 },
    ] },
    { id: "s108", key: "stairs-ember-squirrel", level: 20, x: 3620, y: 3330, members: [
      { id: "l133", key: "stairs-ember-squirrel", level: 20, x: 3680, y: 3360 },
      { id: "l134", key: "stairs-ember-squirrel", level: 20, x: 3560, y: 3300 },
    ] },
    { id: "s109", key: "stairs-ember-squirrel", level: 19, x: 4520, y: 3520, members: [
      { id: "l135", key: "stairs-ember-squirrel", level: 19, x: 4520, y: 3520 },
    ] },
    { id: "s110", key: "stairs-ember-squirrel", level: 19, x: 4850, y: 3340, members: [
      { id: "l136", key: "stairs-ember-squirrel", level: 19, x: 4780, y: 3340 },
      { id: "l137", key: "stairs-ember-squirrel", level: 19, x: 4920, y: 3340 },
    ] },
    { id: "s111", key: "stairs-hidden-pear", level: 17, x: 5360, y: 2930, members: [
      { id: "l138", key: "stairs-hidden-pear", level: 17, x: 5360, y: 3000 },
      { id: "l139", key: "stairs-hidden-pear", level: 17, x: 5360, y: 2860 },
    ] },
    { id: "s112", key: "stairs-hidden-pear", level: 17, x: 5410, y: 3360, members: [
      { id: "l140", key: "stairs-hidden-pear", level: 17, x: 5340, y: 3360 },
      { id: "l141", key: "stairs-hidden-pear", level: 17, x: 5480, y: 3360 },
    ] },
    { id: "s113", key: "stairs-hidden-pear", level: 17, x: 5620, y: 3300, members: [
      { id: "l142", key: "stairs-hidden-pear", level: 17, x: 5620, y: 3300 },
    ] },
    { id: "s114", key: "stairs-hidden-pear", level: 17, x: 5660, y: 2950, members: [
      { id: "l143", key: "stairs-hidden-pear", level: 17, x: 5660, y: 3020 },
      { id: "l144", key: "stairs-hidden-pear", level: 17, x: 5660, y: 2880 },
    ] },
    { id: "s115", key: "stairs-hidden-pear", level: 17, x: 5830, y: 3260, members: [
      { id: "l145", key: "stairs-hidden-pear", level: 17, x: 5860, y: 3200 },
      { id: "l146", key: "stairs-hidden-pear", level: 17, x: 5800, y: 3320 },
    ] },
    { id: "s116", key: "stairs-hidden-pear", level: 17, x: 5960, y: 3480, members: [
      { id: "l147", key: "stairs-hidden-pear", level: 17, x: 5960, y: 3480 },
    ] },
    { id: "s117", key: "stairs-hidden-pear", level: 17, x: 6440, y: 2880, members: [
      { id: "l148", key: "stairs-hidden-pear", level: 17, x: 6440, y: 2880 },
    ] },
    { id: "s118", key: "stairs-hidden-pear", level: 17, x: 6480, y: 3520, members: [
      { id: "l149", key: "stairs-hidden-pear", level: 17, x: 6480, y: 3520 },
    ] },
    { id: "s119", key: "stairs-hidden-pear", level: 17, x: 6720, y: 2910, members: [
      { id: "l150", key: "stairs-hidden-pear", level: 17, x: 6720, y: 2980 },
      { id: "l151", key: "stairs-hidden-pear", level: 17, x: 6720, y: 2840 },
    ] },
    { id: "s120", key: "maple-fang", level: 16, x: 7690, y: 3020, members: [
      { id: "l152", key: "maple-fang", level: 16, x: 7620, y: 3020 },
      { id: "l153", key: "maple-fang", level: 16, x: 7760, y: 3020 },
    ] },
    { id: "s121", key: "maple-fang", level: 16, x: 7940, y: 3000, members: [
      { id: "l154", key: "maple-fang", level: 16, x: 7940, y: 3000 },
    ] },
    { id: "s122", key: "maple-fang", level: 16, x: 8420, y: 3340, members: [
      { id: "l155", key: "maple-fang", level: 16, x: 8420, y: 3340 },
    ] },
    { id: "s123", key: "maple-fang", level: 16, x: 8700, y: 3400, members: [
      { id: "l156", key: "maple-fang", level: 16, x: 8700, y: 3400 },
    ] },
    { id: "s124", key: "maple-fang", level: 16, x: 8940, y: 3300, members: [
      { id: "l157", key: "maple-fang", level: 16, x: 8940, y: 3300 },
    ] },
    { id: "s125", key: "maple-fang", level: 16, x: 9140, y: 3530, members: [
      { id: "l158", key: "maple-fang", level: 16, x: 9080, y: 3500 },
      { id: "l159", key: "maple-fang", level: 16, x: 9200, y: 3560 },
    ] },
    { id: "s126", key: "maple-fang", level: 16, x: 9580, y: 3190, members: [
      { id: "l160", key: "maple-fang", level: 16, x: 9580, y: 3120 },
      { id: "l161", key: "maple-fang", level: 16, x: 9580, y: 3260 },
    ] },
    { id: "s127", key: "maple-fang", level: 16, x: 9580, y: 3530, members: [
      { id: "l162", key: "maple-fang", level: 16, x: 9580, y: 3600 },
      { id: "l163", key: "maple-fang", level: 16, x: 9580, y: 3460 },
    ] },
    { id: "s128", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 3840, members: [
      { id: "l164", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 3840 },
    ] },
    { id: "s129", key: "stairs-sunhorn-ram", level: 20, x: 660, y: 4040, members: [
      { id: "l165", key: "stairs-sunhorn-ram", level: 20, x: 660, y: 4040 },
    ] },
    { id: "s130", key: "stairs-sunhorn-ram", level: 20, x: 840, y: 4260, members: [
      { id: "l166", key: "stairs-sunhorn-ram", level: 20, x: 840, y: 4260 },
    ] },
    { id: "s131", key: "stairs-sunhorn-ram", level: 20, x: 1160, y: 4280, members: [
      { id: "l167", key: "stairs-sunhorn-ram", level: 20, x: 1160, y: 4280 },
    ] },
    { id: "s132", key: "stairs-sunhorn-ram", level: 20, x: 1320, y: 4100, members: [
      { id: "l168", key: "stairs-sunhorn-ram", level: 20, x: 1320, y: 4100 },
    ] },
    { id: "s133", key: "stairs-ember-squirrel", level: 20, x: 2820, y: 4020, members: [
      { id: "l169", key: "stairs-ember-squirrel", level: 20, x: 2820, y: 4020 },
    ] },
    { id: "s134", key: "stairs-ember-squirrel", level: 20, x: 2900, y: 3720, members: [
      { id: "l170", key: "stairs-ember-squirrel", level: 20, x: 2900, y: 3720 },
    ] },
    { id: "s135", key: "stairs-ember-squirrel", level: 20, x: 3060, y: 4100, members: [
      { id: "l171", key: "stairs-ember-squirrel", level: 20, x: 3060, y: 4100 },
    ] },
    { id: "s136", key: "stairs-ember-squirrel", level: 20, x: 3160, y: 3690, members: [
      { id: "l172", key: "stairs-ember-squirrel", level: 20, x: 3160, y: 3620 },
      { id: "l173", key: "stairs-ember-squirrel", level: 20, x: 3160, y: 3760 },
    ] },
    { id: "s137", key: "stairs-ember-squirrel", level: 20, x: 3220, y: 3900, members: [
      { id: "l174", key: "stairs-ember-squirrel", level: 20, x: 3220, y: 3900 },
    ] },
    { id: "s138", key: "stairs-ember-squirrel", level: 20, x: 3540, y: 4040, members: [
      { id: "l175", key: "stairs-ember-squirrel", level: 20, x: 3540, y: 4040 },
    ] },
    { id: "s139", key: "stairs-ember-squirrel", level: 19, x: 3580, y: 4300, members: [
      { id: "l176", key: "stairs-ember-squirrel", level: 19, x: 3580, y: 4300 },
    ] },
    { id: "s140", key: "stairs-ember-squirrel", level: 20, x: 3840, y: 3600, members: [
      { id: "l177", key: "stairs-ember-squirrel", level: 20, x: 3840, y: 3600 },
    ] },
    { id: "s141", key: "stairs-ember-squirrel", level: 19, x: 3920, y: 4220, members: [
      { id: "l178", key: "stairs-ember-squirrel", level: 19, x: 3920, y: 4220 },
    ] },
    { id: "s142", key: "stairs-ember-squirrel", level: 19, x: 4300, y: 4140, members: [
      { id: "l179", key: "stairs-ember-squirrel", level: 19, x: 4300, y: 4140 },
    ] },
    { id: "s143", key: "stairs-ember-squirrel", level: 19, x: 4340, y: 3750, members: [
      { id: "l180", key: "stairs-ember-squirrel", level: 19, x: 4340, y: 3820 },
      { id: "l181", key: "stairs-ember-squirrel", level: 19, x: 4340, y: 3680 },
    ] },
    { id: "s144", key: "stairs-ember-squirrel", level: 19, x: 4720, y: 3700, members: [
      { id: "l182", key: "stairs-ember-squirrel", level: 19, x: 4720, y: 3700 },
    ] },
    { id: "s145", key: "stairs-ember-squirrel", level: 19, x: 4860, y: 4280, members: [
      { id: "l183", key: "stairs-ember-squirrel", level: 19, x: 4860, y: 4280 },
    ] },
    { id: "s146", key: "stairs-hidden-pear", level: 17, x: 4980, y: 4020, members: [
      { id: "l184", key: "stairs-hidden-pear", level: 17, x: 4980, y: 4020 },
    ] },
    { id: "s147", key: "stairs-hidden-pear", level: 17, x: 5260, y: 3780, members: [
      { id: "l185", key: "stairs-hidden-pear", level: 17, x: 5260, y: 3780 },
    ] },
    { id: "s148", key: "stairs-hidden-pear", level: 17, x: 5330, y: 4060, members: [
      { id: "l186", key: "stairs-hidden-pear", level: 17, x: 5260, y: 4060 },
      { id: "l187", key: "stairs-hidden-pear", level: 17, x: 5400, y: 4060 },
    ] },
    { id: "s149", key: "stairs-hidden-pear", level: 17, x: 5460, y: 3640, members: [
      { id: "l188", key: "stairs-hidden-pear", level: 17, x: 5460, y: 3640 },
    ] },
    { id: "s150", key: "stairs-hidden-pear", level: 17, x: 5860, y: 4280, members: [
      { id: "l189", key: "stairs-hidden-pear", level: 17, x: 5860, y: 4280 },
    ] },
    { id: "s151", key: "stairs-hidden-pear", level: 17, x: 6320, y: 4090, members: [
      { id: "l190", key: "stairs-hidden-pear", level: 17, x: 6320, y: 4160 },
      { id: "l191", key: "stairs-hidden-pear", level: 17, x: 6320, y: 4020 },
    ] },
    { id: "s152", key: "stairs-hidden-pear", level: 17, x: 6340, y: 3740, members: [
      { id: "l192", key: "stairs-hidden-pear", level: 17, x: 6340, y: 3740 },
    ] },
    { id: "s153", key: "stairs-hidden-pear", level: 17, x: 6600, y: 3800, members: [
      { id: "l193", key: "stairs-hidden-pear", level: 17, x: 6600, y: 3800 },
    ] },
    { id: "s154", key: "maple-fang", level: 17, x: 8570, y: 4040, members: [
      { id: "l194", key: "maple-fang", level: 17, x: 8640, y: 4040 },
      { id: "l195", key: "maple-fang", level: 17, x: 8500, y: 4040 },
    ] },
    { id: "s155", key: "maple-fang", level: 16, x: 8920, y: 3790, members: [
      { id: "l196", key: "maple-fang", level: 16, x: 8920, y: 3720 },
      { id: "l197", key: "maple-fang", level: 16, x: 8920, y: 3860 },
    ] },
    { id: "s156", key: "maple-fang", level: 17, x: 8920, y: 4200, members: [
      { id: "l198", key: "maple-fang", level: 17, x: 8920, y: 4200 },
    ] },
    { id: "s157", key: "maple-fang", level: 17, x: 9200, y: 4220, members: [
      { id: "l199", key: "maple-fang", level: 17, x: 9200, y: 4220 },
    ] },
    { id: "s158", key: "maple-fang", level: 16, x: 9240, y: 3700, members: [
      { id: "l200", key: "maple-fang", level: 16, x: 9240, y: 3700 },
    ] },
    { id: "s159", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4460, members: [
      { id: "l201", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4460 },
    ] },
    { id: "s160", key: "stairs-sunhorn-ram", level: 20, x: 800, y: 4680, members: [
      { id: "l202", key: "stairs-sunhorn-ram", level: 20, x: 800, y: 4680 },
    ] },
    { id: "s161", key: "stairs-sunhorn-ram", level: 20, x: 1040, y: 4480, members: [
      { id: "l203", key: "stairs-sunhorn-ram", level: 20, x: 1040, y: 4480 },
    ] },
    { id: "s162", key: "stairs-sunhorn-ram", level: 20, x: 1040, y: 4860, members: [
      { id: "l204", key: "stairs-sunhorn-ram", level: 20, x: 1040, y: 4860 },
    ] },
    { id: "s163", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 4550, members: [
      { id: "l205", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 4620 },
      { id: "l206", key: "stairs-sunhorn-ram", level: 20, x: 1280, y: 4480 },
    ] },
    { id: "s164", key: "stairs-ember-squirrel", level: 20, x: 1960, y: 4800, members: [
      { id: "l207", key: "stairs-ember-squirrel", level: 20, x: 1960, y: 4800 },
    ] },
    { id: "s165", key: "stairs-ember-squirrel", level: 20, x: 2180, y: 4580, members: [
      { id: "l208", key: "stairs-ember-squirrel", level: 20, x: 2180, y: 4580 },
    ] },
    { id: "s166", key: "stairs-ember-squirrel", level: 20, x: 2360, y: 4850, members: [
      { id: "l209", key: "stairs-ember-squirrel", level: 20, x: 2360, y: 4920 },
      { id: "l210", key: "stairs-ember-squirrel", level: 20, x: 2360, y: 4780 },
    ] },
    { id: "s167", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 4340, members: [
      { id: "l211", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 4340 },
    ] },
    { id: "s168", key: "stairs-ember-squirrel", level: 20, x: 3020, y: 4540, members: [
      { id: "l212", key: "stairs-ember-squirrel", level: 20, x: 3020, y: 4540 },
    ] },
    { id: "s169", key: "stairs-ember-squirrel", level: 20, x: 3040, y: 4860, members: [
      { id: "l213", key: "stairs-ember-squirrel", level: 20, x: 3040, y: 4860 },
    ] },
    { id: "s170", key: "stairs-ember-squirrel", level: 19, x: 3420, y: 4720, members: [
      { id: "l214", key: "stairs-ember-squirrel", level: 19, x: 3420, y: 4720 },
    ] },
    { id: "s171", key: "stairs-ember-squirrel", level: 19, x: 3700, y: 4580, members: [
      { id: "l215", key: "stairs-ember-squirrel", level: 19, x: 3700, y: 4580 },
    ] },
    { id: "s172", key: "stairs-ember-squirrel", level: 19, x: 3880, y: 4920, members: [
      { id: "l216", key: "stairs-ember-squirrel", level: 19, x: 3880, y: 4920 },
    ] },
    { id: "s173", key: "stairs-ember-squirrel", level: 19, x: 4120, y: 4740, members: [
      { id: "l217", key: "stairs-ember-squirrel", level: 19, x: 4120, y: 4740 },
    ] },
    { id: "s174", key: "stairs-ember-squirrel", level: 19, x: 4180, y: 4440, members: [
      { id: "l218", key: "stairs-ember-squirrel", level: 19, x: 4180, y: 4440 },
    ] },
    { id: "s175", key: "stairs-ember-squirrel", level: 19, x: 4380, y: 4700, members: [
      { id: "l219", key: "stairs-ember-squirrel", level: 19, x: 4380, y: 4700 },
    ] },
    { id: "s176", key: "stairs-ember-squirrel", level: 19, x: 4560, y: 4420, members: [
      { id: "l220", key: "stairs-ember-squirrel", level: 19, x: 4560, y: 4420 },
    ] },
    { id: "s177", key: "stairs-ember-squirrel", level: 19, x: 4640, y: 4820, members: [
      { id: "l221", key: "stairs-ember-squirrel", level: 19, x: 4640, y: 4820 },
    ] },
    { id: "s178", key: "stairs-hidden-pear", level: 17, x: 4900, y: 4580, members: [
      { id: "l222", key: "stairs-hidden-pear", level: 17, x: 4900, y: 4580 },
    ] },
    { id: "s179", key: "stairs-hidden-pear", level: 17, x: 5220, y: 4390, members: [
      { id: "l223", key: "stairs-hidden-pear", level: 17, x: 5220, y: 4460 },
      { id: "l224", key: "stairs-hidden-pear", level: 17, x: 5220, y: 4320 },
    ] },
    { id: "s180", key: "stairs-hidden-pear", level: 17, x: 5940, y: 4640, members: [
      { id: "l225", key: "stairs-hidden-pear", level: 17, x: 5940, y: 4640 },
    ] },
    { id: "s181", key: "stairs-hidden-pear", level: 17, x: 6000, y: 4960, members: [
      { id: "l226", key: "stairs-hidden-pear", level: 17, x: 6000, y: 4960 },
    ] },
    { id: "s182", key: "stairs-hidden-pear", level: 17, x: 6220, y: 4460, members: [
      { id: "l227", key: "stairs-hidden-pear", level: 17, x: 6220, y: 4460 },
    ] },
    { id: "s183", key: "stairs-hidden-pear", level: 17, x: 6500, y: 4460, members: [
      { id: "l228", key: "stairs-hidden-pear", level: 17, x: 6500, y: 4460 },
    ] },
    { id: "s184", key: "stairs-hidden-pear", level: 17, x: 6600, y: 4820, members: [
      { id: "l229", key: "stairs-hidden-pear", level: 17, x: 6600, y: 4820 },
    ] },
    { id: "s185", key: "stairs-hidden-pear", level: 17, x: 6740, y: 4580, members: [
      { id: "l230", key: "stairs-hidden-pear", level: 17, x: 6740, y: 4580 },
    ] },
    { id: "s186", key: "stairs-hidden-pear", level: 17, x: 6960, y: 5030, members: [
      { id: "l231", key: "stairs-hidden-pear", level: 17, x: 6960, y: 5100 },
      { id: "l232", key: "stairs-hidden-pear", level: 17, x: 6960, y: 4960 },
    ] },
    { id: "s187", key: "stairs-hidden-pear", level: 17, x: 7200, y: 4960, members: [
      { id: "l233", key: "stairs-hidden-pear", level: 17, x: 7200, y: 4960 },
    ] },
    { id: "s188", key: "stairs-hidden-pear", level: 17, x: 7420, y: 4780, members: [
      { id: "l234", key: "stairs-hidden-pear", level: 17, x: 7420, y: 4780 },
    ] },
    { id: "s189", key: "stairs-hidden-pear", level: 17, x: 7480, y: 4500, members: [
      { id: "l235", key: "stairs-hidden-pear", level: 17, x: 7480, y: 4500 },
    ] },
    { id: "s190", key: "maple-fang", level: 17, x: 8220, y: 4480, members: [
      { id: "l236", key: "maple-fang", level: 17, x: 8220, y: 4480 },
    ] },
    { id: "s191", key: "stairs-hidden-pear", level: 17, x: 8300, y: 4760, members: [
      { id: "l237", key: "stairs-hidden-pear", level: 17, x: 8300, y: 4760 },
    ] },
    { id: "s192", key: "maple-fang", level: 17, x: 8920, y: 4700, members: [
      { id: "l238", key: "maple-fang", level: 17, x: 8920, y: 4700 },
    ] },
    { id: "s193", key: "maple-fang", level: 17, x: 9160, y: 4540, members: [
      { id: "l239", key: "maple-fang", level: 17, x: 9160, y: 4540 },
    ] },
    { id: "s194", key: "maple-fang", level: 16, x: 9160, y: 4860, members: [
      { id: "l240", key: "maple-fang", level: 16, x: 9160, y: 4860 },
    ] },
    { id: "s195", key: "maple-fang", level: 16, x: 9360, y: 4740, members: [
      { id: "l241", key: "maple-fang", level: 16, x: 9360, y: 4740 },
    ] },
    { id: "s196", key: "maple-fang", level: 16, x: 9580, y: 4660, members: [
      { id: "l242", key: "maple-fang", level: 16, x: 9580, y: 4660 },
    ] },
    { id: "s197", key: "stairs-sunhorn-ram", level: 20, x: 1000, y: 5040, members: [
      { id: "l243", key: "stairs-sunhorn-ram", level: 20, x: 1020, y: 5100 },
      { id: "l244", key: "stairs-sunhorn-ram", level: 20, x: 980, y: 4980 },
    ] },
    { id: "s198", key: "stairs-sunhorn-ram", level: 20, x: 1600, y: 5100, members: [
      { id: "l245", key: "stairs-sunhorn-ram", level: 20, x: 1600, y: 5100 },
    ] },
    { id: "s199", key: "stairs-ember-squirrel", level: 20, x: 1860, y: 5080, members: [
      { id: "l246", key: "stairs-ember-squirrel", level: 20, x: 1860, y: 5080 },
    ] },
    { id: "s200", key: "stairs-ember-squirrel", level: 20, x: 2100, y: 5100, members: [
      { id: "l247", key: "stairs-ember-squirrel", level: 20, x: 2100, y: 5100 },
    ] },
    { id: "s201", key: "stairs-ember-squirrel", level: 20, x: 2940, y: 5100, members: [
      { id: "l248", key: "stairs-ember-squirrel", level: 20, x: 2940, y: 5100 },
    ] },
    { id: "s202", key: "stairs-ember-squirrel", level: 20, x: 3450, y: 5060, members: [
      { id: "l249", key: "stairs-ember-squirrel", level: 20, x: 3380, y: 5060 },
      { id: "l250", key: "stairs-ember-squirrel", level: 20, x: 3520, y: 5060 },
    ] },
    { id: "s203", key: "stairs-ember-squirrel", level: 19, x: 4820, y: 5100, members: [
      { id: "l251", key: "stairs-ember-squirrel", level: 19, x: 4820, y: 5100 },
    ] },
    { id: "s204", key: "stairs-hidden-pear", level: 17, x: 5680, y: 5040, members: [
      { id: "l252", key: "stairs-hidden-pear", level: 17, x: 5680, y: 5040 },
    ] },
    { id: "s205", key: "stairs-hidden-pear", level: 17, x: 7470, y: 5100, members: [
      { id: "l253", key: "stairs-hidden-pear", level: 17, x: 7540, y: 5100 },
      { id: "l254", key: "stairs-hidden-pear", level: 17, x: 7400, y: 5100 },
    ] },
    { id: "s206", key: "stairs-hidden-pear", level: 17, x: 7920, y: 5040, members: [
      { id: "l255", key: "stairs-hidden-pear", level: 17, x: 7920, y: 5040 },
    ] },
    { id: "s207", key: "stairs-hidden-pear", level: 17, x: 8160, y: 5060, members: [
      { id: "l256", key: "stairs-hidden-pear", level: 17, x: 8160, y: 5060 },
    ] },
    { id: "s208", key: "maple-fang", level: 16, x: 8440, y: 5100, members: [
      { id: "l257", key: "maple-fang", level: 16, x: 8440, y: 5100 },
    ] },
  ],
  // wind-rise-01: 120 ตัว (เดี่ยว 72 · คู่ 24) · รวมกับฝูง 98 = 218
  "wind-rise-01": [
    { id: "s1", key: "slate-pangolin", level: 14, x: 720, y: 570, members: [
      { id: "l1", key: "slate-pangolin", level: 14, x: 720, y: 570 },
    ] },
    { id: "s2", key: "longwing-hornet", level: 13, x: 780, y: 330, members: [
      { id: "l2", key: "longwing-hornet", level: 13, x: 780, y: 330 },
    ] },
    { id: "s3", key: "longwing-hornet", level: 13, x: 1140, y: 350, members: [
      { id: "l3", key: "longwing-hornet", level: 13, x: 1140, y: 350 },
    ] },
    { id: "s4", key: "slate-pangolin", level: 14, x: 1440, y: 710, members: [
      { id: "l4", key: "slate-pangolin", level: 14, x: 1440, y: 710 },
    ] },
    { id: "s5", key: "slate-pangolin", level: 14, x: 1450, y: 370, members: [
      { id: "l5", key: "slate-pangolin", level: 14, x: 1520, y: 370 },
      { id: "l6", key: "slate-pangolin", level: 14, x: 1380, y: 370 },
    ] },
    { id: "s6", key: "slate-pangolin", level: 14, x: 1920, y: 350, members: [
      { id: "l7", key: "slate-pangolin", level: 14, x: 1920, y: 350 },
    ] },
    { id: "s7", key: "longwing-hornet", level: 13, x: 3090, y: 490, members: [
      { id: "l8", key: "longwing-hornet", level: 13, x: 3160, y: 490 },
      { id: "l9", key: "longwing-hornet", level: 13, x: 3020, y: 490 },
    ] },
    { id: "s8", key: "longwing-hornet", level: 13, x: 3380, y: 330, members: [
      { id: "l10", key: "longwing-hornet", level: 13, x: 3380, y: 330 },
    ] },
    { id: "s9", key: "slate-pangolin", level: 14, x: 3420, y: 550, members: [
      { id: "l11", key: "slate-pangolin", level: 14, x: 3420, y: 550 },
    ] },
    { id: "s10", key: "log-grub", level: 14, x: 5140, y: 330, members: [
      { id: "l12", key: "log-grub", level: 14, x: 5140, y: 330 },
    ] },
    { id: "s11", key: "log-grub", level: 14, x: 5200, y: 690, members: [
      { id: "l13", key: "log-grub", level: 14, x: 5200, y: 690 },
    ] },
    { id: "s12", key: "log-grub", level: 14, x: 6040, y: 600, members: [
      { id: "l14", key: "log-grub", level: 14, x: 6040, y: 670 },
      { id: "l15", key: "log-grub", level: 14, x: 6040, y: 530 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 380, y: 1190, members: [
      { id: "l16", key: "rookie-goblin", level: 12, x: 380, y: 1190 },
    ] },
    { id: "s14", key: "rookie-goblin", level: 12, x: 380, y: 1410, members: [
      { id: "l17", key: "rookie-goblin", level: 12, x: 380, y: 1410 },
    ] },
    { id: "s15", key: "rookie-goblin", level: 12, x: 620, y: 1410, members: [
      { id: "l18", key: "rookie-goblin", level: 12, x: 620, y: 1410 },
    ] },
    { id: "s16", key: "slate-pangolin", level: 14, x: 800, y: 870, members: [
      { id: "l19", key: "slate-pangolin", level: 14, x: 800, y: 870 },
    ] },
    { id: "s17", key: "slate-pangolin", level: 14, x: 1020, y: 730, members: [
      { id: "l20", key: "slate-pangolin", level: 14, x: 1020, y: 730 },
    ] },
    { id: "s18", key: "slate-pangolin", level: 14, x: 1160, y: 1190, members: [
      { id: "l21", key: "slate-pangolin", level: 14, x: 1160, y: 1190 },
    ] },
    { id: "s19", key: "slate-pangolin", level: 14, x: 1260, y: 950, members: [
      { id: "l22", key: "slate-pangolin", level: 14, x: 1260, y: 950 },
    ] },
    { id: "s20", key: "longwing-hornet", level: 12, x: 2640, y: 1230, members: [
      { id: "l23", key: "longwing-hornet", level: 12, x: 2640, y: 1230 },
    ] },
    { id: "s21", key: "longwing-hornet", level: 13, x: 2940, y: 1230, members: [
      { id: "l24", key: "longwing-hornet", level: 13, x: 2940, y: 1230 },
    ] },
    { id: "s22", key: "longwing-hornet", level: 12, x: 3240, y: 1330, members: [
      { id: "l25", key: "longwing-hornet", level: 12, x: 3240, y: 1330 },
    ] },
    { id: "s23", key: "longwing-hornet", level: 13, x: 3320, y: 1030, members: [
      { id: "l26", key: "longwing-hornet", level: 13, x: 3320, y: 1030 },
    ] },
    { id: "s24", key: "slate-pangolin", level: 14, x: 3460, y: 1250, members: [
      { id: "l27", key: "slate-pangolin", level: 14, x: 3460, y: 1250 },
    ] },
    { id: "s25", key: "slate-pangolin", level: 14, x: 3520, y: 770, members: [
      { id: "l28", key: "slate-pangolin", level: 14, x: 3520, y: 770 },
    ] },
    { id: "s26", key: "longwing-hornet", level: 13, x: 3560, y: 1010, members: [
      { id: "l29", key: "longwing-hornet", level: 13, x: 3560, y: 1010 },
    ] },
    { id: "s27", key: "slate-pangolin", level: 14, x: 3780, y: 950, members: [
      { id: "l30", key: "slate-pangolin", level: 14, x: 3780, y: 950 },
    ] },
    { id: "s28", key: "log-grub", level: 14, x: 4070, y: 1130, members: [
      { id: "l31", key: "log-grub", level: 14, x: 4140, y: 1130 },
      { id: "l32", key: "log-grub", level: 14, x: 4000, y: 1130 },
    ] },
    { id: "s29", key: "log-grub", level: 14, x: 4430, y: 1130, members: [
      { id: "l33", key: "log-grub", level: 14, x: 4500, y: 1130 },
      { id: "l34", key: "log-grub", level: 14, x: 4360, y: 1130 },
    ] },
    { id: "s30", key: "log-grub", level: 14, x: 4950, y: 1370, members: [
      { id: "l35", key: "log-grub", level: 14, x: 4880, y: 1370 },
      { id: "l36", key: "log-grub", level: 14, x: 5020, y: 1370 },
    ] },
    { id: "s31", key: "log-grub", level: 14, x: 5160, y: 1370, members: [
      { id: "l37", key: "log-grub", level: 14, x: 5160, y: 1370 },
    ] },
    { id: "s32", key: "log-grub", level: 14, x: 5560, y: 1350, members: [
      { id: "l38", key: "log-grub", level: 14, x: 5560, y: 1350 },
    ] },
    { id: "s33", key: "log-grub", level: 14, x: 5700, y: 830, members: [
      { id: "l39", key: "log-grub", level: 14, x: 5700, y: 830 },
    ] },
    { id: "s34", key: "log-grub", level: 14, x: 5700, y: 1130, members: [
      { id: "l40", key: "log-grub", level: 14, x: 5700, y: 1130 },
    ] },
    { id: "s35", key: "log-grub", level: 14, x: 5760, y: 1360, members: [
      { id: "l41", key: "log-grub", level: 14, x: 5820, y: 1390 },
      { id: "l42", key: "log-grub", level: 14, x: 5700, y: 1330 },
    ] },
    { id: "s36", key: "rookie-goblin", level: 12, x: 780, y: 2130, members: [
      { id: "l43", key: "rookie-goblin", level: 12, x: 780, y: 2130 },
    ] },
    { id: "s37", key: "rookie-goblin", level: 12, x: 820, y: 1750, members: [
      { id: "l44", key: "rookie-goblin", level: 12, x: 820, y: 1750 },
    ] },
    { id: "s38", key: "rookie-goblin", level: 12, x: 1060, y: 2150, members: [
      { id: "l45", key: "rookie-goblin", level: 12, x: 1060, y: 2150 },
    ] },
    { id: "s39", key: "rookie-goblin", level: 12, x: 1080, y: 1890, members: [
      { id: "l46", key: "rookie-goblin", level: 12, x: 1080, y: 1890 },
    ] },
    { id: "s40", key: "rookie-goblin", level: 12, x: 1140, y: 1450, members: [
      { id: "l47", key: "rookie-goblin", level: 12, x: 1140, y: 1450 },
    ] },
    { id: "s41", key: "rookie-goblin", level: 11, x: 1300, y: 2020, members: [
      { id: "l48", key: "rookie-goblin", level: 11, x: 1300, y: 2090 },
      { id: "l49", key: "rookie-goblin", level: 11, x: 1300, y: 1950 },
    ] },
    { id: "s42", key: "rookie-goblin", level: 12, x: 1380, y: 1590, members: [
      { id: "l50", key: "rookie-goblin", level: 12, x: 1380, y: 1590 },
    ] },
    { id: "s43", key: "slate-pangolin", level: 14, x: 2260, y: 1690, members: [
      { id: "l51", key: "slate-pangolin", level: 14, x: 2260, y: 1690 },
    ] },
    { id: "s44", key: "longwing-hornet", level: 12, x: 2270, y: 1930, members: [
      { id: "l52", key: "longwing-hornet", level: 12, x: 2340, y: 1930 },
      { id: "l53", key: "longwing-hornet", level: 12, x: 2200, y: 1930 },
    ] },
    { id: "s45", key: "longwing-hornet", level: 12, x: 2480, y: 1690, members: [
      { id: "l54", key: "longwing-hornet", level: 12, x: 2480, y: 1690 },
    ] },
    { id: "s46", key: "longwing-hornet", level: 12, x: 2640, y: 2050, members: [
      { id: "l55", key: "longwing-hornet", level: 12, x: 2640, y: 2050 },
    ] },
    { id: "s47", key: "log-grub", level: 13, x: 3880, y: 1830, members: [
      { id: "l56", key: "log-grub", level: 13, x: 3880, y: 1830 },
    ] },
    { id: "s48", key: "longwing-hornet", level: 12, x: 3890, y: 1610, members: [
      { id: "l57", key: "longwing-hornet", level: 12, x: 3820, y: 1610 },
      { id: "l58", key: "longwing-hornet", level: 12, x: 3960, y: 1610 },
    ] },
    { id: "s49", key: "thorn-chestnut", level: 10, x: 3920, y: 2090, members: [
      { id: "l59", key: "thorn-chestnut", level: 10, x: 3920, y: 2090 },
    ] },
    { id: "s50", key: "log-grub", level: 13, x: 4100, y: 1500, members: [
      { id: "l60", key: "log-grub", level: 13, x: 4100, y: 1570 },
      { id: "l61", key: "log-grub", level: 13, x: 4100, y: 1430 },
    ] },
    { id: "s51", key: "log-grub", level: 13, x: 4670, y: 1970, members: [
      { id: "l62", key: "log-grub", level: 13, x: 4600, y: 1970 },
      { id: "l63", key: "log-grub", level: 13, x: 4740, y: 1970 },
    ] },
    { id: "s52", key: "log-grub", level: 13, x: 4880, y: 2050, members: [
      { id: "l64", key: "log-grub", level: 13, x: 4880, y: 2050 },
    ] },
    { id: "s53", key: "log-grub", level: 13, x: 4900, y: 1650, members: [
      { id: "l65", key: "log-grub", level: 13, x: 4900, y: 1650 },
    ] },
    { id: "s54", key: "log-grub", level: 14, x: 5180, y: 1630, members: [
      { id: "l66", key: "log-grub", level: 14, x: 5180, y: 1630 },
    ] },
    { id: "s55", key: "log-grub", level: 13, x: 5220, y: 1910, members: [
      { id: "l67", key: "log-grub", level: 13, x: 5220, y: 1910 },
    ] },
    { id: "s56", key: "rookie-goblin", level: 12, x: 780, y: 2470, members: [
      { id: "l68", key: "rookie-goblin", level: 12, x: 780, y: 2470 },
    ] },
    { id: "s57", key: "rookie-goblin", level: 11, x: 1280, y: 2860, members: [
      { id: "l69", key: "rookie-goblin", level: 11, x: 1280, y: 2930 },
      { id: "l70", key: "rookie-goblin", level: 11, x: 1280, y: 2790 },
    ] },
    { id: "s58", key: "rookie-goblin", level: 11, x: 1380, y: 2590, members: [
      { id: "l71", key: "rookie-goblin", level: 11, x: 1380, y: 2590 },
    ] },
    { id: "s59", key: "rookie-goblin", level: 11, x: 1620, y: 2790, members: [
      { id: "l72", key: "rookie-goblin", level: 11, x: 1620, y: 2790 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 10, x: 1670, y: 3050, members: [
      { id: "l73", key: "thorn-chestnut", level: 10, x: 1700, y: 3110 },
      { id: "l74", key: "thorn-chestnut", level: 10, x: 1640, y: 2990 },
    ] },
    { id: "s61", key: "rookie-goblin", level: 11, x: 1970, y: 2050, members: [
      { id: "l75", key: "rookie-goblin", level: 11, x: 1940, y: 2110 },
      { id: "l76", key: "rookie-goblin", level: 11, x: 2000, y: 1990 },
    ] },
    { id: "s62", key: "longwing-hornet", level: 12, x: 2240, y: 2190, members: [
      { id: "l77", key: "longwing-hornet", level: 12, x: 2240, y: 2190 },
    ] },
    { id: "s63", key: "thorn-chestnut", level: 10, x: 2460, y: 2270, members: [
      { id: "l78", key: "thorn-chestnut", level: 10, x: 2460, y: 2270 },
    ] },
    { id: "s64", key: "thorn-chestnut", level: 10, x: 2480, y: 2590, members: [
      { id: "l79", key: "thorn-chestnut", level: 10, x: 2480, y: 2590 },
    ] },
    { id: "s65", key: "thorn-chestnut", level: 10, x: 2720, y: 2750, members: [
      { id: "l80", key: "thorn-chestnut", level: 10, x: 2720, y: 2750 },
    ] },
    { id: "s66", key: "thorn-chestnut", level: 10, x: 2860, y: 2320, members: [
      { id: "l81", key: "thorn-chestnut", level: 10, x: 2860, y: 2390 },
      { id: "l82", key: "thorn-chestnut", level: 10, x: 2860, y: 2250 },
    ] },
    { id: "s67", key: "thorn-chestnut", level: 10, x: 3100, y: 2170, members: [
      { id: "l83", key: "thorn-chestnut", level: 10, x: 3100, y: 2170 },
    ] },
    { id: "s68", key: "thorn-chestnut", level: 10, x: 3410, y: 2790, members: [
      { id: "l84", key: "thorn-chestnut", level: 10, x: 3340, y: 2790 },
      { id: "l85", key: "thorn-chestnut", level: 10, x: 3480, y: 2790 },
    ] },
    { id: "s69", key: "thorn-chestnut", level: 11, x: 3840, y: 2540, members: [
      { id: "l86", key: "thorn-chestnut", level: 11, x: 3840, y: 2610 },
      { id: "l87", key: "thorn-chestnut", level: 11, x: 3840, y: 2470 },
    ] },
    { id: "s70", key: "thorn-chestnut", level: 11, x: 4160, y: 2770, members: [
      { id: "l88", key: "thorn-chestnut", level: 11, x: 4160, y: 2770 },
    ] },
    { id: "s71", key: "thorn-chestnut", level: 10, x: 4180, y: 2470, members: [
      { id: "l89", key: "thorn-chestnut", level: 10, x: 4180, y: 2470 },
    ] },
    { id: "s72", key: "log-grub", level: 14, x: 5520, y: 2830, members: [
      { id: "l90", key: "log-grub", level: 14, x: 5520, y: 2830 },
    ] },
    { id: "s73", key: "log-grub", level: 14, x: 5790, y: 2170, members: [
      { id: "l91", key: "log-grub", level: 14, x: 5860, y: 2170 },
      { id: "l92", key: "log-grub", level: 14, x: 5720, y: 2170 },
    ] },
    { id: "s74", key: "log-grub", level: 14, x: 5800, y: 2470, members: [
      { id: "l93", key: "log-grub", level: 14, x: 5800, y: 2470 },
    ] },
    { id: "s75", key: "log-grub", level: 14, x: 5800, y: 2770, members: [
      { id: "l94", key: "log-grub", level: 14, x: 5800, y: 2770 },
    ] },
    { id: "s76", key: "log-grub", level: 14, x: 6120, y: 2210, members: [
      { id: "l95", key: "log-grub", level: 14, x: 6120, y: 2210 },
    ] },
    { id: "s77", key: "rookie-goblin", level: 12, x: 510, y: 2930, members: [
      { id: "l96", key: "rookie-goblin", level: 12, x: 580, y: 2930 },
      { id: "l97", key: "rookie-goblin", level: 12, x: 440, y: 2930 },
    ] },
    { id: "s78", key: "rookie-goblin", level: 12, x: 760, y: 3330, members: [
      { id: "l98", key: "rookie-goblin", level: 12, x: 760, y: 3330 },
    ] },
    { id: "s79", key: "rookie-goblin", level: 11, x: 880, y: 2940, members: [
      { id: "l99", key: "rookie-goblin", level: 11, x: 880, y: 3010 },
      { id: "l100", key: "rookie-goblin", level: 11, x: 880, y: 2870 },
    ] },
    { id: "s80", key: "rookie-goblin", level: 11, x: 1040, y: 3310, members: [
      { id: "l101", key: "rookie-goblin", level: 11, x: 1040, y: 3310 },
    ] },
    { id: "s81", key: "thorn-chestnut", level: 10, x: 1720, y: 3330, members: [
      { id: "l102", key: "thorn-chestnut", level: 10, x: 1720, y: 3330 },
    ] },
    { id: "s82", key: "rookie-goblin", level: 11, x: 1920, y: 3150, members: [
      { id: "l103", key: "rookie-goblin", level: 11, x: 1920, y: 3150 },
    ] },
    { id: "s83", key: "rookie-goblin", level: 11, x: 2080, y: 2910, members: [
      { id: "l104", key: "rookie-goblin", level: 11, x: 2080, y: 2910 },
    ] },
    { id: "s84", key: "thorn-chestnut", level: 10, x: 2180, y: 3310, members: [
      { id: "l105", key: "thorn-chestnut", level: 10, x: 2180, y: 3310 },
    ] },
    { id: "s85", key: "thorn-chestnut", level: 10, x: 2300, y: 2950, members: [
      { id: "l106", key: "thorn-chestnut", level: 10, x: 2300, y: 2950 },
    ] },
    { id: "s86", key: "thorn-chestnut", level: 10, x: 2560, y: 2970, members: [
      { id: "l107", key: "thorn-chestnut", level: 10, x: 2560, y: 2970 },
    ] },
    { id: "s87", key: "thorn-chestnut", level: 10, x: 3520, y: 3260, members: [
      { id: "l108", key: "thorn-chestnut", level: 10, x: 3520, y: 3330 },
      { id: "l109", key: "thorn-chestnut", level: 10, x: 3520, y: 3190 },
    ] },
    { id: "s88", key: "thorn-chestnut", level: 11, x: 3540, y: 3070, members: [
      { id: "l110", key: "thorn-chestnut", level: 11, x: 3540, y: 3070 },
    ] },
    { id: "s89", key: "thorn-chestnut", level: 11, x: 3840, y: 2950, members: [
      { id: "l111", key: "thorn-chestnut", level: 11, x: 3840, y: 2950 },
    ] },
    { id: "s90", key: "thorn-chestnut", level: 11, x: 4140, y: 3150, members: [
      { id: "l112", key: "thorn-chestnut", level: 11, x: 4140, y: 3150 },
    ] },
    { id: "s91", key: "thorn-chestnut", level: 11, x: 4420, y: 3230, members: [
      { id: "l113", key: "thorn-chestnut", level: 11, x: 4420, y: 3230 },
    ] },
    { id: "s92", key: "thorn-chestnut", level: 10, x: 4700, y: 3260, members: [
      { id: "l114", key: "thorn-chestnut", level: 10, x: 4700, y: 3330 },
      { id: "l115", key: "thorn-chestnut", level: 10, x: 4700, y: 3190 },
    ] },
    { id: "s93", key: "log-grub", level: 14, x: 5500, y: 3310, members: [
      { id: "l116", key: "log-grub", level: 14, x: 5500, y: 3310 },
    ] },
    { id: "s94", key: "log-grub", level: 14, x: 5700, y: 3150, members: [
      { id: "l117", key: "log-grub", level: 14, x: 5700, y: 3150 },
    ] },
    { id: "s95", key: "log-grub", level: 14, x: 5890, y: 2970, members: [
      { id: "l118", key: "log-grub", level: 14, x: 5960, y: 2970 },
      { id: "l119", key: "log-grub", level: 14, x: 5820, y: 2970 },
    ] },
    { id: "s96", key: "log-grub", level: 14, x: 6100, y: 3190, members: [
      { id: "l120", key: "log-grub", level: 14, x: 6100, y: 3190 },
    ] },
  ],
};
