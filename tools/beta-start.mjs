// (G17.7 แชมป์ ทีม F 16 ธ.ค. 2026) เปิดเกมโหมดจริง (เบต้า) ด้วยคำสั่งเดียว: npm run beta
// 1) อ่านค่าตั้ง (.env ที่รากคลัง ถ้ามี + ตัวแปรแวดล้อม) ผิดกติกา = หยุดก่อน build
// 2) build หน้าเกม (packages/client/dist) และเขียน build-info.json (commit ที่ build)
// 3) เปิดเซิร์ฟเวอร์: หน้าเกม + WebSocket พอร์ตเดียว (UPCLASS_ENV=production)
//    (G17.44) เซิร์ฟเวอร์อยู่ในโปรเซสลูก (ไฟล์นี้กับ --serve) โปรเซสนี้เฝ้า: ล้มเองแล้วเปิดใหม่ให้ · Ctrl+C ปิดทั้งคู่ (beta-keep.mjs)
//
//   npm run beta                 build แล้วเปิด
//   npm run beta -- --no-build   เปิดอย่างเดียว (build ไว้แล้ว)
//   npm run beta -- --check      ตรวจค่าตั้งอย่างเดียว ไม่ build ไม่เปิด
//
// ไม่ deploy ไม่เปิดเน็ตเอง: เปิดให้คนนอกเข้าได้หรือไม่ ขึ้นกับเครื่องและเครือข่ายที่เจ้าของเลือก (docs/beta-deploy.md)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stampPages } from "./beta-client-build.mjs";
import { loadBetaEnv } from "./beta-env.mjs";
import { keepServer } from "./beta-keep.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
// ค่าที่ตั้งในหน้าต่างคำสั่งมาก่อนค่าในไฟล์ .env (หรือไฟล์ที่ UPCLASS_ENV_FILE ชี้ G18.27)
const envFile = loadBetaEnv(root);
const serve = args.includes("--serve"); // โปรเซสลูกที่ตัวเฝ้าเปิด: ตรวจและ build ไปแล้ว เปิดเซิร์ฟเวอร์อย่างเดียว
if (envFile && !serve) console.log(`[beta] อ่านค่าตั้งจาก ${envFile}`);
process.env.UPCLASS_ENV = "production";

const { register } = await import("tsx/esm/api");
register();
if (serve) {
  // (G17.58) เกมจริงได้คิวหน่วยประมวลผลก่อนงานอื่นในเครื่อง · ตั้งไม่ได้ (Linux ที่ไม่ใช่ root) ก็เปิดเกมต่อ
  try { setPriority(constants.priority.PRIORITY_HIGH); } catch { /* ใช้ลำดับปกติ */ }
  await import(pathToFileURL(join(root, "packages/server/src/index.ts")).href);
  await new Promise(() => {}); // เซิร์ฟเวอร์จบโปรเซสเองตอนปิด
}
const { readBetaConfig, BetaConfigError } = await import(pathToFileURL(join(root, "packages/server/src/beta/config.ts")).href);
const { saveLeftoverProblem } = await import(pathToFileURL(join(root, "packages/server/src/beta/backup.ts")).href);
const { saveDiskOf, saveDiskMessage } = await import(pathToFileURL(join(root, "packages/server/src/beta/disk.ts")).href);

let cfg;
try {
  cfg = readBetaConfig(process.env);
} catch (err) {
  if (err instanceof BetaConfigError) {
    console.error(`[beta] เปิดไม่ได้: ${err.message}`);
    console.error("[beta] ดูตัวอย่างใน .env.example และคู่มือ docs/beta-deploy.md");
    process.exit(1);
  }
  throw err;
}
console.log(`[beta] พอร์ต ${cfg.port} · เซฟ ${cfg.saveFile} · รหัสเชิญ ${cfg.inviteCodes.size} รหัส · ผู้เล่นสูงสุด ${cfg.maxPlayers || "ไม่จำกัด"} · สำรองทุก ${cfg.backup.everyHours || "–"} ชม.`);
// (G17.22) บันทึกเหตุการณ์ (เข้า ออก หลุดพร้อมรหัสปิด ข้อผิดพลาด) ลงไฟล์รายวันด้วย ไม่ใช่แค่หน้าต่างนี้
console.log(`[beta] บันทึกเหตุการณ์ลงไฟล์ ${join(cfg.logDir, "server-<วันที่>.log")} (UPCLASS_LOG_DIR)`);
// (G17.12 แชมป์ 17 ธ.ค.) เซฟหายแต่มีไฟล์ค้างจากการกู้คืน: บอกทางแก้ก่อน build (เซิร์ฟเวอร์เองก็ตรวจซ้ำก่อนเปิดเซฟ)
const leftover = saveLeftoverProblem(cfg.saveFile);
if (leftover) {
  console.error(leftover.split("\n").map((line) => `[beta] ${line}`).join("\n"));
  process.exit(1);
}
// (G18.23 แชมป์ 18 ธ.ค.) เซฟบนฮาร์ดดิสก์จานหมุนทำเกมกระตุก: เตือนอย่างเดียว ไม่หยุด (ตรวจเฉพาะ Windows ไม่รู้ชนิด = เงียบ)
const disk = saveDiskMessage(saveDiskOf(cfg.saveFile));
for (const line of disk.lines) (disk.warn ? console.warn : console.log)(`[beta] ${line}`);
if (args.includes("--check")) process.exit(0);

if (!args.includes("--no-build")) {
  console.log("[beta] กำลัง build หน้าเกม…");
  // Windows เรียก npm ผ่าน shell (npm.cmd) · ส่งเป็นคำสั่งเดียว ไม่มีค่าจากภายนอก จึงไม่ต้องกลัวอักขระพิเศษ
  const build = "npm run build -w @upclass/client";
  const r = process.platform === "win32"
    ? spawnSync(build, { cwd: root, stdio: "inherit", shell: true })
    : spawnSync("npm", build.split(" ").slice(1), { cwd: root, stdio: "inherit" });
  if (r.status !== 0) {
    console.error("[beta] build ไม่ผ่าน ไม่เปิดเซิร์ฟเวอร์");
    process.exit(r.status ?? 1);
  }
  let commit = "unknown";
  try {
    commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" }).trim();
    if (dirty) commit += "-dirty";
  } catch {
    // ไม่มี git (เช่นคัดลอกไฟล์มาวางบนเซิร์ฟเวอร์): ใช้ UPCLASS_VERSION แทนได้
  }
  writeFileSync(join(cfg.clientDist, "build-info.json"), JSON.stringify({ commit, builtAt: new Date().toISOString() }, null, 2));
  if (commit !== "unknown") stampPages(cfg.clientDist, commit); // (G17.42) หน้าเกมรู้รุ่นของตัวเอง
  console.log(`[beta] build เสร็จ รุ่น ${commit}`);
} else if (!existsSync(join(cfg.clientDist, "index.html"))) {
  console.error(`[beta] ยังไม่มีหน้าเกมที่ build แล้วใน ${cfg.clientDist} (สั่ง npm run beta โดยไม่ใส่ --no-build)`);
  process.exit(1);
}

process.exit(await keepServer({ script: fileURLToPath(import.meta.url), args: ["--no-build", "--serve"], saveFile: cfg.saveFile, port: cfg.port, host: cfg.host }));
