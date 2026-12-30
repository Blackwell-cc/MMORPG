// (G18.71 แชมป์ ทีม H 23 ธ.ค. 2026) รันทดสอบแมพ (packages/server/test/youngleaf และ farm-crowd) ด้วยสวิตช์แมพชุดเดียวกับเกมออนไลน์
// `npm test` รันตอนสวิตช์ปิดหมด ทดสอบห้องจริงของแมพตะวันตกจึงถูกข้าม ตัวนี้ใช้ในรอบตรวจก่อนปล่อยเวอร์ชัน
//
//   npm run test:live-maps                                               รายชื่อแมพที่เก็บไว้ (LIVE_MAPS จาก /health ล่าสุด)
//   npm run test:live-maps -- --health http://127.0.0.1:8097/health      อ่านรายชื่อแมพจากเซิร์ฟเวอร์ที่รันอยู่ (อ่านอย่างเดียว)
//   npm run test:live-maps -- packages/server/test/youngleaf/camp.test.ts  รันเฉพาะไฟล์ที่ระบุ
//
// ไม่อ่าน .env ของ beta: ใช้รายชื่อแมพที่ /health ส่งออก (maps) แล้วเปิดเฉพาะสวิตช์ของแมพในรายชื่อ
// ก่อนรันจะเช็กใน process ลูกว่าสวิตช์ชุดนี้เปิดแมพตรงกับรายชื่อพอดี (MAP_ROOMS เดียวกับที่ /health ใช้) ไม่ตรง = หยุด
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** รายชื่อแผนที่ที่ใช้ตรวจการเปิดเบต้า G9.110 รวมพื้นที่ใหม่ · อัปเดตเมื่อเปิดหรือปิดแมพ */
export const LIVE_MAPS: readonly string[] = [
  "amber-root-01", "bell-pines-01", "caravan-camp-01", "crystal-cavern-01", "embercliff-flats-01", "forest-stairs-01",
  "frostglass-basin-01", "hollowwood-01", "winterstorm-pass-01", "whitecrown-glacier-01", "jadecrag-valley-01", "cloudwing-ridge-01", "dawnsteam-gorge-01", "ironwhorl-quarry-01", "meadow-01", "moon-mirror-01", "plum-ridge-01", "pollen-bells-01", "shadowveil-pavilion-01",
  "spirit-wreck-01", "sun-ruins-01", "thunder-plateau-01", "town-01", "watchtower-01", "wildwood-01", "wind-rise-01", "windmill-bluff-01",
];

/** แมพที่เปิดอยู่เสมอ ไม่มีสวิตช์ */
const ALWAYS = new Set(["meadow-01", "town-01"]);

/** สวิตช์ใน packages/shared/src/data/west-access.ts → แมพที่สวิตช์นั้นเปิดเอง (แมพที่ต่อจากมันใช้สวิตช์ของตัวเอง) */
export const SWITCH_MAPS: Readonly<Record<string, readonly string[]>> = {
  UPCLASS_HOLLOWWOOD: ["hollowwood-01"],
  UPCLASS_BELL_PINES: ["bell-pines-01"],
  UPCLASS_PLUM_RIDGE: ["plum-ridge-01"],
  UPCLASS_SUN_RUINS: ["sun-ruins-01"],
  UPCLASS_WILDWOOD: ["wildwood-01"],
  UPCLASS_WEST_FIELDS: ["forest-stairs-01", "watchtower-01"],
  UPCLASS_THUNDER_PLATEAU: ["thunder-plateau-01"],
  UPCLASS_EMBERCLIFF_FLATS: ["embercliff-flats-01"],
  UPCLASS_POLLEN_BELLS: ["pollen-bells-01"],
  UPCLASS_MOON_MIRROR: ["moon-mirror-01"],
  UPCLASS_WIND_RISE: ["wind-rise-01"],
  UPCLASS_CARAVAN_CAMP: ["caravan-camp-01"],
  UPCLASS_IRONWHORL_QUARRY: ["ironwhorl-quarry-01"],
  UPCLASS_WINDMILL: ["windmill-bluff-01"],
  UPCLASS_SPIRIT_WRECK: ["spirit-wreck-01"],
  UPCLASS_FROSTGLASS_BASIN: ["frostglass-basin-01"],
  UPCLASS_SHADOWVEIL_PAVILION: ["shadowveil-pavilion-01"],
  UPCLASS_WINTERSTORM_PASS: ["winterstorm-pass-01"],
  UPCLASS_DAWNSTEAM_GORGE: ["dawnsteam-gorge-01"],
  UPCLASS_CLOUDWING_RIDGE: ["cloudwing-ridge-01"],
  UPCLASS_JADECRAG_VALLEY: ["jadecrag-valley-01"],
  UPCLASS_WHITECROWN_GLACIER: ["whitecrown-glacier-01"],
  UPCLASS_AMBER_BRIDGE: ["amber-root-01"],
  UPCLASS_CRYSTAL_CAVERN: ["crystal-cavern-01"],
};

