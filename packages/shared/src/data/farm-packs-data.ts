// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน หรือจุดของ Codex เปลี่ยน
// ฝูงมอนของแมพฟาร์ม: แต่ละฝูง 3–5 ตัว · จุดเดิมของ Codex ใช้รหัสเดิม (ชนิด เลเวลเดิม) · ตัวใหม่ x1, x2, ...
// ห้องอ่านผ่าน farm-crowd.ts (ตัวใหม่ = sites · จุดเดิม = moved) · กติกาและตัววางอยู่ farm-packs.ts
import type { Pack } from "./field-packs.ts";

export const FARM_PACKS: Readonly<Record<string, readonly Pack[]>> = {
  // amber-root-01: 98 ตัว (จุดเดิมของ Codex 38 + ตัวใหม่ 60) ใน 28 ฝูง · 3 ตัว × 15 · 4 ตัว × 12 · 5 ตัว × 1
  "amber-root-01": [
    { id: "p1", key: "grove-cinder-stag", level: 41, x: 3340, y: 603, members: [
      { id: "x1", key: "grove-cinder-stag", level: 41, x: 3300, y: 570 },
      { id: "x2", key: "grove-cinder-stag", level: 41, x: 3400, y: 570 },
      { id: "x3", key: "grove-cinder-stag", level: 41, x: 3320, y: 670 },
    ] },
    { id: "p2", key: "grove-birch-whistler", level: 40, x: 7650, y: 635, members: [
      { id: "x4", key: "grove-birch-whistler", level: 40, x: 7700, y: 650 },
      { id: "x5", key: "grove-birch-whistler", level: 40, x: 7640, y: 570 },
      { id: "x6", key: "grove-birch-whistler", level: 40, x: 7720, y: 750 },
      { id: "x7", key: "grove-birch-whistler", level: 40, x: 7540, y: 570 },
    ] },
    { id: "p3", key: "grove-cinder-stag", level: 40, x: 1133, y: 970, members: [
      { id: "x8", key: "grove-cinder-stag", level: 40, x: 1100, y: 1010 },
      { id: "x9", key: "grove-cinder-stag", level: 40, x: 1100, y: 910 },
      { id: "x10", key: "grove-cinder-stag", level: 40, x: 1200, y: 990 },
    ] },
    { id: "p4", key: "grove-cinder-stag", level: 39, x: 1487, y: 1270, members: [
      { id: "hollow.grove-cinder-stag.39-2", key: "grove-cinder-stag", level: 39, x: 1540, y: 1290 },
      { id: "hollow.grove-cinder-stag.39-1", key: "grove-cinder-stag", level: 39, x: 1480, y: 1210 },
      { id: "hollow.grove-cinder-stag.40-1", key: "grove-cinder-stag", level: 40, x: 1440, y: 1310 },
    ] },
    { id: "p5", key: "grove-cinder-stag", level: 40, x: 1980, y: 1083, members: [
      { id: "hollow.grove-cinder-stag.41-2", key: "grove-cinder-stag", level: 41, x: 2020, y: 1050 },
      { id: "hollow.grove-cinder-stag.41-1", key: "grove-cinder-stag", level: 41, x: 1920, y: 1050 },
      { id: "hollow.grove-cinder-stag.40-2", key: "grove-cinder-stag", level: 40, x: 2000, y: 1150 },
    ] },
    { id: "p6", key: "grove-heartroot-wraith", level: 41, x: 4540, y: 1363, members: [
      { id: "x11", key: "grove-heartroot-wraith", level: 41, x: 4580, y: 1330 },
      { id: "x12", key: "grove-heartroot-wraith", level: 41, x: 4480, y: 1330 },
      { id: "x13", key: "grove-heartroot-wraith", level: 41, x: 4560, y: 1430 },
    ] },
    { id: "p7", key: "grove-birch-whistler", level: 39, x: 5450, y: 950, members: [
      { id: "x14", key: "grove-birch-whistler", level: 39, x: 5500, y: 1010 },
      { id: "x15", key: "grove-birch-whistler", level: 39, x: 5500, y: 910 },
      { id: "x16", key: "grove-birch-whistler", level: 39, x: 5400, y: 990 },
      { id: "x17", key: "grove-birch-whistler", level: 39, x: 5400, y: 890 },
    ] },
    { id: "p8", key: "grove-birch-whistler", level: 38, x: 6250, y: 1360, members: [
      { id: "hollow.grove-birch-whistler.38-1", key: "grove-birch-whistler", level: 38, x: 6340, y: 1370 },
      { id: "hollow.grove-birch-whistler.39-1", key: "grove-birch-whistler", level: 39, x: 6260, y: 1310 },
      { id: "hollow.grove-birch-whistler.38-2", key: "grove-birch-whistler", level: 38, x: 6240, y: 1410 },
      { id: "hollow.grove-birch-whistler.39-2", key: "grove-birch-whistler", level: 39, x: 6160, y: 1350 },
    ] },
    { id: "p9", key: "grove-birch-whistler", level: 40, x: 7253, y: 1130, members: [
      { id: "hollow.grove-birch-whistler.40-1", key: "grove-birch-whistler", level: 40, x: 7220, y: 1170 },
      { id: "x18", key: "grove-birch-whistler", level: 40, x: 7220, y: 1070 },
      { id: "hollow.grove-birch-whistler.40-2", key: "grove-birch-whistler", level: 40, x: 7320, y: 1150 },
    ] },
    { id: "p10", key: "grove-cinder-stag", level: 40, x: 1453, y: 1970, members: [
      { id: "x19", key: "grove-cinder-stag", level: 40, x: 1420, y: 2010 },
      { id: "x20", key: "grove-cinder-stag", level: 40, x: 1420, y: 1910 },
      { id: "x21", key: "grove-cinder-stag", level: 40, x: 1520, y: 1990 },
    ] },
    { id: "p11", key: "grove-cinder-stag", level: 40, x: 2500, y: 1883, members: [
      { id: "x22", key: "grove-cinder-stag", level: 40, x: 2460, y: 1850 },
      { id: "x23", key: "grove-cinder-stag", level: 40, x: 2560, y: 1850 },
      { id: "x24", key: "grove-cinder-stag", level: 40, x: 2480, y: 1950 },
    ] },
    { id: "p12", key: "grove-heartroot-wraith", level: 41, x: 3627, y: 1690, members: [
      { id: "x25", key: "grove-heartroot-wraith", level: 41, x: 3660, y: 1730 },
      { id: "x26", key: "grove-heartroot-wraith", level: 41, x: 3660, y: 1630 },
      { id: "x27", key: "grove-heartroot-wraith", level: 41, x: 3560, y: 1710 },
    ] },
    { id: "p13", key: "grove-birch-whistler", level: 39, x: 5420, y: 1840, members: [
      { id: "x28", key: "grove-birch-whistler", level: 39, x: 5460, y: 1850 },
      { id: "x29", key: "grove-birch-whistler", level: 39, x: 5460, y: 1750 },
      { id: "x30", key: "grove-birch-whistler", level: 39, x: 5360, y: 1830 },
      { id: "x31", key: "grove-birch-whistler", level: 39, x: 5400, y: 1930 },
    ] },
    { id: "p14", key: "grove-timber-sawyer", level: 37, x: 7440, y: 1800, members: [
      { id: "hollow.grove-timber-sawyer.37-1", key: "grove-timber-sawyer", level: 37, x: 7420, y: 1850 },
      { id: "hollow.grove-timber-sawyer.38-1", key: "grove-timber-sawyer", level: 38, x: 7360, y: 1770 },
      { id: "hollow.grove-timber-sawyer.38-2", key: "grove-timber-sawyer", level: 38, x: 7460, y: 1750 },
      { id: "hollow.grove-timber-sawyer.37-2", key: "grove-timber-sawyer", level: 37, x: 7520, y: 1830 },
    ] },
    { id: "p15", key: "grove-goldfish-bell", level: 37, x: 1320, y: 2758, members: [
      { id: "x32", key: "grove-goldfish-bell", level: 37, x: 1300, y: 2810 },
      { id: "x33", key: "grove-goldfish-bell", level: 37, x: 1300, y: 2710 },
      { id: "x34", key: "grove-goldfish-bell", level: 37, x: 1200, y: 2790 },
      { id: "x35", key: "grove-goldfish-bell", level: 37, x: 1400, y: 2790 },
      { id: "x36", key: "grove-goldfish-bell", level: 37, x: 1400, y: 2690 },
    ] },
    { id: "p16", key: "grove-heartroot-wraith", level: 40, x: 3787, y: 2650, members: [
      { id: "x37", key: "grove-heartroot-wraith", level: 40, x: 3820, y: 2690 },
      { id: "x38", key: "grove-heartroot-wraith", level: 40, x: 3820, y: 2590 },
      { id: "x39", key: "grove-heartroot-wraith", level: 40, x: 3720, y: 2670 },
    ] },
    { id: "p17", key: "grove-heartroot-wraith", level: 40, x: 4773, y: 2290, members: [
      { id: "hollow.grove-heartroot-wraith.40-1", key: "grove-heartroot-wraith", level: 40, x: 4740, y: 2330 },
      { id: "hollow.grove-heartroot-wraith.41-1", key: "grove-heartroot-wraith", level: 41, x: 4740, y: 2230 },
      { id: "hollow.grove-heartroot-wraith.42-1", key: "grove-heartroot-wraith", level: 42, x: 4840, y: 2310 },
    ] },
    { id: "p18", key: "grove-timber-sawyer", level: 38, x: 6130, y: 2230, members: [
      { id: "x40", key: "grove-timber-sawyer", level: 38, x: 6180, y: 2290 },
      { id: "x41", key: "grove-timber-sawyer", level: 38, x: 6180, y: 2190 },
      { id: "x42", key: "grove-timber-sawyer", level: 38, x: 6080, y: 2270 },
      { id: "x43", key: "grove-timber-sawyer", level: 38, x: 6080, y: 2170 },
    ] },
    { id: "p19", key: "grove-goldfish-bell", level: 38, x: 770, y: 3480, members: [
      { id: "x44", key: "grove-goldfish-bell", level: 38, x: 780, y: 3450 },
      { id: "x45", key: "grove-goldfish-bell", level: 38, x: 780, y: 3350 },
      { id: "x46", key: "grove-goldfish-bell", level: 38, x: 720, y: 3530 },
      { id: "x47", key: "grove-goldfish-bell", level: 38, x: 800, y: 3590 },
    ] },
    { id: "p20", key: "grove-goldfish-bell", level: 36, x: 2240, y: 3220, members: [
      { id: "hollow.grove-goldfish-bell.37-1", key: "grove-goldfish-bell", level: 37, x: 2180, y: 3170 },
      { id: "hollow.grove-goldfish-bell.37-2", key: "grove-goldfish-bell", level: 37, x: 2280, y: 3170 },
      { id: "hollow.grove-goldfish-bell.36-1", key: "grove-goldfish-bell", level: 36, x: 2200, y: 3270 },
      { id: "hollow.grove-goldfish-bell.36-2", key: "grove-goldfish-bell", level: 36, x: 2300, y: 3270 },
    ] },
    { id: "p21", key: "grove-goldfish-bell", level: 36, x: 2890, y: 3290, members: [
      { id: "x48", key: "grove-goldfish-bell", level: 36, x: 2900, y: 3250 },
      { id: "x49", key: "grove-goldfish-bell", level: 36, x: 2800, y: 3250 },
      { id: "x50", key: "grove-goldfish-bell", level: 36, x: 2880, y: 3350 },
      { id: "x51", key: "grove-goldfish-bell", level: 36, x: 2980, y: 3310 },
    ] },
    { id: "p22", key: "grove-heartroot-wraith", level: 40, x: 4747, y: 2890, members: [
      { id: "hollow.grove-heartroot-wraith.42-2", key: "grove-heartroot-wraith", level: 42, x: 4780, y: 2930 },
      { id: "hollow.grove-heartroot-wraith.40-2", key: "grove-heartroot-wraith", level: 40, x: 4780, y: 2830 },
      { id: "hollow.grove-heartroot-wraith.41-2", key: "grove-heartroot-wraith", level: 41, x: 4680, y: 2910 },
    ] },
    { id: "p23", key: "grove-amber-cleft", level: 36, x: 6020, y: 3440, members: [
      { id: "hollow.grove-amber-cleft.36-1", key: "grove-amber-cleft", level: 36, x: 6060, y: 3450 },
      { id: "hollow.grove-amber-cleft.37-1", key: "grove-amber-cleft", level: 37, x: 6060, y: 3350 },
      { id: "hollow.grove-amber-cleft.37-2", key: "grove-amber-cleft", level: 37, x: 5960, y: 3430 },
      { id: "hollow.grove-amber-cleft.36-2", key: "grove-amber-cleft", level: 36, x: 6000, y: 3530 },
    ] },
    { id: "p24", key: "grove-amber-cleft", level: 38, x: 6190, y: 2925, members: [
      { id: "hollow.grove-amber-cleft.39-1", key: "grove-amber-cleft", level: 39, x: 6220, y: 2890 },
      { id: "hollow.grove-amber-cleft.38-1", key: "grove-amber-cleft", level: 38, x: 6320, y: 2890 },
      { id: "hollow.grove-amber-cleft.38-2", key: "grove-amber-cleft", level: 38, x: 6160, y: 2970 },
      { id: "hollow.grove-amber-cleft.39-2", key: "grove-amber-cleft", level: 39, x: 6060, y: 2950 },
    ] },
    { id: "p25", key: "grove-timber-sawyer", level: 39, x: 7490, y: 3280, members: [
      { id: "hollow.grove-timber-sawyer.39-2", key: "grove-timber-sawyer", level: 39, x: 7540, y: 3290 },
      { id: "hollow.grove-timber-sawyer.39-1", key: "grove-timber-sawyer", level: 39, x: 7540, y: 3190 },
      { id: "x52", key: "grove-timber-sawyer", level: 39, x: 7440, y: 3270 },
      { id: "x53", key: "grove-timber-sawyer", level: 39, x: 7440, y: 3370 },
    ] },
    { id: "p26", key: "grove-goldfish-bell", level: 38, x: 2533, y: 3690, members: [
      { id: "hollow.grove-goldfish-bell.38-1", key: "grove-goldfish-bell", level: 38, x: 2500, y: 3730 },
      { id: "hollow.grove-goldfish-bell.38-2", key: "grove-goldfish-bell", level: 38, x: 2500, y: 3630 },
      { id: "x54", key: "grove-goldfish-bell", level: 38, x: 2600, y: 3710 },
    ] },
    { id: "p27", key: "grove-heartroot-wraith", level: 40, x: 3827, y: 3650, members: [
      { id: "x55", key: "grove-heartroot-wraith", level: 40, x: 3860, y: 3690 },
      { id: "x56", key: "grove-heartroot-wraith", level: 40, x: 3860, y: 3590 },
      { id: "x57", key: "grove-heartroot-wraith", level: 40, x: 3760, y: 3670 },
    ] },
    { id: "p28", key: "grove-heartroot-wraith", level: 40, x: 5013, y: 3770, members: [
      { id: "x58", key: "grove-heartroot-wraith", level: 40, x: 4980, y: 3810 },
      { id: "x59", key: "grove-heartroot-wraith", level: 40, x: 4980, y: 3710 },
      { id: "x60", key: "grove-heartroot-wraith", level: 40, x: 5080, y: 3790 },
    ] },
  ],
  // caravan-camp-01: 97 ตัว (จุดเดิมของ Codex 38 + ตัวใหม่ 59) ใน 28 ฝูง · 3 ตัว × 16 · 4 ตัว × 11 · 5 ตัว × 1
  "caravan-camp-01": [
    { id: "p1", key: "camp-provision-rat", level: 26, x: 770, y: 600, members: [
      { id: "x1", key: "camp-provision-rat", level: 26, x: 760, y: 560 },
      { id: "x2", key: "camp-provision-rat", level: 26, x: 860, y: 560 },
      { id: "x3", key: "camp-provision-rat", level: 26, x: 780, y: 660 },
      { id: "x4", key: "camp-provision-rat", level: 26, x: 680, y: 620 },
    ] },
    { id: "p2", key: "camp-gale-wheel", level: 30, x: 4880, y: 593, members: [
      { id: "x5", key: "camp-gale-wheel", level: 30, x: 4920, y: 560 },
      { id: "x6", key: "camp-gale-wheel", level: 30, x: 4820, y: 560 },
      { id: "x7", key: "camp-gale-wheel", level: 30, x: 4900, y: 660 },
    ] },
    { id: "p3", key: "camp-undertow", level: 26, x: 1900, y: 1095, members: [
      { id: "hollow.camp-undertow.26-2", key: "camp-undertow", level: 26, x: 1880, y: 1120 },
      { id: "hollow.camp-undertow.26-1", key: "camp-undertow", level: 26, x: 1820, y: 1040 },
      { id: "hollow.camp-undertow.27-2", key: "camp-undertow", level: 27, x: 1940, y: 1040 },
      { id: "hollow.camp-undertow.27-1", key: "camp-undertow", level: 27, x: 1960, y: 1180 },
    ] },
    { id: "p4", key: "camp-undertow", level: 28, x: 2640, y: 880, members: [
      { id: "hollow.camp-undertow.29-1", key: "camp-undertow", level: 29, x: 2640, y: 840 },
      { id: "hollow.camp-undertow.29-2", key: "camp-undertow", level: 29, x: 2740, y: 840 },
      { id: "hollow.camp-undertow.28-2", key: "camp-undertow", level: 28, x: 2640, y: 940 },
      { id: "hollow.camp-undertow.28-1", key: "camp-undertow", level: 28, x: 2540, y: 900 },
    ] },
    { id: "p5", key: "camp-undertow", level: 27, x: 2950, y: 1220, members: [
      { id: "x8", key: "camp-undertow", level: 27, x: 3000, y: 1280 },
      { id: "x9", key: "camp-undertow", level: 27, x: 3000, y: 1180 },
      { id: "x10", key: "camp-undertow", level: 27, x: 2900, y: 1260 },
      { id: "x11", key: "camp-undertow", level: 27, x: 2900, y: 1160 },
    ] },
    { id: "p6", key: "camp-coal-pot", level: 30, x: 3587, y: 1300, members: [
      { id: "hollow.camp-coal-pot.30-2", key: "camp-coal-pot", level: 30, x: 3640, y: 1320 },
      { id: "x12", key: "camp-coal-pot", level: 30, x: 3580, y: 1240 },
      { id: "hollow.camp-coal-pot.30-1", key: "camp-coal-pot", level: 30, x: 3540, y: 1340 },
    ] },
    { id: "p7", key: "camp-gale-wheel", level: 30, x: 7047, y: 1280, members: [
      { id: "hollow.camp-gale-wheel.31-1", key: "camp-gale-wheel", level: 31, x: 7080, y: 1320 },
      { id: "hollow.camp-gale-wheel.31-2", key: "camp-gale-wheel", level: 31, x: 7080, y: 1220 },
      { id: "hollow.camp-gale-wheel.30-2", key: "camp-gale-wheel", level: 30, x: 6980, y: 1300 },
    ] },
    { id: "p8", key: "camp-gale-wheel", level: 31, x: 7580, y: 1013, members: [
      { id: "x13", key: "camp-gale-wheel", level: 31, x: 7600, y: 960 },
      { id: "x14", key: "camp-gale-wheel", level: 31, x: 7520, y: 1020 },
      { id: "x15", key: "camp-gale-wheel", level: 31, x: 7620, y: 1060 },
    ] },
    { id: "p9", key: "camp-provision-rat", level: 26, x: 1130, y: 1940, members: [
      { id: "hollow.camp-provision-rat.26-1", key: "camp-provision-rat", level: 26, x: 1080, y: 2000 },
      { id: "hollow.camp-provision-rat.27-1", key: "camp-provision-rat", level: 27, x: 1080, y: 1900 },
      { id: "hollow.camp-provision-rat.26-2", key: "camp-provision-rat", level: 26, x: 1180, y: 1980 },
      { id: "hollow.camp-provision-rat.27-2", key: "camp-provision-rat", level: 27, x: 1180, y: 1880 },
    ] },
    { id: "p10", key: "camp-coal-pot", level: 29, x: 4430, y: 1820, members: [
      { id: "x16", key: "camp-coal-pot", level: 29, x: 4480, y: 1880 },
      { id: "x17", key: "camp-coal-pot", level: 29, x: 4480, y: 1780 },
      { id: "x18", key: "camp-coal-pot", level: 29, x: 4380, y: 1860 },
      { id: "x19", key: "camp-coal-pot", level: 29, x: 4380, y: 1760 },
    ] },
    { id: "p11", key: "camp-gale-wheel", level: 30, x: 5493, y: 1500, members: [
      { id: "x20", key: "camp-gale-wheel", level: 30, x: 5440, y: 1520 },
      { id: "x21", key: "camp-gale-wheel", level: 30, x: 5500, y: 1440 },
      { id: "x22", key: "camp-gale-wheel", level: 30, x: 5540, y: 1540 },
    ] },
    { id: "p12", key: "camp-gale-wheel", level: 29, x: 6533, y: 1460, members: [
      { id: "hollow.camp-gale-wheel.29-1", key: "camp-gale-wheel", level: 29, x: 6480, y: 1480 },
      { id: "hollow.camp-gale-wheel.30-1", key: "camp-gale-wheel", level: 30, x: 6540, y: 1400 },
      { id: "hollow.camp-gale-wheel.29-2", key: "camp-gale-wheel", level: 29, x: 6580, y: 1500 },
    ] },
    { id: "p13", key: "camp-provision-rat", level: 28, x: 1287, y: 2680, members: [
      { id: "hollow.camp-provision-rat.28-2", key: "camp-provision-rat", level: 28, x: 1320, y: 2720 },
      { id: "hollow.camp-provision-rat.28-1", key: "camp-provision-rat", level: 28, x: 1320, y: 2620 },
      { id: "x23", key: "camp-provision-rat", level: 28, x: 1220, y: 2700 },
    ] },
    { id: "p14", key: "camp-pollen-maw", level: 28, x: 2055, y: 2540, members: [
      { id: "x24", key: "camp-pollen-maw", level: 28, x: 2080, y: 2560 },
      { id: "x25", key: "camp-pollen-maw", level: 28, x: 2000, y: 2500 },
      { id: "x26", key: "camp-pollen-maw", level: 28, x: 1980, y: 2600 },
      { id: "x27", key: "camp-pollen-maw", level: 28, x: 2160, y: 2500 },
    ] },
    { id: "p15", key: "camp-coal-pot", level: 28, x: 3390, y: 2740, members: [
      { id: "hollow.camp-coal-pot.29-2", key: "camp-coal-pot", level: 29, x: 3440, y: 2800 },
      { id: "hollow.camp-coal-pot.28-2", key: "camp-coal-pot", level: 28, x: 3440, y: 2700 },
      { id: "hollow.camp-coal-pot.29-1", key: "camp-coal-pot", level: 29, x: 3340, y: 2780 },
      { id: "hollow.camp-coal-pot.28-1", key: "camp-coal-pot", level: 28, x: 3340, y: 2680 },
    ] },
    { id: "p16", key: "camp-coal-pot", level: 29, x: 4767, y: 2720, members: [
      { id: "x28", key: "camp-coal-pot", level: 29, x: 4800, y: 2760 },
      { id: "x29", key: "camp-coal-pot", level: 29, x: 4800, y: 2660 },
      { id: "x30", key: "camp-coal-pot", level: 29, x: 4700, y: 2740 },
    ] },
    { id: "p17", key: "camp-red-bluff-bison", level: 32, x: 5960, y: 2673, members: [
      { id: "x31", key: "camp-red-bluff-bison", level: 32, x: 6000, y: 2640 },
      { id: "x32", key: "camp-red-bluff-bison", level: 32, x: 5900, y: 2640 },
      { id: "x33", key: "camp-red-bluff-bison", level: 32, x: 5980, y: 2740 },
    ] },
    { id: "p18", key: "camp-red-bluff-bison", level: 31, x: 7080, y: 2713, members: [
      { id: "x34", key: "camp-red-bluff-bison", level: 31, x: 7120, y: 2680 },
      { id: "x35", key: "camp-red-bluff-bison", level: 31, x: 7020, y: 2680 },
      { id: "x36", key: "camp-red-bluff-bison", level: 31, x: 7100, y: 2780 },
    ] },
    { id: "p19", key: "camp-provision-rat", level: 26, x: 1112, y: 3556, members: [
      { id: "x37", key: "camp-provision-rat", level: 26, x: 1040, y: 3560 },
      { id: "x38", key: "camp-provision-rat", level: 26, x: 1100, y: 3480 },
      { id: "x39", key: "camp-provision-rat", level: 26, x: 1140, y: 3580 },
      { id: "x40", key: "camp-provision-rat", level: 26, x: 1080, y: 3660 },
      { id: "x41", key: "camp-provision-rat", level: 26, x: 1200, y: 3500 },
    ] },
    { id: "p20", key: "camp-pollen-maw", level: 29, x: 2527, y: 3347, members: [
      { id: "hollow.camp-pollen-maw.29-2", key: "camp-pollen-maw", level: 29, x: 2600, y: 3400 },
      { id: "hollow.camp-pollen-maw.29-1", key: "camp-pollen-maw", level: 29, x: 2540, y: 3320 },
      { id: "x42", key: "camp-pollen-maw", level: 29, x: 2440, y: 3320 },
    ] },
    { id: "p21", key: "camp-pollen-maw", level: 27, x: 2770, y: 2940, members: [
      { id: "hollow.camp-pollen-maw.27-2", key: "camp-pollen-maw", level: 27, x: 2720, y: 2920 },
      { id: "hollow.camp-pollen-maw.28-2", key: "camp-pollen-maw", level: 28, x: 2800, y: 2860 },
      { id: "hollow.camp-pollen-maw.28-1", key: "camp-pollen-maw", level: 28, x: 2820, y: 2960 },
      { id: "hollow.camp-pollen-maw.27-1", key: "camp-pollen-maw", level: 27, x: 2740, y: 3020 },
    ] },
    { id: "p22", key: "camp-red-bluff-bison", level: 31, x: 5380, y: 3473, members: [
      { id: "x43", key: "camp-red-bluff-bison", level: 31, x: 5440, y: 3480 },
      { id: "x44", key: "camp-red-bluff-bison", level: 31, x: 5360, y: 3420 },
      { id: "x45", key: "camp-red-bluff-bison", level: 31, x: 5340, y: 3520 },
    ] },
    { id: "p23", key: "camp-red-bluff-bison", level: 30, x: 7087, y: 3280, members: [
      { id: "hollow.camp-red-bluff-bison.31-1", key: "camp-red-bluff-bison", level: 31, x: 7120, y: 3320 },
      { id: "hollow.camp-red-bluff-bison.30-1", key: "camp-red-bluff-bison", level: 30, x: 7120, y: 3220 },
      { id: "hollow.camp-red-bluff-bison.30-2", key: "camp-red-bluff-bison", level: 30, x: 7020, y: 3300 },
    ] },
    { id: "p24", key: "camp-red-bluff-bison", level: 31, x: 7607, y: 2960, members: [
      { id: "hollow.camp-red-bluff-bison.32-1", key: "camp-red-bluff-bison", level: 32, x: 7640, y: 3000 },
      { id: "hollow.camp-red-bluff-bison.32-2", key: "camp-red-bluff-bison", level: 32, x: 7640, y: 2900 },
      { id: "hollow.camp-red-bluff-bison.31-2", key: "camp-red-bluff-bison", level: 31, x: 7540, y: 2980 },
    ] },
    { id: "p25", key: "camp-pollen-maw", level: 28, x: 2150, y: 3820, members: [
      { id: "x46", key: "camp-pollen-maw", level: 28, x: 2200, y: 3880 },
      { id: "x47", key: "camp-pollen-maw", level: 28, x: 2200, y: 3780 },
      { id: "x48", key: "camp-pollen-maw", level: 28, x: 2100, y: 3860 },
      { id: "x49", key: "camp-pollen-maw", level: 28, x: 2100, y: 3760 },
    ] },
    { id: "p26", key: "camp-coal-pot", level: 29, x: 4600, y: 3910, members: [
      { id: "x50", key: "camp-coal-pot", level: 29, x: 4560, y: 3920 },
      { id: "x51", key: "camp-coal-pot", level: 29, x: 4560, y: 3820 },
      { id: "x52", key: "camp-coal-pot", level: 29, x: 4660, y: 3900 },
      { id: "x53", key: "camp-coal-pot", level: 29, x: 4620, y: 4000 },
    ] },
    { id: "p27", key: "camp-red-bluff-bison", level: 32, x: 6247, y: 3960, members: [
      { id: "x54", key: "camp-red-bluff-bison", level: 32, x: 6280, y: 4000 },
      { id: "x55", key: "camp-red-bluff-bison", level: 32, x: 6280, y: 3900 },
      { id: "x56", key: "camp-red-bluff-bison", level: 32, x: 6180, y: 3980 },
    ] },
    { id: "p28", key: "camp-red-bluff-bison", level: 31, x: 7607, y: 3600, members: [
      { id: "x57", key: "camp-red-bluff-bison", level: 31, x: 7640, y: 3640 },
      { id: "x58", key: "camp-red-bluff-bison", level: 31, x: 7640, y: 3540 },
      { id: "x59", key: "camp-red-bluff-bison", level: 31, x: 7540, y: 3620 },
    ] },
  ],
  // forest-stairs-01: 64 ตัว (จุดเดิมของ Codex 36 + ตัวใหม่ 28) ใน 18 ฝูง · 3 ตัว × 8 · 4 ตัว × 10
  "forest-stairs-01": [
    { id: "p1", key: "stairs-wavefin-viper", level: 18, x: 1200, y: 630, members: [
      { id: "x1", key: "stairs-wavefin-viper", level: 18, x: 1240, y: 640 },
      { id: "x2", key: "stairs-wavefin-viper", level: 18, x: 1240, y: 540 },
      { id: "x3", key: "stairs-wavefin-viper", level: 18, x: 1140, y: 620 },
      { id: "x4", key: "stairs-wavefin-viper", level: 18, x: 1180, y: 720 },
    ] },
    { id: "p2", key: "stairs-hidden-pear", level: 18, x: 4280, y: 710, members: [
      { id: "x5", key: "stairs-hidden-pear", level: 18, x: 4240, y: 720 },
      { id: "x6", key: "stairs-hidden-pear", level: 18, x: 4240, y: 620 },
      { id: "hollow.stairs-hidden-pear.18-2", key: "stairs-hidden-pear", level: 18, x: 4340, y: 700 },
      { id: "hollow.stairs-hidden-pear.18-1", key: "stairs-hidden-pear", level: 18, x: 4300, y: 800 },
    ] },
    { id: "p3", key: "stairs-wavefin-viper", level: 17, x: 890, y: 1100, members: [
      { id: "hollow.stairs-wavefin-viper.17-2", key: "stairs-wavefin-viper", level: 17, x: 840, y: 1160 },
      { id: "hollow.stairs-wavefin-viper.17-1", key: "stairs-wavefin-viper", level: 17, x: 840, y: 1060 },
      { id: "hollow.stairs-wavefin-viper.18-2", key: "stairs-wavefin-viper", level: 18, x: 940, y: 1140 },
      { id: "hollow.stairs-wavefin-viper.18-1", key: "stairs-wavefin-viper", level: 18, x: 940, y: 1040 },
    ] },
    { id: "p4", key: "stairs-wavefin-viper", level: 19, x: 1447, y: 1087, members: [
      { id: "hollow.stairs-wavefin-viper.19-1", key: "stairs-wavefin-viper", level: 19, x: 1420, y: 1080 },
      { id: "hollow.stairs-wavefin-viper.19-2", key: "stairs-wavefin-viper", level: 19, x: 1400, y: 1180 },
      { id: "x7", key: "stairs-wavefin-viper", level: 19, x: 1520, y: 1000 },
    ] },
    { id: "p5", key: "stairs-ember-squirrel", level: 19, x: 2567, y: 1240, members: [
      { id: "x8", key: "stairs-ember-squirrel", level: 19, x: 2600, y: 1280 },
      { id: "x9", key: "stairs-ember-squirrel", level: 19, x: 2600, y: 1180 },
      { id: "x10", key: "stairs-ember-squirrel", level: 19, x: 2500, y: 1260 },
    ] },
    { id: "p6", key: "stairs-hidden-pear", level: 16, x: 3350, y: 1210, members: [
      { id: "hollow.stairs-hidden-pear.16-1", key: "stairs-hidden-pear", level: 16, x: 3400, y: 1200 },
      { id: "hollow.stairs-hidden-pear.17-1", key: "stairs-hidden-pear", level: 17, x: 3340, y: 1120 },
      { id: "hollow.stairs-hidden-pear.17-2", key: "stairs-hidden-pear", level: 17, x: 3300, y: 1220 },
      { id: "hollow.stairs-hidden-pear.16-2", key: "stairs-hidden-pear", level: 16, x: 3360, y: 1300 },
    ] },
    { id: "p7", key: "stairs-ringtail-civet", level: 16, x: 4880, y: 770, members: [
      { id: "hollow.stairs-ringtail-civet.17-2", key: "stairs-ringtail-civet", level: 17, x: 4960, y: 800 },
      { id: "hollow.stairs-ringtail-civet.17-1", key: "stairs-ringtail-civet", level: 17, x: 4900, y: 720 },
      { id: "hollow.stairs-ringtail-civet.16-2", key: "stairs-ringtail-civet", level: 16, x: 4860, y: 820 },
      { id: "hollow.stairs-ringtail-civet.16-1", key: "stairs-ringtail-civet", level: 16, x: 4800, y: 740 },
    ] },
    { id: "p8", key: "stairs-ringtail-civet", level: 18, x: 5720, y: 1030, members: [
      { id: "x11", key: "stairs-ringtail-civet", level: 18, x: 5760, y: 1040 },
      { id: "x12", key: "stairs-ringtail-civet", level: 18, x: 5760, y: 940 },
      { id: "hollow.stairs-ringtail-civet.18-1", key: "stairs-ringtail-civet", level: 18, x: 5660, y: 1020 },
      { id: "hollow.stairs-ringtail-civet.18-2", key: "stairs-ringtail-civet", level: 18, x: 5700, y: 1120 },
    ] },
    { id: "p9", key: "stairs-ember-squirrel", level: 20, x: 1927, y: 2047, members: [
      { id: "hollow.stairs-ember-squirrel.21-1", key: "stairs-ember-squirrel", level: 21, x: 1960, y: 2080 },
      { id: "hollow.stairs-ember-squirrel.21-2", key: "stairs-ember-squirrel", level: 21, x: 1960, y: 1980 },
      { id: "hollow.stairs-ember-squirrel.20-2", key: "stairs-ember-squirrel", level: 20, x: 1860, y: 2080 },
    ] },
    { id: "p10", key: "stairs-sunhorn-ram", level: 20, x: 473, y: 2480, members: [
      { id: "hollow.stairs-sunhorn-ram.20-2", key: "stairs-sunhorn-ram", level: 20, x: 440, y: 2520 },
      { id: "hollow.stairs-sunhorn-ram.21-1", key: "stairs-sunhorn-ram", level: 21, x: 440, y: 2420 },
      { id: "hollow.stairs-sunhorn-ram.20-1", key: "stairs-sunhorn-ram", level: 20, x: 540, y: 2500 },
    ] },
    { id: "p11", key: "stairs-ember-squirrel", level: 19, x: 1727, y: 2540, members: [
      { id: "hollow.stairs-ember-squirrel.19-2", key: "stairs-ember-squirrel", level: 19, x: 1760, y: 2520 },
      { id: "hollow.stairs-ember-squirrel.20-1", key: "stairs-ember-squirrel", level: 20, x: 1760, y: 2620 },
      { id: "hollow.stairs-ember-squirrel.19-1", key: "stairs-ember-squirrel", level: 19, x: 1660, y: 2480 },
    ] },
    { id: "p12", key: "stairs-ember-squirrel", level: 20, x: 2807, y: 2720, members: [
      { id: "x13", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 2760 },
      { id: "x14", key: "stairs-ember-squirrel", level: 20, x: 2840, y: 2660 },
      { id: "x15", key: "stairs-ember-squirrel", level: 20, x: 2740, y: 2740 },
    ] },
    { id: "p13", key: "stairs-hidden-pear", level: 17, x: 4240, y: 2230, members: [
      { id: "x16", key: "stairs-hidden-pear", level: 17, x: 4280, y: 2240 },
      { id: "x17", key: "stairs-hidden-pear", level: 17, x: 4280, y: 2140 },
      { id: "x18", key: "stairs-hidden-pear", level: 17, x: 4180, y: 2220 },
      { id: "x19", key: "stairs-hidden-pear", level: 17, x: 4220, y: 2320 },
    ] },
    { id: "p14", key: "stairs-gale-hawk", level: 18, x: 4840, y: 2390, members: [
      { id: "hollow.stairs-gale-hawk.19-1", key: "stairs-gale-hawk", level: 19, x: 4880, y: 2400 },
      { id: "hollow.stairs-gale-hawk.19-2", key: "stairs-gale-hawk", level: 19, x: 4880, y: 2300 },
      { id: "hollow.stairs-gale-hawk.18-1", key: "stairs-gale-hawk", level: 18, x: 4780, y: 2380 },
      { id: "hollow.stairs-gale-hawk.18-2", key: "stairs-gale-hawk", level: 18, x: 4820, y: 2480 },
    ] },
    { id: "p15", key: "stairs-gale-hawk", level: 20, x: 5630, y: 2740, members: [
      { id: "x20", key: "stairs-gale-hawk", level: 20, x: 5680, y: 2800 },
      { id: "x21", key: "stairs-gale-hawk", level: 20, x: 5680, y: 2700 },
      { id: "x22", key: "stairs-gale-hawk", level: 20, x: 5580, y: 2780 },
      { id: "x23", key: "stairs-gale-hawk", level: 20, x: 5580, y: 2680 },
    ] },
    { id: "p16", key: "stairs-sunhorn-ram", level: 21, x: 1040, y: 2953, members: [
      { id: "hollow.stairs-sunhorn-ram.22-2", key: "stairs-sunhorn-ram", level: 22, x: 1000, y: 2920 },
      { id: "hollow.stairs-sunhorn-ram.22-1", key: "stairs-sunhorn-ram", level: 22, x: 1100, y: 2920 },
      { id: "hollow.stairs-sunhorn-ram.21-2", key: "stairs-sunhorn-ram", level: 21, x: 1020, y: 3020 },
    ] },
    { id: "p17", key: "stairs-sunhorn-ram", level: 21, x: 1567, y: 3000, members: [
      { id: "x24", key: "stairs-sunhorn-ram", level: 21, x: 1600, y: 3040 },
      { id: "x25", key: "stairs-sunhorn-ram", level: 21, x: 1600, y: 2940 },
      { id: "x26", key: "stairs-sunhorn-ram", level: 21, x: 1500, y: 3020 },
    ] },
    { id: "p18", key: "stairs-gale-hawk", level: 20, x: 5080, y: 2970, members: [
      { id: "x27", key: "stairs-gale-hawk", level: 20, x: 5000, y: 3000 },
      { id: "hollow.stairs-gale-hawk.20-1", key: "stairs-gale-hawk", level: 20, x: 5060, y: 2920 },
      { id: "x28", key: "stairs-gale-hawk", level: 20, x: 5100, y: 3020 },
      { id: "hollow.stairs-gale-hawk.20-2", key: "stairs-gale-hawk", level: 20, x: 5160, y: 2940 },
    ] },
  ],
  // hollowwood-01: 99 ตัว (จุดเดิมของ Codex 36 + ตัวใหม่ 63) ใน 27 ฝูง · 3 ตัว × 11 · 4 ตัว × 14 · 5 ตัว × 2
  "hollowwood-01": [
    { id: "p1", key: "bank-finskip", level: 14, x: 665, y: 585, members: [
      { id: "x1", key: "bank-finskip", level: 14, x: 560, y: 560 },
      { id: "x2", key: "bank-finskip", level: 14, x: 660, y: 560 },
      { id: "x3", key: "bank-finskip", level: 14, x: 680, y: 660 },
      { id: "hollow.bank-finskip.14-1", key: "bank-finskip", level: 14, x: 760, y: 560 },
    ] },
    { id: "p2", key: "bank-finskip", level: 13, x: 1073, y: 680, members: [
      { id: "hollow.bank-finskip.14-2", key: "bank-finskip", level: 14, x: 1080, y: 680 },
      { id: "x4", key: "bank-finskip", level: 13, x: 1100, y: 580 },
      { id: "hollow.bank-finskip.13-2", key: "bank-finskip", level: 13, x: 1040, y: 780 },
    ] },
    { id: "p3", key: "longwing-hornet", level: 11, x: 7060, y: 570, members: [
      { id: "x5", key: "longwing-hornet", level: 11, x: 7120, y: 520 },
      { id: "x6", key: "longwing-hornet", level: 11, x: 7020, y: 520 },
      { id: "x7", key: "longwing-hornet", level: 11, x: 7100, y: 620 },
      { id: "x8", key: "longwing-hornet", level: 11, x: 7000, y: 620 },
    ] },
    { id: "p4", key: "bank-finskip", level: 12, x: 1870, y: 1355, members: [
      { id: "hollow.bank-finskip.12-1", key: "bank-finskip", level: 12, x: 1840, y: 1320 },
      { id: "hollow.bank-finskip.13-1", key: "bank-finskip", level: 13, x: 1740, y: 1320 },
      { id: "x9", key: "bank-finskip", level: 12, x: 1900, y: 1400 },
      { id: "hollow.bank-finskip.12-2", key: "bank-finskip", level: 12, x: 2000, y: 1380 },
    ] },
    { id: "p5", key: "longwing-hornet", level: 12, x: 5053, y: 1347, members: [
      { id: "hollow.longwing-hornet.12-2", key: "longwing-hornet", level: 12, x: 5080, y: 1440 },
      { id: "hollow.longwing-hornet.13-2", key: "longwing-hornet", level: 13, x: 5080, y: 1340 },
      { id: "x10", key: "longwing-hornet", level: 12, x: 5000, y: 1260 },
    ] },
    { id: "p6", key: "longwing-hornet", level: 13, x: 5290, y: 970, members: [
      { id: "hollow.longwing-hornet.13-1", key: "longwing-hornet", level: 13, x: 5240, y: 960 },
      { id: "x11", key: "longwing-hornet", level: 13, x: 5300, y: 880 },
      { id: "x12", key: "longwing-hornet", level: 13, x: 5340, y: 980 },
      { id: "x13", key: "longwing-hornet", level: 13, x: 5280, y: 1060 },
    ] },
    { id: "p7", key: "thorn-chestnut", level: 10, x: 7000, y: 1110, members: [
      { id: "x14", key: "thorn-chestnut", level: 10, x: 6960, y: 1120 },
      { id: "x15", key: "thorn-chestnut", level: 10, x: 6960, y: 1020 },
      { id: "x16", key: "thorn-chestnut", level: 10, x: 7060, y: 1100 },
      { id: "x17", key: "thorn-chestnut", level: 10, x: 7020, y: 1200 },
    ] },
    { id: "p8", key: "log-grub", level: 15, x: 2030, y: 2020, members: [
      { id: "x18", key: "log-grub", level: 15, x: 2080, y: 2080 },
      { id: "hollow.log-grub.15-1", key: "log-grub", level: 15, x: 2080, y: 1980 },
      { id: "x19", key: "log-grub", level: 15, x: 1980, y: 2060 },
      { id: "x20", key: "log-grub", level: 15, x: 1980, y: 1960 },
    ] },
    { id: "p9", key: "log-grub", level: 13, x: 3325, y: 1470, members: [
      { id: "hollow.log-grub.13-2", key: "log-grub", level: 13, x: 3320, y: 1480 },
      { id: "hollow.log-grub.14-1", key: "log-grub", level: 14, x: 3320, y: 1380 },
      { id: "x21", key: "log-grub", level: 13, x: 3420, y: 1480 },
      { id: "hollow.log-grub.13-1", key: "log-grub", level: 13, x: 3240, y: 1540 },
    ] },
    { id: "p10", key: "longwing-hornet", level: 12, x: 5060, y: 1864, members: [
      { id: "x22", key: "longwing-hornet", level: 12, x: 5040, y: 1920 },
      { id: "x23", key: "longwing-hornet", level: 12, x: 5040, y: 1820 },
      { id: "x24", key: "longwing-hornet", level: 12, x: 5140, y: 1900 },
      { id: "x25", key: "longwing-hornet", level: 12, x: 5140, y: 1800 },
      { id: "x26", key: "longwing-hornet", level: 12, x: 4940, y: 1880 },
    ] },
    { id: "p11", key: "longwing-hornet", level: 11, x: 5560, y: 1510, members: [
      { id: "hollow.longwing-hornet.11-2", key: "longwing-hornet", level: 11, x: 5600, y: 1520 },
      { id: "hollow.longwing-hornet.11-1", key: "longwing-hornet", level: 11, x: 5600, y: 1420 },
      { id: "hollow.longwing-hornet.12-1", key: "longwing-hornet", level: 12, x: 5500, y: 1500 },
      { id: "x27", key: "longwing-hornet", level: 11, x: 5540, y: 1600 },
    ] },
    { id: "p12", key: "thorn-chestnut", level: 10, x: 7120, y: 1690, members: [
      { id: "hollow.thorn-chestnut.10-1", key: "thorn-chestnut", level: 10, x: 7040, y: 1720 },
      { id: "hollow.thorn-chestnut.11-1", key: "thorn-chestnut", level: 11, x: 7100, y: 1640 },
      { id: "hollow.thorn-chestnut.10-2", key: "thorn-chestnut", level: 10, x: 7140, y: 1740 },
      { id: "x28", key: "thorn-chestnut", level: 10, x: 7200, y: 1660 },
    ] },
    { id: "p13", key: "maple-fang", level: 15, x: 2280, y: 2793, members: [
      { id: "hollow.maple-fang.16-1", key: "maple-fang", level: 16, x: 2320, y: 2760 },
      { id: "hollow.maple-fang.15-2", key: "maple-fang", level: 15, x: 2220, y: 2760 },
      { id: "hollow.maple-fang.15-1", key: "maple-fang", level: 15, x: 2300, y: 2860 },
    ] },
    { id: "p14", key: "log-grub", level: 14, x: 3880, y: 2870, members: [
      { id: "x29", key: "log-grub", level: 14, x: 3920, y: 2880 },
      { id: "hollow.log-grub.15-2", key: "log-grub", level: 15, x: 3920, y: 2780 },
      { id: "hollow.log-grub.14-2", key: "log-grub", level: 14, x: 3820, y: 2860 },
      { id: "x30", key: "log-grub", level: 14, x: 3860, y: 2960 },
    ] },
    { id: "p15", key: "slate-pangolin", level: 15, x: 4320, y: 2513, members: [
      { id: "x31", key: "slate-pangolin", level: 15, x: 4360, y: 2480 },
      { id: "x32", key: "slate-pangolin", level: 15, x: 4260, y: 2480 },
      { id: "x33", key: "slate-pangolin", level: 15, x: 4340, y: 2580 },
    ] },
    { id: "p16", key: "thorn-chestnut", level: 12, x: 5930, y: 2570, members: [
      { id: "x34", key: "thorn-chestnut", level: 12, x: 5880, y: 2560 },
      { id: "hollow.thorn-chestnut.12-1", key: "thorn-chestnut", level: 12, x: 5940, y: 2480 },
      { id: "x35", key: "thorn-chestnut", level: 12, x: 5980, y: 2580 },
      { id: "x36", key: "thorn-chestnut", level: 12, x: 5920, y: 2660 },
    ] },
    { id: "p17", key: "thorn-chestnut", level: 11, x: 6600, y: 2695, members: [
      { id: "hollow.thorn-chestnut.12-2", key: "thorn-chestnut", level: 12, x: 6600, y: 2680 },
      { id: "hollow.thorn-chestnut.11-2", key: "thorn-chestnut", level: 11, x: 6600, y: 2580 },
      { id: "x37", key: "thorn-chestnut", level: 11, x: 6540, y: 2760 },
      { id: "x38", key: "thorn-chestnut", level: 11, x: 6660, y: 2760 },
    ] },
    { id: "p18", key: "maple-fang", level: 17, x: 1607, y: 3013, members: [
      { id: "x39", key: "maple-fang", level: 17, x: 1640, y: 3000 },
      { id: "x40", key: "maple-fang", level: 17, x: 1560, y: 2940 },
      { id: "hollow.maple-fang.17-1", key: "maple-fang", level: 17, x: 1620, y: 3100 },
    ] },
    { id: "p19", key: "slate-pangolin", level: 16, x: 3887, y: 3333, members: [
      { id: "x41", key: "slate-pangolin", level: 16, x: 3920, y: 3400 },
      { id: "x42", key: "slate-pangolin", level: 16, x: 3920, y: 3300 },
      { id: "hollow.slate-pangolin.16-1", key: "slate-pangolin", level: 16, x: 3820, y: 3300 },
    ] },
    { id: "p20", key: "slate-pangolin", level: 14, x: 4713, y: 2913, members: [
      { id: "hollow.slate-pangolin.14-2", key: "slate-pangolin", level: 14, x: 4760, y: 2920 },
      { id: "hollow.slate-pangolin.15-1", key: "slate-pangolin", level: 15, x: 4700, y: 2840 },
      { id: "hollow.slate-pangolin.14-1", key: "slate-pangolin", level: 14, x: 4680, y: 2980 },
    ] },
    { id: "p21", key: "slate-pangolin", level: 15, x: 5247, y: 3560, members: [
      { id: "x43", key: "slate-pangolin", level: 15, x: 5280, y: 3600 },
      { id: "x44", key: "slate-pangolin", level: 15, x: 5280, y: 3500 },
      { id: "x45", key: "slate-pangolin", level: 15, x: 5180, y: 3580 },
    ] },
    { id: "p22", key: "thorn-chestnut", level: 10, x: 5940, y: 3108, members: [
      { id: "x46", key: "thorn-chestnut", level: 10, x: 5960, y: 3160 },
      { id: "x47", key: "thorn-chestnut", level: 10, x: 5960, y: 3060 },
      { id: "x48", key: "thorn-chestnut", level: 10, x: 5860, y: 3140 },
      { id: "x49", key: "thorn-chestnut", level: 10, x: 5860, y: 3040 },
      { id: "x50", key: "thorn-chestnut", level: 10, x: 6060, y: 3140 },
    ] },
    { id: "p23", key: "thorn-chestnut", level: 10, x: 6815, y: 3215, members: [
      { id: "x51", key: "thorn-chestnut", level: 10, x: 6800, y: 3200 },
      { id: "x52", key: "thorn-chestnut", level: 10, x: 6700, y: 3200 },
      { id: "x53", key: "thorn-chestnut", level: 10, x: 6860, y: 3280 },
      { id: "x54", key: "thorn-chestnut", level: 10, x: 6900, y: 3180 },
    ] },
    { id: "p24", key: "maple-fang", level: 16, x: 2733, y: 3820, members: [
      { id: "hollow.maple-fang.16-2", key: "maple-fang", level: 16, x: 2680, y: 3840 },
      { id: "hollow.maple-fang.17-2", key: "maple-fang", level: 17, x: 2740, y: 3760 },
      { id: "x55", key: "maple-fang", level: 16, x: 2780, y: 3860 },
    ] },
    { id: "p25", key: "slate-pangolin", level: 15, x: 4353, y: 3753, members: [
      { id: "hollow.slate-pangolin.16-2", key: "slate-pangolin", level: 16, x: 4320, y: 3800 },
      { id: "hollow.slate-pangolin.15-2", key: "slate-pangolin", level: 15, x: 4320, y: 3700 },
      { id: "x56", key: "slate-pangolin", level: 15, x: 4420, y: 3760 },
    ] },
    { id: "p26", key: "slate-pangolin", level: 15, x: 4853, y: 3807, members: [
      { id: "x57", key: "slate-pangolin", level: 15, x: 4920, y: 3840 },
      { id: "x58", key: "slate-pangolin", level: 15, x: 4860, y: 3760 },
      { id: "x59", key: "slate-pangolin", level: 15, x: 4780, y: 3820 },
    ] },
    { id: "p27", key: "thorn-chestnut", level: 11, x: 6040, y: 3750, members: [
      { id: "x60", key: "thorn-chestnut", level: 11, x: 6080, y: 3760 },
      { id: "x61", key: "thorn-chestnut", level: 11, x: 6080, y: 3660 },
      { id: "x62", key: "thorn-chestnut", level: 11, x: 5980, y: 3740 },
      { id: "x63", key: "thorn-chestnut", level: 11, x: 6020, y: 3840 },
    ] },
  ],
  // watchtower-01: 40 ตัว (จุดเดิมของ Codex 38 + ตัวใหม่ 2) ใน 12 ฝูง · 3 ตัว × 8 · 4 ตัว × 4
  "watchtower-01": [
    { id: "p1", key: "tower-cistern-toad", level: 21, x: 420, y: 590, members: [
      { id: "hollow.tower-cistern-toad.22-1", key: "tower-cistern-toad", level: 22, x: 370, y: 570 },
      { id: "hollow.tower-cistern-toad.22-2", key: "tower-cistern-toad", level: 22, x: 450, y: 510 },
      { id: "hollow.tower-cistern-toad.21-2", key: "tower-cistern-toad", level: 21, x: 470, y: 610 },
      { id: "hollow.tower-cistern-toad.21-1", key: "tower-cistern-toad", level: 21, x: 390, y: 670 },
    ] },
    { id: "p2", key: "tower-cistern-toad", level: 23, x: 1843, y: 570, members: [
      { id: "hollow.tower-cistern-toad.23-1", key: "tower-cistern-toad", level: 23, x: 1810, y: 610 },
      { id: "hollow.tower-cistern-toad.23-2", key: "tower-cistern-toad", level: 23, x: 1810, y: 510 },
      { id: "hollow.tower-cistern-toad.24-1", key: "tower-cistern-toad", level: 24, x: 1910, y: 590 },
    ] },
    { id: "p3", key: "tower-blossom-mantis", level: 21, x: 3065, y: 385, members: [
      { id: "hollow.tower-blossom-mantis.21-2", key: "tower-blossom-mantis", level: 21, x: 3050, y: 370 },
      { id: "hollow.tower-blossom-mantis.21-1", key: "tower-blossom-mantis", level: 21, x: 2950, y: 370 },
      { id: "hollow.tower-blossom-mantis.22-1", key: "tower-blossom-mantis", level: 22, x: 3110, y: 450 },
      { id: "hollow.tower-blossom-mantis.23-1", key: "tower-blossom-mantis", level: 23, x: 3150, y: 350 },
    ] },
    { id: "p4", key: "tower-roof-mole", level: 25, x: 1563, y: 1050, members: [
      { id: "hollow.tower-roof-mole.25-1", key: "tower-roof-mole", level: 25, x: 1530, y: 1090 },
      { id: "hollow.tower-cistern-toad.24-2", key: "tower-cistern-toad", level: 24, x: 1530, y: 990 },
      { id: "hollow.tower-roof-mole.25-2", key: "tower-roof-mole", level: 25, x: 1630, y: 1070 },
    ] },
    { id: "p5", key: "tower-blossom-mantis", level: 22, x: 2843, y: 890, members: [
      { id: "hollow.tower-blossom-mantis.22-2", key: "tower-blossom-mantis", level: 22, x: 2810, y: 930 },
      { id: "hollow.tower-blossom-mantis.23-2", key: "tower-blossom-mantis", level: 23, x: 2810, y: 830 },
      { id: "x1", key: "tower-blossom-mantis", level: 22, x: 2910, y: 910 },
    ] },
    { id: "p6", key: "tower-hearth-boar", level: 25, x: 363, y: 2010, members: [
      { id: "hollow.tower-hearth-boar.25-2", key: "tower-hearth-boar", level: 25, x: 330, y: 2050 },
      { id: "hollow.tower-hearth-boar.26-1", key: "tower-hearth-boar", level: 26, x: 330, y: 1950 },
      { id: "hollow.tower-hearth-boar.25-1", key: "tower-hearth-boar", level: 25, x: 430, y: 2030 },
    ] },
    { id: "p7", key: "tower-roof-mole", level: 23, x: 980, y: 1770, members: [
      { id: "hollow.tower-roof-mole.23-1", key: "tower-roof-mole", level: 23, x: 1010, y: 1690 },
      { id: "hollow.tower-roof-mole.24-1", key: "tower-roof-mole", level: 24, x: 930, y: 1750 },
      { id: "hollow.tower-roof-mole.23-2", key: "tower-roof-mole", level: 23, x: 1030, y: 1790 },
      { id: "hollow.tower-roof-mole.24-2", key: "tower-roof-mole", level: 24, x: 950, y: 1850 },
    ] },
    { id: "p8", key: "tower-pennant-bat", level: 22, x: 3650, y: 1880, members: [
      { id: "hollow.tower-pennant-bat.22-2", key: "tower-pennant-bat", level: 22, x: 3690, y: 1890 },
      { id: "hollow.tower-pennant-bat.22-1", key: "tower-pennant-bat", level: 22, x: 3690, y: 1790 },
      { id: "hollow.tower-pennant-bat.23-1", key: "tower-pennant-bat", level: 23, x: 3590, y: 1870 },
      { id: "hollow.tower-pennant-bat.23-2", key: "tower-pennant-bat", level: 23, x: 3630, y: 1970 },
    ] },
    { id: "p9", key: "tower-pennant-bat", level: 24, x: 4417, y: 2050, members: [
      { id: "x2", key: "tower-pennant-bat", level: 24, x: 4450, y: 2090 },
      { id: "hollow.tower-pennant-bat.24-1", key: "tower-pennant-bat", level: 24, x: 4450, y: 1990 },
      { id: "hollow.tower-pennant-bat.24-2", key: "tower-pennant-bat", level: 24, x: 4350, y: 2070 },
    ] },
    { id: "p10", key: "tower-hearth-boar", level: 26, x: 1317, y: 2350, members: [
      { id: "hollow.tower-hearth-boar.27-2", key: "tower-hearth-boar", level: 27, x: 1370, y: 2370 },
      { id: "hollow.tower-hearth-boar.27-1", key: "tower-hearth-boar", level: 27, x: 1310, y: 2290 },
      { id: "hollow.tower-hearth-boar.26-2", key: "tower-hearth-boar", level: 26, x: 1270, y: 2390 },
    ] },
    { id: "p11", key: "tower-sheaf-reaper", level: 24, x: 3083, y: 2290, members: [
      { id: "hollow.tower-sheaf-reaper.25-1", key: "tower-sheaf-reaper", level: 25, x: 3050, y: 2330 },
      { id: "hollow.tower-sheaf-reaper.24-2", key: "tower-sheaf-reaper", level: 24, x: 3050, y: 2230 },
      { id: "hollow.tower-sheaf-reaper.24-1", key: "tower-sheaf-reaper", level: 24, x: 3150, y: 2310 },
    ] },
    { id: "p12", key: "tower-sheaf-reaper", level: 25, x: 3937, y: 2330, members: [
      { id: "hollow.tower-sheaf-reaper.26-2", key: "tower-sheaf-reaper", level: 26, x: 3970, y: 2370 },
      { id: "hollow.tower-sheaf-reaper.26-1", key: "tower-sheaf-reaper", level: 26, x: 3970, y: 2270 },
      { id: "hollow.tower-sheaf-reaper.25-2", key: "tower-sheaf-reaper", level: 25, x: 3870, y: 2350 },
    ] },
  ],
  // windmill-bluff-01: 46 ตัว (จุดเดิมของ Codex 38 + ตัวใหม่ 8) ใน 13 ฝูง · 3 ตัว × 6 · 4 ตัว × 7
  "windmill-bluff-01": [
    { id: "p1", key: "mill-samara-scorpion", level: 32, x: 1380, y: 670, members: [
      { id: "hollow.mill-samara-scorpion.32-1", key: "mill-samara-scorpion", level: 32, x: 1390, y: 630 },
      { id: "hollow.mill-samara-scorpion.34-1", key: "mill-samara-scorpion", level: 34, x: 1290, y: 630 },
      { id: "hollow.mill-samara-scorpion.32-2", key: "mill-samara-scorpion", level: 32, x: 1370, y: 730 },
      { id: "hollow.mill-samara-scorpion.33-1", key: "mill-samara-scorpion", level: 33, x: 1470, y: 690 },
    ] },
    { id: "p2", key: "mill-samara-scorpion", level: 33, x: 2045, y: 665, members: [
      { id: "x1", key: "mill-samara-scorpion", level: 33, x: 2070, y: 670 },
      { id: "x2", key: "mill-samara-scorpion", level: 33, x: 2130, y: 590 },
      { id: "hollow.mill-samara-scorpion.33-2", key: "mill-samara-scorpion", level: 33, x: 1970, y: 650 },
      { id: "hollow.mill-samara-scorpion.34-2", key: "mill-samara-scorpion", level: 34, x: 2010, y: 750 },
    ] },
    { id: "p3", key: "mill-dew-lynx", level: 34, x: 2983, y: 630, members: [
      { id: "hollow.mill-dew-lynx.35-1", key: "mill-dew-lynx", level: 35, x: 2950, y: 670 },
      { id: "hollow.mill-dew-lynx.34-1", key: "mill-dew-lynx", level: 34, x: 2950, y: 570 },
      { id: "hollow.mill-dew-lynx.34-2", key: "mill-dew-lynx", level: 34, x: 3050, y: 650 },
    ] },
    { id: "p4", key: "mill-dew-lynx", level: 35, x: 3350, y: 423, members: [
      { id: "hollow.mill-dew-lynx.36-1", key: "mill-dew-lynx", level: 36, x: 3390, y: 390 },
      { id: "hollow.mill-dew-lynx.36-2", key: "mill-dew-lynx", level: 36, x: 3290, y: 390 },
      { id: "hollow.mill-dew-lynx.35-2", key: "mill-dew-lynx", level: 35, x: 3370, y: 490 },
    ] },
    { id: "p5", key: "mill-wind-kite", level: 33, x: 4345, y: 655, members: [
      { id: "hollow.mill-wind-kite.34-1", key: "mill-wind-kite", level: 34, x: 4310, y: 630 },
      { id: "hollow.mill-wind-kite.34-2", key: "mill-wind-kite", level: 34, x: 4390, y: 570 },
      { id: "hollow.mill-wind-kite.33-2", key: "mill-wind-kite", level: 33, x: 4390, y: 690 },
      { id: "hollow.mill-wind-kite.33-1", key: "mill-wind-kite", level: 33, x: 4290, y: 730 },
    ] },
    { id: "p6", key: "mill-flour-mimic", level: 31, x: 900, y: 1050, members: [
      { id: "hollow.mill-flour-mimic.31-1", key: "mill-flour-mimic", level: 31, x: 950, y: 1110 },
      { id: "hollow.mill-flour-mimic.32-1", key: "mill-flour-mimic", level: 32, x: 950, y: 1010 },
      { id: "hollow.mill-flour-mimic.31-2", key: "mill-flour-mimic", level: 31, x: 850, y: 1090 },
      { id: "hollow.mill-flour-mimic.32-2", key: "mill-flour-mimic", level: 32, x: 850, y: 990 },
    ] },
    { id: "p7", key: "mill-flour-mimic", level: 33, x: 1677, y: 1110, members: [
      { id: "hollow.mill-flour-mimic.33-2", key: "mill-flour-mimic", level: 33, x: 1710, y: 1150 },
      { id: "x3", key: "mill-flour-mimic", level: 33, x: 1710, y: 1050 },
      { id: "hollow.mill-flour-mimic.33-1", key: "mill-flour-mimic", level: 33, x: 1610, y: 1130 },
    ] },
    { id: "p8", key: "mill-mill-fist", level: 35, x: 4263, y: 1150, members: [
      { id: "hollow.mill-mill-fist.35-1", key: "mill-mill-fist", level: 35, x: 4230, y: 1190 },
      { id: "hollow.mill-mill-fist.35-2", key: "mill-mill-fist", level: 35, x: 4230, y: 1090 },
      { id: "hollow.mill-mill-fist.36-1", key: "mill-mill-fist", level: 36, x: 4330, y: 1170 },
    ] },
    { id: "p9", key: "mill-wind-kite", level: 35, x: 4717, y: 917, members: [
      { id: "hollow.mill-wind-kite.35-2", key: "mill-wind-kite", level: 35, x: 4750, y: 950 },
      { id: "x4", key: "mill-wind-kite", level: 35, x: 4750, y: 850 },
      { id: "hollow.mill-wind-kite.35-1", key: "mill-wind-kite", level: 35, x: 4650, y: 950 },
    ] },
    { id: "p10", key: "mill-shale-gecko", level: 31, x: 2840, y: 1970, members: [
      { id: "hollow.mill-shale-gecko.31-2", key: "mill-shale-gecko", level: 31, x: 2790, y: 2030 },
      { id: "hollow.mill-shale-gecko.32-2", key: "mill-shale-gecko", level: 32, x: 2790, y: 1930 },
      { id: "hollow.mill-shale-gecko.31-1", key: "mill-shale-gecko", level: 31, x: 2890, y: 2010 },
      { id: "hollow.mill-shale-gecko.32-1", key: "mill-shale-gecko", level: 32, x: 2890, y: 1910 },
    ] },
    { id: "p11", key: "mill-mill-fist", level: 36, x: 4243, y: 1730, members: [
      { id: "hollow.mill-mill-fist.36-2", key: "mill-mill-fist", level: 36, x: 4190, y: 1750 },
      { id: "hollow.mill-mill-fist.37-1", key: "mill-mill-fist", level: 37, x: 4250, y: 1670 },
      { id: "hollow.mill-mill-fist.37-2", key: "mill-mill-fist", level: 37, x: 4290, y: 1770 },
    ] },
    { id: "p12", key: "mill-wind-kite", level: 34, x: 4710, y: 1460, members: [
      { id: "x5", key: "mill-wind-kite", level: 34, x: 4750, y: 1470 },
      { id: "x6", key: "mill-wind-kite", level: 34, x: 4750, y: 1370 },
      { id: "x7", key: "mill-wind-kite", level: 34, x: 4650, y: 1450 },
      { id: "x8", key: "mill-wind-kite", level: 34, x: 4690, y: 1550 },
    ] },
    { id: "p13", key: "mill-shale-gecko", level: 33, x: 3900, y: 2250, members: [
      { id: "hollow.mill-shale-gecko.33-2", key: "mill-shale-gecko", level: 33, x: 3950, y: 2310 },
      { id: "hollow.mill-shale-gecko.34-2", key: "mill-shale-gecko", level: 34, x: 3950, y: 2210 },
      { id: "hollow.mill-shale-gecko.33-1", key: "mill-shale-gecko", level: 33, x: 3850, y: 2290 },
      { id: "hollow.mill-shale-gecko.34-1", key: "mill-shale-gecko", level: 34, x: 3850, y: 2190 },
    ] },
  ],
};
