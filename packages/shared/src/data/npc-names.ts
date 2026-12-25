// ชื่อคนในเมืองที่เจ้าของยืนยัน (G8.24 · 16 ธันวาคม 2026) · เจ้าของไฟล์: แชมป์ (G8.21 ส่วนชื่อ)
// ที่มา: data/Town/cast.md ของ Codex (อ่านอย่างเดียว) ลำดับ 01–13 · ลำดับ 14–20 เป็นร่างเนื้อเรื่อง ห้ามใส่ในเกม (ยกเว้นไคและลูน่าที่เควสหลักใช้แล้ว: STORY_NPC_NAMES · G10.64)
// ใช้เฉพาะ 5 จุดบริการที่เปิดจริงในเมือง (รหัส NPC เดิม) ตาม cast.md "ใช้รหัสจริงเฉพาะ 5 จุดบริการ" และ G8.21
// คนอื่นในตาราง (ครูฝึก โรงเตี๊ยม สวน คอกม้า ยาม) ยังไม่มีป้ายหรือหน้าคุยในเกม จึงไม่ผูกกับรหัส NPC
// ป้ายต้องคงคำบอกหน้าที่ไว้ให้ผู้เล่นตามหาร้านได้: "ชื่อ · หน้าที่" · บทพูดยังรอเจ้าของเลือก (D24, G8.5) ไฟล์นี้มีแค่ชื่อ

export interface TownCastName {
  /** ลำดับใน cast.md */
  no: number;
  /** ชื่อไทยที่ยืนยัน */
  name: string;
  /** คำบอกหน้าที่ (คงไว้ในป้ายเสมอ) */
  role: string;
}

/** ชื่อของ 5 จุดบริการที่เปิดจริง ผูกกับรหัส NPC เดิม (ห้ามเปลี่ยนรหัส) */
export const SERVICE_NPC_NAMES = {
  "guild-clerk": { no: 1, name: "มีนา", role: "เจ้าหน้าที่กิลด์" },
  "potion-seller": { no: 2, name: "พริม", role: "แม่ค้าน้ำยา" },
  "town-buyer": { no: 3, name: "โทบี้", role: "พ่อค้ารับซื้อของ" },
  smith: { no: 5, name: "บรอน", role: "ช่างตีเหล็ก" },
  "storage-clerk": { no: 6, name: "เรน", role: "เจ้าหน้าที่คลัง" },
} as const satisfies Record<string, TownCastName>;

export type ServiceNpcId = keyof typeof SERVICE_NPC_NAMES;

/**
 * (G10.64 แชมป์ 25 ธ.ค. 2026) คนในเนื้อเรื่องที่เควสหลักของ Codex ให้ไปคุยแล้ว (cast.md ลำดับ 14–15) จึงต้องยืนอยู่จริงในเมือง
 * หน้าที่บนป้ายตามคอลัมน์บทบาทใน cast.md คำต่อคำ · ลำดับ 16–20 ยังเป็นร่าง ไม่ใส่
 */
export const STORY_NPC_NAMES = {
  kai: { no: 14, name: "ไค", role: "เพื่อนคู่แข่ง" },
  luna: { no: 15, name: "ลูน่า", role: "นักเวทสาว" },
  // (G10.65) ลำดับ 04 ครูฝึกที่ลานฝึก: เควสเลือกเส้นทางอาชีพตอน Lv 10
  trainer: { no: 4, name: "นาเดีย", role: "ครูฝึก" },
} as const satisfies Record<string, TownCastName>;

export type StoryNpcId = keyof typeof STORY_NPC_NAMES;

/** ป้ายบนหัวของคนในเนื้อเรื่อง เช่น "ไค · เพื่อนคู่แข่ง" (แบบเดียวกับ npcLabel) */
export function storyNpcLabel(id: StoryNpcId): string {
  const c = STORY_NPC_NAMES[id];
  return `${c.name} · ${c.role}`;
}

/** ป้ายบนหัว หัวหน้าคุย และชื่อร้าน เช่น "มีนา · เจ้าหน้าที่กิลด์" */
export function npcLabel(id: ServiceNpcId): string {
  const c = SERVICE_NPC_NAMES[id];
  return `${c.name} · ${c.role}`;
}

/** ข้อความในประโยค เช่น "มีนา เจ้าหน้าที่กิลด์" (ใช้ในเป้าภารกิจ "คุยกับมีนา เจ้าหน้าที่กิลด์") */
export function npcInSentence(id: ServiceNpcId): string {
  const c = SERVICE_NPC_NAMES[id];
  return `${c.name} ${c.role}`;
}
