// (G17.34 แชมป์ ทีม E 24 ธ.ค. 2026) ตัวช่วย Windows ที่ beta-update และ open-online ใช้ร่วมกัน (ย้ายมาจาก beta-update.mjs ไม่เปลี่ยนการทำงาน)
import { spawnSync } from "node:child_process";

export function powershell(script, env = {}) {
  const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `[Console]::OutputEncoding = [Text.Encoding]::UTF8; ${script}`], {
    env: { ...process.env, ...env },
    encoding: "utf8",
    windowsHide: true,
  });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
}

/** โปรเซสที่ฟังพอร์ตนี้อยู่ (PID และคำสั่งที่เปิด) · ไม่มี = null */
export function portOwner(port) {
  const r = powershell(
    `$c = Get-NetTCPConnection -State Listen -LocalPort ${Number(port)} -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
      `if ($c) { $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)"; ` +
      `[pscustomobject]@{ pid = [int]$c.OwningProcess; cmd = [string]$p.CommandLine } | ConvertTo-Json -Compress }`,
  );
  return r.out ? JSON.parse(r.out) : null;
}

/**
 * เปิดคำสั่งผ่าน WMI (Win32_Process.Create): ไม่ใช่ลูกของหน้าต่างนี้ ปิดหน้าต่างนี้แล้วยังอยู่
 * show = ค่า ShowWindow (0 ซ่อน · 1 ปกติ · 7 ย่อไว้ไม่แย่งหน้าจอ) · คืน { ok, rv, pid, err }
 */
export function wmiStart(commandLine, dir, show = 1) {
  const r = powershell(
    `$si = ([wmiclass]"Win32_ProcessStartup").CreateInstance(); $si.ShowWindow = [uint16]$env:UPD_SHOW; ` +
      `$r = ([wmiclass]"Win32_Process").Create($env:UPD_CMD, $env:UPD_DIR, $si); "$($r.ReturnValue) $($r.ProcessId)"`,
    { UPD_CMD: commandLine, UPD_DIR: dir, UPD_SHOW: String(show) },
  );
  const [rv, pid] = r.out.split(/\s+/).map(Number);
  return { ok: r.ok && rv === 0, rv, pid, err: r.err };
}

/** คำสั่งที่เปิดโปรเซสนั้น และ PID แม่ · ไม่มีโปรเซส = null */
export function processInfo(pid) {
  const r = powershell(
    `$p = Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}"; ` +
      `if ($p) { [pscustomobject]@{ pid = [int]$p.ProcessId; parent = [int]$p.ParentProcessId; name = [string]$p.Name; cmd = [string]$p.CommandLine } | ConvertTo-Json -Compress }`,
  );
  return r.out ? JSON.parse(r.out) : null;
}
