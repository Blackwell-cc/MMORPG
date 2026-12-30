// (G17.23 แชมป์ ทีม F 19 ธ.ค. 2026) beta-update build ต้องให้หน้าเกมได้สวิตช์แผนที่ชุดเดียวกับเซิร์ฟเวอร์
// รุ่น b0e06865 เคย build หน้าเกมโดยล้าง UPCLASS_* ทิ้ง: หน้าเกมปิดแผนที่ทั้งหมดทั้งที่เซิร์ฟเวอร์เปิด
// ตรวจตัวช่วยใน tools/beta-client-build.mjs และตาราง MAP_ROOMS จริงในโปรเซสลูก (สวิตช์อ่านตอน import)
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { clientSwitchNames, clientSwitches, mapDiff, sameMaps, serverVars, switchDiff } from "../../../../tools/beta-client-build.mjs";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const viteConfig = readFileSync(join(root, "packages/client/vite.config.ts"), "utf8");

/** แผนที่ที่โค้ดจริงเปิด เมื่อตั้งค่า env (โปรเซสลูก เหมือน mapsOf ใน beta-update) */
function openMaps(env: Record<string, string>): { maps: string[]; pines: string; plum: string } {
  const code = `
    const { MAP_ROOMS } = await import("@upclass/shared/data/world.ts");
    const { BELL_PINES, PLUM_RIDGE } = await import("@upclass/shared/data/maps.ts");
    console.log(JSON.stringify({ maps: Object.keys(MAP_ROOMS).sort(), pines: BELL_PINES.id, plum: PLUM_RIDGE.id }));`;
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (!k.startsWith("UPCLASS_") && v !== undefined) clean[k] = v;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { cwd: join(root, "packages/server"), env: { ...clean, ...env }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split("\n").pop()!);
}

test("ชื่อสวิตช์ที่หน้าเกมฝังอ่านจาก define ใน vite.config.ts จริง (มีแผนที่ใหม่ทั้งสอง)", () => {
  const names = clientSwitchNames(viteConfig);
  for (const n of ["UPCLASS_HOLLOWWOOD", "UPCLASS_BELL_PINES", "UPCLASS_PLUM_RIDGE", "UPCLASS_SUN_RUINS", "UPCLASS_WILDWOOD", "UPCLASS_POLLEN_BELLS", "UPCLASS_WIND_RISE", "UPCLASS_MOON_MIRROR", "UPCLASS_THUNDER_PLATEAU", "UPCLASS_IRONWHORL_QUARRY", "UPCLASS_SPIRIT_WRECK", "UPCLASS_FROSTGLASS_BASIN","UPCLASS_EMBERCLIFF_FLATS","UPCLASS_SHADOWVEIL_PAVILION","UPCLASS_WINTERSTORM_PASS","UPCLASS_WHITECROWN_GLACIER","UPCLASS_JADECRAG_VALLEY","UPCLASS_CLOUDWING_RIDGE","UPCLASS_DAWNSTEAM_GORGE"]) assert.ok(names.includes(n), n);
  assert.deepEqual(names, [...new Set(names)].sort(), "ไม่ซ้ำ เรียงแล้ว");
  assert.deepEqual(clientSwitchNames('define: { "process.env.UPCLASS_A": 1, x: process.env.UPCLASS_A }'), ["UPCLASS_A"]);
});

test("ค่าที่เซิร์ฟเวอร์เห็น = UPCLASS_* จากไฟล์ค่าตั้ง แล้ว --set ทับ · ชื่ออื่นไม่เกี่ยว", () => {
  const vars = serverVars({ UPCLASS_HOLLOWWOOD: "1", UPCLASS_BELL_PINES: "0", PORT: "8080", OTHER: "x" }, { UPCLASS_BELL_PINES: "1", UPCLASS_PLUM_RIDGE: "1" });
  assert.deepEqual(vars, { UPCLASS_HOLLOWWOOD: "1", UPCLASS_BELL_PINES: "1", UPCLASS_PLUM_RIDGE: "1" });
  assert.deepEqual(serverVars(), {});
});

test("สวิตช์หน้าเกมเหมือน define: \"1\" เท่านั้นที่เปิด", () => {
  assert.deepEqual(clientSwitches(["UPCLASS_A", "UPCLASS_B", "UPCLASS_C", "UPCLASS_D"], { UPCLASS_A: "1", UPCLASS_B: "true", UPCLASS_C: "0" }), {
    UPCLASS_A: "1",
    UPCLASS_B: "0",
    UPCLASS_C: "0",
    UPCLASS_D: "0",
  });
});

