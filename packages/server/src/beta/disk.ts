// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) ไฟล์เซฟอยู่บนฮาร์ดดิสก์จานหมุนไหม: npm run beta เตือนก่อนเปิด
//
// ผลวัด G18.23 (main f8bd86bc, 30 คน): เซฟทุกครั้งที่ตีมอนตาย รอดิสก์ราว 34 ms บนฮาร์ดดิสก์จานหมุน (SSD 0.6 ms)
// เกมจึงกระตุก 0.2–0.5 วินาทีทุกช่วง 5 วินาที ส่วนบน SSD ไม่กระตุกเลย (tools/load/results/2026-12-18-g1823-main-f8bd86bc.json)
//
// ตรวจเฉพาะ Windows: ถาม Windows ว่าดิสก์ของไดรฟ์นั้นเป็นชนิดไหน (Get-PhysicalDisk MediaType ซึ่ง Windows ตั้งจากที่ดิสก์บอกเอง)
// ตอบ HDD = เตือน · SSD = บอกว่าดี · อย่างอื่น (Unspecified ไดรฟ์เครือข่าย USB บางรุ่น ถามไม่สำเร็จ) = ไม่รู้ ไม่เตือน ไม่เดา
// ไม่ตรวจ Linux: ดิสก์เสมือนของเซิร์ฟเวอร์เช่ามักแจ้งว่าเป็นจานหมุนทั้งที่เป็น SSD จึงเชื่อไม่ได้
// ไม่เคยหยุดการเปิดเซิร์ฟเวอร์ แค่เตือน · ใช้เวลาราว 2–4 วินาที (เปิด PowerShell) จำกัดไว้ 8 วินาที
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type DiskKind = "hdd" | "ssd" | "unknown";

export interface SaveDisk {
  kind: DiskKind;
  /** อักษรไดรฟ์ เช่น "D" (Windows เท่านั้น) */
  drive?: string;
  /** ชื่อรุ่นดิสก์ตามที่ Windows แจ้ง */
  model?: string;
}

/** ถามชนิดดิสก์ของอักษรไดรฟ์หนึ่ง ได้ "MediaType|FriendlyName" หรือโยนข้อผิดพลาด */
export type DiskProbe = (drive: string) => string;

export const PROBE_TIMEOUT_MS = 8000;

/** อักษรไดรฟ์ที่ไฟล์อยู่จริง (ตามทางลัดโฟลเดอร์ เช่น junction ไปถึงปลายทาง) · ไม่ใช่ Windows หรือเป็นที่อยู่เครือข่าย = undefined */
export function driveLetterOf(file: string, platform: NodeJS.Platform = process.platform): string | undefined {
  if (platform !== "win32") return undefined;
  let p = resolve(file);
  // ไฟล์เซฟอาจยังไม่มี: ไล่ขึ้นไปหาโฟลเดอร์แรกที่มีอยู่ แล้วถามที่อยู่จริงของมัน
  for (let dir = p; ; dir = dirname(dir)) {
    if (existsSync(dir)) {
      try {
        p = realpathSync.native(dir);
      } catch {
        // อ่านที่อยู่จริงไม่ได้: ใช้ที่อยู่ตามที่ตั้งไว้
      }
      break;
    }
    if (dirname(dir) === dir) break;
  }
  const m = /^([A-Za-z]):[\\/]/.exec(p);
  return m ? m[1]!.toUpperCase() : undefined;
}

/** อ่านคำตอบ "MediaType|FriendlyName" */
export function parseProbe(out: string): Pick<SaveDisk, "kind" | "model"> {
  const line = out.trim().split(/\r?\n/)[0] ?? "";
  const bar = line.indexOf("|");
  const media = (bar < 0 ? line : line.slice(0, bar)).trim().toUpperCase();
  const model = bar < 0 ? undefined : line.slice(bar + 1).trim() || undefined;
  const kind: DiskKind = media === "HDD" ? "hdd" : media === "SSD" || media === "SCM" ? "ssd" : "unknown";
  return model ? { kind, model } : { kind };
}

/** ถาม Windows ผ่าน PowerShell (อักษรไดรฟ์ผ่านการตรวจแล้ว ไม่มีค่าอื่นจากภายนอกในคำสั่ง) */
export const windowsProbe: DiskProbe = (drive) => {
  if (!/^[A-Z]$/.test(drive)) throw new Error(`อักษรไดรฟ์ไม่ถูกต้อง: ${drive}`);
  const script =
    `$ErrorActionPreference='Stop'; $p = Get-Partition -DriveLetter ${drive}; ` +
    `$d = Get-PhysicalDisk | Where-Object { $_.DeviceId -eq [string]$p.DiskNumber }; ` +
    `if ($d) { [string]$d.MediaType + '|' + $d.FriendlyName }`;
  return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
    timeout: PROBE_TIMEOUT_MS,
    windowsHide: true,
    stdio: ["ignore", "pipe", "ignore"],
  });
};

/** ดิสก์ของไฟล์เซฟ · ถามไม่สำเร็จ = unknown */
export function saveDiskOf(file: string, opts: { platform?: NodeJS.Platform; probe?: DiskProbe } = {}): SaveDisk {
  const drive = driveLetterOf(file, opts.platform);
  if (!drive) return { kind: "unknown" };
  try {
    return { drive, ...parseProbe((opts.probe ?? windowsProbe)(drive)) };
  } catch {
    return { kind: "unknown", drive };
  }
}

/** ข้อความสำหรับหน้าต่างคำสั่ง (ไม่มีบรรทัด = ไม่รู้ชนิดดิสก์ ไม่ต้องพูดอะไร) */
export function saveDiskMessage(disk: SaveDisk): { warn: boolean; lines: string[] } {
  const where = `${disk.drive}:${disk.model ? ` (${disk.model})` : ""}`;
  if (disk.kind === "ssd") return { warn: false, lines: [`ไฟล์เซฟอยู่บน SSD ${where} ดีแล้ว`] };
  if (disk.kind !== "hdd") return { warn: false, lines: [] };
  return {
    warn: true,
    lines: [
      `คำเตือน: ไฟล์เซฟอยู่บนฮาร์ดดิสก์จานหมุน ${where}`,
      "เกมบันทึกทุกครั้งที่ตีมอนตาย จานหมุนใช้ราว 34 ms ต่อครั้ง (SSD 0.6 ms) ผลทดสอบ 30 คน: เกมกระตุก 0.2–0.5 วินาทีทุกไม่กี่วินาที บน SSD ไม่กระตุกเลย",
      "ย้ายเซฟไปไว้บน SSD (เครื่องแชมป์คือ C:) ด้วย UPCLASS_SAVE_FILE · ขั้นตอนย้ายใน docs/beta-deploy.md หัวข้อ \"ไฟล์เซฟต้องอยู่บน SSD\"",
    ],
  };
}
