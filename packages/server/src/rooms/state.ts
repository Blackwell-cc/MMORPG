// สถานะที่ซิงก์ให้ทุกคน ช่องต้องตรงกับ FieldStateView ใน @upclass/shared
// ฐานเริ่มต้นจากหัวหน้า ลูกทีม ก ขยายต่อได้
import { schema, t, type SchemaType } from "@colyseus/schema";

/**
 * (G18.73 step 1, แชมป์ E 23 ธ.ค. 2026) สวิตช์ UPCLASS_COMPACT_STATE=1 (ค่าเริ่มปิด อ่านครั้งเดียวตอนเปิดเซิร์ฟเวอร์)
 * ส่ง x y facing ของผู้เล่นและมอนเป็น float32 (4 ไบต์) แทน number (ทศนิยมส่วนใหญ่ 9 ไบต์)
 * เปลี่ยนแค่การเข้ารหัส: ค่าในหน่วยความจำของเซิร์ฟเวอร์ยังเป็นเลขเต็ม (ตัวตั้งค่าของ schema เก็บค่าที่ใส่ตรง ๆ)
 * การชน ระยะโจมตี การบันทึก และทุกกติกาบนเซิร์ฟเวอร์จึงอ่านค่าเต็มเหมือนเดิม · เครื่องผู้เล่นได้ค่าปัดที่คลาดไม่เกิน 0.0005 px
 * (แมพกว้างสุด 8208 px) ต่ำกว่าเกณฑ์แก้ตำแหน่งของเครื่องผู้เล่น (deadZone 1.5 px ระยะขยับ 0.5 px) มาก
 * เครื่องผู้เล่นอ่านชนิดช่องจากเซิร์ฟเวอร์ตอนเข้าห้อง (reflection) จึงใช้ได้ทั้งเครื่องรุ่นเก่าและใหม่ และย้อนเซิร์ฟเวอร์ได้
 * ช่องเวลา (dashUntil downAt serverTime ...) ยังเป็น number เพราะเลขเวลาใหญ่เกินความละเอียดของ float32
 */
export const compactState = process.env.UPCLASS_COMPACT_STATE === "1";
const position = () => (compactState ? t.float32() : t.number()).default(0);

/**
 * (G18.73 step 1b, แชมป์ E 23 ธ.ค. 2026) สวิตช์ UPCLASS_OWNER_FIELDS=1 (ค่าเริ่มปิด อ่านครั้งเดียวตอนเปิดเซิร์ฟเวอร์)
 * ช่องที่ห่อด้วย own() ส่งเฉพาะเจ้าของตัวละคร (แท็ก OWN_FIELDS ในมุมมองของเครื่องนั้น ดู ./own-fields.ts)
 * เลือกเฉพาะช่องที่ไม่มีโค้ดเครื่องผู้เล่นตัวไหนอ่านของคนอื่น (ตรวจ 23 ธ.ค.: ป้ายชื่อ รายชื่อปาร์ตี้ มินิแมป ภาพตัวละคร
 * จอฟื้น การ์ดผู้เล่นอ่านจากข้อความของตัวเอง) · ช่องที่ภาพของคนอื่นใช้ (dashUntil guardUntil wingUntil burstUntil burstRank
 * rootShield level downAt ฯลฯ) คงส่งทุกคน · เครื่องอื่นไม่ได้ค่าเลย (undefined ไม่ใช่ 0) เพิ่มช่องในนี้ต้องตรวจผู้อ่านก่อน
 * เซิร์ฟเวอร์ยังถือทุกช่องครบ กติกาทุกข้อ (ปาร์ตี้อ่าน jobLevel มอนใกล้ตัวอ่าน markTargetId) อ่านค่าเดิม
 */
export const ownerFields = process.env.UPCLASS_OWNER_FIELDS === "1";
export const OWN_FIELDS = 1;
const own = <B extends { view(tag?: number): B }>(b: B): B => (ownerFields ? b.view(OWN_FIELDS) : b);

