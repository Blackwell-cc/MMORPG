// (G17.59 แชมป์ 31 ธ.ค. 2026) เกมย้ายเครื่องแล้ว: ตัวนี้อยู่ที่ลิงก์เก่า ส่งคนไปลิงก์ใหม่อย่างเดียว
//   node moved.mjs <ลิงก์ใหม่ https://…> [พอร์ต]
// หน้าเกมที่เปิดค้างอยู่จะถาม /account-api/status ตอนต่อใหม่: ตอบว่ายังไม่เข้าสู่ระบบ
// → หน้าเกมไปหน้าเข้าสู่ระบบเอง → ถูกส่งต่อไปลิงก์ใหม่ · ไม่มีเกม เซฟ หรือบัญชีในนี้
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const TARGET = /^https:\/\/[a-z0-9.-]+$/;

/** คำตอบของหนึ่งคำขอ: { code, body } หรือ { code: 302, location } */
export function answer(method, path, target) {
  if (path.startsWith("/health")) return { code: 200, body: { ok: true, moved: true } };
  if (path.startsWith("/account-api/status")) return { code: 200, body: { enabled: true, authenticated: false } };
  if (method !== "GET" && method !== "HEAD") return { code: 503, body: { error: "moved" } };
  // เฉพาะที่อยู่ในเว็บเดียวกัน: "//ที่อื่น" จะพาออกนอกเกม
  return { code: 302, location: target + (/^\/(?![/\\])/.test(path) ? path : "/") };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = String(process.argv[2] ?? "").replace(/\/$/, "");
  const port = Number(process.argv[3] ?? 8097);
  if (!TARGET.test(target)) throw new Error("ใส่ลิงก์ใหม่แบบ https://…");
  createServer((req, res) => {
    req.resume();
    const a = answer(req.method ?? "GET", String(req.url ?? "/"), target);
    res.writeHead(a.code, { "cache-control": "no-store", ...(a.location ? { location: a.location } : { "content-type": "application/json" }) });
    res.end(a.body ? JSON.stringify(a.body) : undefined);
  }).listen(port, "127.0.0.1", () => console.log(`ส่งต่อพอร์ต ${port} ไปลิงก์ใหม่`));
}
