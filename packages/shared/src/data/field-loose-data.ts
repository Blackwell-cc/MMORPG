// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.100) · ห้ามแก้มือ รันใหม่เมื่อฝูง แผนที่ ถนน หรือกติกาตัวเดี่ยวเปลี่ยน
// ตัวเดี่ยวและคู่ระหว่างฝูง: กลุ่ม s1, s2, ... สมาชิก 1–2 ตัว รหัส l1, l2, ... · ไม่ตีก่อน ไม่ช่วยใคร เดินเล่นกว้างกว่าฝูง
// ห้องอ่านผ่าน meadow-crowd.ts farm-crowd.ts wild-crowd.ts · กติกาอยู่ meadow-crowd.ts (ทุ่งใบอ่อน) farm-packs.ts (แมพอื่น) ตัววาง field-packs.ts
import type { Pack } from "./field-packs.ts";

export const FIELD_LOOSE: Readonly<Record<string, readonly Pack[]>> = {
  // meadow-01: 127 ตัว (เดี่ยว 67 · คู่ 30) · รวมกับฝูง 157 = 284
  "meadow-01": [
    { id: "s1", key: "rookie-goblin", level: 12, x: 540, y: 520, members: [
      { id: "l1", key: "rookie-goblin", level: 12, x: 540, y: 520 },
    ] },
    { id: "s2", key: "rookie-goblin", level: 12, x: 1360, y: 540, members: [
      { id: "l2", key: "rookie-goblin", level: 12, x: 1360, y: 540 },
    ] },
    { id: "s3", key: "rookie-goblin", level: 12, x: 1680, y: 520, members: [
      { id: "l3", key: "rookie-goblin", level: 12, x: 1680, y: 520 },
    ] },
    { id: "s4", key: "rookie-goblin", level: 12, x: 1940, y: 520, members: [
      { id: "l4", key: "rookie-goblin", level: 12, x: 1940, y: 520 },
    ] },
    { id: "s5", key: "rookie-goblin", level: 11, x: 2200, y: 540, members: [
      { id: "l5", key: "rookie-goblin", level: 11, x: 2200, y: 540 },
    ] },
    { id: "s6", key: "acorn-beetle", level: 10, x: 3240, y: 520, members: [
      { id: "l6", key: "acorn-beetle", level: 10, x: 3240, y: 520 },
    ] },
    { id: "s7", key: "acorn-beetle", level: 9, x: 3580, y: 520, members: [
      { id: "l7", key: "acorn-beetle", level: 9, x: 3580, y: 520 },
    ] },
    { id: "s8", key: "pebble-crab", level: 8, x: 3800, y: 670, members: [
      { id: "l8", key: "pebble-crab", level: 8, x: 3800, y: 740 },
      { id: "l9", key: "pebble-crab", level: 8, x: 3800, y: 600 },
    ] },
    { id: "s9", key: "pebble-crab", level: 8, x: 4040, y: 540, members: [
      { id: "l10", key: "pebble-crab", level: 8, x: 4040, y: 540 },
    ] },
    { id: "s10", key: "pebble-crab", level: 8, x: 5080, y: 600, members: [
      { id: "l11", key: "pebble-crab", level: 8, x: 5080, y: 600 },
    ] },
    { id: "s11", key: "pebble-crab", level: 8, x: 5380, y: 520, members: [
      { id: "l12", key: "pebble-crab", level: 8, x: 5380, y: 520 },
    ] },
    { id: "s12", key: "pebble-crab", level: 8, x: 5720, y: 520, members: [
      { id: "l13", key: "pebble-crab", level: 8, x: 5720, y: 520 },
    ] },
    { id: "s13", key: "rookie-goblin", level: 12, x: 400, y: 760, members: [
      { id: "l14", key: "rookie-goblin", level: 12, x: 400, y: 760 },
    ] },
    { id: "s14", key: "rookie-goblin", level: 12, x: 400, y: 1040, members: [
      { id: "l15", key: "rookie-goblin", level: 12, x: 400, y: 1040 },
    ] },
    { id: "s15", key: "rookie-goblin", level: 10, x: 540, y: 1340, members: [
      { id: "l16", key: "rookie-goblin", level: 10, x: 540, y: 1340 },
    ] },
    { id: "s16", key: "acorn-beetle", level: 9, x: 1880, y: 1380, members: [
      { id: "l17", key: "acorn-beetle", level: 9, x: 1880, y: 1380 },
    ] },
    { id: "s17", key: "acorn-beetle", level: 9, x: 2140, y: 1080, members: [
      { id: "l18", key: "acorn-beetle", level: 9, x: 2140, y: 1080 },
    ] },
    { id: "s18", key: "acorn-beetle", level: 10, x: 2460, y: 820, members: [
      { id: "l19", key: "acorn-beetle", level: 10, x: 2460, y: 820 },
    ] },
    { id: "s19", key: "acorn-beetle", level: 8, x: 2680, y: 1200, members: [
      { id: "l20", key: "acorn-beetle", level: 8, x: 2680, y: 1200 },
    ] },
    { id: "s20", key: "pebble-crab", level: 7, x: 3460, y: 1430, members: [
      { id: "l21", key: "pebble-crab", level: 7, x: 3400, y: 1460 },
      { id: "l22", key: "pebble-crab", level: 7, x: 3520, y: 1400 },
    ] },
    { id: "s21", key: "pebble-crab", level: 7, x: 3760, y: 1130, members: [
      { id: "l23", key: "pebble-crab", level: 7, x: 3760, y: 1200 },
      { id: "l24", key: "pebble-crab", level: 7, x: 3760, y: 1060 },
    ] },
    { id: "s22", key: "pebble-crab", level: 7, x: 3980, y: 1020, members: [
      { id: "l25", key: "pebble-crab", level: 7, x: 3980, y: 1020 },
    ] },
    { id: "s23", key: "pebble-crab", level: 6, x: 5110, y: 1080, members: [
      { id: "l26", key: "pebble-crab", level: 6, x: 5040, y: 1080 },
      { id: "l27", key: "pebble-crab", level: 6, x: 5180, y: 1080 },
    ] },
    { id: "s24", key: "pebble-crab", level: 6, x: 5300, y: 1340, members: [
      { id: "l28", key: "pebble-crab", level: 6, x: 5300, y: 1340 },
    ] },
    { id: "s25", key: "pebble-crab", level: 7, x: 5520, y: 850, members: [
      { id: "l29", key: "pebble-crab", level: 7, x: 5520, y: 920 },
      { id: "l30", key: "pebble-crab", level: 7, x: 5520, y: 780 },
    ] },
    { id: "s26", key: "pebble-crab", level: 6, x: 5670, y: 1280, members: [
      { id: "l31", key: "pebble-crab", level: 6, x: 5600, y: 1280 },
      { id: "l32", key: "pebble-crab", level: 6, x: 5740, y: 1280 },
    ] },
    { id: "s27", key: "pebble-crab", level: 7, x: 5780, y: 770, members: [
      { id: "l33", key: "pebble-crab", level: 7, x: 5780, y: 840 },
      { id: "l34", key: "pebble-crab", level: 7, x: 5780, y: 700 },
    ] },
    { id: "s28", key: "pebble-crab", level: 7, x: 5820, y: 1140, members: [
      { id: "l35", key: "pebble-crab", level: 7, x: 5820, y: 1140 },
    ] },
    { id: "s29", key: "pebble-crab", level: 7, x: 6180, y: 1270, members: [
      { id: "l36", key: "pebble-crab", level: 7, x: 6180, y: 1200 },
      { id: "l37", key: "pebble-crab", level: 7, x: 6180, y: 1340 },
    ] },
    { id: "s30", key: "pebble-crab", level: 7, x: 6580, y: 1240, members: [
      { id: "l38", key: "pebble-crab", level: 7, x: 6580, y: 1240 },
    ] },
    { id: "s31", key: "pebble-crab", level: 7, x: 7060, y: 1170, members: [
      { id: "l39", key: "pebble-crab", level: 7, x: 7060, y: 1240 },
      { id: "l40", key: "pebble-crab", level: 7, x: 7060, y: 1100 },
    ] },
    { id: "s32", key: "rookie-goblin", level: 10, x: 490, y: 1720, members: [
      { id: "l41", key: "rookie-goblin", level: 10, x: 460, y: 1780 },
      { id: "l42", key: "rookie-goblin", level: 10, x: 520, y: 1660 },
    ] },
    { id: "s33", key: "rookie-goblin", level: 12, x: 740, y: 1860, members: [
      { id: "l43", key: "rookie-goblin", level: 12, x: 740, y: 1860 },
    ] },
    { id: "s34", key: "rookie-goblin", level: 12, x: 1020, y: 1800, members: [
      { id: "l44", key: "rookie-goblin", level: 12, x: 1020, y: 1800 },
    ] },
    { id: "s35", key: "acorn-beetle", level: 9, x: 1640, y: 2010, members: [
      { id: "l45", key: "acorn-beetle", level: 9, x: 1640, y: 2080 },
      { id: "l46", key: "acorn-beetle", level: 9, x: 1640, y: 1940 },
    ] },
    { id: "s36", key: "acorn-beetle", level: 9, x: 1720, y: 1780, members: [
      { id: "l47", key: "acorn-beetle", level: 9, x: 1720, y: 1780 },
    ] },
    { id: "s37", key: "acorn-beetle", level: 8, x: 2500, y: 2120, members: [
      { id: "l48", key: "acorn-beetle", level: 8, x: 2500, y: 2120 },
    ] },
    { id: "s38", key: "acorn-beetle", level: 8, x: 2620, y: 1800, members: [
      { id: "l49", key: "acorn-beetle", level: 8, x: 2620, y: 1800 },
    ] },
    { id: "s39", key: "acorn-beetle", level: 7, x: 2980, y: 2150, members: [
      { id: "l50", key: "acorn-beetle", level: 7, x: 2980, y: 2220 },
      { id: "l51", key: "acorn-beetle", level: 7, x: 2980, y: 2080 },
    ] },
    { id: "s40", key: "acorn-beetle", level: 7, x: 3390, y: 1840, members: [
      { id: "l52", key: "acorn-beetle", level: 7, x: 3320, y: 1840 },
      { id: "l53", key: "acorn-beetle", level: 7, x: 3460, y: 1840 },
    ] },
    { id: "s41", key: "pebble-crab", level: 8, x: 4490, y: 1520, members: [
      { id: "l54", key: "pebble-crab", level: 8, x: 4420, y: 1520 },
      { id: "l55", key: "pebble-crab", level: 8, x: 4560, y: 1520 },
    ] },
    { id: "s42", key: "puffcap", level: 5, x: 5060, y: 2000, members: [
      { id: "l56", key: "puffcap", level: 5, x: 5060, y: 2000 },
    ] },
    { id: "s43", key: "puffcap", level: 4, x: 5540, y: 1930, members: [
      { id: "l57", key: "puffcap", level: 4, x: 5540, y: 2000 },
      { id: "l58", key: "puffcap", level: 4, x: 5540, y: 1860 },
    ] },
    { id: "s44", key: "puffcap", level: 4, x: 5800, y: 2060, members: [
      { id: "l59", key: "puffcap", level: 4, x: 5800, y: 2060 },
    ] },
    { id: "s45", key: "puffcap", level: 5, x: 6080, y: 2020, members: [
      { id: "l60", key: "puffcap", level: 5, x: 6080, y: 2020 },
    ] },
    { id: "s46", key: "puffcap", level: 5, x: 6090, y: 1680, members: [
      { id: "l61", key: "puffcap", level: 5, x: 6080, y: 1740 },
      { id: "l62", key: "puffcap", level: 5, x: 6100, y: 1620 },
    ] },
    { id: "s47", key: "puffcap", level: 5, x: 6400, y: 2020, members: [
      { id: "l63", key: "puffcap", level: 5, x: 6400, y: 2020 },
    ] },
    { id: "s48", key: "pebble-crab", level: 7, x: 7280, y: 1500, members: [
      { id: "l64", key: "pebble-crab", level: 7, x: 7280, y: 1500 },
    ] },
    { id: "s49", key: "rookie-goblin", level: 10, x: 840, y: 2240, members: [
      { id: "l65", key: "rookie-goblin", level: 10, x: 840, y: 2240 },
    ] },
    { id: "s50", key: "rookie-goblin", level: 10, x: 880, y: 2540, members: [
      { id: "l66", key: "rookie-goblin", level: 10, x: 880, y: 2540 },
    ] },
    { id: "s51", key: "rookie-goblin", level: 11, x: 1260, y: 2500, members: [
      { id: "l67", key: "rookie-goblin", level: 11, x: 1260, y: 2500 },
    ] },
    { id: "s52", key: "rookie-goblin", level: 10, x: 1560, y: 2580, members: [
      { id: "l68", key: "rookie-goblin", level: 10, x: 1560, y: 2580 },
    ] },
    { id: "s53", key: "acorn-beetle", level: 10, x: 1740, y: 2360, members: [
      { id: "l69", key: "acorn-beetle", level: 10, x: 1740, y: 2360 },
    ] },
    { id: "s54", key: "rookie-goblin", level: 9, x: 1900, y: 2760, members: [
      { id: "l70", key: "rookie-goblin", level: 9, x: 1900, y: 2760 },
    ] },
    { id: "s55", key: "rookie-goblin", level: 8, x: 2160, y: 2800, members: [
      { id: "l71", key: "rookie-goblin", level: 8, x: 2160, y: 2800 },
    ] },
    { id: "s56", key: "acorn-beetle", level: 7, x: 2700, y: 2320, members: [
      { id: "l72", key: "acorn-beetle", level: 7, x: 2700, y: 2320 },
    ] },
    { id: "s57", key: "acorn-beetle", level: 7, x: 2890, y: 2600, members: [
      { id: "l73", key: "acorn-beetle", level: 7, x: 2960, y: 2600 },
      { id: "l74", key: "acorn-beetle", level: 7, x: 2820, y: 2600 },
    ] },
    { id: "s58", key: "acorn-beetle", level: 6, x: 3160, y: 2840, members: [
      { id: "l75", key: "acorn-beetle", level: 6, x: 3160, y: 2840 },
    ] },
    { id: "s59", key: "acorn-beetle", level: 6, x: 3340, y: 2540, members: [
      { id: "l76", key: "acorn-beetle", level: 6, x: 3340, y: 2540 },
    ] },
    { id: "s60", key: "acorn-beetle", level: 6, x: 3400, y: 2240, members: [
      { id: "l77", key: "acorn-beetle", level: 6, x: 3380, y: 2180 },
      { id: "l78", key: "acorn-beetle", level: 6, x: 3420, y: 2300 },
    ] },
    { id: "s61", key: "acorn-beetle", level: 6, x: 3630, y: 2740, members: [
      { id: "l79", key: "acorn-beetle", level: 6, x: 3560, y: 2740 },
      { id: "l80", key: "acorn-beetle", level: 6, x: 3700, y: 2740 },
    ] },
    { id: "s62", key: "pebble-crab", level: 6, x: 3880, y: 2640, members: [
      { id: "l81", key: "pebble-crab", level: 6, x: 3880, y: 2640 },
    ] },
    { id: "s63", key: "puffcap", level: 4, x: 5120, y: 2500, members: [
      { id: "l82", key: "puffcap", level: 4, x: 5120, y: 2500 },
    ] },
    { id: "s64", key: "puffcap", level: 4, x: 5220, y: 2240, members: [
      { id: "l83", key: "puffcap", level: 4, x: 5220, y: 2240 },
    ] },
    { id: "s65", key: "puffcap", level: 3, x: 5460, y: 2800, members: [
      { id: "l84", key: "puffcap", level: 3, x: 5460, y: 2800 },
    ] },
    { id: "s66", key: "puffcap", level: 4, x: 5500, y: 2280, members: [
      { id: "l85", key: "puffcap", level: 4, x: 5500, y: 2280 },
    ] },
    { id: "s67", key: "leaf-slime", level: 3, x: 6180, y: 2670, members: [
      { id: "l86", key: "leaf-slime", level: 3, x: 6180, y: 2740 },
      { id: "l87", key: "leaf-slime", level: 3, x: 6180, y: 2600 },
    ] },
    { id: "s68", key: "puffcap", level: 4, x: 6360, y: 2460, members: [
      { id: "l88", key: "puffcap", level: 4, x: 6360, y: 2460 },
    ] },
    { id: "s69", key: "puffcap", level: 4, x: 6620, y: 2450, members: [
      { id: "l89", key: "puffcap", level: 4, x: 6620, y: 2520 },
      { id: "l90", key: "puffcap", level: 4, x: 6620, y: 2380 },
    ] },
    { id: "s70", key: "puffcap", level: 5, x: 6740, y: 2260, members: [
      { id: "l91", key: "puffcap", level: 5, x: 6740, y: 2260 },
    ] },
    { id: "s71", key: "puffcap", level: 5, x: 6880, y: 2580, members: [
      { id: "l92", key: "puffcap", level: 5, x: 6880, y: 2580 },
    ] },
    { id: "s72", key: "puffcap", level: 5, x: 7200, y: 2800, members: [
      { id: "l93", key: "puffcap", level: 5, x: 7200, y: 2800 },
    ] },
    { id: "s73", key: "puffcap", level: 5, x: 7240, y: 2480, members: [
      { id: "l94", key: "puffcap", level: 5, x: 7240, y: 2480 },
    ] },
    { id: "s74", key: "rookie-goblin", level: 12, x: 400, y: 3480, members: [
      { id: "l95", key: "rookie-goblin", level: 12, x: 400, y: 3480 },
    ] },
    { id: "s75", key: "rookie-goblin", level: 11, x: 630, y: 3290, members: [
      { id: "l96", key: "rookie-goblin", level: 11, x: 680, y: 3320 },
      { id: "l97", key: "rookie-goblin", level: 11, x: 580, y: 3260 },
    ] },
    { id: "s76", key: "rookie-goblin", level: 9, x: 1360, y: 3320, members: [
      { id: "l98", key: "rookie-goblin", level: 9, x: 1360, y: 3320 },
    ] },
    { id: "s77", key: "rookie-goblin", level: 9, x: 1660, y: 3250, members: [
      { id: "l99", key: "rookie-goblin", level: 9, x: 1660, y: 3320 },
      { id: "l100", key: "rookie-goblin", level: 9, x: 1660, y: 3180 },
    ] },
    { id: "s78", key: "acorn-beetle", level: 6, x: 2920, y: 3340, members: [
      { id: "l101", key: "acorn-beetle", level: 6, x: 2920, y: 3340 },
    ] },
    { id: "s79", key: "pebble-crab", level: 5, x: 3740, y: 3310, members: [
      { id: "l102", key: "pebble-crab", level: 5, x: 3740, y: 3380 },
      { id: "l103", key: "pebble-crab", level: 5, x: 3740, y: 3240 },
    ] },
    { id: "s80", key: "pebble-crab", level: 5, x: 3900, y: 3040, members: [
      { id: "l104", key: "pebble-crab", level: 5, x: 3900, y: 3040 },
    ] },
    { id: "s81", key: "leaf-slime", level: 2, x: 5240, y: 3360, members: [
      { id: "l105", key: "leaf-slime", level: 2, x: 5240, y: 3360 },
    ] },
    { id: "s82", key: "leaf-slime", level: 2, x: 5890, y: 3580, members: [
      { id: "l106", key: "leaf-slime", level: 2, x: 5840, y: 3580 },
      { id: "l107", key: "leaf-slime", level: 2, x: 5940, y: 3580 },
    ] },
    { id: "s83", key: "leaf-slime", level: 2, x: 6020, y: 2980, members: [
      { id: "l108", key: "leaf-slime", level: 2, x: 6020, y: 2980 },
    ] },
    { id: "s84", key: "leaf-slime", level: 2, x: 6180, y: 3240, members: [
      { id: "l109", key: "leaf-slime", level: 2, x: 6180, y: 3240 },
    ] },
    { id: "s85", key: "leaf-slime", level: 3, x: 6700, y: 3240, members: [
      { id: "l110", key: "leaf-slime", level: 3, x: 6700, y: 3240 },
    ] },
    { id: "s86", key: "leaf-slime", level: 3, x: 6940, y: 3410, members: [
      { id: "l111", key: "leaf-slime", level: 3, x: 6880, y: 3440 },
      { id: "l112", key: "leaf-slime", level: 3, x: 7000, y: 3380 },
    ] },
    { id: "s87", key: "leaf-slime", level: 4, x: 7240, y: 3500, members: [
      { id: "l113", key: "leaf-slime", level: 4, x: 7240, y: 3500 },
    ] },
    { id: "s88", key: "puffcap", level: 5, x: 7280, y: 3150, members: [
      { id: "l114", key: "puffcap", level: 5, x: 7280, y: 3200 },
      { id: "l115", key: "puffcap", level: 5, x: 7280, y: 3100 },
    ] },
    { id: "s89", key: "rookie-goblin", level: 12, x: 460, y: 3880, members: [
      { id: "l116", key: "rookie-goblin", level: 12, x: 460, y: 3880 },
    ] },
    { id: "s90", key: "rookie-goblin", level: 9, x: 1370, y: 3660, members: [
      { id: "l117", key: "rookie-goblin", level: 9, x: 1440, y: 3660 },
      { id: "l118", key: "rookie-goblin", level: 9, x: 1300, y: 3660 },
    ] },
    { id: "s91", key: "rookie-goblin", level: 9, x: 1640, y: 3880, members: [
      { id: "l119", key: "rookie-goblin", level: 9, x: 1640, y: 3880 },
    ] },
    { id: "s92", key: "sprout-bun", level: 6, x: 3260, y: 3880, members: [
      { id: "l120", key: "sprout-bun", level: 6, x: 3260, y: 3880 },
    ] },
    { id: "s93", key: "sprout-bun", level: 5, x: 3460, y: 3680, members: [
      { id: "l121", key: "sprout-bun", level: 5, x: 3460, y: 3680 },
    ] },
    { id: "s94", key: "sprout-bun", level: 5, x: 4040, y: 3880, members: [
      { id: "l122", key: "sprout-bun", level: 5, x: 4040, y: 3880 },
    ] },
    { id: "s95", key: "leaf-slime", level: 2, x: 5040, y: 3630, members: [
      { id: "l123", key: "leaf-slime", level: 2, x: 5040, y: 3560 },
      { id: "l124", key: "leaf-slime", level: 2, x: 5040, y: 3700 },
    ] },
    { id: "s96", key: "leaf-slime", level: 2, x: 5040, y: 3840, members: [
      { id: "l125", key: "leaf-slime", level: 2, x: 5040, y: 3840 },
    ] },
    { id: "s97", key: "leaf-slime", level: 3, x: 6700, y: 3600, members: [
      { id: "l126", key: "leaf-slime", level: 3, x: 6640, y: 3580 },
      { id: "l127", key: "leaf-slime", level: 3, x: 6760, y: 3620 },
    ] },
  ],
  // amber-root-01: 68 ตัว (เดี่ยว 38 · คู่ 15) · รวมกับฝูง 150 = 218
  "amber-root-01": [
    { id: "s1", key: "grove-cinder-stag", level: 41, x: 660, y: 590, members: [
      { id: "l1", key: "grove-cinder-stag", level: 41, x: 660, y: 590 },
    ] },
    { id: "s2", key: "grove-cinder-stag", level: 41, x: 1660, y: 570, members: [
      { id: "l2", key: "grove-cinder-stag", level: 41, x: 1660, y: 570 },
    ] },
    { id: "s3", key: "grove-cinder-stag", level: 41, x: 2060, y: 630, members: [
      { id: "l3", key: "grove-cinder-stag", level: 41, x: 2060, y: 630 },
    ] },
    { id: "s4", key: "grove-birch-whistler", level: 40, x: 6050, y: 670, members: [
      { id: "l4", key: "grove-birch-whistler", level: 40, x: 5980, y: 670 },
      { id: "l5", key: "grove-birch-whistler", level: 40, x: 6120, y: 670 },
    ] },
    { id: "s5", key: "grove-birch-whistler", level: 40, x: 6500, y: 570, members: [
      { id: "l6", key: "grove-birch-whistler", level: 40, x: 6500, y: 570 },
    ] },
    { id: "s6", key: "grove-cinder-stag", level: 41, x: 660, y: 1310, members: [
      { id: "l7", key: "grove-cinder-stag", level: 41, x: 660, y: 1310 },
    ] },
    { id: "s7", key: "grove-cinder-stag", level: 40, x: 2500, y: 1330, members: [
      { id: "l8", key: "grove-cinder-stag", level: 40, x: 2500, y: 1330 },
    ] },
    { id: "s8", key: "grove-heartroot-wraith", level: 41, x: 3500, y: 1090, members: [
      { id: "l9", key: "grove-heartroot-wraith", level: 41, x: 3500, y: 1090 },
    ] },
    { id: "s9", key: "grove-birch-whistler", level: 39, x: 5120, y: 1330, members: [
      { id: "l10", key: "grove-birch-whistler", level: 39, x: 5120, y: 1330 },
    ] },
    { id: "s10", key: "grove-birch-whistler", level: 39, x: 5720, y: 1370, members: [
      { id: "l11", key: "grove-birch-whistler", level: 39, x: 5720, y: 1370 },
    ] },
    { id: "s11", key: "grove-birch-whistler", level: 39, x: 6760, y: 1430, members: [
      { id: "l12", key: "grove-birch-whistler", level: 39, x: 6760, y: 1430 },
    ] },
    { id: "s12", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1350, members: [
      { id: "l13", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1350 },
    ] },
    { id: "s13", key: "grove-cinder-stag", level: 41, x: 660, y: 1850, members: [
      { id: "l14", key: "grove-cinder-stag", level: 41, x: 660, y: 1850 },
    ] },
    { id: "s14", key: "grove-cinder-stag", level: 41, x: 920, y: 2010, members: [
      { id: "l15", key: "grove-cinder-stag", level: 41, x: 920, y: 2010 },
    ] },
    { id: "s15", key: "grove-cinder-stag", level: 40, x: 970, y: 1570, members: [
      { id: "l16", key: "grove-cinder-stag", level: 40, x: 1040, y: 1570 },
      { id: "l17", key: "grove-cinder-stag", level: 40, x: 900, y: 1570 },
    ] },
    { id: "s16", key: "grove-cinder-stag", level: 40, x: 2280, y: 1470, members: [
      { id: "l18", key: "grove-cinder-stag", level: 40, x: 2280, y: 1470 },
    ] },
    { id: "s17", key: "grove-heartroot-wraith", level: 41, x: 3070, y: 1470, members: [
      { id: "l19", key: "grove-heartroot-wraith", level: 41, x: 3140, y: 1470 },
      { id: "l20", key: "grove-heartroot-wraith", level: 41, x: 3000, y: 1470 },
    ] },
    { id: "s18", key: "grove-birch-whistler", level: 39, x: 5920, y: 1730, members: [
      { id: "l21", key: "grove-birch-whistler", level: 39, x: 5920, y: 1730 },
    ] },
    { id: "s19", key: "grove-birch-whistler", level: 39, x: 6460, y: 1790, members: [
      { id: "l22", key: "grove-birch-whistler", level: 39, x: 6460, y: 1790 },
    ] },
    { id: "s20", key: "grove-birch-whistler", level: 39, x: 6740, y: 1820, members: [
      { id: "l23", key: "grove-birch-whistler", level: 39, x: 6740, y: 1890 },
      { id: "l24", key: "grove-birch-whistler", level: 39, x: 6740, y: 1750 },
    ] },
    { id: "s21", key: "grove-goldfish-bell", level: 38, x: 740, y: 2810, members: [
      { id: "l25", key: "grove-goldfish-bell", level: 38, x: 740, y: 2810 },
    ] },
    { id: "s22", key: "grove-goldfish-bell", level: 37, x: 1940, y: 2670, members: [
      { id: "l26", key: "grove-goldfish-bell", level: 37, x: 1940, y: 2670 },
    ] },
    { id: "s23", key: "grove-goldfish-bell", level: 37, x: 2260, y: 2450, members: [
      { id: "l27", key: "grove-goldfish-bell", level: 37, x: 2260, y: 2450 },
    ] },
    { id: "s24", key: "grove-cinder-stag", level: 40, x: 2320, y: 2750, members: [
      { id: "l28", key: "grove-cinder-stag", level: 40, x: 2320, y: 2750 },
    ] },
    { id: "s25", key: "grove-cinder-stag", level: 40, x: 2600, y: 2590, members: [
      { id: "l29", key: "grove-cinder-stag", level: 40, x: 2600, y: 2590 },
    ] },
    { id: "s26", key: "grove-heartroot-wraith", level: 41, x: 2790, y: 2430, members: [
      { id: "l30", key: "grove-heartroot-wraith", level: 41, x: 2860, y: 2430 },
      { id: "l31", key: "grove-heartroot-wraith", level: 41, x: 2720, y: 2430 },
    ] },
    { id: "s27", key: "grove-goldfish-bell", level: 36, x: 2900, y: 2830, members: [
      { id: "l32", key: "grove-goldfish-bell", level: 36, x: 2900, y: 2830 },
    ] },
    { id: "s28", key: "grove-heartroot-wraith", level: 40, x: 3580, y: 2170, members: [
      { id: "l33", key: "grove-heartroot-wraith", level: 40, x: 3580, y: 2170 },
    ] },
    { id: "s29", key: "grove-timber-sawyer", level: 38, x: 6680, y: 2340, members: [
      { id: "l34", key: "grove-timber-sawyer", level: 38, x: 6680, y: 2270 },
      { id: "l35", key: "grove-timber-sawyer", level: 38, x: 6680, y: 2410 },
    ] },
    { id: "s30", key: "grove-timber-sawyer", level: 37, x: 6970, y: 2570, members: [
      { id: "l36", key: "grove-timber-sawyer", level: 37, x: 7040, y: 2570 },
      { id: "l37", key: "grove-timber-sawyer", level: 37, x: 6900, y: 2570 },
    ] },
    { id: "s31", key: "grove-timber-sawyer", level: 37, x: 7320, y: 2830, members: [
      { id: "l38", key: "grove-timber-sawyer", level: 37, x: 7320, y: 2830 },
    ] },
    { id: "s32", key: "grove-timber-sawyer", level: 37, x: 7370, y: 2570, members: [
      { id: "l39", key: "grove-timber-sawyer", level: 37, x: 7300, y: 2570 },
      { id: "l40", key: "grove-timber-sawyer", level: 37, x: 7440, y: 2570 },
    ] },
    { id: "s33", key: "grove-timber-sawyer", level: 39, x: 7670, y: 2570, members: [
      { id: "l41", key: "grove-timber-sawyer", level: 39, x: 7740, y: 2570 },
      { id: "l42", key: "grove-timber-sawyer", level: 39, x: 7600, y: 2570 },
    ] },
    { id: "s34", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2950, members: [
      { id: "l43", key: "grove-goldfish-bell", level: 37, x: 1800, y: 2950 },
    ] },
    { id: "s35", key: "grove-heartroot-wraith", level: 40, x: 3400, y: 3210, members: [
      { id: "l44", key: "grove-heartroot-wraith", level: 40, x: 3400, y: 3210 },
    ] },
    { id: "s36", key: "grove-heartroot-wraith", level: 40, x: 3790, y: 3130, members: [
      { id: "l45", key: "grove-heartroot-wraith", level: 40, x: 3720, y: 3130 },
      { id: "l46", key: "grove-heartroot-wraith", level: 40, x: 3860, y: 3130 },
    ] },
    { id: "s37", key: "grove-heartroot-wraith", level: 40, x: 4100, y: 3230, members: [
      { id: "l47", key: "grove-heartroot-wraith", level: 40, x: 4100, y: 3230 },
    ] },
    { id: "s38", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3280, members: [
      { id: "l48", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3350 },
      { id: "l49", key: "grove-heartroot-wraith", level: 40, x: 4360, y: 3210 },
    ] },
    { id: "s39", key: "grove-heartroot-wraith", level: 40, x: 4700, y: 3390, members: [
      { id: "l50", key: "grove-heartroot-wraith", level: 40, x: 4700, y: 3390 },
    ] },
    { id: "s40", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 3270, members: [
      { id: "l51", key: "grove-heartroot-wraith", level: 41, x: 5040, y: 3270 },
    ] },
    { id: "s41", key: "grove-timber-sawyer", level: 38, x: 6810, y: 2890, members: [
      { id: "l52", key: "grove-timber-sawyer", level: 38, x: 6740, y: 2890 },
      { id: "l53", key: "grove-timber-sawyer", level: 38, x: 6880, y: 2890 },
    ] },
    { id: "s42", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010, members: [
      { id: "l54", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010 },
    ] },
    { id: "s43", key: "grove-goldfish-bell", level: 37, x: 1340, y: 3950, members: [
      { id: "l55", key: "grove-goldfish-bell", level: 37, x: 1280, y: 3970 },
      { id: "l56", key: "grove-goldfish-bell", level: 37, x: 1400, y: 3930 },
    ] },
    { id: "s44", key: "grove-goldfish-bell", level: 36, x: 1600, y: 3930, members: [
      { id: "l57", key: "grove-goldfish-bell", level: 36, x: 1600, y: 3930 },
    ] },
    { id: "s45", key: "grove-goldfish-bell", level: 37, x: 1920, y: 3610, members: [
      { id: "l58", key: "grove-goldfish-bell", level: 37, x: 1920, y: 3610 },
    ] },
    { id: "s46", key: "grove-goldfish-bell", level: 38, x: 2100, y: 4010, members: [
      { id: "l59", key: "grove-goldfish-bell", level: 38, x: 2100, y: 4010 },
    ] },
    { id: "s47", key: "grove-amber-cleft", level: 36, x: 6340, y: 3850, members: [
      { id: "l60", key: "grove-amber-cleft", level: 36, x: 6340, y: 3850 },
    ] },
    { id: "s48", key: "grove-amber-cleft", level: 37, x: 6570, y: 3730, members: [
      { id: "l61", key: "grove-amber-cleft", level: 37, x: 6640, y: 3730 },
      { id: "l62", key: "grove-amber-cleft", level: 37, x: 6500, y: 3730 },
    ] },
    { id: "s49", key: "grove-amber-cleft", level: 38, x: 6780, y: 4010, members: [
      { id: "l63", key: "grove-amber-cleft", level: 38, x: 6780, y: 4010 },
    ] },
    { id: "s50", key: "grove-amber-cleft", level: 38, x: 6900, y: 3730, members: [
      { id: "l64", key: "grove-amber-cleft", level: 38, x: 6900, y: 3730 },
    ] },
    { id: "s51", key: "grove-amber-cleft", level: 38, x: 7260, y: 3810, members: [
      { id: "l65", key: "grove-amber-cleft", level: 38, x: 7260, y: 3810 },
    ] },
    { id: "s52", key: "grove-amber-cleft", level: 38, x: 7560, y: 4010, members: [
      { id: "l66", key: "grove-amber-cleft", level: 38, x: 7560, y: 4010 },
    ] },
    { id: "s53", key: "grove-amber-cleft", level: 38, x: 7700, y: 3700, members: [
      { id: "l67", key: "grove-amber-cleft", level: 38, x: 7740, y: 3670 },
      { id: "l68", key: "grove-amber-cleft", level: 38, x: 7660, y: 3730 },
    ] },
  ],
  // caravan-camp-01: 65 ตัว (เดี่ยว 33 · คู่ 16) · รวมกับฝูง 150 = 215
  "caravan-camp-01": [
    { id: "s1", key: "camp-undertow", level: 27, x: 1300, y: 660, members: [
      { id: "l1", key: "camp-undertow", level: 27, x: 1300, y: 660 },
    ] },
    { id: "s2", key: "camp-undertow", level: 27, x: 1600, y: 560, members: [
      { id: "l2", key: "camp-undertow", level: 27, x: 1600, y: 560 },
    ] },
    { id: "s3", key: "camp-undertow", level: 27, x: 1830, y: 620, members: [
      { id: "l3", key: "camp-undertow", level: 27, x: 1900, y: 620 },
      { id: "l4", key: "camp-undertow", level: 27, x: 1760, y: 620 },
    ] },
    { id: "s4", key: "camp-undertow", level: 27, x: 2220, y: 560, members: [
      { id: "l5", key: "camp-undertow", level: 27, x: 2220, y: 560 },
    ] },
    { id: "s5", key: "camp-coal-pot", level: 29, x: 3180, y: 580, members: [
      { id: "l6", key: "camp-coal-pot", level: 29, x: 3180, y: 580 },
    ] },
    { id: "s6", key: "camp-coal-pot", level: 29, x: 3700, y: 560, members: [
      { id: "l7", key: "camp-coal-pot", level: 29, x: 3700, y: 560 },
    ] },
    { id: "s7", key: "camp-gale-wheel", level: 31, x: 6160, y: 560, members: [
      { id: "l8", key: "camp-gale-wheel", level: 31, x: 6160, y: 560 },
    ] },
    { id: "s8", key: "camp-gale-wheel", level: 31, x: 7340, y: 560, members: [
      { id: "l9", key: "camp-gale-wheel", level: 31, x: 7340, y: 560 },
    ] },
    { id: "s9", key: "camp-provision-rat", level: 26, x: 1140, y: 1360, members: [
      { id: "l10", key: "camp-provision-rat", level: 26, x: 1140, y: 1360 },
    ] },
    { id: "s10", key: "camp-undertow", level: 27, x: 1200, y: 1030, members: [
      { id: "l11", key: "camp-undertow", level: 27, x: 1200, y: 1100 },
      { id: "l12", key: "camp-undertow", level: 27, x: 1200, y: 960 },
    ] },
    { id: "s11", key: "camp-undertow", level: 28, x: 2500, y: 1400, members: [
      { id: "l13", key: "camp-undertow", level: 28, x: 2500, y: 1400 },
    ] },
    { id: "s12", key: "camp-coal-pot", level: 29, x: 3440, y: 770, members: [
      { id: "l14", key: "camp-coal-pot", level: 29, x: 3440, y: 840 },
      { id: "l15", key: "camp-coal-pot", level: 29, x: 3440, y: 700 },
    ] },
    { id: "s13", key: "camp-coal-pot", level: 29, x: 4300, y: 1340, members: [
      { id: "l16", key: "camp-coal-pot", level: 29, x: 4240, y: 1360 },
      { id: "l17", key: "camp-coal-pot", level: 29, x: 4360, y: 1320 },
    ] },
    { id: "s14", key: "camp-coal-pot", level: 29, x: 4420, y: 1100, members: [
      { id: "l18", key: "camp-coal-pot", level: 29, x: 4420, y: 1100 },
    ] },
    { id: "s15", key: "camp-coal-pot", level: 29, x: 4460, y: 850, members: [
      { id: "l19", key: "camp-coal-pot", level: 29, x: 4460, y: 780 },
      { id: "l20", key: "camp-coal-pot", level: 29, x: 4460, y: 920 },
    ] },
    { id: "s16", key: "camp-gale-wheel", level: 30, x: 4640, y: 1380, members: [
      { id: "l21", key: "camp-gale-wheel", level: 30, x: 4640, y: 1380 },
    ] },
    { id: "s17", key: "camp-gale-wheel", level: 30, x: 5030, y: 1240, members: [
      { id: "l22", key: "camp-gale-wheel", level: 30, x: 4960, y: 1240 },
      { id: "l23", key: "camp-gale-wheel", level: 30, x: 5100, y: 1240 },
    ] },
    { id: "s18", key: "camp-gale-wheel", level: 30, x: 6020, y: 1420, members: [
      { id: "l24", key: "camp-gale-wheel", level: 30, x: 6020, y: 1420 },
    ] },
    { id: "s19", key: "camp-gale-wheel", level: 30, x: 6120, y: 1030, members: [
      { id: "l25", key: "camp-gale-wheel", level: 30, x: 6120, y: 1100 },
      { id: "l26", key: "camp-gale-wheel", level: 30, x: 6120, y: 960 },
    ] },
    { id: "s20", key: "camp-gale-wheel", level: 30, x: 6390, y: 980, members: [
      { id: "l27", key: "camp-gale-wheel", level: 30, x: 6460, y: 980 },
      { id: "l28", key: "camp-gale-wheel", level: 30, x: 6320, y: 980 },
    ] },
    { id: "s21", key: "camp-provision-rat", level: 27, x: 1380, y: 1460, members: [
      { id: "l29", key: "camp-provision-rat", level: 27, x: 1380, y: 1460 },
    ] },
    { id: "s22", key: "camp-provision-rat", level: 28, x: 1580, y: 2140, members: [
      { id: "l30", key: "camp-provision-rat", level: 28, x: 1580, y: 2140 },
    ] },
    { id: "s23", key: "camp-undertow", level: 28, x: 1710, y: 1760, members: [
      { id: "l31", key: "camp-undertow", level: 28, x: 1780, y: 1760 },
      { id: "l32", key: "camp-undertow", level: 28, x: 1640, y: 1760 },
    ] },
    { id: "s24", key: "camp-provision-rat", level: 27, x: 1820, y: 2020, members: [
      { id: "l33", key: "camp-provision-rat", level: 27, x: 1820, y: 2020 },
    ] },
    { id: "s25", key: "camp-provision-rat", level: 27, x: 2080, y: 2080, members: [
      { id: "l34", key: "camp-provision-rat", level: 27, x: 2080, y: 2080 },
    ] },
    { id: "s26", key: "camp-undertow", level: 28, x: 2100, y: 1580, members: [
      { id: "l35", key: "camp-undertow", level: 28, x: 2100, y: 1580 },
    ] },
    { id: "s27", key: "camp-undertow", level: 28, x: 2400, y: 1800, members: [
      { id: "l36", key: "camp-undertow", level: 28, x: 2400, y: 1800 },
    ] },
    { id: "s28", key: "camp-provision-rat", level: 26, x: 2500, y: 2100, members: [
      { id: "l37", key: "camp-provision-rat", level: 26, x: 2500, y: 2100 },
    ] },
    { id: "s29", key: "camp-coal-pot", level: 29, x: 4950, y: 1680, members: [
      { id: "l38", key: "camp-coal-pot", level: 29, x: 4980, y: 1740 },
      { id: "l39", key: "camp-coal-pot", level: 29, x: 4920, y: 1620 },
    ] },
    { id: "s30", key: "camp-coal-pot", level: 29, x: 5010, y: 2020, members: [
      { id: "l40", key: "camp-coal-pot", level: 29, x: 5080, y: 2020 },
      { id: "l41", key: "camp-coal-pot", level: 29, x: 4940, y: 2020 },
    ] },
    { id: "s31", key: "camp-gale-wheel", level: 30, x: 5340, y: 2130, members: [
      { id: "l42", key: "camp-gale-wheel", level: 30, x: 5340, y: 2200 },
      { id: "l43", key: "camp-gale-wheel", level: 30, x: 5340, y: 2060 },
    ] },
    { id: "s32", key: "camp-provision-rat", level: 26, x: 560, y: 2660, members: [
      { id: "l44", key: "camp-provision-rat", level: 26, x: 560, y: 2660 },
    ] },
    { id: "s33", key: "camp-pollen-maw", level: 28, x: 2640, y: 2380, members: [
      { id: "l45", key: "camp-pollen-maw", level: 28, x: 2640, y: 2380 },
    ] },
    { id: "s34", key: "camp-coal-pot", level: 29, x: 4440, y: 2360, members: [
      { id: "l46", key: "camp-coal-pot", level: 29, x: 4440, y: 2360 },
    ] },
    { id: "s35", key: "camp-coal-pot", level: 29, x: 4840, y: 2160, members: [
      { id: "l47", key: "camp-coal-pot", level: 29, x: 4840, y: 2160 },
    ] },
    { id: "s36", key: "camp-gale-wheel", level: 30, x: 5360, y: 2620, members: [
      { id: "l48", key: "camp-gale-wheel", level: 30, x: 5300, y: 2600 },
      { id: "l49", key: "camp-gale-wheel", level: 30, x: 5420, y: 2640 },
    ] },
    { id: "s37", key: "camp-gale-wheel", level: 30, x: 5660, y: 2180, members: [
      { id: "l50", key: "camp-gale-wheel", level: 30, x: 5660, y: 2180 },
    ] },
    { id: "s38", key: "camp-red-bluff-bison", level: 32, x: 6520, y: 2440, members: [
      { id: "l51", key: "camp-red-bluff-bison", level: 32, x: 6520, y: 2440 },
    ] },
    { id: "s39", key: "camp-pollen-maw", level: 28, x: 1760, y: 3260, members: [
      { id: "l52", key: "camp-pollen-maw", level: 28, x: 1760, y: 3260 },
    ] },
    { id: "s40", key: "camp-pollen-maw", level: 27, x: 2020, y: 3320, members: [
      { id: "l53", key: "camp-pollen-maw", level: 27, x: 2020, y: 3320 },
    ] },
    { id: "s41", key: "camp-pollen-maw", level: 28, x: 2050, y: 3020, members: [
      { id: "l54", key: "camp-pollen-maw", level: 28, x: 2120, y: 3020 },
      { id: "l55", key: "camp-pollen-maw", level: 28, x: 1980, y: 3020 },
    ] },
    { id: "s42", key: "camp-red-bluff-bison", level: 31, x: 5510, y: 3000, members: [
      { id: "l56", key: "camp-red-bluff-bison", level: 31, x: 5580, y: 3000 },
      { id: "l57", key: "camp-red-bluff-bison", level: 31, x: 5440, y: 3000 },
    ] },
    { id: "s43", key: "camp-red-bluff-bison", level: 32, x: 5880, y: 3160, members: [
      { id: "l58", key: "camp-red-bluff-bison", level: 32, x: 5880, y: 3160 },
    ] },
    { id: "s44", key: "camp-red-bluff-bison", level: 32, x: 5960, y: 3480, members: [
      { id: "l59", key: "camp-red-bluff-bison", level: 32, x: 5960, y: 3480 },
    ] },
    { id: "s45", key: "camp-pollen-maw", level: 28, x: 2700, y: 4000, members: [
      { id: "l60", key: "camp-pollen-maw", level: 28, x: 2700, y: 4000 },
    ] },
    { id: "s46", key: "camp-pollen-maw", level: 28, x: 3270, y: 4000, members: [
      { id: "l61", key: "camp-pollen-maw", level: 28, x: 3340, y: 4000 },
      { id: "l62", key: "camp-pollen-maw", level: 28, x: 3200, y: 4000 },
    ] },
    { id: "s47", key: "camp-red-bluff-bison", level: 31, x: 5140, y: 3960, members: [
      { id: "l63", key: "camp-red-bluff-bison", level: 31, x: 5140, y: 3960 },
    ] },
    { id: "s48", key: "camp-red-bluff-bison", level: 32, x: 5620, y: 4000, members: [
      { id: "l64", key: "camp-red-bluff-bison", level: 32, x: 5620, y: 4000 },
    ] },
    { id: "s49", key: "camp-red-bluff-bison", level: 32, x: 5820, y: 3760, members: [
      { id: "l65", key: "camp-red-bluff-bison", level: 32, x: 5820, y: 3760 },
    ] },
  ],
  // forest-stairs-01: 29 ตัว (เดี่ยว 15 · คู่ 7) · รวมกับฝูง 116 = 145
  "forest-stairs-01": [
    { id: "s1", key: "stairs-wavefin-viper", level: 17, x: 1740, y: 630, members: [
      { id: "l1", key: "stairs-wavefin-viper", level: 17, x: 1680, y: 600 },
      { id: "l2", key: "stairs-wavefin-viper", level: 17, x: 1800, y: 660 },
    ] },
    { id: "s2", key: "stairs-wavefin-viper", level: 17, x: 1860, y: 400, members: [
      { id: "l3", key: "stairs-wavefin-viper", level: 17, x: 1860, y: 400 },
    ] },
    { id: "s3", key: "stairs-hidden-pear", level: 16, x: 2760, y: 680, members: [
      { id: "l4", key: "stairs-hidden-pear", level: 16, x: 2760, y: 680 },
    ] },
    { id: "s4", key: "stairs-ringtail-civet", level: 16, x: 3800, y: 400, members: [
      { id: "l5", key: "stairs-ringtail-civet", level: 16, x: 3800, y: 400 },
    ] },
    { id: "s5", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 400, members: [
      { id: "l6", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 400 },
    ] },
    { id: "s6", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 660, members: [
      { id: "l7", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 660 },
    ] },
    { id: "s7", key: "stairs-wavefin-viper", level: 17, x: 1880, y: 780, members: [
      { id: "l8", key: "stairs-wavefin-viper", level: 17, x: 1880, y: 780 },
    ] },
    { id: "s8", key: "stairs-ember-squirrel", level: 19, x: 1920, y: 1400, members: [
      { id: "l9", key: "stairs-ember-squirrel", level: 19, x: 1920, y: 1400 },
    ] },
    { id: "s9", key: "stairs-hidden-pear", level: 17, x: 3750, y: 840, members: [
      { id: "l10", key: "stairs-hidden-pear", level: 17, x: 3680, y: 840 },
      { id: "l11", key: "stairs-hidden-pear", level: 17, x: 3820, y: 840 },
    ] },
    { id: "s10", key: "stairs-hidden-pear", level: 16, x: 3890, y: 1260, members: [
      { id: "l12", key: "stairs-hidden-pear", level: 16, x: 3960, y: 1260 },
      { id: "l13", key: "stairs-hidden-pear", level: 16, x: 3820, y: 1260 },
    ] },
    { id: "s11", key: "stairs-hidden-pear", level: 18, x: 4590, y: 1190, members: [
      { id: "l14", key: "stairs-hidden-pear", level: 18, x: 4540, y: 1200 },
      { id: "l15", key: "stairs-hidden-pear", level: 18, x: 4640, y: 1180 },
    ] },
    { id: "s12", key: "stairs-hidden-pear", level: 17, x: 4960, y: 1380, members: [
      { id: "l16", key: "stairs-hidden-pear", level: 17, x: 4960, y: 1380 },
    ] },
    { id: "s13", key: "stairs-ringtail-civet", level: 17, x: 5180, y: 1160, members: [
      { id: "l17", key: "stairs-ringtail-civet", level: 17, x: 5180, y: 1160 },
    ] },
    { id: "s14", key: "stairs-ember-squirrel", level: 20, x: 1290, y: 1760, members: [
      { id: "l18", key: "stairs-ember-squirrel", level: 20, x: 1360, y: 1760 },
      { id: "l19", key: "stairs-ember-squirrel", level: 20, x: 1220, y: 1760 },
    ] },
    { id: "s15", key: "stairs-ember-squirrel", level: 20, x: 1360, y: 2110, members: [
      { id: "l20", key: "stairs-ember-squirrel", level: 20, x: 1360, y: 2180 },
      { id: "l21", key: "stairs-ember-squirrel", level: 20, x: 1360, y: 2040 },
    ] },
    { id: "s16", key: "stairs-wavefin-viper", level: 17, x: 1590, y: 1580, members: [
      { id: "l22", key: "stairs-wavefin-viper", level: 17, x: 1640, y: 1580 },
      { id: "l23", key: "stairs-wavefin-viper", level: 17, x: 1540, y: 1580 },
    ] },
    { id: "s17", key: "stairs-ember-squirrel", level: 19, x: 2300, y: 1720, members: [
      { id: "l24", key: "stairs-ember-squirrel", level: 19, x: 2300, y: 1720 },
    ] },
    { id: "s18", key: "stairs-hidden-pear", level: 16, x: 3620, y: 1640, members: [
      { id: "l25", key: "stairs-hidden-pear", level: 16, x: 3620, y: 1640 },
    ] },
    { id: "s19", key: "stairs-ringtail-civet", level: 17, x: 4280, y: 1460, members: [
      { id: "l26", key: "stairs-ringtail-civet", level: 17, x: 4280, y: 1460 },
    ] },
    { id: "s20", key: "stairs-ringtail-civet", level: 17, x: 4660, y: 1500, members: [
      { id: "l27", key: "stairs-ringtail-civet", level: 17, x: 4660, y: 1500 },
    ] },
    { id: "s21", key: "stairs-sunhorn-ram", level: 21, x: 1000, y: 2460, members: [
      { id: "l28", key: "stairs-sunhorn-ram", level: 21, x: 1000, y: 2460 },
    ] },
    { id: "s22", key: "stairs-gale-hawk", level: 18, x: 3100, y: 2280, members: [
      { id: "l29", key: "stairs-gale-hawk", level: 18, x: 3100, y: 2280 },
    ] },
  ],
  // hollowwood-01: 102 ตัว (เดี่ยว 56 · คู่ 23) · รวมกับฝูง 119 = 221
  "hollowwood-01": [
    { id: "s1", key: "bank-finskip", level: 13, x: 2260, y: 520, members: [
      { id: "l1", key: "bank-finskip", level: 13, x: 2260, y: 520 },
    ] },
    { id: "s2", key: "bank-finskip", level: 13, x: 3380, y: 520, members: [
      { id: "l2", key: "bank-finskip", level: 13, x: 3380, y: 520 },
    ] },
    { id: "s3", key: "longwing-hornet", level: 12, x: 3900, y: 520, members: [
      { id: "l3", key: "longwing-hornet", level: 12, x: 3900, y: 520 },
    ] },
    { id: "s4", key: "longwing-hornet", level: 12, x: 4580, y: 550, members: [
      { id: "l4", key: "longwing-hornet", level: 12, x: 4640, y: 520 },
      { id: "l5", key: "longwing-hornet", level: 12, x: 4520, y: 580 },
    ] },
    { id: "s5", key: "longwing-hornet", level: 12, x: 5680, y: 620, members: [
      { id: "l6", key: "longwing-hornet", level: 12, x: 5680, y: 620 },
    ] },
    { id: "s6", key: "thorn-chestnut", level: 11, x: 6140, y: 560, members: [
      { id: "l7", key: "thorn-chestnut", level: 11, x: 6140, y: 560 },
    ] },
    { id: "s7", key: "thorn-chestnut", level: 11, x: 6580, y: 520, members: [
      { id: "l8", key: "thorn-chestnut", level: 11, x: 6580, y: 520 },
    ] },
    { id: "s8", key: "bank-finskip", level: 14, x: 460, y: 1420, members: [
      { id: "l9", key: "bank-finskip", level: 14, x: 460, y: 1420 },
    ] },
    { id: "s9", key: "bank-finskip", level: 14, x: 500, y: 1120, members: [
      { id: "l10", key: "bank-finskip", level: 14, x: 500, y: 1120 },
    ] },
    { id: "s10", key: "bank-finskip", level: 14, x: 860, y: 1280, members: [
      { id: "l11", key: "bank-finskip", level: 14, x: 860, y: 1280 },
    ] },
    { id: "s11", key: "bank-finskip", level: 14, x: 1250, y: 1200, members: [
      { id: "l12", key: "bank-finskip", level: 14, x: 1220, y: 1260 },
      { id: "l13", key: "bank-finskip", level: 14, x: 1280, y: 1140 },
    ] },
    { id: "s12", key: "bank-finskip", level: 12, x: 2260, y: 1020, members: [
      { id: "l14", key: "bank-finskip", level: 12, x: 2260, y: 1020 },
    ] },
    { id: "s13", key: "bank-finskip", level: 13, x: 2480, y: 740, members: [
      { id: "l15", key: "bank-finskip", level: 13, x: 2520, y: 780 },
      { id: "l16", key: "bank-finskip", level: 13, x: 2440, y: 700 },
    ] },
    { id: "s14", key: "log-grub", level: 14, x: 2680, y: 1140, members: [
      { id: "l17", key: "log-grub", level: 14, x: 2680, y: 1140 },
    ] },
    { id: "s15", key: "bank-finskip", level: 13, x: 3540, y: 900, members: [
      { id: "l18", key: "bank-finskip", level: 13, x: 3540, y: 900 },
    ] },
    { id: "s16", key: "log-grub", level: 14, x: 3760, y: 1200, members: [
      { id: "l19", key: "log-grub", level: 14, x: 3760, y: 1200 },
    ] },
    { id: "s17", key: "longwing-hornet", level: 12, x: 4150, y: 1280, members: [
      { id: "l20", key: "longwing-hornet", level: 12, x: 4180, y: 1340 },
      { id: "l21", key: "longwing-hornet", level: 12, x: 4120, y: 1220 },
    ] },
    { id: "s18", key: "longwing-hornet", level: 12, x: 4230, y: 760, members: [
      { id: "l22", key: "longwing-hornet", level: 12, x: 4200, y: 820 },
      { id: "l23", key: "longwing-hornet", level: 12, x: 4260, y: 700 },
    ] },
    { id: "s19", key: "longwing-hornet", level: 12, x: 4420, y: 890, members: [
      { id: "l24", key: "longwing-hornet", level: 12, x: 4420, y: 960 },
      { id: "l25", key: "longwing-hornet", level: 12, x: 4420, y: 820 },
    ] },
    { id: "s20", key: "longwing-hornet", level: 12, x: 4480, y: 1220, members: [
      { id: "l26", key: "longwing-hornet", level: 12, x: 4480, y: 1220 },
    ] },
    { id: "s21", key: "longwing-hornet", level: 13, x: 4680, y: 980, members: [
      { id: "l27", key: "longwing-hornet", level: 13, x: 4680, y: 980 },
    ] },
    { id: "s22", key: "longwing-hornet", level: 12, x: 4810, y: 780, members: [
      { id: "l28", key: "longwing-hornet", level: 12, x: 4860, y: 740 },
      { id: "l29", key: "longwing-hornet", level: 12, x: 4760, y: 820 },
    ] },
    { id: "s23", key: "longwing-hornet", level: 12, x: 6020, y: 900, members: [
      { id: "l30", key: "longwing-hornet", level: 12, x: 6020, y: 900 },
    ] },
    { id: "s24", key: "thorn-chestnut", level: 11, x: 6220, y: 1180, members: [
      { id: "l31", key: "thorn-chestnut", level: 11, x: 6220, y: 1180 },
    ] },
    { id: "s25", key: "thorn-chestnut", level: 11, x: 6340, y: 1350, members: [
      { id: "l32", key: "thorn-chestnut", level: 11, x: 6340, y: 1420 },
      { id: "l33", key: "thorn-chestnut", level: 11, x: 6340, y: 1280 },
    ] },
    { id: "s26", key: "longwing-hornet", level: 11, x: 6450, y: 820, members: [
      { id: "l34", key: "longwing-hornet", level: 11, x: 6520, y: 820 },
      { id: "l35", key: "longwing-hornet", level: 11, x: 6380, y: 820 },
    ] },
    { id: "s27", key: "thorn-chestnut", level: 11, x: 6520, y: 1140, members: [
      { id: "l36", key: "thorn-chestnut", level: 11, x: 6520, y: 1140 },
    ] },
    { id: "s28", key: "bank-finskip", level: 14, x: 700, y: 1650, members: [
      { id: "l37", key: "bank-finskip", level: 14, x: 700, y: 1580 },
      { id: "l38", key: "bank-finskip", level: 14, x: 700, y: 1720 },
    ] },
    { id: "s29", key: "bank-finskip", level: 14, x: 960, y: 1640, members: [
      { id: "l39", key: "bank-finskip", level: 14, x: 960, y: 1640 },
    ] },
    { id: "s30", key: "bank-finskip", level: 14, x: 1180, y: 1860, members: [
      { id: "l40", key: "bank-finskip", level: 14, x: 1180, y: 1860 },
    ] },
    { id: "s31", key: "log-grub", level: 15, x: 1280, y: 2120, members: [
      { id: "l41", key: "log-grub", level: 15, x: 1280, y: 2120 },
    ] },
    { id: "s32", key: "log-grub", level: 14, x: 3500, y: 1900, members: [
      { id: "l42", key: "log-grub", level: 14, x: 3500, y: 1900 },
    ] },
    { id: "s33", key: "log-grub", level: 14, x: 3880, y: 1580, members: [
      { id: "l43", key: "log-grub", level: 14, x: 3880, y: 1580 },
    ] },
    { id: "s34", key: "slate-pangolin", level: 15, x: 4180, y: 1860, members: [
      { id: "l44", key: "slate-pangolin", level: 15, x: 4180, y: 1860 },
    ] },
    { id: "s35", key: "longwing-hornet", level: 12, x: 4520, y: 1900, members: [
      { id: "l45", key: "longwing-hornet", level: 12, x: 4520, y: 1900 },
    ] },
    { id: "s36", key: "longwing-hornet", level: 12, x: 4550, y: 1540, members: [
      { id: "l46", key: "longwing-hornet", level: 12, x: 4620, y: 1540 },
      { id: "l47", key: "longwing-hornet", level: 12, x: 4480, y: 1540 },
    ] },
    { id: "s37", key: "longwing-hornet", level: 12, x: 5640, y: 2050, members: [
      { id: "l48", key: "longwing-hornet", level: 12, x: 5600, y: 2100 },
      { id: "l49", key: "longwing-hornet", level: 12, x: 5680, y: 2000 },
    ] },
    { id: "s38", key: "thorn-chestnut", level: 12, x: 6040, y: 2060, members: [
      { id: "l50", key: "thorn-chestnut", level: 12, x: 6040, y: 2060 },
    ] },
    { id: "s39", key: "thorn-chestnut", level: 12, x: 6090, y: 1620, members: [
      { id: "l51", key: "thorn-chestnut", level: 12, x: 6020, y: 1620 },
      { id: "l52", key: "thorn-chestnut", level: 12, x: 6160, y: 1620 },
    ] },
    { id: "s40", key: "thorn-chestnut", level: 12, x: 6300, y: 1800, members: [
      { id: "l53", key: "thorn-chestnut", level: 12, x: 6300, y: 1800 },
    ] },
    { id: "s41", key: "thorn-chestnut", level: 11, x: 6440, y: 2020, members: [
      { id: "l54", key: "thorn-chestnut", level: 11, x: 6440, y: 2020 },
    ] },
    { id: "s42", key: "thorn-chestnut", level: 11, x: 6600, y: 1500, members: [
      { id: "l55", key: "thorn-chestnut", level: 11, x: 6600, y: 1500 },
    ] },
    { id: "s43", key: "thorn-chestnut", level: 11, x: 6700, y: 2040, members: [
      { id: "l56", key: "thorn-chestnut", level: 11, x: 6700, y: 2040 },
    ] },
    { id: "s44", key: "maple-fang", level: 17, x: 460, y: 2640, members: [
      { id: "l57", key: "maple-fang", level: 17, x: 460, y: 2640 },
    ] },
    { id: "s45", key: "maple-fang", level: 17, x: 660, y: 2460, members: [
      { id: "l58", key: "maple-fang", level: 17, x: 660, y: 2460 },
    ] },
    { id: "s46", key: "maple-fang", level: 17, x: 930, y: 2860, members: [
      { id: "l59", key: "maple-fang", level: 17, x: 860, y: 2860 },
      { id: "l60", key: "maple-fang", level: 17, x: 1000, y: 2860 },
    ] },
    { id: "s47", key: "maple-fang", level: 17, x: 940, y: 2460, members: [
      { id: "l61", key: "maple-fang", level: 17, x: 940, y: 2460 },
    ] },
    { id: "s48", key: "maple-fang", level: 17, x: 1140, y: 2640, members: [
      { id: "l62", key: "maple-fang", level: 17, x: 1140, y: 2640 },
    ] },
    { id: "s49", key: "log-grub", level: 15, x: 1510, y: 2220, members: [
      { id: "l63", key: "log-grub", level: 15, x: 1580, y: 2220 },
      { id: "l64", key: "log-grub", level: 15, x: 1440, y: 2220 },
    ] },
    { id: "s50", key: "log-grub", level: 15, x: 1580, y: 2500, members: [
      { id: "l65", key: "log-grub", level: 15, x: 1580, y: 2500 },
    ] },
    { id: "s51", key: "log-grub", level: 14, x: 2520, y: 2170, members: [
      { id: "l66", key: "log-grub", level: 14, x: 2520, y: 2100 },
      { id: "l67", key: "log-grub", level: 14, x: 2520, y: 2240 },
    ] },
    { id: "s52", key: "log-grub", level: 14, x: 2730, y: 2500, members: [
      { id: "l68", key: "log-grub", level: 14, x: 2780, y: 2460 },
      { id: "l69", key: "log-grub", level: 14, x: 2680, y: 2540 },
    ] },
    { id: "s53", key: "log-grub", level: 14, x: 2860, y: 2870, members: [
      { id: "l70", key: "log-grub", level: 14, x: 2860, y: 2800 },
      { id: "l71", key: "log-grub", level: 14, x: 2860, y: 2940 },
    ] },
    { id: "s54", key: "log-grub", level: 13, x: 3060, y: 2540, members: [
      { id: "l72", key: "log-grub", level: 13, x: 3060, y: 2540 },
    ] },
    { id: "s55", key: "slate-pangolin", level: 15, x: 3280, y: 2780, members: [
      { id: "l73", key: "slate-pangolin", level: 15, x: 3280, y: 2780 },
    ] },
    { id: "s56", key: "log-grub", level: 14, x: 3320, y: 2370, members: [
      { id: "l74", key: "log-grub", level: 14, x: 3320, y: 2440 },
      { id: "l75", key: "log-grub", level: 14, x: 3320, y: 2300 },
    ] },
    { id: "s57", key: "slate-pangolin", level: 15, x: 4820, y: 2360, members: [
      { id: "l76", key: "slate-pangolin", level: 15, x: 4820, y: 2360 },
    ] },
    { id: "s58", key: "slate-pangolin", level: 15, x: 5280, y: 2480, members: [
      { id: "l77", key: "slate-pangolin", level: 15, x: 5280, y: 2480 },
    ] },
    { id: "s59", key: "slate-pangolin", level: 15, x: 5500, y: 2800, members: [
      { id: "l78", key: "slate-pangolin", level: 15, x: 5500, y: 2800 },
    ] },
    { id: "s60", key: "thorn-chestnut", level: 10, x: 7220, y: 2600, members: [
      { id: "l79", key: "thorn-chestnut", level: 10, x: 7240, y: 2540 },
      { id: "l80", key: "thorn-chestnut", level: 10, x: 7200, y: 2660 },
    ] },
    { id: "s61", key: "maple-fang", level: 17, x: 460, y: 3440, members: [
      { id: "l81", key: "maple-fang", level: 17, x: 460, y: 3440 },
    ] },
    { id: "s62", key: "maple-fang", level: 17, x: 480, y: 2920, members: [
      { id: "l82", key: "maple-fang", level: 17, x: 480, y: 2920 },
    ] },
    { id: "s63", key: "maple-fang", level: 17, x: 820, y: 3200, members: [
      { id: "l83", key: "maple-fang", level: 17, x: 820, y: 3200 },
    ] },
    { id: "s64", key: "maple-fang", level: 17, x: 1150, y: 3500, members: [
      { id: "l84", key: "maple-fang", level: 17, x: 1220, y: 3500 },
      { id: "l85", key: "maple-fang", level: 17, x: 1080, y: 3500 },
    ] },
    { id: "s65", key: "maple-fang", level: 16, x: 1620, y: 3540, members: [
      { id: "l86", key: "maple-fang", level: 16, x: 1620, y: 3540 },
    ] },
    { id: "s66", key: "slate-pangolin", level: 16, x: 2620, y: 3160, members: [
      { id: "l87", key: "slate-pangolin", level: 16, x: 2620, y: 3160 },
    ] },
    { id: "s67", key: "slate-pangolin", level: 15, x: 2880, y: 3360, members: [
      { id: "l88", key: "slate-pangolin", level: 15, x: 2880, y: 3360 },
    ] },
    { id: "s68", key: "slate-pangolin", level: 15, x: 3060, y: 3040, members: [
      { id: "l89", key: "slate-pangolin", level: 15, x: 3060, y: 3040 },
    ] },
    { id: "s69", key: "slate-pangolin", level: 15, x: 3200, y: 3420, members: [
      { id: "l90", key: "slate-pangolin", level: 15, x: 3200, y: 3420 },
    ] },
    { id: "s70", key: "slate-pangolin", level: 16, x: 3300, y: 3160, members: [
      { id: "l91", key: "slate-pangolin", level: 16, x: 3300, y: 3160 },
    ] },
    { id: "s71", key: "maple-fang", level: 17, x: 500, y: 3880, members: [
      { id: "l92", key: "maple-fang", level: 17, x: 500, y: 3880 },
    ] },
    { id: "s72", key: "maple-fang", level: 17, x: 600, y: 3610, members: [
      { id: "l93", key: "maple-fang", level: 17, x: 660, y: 3640 },
      { id: "l94", key: "maple-fang", level: 17, x: 540, y: 3580 },
    ] },
    { id: "s73", key: "maple-fang", level: 17, x: 920, y: 3740, members: [
      { id: "l95", key: "maple-fang", level: 17, x: 920, y: 3740 },
    ] },
    { id: "s74", key: "maple-fang", level: 16, x: 1360, y: 3880, members: [
      { id: "l96", key: "maple-fang", level: 16, x: 1360, y: 3880 },
    ] },
    { id: "s75", key: "maple-fang", level: 16, x: 1660, y: 3820, members: [
      { id: "l97", key: "maple-fang", level: 16, x: 1660, y: 3820 },
    ] },
    { id: "s76", key: "maple-fang", level: 16, x: 2040, y: 3880, members: [
      { id: "l98", key: "maple-fang", level: 16, x: 2040, y: 3880 },
    ] },
    { id: "s77", key: "maple-fang", level: 16, x: 2280, y: 3610, members: [
      { id: "l99", key: "maple-fang", level: 16, x: 2340, y: 3580 },
      { id: "l100", key: "maple-fang", level: 16, x: 2220, y: 3640 },
    ] },
    { id: "s78", key: "thorn-chestnut", level: 10, x: 6600, y: 3720, members: [
      { id: "l101", key: "thorn-chestnut", level: 10, x: 6600, y: 3720 },
    ] },
    { id: "s79", key: "thorn-chestnut", level: 10, x: 7220, y: 3780, members: [
      { id: "l102", key: "thorn-chestnut", level: 10, x: 7220, y: 3780 },
    ] },
  ],
  // watchtower-01: 17 ตัว (เดี่ยว 9 · คู่ 4) · รวมกับฝูง 61 = 78
  "watchtower-01": [
    { id: "s1", key: "tower-pennant-bat", level: 23, x: 4160, y: 590, members: [
      { id: "l1", key: "tower-pennant-bat", level: 23, x: 4230, y: 590 },
      { id: "l2", key: "tower-pennant-bat", level: 23, x: 4090, y: 590 },
    ] },
    { id: "s2", key: "tower-blossom-mantis", level: 22, x: 2250, y: 1150, members: [
      { id: "l3", key: "tower-blossom-mantis", level: 22, x: 2250, y: 1150 },
    ] },
    { id: "s3", key: "tower-blossom-mantis", level: 22, x: 2720, y: 1370, members: [
      { id: "l4", key: "tower-blossom-mantis", level: 22, x: 2650, y: 1370 },
      { id: "l5", key: "tower-blossom-mantis", level: 22, x: 2790, y: 1370 },
    ] },
    { id: "s4", key: "tower-sheaf-reaper", level: 25, x: 3510, y: 1350, members: [
      { id: "l6", key: "tower-sheaf-reaper", level: 25, x: 3510, y: 1350 },
    ] },
    { id: "s5", key: "tower-pennant-bat", level: 22, x: 3910, y: 1210, members: [
      { id: "l7", key: "tower-pennant-bat", level: 22, x: 3910, y: 1210 },
    ] },
    { id: "s6", key: "tower-roof-mole", level: 25, x: 1570, y: 1750, members: [
      { id: "l8", key: "tower-roof-mole", level: 25, x: 1570, y: 1750 },
    ] },
    { id: "s7", key: "tower-roof-mole", level: 24, x: 2030, y: 1910, members: [
      { id: "l9", key: "tower-roof-mole", level: 24, x: 2030, y: 1910 },
    ] },
    { id: "s8", key: "tower-roof-mole", level: 24, x: 2270, y: 1790, members: [
      { id: "l10", key: "tower-roof-mole", level: 24, x: 2270, y: 1790 },
    ] },
    { id: "s9", key: "tower-blossom-mantis", level: 22, x: 2460, y: 1490, members: [
      { id: "l11", key: "tower-blossom-mantis", level: 22, x: 2390, y: 1490 },
      { id: "l12", key: "tower-blossom-mantis", level: 22, x: 2530, y: 1490 },
    ] },
    { id: "s10", key: "tower-sheaf-reaper", level: 25, x: 2750, y: 1850, members: [
      { id: "l13", key: "tower-sheaf-reaper", level: 25, x: 2750, y: 1850 },
    ] },
    { id: "s11", key: "tower-sheaf-reaper", level: 25, x: 3110, y: 1490, members: [
      { id: "l14", key: "tower-sheaf-reaper", level: 25, x: 3110, y: 1490 },
    ] },
    { id: "s12", key: "tower-sheaf-reaper", level: 25, x: 3170, y: 1810, members: [
      { id: "l15", key: "tower-sheaf-reaper", level: 25, x: 3170, y: 1810 },
    ] },
    { id: "s13", key: "tower-hearth-boar", level: 26, x: 1910, y: 2220, members: [
      { id: "l16", key: "tower-hearth-boar", level: 26, x: 1910, y: 2290 },
      { id: "l17", key: "tower-hearth-boar", level: 26, x: 1910, y: 2150 },
    ] },
  ],
  // windmill-bluff-01: 12 ตัว (เดี่ยว 10 · คู่ 1) · รวมกับฝูง 88 = 100
  "windmill-bluff-01": [
    { id: "s1", key: "mill-dew-lynx", level: 35, x: 3630, y: 1030, members: [
      { id: "l1", key: "mill-dew-lynx", level: 35, x: 3630, y: 1030 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 34, x: 3670, y: 1290, members: [
      { id: "l2", key: "mill-wind-kite", level: 34, x: 3670, y: 1290 },
    ] },
    { id: "s3", key: "mill-flour-mimic", level: 32, x: 1530, y: 1590, members: [
      { id: "l3", key: "mill-flour-mimic", level: 32, x: 1530, y: 1590 },
    ] },
    { id: "s4", key: "mill-mill-fist", level: 35, x: 3210, y: 1630, members: [
      { id: "l4", key: "mill-mill-fist", level: 35, x: 3210, y: 1630 },
    ] },
    { id: "s5", key: "mill-mill-fist", level: 36, x: 3350, y: 2010, members: [
      { id: "l5", key: "mill-mill-fist", level: 36, x: 3350, y: 2010 },
    ] },
    { id: "s6", key: "mill-mill-fist", level: 36, x: 3510, y: 1610, members: [
      { id: "l6", key: "mill-mill-fist", level: 36, x: 3510, y: 1610 },
    ] },
    { id: "s7", key: "mill-mill-fist", level: 37, x: 3730, y: 1770, members: [
      { id: "l7", key: "mill-mill-fist", level: 37, x: 3730, y: 1770 },
    ] },
    { id: "s8", key: "mill-wind-kite", level: 34, x: 3890, y: 1450, members: [
      { id: "l8", key: "mill-wind-kite", level: 34, x: 3890, y: 1450 },
    ] },
    { id: "s9", key: "mill-flour-mimic", level: 32, x: 1870, y: 2450, members: [
      { id: "l9", key: "mill-flour-mimic", level: 32, x: 1870, y: 2450 },
    ] },
    { id: "s10", key: "mill-samara-scorpion", level: 33, x: 2170, y: 2350, members: [
      { id: "l10", key: "mill-samara-scorpion", level: 33, x: 2170, y: 2350 },
    ] },
    { id: "s11", key: "mill-shale-gecko", level: 32, x: 3360, y: 2450, members: [
      { id: "l11", key: "mill-shale-gecko", level: 32, x: 3290, y: 2450 },
      { id: "l12", key: "mill-shale-gecko", level: 32, x: 3430, y: 2450 },
    ] },
  ],
  // crystal-cavern-01: 23 ตัว (เดี่ยว 13 · คู่ 5) · รวมกับฝูง 103 = 126
  "crystal-cavern-01": [
    { id: "s1", key: "acorn-beetle", level: 9, x: 2680, y: 540, members: [
      { id: "l1", key: "acorn-beetle", level: 9, x: 2680, y: 540 },
    ] },
    { id: "s2", key: "rookie-goblin", level: 9, x: 2980, y: 400, members: [
      { id: "l2", key: "rookie-goblin", level: 9, x: 2980, y: 400 },
    ] },
    { id: "s3", key: "rookie-goblin", level: 9, x: 3190, y: 460, members: [
      { id: "l3", key: "rookie-goblin", level: 9, x: 3260, y: 460 },
      { id: "l4", key: "rookie-goblin", level: 9, x: 3120, y: 460 },
    ] },
    { id: "s4", key: "acorn-beetle", level: 8, x: 1180, y: 780, members: [
      { id: "l5", key: "acorn-beetle", level: 8, x: 1180, y: 780 },
    ] },
    { id: "s5", key: "acorn-beetle", level: 8, x: 1500, y: 1040, members: [
      { id: "l6", key: "acorn-beetle", level: 8, x: 1500, y: 1040 },
    ] },
    { id: "s6", key: "acorn-beetle", level: 9, x: 2360, y: 980, members: [
      { id: "l7", key: "acorn-beetle", level: 9, x: 2360, y: 980 },
    ] },
    { id: "s7", key: "rookie-goblin", level: 9, x: 3840, y: 1060, members: [
      { id: "l8", key: "rookie-goblin", level: 9, x: 3840, y: 1060 },
    ] },
    { id: "s8", key: "rookie-goblin", level: 10, x: 4200, y: 980, members: [
      { id: "l9", key: "rookie-goblin", level: 10, x: 4200, y: 980 },
    ] },
    { id: "s9", key: "rookie-goblin", level: 10, x: 4520, y: 1140, members: [
      { id: "l10", key: "rookie-goblin", level: 10, x: 4520, y: 1140 },
    ] },
    { id: "s10", key: "rookie-goblin", level: 10, x: 4700, y: 910, members: [
      { id: "l11", key: "rookie-goblin", level: 10, x: 4700, y: 840 },
      { id: "l12", key: "rookie-goblin", level: 10, x: 4700, y: 980 },
    ] },
    { id: "s11", key: "pebble-crab", level: 8, x: 1170, y: 1920, members: [
      { id: "l13", key: "pebble-crab", level: 8, x: 1100, y: 1920 },
      { id: "l14", key: "pebble-crab", level: 8, x: 1240, y: 1920 },
    ] },
    { id: "s12", key: "pebble-crab", level: 8, x: 1640, y: 2080, members: [
      { id: "l15", key: "pebble-crab", level: 8, x: 1640, y: 2080 },
    ] },
    { id: "s13", key: "pebble-crab", level: 8, x: 2080, y: 2020, members: [
      { id: "l16", key: "pebble-crab", level: 8, x: 2080, y: 2020 },
    ] },
    { id: "s14", key: "thorn-chestnut", level: 10, x: 4200, y: 2080, members: [
      { id: "l17", key: "thorn-chestnut", level: 10, x: 4200, y: 2080 },
    ] },
    { id: "s15", key: "thorn-chestnut", level: 10, x: 4560, y: 1490, members: [
      { id: "l18", key: "thorn-chestnut", level: 10, x: 4560, y: 1560 },
      { id: "l19", key: "thorn-chestnut", level: 10, x: 4560, y: 1420 },
    ] },
    { id: "s16", key: "pebble-crab", level: 8, x: 2440, y: 2440, members: [
      { id: "l20", key: "pebble-crab", level: 8, x: 2440, y: 2440 },
    ] },
    { id: "s17", key: "thorn-chestnut", level: 10, x: 3320, y: 2530, members: [
      { id: "l21", key: "thorn-chestnut", level: 10, x: 3320, y: 2600 },
      { id: "l22", key: "thorn-chestnut", level: 10, x: 3320, y: 2460 },
    ] },
    { id: "s18", key: "thorn-chestnut", level: 10, x: 3560, y: 2300, members: [
      { id: "l23", key: "thorn-chestnut", level: 10, x: 3560, y: 2300 },
    ] },
  ],
  // embercliff-flats-01: 60 ตัว (เดี่ยว 32 · คู่ 14) · รวมกับฝูง 123 = 183
  "embercliff-flats-01": [
    { id: "s1", key: "mill-wind-kite", level: 35, x: 1500, y: 630, members: [
      { id: "l1", key: "mill-wind-kite", level: 35, x: 1500, y: 630 },
    ] },
    { id: "s2", key: "mill-wind-kite", level: 35, x: 1560, y: 330, members: [
      { id: "l2", key: "mill-wind-kite", level: 35, x: 1560, y: 330 },
    ] },
    { id: "s3", key: "camp-coal-pot", level: 30, x: 5570, y: 610, members: [
      { id: "l3", key: "camp-coal-pot", level: 30, x: 5500, y: 610 },
      { id: "l4", key: "camp-coal-pot", level: 30, x: 5640, y: 610 },
    ] },
    { id: "s4", key: "camp-red-bluff-bison", level: 30, x: 5590, y: 330, members: [
      { id: "l5", key: "camp-red-bluff-bison", level: 30, x: 5520, y: 330 },
      { id: "l6", key: "camp-red-bluff-bison", level: 30, x: 5660, y: 330 },
    ] },
    { id: "s5", key: "camp-red-bluff-bison", level: 30, x: 5820, y: 330, members: [
      { id: "l7", key: "camp-red-bluff-bison", level: 30, x: 5820, y: 330 },
    ] },
    { id: "s6", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 630, members: [
      { id: "l8", key: "camp-red-bluff-bison", level: 30, x: 5920, y: 630 },
    ] },
    { id: "s7", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 610, members: [
      { id: "l9", key: "camp-red-bluff-bison", level: 30, x: 6200, y: 610 },
    ] },
    { id: "s8", key: "camp-red-bluff-bison", level: 30, x: 6750, y: 690, members: [
      { id: "l10", key: "camp-red-bluff-bison", level: 30, x: 6680, y: 690 },
      { id: "l11", key: "camp-red-bluff-bison", level: 30, x: 6820, y: 690 },
    ] },
    { id: "s9", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 330, members: [
      { id: "l12", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 330 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 35, x: 1380, y: 1210, members: [
      { id: "l13", key: "mill-wind-kite", level: 35, x: 1380, y: 1210 },
    ] },
    { id: "s11", key: "mill-wind-kite", level: 35, x: 1500, y: 950, members: [
      { id: "l14", key: "mill-wind-kite", level: 35, x: 1500, y: 950 },
    ] },
    { id: "s12", key: "mill-wind-kite", level: 35, x: 2150, y: 1130, members: [
      { id: "l15", key: "mill-wind-kite", level: 35, x: 2220, y: 1130 },
      { id: "l16", key: "mill-wind-kite", level: 35, x: 2080, y: 1130 },
    ] },
    { id: "s13", key: "mill-wind-kite", level: 35, x: 2160, y: 770, members: [
      { id: "l17", key: "mill-wind-kite", level: 35, x: 2160, y: 770 },
    ] },
    { id: "s14", key: "mill-wind-kite", level: 35, x: 2500, y: 1150, members: [
      { id: "l18", key: "mill-wind-kite", level: 35, x: 2500, y: 1150 },
    ] },
    { id: "s15", key: "mill-wind-kite", level: 35, x: 2520, y: 850, members: [
      { id: "l19", key: "mill-wind-kite", level: 35, x: 2520, y: 850 },
    ] },
    { id: "s16", key: "mill-shale-gecko", level: 33, x: 3300, y: 1130, members: [
      { id: "l20", key: "mill-shale-gecko", level: 33, x: 3300, y: 1130 },
    ] },
    { id: "s17", key: "mill-shale-gecko", level: 32, x: 4690, y: 930, members: [
      { id: "l21", key: "mill-shale-gecko", level: 32, x: 4720, y: 990 },
      { id: "l22", key: "mill-shale-gecko", level: 32, x: 4660, y: 870 },
    ] },
    { id: "s18", key: "mill-shale-gecko", level: 32, x: 5130, y: 890, members: [
      { id: "l23", key: "mill-shale-gecko", level: 32, x: 5060, y: 890 },
      { id: "l24", key: "mill-shale-gecko", level: 32, x: 5200, y: 890 },
    ] },
    { id: "s19", key: "camp-coal-pot", level: 30, x: 5340, y: 990, members: [
      { id: "l25", key: "camp-coal-pot", level: 30, x: 5340, y: 990 },
    ] },
    { id: "s20", key: "camp-red-bluff-bison", level: 30, x: 6500, y: 950, members: [
      { id: "l26", key: "camp-red-bluff-bison", level: 30, x: 6500, y: 950 },
    ] },
    { id: "s21", key: "camp-red-bluff-bison", level: 30, x: 6660, y: 1210, members: [
      { id: "l27", key: "camp-red-bluff-bison", level: 30, x: 6660, y: 1210 },
    ] },
    { id: "s22", key: "camp-red-bluff-bison", level: 30, x: 6800, y: 900, members: [
      { id: "l28", key: "camp-red-bluff-bison", level: 30, x: 6800, y: 970 },
      { id: "l29", key: "camp-red-bluff-bison", level: 30, x: 6800, y: 830 },
    ] },
    { id: "s23", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 770, members: [
      { id: "l30", key: "camp-red-bluff-bison", level: 30, x: 7260, y: 770 },
    ] },
    { id: "s24", key: "mill-dew-lynx", level: 35, x: 1000, y: 1790, members: [
      { id: "l31", key: "mill-dew-lynx", level: 35, x: 1000, y: 1790 },
    ] },
    { id: "s25", key: "mill-dew-lynx", level: 35, x: 1360, y: 2040, members: [
      { id: "l32", key: "mill-dew-lynx", level: 35, x: 1420, y: 2070 },
      { id: "l33", key: "mill-dew-lynx", level: 35, x: 1300, y: 2010 },
    ] },
    { id: "s26", key: "camp-coal-pot", level: 30, x: 5460, y: 2090, members: [
      { id: "l34", key: "camp-coal-pot", level: 30, x: 5460, y: 2090 },
    ] },
    { id: "s27", key: "mill-dew-lynx", level: 35, x: 380, y: 2650, members: [
      { id: "l35", key: "mill-dew-lynx", level: 35, x: 380, y: 2650 },
    ] },
    { id: "s28", key: "mill-dew-lynx", level: 35, x: 1080, y: 2210, members: [
      { id: "l36", key: "mill-dew-lynx", level: 35, x: 1080, y: 2210 },
    ] },
    { id: "s29", key: "mill-samara-scorpion", level: 34, x: 2380, y: 2330, members: [
      { id: "l37", key: "mill-samara-scorpion", level: 34, x: 2340, y: 2290 },
      { id: "l38", key: "mill-samara-scorpion", level: 34, x: 2420, y: 2370 },
    ] },
    { id: "s30", key: "mill-samara-scorpion", level: 34, x: 2480, y: 2570, members: [
      { id: "l39", key: "mill-samara-scorpion", level: 34, x: 2480, y: 2570 },
    ] },
    { id: "s31", key: "mill-samara-scorpion", level: 34, x: 2840, y: 2750, members: [
      { id: "l40", key: "mill-samara-scorpion", level: 34, x: 2840, y: 2750 },
    ] },
    { id: "s32", key: "mill-shale-gecko", level: 33, x: 3240, y: 2530, members: [
      { id: "l41", key: "mill-shale-gecko", level: 33, x: 3300, y: 2530 },
      { id: "l42", key: "mill-shale-gecko", level: 33, x: 3180, y: 2530 },
    ] },
    { id: "s33", key: "mill-shale-gecko", level: 32, x: 4280, y: 2790, members: [
      { id: "l43", key: "mill-shale-gecko", level: 32, x: 4280, y: 2790 },
    ] },
    { id: "s34", key: "camp-coal-pot", level: 30, x: 5740, y: 2270, members: [
      { id: "l44", key: "camp-coal-pot", level: 30, x: 5740, y: 2270 },
    ] },
    { id: "s35", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 2290, members: [
      { id: "l45", key: "camp-red-bluff-bison", level: 30, x: 6080, y: 2290 },
    ] },
    { id: "s36", key: "camp-red-bluff-bison", level: 30, x: 6360, y: 2210, members: [
      { id: "l46", key: "camp-red-bluff-bison", level: 30, x: 6360, y: 2210 },
    ] },
    { id: "s37", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 2820, members: [
      { id: "l47", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 2890 },
      { id: "l48", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 2750 },
    ] },
    { id: "s38", key: "mill-samara-scorpion", level: 33, x: 2530, y: 3470, members: [
      { id: "l49", key: "mill-samara-scorpion", level: 33, x: 2500, y: 3430 },
      { id: "l50", key: "mill-samara-scorpion", level: 33, x: 2560, y: 3510 },
    ] },
    { id: "s39", key: "camp-coal-pot", level: 30, x: 4700, y: 2930, members: [
      { id: "l51", key: "camp-coal-pot", level: 30, x: 4700, y: 2930 },
    ] },
    { id: "s40", key: "camp-coal-pot", level: 30, x: 4840, y: 3370, members: [
      { id: "l52", key: "camp-coal-pot", level: 30, x: 4840, y: 3370 },
    ] },
    { id: "s41", key: "camp-coal-pot", level: 30, x: 6470, y: 3290, members: [
      { id: "l53", key: "camp-coal-pot", level: 30, x: 6400, y: 3290 },
      { id: "l54", key: "camp-coal-pot", level: 30, x: 6540, y: 3290 },
    ] },
    { id: "s42", key: "camp-red-bluff-bison", level: 31, x: 6480, y: 3030, members: [
      { id: "l55", key: "camp-red-bluff-bison", level: 31, x: 6480, y: 3030 },
    ] },
    { id: "s43", key: "camp-red-bluff-bison", level: 30, x: 6860, y: 3250, members: [
      { id: "l56", key: "camp-red-bluff-bison", level: 30, x: 6860, y: 3250 },
    ] },
    { id: "s44", key: "camp-red-bluff-bison", level: 30, x: 7280, y: 3310, members: [
      { id: "l57", key: "camp-red-bluff-bison", level: 30, x: 7280, y: 3310 },
    ] },
    { id: "s45", key: "mill-samara-scorpion", level: 33, x: 2830, y: 3770, members: [
      { id: "l58", key: "mill-samara-scorpion", level: 33, x: 2760, y: 3770 },
      { id: "l59", key: "mill-samara-scorpion", level: 33, x: 2900, y: 3770 },
    ] },
    { id: "s46", key: "camp-coal-pot", level: 30, x: 4060, y: 3750, members: [
      { id: "l60", key: "camp-coal-pot", level: 30, x: 4060, y: 3750 },
    ] },
  ],
  // frostglass-basin-01: 97 ตัว (เดี่ยว 57 · คู่ 20) · รวมกับฝูง 128 = 225
  "frostglass-basin-01": [
    { id: "s1", key: "mill-dew-lynx", level: 36, x: 380, y: 640, members: [
      { id: "l1", key: "mill-dew-lynx", level: 36, x: 380, y: 710 },
      { id: "l2", key: "mill-dew-lynx", level: 36, x: 380, y: 570 },
    ] },
    { id: "s2", key: "mill-dew-lynx", level: 36, x: 420, y: 330, members: [
      { id: "l3", key: "mill-dew-lynx", level: 36, x: 420, y: 330 },
    ] },
    { id: "s3", key: "grove-amber-cleft", level: 37, x: 1880, y: 410, members: [
      { id: "l4", key: "grove-amber-cleft", level: 37, x: 1880, y: 410 },
    ] },
    { id: "s4", key: "grove-amber-cleft", level: 37, x: 2140, y: 330, members: [
      { id: "l5", key: "grove-amber-cleft", level: 37, x: 2140, y: 330 },
    ] },
    { id: "s5", key: "grove-amber-cleft", level: 37, x: 2150, y: 590, members: [
      { id: "l6", key: "grove-amber-cleft", level: 37, x: 2220, y: 590 },
      { id: "l7", key: "grove-amber-cleft", level: 37, x: 2080, y: 590 },
    ] },
    { id: "s6", key: "grove-amber-cleft", level: 37, x: 2620, y: 470, members: [
      { id: "l8", key: "grove-amber-cleft", level: 37, x: 2620, y: 470 },
    ] },
    { id: "s7", key: "grove-amber-cleft", level: 37, x: 3230, y: 570, members: [
      { id: "l9", key: "grove-amber-cleft", level: 37, x: 3160, y: 570 },
      { id: "l10", key: "grove-amber-cleft", level: 37, x: 3300, y: 570 },
    ] },
    { id: "s8", key: "grove-amber-cleft", level: 37, x: 3460, y: 330, members: [
      { id: "l11", key: "grove-amber-cleft", level: 37, x: 3460, y: 330 },
    ] },
    { id: "s9", key: "grove-birch-whistler", level: 40, x: 5600, y: 550, members: [
      { id: "l12", key: "grove-birch-whistler", level: 40, x: 5600, y: 550 },
    ] },
    { id: "s10", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550, members: [
      { id: "l13", key: "grove-heartroot-wraith", level: 41, x: 7100, y: 550 },
    ] },
    { id: "s11", key: "mill-dew-lynx", level: 36, x: 740, y: 790, members: [
      { id: "l14", key: "mill-dew-lynx", level: 36, x: 740, y: 790 },
    ] },
    { id: "s12", key: "mill-dew-lynx", level: 36, x: 920, y: 1110, members: [
      { id: "l15", key: "mill-dew-lynx", level: 36, x: 920, y: 1110 },
    ] },
    { id: "s13", key: "grove-amber-cleft", level: 37, x: 1860, y: 930, members: [
      { id: "l16", key: "grove-amber-cleft", level: 37, x: 1860, y: 930 },
    ] },
    { id: "s14", key: "grove-amber-cleft", level: 37, x: 2170, y: 930, members: [
      { id: "l17", key: "grove-amber-cleft", level: 37, x: 2140, y: 870 },
      { id: "l18", key: "grove-amber-cleft", level: 37, x: 2200, y: 990 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 37, x: 2180, y: 1170, members: [
      { id: "l19", key: "grove-amber-cleft", level: 37, x: 2180, y: 1170 },
    ] },
    { id: "s16", key: "grove-amber-cleft", level: 37, x: 2360, y: 1430, members: [
      { id: "l20", key: "grove-amber-cleft", level: 37, x: 2360, y: 1430 },
    ] },
    { id: "s17", key: "grove-amber-cleft", level: 37, x: 2500, y: 810, members: [
      { id: "l21", key: "grove-amber-cleft", level: 37, x: 2500, y: 810 },
    ] },
    { id: "s18", key: "grove-amber-cleft", level: 38, x: 3440, y: 850, members: [
      { id: "l22", key: "grove-amber-cleft", level: 38, x: 3440, y: 850 },
    ] },
    { id: "s19", key: "grove-amber-cleft", level: 38, x: 3460, y: 1390, members: [
      { id: "l23", key: "grove-amber-cleft", level: 38, x: 3460, y: 1390 },
    ] },
    { id: "s20", key: "grove-amber-cleft", level: 38, x: 3540, y: 1110, members: [
      { id: "l24", key: "grove-amber-cleft", level: 38, x: 3540, y: 1110 },
    ] },
    { id: "s21", key: "grove-birch-whistler", level: 40, x: 3700, y: 750, members: [
      { id: "l25", key: "grove-birch-whistler", level: 40, x: 3700, y: 750 },
    ] },
    { id: "s22", key: "grove-birch-whistler", level: 39, x: 3820, y: 1280, members: [
      { id: "l26", key: "grove-birch-whistler", level: 39, x: 3820, y: 1350 },
      { id: "l27", key: "grove-birch-whistler", level: 39, x: 3820, y: 1210 },
    ] },
    { id: "s23", key: "grove-birch-whistler", level: 40, x: 4010, y: 1010, members: [
      { id: "l28", key: "grove-birch-whistler", level: 40, x: 4080, y: 1010 },
      { id: "l29", key: "grove-birch-whistler", level: 40, x: 3940, y: 1010 },
    ] },
    { id: "s24", key: "grove-birch-whistler", level: 40, x: 4080, y: 1290, members: [
      { id: "l30", key: "grove-birch-whistler", level: 40, x: 4080, y: 1290 },
    ] },
    { id: "s25", key: "grove-birch-whistler", level: 40, x: 4360, y: 1170, members: [
      { id: "l31", key: "grove-birch-whistler", level: 40, x: 4360, y: 1170 },
    ] },
    { id: "s26", key: "grove-birch-whistler", level: 40, x: 4460, y: 750, members: [
      { id: "l32", key: "grove-birch-whistler", level: 40, x: 4460, y: 750 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 40, x: 4680, y: 1280, members: [
      { id: "l33", key: "grove-birch-whistler", level: 40, x: 4680, y: 1350 },
      { id: "l34", key: "grove-birch-whistler", level: 40, x: 4680, y: 1210 },
    ] },
    { id: "s28", key: "grove-birch-whistler", level: 40, x: 4860, y: 950, members: [
      { id: "l35", key: "grove-birch-whistler", level: 40, x: 4860, y: 950 },
    ] },
    { id: "s29", key: "grove-birch-whistler", level: 39, x: 5400, y: 950, members: [
      { id: "l36", key: "grove-birch-whistler", level: 39, x: 5400, y: 950 },
    ] },
    { id: "s30", key: "grove-heartroot-wraith", level: 41, x: 6530, y: 1110, members: [
      { id: "l37", key: "grove-heartroot-wraith", level: 41, x: 6500, y: 1050 },
      { id: "l38", key: "grove-heartroot-wraith", level: 41, x: 6560, y: 1170 },
    ] },
    { id: "s31", key: "mill-dew-lynx", level: 36, x: 1200, y: 1710, members: [
      { id: "l39", key: "mill-dew-lynx", level: 36, x: 1200, y: 1710 },
    ] },
    { id: "s32", key: "mill-dew-lynx", level: 36, x: 1280, y: 2030, members: [
      { id: "l40", key: "mill-dew-lynx", level: 36, x: 1280, y: 2030 },
    ] },
    { id: "s33", key: "mill-dew-lynx", level: 36, x: 2080, y: 2110, members: [
      { id: "l41", key: "mill-dew-lynx", level: 36, x: 2080, y: 2110 },
    ] },
    { id: "s34", key: "grove-amber-cleft", level: 37, x: 2360, y: 1820, members: [
      { id: "l42", key: "grove-amber-cleft", level: 37, x: 2360, y: 1750 },
      { id: "l43", key: "grove-amber-cleft", level: 37, x: 2360, y: 1890 },
    ] },
    { id: "s35", key: "grove-amber-cleft", level: 37, x: 2700, y: 2030, members: [
      { id: "l44", key: "grove-amber-cleft", level: 37, x: 2700, y: 2030 },
    ] },
    { id: "s36", key: "grove-amber-cleft", level: 37, x: 2840, y: 1610, members: [
      { id: "l45", key: "grove-amber-cleft", level: 37, x: 2840, y: 1610 },
    ] },
    { id: "s37", key: "grove-amber-cleft", level: 38, x: 3660, y: 1500, members: [
      { id: "l46", key: "grove-amber-cleft", level: 38, x: 3660, y: 1570 },
      { id: "l47", key: "grove-amber-cleft", level: 38, x: 3660, y: 1430 },
    ] },
    { id: "s38", key: "grove-timber-sawyer", level: 38, x: 3840, y: 1770, members: [
      { id: "l48", key: "grove-timber-sawyer", level: 38, x: 3840, y: 1770 },
    ] },
    { id: "s39", key: "grove-birch-whistler", level: 39, x: 4140, y: 1630, members: [
      { id: "l49", key: "grove-birch-whistler", level: 39, x: 4140, y: 1630 },
    ] },
    { id: "s40", key: "grove-goldfish-bell", level: 38, x: 5080, y: 2150, members: [
      { id: "l50", key: "grove-goldfish-bell", level: 38, x: 5080, y: 2150 },
    ] },
    { id: "s41", key: "grove-birch-whistler", level: 40, x: 5870, y: 2150, members: [
      { id: "l51", key: "grove-birch-whistler", level: 40, x: 5940, y: 2150 },
      { id: "l52", key: "grove-birch-whistler", level: 40, x: 5800, y: 2150 },
    ] },
    { id: "s42", key: "grove-heartroot-wraith", level: 41, x: 6600, y: 1980, members: [
      { id: "l53", key: "grove-heartroot-wraith", level: 41, x: 6560, y: 2010 },
      { id: "l54", key: "grove-heartroot-wraith", level: 41, x: 6640, y: 1950 },
    ] },
    { id: "s43", key: "grove-heartroot-wraith", level: 41, x: 6880, y: 2150, members: [
      { id: "l55", key: "grove-heartroot-wraith", level: 41, x: 6880, y: 2150 },
    ] },
    { id: "s44", key: "mill-dew-lynx", level: 36, x: 1310, y: 2370, members: [
      { id: "l56", key: "mill-dew-lynx", level: 36, x: 1240, y: 2370 },
      { id: "l57", key: "mill-dew-lynx", level: 36, x: 1380, y: 2370 },
    ] },
    { id: "s45", key: "mill-dew-lynx", level: 36, x: 1760, y: 2700, members: [
      { id: "l58", key: "mill-dew-lynx", level: 36, x: 1760, y: 2770 },
      { id: "l59", key: "mill-dew-lynx", level: 36, x: 1760, y: 2630 },
    ] },
    { id: "s46", key: "mill-dew-lynx", level: 36, x: 1780, y: 2360, members: [
      { id: "l60", key: "mill-dew-lynx", level: 36, x: 1780, y: 2430 },
      { id: "l61", key: "mill-dew-lynx", level: 36, x: 1780, y: 2290 },
    ] },
    { id: "s47", key: "mill-dew-lynx", level: 36, x: 2140, y: 2530, members: [
      { id: "l62", key: "mill-dew-lynx", level: 36, x: 2140, y: 2530 },
    ] },
    { id: "s48", key: "mill-dew-lynx", level: 36, x: 2400, y: 2250, members: [
      { id: "l63", key: "mill-dew-lynx", level: 36, x: 2400, y: 2250 },
    ] },
    { id: "s49", key: "grove-timber-sawyer", level: 38, x: 2440, y: 2750, members: [
      { id: "l64", key: "grove-timber-sawyer", level: 38, x: 2440, y: 2750 },
    ] },
    { id: "s50", key: "grove-timber-sawyer", level: 38, x: 2560, y: 2490, members: [
      { id: "l65", key: "grove-timber-sawyer", level: 38, x: 2560, y: 2490 },
    ] },
    { id: "s51", key: "grove-timber-sawyer", level: 38, x: 2860, y: 2490, members: [
      { id: "l66", key: "grove-timber-sawyer", level: 38, x: 2860, y: 2490 },
    ] },
    { id: "s52", key: "grove-timber-sawyer", level: 38, x: 3180, y: 2470, members: [
      { id: "l67", key: "grove-timber-sawyer", level: 38, x: 3180, y: 2470 },
    ] },
    { id: "s53", key: "grove-goldfish-bell", level: 38, x: 4360, y: 2750, members: [
      { id: "l68", key: "grove-goldfish-bell", level: 38, x: 4360, y: 2750 },
    ] },
    { id: "s54", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2560, members: [
      { id: "l69", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2630 },
      { id: "l70", key: "grove-goldfish-bell", level: 38, x: 4680, y: 2490 },
    ] },
    { id: "s55", key: "grove-timber-sawyer", level: 39, x: 4950, y: 2470, members: [
      { id: "l71", key: "grove-timber-sawyer", level: 39, x: 5020, y: 2470 },
      { id: "l72", key: "grove-timber-sawyer", level: 39, x: 4880, y: 2470 },
    ] },
    { id: "s56", key: "grove-goldfish-bell", level: 38, x: 5440, y: 2170, members: [
      { id: "l73", key: "grove-goldfish-bell", level: 38, x: 5440, y: 2170 },
    ] },
    { id: "s57", key: "grove-heartroot-wraith", level: 41, x: 6300, y: 2170, members: [
      { id: "l74", key: "grove-heartroot-wraith", level: 41, x: 6300, y: 2170 },
    ] },
    { id: "s58", key: "grove-heartroot-wraith", level: 41, x: 6360, y: 2430, members: [
      { id: "l75", key: "grove-heartroot-wraith", level: 41, x: 6360, y: 2430 },
    ] },
    { id: "s59", key: "grove-heartroot-wraith", level: 41, x: 6770, y: 2610, members: [
      { id: "l76", key: "grove-heartroot-wraith", level: 41, x: 6840, y: 2610 },
      { id: "l77", key: "grove-heartroot-wraith", level: 41, x: 6700, y: 2610 },
    ] },
    { id: "s60", key: "grove-heartroot-wraith", level: 41, x: 7360, y: 2190, members: [
      { id: "l78", key: "grove-heartroot-wraith", level: 41, x: 7360, y: 2190 },
    ] },
    { id: "s61", key: "mill-dew-lynx", level: 36, x: 380, y: 3390, members: [
      { id: "l79", key: "mill-dew-lynx", level: 36, x: 380, y: 3390 },
    ] },
    { id: "s62", key: "mill-dew-lynx", level: 36, x: 1620, y: 3470, members: [
      { id: "l80", key: "mill-dew-lynx", level: 36, x: 1620, y: 3470 },
    ] },
    { id: "s63", key: "grove-timber-sawyer", level: 38, x: 3900, y: 2990, members: [
      { id: "l81", key: "grove-timber-sawyer", level: 38, x: 3900, y: 2990 },
    ] },
    { id: "s64", key: "grove-goldfish-bell", level: 38, x: 5360, y: 3550, members: [
      { id: "l82", key: "grove-goldfish-bell", level: 38, x: 5360, y: 3550 },
    ] },
    { id: "s65", key: "grove-goldfish-bell", level: 38, x: 5640, y: 3550, members: [
      { id: "l83", key: "grove-goldfish-bell", level: 38, x: 5640, y: 3550 },
    ] },
    { id: "s66", key: "grove-heartroot-wraith", level: 41, x: 6920, y: 3570, members: [
      { id: "l84", key: "grove-heartroot-wraith", level: 41, x: 6920, y: 3570 },
    ] },
    { id: "s67", key: "grove-heartroot-wraith", level: 41, x: 7020, y: 2990, members: [
      { id: "l85", key: "grove-heartroot-wraith", level: 41, x: 7020, y: 2990 },
    ] },
    { id: "s68", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 3550, members: [
      { id: "l86", key: "grove-heartroot-wraith", level: 41, x: 7240, y: 3550 },
    ] },
    { id: "s69", key: "grove-heartroot-wraith", level: 41, x: 7280, y: 3290, members: [
      { id: "l87", key: "grove-heartroot-wraith", level: 41, x: 7280, y: 3290 },
    ] },
    { id: "s70", key: "grove-heartroot-wraith", level: 41, x: 7440, y: 2950, members: [
      { id: "l88", key: "grove-heartroot-wraith", level: 41, x: 7440, y: 2950 },
    ] },
    { id: "s71", key: "grove-goldfish-bell", level: 37, x: 3040, y: 3610, members: [
      { id: "l89", key: "grove-goldfish-bell", level: 37, x: 3040, y: 3610 },
    ] },
    { id: "s72", key: "grove-timber-sawyer", level: 39, x: 3850, y: 4030, members: [
      { id: "l90", key: "grove-timber-sawyer", level: 39, x: 3780, y: 4030 },
      { id: "l91", key: "grove-timber-sawyer", level: 39, x: 3920, y: 4030 },
    ] },
    { id: "s73", key: "grove-timber-sawyer", level: 39, x: 4200, y: 4030, members: [
      { id: "l92", key: "grove-timber-sawyer", level: 39, x: 4200, y: 4030 },
    ] },
    { id: "s74", key: "grove-goldfish-bell", level: 38, x: 4250, y: 3750, members: [
      { id: "l93", key: "grove-goldfish-bell", level: 38, x: 4200, y: 3710 },
      { id: "l94", key: "grove-goldfish-bell", level: 38, x: 4300, y: 3790 },
    ] },
    { id: "s75", key: "grove-goldfish-bell", level: 38, x: 6420, y: 3630, members: [
      { id: "l95", key: "grove-goldfish-bell", level: 38, x: 6420, y: 3630 },
    ] },
    { id: "s76", key: "grove-goldfish-bell", level: 38, x: 7200, y: 3950, members: [
      { id: "l96", key: "grove-goldfish-bell", level: 38, x: 7200, y: 3950 },
    ] },
    { id: "s77", key: "grove-heartroot-wraith", level: 41, x: 7460, y: 3950, members: [
      { id: "l97", key: "grove-heartroot-wraith", level: 41, x: 7460, y: 3950 },
    ] },
  ],
  // ironwhorl-quarry-01: 76 ตัว (เดี่ยว 44 · คู่ 16) · รวมกับฝูง 120 = 196
  "ironwhorl-quarry-01": [
    { id: "s1", key: "mill-shale-gecko", level: 32, x: 380, y: 560, members: [
      { id: "l1", key: "mill-shale-gecko", level: 32, x: 380, y: 630 },
      { id: "l2", key: "mill-shale-gecko", level: 32, x: 380, y: 490 },
    ] },
    { id: "s2", key: "mill-flour-mimic", level: 32, x: 1560, y: 330, members: [
      { id: "l3", key: "mill-flour-mimic", level: 32, x: 1560, y: 330 },
    ] },
    { id: "s3", key: "mill-flour-mimic", level: 33, x: 1880, y: 370, members: [
      { id: "l4", key: "mill-flour-mimic", level: 33, x: 1880, y: 370 },
    ] },
    { id: "s4", key: "mill-flour-mimic", level: 33, x: 2200, y: 330, members: [
      { id: "l5", key: "mill-flour-mimic", level: 33, x: 2200, y: 330 },
    ] },
    { id: "s5", key: "mill-flour-mimic", level: 32, x: 3400, y: 330, members: [
      { id: "l6", key: "mill-flour-mimic", level: 32, x: 3400, y: 330 },
    ] },
    { id: "s6", key: "mill-mill-fist", level: 36, x: 5780, y: 330, members: [
      { id: "l7", key: "mill-mill-fist", level: 36, x: 5780, y: 330 },
    ] },
    { id: "s7", key: "mill-mill-fist", level: 36, x: 5840, y: 650, members: [
      { id: "l8", key: "mill-mill-fist", level: 36, x: 5840, y: 650 },
    ] },
    { id: "s8", key: "mill-mill-fist", level: 36, x: 7200, y: 330, members: [
      { id: "l9", key: "mill-mill-fist", level: 36, x: 7200, y: 330 },
    ] },
    { id: "s9", key: "mill-shale-gecko", level: 32, x: 380, y: 1130, members: [
      { id: "l10", key: "mill-shale-gecko", level: 32, x: 380, y: 1130 },
    ] },
    { id: "s10", key: "mill-shale-gecko", level: 32, x: 560, y: 920, members: [
      { id: "l11", key: "mill-shale-gecko", level: 32, x: 620, y: 890 },
      { id: "l12", key: "mill-shale-gecko", level: 32, x: 500, y: 950 },
    ] },
    { id: "s11", key: "mill-shale-gecko", level: 32, x: 600, y: 1270, members: [
      { id: "l13", key: "mill-shale-gecko", level: 32, x: 600, y: 1270 },
    ] },
    { id: "s12", key: "mill-shale-gecko", level: 32, x: 1560, y: 1350, members: [
      { id: "l14", key: "mill-shale-gecko", level: 32, x: 1560, y: 1350 },
    ] },
    { id: "s13", key: "mill-flour-mimic", level: 33, x: 2340, y: 890, members: [
      { id: "l15", key: "mill-flour-mimic", level: 33, x: 2360, y: 950 },
      { id: "l16", key: "mill-flour-mimic", level: 33, x: 2320, y: 830 },
    ] },
    { id: "s14", key: "mill-flour-mimic", level: 32, x: 3140, y: 990, members: [
      { id: "l17", key: "mill-flour-mimic", level: 32, x: 3140, y: 990 },
    ] },
    { id: "s15", key: "mill-flour-mimic", level: 32, x: 3460, y: 950, members: [
      { id: "l18", key: "mill-flour-mimic", level: 32, x: 3460, y: 950 },
    ] },
    { id: "s16", key: "mill-mill-fist", level: 35, x: 3940, y: 1330, members: [
      { id: "l19", key: "mill-mill-fist", level: 35, x: 3940, y: 1330 },
    ] },
    { id: "s17", key: "mill-flour-mimic", level: 32, x: 4100, y: 1030, members: [
      { id: "l20", key: "mill-flour-mimic", level: 32, x: 4100, y: 1030 },
    ] },
    { id: "s18", key: "mill-mill-fist", level: 35, x: 4550, y: 1290, members: [
      { id: "l21", key: "mill-mill-fist", level: 35, x: 4480, y: 1290 },
      { id: "l22", key: "mill-mill-fist", level: 35, x: 4620, y: 1290 },
    ] },
    { id: "s19", key: "mill-mill-fist", level: 36, x: 4900, y: 950, members: [
      { id: "l23", key: "mill-mill-fist", level: 36, x: 4900, y: 950 },
    ] },
    { id: "s20", key: "mill-mill-fist", level: 36, x: 5520, y: 1030, members: [
      { id: "l24", key: "mill-mill-fist", level: 36, x: 5520, y: 1030 },
    ] },
    { id: "s21", key: "mill-mill-fist", level: 36, x: 5880, y: 970, members: [
      { id: "l25", key: "mill-mill-fist", level: 36, x: 5880, y: 970 },
    ] },
    { id: "s22", key: "grove-timber-sawyer", level: 37, x: 6180, y: 1230, members: [
      { id: "l26", key: "grove-timber-sawyer", level: 37, x: 6180, y: 1230 },
    ] },
    { id: "s23", key: "mill-shale-gecko", level: 32, x: 520, y: 1530, members: [
      { id: "l27", key: "mill-shale-gecko", level: 32, x: 520, y: 1530 },
    ] },
    { id: "s24", key: "mill-shale-gecko", level: 33, x: 1140, y: 2070, members: [
      { id: "l28", key: "mill-shale-gecko", level: 33, x: 1140, y: 2070 },
    ] },
    { id: "s25", key: "mill-shale-gecko", level: 32, x: 1380, y: 1890, members: [
      { id: "l29", key: "mill-shale-gecko", level: 32, x: 1380, y: 1890 },
    ] },
    { id: "s26", key: "mill-shale-gecko", level: 33, x: 1640, y: 2010, members: [
      { id: "l30", key: "mill-shale-gecko", level: 33, x: 1640, y: 2010 },
    ] },
    { id: "s27", key: "mill-shale-gecko", level: 32, x: 1840, y: 1460, members: [
      { id: "l31", key: "mill-shale-gecko", level: 32, x: 1780, y: 1490 },
      { id: "l32", key: "mill-shale-gecko", level: 32, x: 1900, y: 1430 },
    ] },
    { id: "s28", key: "mill-shale-gecko", level: 32, x: 2040, y: 1440, members: [
      { id: "l33", key: "mill-shale-gecko", level: 32, x: 2040, y: 1510 },
      { id: "l34", key: "mill-shale-gecko", level: 32, x: 2040, y: 1370 },
    ] },
    { id: "s29", key: "mill-flour-mimic", level: 32, x: 3980, y: 1770, members: [
      { id: "l35", key: "mill-flour-mimic", level: 32, x: 3980, y: 1770 },
    ] },
    { id: "s30", key: "mill-mill-fist", level: 35, x: 4300, y: 2090, members: [
      { id: "l36", key: "mill-mill-fist", level: 35, x: 4300, y: 2090 },
    ] },
    { id: "s31", key: "mill-mill-fist", level: 35, x: 4320, y: 1630, members: [
      { id: "l37", key: "mill-mill-fist", level: 35, x: 4320, y: 1630 },
    ] },
    { id: "s32", key: "grove-amber-cleft", level: 37, x: 6640, y: 1790, members: [
      { id: "l38", key: "grove-amber-cleft", level: 37, x: 6640, y: 1790 },
    ] },
    { id: "s33", key: "grove-amber-cleft", level: 37, x: 7200, y: 1570, members: [
      { id: "l39", key: "grove-amber-cleft", level: 37, x: 7200, y: 1570 },
    ] },
    { id: "s34", key: "mill-shale-gecko", level: 32, x: 580, y: 2310, members: [
      { id: "l40", key: "mill-shale-gecko", level: 32, x: 580, y: 2310 },
    ] },
    { id: "s35", key: "mill-shale-gecko", level: 33, x: 970, y: 2530, members: [
      { id: "l41", key: "mill-shale-gecko", level: 33, x: 1040, y: 2530 },
      { id: "l42", key: "mill-shale-gecko", level: 33, x: 900, y: 2530 },
    ] },
    { id: "s36", key: "mill-shale-gecko", level: 33, x: 1340, y: 2330, members: [
      { id: "l43", key: "mill-shale-gecko", level: 33, x: 1340, y: 2330 },
    ] },
    { id: "s37", key: "mill-samara-scorpion", level: 34, x: 1710, y: 2250, members: [
      { id: "l44", key: "mill-samara-scorpion", level: 34, x: 1740, y: 2310 },
      { id: "l45", key: "mill-samara-scorpion", level: 34, x: 1680, y: 2190 },
    ] },
    { id: "s38", key: "mill-samara-scorpion", level: 34, x: 2800, y: 2740, members: [
      { id: "l46", key: "mill-samara-scorpion", level: 34, x: 2740, y: 2710 },
      { id: "l47", key: "mill-samara-scorpion", level: 34, x: 2860, y: 2770 },
    ] },
    { id: "s39", key: "mill-samara-scorpion", level: 34, x: 3460, y: 2730, members: [
      { id: "l48", key: "mill-samara-scorpion", level: 34, x: 3460, y: 2730 },
    ] },
    { id: "s40", key: "mill-mill-fist", level: 36, x: 4580, y: 2190, members: [
      { id: "l49", key: "mill-mill-fist", level: 36, x: 4580, y: 2190 },
    ] },
    { id: "s41", key: "grove-timber-sawyer", level: 37, x: 4860, y: 2310, members: [
      { id: "l50", key: "grove-timber-sawyer", level: 37, x: 4860, y: 2310 },
    ] },
    { id: "s42", key: "grove-timber-sawyer", level: 37, x: 5160, y: 2610, members: [
      { id: "l51", key: "grove-timber-sawyer", level: 37, x: 5160, y: 2610 },
    ] },
    { id: "s43", key: "grove-amber-cleft", level: 37, x: 5710, y: 2750, members: [
      { id: "l52", key: "grove-amber-cleft", level: 37, x: 5640, y: 2750 },
      { id: "l53", key: "grove-amber-cleft", level: 37, x: 5780, y: 2750 },
    ] },
    { id: "s44", key: "grove-amber-cleft", level: 37, x: 5860, y: 2270, members: [
      { id: "l54", key: "grove-amber-cleft", level: 37, x: 5860, y: 2270 },
    ] },
    { id: "s45", key: "mill-samara-scorpion", level: 34, x: 1100, y: 2900, members: [
      { id: "l55", key: "mill-samara-scorpion", level: 34, x: 1100, y: 2970 },
      { id: "l56", key: "mill-samara-scorpion", level: 34, x: 1100, y: 2830 },
    ] },
    { id: "s46", key: "mill-samara-scorpion", level: 34, x: 2000, y: 3020, members: [
      { id: "l57", key: "mill-samara-scorpion", level: 34, x: 2000, y: 2950 },
      { id: "l58", key: "mill-samara-scorpion", level: 34, x: 2000, y: 3090 },
    ] },
    { id: "s47", key: "mill-samara-scorpion", level: 34, x: 2160, y: 3190, members: [
      { id: "l59", key: "mill-samara-scorpion", level: 34, x: 2160, y: 3190 },
    ] },
    { id: "s48", key: "mill-samara-scorpion", level: 34, x: 2460, y: 3070, members: [
      { id: "l60", key: "mill-samara-scorpion", level: 34, x: 2460, y: 3070 },
    ] },
    { id: "s49", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3090, members: [
      { id: "l61", key: "mill-samara-scorpion", level: 34, x: 2780, y: 3090 },
    ] },
    { id: "s50", key: "mill-samara-scorpion", level: 34, x: 2990, y: 3410, members: [
      { id: "l62", key: "mill-samara-scorpion", level: 34, x: 3060, y: 3410 },
      { id: "l63", key: "mill-samara-scorpion", level: 34, x: 2920, y: 3410 },
    ] },
    { id: "s51", key: "grove-timber-sawyer", level: 37, x: 5120, y: 3110, members: [
      { id: "l64", key: "grove-timber-sawyer", level: 37, x: 5120, y: 3110 },
    ] },
    { id: "s52", key: "grove-amber-cleft", level: 37, x: 6520, y: 3590, members: [
      { id: "l65", key: "grove-amber-cleft", level: 37, x: 6520, y: 3590 },
    ] },
    { id: "s53", key: "mill-samara-scorpion", level: 34, x: 380, y: 3690, members: [
      { id: "l66", key: "mill-samara-scorpion", level: 34, x: 380, y: 3690 },
    ] },
    { id: "s54", key: "mill-samara-scorpion", level: 34, x: 3200, y: 3870, members: [
      { id: "l67", key: "mill-samara-scorpion", level: 34, x: 3200, y: 3870 },
    ] },
    { id: "s55", key: "mill-samara-scorpion", level: 34, x: 3540, y: 3710, members: [
      { id: "l68", key: "mill-samara-scorpion", level: 34, x: 3540, y: 3710 },
    ] },
    { id: "s56", key: "grove-timber-sawyer", level: 37, x: 3900, y: 3800, members: [
      { id: "l69", key: "grove-timber-sawyer", level: 37, x: 3900, y: 3870 },
      { id: "l70", key: "grove-timber-sawyer", level: 37, x: 3900, y: 3730 },
    ] },
    { id: "s57", key: "grove-timber-sawyer", level: 37, x: 4330, y: 3790, members: [
      { id: "l71", key: "grove-timber-sawyer", level: 37, x: 4260, y: 3790 },
      { id: "l72", key: "grove-timber-sawyer", level: 37, x: 4400, y: 3790 },
    ] },
    { id: "s58", key: "grove-timber-sawyer", level: 37, x: 4640, y: 3800, members: [
      { id: "l73", key: "grove-timber-sawyer", level: 37, x: 4640, y: 3870 },
      { id: "l74", key: "grove-timber-sawyer", level: 37, x: 4640, y: 3730 },
    ] },
    { id: "s59", key: "grove-amber-cleft", level: 37, x: 6160, y: 3870, members: [
      { id: "l75", key: "grove-amber-cleft", level: 37, x: 6160, y: 3870 },
    ] },
    { id: "s60", key: "grove-amber-cleft", level: 37, x: 6620, y: 3870, members: [
      { id: "l76", key: "grove-amber-cleft", level: 37, x: 6620, y: 3870 },
    ] },
  ],
  // shadowveil-pavilion-01: 68 ตัว (เดี่ยว 38 · คู่ 15) · รวมกับฝูง 149 = 217
  "shadowveil-pavilion-01": [
    { id: "s1", key: "grove-heartroot-wraith", level: 42, x: 1480, y: 400, members: [
      { id: "l1", key: "grove-heartroot-wraith", level: 42, x: 1480, y: 400 },
    ] },
    { id: "s2", key: "grove-birch-whistler", level: 40, x: 4620, y: 400, members: [
      { id: "l2", key: "grove-birch-whistler", level: 40, x: 4620, y: 400 },
    ] },
    { id: "s3", key: "grove-birch-whistler", level: 40, x: 4420, y: 860, members: [
      { id: "l3", key: "grove-birch-whistler", level: 40, x: 4420, y: 860 },
    ] },
    { id: "s4", key: "grove-cinder-stag", level: 41, x: 4680, y: 820, members: [
      { id: "l4", key: "grove-cinder-stag", level: 41, x: 4680, y: 820 },
    ] },
    { id: "s5", key: "grove-cinder-stag", level: 41, x: 5380, y: 1340, members: [
      { id: "l5", key: "grove-cinder-stag", level: 41, x: 5380, y: 1340 },
    ] },
    { id: "s6", key: "grove-cinder-stag", level: 41, x: 6080, y: 780, members: [
      { id: "l6", key: "grove-cinder-stag", level: 41, x: 6080, y: 780 },
    ] },
    { id: "s7", key: "grove-amber-cleft", level: 39, x: 7520, y: 1050, members: [
      { id: "l7", key: "grove-amber-cleft", level: 39, x: 7580, y: 1080 },
      { id: "l8", key: "grove-amber-cleft", level: 39, x: 7460, y: 1020 },
    ] },
    { id: "s8", key: "grove-amber-cleft", level: 39, x: 8200, y: 1300, members: [
      { id: "l9", key: "grove-amber-cleft", level: 39, x: 8200, y: 1300 },
    ] },
    { id: "s9", key: "grove-heartroot-wraith", level: 42, x: 470, y: 1480, members: [
      { id: "l10", key: "grove-heartroot-wraith", level: 42, x: 420, y: 1520 },
      { id: "l11", key: "grove-heartroot-wraith", level: 42, x: 520, y: 1440 },
    ] },
    { id: "s10", key: "grove-heartroot-wraith", level: 42, x: 1770, y: 1880, members: [
      { id: "l12", key: "grove-heartroot-wraith", level: 42, x: 1720, y: 1880 },
      { id: "l13", key: "grove-heartroot-wraith", level: 42, x: 1820, y: 1880 },
    ] },
    { id: "s11", key: "grove-heartroot-wraith", level: 42, x: 2200, y: 1860, members: [
      { id: "l14", key: "grove-heartroot-wraith", level: 42, x: 2200, y: 1860 },
    ] },
    { id: "s12", key: "grove-heartroot-wraith", level: 41, x: 3260, y: 2080, members: [
      { id: "l15", key: "grove-heartroot-wraith", level: 41, x: 3260, y: 2080 },
    ] },
    { id: "s13", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 2000, members: [
      { id: "l16", key: "grove-heartroot-wraith", level: 41, x: 3600, y: 2000 },
    ] },
    { id: "s14", key: "grove-heartroot-wraith", level: 41, x: 4000, y: 2040, members: [
      { id: "l17", key: "grove-heartroot-wraith", level: 41, x: 4000, y: 2040 },
    ] },
    { id: "s15", key: "grove-cinder-stag", level: 40, x: 4400, y: 2010, members: [
      { id: "l18", key: "grove-cinder-stag", level: 40, x: 4400, y: 2080 },
      { id: "l19", key: "grove-cinder-stag", level: 40, x: 4400, y: 1940 },
    ] },
    { id: "s16", key: "grove-cinder-stag", level: 40, x: 4860, y: 2070, members: [
      { id: "l20", key: "grove-cinder-stag", level: 40, x: 4860, y: 2140 },
      { id: "l21", key: "grove-cinder-stag", level: 40, x: 4860, y: 2000 },
    ] },
    { id: "s17", key: "grove-cinder-stag", level: 40, x: 5280, y: 1870, members: [
      { id: "l22", key: "grove-cinder-stag", level: 40, x: 5280, y: 1940 },
      { id: "l23", key: "grove-cinder-stag", level: 40, x: 5280, y: 1800 },
    ] },
    { id: "s18", key: "grove-amber-cleft", level: 39, x: 8340, y: 1920, members: [
      { id: "l24", key: "grove-amber-cleft", level: 39, x: 8340, y: 1920 },
    ] },
    { id: "s19", key: "grove-amber-cleft", level: 39, x: 8540, y: 1440, members: [
      { id: "l25", key: "grove-amber-cleft", level: 39, x: 8540, y: 1440 },
    ] },
    { id: "s20", key: "grove-heartroot-wraith", level: 42, x: 940, y: 2640, members: [
      { id: "l26", key: "grove-heartroot-wraith", level: 42, x: 940, y: 2640 },
    ] },
    { id: "s21", key: "grove-birch-whistler", level: 40, x: 1160, y: 2870, members: [
      { id: "l27", key: "grove-birch-whistler", level: 40, x: 1160, y: 2940 },
      { id: "l28", key: "grove-birch-whistler", level: 40, x: 1160, y: 2800 },
    ] },
    { id: "s22", key: "grove-birch-whistler", level: 40, x: 1360, y: 2580, members: [
      { id: "l29", key: "grove-birch-whistler", level: 40, x: 1360, y: 2580 },
    ] },
    { id: "s23", key: "grove-birch-whistler", level: 40, x: 1560, y: 2310, members: [
      { id: "l30", key: "grove-birch-whistler", level: 40, x: 1560, y: 2240 },
      { id: "l31", key: "grove-birch-whistler", level: 40, x: 1560, y: 2380 },
    ] },
    { id: "s24", key: "grove-heartroot-wraith", level: 41, x: 3220, y: 2480, members: [
      { id: "l32", key: "grove-heartroot-wraith", level: 41, x: 3220, y: 2480 },
    ] },
    { id: "s25", key: "grove-cinder-stag", level: 40, x: 3220, y: 2750, members: [
      { id: "l33", key: "grove-cinder-stag", level: 40, x: 3220, y: 2820 },
      { id: "l34", key: "grove-cinder-stag", level: 40, x: 3220, y: 2680 },
    ] },
    { id: "s26", key: "grove-amber-cleft", level: 39, x: 6140, y: 2380, members: [
      { id: "l35", key: "grove-amber-cleft", level: 39, x: 6140, y: 2380 },
    ] },
    { id: "s27", key: "grove-amber-cleft", level: 39, x: 6500, y: 2780, members: [
      { id: "l36", key: "grove-amber-cleft", level: 39, x: 6500, y: 2780 },
    ] },
    { id: "s28", key: "grove-amber-cleft", level: 39, x: 7540, y: 2670, members: [
      { id: "l37", key: "grove-amber-cleft", level: 39, x: 7540, y: 2600 },
      { id: "l38", key: "grove-amber-cleft", level: 39, x: 7540, y: 2740 },
    ] },
    { id: "s29", key: "grove-amber-cleft", level: 39, x: 8540, y: 2710, members: [
      { id: "l39", key: "grove-amber-cleft", level: 39, x: 8540, y: 2640 },
      { id: "l40", key: "grove-amber-cleft", level: 39, x: 8540, y: 2780 },
    ] },
    { id: "s30", key: "grove-birch-whistler", level: 40, x: 500, y: 3200, members: [
      { id: "l41", key: "grove-birch-whistler", level: 40, x: 500, y: 3200 },
    ] },
    { id: "s31", key: "grove-birch-whistler", level: 40, x: 680, y: 3440, members: [
      { id: "l42", key: "grove-birch-whistler", level: 40, x: 680, y: 3440 },
    ] },
    { id: "s32", key: "grove-birch-whistler", level: 40, x: 820, y: 3060, members: [
      { id: "l43", key: "grove-birch-whistler", level: 40, x: 820, y: 3060 },
    ] },
    { id: "s33", key: "grove-birch-whistler", level: 40, x: 1160, y: 3380, members: [
      { id: "l44", key: "grove-birch-whistler", level: 40, x: 1160, y: 3380 },
    ] },
    { id: "s34", key: "grove-amber-cleft", level: 39, x: 6310, y: 3280, members: [
      { id: "l45", key: "grove-amber-cleft", level: 39, x: 6340, y: 3320 },
      { id: "l46", key: "grove-amber-cleft", level: 39, x: 6280, y: 3240 },
    ] },
    { id: "s35", key: "grove-amber-cleft", level: 39, x: 7480, y: 3160, members: [
      { id: "l47", key: "grove-amber-cleft", level: 39, x: 7480, y: 3160 },
    ] },
    { id: "s36", key: "grove-amber-cleft", level: 39, x: 7700, y: 2980, members: [
      { id: "l48", key: "grove-amber-cleft", level: 39, x: 7700, y: 2980 },
    ] },
    { id: "s37", key: "grove-amber-cleft", level: 39, x: 8040, y: 3490, members: [
      { id: "l49", key: "grove-amber-cleft", level: 39, x: 8040, y: 3420 },
      { id: "l50", key: "grove-amber-cleft", level: 39, x: 8040, y: 3560 },
    ] },
    { id: "s38", key: "grove-amber-cleft", level: 39, x: 8440, y: 3060, members: [
      { id: "l51", key: "grove-amber-cleft", level: 39, x: 8440, y: 3060 },
    ] },
    { id: "s39", key: "grove-timber-sawyer", level: 39, x: 2420, y: 3790, members: [
      { id: "l52", key: "grove-timber-sawyer", level: 39, x: 2360, y: 3760 },
      { id: "l53", key: "grove-timber-sawyer", level: 39, x: 2480, y: 3820 },
    ] },
    { id: "s40", key: "grove-timber-sawyer", level: 39, x: 2480, y: 4200, members: [
      { id: "l54", key: "grove-timber-sawyer", level: 39, x: 2480, y: 4200 },
    ] },
    { id: "s41", key: "grove-timber-sawyer", level: 39, x: 2660, y: 3870, members: [
      { id: "l55", key: "grove-timber-sawyer", level: 39, x: 2660, y: 3940 },
      { id: "l56", key: "grove-timber-sawyer", level: 39, x: 2660, y: 3800 },
    ] },
    { id: "s42", key: "grove-timber-sawyer", level: 39, x: 3400, y: 4300, members: [
      { id: "l57", key: "grove-timber-sawyer", level: 39, x: 3400, y: 4300 },
    ] },
    { id: "s43", key: "grove-timber-sawyer", level: 39, x: 3560, y: 3980, members: [
      { id: "l58", key: "grove-timber-sawyer", level: 39, x: 3560, y: 3980 },
    ] },
    { id: "s44", key: "grove-timber-sawyer", level: 39, x: 4800, y: 3620, members: [
      { id: "l59", key: "grove-timber-sawyer", level: 39, x: 4800, y: 3620 },
    ] },
    { id: "s45", key: "grove-timber-sawyer", level: 39, x: 5640, y: 4200, members: [
      { id: "l60", key: "grove-timber-sawyer", level: 39, x: 5640, y: 4200 },
    ] },
    { id: "s46", key: "grove-amber-cleft", level: 39, x: 6700, y: 4180, members: [
      { id: "l61", key: "grove-amber-cleft", level: 39, x: 6700, y: 4180 },
    ] },
    { id: "s47", key: "grove-amber-cleft", level: 39, x: 6960, y: 3720, members: [
      { id: "l62", key: "grove-amber-cleft", level: 39, x: 6960, y: 3720 },
    ] },
    { id: "s48", key: "grove-amber-cleft", level: 39, x: 7080, y: 4020, members: [
      { id: "l63", key: "grove-amber-cleft", level: 39, x: 7080, y: 4020 },
    ] },
    { id: "s49", key: "grove-timber-sawyer", level: 39, x: 3080, y: 4480, members: [
      { id: "l64", key: "grove-timber-sawyer", level: 39, x: 3080, y: 4480 },
    ] },
    { id: "s50", key: "grove-timber-sawyer", level: 39, x: 3740, y: 4480, members: [
      { id: "l65", key: "grove-timber-sawyer", level: 39, x: 3740, y: 4480 },
    ] },
    { id: "s51", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4480, members: [
      { id: "l66", key: "grove-timber-sawyer", level: 39, x: 4180, y: 4480 },
    ] },
    { id: "s52", key: "grove-timber-sawyer", level: 39, x: 5700, y: 4480, members: [
      { id: "l67", key: "grove-timber-sawyer", level: 39, x: 5700, y: 4480 },
    ] },
    { id: "s53", key: "grove-timber-sawyer", level: 39, x: 6000, y: 4480, members: [
      { id: "l68", key: "grove-timber-sawyer", level: 39, x: 6000, y: 4480 },
    ] },
  ],
  // spirit-wreck-01: 77 ตัว (เดี่ยว 39 · คู่ 19) · รวมกับฝูง 119 = 196
  "spirit-wreck-01": [
    { id: "s1", key: "mill-wind-kite", level: 34, x: 1920, y: 380, members: [
      { id: "l1", key: "mill-wind-kite", level: 34, x: 1920, y: 380 },
    ] },
    { id: "s2", key: "grove-goldfish-bell", level: 37, x: 3180, y: 500, members: [
      { id: "l2", key: "grove-goldfish-bell", level: 37, x: 3180, y: 500 },
    ] },
    { id: "s3", key: "grove-goldfish-bell", level: 37, x: 4160, y: 420, members: [
      { id: "l3", key: "grove-goldfish-bell", level: 37, x: 4160, y: 420 },
    ] },
    { id: "s4", key: "grove-goldfish-bell", level: 37, x: 5520, y: 640, members: [
      { id: "l4", key: "grove-goldfish-bell", level: 37, x: 5520, y: 640 },
    ] },
    { id: "s5", key: "grove-goldfish-bell", level: 37, x: 5670, y: 380, members: [
      { id: "l5", key: "grove-goldfish-bell", level: 37, x: 5600, y: 380 },
      { id: "l6", key: "grove-goldfish-bell", level: 37, x: 5740, y: 380 },
    ] },
    { id: "s6", key: "grove-goldfish-bell", level: 37, x: 6040, y: 620, members: [
      { id: "l7", key: "grove-goldfish-bell", level: 37, x: 6040, y: 620 },
    ] },
    { id: "s7", key: "grove-amber-cleft", level: 38, x: 6560, y: 380, members: [
      { id: "l8", key: "grove-amber-cleft", level: 38, x: 6560, y: 380 },
    ] },
    { id: "s8", key: "mill-wind-kite", level: 34, x: 420, y: 940, members: [
      { id: "l9", key: "mill-wind-kite", level: 34, x: 420, y: 940 },
    ] },
    { id: "s9", key: "mill-wind-kite", level: 35, x: 540, y: 1270, members: [
      { id: "l10", key: "mill-wind-kite", level: 35, x: 540, y: 1200 },
      { id: "l11", key: "mill-wind-kite", level: 35, x: 540, y: 1340 },
    ] },
    { id: "s10", key: "mill-wind-kite", level: 34, x: 2120, y: 730, members: [
      { id: "l12", key: "mill-wind-kite", level: 34, x: 2180, y: 760 },
      { id: "l13", key: "mill-wind-kite", level: 34, x: 2060, y: 700 },
    ] },
    { id: "s11", key: "mill-dew-lynx", level: 35, x: 2860, y: 1100, members: [
      { id: "l14", key: "mill-dew-lynx", level: 35, x: 2860, y: 1100 },
    ] },
    { id: "s12", key: "mill-dew-lynx", level: 35, x: 3040, y: 820, members: [
      { id: "l15", key: "mill-dew-lynx", level: 35, x: 3040, y: 820 },
    ] },
    { id: "s13", key: "mill-dew-lynx", level: 35, x: 3380, y: 840, members: [
      { id: "l16", key: "mill-dew-lynx", level: 35, x: 3380, y: 840 },
    ] },
    { id: "s14", key: "grove-goldfish-bell", level: 37, x: 5380, y: 880, members: [
      { id: "l17", key: "grove-goldfish-bell", level: 37, x: 5380, y: 880 },
    ] },
    { id: "s15", key: "grove-amber-cleft", level: 39, x: 5740, y: 780, members: [
      { id: "l18", key: "grove-amber-cleft", level: 39, x: 5740, y: 780 },
    ] },
    { id: "s16", key: "grove-amber-cleft", level: 38, x: 6240, y: 1320, members: [
      { id: "l19", key: "grove-amber-cleft", level: 38, x: 6240, y: 1320 },
    ] },
    { id: "s17", key: "grove-amber-cleft", level: 39, x: 7120, y: 1160, members: [
      { id: "l20", key: "grove-amber-cleft", level: 39, x: 7120, y: 1160 },
    ] },
    { id: "s18", key: "mill-wind-kite", level: 35, x: 420, y: 1460, members: [
      { id: "l21", key: "mill-wind-kite", level: 35, x: 420, y: 1460 },
    ] },
    { id: "s19", key: "mill-wind-kite", level: 35, x: 760, y: 1480, members: [
      { id: "l22", key: "mill-wind-kite", level: 35, x: 760, y: 1480 },
    ] },
    { id: "s20", key: "mill-wind-kite", level: 35, x: 1120, y: 1630, members: [
      { id: "l23", key: "mill-wind-kite", level: 35, x: 1120, y: 1700 },
      { id: "l24", key: "mill-wind-kite", level: 35, x: 1120, y: 1560 },
    ] },
    { id: "s21", key: "mill-wind-kite", level: 34, x: 1500, y: 1470, members: [
      { id: "l25", key: "mill-wind-kite", level: 34, x: 1440, y: 1460 },
      { id: "l26", key: "mill-wind-kite", level: 34, x: 1560, y: 1480 },
    ] },
    { id: "s22", key: "mill-dew-lynx", level: 35, x: 1800, y: 1610, members: [
      { id: "l27", key: "mill-dew-lynx", level: 35, x: 1860, y: 1580 },
      { id: "l28", key: "mill-dew-lynx", level: 35, x: 1740, y: 1640 },
    ] },
    { id: "s23", key: "mill-dew-lynx", level: 35, x: 2700, y: 1520, members: [
      { id: "l29", key: "mill-dew-lynx", level: 35, x: 2700, y: 1520 },
    ] },
    { id: "s24", key: "grove-amber-cleft", level: 39, x: 6240, y: 1600, members: [
      { id: "l30", key: "grove-amber-cleft", level: 39, x: 6240, y: 1600 },
    ] },
    { id: "s25", key: "grove-amber-cleft", level: 39, x: 6480, y: 1860, members: [
      { id: "l31", key: "grove-amber-cleft", level: 39, x: 6480, y: 1860 },
    ] },
    { id: "s26", key: "grove-amber-cleft", level: 39, x: 6660, y: 1480, members: [
      { id: "l32", key: "grove-amber-cleft", level: 39, x: 6680, y: 1420 },
      { id: "l33", key: "grove-amber-cleft", level: 39, x: 6640, y: 1540 },
    ] },
    { id: "s27", key: "grove-birch-whistler", level: 38, x: 1460, y: 2580, members: [
      { id: "l34", key: "grove-birch-whistler", level: 38, x: 1400, y: 2560 },
      { id: "l35", key: "grove-birch-whistler", level: 38, x: 1520, y: 2600 },
    ] },
    { id: "s28", key: "grove-birch-whistler", level: 38, x: 1890, y: 2700, members: [
      { id: "l36", key: "grove-birch-whistler", level: 38, x: 1960, y: 2700 },
      { id: "l37", key: "grove-birch-whistler", level: 38, x: 1820, y: 2700 },
    ] },
    { id: "s29", key: "mill-dew-lynx", level: 36, x: 2160, y: 2320, members: [
      { id: "l38", key: "mill-dew-lynx", level: 36, x: 2160, y: 2320 },
    ] },
    { id: "s30", key: "mill-dew-lynx", level: 35, x: 3470, y: 2400, members: [
      { id: "l39", key: "mill-dew-lynx", level: 35, x: 3400, y: 2400 },
      { id: "l40", key: "mill-dew-lynx", level: 35, x: 3540, y: 2400 },
    ] },
    { id: "s31", key: "mill-dew-lynx", level: 35, x: 3520, y: 2760, members: [
      { id: "l41", key: "mill-dew-lynx", level: 35, x: 3520, y: 2760 },
    ] },
    { id: "s32", key: "grove-goldfish-bell", level: 37, x: 3840, y: 2320, members: [
      { id: "l42", key: "grove-goldfish-bell", level: 37, x: 3840, y: 2320 },
    ] },
    { id: "s33", key: "grove-timber-sawyer", level: 38, x: 3880, y: 2800, members: [
      { id: "l43", key: "grove-timber-sawyer", level: 38, x: 3880, y: 2800 },
    ] },
    { id: "s34", key: "grove-goldfish-bell", level: 37, x: 4110, y: 2620, members: [
      { id: "l44", key: "grove-goldfish-bell", level: 37, x: 4180, y: 2620 },
      { id: "l45", key: "grove-goldfish-bell", level: 37, x: 4040, y: 2620 },
    ] },
    { id: "s35", key: "grove-goldfish-bell", level: 37, x: 4170, y: 2360, members: [
      { id: "l46", key: "grove-goldfish-bell", level: 37, x: 4100, y: 2360 },
      { id: "l47", key: "grove-goldfish-bell", level: 37, x: 4240, y: 2360 },
    ] },
    { id: "s36", key: "grove-timber-sawyer", level: 39, x: 4450, y: 2320, members: [
      { id: "l48", key: "grove-timber-sawyer", level: 39, x: 4520, y: 2320 },
      { id: "l49", key: "grove-timber-sawyer", level: 39, x: 4380, y: 2320 },
    ] },
    { id: "s37", key: "grove-timber-sawyer", level: 39, x: 4460, y: 2600, members: [
      { id: "l50", key: "grove-timber-sawyer", level: 39, x: 4460, y: 2600 },
    ] },
    { id: "s38", key: "grove-timber-sawyer", level: 39, x: 4940, y: 2400, members: [
      { id: "l51", key: "grove-timber-sawyer", level: 39, x: 4940, y: 2400 },
    ] },
    { id: "s39", key: "grove-amber-cleft", level: 39, x: 6060, y: 2400, members: [
      { id: "l52", key: "grove-amber-cleft", level: 39, x: 6060, y: 2400 },
    ] },
    { id: "s40", key: "grove-amber-cleft", level: 39, x: 6440, y: 2220, members: [
      { id: "l53", key: "grove-amber-cleft", level: 39, x: 6440, y: 2220 },
    ] },
    { id: "s41", key: "grove-birch-whistler", level: 38, x: 660, y: 3520, members: [
      { id: "l54", key: "grove-birch-whistler", level: 38, x: 660, y: 3520 },
    ] },
    { id: "s42", key: "grove-birch-whistler", level: 38, x: 1920, y: 3150, members: [
      { id: "l55", key: "grove-birch-whistler", level: 38, x: 1920, y: 3220 },
      { id: "l56", key: "grove-birch-whistler", level: 38, x: 1920, y: 3080 },
    ] },
    { id: "s43", key: "grove-birch-whistler", level: 38, x: 2880, y: 3140, members: [
      { id: "l57", key: "grove-birch-whistler", level: 38, x: 2880, y: 3140 },
    ] },
    { id: "s44", key: "grove-birch-whistler", level: 38, x: 3160, y: 3320, members: [
      { id: "l58", key: "grove-birch-whistler", level: 38, x: 3160, y: 3320 },
    ] },
    { id: "s45", key: "mill-dew-lynx", level: 35, x: 3410, y: 3060, members: [
      { id: "l59", key: "mill-dew-lynx", level: 35, x: 3480, y: 3060 },
      { id: "l60", key: "mill-dew-lynx", level: 35, x: 3340, y: 3060 },
    ] },
    { id: "s46", key: "grove-birch-whistler", level: 38, x: 3460, y: 3540, members: [
      { id: "l61", key: "grove-birch-whistler", level: 38, x: 3460, y: 3540 },
    ] },
    { id: "s47", key: "grove-timber-sawyer", level: 38, x: 3690, y: 3540, members: [
      { id: "l62", key: "grove-timber-sawyer", level: 38, x: 3760, y: 3540 },
      { id: "l63", key: "grove-timber-sawyer", level: 38, x: 3620, y: 3540 },
    ] },
    { id: "s48", key: "grove-timber-sawyer", level: 38, x: 4120, y: 3540, members: [
      { id: "l64", key: "grove-timber-sawyer", level: 38, x: 4120, y: 3540 },
    ] },
    { id: "s49", key: "grove-timber-sawyer", level: 39, x: 6560, y: 3500, members: [
      { id: "l65", key: "grove-timber-sawyer", level: 39, x: 6560, y: 3500 },
    ] },
    { id: "s50", key: "grove-birch-whistler", level: 38, x: 420, y: 3750, members: [
      { id: "l66", key: "grove-birch-whistler", level: 38, x: 420, y: 3820 },
      { id: "l67", key: "grove-birch-whistler", level: 38, x: 420, y: 3680 },
    ] },
    { id: "s51", key: "grove-birch-whistler", level: 38, x: 730, y: 3820, members: [
      { id: "l68", key: "grove-birch-whistler", level: 38, x: 800, y: 3820 },
      { id: "l69", key: "grove-birch-whistler", level: 38, x: 660, y: 3820 },
    ] },
    { id: "s52", key: "grove-birch-whistler", level: 38, x: 2140, y: 3820, members: [
      { id: "l70", key: "grove-birch-whistler", level: 38, x: 2140, y: 3820 },
    ] },
    { id: "s53", key: "grove-birch-whistler", level: 38, x: 3540, y: 3820, members: [
      { id: "l71", key: "grove-birch-whistler", level: 38, x: 3540, y: 3820 },
    ] },
    { id: "s54", key: "grove-timber-sawyer", level: 38, x: 3840, y: 3820, members: [
      { id: "l72", key: "grove-timber-sawyer", level: 38, x: 3840, y: 3820 },
    ] },
    { id: "s55", key: "grove-timber-sawyer", level: 38, x: 4400, y: 3820, members: [
      { id: "l73", key: "grove-timber-sawyer", level: 38, x: 4400, y: 3820 },
    ] },
    { id: "s56", key: "grove-timber-sawyer", level: 39, x: 4650, y: 3820, members: [
      { id: "l74", key: "grove-timber-sawyer", level: 39, x: 4720, y: 3820 },
      { id: "l75", key: "grove-timber-sawyer", level: 39, x: 4580, y: 3820 },
    ] },
    { id: "s57", key: "grove-timber-sawyer", level: 39, x: 5100, y: 3820, members: [
      { id: "l76", key: "grove-timber-sawyer", level: 39, x: 5100, y: 3820 },
    ] },
    { id: "s58", key: "grove-timber-sawyer", level: 39, x: 6620, y: 3820, members: [
      { id: "l77", key: "grove-timber-sawyer", level: 39, x: 6620, y: 3820 },
    ] },
  ],
  // thunder-plateau-01: 105 ตัว (เดี่ยว 53 · คู่ 26) · รวมกับฝูง 106 = 211
  "thunder-plateau-01": [
    { id: "s1", key: "camp-gale-wheel", level: 29, x: 330, y: 460, members: [
      { id: "l1", key: "camp-gale-wheel", level: 29, x: 330, y: 460 },
    ] },
    { id: "s2", key: "camp-gale-wheel", level: 29, x: 550, y: 300, members: [
      { id: "l2", key: "camp-gale-wheel", level: 29, x: 550, y: 300 },
    ] },
    { id: "s3", key: "camp-gale-wheel", level: 29, x: 850, y: 340, members: [
      { id: "l3", key: "camp-gale-wheel", level: 29, x: 850, y: 340 },
    ] },
    { id: "s4", key: "camp-gale-wheel", level: 29, x: 850, y: 660, members: [
      { id: "l4", key: "camp-gale-wheel", level: 29, x: 850, y: 660 },
    ] },
    { id: "s5", key: "camp-gale-wheel", level: 29, x: 1230, y: 680, members: [
      { id: "l5", key: "camp-gale-wheel", level: 29, x: 1230, y: 680 },
    ] },
    { id: "s6", key: "camp-gale-wheel", level: 29, x: 1240, y: 300, members: [
      { id: "l6", key: "camp-gale-wheel", level: 29, x: 1310, y: 300 },
      { id: "l7", key: "camp-gale-wheel", level: 29, x: 1170, y: 300 },
    ] },
    { id: "s7", key: "camp-gale-wheel", level: 29, x: 1630, y: 560, members: [
      { id: "l8", key: "camp-gale-wheel", level: 29, x: 1630, y: 560 },
    ] },
    { id: "s8", key: "camp-gale-wheel", level: 29, x: 2090, y: 710, members: [
      { id: "l9", key: "camp-gale-wheel", level: 29, x: 2090, y: 780 },
      { id: "l10", key: "camp-gale-wheel", level: 29, x: 2090, y: 640 },
    ] },
    { id: "s9", key: "camp-gale-wheel", level: 29, x: 2270, y: 300, members: [
      { id: "l11", key: "camp-gale-wheel", level: 29, x: 2270, y: 300 },
    ] },
    { id: "s10", key: "camp-provision-rat", level: 27, x: 2450, y: 700, members: [
      { id: "l12", key: "camp-provision-rat", level: 27, x: 2450, y: 700 },
    ] },
    { id: "s11", key: "camp-provision-rat", level: 27, x: 2730, y: 460, members: [
      { id: "l13", key: "camp-provision-rat", level: 27, x: 2730, y: 460 },
    ] },
    { id: "s12", key: "camp-provision-rat", level: 27, x: 3010, y: 470, members: [
      { id: "l14", key: "camp-provision-rat", level: 27, x: 3010, y: 540 },
      { id: "l15", key: "camp-provision-rat", level: 27, x: 3010, y: 400 },
    ] },
    { id: "s13", key: "camp-provision-rat", level: 27, x: 3170, y: 300, members: [
      { id: "l16", key: "camp-provision-rat", level: 27, x: 3170, y: 300 },
    ] },
    { id: "s14", key: "camp-provision-rat", level: 28, x: 4990, y: 300, members: [
      { id: "l17", key: "camp-provision-rat", level: 28, x: 4990, y: 300 },
    ] },
    { id: "s15", key: "mill-shale-gecko", level: 31, x: 5230, y: 400, members: [
      { id: "l18", key: "mill-shale-gecko", level: 31, x: 5230, y: 400 },
    ] },
    { id: "s16", key: "mill-shale-gecko", level: 31, x: 5310, y: 700, members: [
      { id: "l19", key: "mill-shale-gecko", level: 31, x: 5310, y: 700 },
    ] },
    { id: "s17", key: "mill-shale-gecko", level: 31, x: 5540, y: 300, members: [
      { id: "l20", key: "mill-shale-gecko", level: 31, x: 5610, y: 300 },
      { id: "l21", key: "mill-shale-gecko", level: 31, x: 5470, y: 300 },
    ] },
    { id: "s18", key: "mill-shale-gecko", level: 31, x: 5750, y: 600, members: [
      { id: "l22", key: "mill-shale-gecko", level: 31, x: 5750, y: 600 },
    ] },
    { id: "s19", key: "camp-provision-rat", level: 27, x: 3010, y: 860, members: [
      { id: "l23", key: "camp-provision-rat", level: 27, x: 3010, y: 860 },
    ] },
    { id: "s20", key: "camp-provision-rat", level: 28, x: 3950, y: 800, members: [
      { id: "l24", key: "camp-provision-rat", level: 28, x: 3950, y: 800 },
    ] },
    { id: "s21", key: "camp-provision-rat", level: 28, x: 4470, y: 880, members: [
      { id: "l25", key: "camp-provision-rat", level: 28, x: 4470, y: 880 },
    ] },
    { id: "s22", key: "camp-provision-rat", level: 28, x: 4610, y: 1030, members: [
      { id: "l26", key: "camp-provision-rat", level: 28, x: 4610, y: 1100 },
      { id: "l27", key: "camp-provision-rat", level: 28, x: 4610, y: 960 },
    ] },
    { id: "s23", key: "camp-provision-rat", level: 27, x: 4690, y: 1360, members: [
      { id: "l28", key: "camp-provision-rat", level: 27, x: 4690, y: 1360 },
    ] },
    { id: "s24", key: "camp-provision-rat", level: 28, x: 4840, y: 880, members: [
      { id: "l29", key: "camp-provision-rat", level: 28, x: 4770, y: 880 },
      { id: "l30", key: "camp-provision-rat", level: 28, x: 4910, y: 880 },
    ] },
    { id: "s25", key: "mill-shale-gecko", level: 31, x: 5010, y: 1220, members: [
      { id: "l31", key: "mill-shale-gecko", level: 31, x: 5010, y: 1220 },
    ] },
    { id: "s26", key: "mill-shale-gecko", level: 31, x: 5370, y: 1110, members: [
      { id: "l32", key: "mill-shale-gecko", level: 31, x: 5370, y: 1180 },
      { id: "l33", key: "mill-shale-gecko", level: 31, x: 5370, y: 1040 },
    ] },
    { id: "s27", key: "mill-shale-gecko", level: 31, x: 5570, y: 800, members: [
      { id: "l34", key: "mill-shale-gecko", level: 31, x: 5570, y: 800 },
    ] },
    { id: "s28", key: "mill-shale-gecko", level: 31, x: 5810, y: 920, members: [
      { id: "l35", key: "mill-shale-gecko", level: 31, x: 5810, y: 920 },
    ] },
    { id: "s29", key: "mill-shale-gecko", level: 32, x: 6410, y: 1350, members: [
      { id: "l36", key: "mill-shale-gecko", level: 32, x: 6410, y: 1280 },
      { id: "l37", key: "mill-shale-gecko", level: 32, x: 6410, y: 1420 },
    ] },
    { id: "s30", key: "camp-gale-wheel", level: 30, x: 470, y: 1560, members: [
      { id: "l38", key: "camp-gale-wheel", level: 30, x: 470, y: 1560 },
    ] },
    { id: "s31", key: "camp-gale-wheel", level: 30, x: 2070, y: 1540, members: [
      { id: "l39", key: "camp-gale-wheel", level: 30, x: 2070, y: 1540 },
    ] },
    { id: "s32", key: "camp-gale-wheel", level: 30, x: 2290, y: 1880, members: [
      { id: "l40", key: "camp-gale-wheel", level: 30, x: 2290, y: 1880 },
    ] },
    { id: "s33", key: "camp-red-bluff-bison", level: 30, x: 2660, y: 1960, members: [
      { id: "l41", key: "camp-red-bluff-bison", level: 30, x: 2730, y: 1960 },
      { id: "l42", key: "camp-red-bluff-bison", level: 30, x: 2590, y: 1960 },
    ] },
    { id: "s34", key: "camp-red-bluff-bison", level: 30, x: 4580, y: 1880, members: [
      { id: "l43", key: "camp-red-bluff-bison", level: 30, x: 4510, y: 1880 },
      { id: "l44", key: "camp-red-bluff-bison", level: 30, x: 4650, y: 1880 },
    ] },
    { id: "s35", key: "camp-coal-pot", level: 30, x: 4950, y: 1790, members: [
      { id: "l45", key: "camp-coal-pot", level: 30, x: 4950, y: 1860 },
      { id: "l46", key: "camp-coal-pot", level: 30, x: 4950, y: 1720 },
    ] },
    { id: "s36", key: "mill-shale-gecko", level: 31, x: 5110, y: 1600, members: [
      { id: "l47", key: "mill-shale-gecko", level: 31, x: 5110, y: 1600 },
    ] },
    { id: "s37", key: "camp-coal-pot", level: 30, x: 5480, y: 1920, members: [
      { id: "l48", key: "camp-coal-pot", level: 30, x: 5550, y: 1920 },
      { id: "l49", key: "camp-coal-pot", level: 30, x: 5410, y: 1920 },
    ] },
    { id: "s38", key: "camp-coal-pot", level: 30, x: 5820, y: 1960, members: [
      { id: "l50", key: "camp-coal-pot", level: 30, x: 5890, y: 1960 },
      { id: "l51", key: "camp-coal-pot", level: 30, x: 5750, y: 1960 },
    ] },
    { id: "s39", key: "camp-coal-pot", level: 30, x: 6270, y: 2040, members: [
      { id: "l52", key: "camp-coal-pot", level: 30, x: 6270, y: 2040 },
    ] },
    { id: "s40", key: "mill-shale-gecko", level: 32, x: 6710, y: 1460, members: [
      { id: "l53", key: "mill-shale-gecko", level: 32, x: 6710, y: 1460 },
    ] },
    { id: "s41", key: "camp-pollen-maw", level: 29, x: 330, y: 2700, members: [
      { id: "l54", key: "camp-pollen-maw", level: 29, x: 330, y: 2700 },
    ] },
    { id: "s42", key: "camp-pollen-maw", level: 29, x: 360, y: 2360, members: [
      { id: "l55", key: "camp-pollen-maw", level: 29, x: 390, y: 2300 },
      { id: "l56", key: "camp-pollen-maw", level: 29, x: 330, y: 2420 },
    ] },
    { id: "s43", key: "camp-pollen-maw", level: 28, x: 730, y: 2720, members: [
      { id: "l57", key: "camp-pollen-maw", level: 28, x: 730, y: 2720 },
    ] },
    { id: "s44", key: "camp-pollen-maw", level: 29, x: 830, y: 2310, members: [
      { id: "l58", key: "camp-pollen-maw", level: 29, x: 830, y: 2380 },
      { id: "l59", key: "camp-pollen-maw", level: 29, x: 830, y: 2240 },
    ] },
    { id: "s45", key: "camp-pollen-maw", level: 28, x: 940, y: 2700, members: [
      { id: "l60", key: "camp-pollen-maw", level: 28, x: 1010, y: 2700 },
      { id: "l61", key: "camp-pollen-maw", level: 28, x: 870, y: 2700 },
    ] },
    { id: "s46", key: "camp-pollen-maw", level: 29, x: 2090, y: 2250, members: [
      { id: "l62", key: "camp-pollen-maw", level: 29, x: 2030, y: 2280 },
      { id: "l63", key: "camp-pollen-maw", level: 29, x: 2150, y: 2220 },
    ] },
    { id: "s47", key: "camp-red-bluff-bison", level: 30, x: 3270, y: 2500, members: [
      { id: "l64", key: "camp-red-bluff-bison", level: 30, x: 3270, y: 2500 },
    ] },
    { id: "s48", key: "camp-red-bluff-bison", level: 30, x: 3330, y: 2160, members: [
      { id: "l65", key: "camp-red-bluff-bison", level: 30, x: 3330, y: 2160 },
    ] },
    { id: "s49", key: "camp-red-bluff-bison", level: 30, x: 3610, y: 2160, members: [
      { id: "l66", key: "camp-red-bluff-bison", level: 30, x: 3610, y: 2160 },
    ] },
    { id: "s50", key: "camp-red-bluff-bison", level: 30, x: 3630, y: 2480, members: [
      { id: "l67", key: "camp-red-bluff-bison", level: 30, x: 3630, y: 2480 },
    ] },
    { id: "s51", key: "camp-red-bluff-bison", level: 30, x: 3660, y: 2760, members: [
      { id: "l68", key: "camp-red-bluff-bison", level: 30, x: 3730, y: 2760 },
      { id: "l69", key: "camp-red-bluff-bison", level: 30, x: 3590, y: 2760 },
    ] },
    { id: "s52", key: "camp-red-bluff-bison", level: 30, x: 3910, y: 2560, members: [
      { id: "l70", key: "camp-red-bluff-bison", level: 30, x: 3910, y: 2560 },
    ] },
    { id: "s53", key: "camp-red-bluff-bison", level: 30, x: 3920, y: 2300, members: [
      { id: "l71", key: "camp-red-bluff-bison", level: 30, x: 3850, y: 2300 },
      { id: "l72", key: "camp-red-bluff-bison", level: 30, x: 3990, y: 2300 },
    ] },
    { id: "s54", key: "camp-red-bluff-bison", level: 31, x: 4190, y: 2760, members: [
      { id: "l73", key: "camp-red-bluff-bison", level: 31, x: 4190, y: 2760 },
    ] },
    { id: "s55", key: "camp-red-bluff-bison", level: 31, x: 4210, y: 2460, members: [
      { id: "l74", key: "camp-red-bluff-bison", level: 31, x: 4210, y: 2460 },
    ] },
    { id: "s56", key: "camp-red-bluff-bison", level: 30, x: 4320, y: 2200, members: [
      { id: "l75", key: "camp-red-bluff-bison", level: 30, x: 4250, y: 2200 },
      { id: "l76", key: "camp-red-bluff-bison", level: 30, x: 4390, y: 2200 },
    ] },
    { id: "s57", key: "camp-red-bluff-bison", level: 31, x: 4470, y: 2360, members: [
      { id: "l77", key: "camp-red-bluff-bison", level: 31, x: 4470, y: 2360 },
    ] },
    { id: "s58", key: "camp-red-bluff-bison", level: 31, x: 4710, y: 2180, members: [
      { id: "l78", key: "camp-red-bluff-bison", level: 31, x: 4710, y: 2180 },
    ] },
    { id: "s59", key: "camp-coal-pot", level: 30, x: 5010, y: 2160, members: [
      { id: "l79", key: "camp-coal-pot", level: 30, x: 5010, y: 2160 },
    ] },
    { id: "s60", key: "camp-coal-pot", level: 30, x: 6070, y: 2310, members: [
      { id: "l80", key: "camp-coal-pot", level: 30, x: 6070, y: 2380 },
      { id: "l81", key: "camp-coal-pot", level: 30, x: 6070, y: 2240 },
    ] },
    { id: "s61", key: "mill-shale-gecko", level: 32, x: 6790, y: 2220, members: [
      { id: "l82", key: "mill-shale-gecko", level: 32, x: 6790, y: 2220 },
    ] },
    { id: "s62", key: "camp-pollen-maw", level: 28, x: 330, y: 3360, members: [
      { id: "l83", key: "camp-pollen-maw", level: 28, x: 330, y: 3360 },
    ] },
    { id: "s63", key: "camp-pollen-maw", level: 28, x: 570, y: 3040, members: [
      { id: "l84", key: "camp-pollen-maw", level: 28, x: 570, y: 3040 },
    ] },
    { id: "s64", key: "camp-pollen-maw", level: 28, x: 630, y: 3230, members: [
      { id: "l85", key: "camp-pollen-maw", level: 28, x: 630, y: 3300 },
      { id: "l86", key: "camp-pollen-maw", level: 28, x: 630, y: 3160 },
    ] },
    { id: "s65", key: "camp-pollen-maw", level: 28, x: 1010, y: 3000, members: [
      { id: "l87", key: "camp-pollen-maw", level: 28, x: 1010, y: 3000 },
    ] },
    { id: "s66", key: "camp-red-bluff-bison", level: 31, x: 2970, y: 3140, members: [
      { id: "l88", key: "camp-red-bluff-bison", level: 31, x: 2970, y: 3140 },
    ] },
    { id: "s67", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 3240, members: [
      { id: "l89", key: "camp-red-bluff-bison", level: 31, x: 3270, y: 3240 },
    ] },
    { id: "s68", key: "camp-red-bluff-bison", level: 30, x: 3310, y: 2940, members: [
      { id: "l90", key: "camp-red-bluff-bison", level: 30, x: 3310, y: 2940 },
    ] },
    { id: "s69", key: "camp-red-bluff-bison", level: 31, x: 3530, y: 3280, members: [
      { id: "l91", key: "camp-red-bluff-bison", level: 31, x: 3530, y: 3280 },
    ] },
    { id: "s70", key: "camp-coal-pot", level: 30, x: 6230, y: 3190, members: [
      { id: "l92", key: "camp-coal-pot", level: 30, x: 6270, y: 3240 },
      { id: "l93", key: "camp-coal-pot", level: 30, x: 6190, y: 3140 },
    ] },
    { id: "s71", key: "camp-coal-pot", level: 30, x: 6790, y: 3080, members: [
      { id: "l94", key: "camp-coal-pot", level: 30, x: 6790, y: 3080 },
    ] },
    { id: "s72", key: "camp-pollen-maw", level: 29, x: 510, y: 3610, members: [
      { id: "l95", key: "camp-pollen-maw", level: 29, x: 510, y: 3680 },
      { id: "l96", key: "camp-pollen-maw", level: 29, x: 510, y: 3540 },
    ] },
    { id: "s73", key: "camp-pollen-maw", level: 29, x: 1630, y: 3680, members: [
      { id: "l97", key: "camp-pollen-maw", level: 29, x: 1630, y: 3680 },
    ] },
    { id: "s74", key: "camp-pollen-maw", level: 29, x: 2110, y: 3610, members: [
      { id: "l98", key: "camp-pollen-maw", level: 29, x: 2110, y: 3680 },
      { id: "l99", key: "camp-pollen-maw", level: 29, x: 2110, y: 3540 },
    ] },
    { id: "s75", key: "camp-pollen-maw", level: 29, x: 2460, y: 3600, members: [
      { id: "l100", key: "camp-pollen-maw", level: 29, x: 2530, y: 3600 },
      { id: "l101", key: "camp-pollen-maw", level: 29, x: 2390, y: 3600 },
    ] },
    { id: "s76", key: "camp-red-bluff-bison", level: 31, x: 3510, y: 3680, members: [
      { id: "l102", key: "camp-red-bluff-bison", level: 31, x: 3510, y: 3680 },
    ] },
    { id: "s77", key: "camp-coal-pot", level: 30, x: 5530, y: 3680, members: [
      { id: "l103", key: "camp-coal-pot", level: 30, x: 5530, y: 3680 },
    ] },
    { id: "s78", key: "camp-coal-pot", level: 30, x: 5810, y: 3640, members: [
      { id: "l104", key: "camp-coal-pot", level: 30, x: 5810, y: 3640 },
    ] },
    { id: "s79", key: "camp-coal-pot", level: 30, x: 6110, y: 3680, members: [
      { id: "l105", key: "camp-coal-pot", level: 30, x: 6110, y: 3680 },
    ] },
  ],
};
