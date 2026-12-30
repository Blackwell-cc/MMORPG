// (G17.61 แชมป์ 31 ธ.ค. 2026) เครื่องเช่าเปิดใหม่ (รีสตาร์ต) แล้วเปิดเกมรุ่นล่าสุดเอง
// systemd (upclass-boot.service) เรียกครั้งเดียวตอนเครื่องพร้อม · อ่านรุ่นจาก ~/.upclass/online-state.json ที่ beta-update จดไว้
// ใช้ beta-update start ของรุ่นนั้น: สำรองเซฟก่อน เปิด ตรวจ /health · พอร์ตไม่ว่าง = ไม่ทำอะไร
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

/** คำสั่ง beta-update start จากไฟล์ที่จดไว้ */
export function startArgs(state) {
  return [
    join(state.folder, "tools/beta-update.mjs"),
    "start",
    "--new", state.folder,
    "--env", state.env,
    "--tmp", state.tmp,
    "--tunnel-metrics", state.tunnelMetrics,
    "--expect-version", state.version,
    ...Object.entries(state.sets).flatMap(([k, v]) => ["--set", `${k}=${v}`]),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.env.UPCLASS_ONLINE_STATE || join(homedir(), ".upclass", "online-state.json");
  const state = JSON.parse(readFileSync(file, "utf8"));
  const r = spawnSync(process.execPath, startArgs(state), { cwd: state.folder, stdio: "inherit" });
  process.exit(r.status ?? 1);
}