/** สวิตช์ที่เปิดแมพในรายชื่อ · แมพที่ไม่รู้จัก = โยนข้อผิดพลาด (ต้องเพิ่มใน SWITCH_MAPS ก่อน) */
export function switchesFor(maps: readonly string[]): Record<string, string> {
  const known = new Set([...ALWAYS, ...Object.values(SWITCH_MAPS).flat()]);
  const unknown = maps.filter((m) => !known.has(m));
  if (unknown.length) throw new Error(`ไม่รู้จักแมพ ${unknown.join(", ")} · เพิ่มสวิตช์ของแมพนี้ใน SWITCH_MAPS ของ tools/test-live-maps.mts`);
  const want = new Set(maps);
  return Object.fromEntries(Object.entries(SWITCH_MAPS).map(([name, own]) => [name, own.every((m) => want.has(m)) ? "1" : "0"]));
}

/** แมพที่ห้องเปิดจริงด้วยสวิตช์ชุดนี้ (process ลูก เพราะ world.ts อ่านสวิตช์ตอน import) */
function openedMaps(env: Record<string, string>): string[] {
  const code = `import("@upclass/shared/data/world.ts").then((w) => console.log(JSON.stringify(Object.keys(w.MAP_ROOMS).sort())))`;
  const r = spawnSync(process.execPath, ["--import", "tsx", "-e", code], { cwd: ROOT, env: { ...process.env, ...env }, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`เช็กแมพที่เปิดไม่ได้: ${r.stderr}`);
  return JSON.parse(r.stdout.trim().split("\n").at(-1)!) as string[];
}

async function mapsFromHealth(url: string): Promise<string[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${url} ตอบ ${res.status}`);
  const body = (await res.json()) as { maps?: unknown; version?: unknown };
  if (!Array.isArray(body.maps) || !body.maps.every((m) => typeof m === "string")) throw new Error(`${url} ไม่มีรายชื่อแมพ (maps)`);
  console.log(`รายชื่อแมพจาก ${url} (เวอร์ชัน ${String(body.version ?? "?")})`);
  return body.maps as string[];
}

function defaultFiles(): string[] {
  const dir = "packages/server/test/youngleaf";
  return [
    ...readdirSync(`${ROOT}/${dir}`).filter((f) => f.endsWith(".test.ts")).sort().map((f) => `${dir}/${f}`),
    "packages/server/test/rooms/farm-crowd.test.ts",
    // (G6.79) แมพว่างที่ยืมมอน: ทางเข้าออกจริงในห้องรันเมื่อสวิตช์แมพนั้นเปิด
    "packages/server/test/rooms/wild-crowd.test.ts",
  ];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const at = args.indexOf("--health");
  let maps: readonly string[] = LIVE_MAPS;
  if (at >= 0) {
    const url = args[at + 1];
    if (!url) throw new Error("--health ต้องตามด้วยที่อยู่ เช่น http://127.0.0.1:8097/health");
    maps = await mapsFromHealth(url);
    args.splice(at, 2);
  } else {
    console.log("รายชื่อแมพที่เก็บไว้ (LIVE_MAPS)");
  }
  const env = switchesFor(maps);
  const opened = openedMaps(env);
  const want = [...maps].sort();
  if (JSON.stringify(opened) !== JSON.stringify(want)) {
    const extra = opened.filter((m) => !want.includes(m));
    const missing = want.filter((m) => !opened.includes(m));
    throw new Error(`สวิตช์ชุดนี้เปิดแมพไม่ตรงรายชื่อ · เกิน: ${extra.join(", ") || "-"} · ขาด: ${missing.join(", ") || "-"}`);
  }
  const on = Object.entries(env).filter(([, v]) => v === "1").map(([k]) => k.replace("UPCLASS_", ""));
  const off = Object.entries(env).filter(([, v]) => v === "0").map(([k]) => k.replace("UPCLASS_", ""));
  console.log(`${opened.length} แมพ · เปิด ${on.length} สวิตช์ · ปิด: ${off.join(" ") || "-"}`);
  const files = args.length ? args : defaultFiles();
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", "--test-reporter=spec", ...files], {
    cwd: ROOT, env: { ...process.env, ...env }, stdio: "inherit",
  });
  process.exitCode = r.status ?? 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