export const PlayerState = schema({
  id: t.string().default(""),
  name: t.string().default(""),
  x: position(),
  y: position(),
  facing: position(),
  hp: t.number().default(100),
  maxHp: t.number().default(100),
  level: t.number().default(1),
  exp: own(t.number().default(0)),
  expToNext: own(t.number().default(0)),
  disconnected: t.boolean().default(false),
  downAt: t.number().default(0),
  /** (G3.7) PlayerView.townAt · กลับไปเกิดที่เมืองเองถึงเวลานี้ 0 = ไม่ได้ล้ม */
  townAt: own(t.number().default(0)),
  upAt: t.number().default(0),
  /** (ลูกทีม ก 13 ธ.ค.) Dash: PlayerView.dashUntil / dashReadyAt */
  dashUntil: t.number().default(0),
  dashReadyAt: own(t.number().default(0)),
  /** (G5.16 แชมป์) PlayerView.guardUntil · ตั้งโล่ถึงเวลานี้ 0 = ไม่ได้ตั้ง */
  guardUntil: t.number().default(0),
  /** (G5.16 V108) PlayerView.guardDefPct · DEF ที่เพิ่มจากบัฟตั้งโล่ 0 = ไม่มี */
  guardDefPct: t.number().default(0),
  paceUntil: own(t.number().default(0)),
  rallyShield: own(t.number().default(0)),
  /** (ลูกทีม ข 14 ธ.ค.) PlayerView.jobLevel · ค่าเติบโตส่วนตัวส่งทาง S2C.growth ไม่อยู่ในสถานะ */
  jobLevel: own(t.number().default(1)),
  /**
   * (G7.16 แชมป์ 15 ธ.ค.) ของที่สวมอยู่ ทุกคนในห้องเห็น · คีย์ = ช่อง EquipSlot (head right-hand left-hand body legs) ค่า = itemTypeId
   * มีเฉพาะช่องที่สวม ถอดแล้วลบคีย์ · เซิร์ฟเวอร์ตั้งจากของที่บันทึกไว้เท่านั้น ดู ./gear.ts · ห้ามเปลี่ยนชื่อ (ทีมภาพใช้วาดชุดบนตัวละคร)
   */
  gear: t.map("string"),
  fashion: t.string().default(""),
  forgeLevels: t.map("number"),
  mageTrial: t.boolean().default(false),
  /** (G5.110) ทุกคนต้องได้: เครื่องคนอื่นเลือกภาพฟันฉับ (ใบไม้) หรือดาบกวาดของ Warrior และแสงเปลี่ยนอาชีพจากช่องนี้ */
  novice: t.boolean().default(false),
  starterOutfit: t.boolean().default(false),
  archerTrial: t.boolean().default(false),
    archerPath: t.string().default(""),
  appearance: t.string().default(""),
  stepUntil: t.number().default(0),
  stepRank: t.number().default(0),
  wingUntil: t.number().default(0),
  wingReadyAt: own(t.number().default(0)),
  wingRank: own(t.number().default(0)),
  burstUntil: t.number().default(0),
  burstReadyAt: own(t.number().default(0)),
  burstRank: t.number().default(0),
  rootShield: t.number().default(0),
  rootShieldUntil: t.number().default(0),
  rootsReadyAt: own(t.number().default(0)),
  sightRank: own(t.number().default(0)),
  markTargetId: own(t.string().default("")),
  markCount: own(t.number().default(0)),
  /** (G18.30) PlayerView.pageClosed · ปิดหน้าเกมแล้วรอต่อใหม่ (คนอื่นไม่เห็นตัว) */
  pageClosed: t.boolean().default(false),
  assassinTrial: t.boolean().default(false),
  /** (G11.62) PlayerView.inParty · บริการปาร์ตี้ตั้งผ่าน party/party-room.ts */
  inParty: t.boolean().default(false),
  /** (G1.40) PlayerView.clericTrial · อาชีพ Cleric · appearance เป็นหน้าที่ผู้เล่นเลือกเสมอ ห้ามใช้บอกอาชีพ */
  soulBinder: t.boolean().default(false),
  clericTrial: t.boolean().default(false),
  /** (G11.85) PlayerView.guild · ชื่อกิลด์ "" = ไม่มี · guild/guild-service.ts ตั้งตอนเข้าห้องและเมื่อกิลด์เปลี่ยน · ช่องใหม่ต่อท้ายเสมอ */
  guild: t.string().default(""),
  /** (G3.18) PlayerView.rescueBy / rescueUntil · rooms/rescue-pull.ts ตั้ง */
  rescueBy: t.string().default(""),
  rescueUntil: t.number().default(0),
  /** (G11.128) PlayerView.duelHp / duelMaxHp · social/sparring.ts showDuel ตั้งทุกรอบ */
  duelHp: t.number().default(0),
  duelMaxHp: t.number().default(0),
});
export type PlayerState = SchemaType<typeof PlayerState>;

