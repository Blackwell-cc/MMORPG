// (G10.95 แชมป์ เจ้าของสั่ง 1 ม.ค. 2027) ที่ยืนของจุดสำรวจ: ริมป่าข้างของสำคัญของแมพ ไม่ใช่กลางฝูงมอน
// ข้อมูลเควสของ Codex วางจุดสำรวจไว้ตรงบ้านของมอนที่ให้ล่า ผู้เล่นยืนสำรวจแล้วโดนรุม · ไฟล์นี้ทับเฉพาะพิกัด
// ชื่อ แมพ และลำดับของเควสยังอยู่ที่ main-quests.ts · จุดที่ไม่มีในตารางใช้พิกัดเดิม
// จุดในตารางเป็นเขตพักด้วย (server rooms/monster-pack.ts): มอนที่เรายังไม่ตีจะไม่เข้าตีและเลิกไล่
// เพิ่มหรือย้ายจุด: รัน tools/map-packs-plan.mts แล้วให้ชุด survey-places.test.ts ตรวจทุกแมพ

/** บ้านของมอนห่างจุดสำรวจอย่างน้อยเท่านี้ ไม่นับระยะเดินเล่น (เขตพัก 200 + เผื่อ 60) */
export const SURVEY_QUIET = 260;

export const SURVEY_PLACES: Readonly<Record<string, { readonly x: number; readonly y: number }>> = {
  // hollowwood-01
  "continuation-inspect-7": { x: 6440, y: 360 },
  "continuation-inspect-8": { x: 5980, y: 360 },
  "continuation-inspect-9": { x: 1540, y: 860 },
  "continuation-inspect-10": { x: 3940, y: 1920 },
  "continuation-inspect-11": { x: 3920, y: 3720 },
  "continuation-inspect-12": { x: 1200, y: 3380 },
  // forest-stairs-01
  "continuation-inspect-13": { x: 2880, y: 900 },
  "continuation-inspect-14": { x: 4940, y: 320 },
  "continuation-inspect-15": { x: 1780, y: 400 },
  "continuation-inspect-16": { x: 2960, y: 1360 },
  "continuation-inspect-17": { x: 5180, y: 2640 },
  "continuation-inspect-18": { x: 2140, y: 2380 },
  // watchtower-01
  "continuation-inspect-19": { x: 3140, y: 1840 },
  "continuation-inspect-20": { x: 780, y: 960 },
  "continuation-inspect-21": { x: 4040, y: 540 },
  "continuation-inspect-22": { x: 1620, y: 1440 },
  "continuation-inspect-23": { x: 4220, y: 1140 },
  "continuation-inspect-24": { x: 2260, y: 2340 },
  // caravan-camp-01
  "continuation-inspect-25": { x: 1160, y: 360 },
  "continuation-inspect-26": { x: 2920, y: 1920 },
  "continuation-inspect-27": { x: 2240, y: 2980 },
  "continuation-inspect-28": { x: 3900, y: 1960 },
  "continuation-inspect-29": { x: 4500, y: 500 },
  "continuation-inspect-30": { x: 7160, y: 2160 },
  // windmill-bluff-01
  "continuation-inspect-31": { x: 580, y: 1560 },
  "continuation-inspect-32": { x: 1740, y: 2580 },
  "continuation-inspect-33": { x: 1820, y: 380 },
  "continuation-inspect-34": { x: 3920, y: 1480 },
  "continuation-inspect-35": { x: 3240, y: 1320 },
  "continuation-inspect-36": { x: 2800, y: 1440 },
  // amber-root-01
  "continuation-inspect-37": { x: 3420, y: 3320 },
  "continuation-inspect-38": { x: 5800, y: 2700 },
  "continuation-inspect-39": { x: 6960, y: 2180 },
  "continuation-inspect-40": { x: 5740, y: 440 },
  "continuation-inspect-41": { x: 1200, y: 380 },
  "continuation-inspect-42": { x: 4880, y: 1360 },
  // crystal-cavern-01
  "regional-inspect-crystal-cavern-01-1": { x: 800, y: 1200 },
  "regional-inspect-crystal-cavern-01-2": { x: 2920, y: 1560 },
  "regional-inspect-crystal-cavern-01-3": { x: 3540, y: 2020 },
  // thunder-plateau-01
  "regional-inspect-thunder-plateau-01-1": { x: 3740, y: 540 },
  "regional-inspect-thunder-plateau-01-2": { x: 1240, y: 700 },
  "regional-inspect-thunder-plateau-01-3": { x: 6120, y: 960 },
  // embercliff-flats-01
  "regional-inspect-embercliff-flats-01-1": { x: 4620, y: 280 },
  "regional-inspect-embercliff-flats-01-2": { x: 4640, y: 840 },
  "regional-inspect-embercliff-flats-01-3": { x: 460, y: 2000 },
  // ironwhorl-quarry-01
  "regional-inspect-ironwhorl-quarry-01-1": { x: 860, y: 320 },
  "regional-inspect-ironwhorl-quarry-01-2": { x: 2840, y: 3080 },
  "regional-inspect-ironwhorl-quarry-01-3": { x: 6360, y: 900 },
  // spirit-wreck-01
  "regional-inspect-spirit-wreck-01-1": { x: 260, y: 980 },
  "regional-inspect-spirit-wreck-01-2": { x: 4180, y: 380 },
  "regional-inspect-spirit-wreck-01-3": { x: 5960, y: 740 },
  // frostglass-basin-01
  "regional-inspect-frostglass-basin-01-1": { x: 660, y: 2200 },
  "regional-inspect-frostglass-basin-01-2": { x: 4240, y: 1780 },
  "regional-inspect-frostglass-basin-01-3": { x: 6500, y: 920 },
  // shadowveil-pavilion-01
  "regional-inspect-shadowveil-pavilion-01-1": { x: 5580, y: 440 },
  "regional-inspect-shadowveil-pavilion-01-2": { x: 1480, y: 920 },
  "regional-inspect-shadowveil-pavilion-01-3": { x: 3420, y: 3540 },
  // pollen-bells-01
  "regional-inspect-pollen-bells-01-1": { x: 260, y: 860 },
  "regional-inspect-pollen-bells-01-2": { x: 2080, y: 1660 },
  "regional-inspect-pollen-bells-01-3": { x: 5240, y: 740 },
  // wind-rise-01
  "regional-inspect-wind-rise-01-1": { x: 1720, y: 2420 },
  "regional-inspect-wind-rise-01-2": { x: 1880, y: 1600 },
  "regional-inspect-wind-rise-01-3": { x: 260, y: 820 },
  // bell-pines-01
  "regional-inspect-bell-pines-01-1": { x: 5640, y: 3860 },
  "regional-inspect-bell-pines-01-2": { x: 5720, y: 2880 },
  "regional-inspect-bell-pines-01-3": { x: 2880, y: 1760 },
  // moon-mirror-01
  "regional-inspect-moon-mirror-01-1": { x: 2620, y: 320 },
  "regional-inspect-moon-mirror-01-2": { x: 4920, y: 1760 },
  "regional-inspect-moon-mirror-01-3": { x: 6840, y: 320 },
  // plum-ridge-01
  "regional-inspect-plum-ridge-01-1": { x: 6260, y: 3200 },
  "regional-inspect-plum-ridge-01-2": { x: 3460, y: 2400 },
  "regional-inspect-plum-ridge-01-3": { x: 2160, y: 1320 },
  // sun-ruins-01
  "regional-inspect-sun-ruins-01-1": { x: 6020, y: 1760 },
  "regional-inspect-sun-ruins-01-2": { x: 4640, y: 320 },
  "regional-inspect-sun-ruins-01-3": { x: 1620, y: 440 },
  // wildwood-01
  "regional-inspect-wildwood-01-1": { x: 9140, y: 340 },
  "regional-inspect-wildwood-01-2": { x: 7160, y: 400 },
  "regional-inspect-wildwood-01-3": { x: 300, y: 1700 },
  // whitecrown-glacier-01 (G6.228) หลักหินข้างประตูใต้ และคริสตัลใต้ประตูตะวันตก ไม่ทับจุดที่ผู้เล่นโผล่
  "survey-inspect-whitecrown-glacier-01-1": { x: 6550, y: 6670 },
  "survey-inspect-whitecrown-glacier-01-2": { x: 950, y: 4170 },
  // jadecrag-valley-01 (G6.223 · ผังฝูงใหม่) จุดพักหน้าประตูย้ายไปข้างคริสตัลริมประตู ไม่ชิดหยก
  "regional-inspect-jadecrag-valley-01-1": { x: 540, y: 3000 },
  "regional-inspect-jadecrag-valley-01-2": { x: 3940, y: 580 },
  "regional-inspect-jadecrag-valley-01-3": { x: 2600, y: 3280 },
  "survey-inspect-jadecrag-valley-01-1": { x: 320, y: 2320 },
};

/** จุดเดิมที่ย้ายแล้ว · รหัสที่ไม่มีในตารางคืนตัวเดิม */
export function placed<T extends { readonly x: number; readonly y: number }>(points: Readonly<Record<string, T>>): Record<string, T> {
  return Object.fromEntries(Object.entries(points).map(([ref, p]) => [ref, SURVEY_PLACES[ref] ? { ...p, ...SURVEY_PLACES[ref] } : p]));
}
