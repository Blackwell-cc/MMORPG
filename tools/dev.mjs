// เปิดเซิร์ฟเวอร์และหน้าเกมพร้อมกันด้วยคำสั่งเดียว: npm run dev
// (G18.10 แชมป์ 15 ธ.ค.) npm run playtest = เหมือนกันแต่เซิร์ฟเวอร์เปิดโหมดทดลองเล่น (เซฟแยก packages/server/data/playtest.sqlite)
import { spawn } from "node:child_process";

const playtest = process.argv.includes("--playtest");
const env = playtest ? { ...process.env, UPCLASS_PLAYTEST: "1" } : process.env;
if (playtest) console.log("[playtest] โหมดทดลองเล่น · ปิด npm run dev ก่อน (ใช้พอร์ตเดียวกัน) · เซฟแยกจากเกมปกติ");

const procs = [
  ["server", ["run", "dev", "-w", "@upclass/server"]],
  ["client", ["run", "dev", "-w", "@upclass/client"]],
].map(([name, args]) => {
  const p = spawn("npm", args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32", env });
  const tag = `[${name}] `;
  p.stdout.on("data", (d) => process.stdout.write(String(d).replace(/^/gm, tag)));
  p.stderr.on("data", (d) => process.stderr.write(String(d).replace(/^/gm, tag)));
  p.on("exit", (code) => console.log(`${tag}ปิดแล้ว (code ${code})`));
  return p;
});

const stop = () => { for (const p of procs) p.kill(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