export const MonsterState = schema({
  level: t.number().default(1),
  id: t.string().default(""),
  typeId: t.string().default(""),
  x: position(),
  y: position(),
  facing: position(),
  hp: t.number().default(1),
  maxHp: t.number().default(1),
  mode: t.string().default("idle"),
  /** (G6.10) โล่ที่เหลือ / โล่เต็ม (0 = ไม่มีโล่ หรือห้องปิด BREAK) · สตันถึงเวลานี้ (0 = ไม่สตัน) · ไม่ได้บันทึกลงฐานข้อมูล */
  shield: t.number().default(0),
  shieldMax: t.number().default(0),
  stunUntil: t.number().default(0),
  /** (G5.16 แชมป์) คำรามท้ารบ: ถูกเรียกถึงเวลานี้ และรหัสห้องของผู้เรียก */
  tauntUntil: t.number().default(0),
  tauntBy: t.string().default(""),
  rootUntil: t.number().default(0),
});
export type MonsterState = SchemaType<typeof MonsterState>;

export const DropState = schema({
  id: t.string().default(""),
  itemTypeId: t.string().default(""),
  qty: t.number().default(1),
  x: t.number().default(0),
  y: t.number().default(0),
  priorityOwnerId: t.string().default(""),
  priorityUntil: t.number().default(0),
  /** (G11.3 แชมป์ ทีม E) DropView.priorityParty / personal · ปาร์ตี้ที่ใช้สิทธิ์ร่วม และของใครของมัน (คนอื่นไม่ต้องเห็น) */
  priorityParty: t.string().default(""),
  personal: t.boolean().default(false),
  grade: t.string().default(""),
  /** (G6.110) เวลาห้องที่ของชิ้นนี้หาย จอใช้กะพริบก่อนหาย AUTO ใช้เก็บชิ้นใกล้หายก่อน · 0 = ไม่หาย (ของสงวนให้คนเดียว) */
  expiresAt: t.number().default(0),
});
export type DropState = SchemaType<typeof DropState>;

export const FieldState = schema({
  mapId: t.string().default(""),
  serverTime: t.number().default(0),
  players: t.map(PlayerState),
  monsters: t.map(MonsterState),
  drops: t.map(DropState),
});
export type FieldState = SchemaType<typeof FieldState>;

/**
 * (G18.69 แชมป์ E 23 ธ.ค. 2026) สถานะเดียวกับ FieldState ทุกช่อง ลำดับเดียวกัน ต่างแค่ monsters ติด .view()
 * ผู้เล่นแต่ละคนได้เฉพาะมอนที่ห้องใส่ใน StateView ของตัวเอง (rooms/near-monsters.ts) · ใช้เมื่อเปิดสวิตช์ nearMonsters
 * สวิตช์ปิด = FieldState เดิม (ไม่มีช่อง .view() ห้องจึงเข้ารหัสครั้งเดียวส่งทุกคนเหมือนเดิม)
 */
export const FieldStateNear = schema({
  mapId: t.string().default(""),
  serverTime: t.number().default(0),
  players: t.map(PlayerState),
  monsters: t.map(MonsterState).view(),
  drops: t.map(DropState),
  /**
   * ห้องนี้รับ C2S.monsterSites และ C2S.autoArea · เครื่องผู้เล่นส่งสองข้อความนี้เฉพาะเมื่อเห็นค่านี้เป็น true
   * เซิร์ฟเวอร์รุ่นเก่า (หรือสวิตช์ปิด) ไม่มีช่องนี้ จึงไม่ถูกตัดการเชื่อมต่อจากข้อความที่ห้องไม่รู้จัก แล้วเข้าใหม่วนไม่จบ
   */
  nearMonsters: t.boolean().default(true),
});