test("หน้าเกมที่ build โดยไม่ได้ค่าแผนที่ถูกจับได้ · ไม่ได้จด = ไม่รู้", () => {
  const want = { UPCLASS_HOLLOWWOOD: "1", UPCLASS_BELL_PINES: "1" };
  assert.deepEqual(switchDiff(want, want), []);
  assert.deepEqual(switchDiff({ UPCLASS_HOLLOWWOOD: "0" }, want), ["UPCLASS_HOLLOWWOOD หน้าเกม 0 ควรเป็น 1", "UPCLASS_BELL_PINES หน้าเกม ไม่มี ควรเป็น 1"]);
  assert.equal(switchDiff(undefined, want), null);
});

test("เทียบชุดแผนที่ไม่สนลำดับ · ชุดที่ไม่มี = ไม่รู้ · ข้อความบอกขาด/เกิน", () => {
  assert.equal(sameMaps(["b", "a"], ["a", "b"]), true);
  assert.equal(sameMaps(["a"], ["a", "b"]), false);
  assert.equal(sameMaps(undefined, ["a"]), null);
  assert.equal(mapDiff("หน้าเกม", ["a", "c"], ["a", "b"]), "หน้าเกม ขาด b · เกิน c");
});

test("โค้ดจริง: ไม่มีค่า = เปิดแค่ทุ่งแรกกับเมือง · ไฟล์ค่าตั้ง + --set แผนที่ใหม่ = เปิดชายสนและเนินเหมย", () => {
  const none = openMaps({});
  assert.deepEqual(none.maps, ["meadow-01", "town-01"]);
  const on = openMaps(serverVars({ UPCLASS_HOLLOWWOOD: "1" }, { UPCLASS_BELL_PINES: "1", UPCLASS_PLUM_RIDGE: "1" }));
  assert.ok(on.maps.includes(on.pines), `ชายสน ${on.pines}`);
  assert.ok(on.maps.includes(on.plum), `เนินเหมย ${on.plum}`);
  assert.ok(on.maps.includes("hollowwood-01"));
});

test("โค้ดจริง: เนินเหมยต้องเปิดป่าโพรงไม้และชายสนด้วย ไม่งั้นไม่เปิด", () => {
  const plumOnly = openMaps({ UPCLASS_PLUM_RIDGE: "1", UPCLASS_BELL_PINES: "1" });
  assert.ok(!plumOnly.maps.includes(plumOnly.plum), "ไม่มีป่าโพรงไม้ = เนินเหมยปิด");
});

test("Wildwood requires the complete upstream gate chain", () => {
  const all = { UPCLASS_HOLLOWWOOD:"1", UPCLASS_BELL_PINES:"1", UPCLASS_PLUM_RIDGE:"1", UPCLASS_SUN_RUINS:"1", UPCLASS_WILDWOOD:"1" };
  assert.ok(openMaps(all).maps.includes("wildwood-01"));
  // (G17.64) เนินเหมยเข้าจากป่าโพรงไม้ตรง ๆ ตั้งแต่ ad9580601 หุบสนจึงไม่อยู่ในทางไปป่าดงดิบแล้ว
  const upstream = Object.keys(all).filter((k) => k !== "UPCLASS_BELL_PINES");
  for (const k of upstream) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("wildwood-01"),k);
  assert.ok(openMaps({...all,UPCLASS_BELL_PINES:"0"}).maps.includes("wildwood-01"));
});

test("Pollen Bells opens only with both western approaches", () => {
  const all = { UPCLASS_HOLLOWWOOD:"1", UPCLASS_WEST_FIELDS:"1", UPCLASS_POLLEN_BELLS:"1" };
  assert.ok(openMaps(all).maps.includes("pollen-bells-01"));
  for (const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("pollen-bells-01"),k);
});

test("Wind Rise opens through Pollen Bells even when Sun Ruins is locked",()=>{
  const all = {UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_POLLEN_BELLS:"1",UPCLASS_WIND_RISE:"1"};
  const opened=openMaps(all).maps;
  assert.ok(opened.includes("wind-rise-01"));
  assert.ok(!opened.includes("sun-ruins-01"));
  for (const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("wind-rise-01"),k);
});

test("Moon Mirror opens with both neighbours, independently of Wind Rise",()=>{
  const all = {UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_POLLEN_BELLS:"1",UPCLASS_MOON_MIRROR:"1"};
  assert.ok(openMaps(all).maps.includes("moon-mirror-01"));
  for (const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("moon-mirror-01"),k);
});

