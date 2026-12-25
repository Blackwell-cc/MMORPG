// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน หรือจุดเดิมของแมพว่างเปลี่ยน
// ฝูงมอนของแมพว่าง: แต่ละฝูง 3–5 ตัว · จุดเดิม (G6.79) ใช้รหัสเดิม (ชนิด เลเวลเดิม) · ตัวใหม่ต่อเลขจากจุดเดิมตัวสุดท้าย
// ห้องอ่านผ่าน wild-crowd.ts (sites = ทุกตัวของฝูง · seeds = จุดเดิม) · กติกาและตัววางอยู่ farm-packs.ts
import type { Pack } from "./field-packs.ts";

export const WILD_PACKS: Readonly<Record<string, readonly Pack[]>> = {
  // crystal-cavern-01: 103 ตัว (จุดเดิม G6.79 103 + ตัวใหม่ 0) ใน 22 ฝูง · 3 ตัว × 3 · 4 ตัว × 1 · 5 ตัว × 18
  "crystal-cavern-01": [
    { id: "p1", key: "acorn-beetle", level: 8, x: 1544, y: 472, members: [
      { id: "x17", key: "acorn-beetle", level: 8, x: 1500, y: 440 },
      { id: "x20", key: "acorn-beetle", level: 8, x: 1600, y: 440 },
      { id: "x16", key: "acorn-beetle", level: 9, x: 1560, y: 540 },
      { id: "x2", key: "acorn-beetle", level: 9, x: 1660, y: 520 },
      { id: "x1", key: "acorn-beetle", level: 8, x: 1400, y: 420 },
    ] },
    { id: "p2", key: "acorn-beetle", level: 8, x: 2112, y: 560, members: [
      { id: "x6", key: "acorn-beetle", level: 9, x: 2100, y: 600 },
      { id: "x7", key: "acorn-beetle", level: 8, x: 2040, y: 520 },
      { id: "x27", key: "acorn-beetle", level: 9, x: 2000, y: 620 },
      { id: "x4", key: "acorn-beetle", level: 9, x: 2160, y: 520 },
      { id: "x3", key: "acorn-beetle", level: 9, x: 2260, y: 540 },
    ] },
    { id: "p3", key: "rookie-goblin", level: 10, x: 3872, y: 472, members: [
      { id: "x38", key: "rookie-goblin", level: 10, x: 3900, y: 480 },
      { id: "x41", key: "rookie-goblin", level: 10, x: 3840, y: 400 },
      { id: "x34", key: "rookie-goblin", level: 9, x: 3800, y: 500 },
      { id: "x11", key: "rookie-goblin", level: 9, x: 3860, y: 580 },
      { id: "x40", key: "rookie-goblin", level: 9, x: 3960, y: 400 },
    ] },
    { id: "p4", key: "rookie-goblin", level: 10, x: 4360, y: 493, members: [
      { id: "x37", key: "rookie-goblin", level: 10, x: 4380, y: 440 },
      { id: "x35", key: "rookie-goblin", level: 9, x: 4300, y: 500 },
      { id: "x36", key: "rookie-goblin", level: 9, x: 4400, y: 540 },
    ] },
    { id: "p5", key: "rookie-goblin", level: 10, x: 5128, y: 528, members: [
      { id: "x12", key: "rookie-goblin", level: 10, x: 5100, y: 480 },
      { id: "x10", key: "rookie-goblin", level: 10, x: 5000, y: 480 },
      { id: "x39", key: "rookie-goblin", level: 10, x: 5120, y: 580 },
      { id: "x47", key: "rookie-goblin", level: 10, x: 5200, y: 500 },
      { id: "x42", key: "rookie-goblin", level: 10, x: 5220, y: 600 },
    ] },
    { id: "p6", key: "acorn-beetle", level: 8, x: 472, y: 1048, members: [
      { id: "x21", key: "acorn-beetle", level: 8, x: 420, y: 1080 },
      { id: "x14", key: "acorn-beetle", level: 8, x: 420, y: 980 },
      { id: "x15", key: "acorn-beetle", level: 8, x: 520, y: 1060 },
      { id: "x18", key: "acorn-beetle", level: 8, x: 480, y: 1160 },
      { id: "x13", key: "acorn-beetle", level: 8, x: 520, y: 960 },
    ] },
    { id: "p7", key: "pebble-crab", level: 8, x: 933, y: 1160, members: [
      { id: "x84", key: "pebble-crab", level: 8, x: 900, y: 1200 },
      { id: "x87", key: "pebble-crab", level: 8, x: 900, y: 1100 },
      { id: "x57", key: "pebble-crab", level: 8, x: 1000, y: 1180 },
    ] },
    { id: "p8", key: "acorn-beetle", level: 8, x: 2060, y: 1430, members: [
      { id: "x26", key: "acorn-beetle", level: 9, x: 2100, y: 1440 },
      { id: "x5", key: "acorn-beetle", level: 9, x: 2100, y: 1340 },
      { id: "x25", key: "acorn-beetle", level: 9, x: 2000, y: 1420 },
      { id: "x29", key: "acorn-beetle", level: 8, x: 2040, y: 1520 },
    ] },
    { id: "p9", key: "rookie-goblin", level: 9, x: 3192, y: 1048, members: [
      { id: "x33", key: "rookie-goblin", level: 9, x: 3140, y: 1080 },
      { id: "x9", key: "rookie-goblin", level: 9, x: 3140, y: 980 },
      { id: "x31", key: "rookie-goblin", level: 9, x: 3240, y: 1060 },
      { id: "x32", key: "rookie-goblin", level: 9, x: 3200, y: 1160 },
      { id: "x8", key: "rookie-goblin", level: 9, x: 3240, y: 960 },
    ] },
    { id: "p10", key: "rookie-goblin", level: 10, x: 5168, y: 1048, members: [
      { id: "x73", key: "rookie-goblin", level: 10, x: 5220, y: 1080 },
      { id: "x77", key: "rookie-goblin", level: 10, x: 5220, y: 980 },
      { id: "x43", key: "rookie-goblin", level: 10, x: 5120, y: 1060 },
      { id: "x70", key: "rookie-goblin", level: 10, x: 5160, y: 1160 },
      { id: "x76", key: "rookie-goblin", level: 10, x: 5120, y: 960 },
    ] },
    { id: "p11", key: "pebble-crab", level: 8, x: 492, y: 2012, members: [
      { id: "x53", key: "pebble-crab", level: 8, x: 460, y: 1960 },
      { id: "x22", key: "pebble-crab", level: 8, x: 560, y: 1960 },
      { id: "x54", key: "pebble-crab", level: 8, x: 480, y: 2060 },
      { id: "x55", key: "pebble-crab", level: 8, x: 380, y: 2020 },
      { id: "x24", key: "pebble-crab", level: 8, x: 580, y: 2060 },
    ] },
    { id: "p12", key: "acorn-beetle", level: 8, x: 1608, y: 1596, members: [
      { id: "x30", key: "acorn-beetle", level: 8, x: 1620, y: 1640 },
      { id: "x52", key: "acorn-beetle", level: 8, x: 1560, y: 1560 },
      { id: "x19", key: "acorn-beetle", level: 9, x: 1680, y: 1560 },
      { id: "x28", key: "acorn-beetle", level: 9, x: 1720, y: 1660 },
      { id: "x23", key: "acorn-beetle", level: 8, x: 1460, y: 1560 },
    ] },
    { id: "p13", key: "thorn-chestnut", level: 10, x: 3180, y: 1952, members: [
      { id: "x93", key: "thorn-chestnut", level: 10, x: 3140, y: 2040 },
      { id: "x66", key: "thorn-chestnut", level: 10, x: 3140, y: 1940 },
      { id: "x68", key: "thorn-chestnut", level: 10, x: 3240, y: 2020 },
      { id: "x67", key: "thorn-chestnut", level: 10, x: 3240, y: 1920 },
      { id: "x96", key: "thorn-chestnut", level: 10, x: 3140, y: 1840 },
    ] },
    { id: "p14", key: "thorn-chestnut", level: 10, x: 3507, y: 1520, members: [
      { id: "x61", key: "thorn-chestnut", level: 10, x: 3540, y: 1560 },
      { id: "x64", key: "thorn-chestnut", level: 10, x: 3540, y: 1460 },
      { id: "x60", key: "thorn-chestnut", level: 10, x: 3440, y: 1540 },
    ] },
    { id: "p15", key: "rookie-goblin", level: 10, x: 4036, y: 1568, members: [
      { id: "x72", key: "rookie-goblin", level: 10, x: 4140, y: 1600 },
      { id: "x69", key: "rookie-goblin", level: 10, x: 4060, y: 1540 },
      { id: "x71", key: "rookie-goblin", level: 10, x: 4040, y: 1640 },
      { id: "x62", key: "rookie-goblin", level: 10, x: 3960, y: 1580 },
      { id: "x44", key: "rookie-goblin", level: 10, x: 3980, y: 1480 },
    ] },
    { id: "p16", key: "thorn-chestnut", level: 10, x: 4964, y: 1828, members: [
      { id: "x49", key: "thorn-chestnut", level: 10, x: 4940, y: 1800 },
      { id: "x48", key: "thorn-chestnut", level: 10, x: 5020, y: 1740 },
      { id: "x50", key: "thorn-chestnut", level: 10, x: 5040, y: 1840 },
      { id: "x79", key: "thorn-chestnut", level: 10, x: 4960, y: 1900 },
      { id: "x45", key: "thorn-chestnut", level: 10, x: 4860, y: 1860 },
    ] },
    { id: "p17", key: "pebble-crab", level: 8, x: 564, y: 2560, members: [
      { id: "x82", key: "pebble-crab", level: 8, x: 540, y: 2640 },
      { id: "x81", key: "pebble-crab", level: 8, x: 540, y: 2540 },
      { id: "x83", key: "pebble-crab", level: 8, x: 640, y: 2620 },
      { id: "x56", key: "pebble-crab", level: 8, x: 640, y: 2520 },
      { id: "x51", key: "pebble-crab", level: 8, x: 460, y: 2480 },
    ] },
    { id: "p18", key: "pebble-crab", level: 8, x: 1188, y: 2452, members: [
      { id: "x86", key: "pebble-crab", level: 8, x: 1220, y: 2400 },
      { id: "x92", key: "pebble-crab", level: 8, x: 1120, y: 2400 },
      { id: "x88", key: "pebble-crab", level: 8, x: 1200, y: 2500 },
      { id: "x85", key: "pebble-crab", level: 8, x: 1300, y: 2460 },
      { id: "x89", key: "pebble-crab", level: 8, x: 1100, y: 2500 },
    ] },
    { id: "p19", key: "pebble-crab", level: 8, x: 1880, y: 2544, members: [
      { id: "x63", key: "pebble-crab", level: 8, x: 1900, y: 2600 },
      { id: "x59", key: "pebble-crab", level: 8, x: 1900, y: 2500 },
      { id: "x91", key: "pebble-crab", level: 8, x: 1800, y: 2580 },
      { id: "x90", key: "pebble-crab", level: 8, x: 1800, y: 2480 },
      { id: "x58", key: "pebble-crab", level: 8, x: 2000, y: 2560 },
    ] },
    { id: "p20", key: "thorn-chestnut", level: 10, x: 4000, y: 2584, members: [
      { id: "x101", key: "thorn-chestnut", level: 10, x: 4020, y: 2640 },
      { id: "x97", key: "thorn-chestnut", level: 10, x: 4020, y: 2540 },
      { id: "x99", key: "thorn-chestnut", level: 10, x: 3920, y: 2620 },
      { id: "x95", key: "thorn-chestnut", level: 10, x: 3920, y: 2520 },
      { id: "x98", key: "thorn-chestnut", level: 10, x: 4120, y: 2600 },
    ] },
    { id: "p21", key: "thorn-chestnut", level: 10, x: 4544, y: 2544, members: [
      { id: "x65", key: "thorn-chestnut", level: 10, x: 4540, y: 2480 },
      { id: "x46", key: "thorn-chestnut", level: 10, x: 4440, y: 2480 },
      { id: "x74", key: "thorn-chestnut", level: 10, x: 4520, y: 2580 },
      { id: "x75", key: "thorn-chestnut", level: 10, x: 4620, y: 2540 },
      { id: "x94", key: "thorn-chestnut", level: 10, x: 4600, y: 2640 },
    ] },
    { id: "p22", key: "thorn-chestnut", level: 10, x: 5048, y: 2528, members: [
      { id: "x102", key: "thorn-chestnut", level: 10, x: 5100, y: 2560 },
      { id: "x80", key: "thorn-chestnut", level: 10, x: 5100, y: 2460 },
      { id: "x100", key: "thorn-chestnut", level: 10, x: 5000, y: 2540 },
      { id: "x103", key: "thorn-chestnut", level: 10, x: 5040, y: 2640 },
      { id: "x78", key: "thorn-chestnut", level: 10, x: 5000, y: 2440 },
    ] },
  ],
};
