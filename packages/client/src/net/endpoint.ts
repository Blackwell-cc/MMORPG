// (G18.61 แชมป์ ทีม G 22 ธ.ค. 2026) ที่อยู่เซิร์ฟเวอร์และรหัสเครื่องผู้เล่น ย้ายมาจาก connection.ts โดยไม่แก้เนื้อหา
// ไฟล์นี้เบา (ไม่ดึง Colyseus ข้อมูลแมพ ภารกิจ): ขั้นตรวจบัญชี/เลือกอาชีพ/รหัสเชิญใน main.ts ใช้ได้ก่อนตัวเกมโหลดเสร็จ
// connection.ts ส่งต่อทุกตัวเหมือนเดิม (import จาก connection.ts ได้ผลเดิม)
import { GAME_PORT } from "@upclass/shared/constants.ts";
import { playerSlot } from "../logic/player-slot.ts";

const KEY_STORAGE = "upclass.playerKey";

export { playerSlot };

/** รหัสสุ่มประจำเครื่องผู้เล่น ใช้แทนบัญชีจนถึงวง 4 */
export function getPlayerKey(slot = playerSlot()): string {
  const storageKey = slot ? `${KEY_STORAGE}.${slot}` : KEY_STORAGE;
  let key = localStorage.getItem(storageKey);
  if (!key) {
    key = crypto.randomUUID();
    localStorage.setItem(storageKey, key);
  }
  return key;
}

/** ชื่อบนหัว: ?name=... หรือ "นักล่า-" ตามด้วย 4 ตัวแรกของรหัสเครื่อง · (แชมป์ G1.2) ตัดที่ 16 code point ตามเซิร์ฟเวอร์ ไม่ใช่ 16 หน่วย UTF-16 */
export function playerName(playerKey: string, search = location.search): string {
  const fromUrl = new URLSearchParams(search).get("name")?.trim();
  return [...(fromUrl || `นักล่า-${playerKey.slice(0, 4)}`)].slice(0, 16).join("");
}

/**
 * ?port=2667 ต่อเซิร์ฟเวอร์พอร์ตอื่น (ทดสอบพร้อมกันหลายชุดในเครื่องเดียว)
 * (G17.7 แชมป์ ทีม F) ไฟล์ที่ build จริง: เซิร์ฟเวอร์อยู่ที่เดียวกับหน้าเกม (origin ของหน้า พอร์ตเดียว) ไม่ใช่ :2567
 */
export function defaultEndpoint(search = location.search, dev = import.meta.env.DEV, loc: Pick<Location, "protocol" | "hostname" | "host"> = location): string {
  const port = Number(new URLSearchParams(search).get("port"));
  const custom = Number.isInteger(port) && port > 0 && port < 65536;
  if (!dev && !custom) return `${loc.protocol}//${loc.host}`;
  return `${loc.protocol}//${loc.hostname}:${custom ? port : GAME_PORT}`;
}
