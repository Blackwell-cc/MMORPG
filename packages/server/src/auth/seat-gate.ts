// (G17.45 G17.47 แชมป์ 28 ธ.ค. 2026) ด่านบัญชีตั้งแต่คำขอจับคู่ (/matchmake) ก่อน Colyseus สร้างหรือจองที่ในห้อง
// เดิมตรวจบัญชีเฉพาะใน onAuth ของห้อง คนที่ไม่ได้เข้าสู่ระบบจึงสั่งให้เซิร์ฟเวอร์เปิดแผนที่ทิ้งเปล่า ๆ ได้เรื่อย ๆ
// createServer ตั้งด่านทุกครั้ง (ไม่มีบัญชี = ไม่มีด่าน เหมือนเดิม) · reconnect ใช้ตั๋วต่อใหม่ของคนที่เข้าแล้ว ไม่สร้างห้อง จึงไม่ตรวจ
// ห่อที่นี่ตั้งแต่โหลดไฟล์ ด่านรหัสเชิญ (beta/setup.ts guardMatchmaking) จึงห่อทับอีกชั้นและตรวจรหัสเชิญก่อนเสมอ
import { matchMaker } from "colyseus";

export interface SeatGate {
  /** ผ่านเงียบ ๆ หรือโยน ServerError แบบเดียวกับ onAuth ของห้อง */
  admit(method: string, options: unknown): void;
  /** ตัวละครของคำขอนี้ (บัญชีเข้าอยู่และช่องมีตัวละคร) */
  playerId(options: unknown): string | undefined;
}

const SEAT_METHODS = new Set(["joinOrCreate", "create", "join", "joinById"]);
let gate: SeatGate | undefined;

export function setSeatGate(next: SeatGate | undefined): void {
  gate = next;
}

/** ตัวละครของคำขอเข้าห้อง · ไม่มีด่านบัญชีหรือไม่ได้เข้าสู่ระบบ = undefined */
export function seatPlayerId(options: unknown): string | undefined {
  return gate?.playerId(options);
}

const controller = matchMaker.controller;
const invoke = controller.invokeMethod;
controller.invokeMethod = async function (method, roomName, clientOptions = {}, authOptions) {
  if (SEAT_METHODS.has(method)) gate?.admit(method, clientOptions);
  return invoke.call(this, method, roomName, clientOptions, authOptions);
};
