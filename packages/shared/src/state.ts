// รูปร่างสถานะที่เซิร์ฟเวอร์ซิงก์ให้ทุกคนในห้องเห็นตรงกัน
// เซิร์ฟเวอร์สร้างจริงด้วย @colyseus/schema ใน packages/server/src/rooms/ โดยมีช่องตามนี้
// ฝั่งเกมอ่านอย่างเดียว ห้ามแก้ค่าเอง
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน

export interface PlayerView {
  /** รหัสถาวรของผู้เล่น (playerId) ไม่ใช่ playerKey · คีย์ใน players คือ sessionId */
  id: string;
  name: string;
  x: number;
  y: number;
  /** ทิศที่หัน เป็นเรเดียน */
  facing: number;
  hp: number;
  maxHp: number;
  level: number;
  exp: number;
  expToNext: number;
  /** หลุดอยู่และรอกลับภายใน 30 วินาที */
  disconnected: boolean;
}

export type MonsterMode = "idle" | "wander" | "chase" | "windup" | "dead";

export interface MonsterView {
  id: string;
  /** รหัสชนิดมอนในตารางข้อมูล เช่น "slime.leaf" */
  typeId: string;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  mode: MonsterMode;
}

export interface DropView {
  id: string;
  itemTypeId: string;
  qty: number;
  x: number;
  y: number;
  /** รหัสถาวรของคนที่มีสิทธิ์เก็บก่อน ว่างเมื่อทุกคนเก็บได้ เทียบกับ PlayerView.id ของตัวเอง */
  priorityOwnerId: string;
  priorityUntil: number;
}

export interface FieldStateView {
  mapId: string;
  /** เวลาเซิร์ฟเวอร์ล่าสุด ใช้เทียบกับ startedAt และ resolvesAt */
  serverTime: number;
  players: Map<string, PlayerView>;
  monsters: Map<string, MonsterView>;
  drops: Map<string, DropView>;
}
