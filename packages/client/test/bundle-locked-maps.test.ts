// (G9.38 · แชมป์ 18 ธ.ค.) ผังแมพที่ยังปิดต้องไม่อยู่ในชุด JS ที่ผู้เล่นโหลด
// สร้างไคลเอนต์จริงด้วย vite สองรอบ (ไม่เขียนไฟล์): ปิดทุกสวิตช์ต้องไม่มีผังของแมพที่ล็อก
// เปิดทุกสวิตช์ต้องมีครบ (ยืนยันว่าเครื่องหมายที่ใช้ตรวจหาเจอจริงเมื่อผังอยู่ในชุด)
// เครื่องหมาย = จุดเกิดของผัง เช่น x:2509,y:1910,clearRadius:170 ซึ่งมีเฉพาะในไฟล์ผังนั้น
// ถ้าเทสต์นี้พัง แปลว่ามีโค้ดใหม่อ้างผังแมพที่ล็อกโดยไม่ผ่านสวิตช์ (ดู MAP_LAYOUTS ใน maps.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, type Rollup } from "vite";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { HOLLOWWOOD_01 } from "@upclass/shared/data/hollowwood.generated.ts";
import { FOREST_STAIRS, WATCHTOWER } from "@upclass/shared/data/west-fields.generated.ts";
import { CAMP_BASE } from "@upclass/shared/data/caravan-camp.generated.ts";
import { MILL_BASE, AMBER_BASE } from "@upclass/shared/data/windmill-bluff.generated.ts";
import { DAWNSTEAM_BASE } from "@upclass/shared/data/dawnsteam-gorge.generated.ts";
import { CLOUDWING_BASE } from "@upclass/shared/data/cloudwing-ridge.generated.ts";
import { JADECRAG_BASE } from "@upclass/shared/data/jadecrag-valley.generated.ts";
import { WHITE_CROWN_BASE } from "@upclass/shared/data/whitecrown-glacier.generated.ts";
import { WINTERSTORM_BASE } from "@upclass/shared/data/winterstorm-pass.generated.ts";
import { SHADOW_BASE } from "@upclass/shared/data/shadowveil-pavilion.generated.ts";
import { EMBER_BASE } from "@upclass/shared/data/embercliff-flats.generated.ts";
import { FROST_BASE } from "@upclass/shared/data/frostglass-basin.generated.ts";
import { SPIRIT_BASE } from "@upclass/shared/data/spirit-wreck.generated.ts";
import { IRON_BASE } from "@upclass/shared/data/ironwhorl-quarry.generated.ts";
import { THUNDER_BASE } from "@upclass/shared/data/thunder-plateau.generated.ts";
import { MOON_BASE } from "@upclass/shared/data/moon-mirror.generated.ts";
import { WIND_BASE } from "@upclass/shared/data/wind-rise.generated.ts";
import { POLLEN_BASE } from "@upclass/shared/data/pollen-bells.generated.ts";
import { WILDWOOD_BASE } from "@upclass/shared/data/wildwood.generated.ts";
import { SUN_BASE } from "@upclass/shared/data/sun-ruins.generated.ts";
import { PLUM_BASE } from "@upclass/shared/data/plum-ridge.generated.ts";
import { PINES_BASE } from "@upclass/shared/data/bell-pines.generated.ts";
import { CRYSTAL_BASE } from "@upclass/shared/data/crystal-cavern.generated.ts";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";

const CLIENT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FLAGS = ["UPCLASS_HOLLOWWOOD", "UPCLASS_WEST_FIELDS", "UPCLASS_CARAVAN_CAMP", "UPCLASS_WINDMILL", "UPCLASS_AMBER_BRIDGE", "UPCLASS_CRYSTAL_CAVERN", "UPCLASS_BELL_PINES", "UPCLASS_PLUM_RIDGE", "UPCLASS_SUN_RUINS", "UPCLASS_WILDWOOD", "UPCLASS_POLLEN_BELLS", "UPCLASS_WIND_RISE", "UPCLASS_MOON_MIRROR", "UPCLASS_THUNDER_PLATEAU", "UPCLASS_IRONWHORL_QUARRY", "UPCLASS_SPIRIT_WRECK", "UPCLASS_FROSTGLASS_BASIN","UPCLASS_EMBERCLIFF_FLATS","UPCLASS_SHADOWVEIL_PAVILION","UPCLASS_WINTERSTORM_PASS","UPCLASS_WHITECROWN_GLACIER","UPCLASS_JADECRAG_VALLEY","UPCLASS_CLOUDWING_RIDGE","UPCLASS_DAWNSTEAM_GORGE"];
const LOCKED: readonly MapLayout[] = [HOLLOWWOOD_01, FOREST_STAIRS, WATCHTOWER, CAMP_BASE, MILL_BASE, AMBER_BASE, CRYSTAL_BASE, PINES_BASE, PLUM_BASE, SUN_BASE, WILDWOOD_BASE, POLLEN_BASE, WIND_BASE, MOON_BASE, THUNDER_BASE, IRON_BASE, SPIRIT_BASE, FROST_BASE, EMBER_BASE, SHADOW_BASE, WINTERSTORM_BASE, WHITE_CROWN_BASE, JADECRAG_BASE, CLOUDWING_BASE, DAWNSTEAM_BASE];

/** จุดเกิดตามที่ตัวย่อโค้ดเขียน: {x:2509,y:1910,clearRadius:170} */
const marker = (l: MapLayout) => Object.entries(l.spawn).map(([k, v]) => `${k}:${v}`).join(",");

/** สร้างไคลเอนต์ด้วยสวิตช์ที่กำหนด คืนโค้ด JS ทั้งหมดของชุด */
async function bundle(on: boolean): Promise<string> {
  const saved = Object.fromEntries(FLAGS.map((k) => [k, process.env[k]]));
  for (const k of FLAGS) process.env[k] = on ? "1" : "0";
  try {
    const out = await build({ root: CLIENT, configFile: path.join(CLIENT, "vite.config.ts"), logLevel: "silent", build: { write: false, sourcemap: false } });
    const outputs = (Array.isArray(out) ? out : [out]) as Rollup.RollupOutput[];
    return outputs.flatMap((o) => o.output).filter((c): c is Rollup.OutputChunk => c.type === "chunk").map((c) => c.code).join("\n");
  } finally {
    for (const k of FLAGS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

test("ปิดทุกสวิตช์: ชุด JS ไม่มีผังแมพที่ล็อก 18 ผัง แต่มีทุ่งและหมู่บ้าน", async () => {
  const js = await bundle(false);
  const found = LOCKED.filter((l) => js.includes(marker(l))).map((l) => l.id);
  assert.deepEqual(found, [], `ผังที่ล็อกหลุดเข้าชุด: ${found.join(", ")}`);
  for (const l of [MEADOW_01, TOWN_01]) assert.ok(js.includes(`"${l.id}"`), `ไม่พบ ${l.id} ในชุด`);
});

test("เปิดทุกสวิตช์: ชุด JS มีผังครบทั้ง 18 ผัง (เครื่องหมายที่ใช้ตรวจหาเจอจริง)", async () => {
  const js = await bundle(true);
  const missing = LOCKED.filter((l) => !js.includes(marker(l))).map((l) => `${l.id} (${marker(l)})`);
  assert.deepEqual(missing, [], `ผังที่ควรมีแต่หาไม่เจอ: ${missing.join(", ")}`);
});