test("Thunder Plateau needs Watchtower, independently of Moon Mirror",()=>{
  const all = {UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1"};
  assert.ok(openMaps(all).maps.includes("thunder-plateau-01"));
  for(const k of Object.keys(all))assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("thunder-plateau-01"),k);
});

test("Ironwhorl requires both approaches and its own flag",()=>{
  const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1"};
  assert.ok(openMaps(all).maps.includes("ironwhorl-quarry-01"));
  for(const k of Object.keys(all))assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("ironwhorl-quarry-01"),k);
});

test("Spirit Wreck requires both gates and its own flag",()=>{
  const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1"};
  assert.ok(openMaps(all).maps.includes("spirit-wreck-01"));
  for(const k of Object.keys(all))assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("spirit-wreck-01"),k);
});

test("Frostglass Basin requires a complete path through Spirit Wreck",()=>{
 const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1"};
 assert.ok(openMaps(all).maps.includes("frostglass-basin-01"));
 for(const k of Object.keys(all))assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("frostglass-basin-01"),k);
});

test("Embercliff Flats requires the Thunder Plateau path",()=>{
 const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_EMBERCLIFF_FLATS:"1"};
 assert.ok(openMaps(all).maps.includes("embercliff-flats-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("embercliff-flats-01"),k);
});
test("Shadowveil Pavilion requires the Frostglass Basin path",()=>{
 const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1",UPCLASS_SHADOWVEIL_PAVILION:"1"};
 assert.ok(openMaps(all).maps.includes("shadowveil-pavilion-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("shadowveil-pavilion-01"),k);
});
test("Winterstorm Pass requires the complete Shadowveil path",()=>{
 const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1",UPCLASS_SHADOWVEIL_PAVILION:"1",UPCLASS_WINTERSTORM_PASS:"1"};
 assert.ok(openMaps(all).maps.includes("winterstorm-pass-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("winterstorm-pass-01"),k);
});

test("Whitecrown Glacier requires the complete Winterstorm path",()=>{
 const all={UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1",UPCLASS_SHADOWVEIL_PAVILION:"1",UPCLASS_WINTERSTORM_PASS:"1",UPCLASS_WHITECROWN_GLACIER:"1"};
 assert.ok(openMaps(all).maps.includes("whitecrown-glacier-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("whitecrown-glacier-01"),k);
});

test("Jadecrag Valley requires Bell Pines",()=>{
 const all={UPCLASS_BELL_PINES:"1",UPCLASS_JADECRAG_VALLEY:"1"};
 assert.ok(openMaps(all).maps.includes("jadecrag-valley-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("jadecrag-valley-01"),k);
});

test("Dawnsteam Gorge requires Wildwood and Cloudwing",()=>{
 const all={UPCLASS_BELL_PINES:"1",UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1",UPCLASS_SHADOWVEIL_PAVILION:"1",UPCLASS_WINTERSTORM_PASS:"1",UPCLASS_WHITECROWN_GLACIER:"1",UPCLASS_CLOUDWING_RIDGE:"1",UPCLASS_PLUM_RIDGE:"1",UPCLASS_SUN_RUINS:"1",UPCLASS_WILDWOOD:"1",UPCLASS_DAWNSTEAM_GORGE:"1"};
 assert.ok(openMaps(all).maps.includes("dawnsteam-gorge-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("dawnsteam-gorge-01"),k);
});

test("Cloudwing Ridge requires both Bell Pines and Whitecrown Glacier",()=>{
 const all={UPCLASS_BELL_PINES:"1",UPCLASS_HOLLOWWOOD:"1",UPCLASS_WEST_FIELDS:"1",UPCLASS_THUNDER_PLATEAU:"1",UPCLASS_CARAVAN_CAMP:"1",UPCLASS_IRONWHORL_QUARRY:"1",UPCLASS_WINDMILL:"1",UPCLASS_SPIRIT_WRECK:"1",UPCLASS_FROSTGLASS_BASIN:"1",UPCLASS_SHADOWVEIL_PAVILION:"1",UPCLASS_WINTERSTORM_PASS:"1",UPCLASS_WHITECROWN_GLACIER:"1",UPCLASS_CLOUDWING_RIDGE:"1"};
 assert.ok(openMaps(all).maps.includes("cloudwing-ridge-01"));
 for(const k of Object.keys(all)) assert.ok(!openMaps({...all,[k]:"0"}).maps.includes("cloudwing-ridge-01"),k);
});
