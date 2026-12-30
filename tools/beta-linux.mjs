// (G17.61 แชมป์ 31 ธ.ค. 2026) ตัวช่วย Linux ของ beta-update / beta-keep: ทำงานคู่กับ beta-win.mjs (เลือกใน beta-os.mjs)
// เซิร์ฟเวอร์เปิดเป็นหน่วยของ systemd ฝั่งผู้ใช้ (systemd-run --user) ไม่ใช่ลูกของหน้าต่างคำสั่ง:
// ตัดการเชื่อมต่อแล้วเกมยังเปิดอยู่ · ไม่ต้องใช้สิทธิ์ root · ต้องสั่ง loginctl enable-linger ให้ผู้ใช้ก่อน (setup-ubuntu.sh ทำให้)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

/** บรรทัดของ ss -H -ltnp → { pid } · ไม่มีบรรทัด = null · โปรเซสของผู้ใช้อื่น ss ไม่บอก pid = 0 (พอร์ตไม่ว่าง) */
export function listenerOf(out) {
  const line = out.split("\n").find((l) => l.trim());
  if (!line) return null;
  return { pid: Number(/\bpid=(\d+)/.exec(line)?.[1] ?? 0) };
}

function commandOf(pid) {
  try {
    return readFileSync(`/proc/${pid}/cmdline`, "utf8").replaceAll("\0", " ").trim();
  } catch {
    return "";
  }
}

export function portOwner(port) {
  const r = spawnSync("ss", ["-H", "-ltnp", `sport = :${Number(port)}`], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ถามพอร์ต ${port} ไม่ได้ (ss): ${(r.stderr || r.error?.message || "").trim()}`);
  const owner = listenerOf(r.stdout);
  return owner && { ...owner, cmd: owner.pid ? commandOf(owner.pid) : "" };
}

/** ชื่อหน่วยของ systemd จากชื่อหน้าต่าง · ต่อท้ายด้วยเวลา: ชื่อซ้ำกับตัวที่เพิ่งปิดเปิดไม่ได้ */
export const unitName = (title, now = Date.now()) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${now}`;

/** คำสั่ง systemd-run ที่เปิด args ในโฟลเดอร์ dir · ค่าตั้งส่งเป็นรายการ ไม่ผ่าน shell */
export function runArgs({ unit, dir, env, args, consoleLog }) {
  return [
    "--user",
    "--collect",
    "--quiet",
    `--unit=${unit}`,
    `--working-directory=${dir}`,
    ...Object.entries(env).map(([k, v]) => `--setenv=${k}=${v}`),
    ...(consoleLog ? [`--property=StandardOutput=append:${consoleLog}`, `--property=StandardError=append:${consoleLog}`] : []),
    "--",
    ...args,
  ];
}

export function startUnit({ title, dir, env, args, consoleLog }) {
  const unit = unitName(title);
  const r = spawnSync("systemd-run", runArgs({ unit, dir, env, args, consoleLog }), { encoding: "utf8" });
  if (r.status !== 0) return { ok: false, unit, err: (r.stderr || r.error?.message || "").trim() };
  const pid = Number(spawnSync("systemctl", ["--user", "show", "-p", "MainPID", "--value", unit], { encoding: "utf8" }).stdout?.trim() || 0);
  return { ok: true, unit, pid, err: "" };
}
