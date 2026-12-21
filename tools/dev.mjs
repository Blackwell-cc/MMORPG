// เปิดเซิร์ฟเวอร์และหน้าเกมพร้อมกันด้วยคำสั่งเดียว: npm run dev
// (G18.10 แชมป์ 15 ธ.ค.) npm run playtest = เหมือนกันแต่เซิร์ฟเวอร์เปิดโหมดทดลองเล่น (เซฟแยก packages/server/data/playtest.sqlite)
import { spawn } from "node:child_process";
import { connect } from "node:net";

const playtest = process.argv.includes("--playtest");
const classes=process.env.UPCLASS_TRIAL_CLASSES ?? "1";
const env = { ...process.env, UPCLASS_TRIAL_CLASSES: classes, VITE_UPCLASS_CLASSES: classes, UPCLASS_MAGE_TEST_POINTS: process.env.UPCLASS_MAGE_TEST_POINTS ?? "1", ...(playtest ? { UPCLASS_PLAYTEST: "1" } : {}) };
if (playtest) console.log("[playtest] โหมดทดลองเล่น · ปิด npm run dev ก่อน (ใช้พอร์ตเดียวกัน) · เซฟแยกจากเกมปกติ");

/** มีโปรแกรมรอรับที่พอร์ตนี้อยู่แล้วไหม (ต่อได้ = มีคนใช้) */
function portBusy(port) {
  return new Promise((done) => {
    const s = connect({ port, host: "localhost" });
    s.setTimeout(1000);
    s.once("connect", () => { s.destroy(); done(true); });
    s.once("timeout", () => { s.destroy(); done(false); });
    s.once("error", () => done(false));
  });
}

// โหมดทดลอง: ถ้าเกมปกติ (npm run dev) เปิดค้างอยู่ จะเข้าเกมปกติโดยไม่รู้ตัว จึงหยุดและบอกให้ปิดก่อน
if (playtest) {
  const busy = [];
  for (const port of [2567, 5173]) if (await portBusy(port)) busy.push(port);
  if (busy.length > 0) {
    console.log(`[playtest] เปิดไม่ได้: พอร์ต ${busy.join(" และ ")} ถูกใช้อยู่ (น่าจะเปิด npm run dev ค้างไว้)`);
    console.log("[playtest] ปิดหน้าต่าง npm run dev ก่อน (กด Ctrl+C ในหน้าต่างนั้น) แล้วสั่ง npm run playtest ใหม่");
    process.exit(1);
  }
}

/** หน้าเกม (vite.config.ts: พอร์ต 5173 strictPort) · โหมดทดลองบอกที่อยู่เมื่อเซิร์ฟเวอร์และหน้าเกมพร้อมทั้งคู่ */
const GAME_URL = "http://localhost:5173/";
const ready = { server: false, client: false };
let announced = false;
function markReady(name, raw) {
  if (!playtest || announced) return;
  const text = raw.replace(/\x1b\[[0-9;]*m/g, ""); // ตัดรหัสสีของ vite
  if (name === "server" && text.includes("UPCLASS server")) ready.server = true;
  if (name === "client" && text.includes("localhost:5173")) ready.client = true;
  if (ready.server && ready.client) {
    announced = true;
    console.log(`\n[playtest] พร้อมแล้ว เปิดเกมที่ ${GAME_URL}\n[playtest] ปิดเกม: กด Ctrl+C ในหน้าต่างนี้\n`);
  }
}
// ตรวจไม่เจอข้อความพร้อมภายใน 30 วินาที (เช่นรูปแบบข้อความเปลี่ยน) ก็ยังบอกที่อยู่ พร้อมให้ดูข้อความผิดพลาดด้านบน
if (playtest) {
  setTimeout(() => {
    if (announced) return;
    announced = true;
    console.log(`\n[playtest] ยังไม่เห็นว่าเซิร์ฟเวอร์และหน้าเกมพร้อม ลองเปิด ${GAME_URL} ถ้าไม่ขึ้น ดูข้อความผิดพลาดด้านบน\n`);
  }, 30_000).unref();
}

const procs = [
  ["server", ["run", "dev", "-w", "@upclass/server"]],
  ["client", ["run", "dev", "-w", "@upclass/client"]],
].map(([name, args]) => {
  const p = spawn("npm", args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32", env });
  const tag = `[${name}] `;
  p.stdout.on("data", (d) => {
    process.stdout.write(String(d).replace(/^/gm, tag));
    markReady(name, String(d));
  });
  p.stderr.on("data", (d) => process.stderr.write(String(d).replace(/^/gm, tag)));
  p.on("exit", (code) => console.log(`${tag}ปิดแล้ว (code ${code})`));
  return p;
});

const stop = () => { for (const p of procs) p.kill(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
