// จุดเสียบภาพ: ฉากเกมคุยกับ interface ในไฟล์นี้เท่านั้น ไม่สร้างรูปทรงหรือข้อความเอง
// ตอนนี้ใช้ตัววาดรูปทรงชั่วคราวใน src/placeholder/
// ตัววาดภาพจริงจากงานที่เจ้าของอนุมัติอยู่ใน src/art/ (หัวหน้าเชื่อม 12 ธันวาคม 2026) สลับกลับภาพชั่วคราวด้วย ?art=0
// src/render/ ยังสงวนให้ Codex · ทุกตัววาดทำตาม interface เดียวกัน เปลี่ยนตัววาดได้ที่ src/main.ts โดยไม่แก้ตรรกะเกม
// เมธอดที่มีเครื่องหมาย ? เพิ่มทีหลังแบบไม่บังคับ ตัววาดที่ยังไม่รองรับไม่ต้องทำ ฉากเรียกแบบ obj.method?.()
//
// กติกา: ทุกค่าที่ส่งเข้ามาเป็นผลที่เซิร์ฟเวอร์ยืนยันแล้ว หรือเป็นภาพที่เล่นไปก่อน (เช่นรอยฟัน)
// ตัววาดห้ามคำนวณดาเมจ ตำแหน่ง หรือผลใด ๆ เอง ทำหน้าที่วาดอย่างเดียว
import type { ChatEvent } from "@upclass/shared";
import type { ChatPanel } from "../ui/chat-panel.ts";
import type { HudTouch } from "../ui/touch-controls.ts";
import type { ReviveView } from "../logic/field-revive.ts";
import type Phaser from "phaser";
import type { AreaShape, AttackKind, CombatStatsView, MonsterMode, StatBlock } from "@upclass/shared";
import type { AccessorySlot, EquipSlot } from "@upclass/shared/data/equipment.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { DropClaim } from "../logic/world-rules.ts";
import type { LinkStatus } from "../logic/text-th.ts";
import type { ItemSlotFace, SkillSlotFace } from "../logic/hotbar-items.ts";
import type { BarPage } from "@upclass/shared/hotbar.ts";
import type { WalkMarkerView } from "../logic/walk-marker.ts";
import type { SurveyMark } from "../logic/survey.ts";
import type { HuntRing } from "../logic/hunt-ring.ts";

export interface Vec2 {
  x: number;
  y: number;
}

/** ลำดับชั้นการวาด เลขมากอยู่บน ตัววาดใหม่ควรใช้ลำดับเดียวกัน */
export const DEPTH = {
  ground: 0,
  telegraph: 5,
  drop: 10,
  /** ตัวละครและมอนใช้ actor + y/10000 เพื่อให้ตัวที่อยู่ล่างจอบังตัวที่อยู่บน */
  actor: 20,
  swing: 30,
  damage: 40,
  hud: 100,
  overlay: 200,
} as const;

/**
 * ท่าล้มและลุกของผู้เล่น (เพิ่ม 12 ธ.ค. โดยหัวหน้า) ฉากคำนวณจาก PlayerView.downAt/upAt กับนาฬิกาเซิร์ฟเวอร์ แล้วส่งให้ทุกเฟรม
 * - down: elapsedMs นับจาก downAt · ช่วงแรกราว 600 ms เป็นท่าล้ม ที่เหลือนอนนิ่งจนฟื้น (DEATH.autoTownMs)
 * - getUp: elapsedMs นับจาก upAt ที่จุดเกิดใหม่ · ยาว PLAYER.getUpMs
 * ตัววาดใช้ elapsedMs เลือกเฟรมอย่างเดียว ไม่ตัดสินว่าตายหรือฟื้นเอง
 */
export type LifePose = { kind: "alive" } | { kind: "down"; elapsedMs: number } | { kind: "getUp"; elapsedMs: number };

export interface PlayerSprite {
  setAppearance?(appearance: string | undefined): void;
  /** (G1.40) cleric: ตัววาดของ Cleric (ใช้คทาชุดเดียวกับ Mage) · หน้าและผมมาจาก setAppearance เสมอ */
  setMageTrial?(enabled: boolean, cleric?: boolean): void;
  setRootShield?(remainingMs:number, shield:number): void;
  setSoulBinder?(enabled:boolean):void;
  setAssassinTrial?(enabled: boolean,step?:boolean): void;
  setArcherTrial?(enabled: boolean, wingMs?: number, burstMs?:number, burstRank?:number): void;
  setStarterOutfit?(enabled: boolean): void;
  /** (G5.85) ยังเป็นมือใหม่ (PlayerView.novice): แสงสกิลใช้ชุดของมือใหม่แทนของ Warrior */
  setNovice?(novice: boolean): void;
  setPosition(x: number, y: number): void;
  /** ทิศที่หัน เรเดียน */
  setFacing(angle: number): void;
  setHp(hp: number, maxHp: number): void;
  setLabel(name: string, level: number): void;
  /** (G11.85) ชื่อกิลด์จากเซิร์ฟเวอร์ แสดงเป็น [ชื่อกิลด์] เหนือชื่อ · "" = ไม่มี */
  setGuild?(guild: string): void;
  /** (G11.128) กำลังประลองและเราเป็นคนดู: หลอดเลือดใหญ่พร้อมตัวเลข */
  setDuel?(watching: boolean): void;
  /** ผู้เล่นคนนี้หลุดอยู่และรอกลับ */
  setDisconnected(disconnected: boolean): void;
  /** ท่าล้มและลุก ไม่บังคับ ตัววาดที่ยังไม่รองรับยังใช้ setHp(0) แสดงสถานะตายแบบเดิมได้ */
  setLifePose?(pose: LifePose): void;
  /** (ลูกทีม ง รอบ 11) ภาพท่าพุ่ง V82 ของคนนี้ ส่งทุกเฟรม · null = ไม่มีหรือทิ้งแล้ว · ภาพอย่างเดียว ไม่ตัดสินผล */
  setDash?(fx: DashFx | null): void;
  /** (G16.8 แชมป์) ตัวเรา: มีคำสั่งเดินในเฟรมนี้ไหม (ส่งทุกเฟรม) · ไม่มีคำสั่ง = ท่ายืนทันที · คนอื่นไม่ส่ง (ใช้การเลื่อนจริง) */
  setWalking?(on: boolean): void;
  /** (G16.8 แชมป์) ของที่สวม ช่อง → รหัสไอเทม (ภาพชุดบนตัว) · undefined = ยังไม่รู้ ใช้ชุดเริ่มต้น */
  setForgeGlow?(level: number): void;
  setGear?(gear: Partial<Record<EquipSlot, string>> | undefined): void;
  /** (G5.19 แชมป์ · V108) บัฟตั้งโล่ DEF ส่งทุกเฟรม · leftMs = PlayerView.guardUntil − เวลาเซิร์ฟเวอร์ (≤ 0 = ไม่มีบัฟ) · rank = ระดับตั้งโล่ (ภาพประกาย) */
  setWard?(leftMs: number, rank: number): void;
  /** (G5.91) แสงเปลี่ยนอาชีพ (logic/class-change.ts) · undefined = ไม่มี */
  setClassFx?(fx: import("../logic/class-change.ts").ClassFxView | undefined): void;
  destroy(): void;
}

/**
 * ภาพท่าพุ่งหนึ่งครั้ง (logic/dash-trail.ts ทำทาง) · startAt = performance.now() ที่ภาพอยู่ที่ t = 0
 * path = พิกัดเท้าในโลกที่ไปถึงจริงเรียงตามเวลา (ไม่มีจุดในอนาคต) · moveS = DASH.durationMs / 1000 · town = ฝุ่นสีพื้นหินในเมือง
 */
export interface DashFx {
  startAt: number;
  path: readonly Vec2[];
  moveS: number;
  town: boolean;
}

export interface MonsterSprite {
  /** Authoritative instance level; absent on legacy rooms. */
  setLevel?(level: number | undefined): void;
  setPosition(x: number, y: number): void;
  setFacing(angle: number): void;
  setHp(hp: number, maxHp: number): void;
  setMode(mode: MonsterMode): void;
  /** ถูกตี (เรียกครั้งเดียวต่อ HitEvent) */
  flashHit(critical: boolean): void;
  /** มอนตัวนี้คือเป้าที่ตีปกติจะล็อก */
  setTargeted(targeted: boolean): void;
  /** (G5.19 แชมป์) มอนถูกคำรามเรียก (MonsterView.tauntUntil > เวลาเซิร์ฟเวอร์) ส่งทุกเฟรม · ภาพเครื่องหมายเหนือหัว */
  setTaunted?(taunted: boolean): void;
  /** (G6.10 แชมป์ เพิ่ม) โล่จาก MonsterView.shield/shieldMax · shieldMax 0 = ไม่มีโล่ */
  setRoot?(remainingMs:number): void;
  setShield?(shield: number, shieldMax: number): void;
  /** (G6.10 แชมป์ เพิ่ม) สตันที่เหลือ (ms) = MonsterView.stunUntil - เวลาเซิร์ฟเวอร์ตอนนี้ · 0 = ไม่สตัน */
  setStun?(leftMs: number): void;
  destroy(): void;
}

export interface DropSprite {
  setPosition(x: number, y: number): void;
  setClaim(claim: DropClaim): void;
  /** กำลังเก็บของชิ้นนี้ */
  setInRange(inRange: boolean): void;
  /** (G6.110) เหลือเวลาบนพื้นกี่มิลลิวินาที · undefined = ไม่รู้ (ไม่กะพริบ) */
  setLeft?(ms: number | undefined): void;
  destroy(): void;
}

/** วงเตือนหรือพื้นที่ของท่า 1 ครั้ง */
/**
 * (ลูกทีม ค เพิ่ม 12 ธ.ค.) NPC ในเมือง ตำแหน่งและชนิดจาก NPCS ใน @upclass/shared/data/npcs.ts (ไม่อยู่ในสถานะห้อง)
 * - talk / board: มีป้ายชื่อ (และปุ่ม E เมื่ออยู่ในระยะ) · ambient: ไม่มีป้าย
 * - ตัววาดภาพ (v69): ตัวคนและกระดานเป็นฉากของ Codex (manifest.actors / props) ตัววาดนี้ไม่วาดซ้ำ ใช้แค่ป้าย
 * - ตัววาดชั่วคราว (?art=0): วาดตัวเป็นรูปทรงง่าย
 */
export interface NpcInit {
  id: string;
  name: string;
  role: "talk" | "board" | "ambient";
  /** (G10.64) ภาพเมืองไม่มีป้ายให้คนนี้ (ไค ลูน่า): ตัววาดใช้ป้ายชื่อสำรอง · ไม่ส่งต่อ = คนนี้ไม่มีป้ายและไม่มี ! / ? */
  ownPlate?: true;
  /** จุดเท้าในพิกัดโลก (กระดาน: โคนกระดาน) */
  x: number;
  y: number;
}

export interface NpcSprite {
  /** ตัวเราอยู่ในระยะคุยกับ NPC นี้ (และเป็นตัวที่กด E แล้วจะคุย) ตัววาดแสดงปุ่ม E ข้างป้าย */
  setInRange(inRange: boolean): void;
  destroy(): void;
}

export interface TelegraphHandle {
  /** 0 ตอนเริ่มท่า ถึง 1 ตอน resolvesAt */
  setProgress(progress: number): void;
  destroy(): void;
}

export interface SwingSpec {
  from: Vec2;
  angle: number;
  kind: AttackKind;
  moveId: string;
  /** จังหวะคอมโบของตีปกติ (0 เป็นต้นไป) ใช้เลือกภาพรอยฟันแต่ละจังหวะ · สกิลไม่มี */
  comboIndex?: number;
  /** ความยาวภาพ */
  durationMs: number;
  reach: number;
  arc: number;
  /** เป็นท่าของเราเองหรือคนอื่น */
  own: boolean;
  /** รหัสผู้เล่นในห้องที่ทำท่า ใช้เล่นท่าทางของตัวละครนั้น */
  actorId?: string;
  /** (G4.28) ตีไว: ท่าทางเล่นเร็วขึ้นเท่านี้ (เวลาทุกช่วงของท่าหาร rate) · ไม่มี = 1 */
  rate?: number;
  /** ท่าเริ่มไปแล้วกี่มิลลิวินาทีตอนเรียก (ข้อความมาช้า) ตัววาดข้ามภาพส่วนที่เลยไปแล้ว */
  elapsedMs?: number;
}

export interface DamageSpec {
  burstHit?:boolean;
  ember?: { actionId:string; percent:number };
  at: Vec2;
  amount: number;
  critical: boolean;
  targetKind: "player" | "monster";
  /** เราเป็นผู้โดน */
  onSelf: boolean;
  /** รหัสในห้องของผู้โดน ใช้กระพริบหรือสะดุ้งตัวที่โดน */
  targetId?: string;
  /** ผลโดนครั้งนี้ทำให้ตาย */
  killed?: boolean;
  /** รหัสในห้องของผู้ทำท่า (ผู้เล่นหรือมอน) ใช้หาทิศกระเด็นและเล่นภาพค้างตอนโดนของผู้ตี */
  attackerId?: string;
  /** (ลูกทีม ค เพิ่ม r8) โดนตอนช่วงหลบของ Dash (HitEvent.dodged) damage 0: วาดคำว่าหลบแทนเลข ไม่มีภาพเจ็บ */
  dodged?: boolean;
  /** (G6.10 แชมป์ เพิ่ม) ส่วนที่โล่ดูด (HitEvent.absorbed) · amount = ส่วนโล่ + ส่วน HP */
  absorbed?: number;
  /** (G6.10 แชมป์ เพิ่ม) ฮิตนี้ทำให้โล่แตก (HitEvent.broke) เล่นภาพแตกครั้งเดียว */
  broke?: boolean;
  /** (G6.10 แชมป์ เพิ่ม) โบนัสระหว่างสตันของฮิตนี้ (HitEvent.bonusPct) */
  bonusPct?: number;
  /** (G5.89 แชมป์ เพิ่ม) ท่าที่ทำให้โดน (ActionEvent.moveId ของ HitEvent.actionId): ภาพผลโดนเป็นของท่านี้ ไม่ใช่ท่าที่ผู้โจมตีทำอยู่ตอนนี้ · ไม่มี = ท่าที่ทำอยู่ */
  moveId?: string;
  /** (G5.89 แชมป์ เพิ่ม) HitEvent.actionId: แยกการร่ายแต่ละครั้ง (นับเสียงโดนต่อการฟัน) */
  actionId?: string;
  /** (G6.10 แชมป์ เพิ่ม) สตันที่เหลือ (ms) หลังฮิตนี้ = HitEvent.stunUntil - เวลาเซิร์ฟเวอร์ตอนได้ข้อความ */
  stunLeftMs?: number;
}

/** (G9.25) กล่องบนจอ หน่วย CSS px นับจากมุมซ้ายบนของแคนวาสเกม */
export type ScreenRect = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };

export interface WorldRenderer {
  /** (G9.80) ตัววาดโลกเริ่มโหลดเสียงจริง · (G9.80 ต่อ) เรียกเมื่อ mapPicturesFree ครั้งแรกหลังจอแรกเปิด */
  arrived?(): void;
  /** (G9.80 ต่อ) หลังจอโหลดเปิด ไฟล์ภาพในจอและรอบจอมาครบ หรือครบ 10 วินาที: ภาพแผนที่ทั้งแมพและเสียงจริงเริ่มได้ */
  mapPicturesFree?(): boolean;
  /** (G9.80 ต่อ 5) ไฟล์ในจอของแมพยังไม่มา */
  mapViewLoading?(): boolean;
  /** (G9.80 ต่อ) เวลาที่ไบต์ของไฟล์ภาพมาถึงล่าสุด (performance.now) */
  artBytesAt?(): number;
  /** Fraction of the initial visible map already drawn. */
  arrivalCoverage?(): number;
  /** (G9.77) ของในจอที่จอโหลดเปลี่ยนแมพรอ (ชิ้นพื้น ของประกอบ ประตู คน มอน) */
  mapChangeItems?(): { done: number; total: number; failures: number; bytesAt?: number };
  /** (G9.77) ขอไฟล์ภาพที่โหลดพลาดใหม่ */
  retryArt?(): number;
  /** (G9.78) จอโหลดขึ้นอยู่: ภาพแมพโหลดเฉพาะของในจอที่จุดมาถึง ของรอบจอรอจนจอเปิด */
  setArrivalFocus?(on: boolean, entry?: boolean): void;
  /** (G9.87 · G9.88) ไฟล์ที่เหลือของแมพนี้นอกจอ ที่จอโหลดรอหลังของในจอครบ */
  mapRestItems?(): { done: number; total: number };
  /** (G9.100) แผ่นหมวกที่จอโหลดรอ: เฉพาะเมื่อมีคนในแมพสวมหมวกฝึก */
  hatSheetItems?(): { done: number; total: number };
  /** (G9.80 ต่อ 4) ได้ตั๋วย้ายแมพแล้ว ห้องใหม่ยังไม่มา: ภาพของแมพเดิมหยุดโหลด (ยกเลิกไฟล์ที่ค้าง) */
  setArtLeaving?(on: boolean): void;
  /** (G9.95) เกมต้องใช้เน็ต (ปิงยังไม่นิ่งหรือสูง กำลังสู้): โหลดแมพข้างเคียงพัก */
  setLineHeld?(on: boolean, cut?: boolean): void;
  outfitPortrait?(): PlayerStats["outfitPortrait"];
  rangedPortrait?(archer: boolean): PlayerStats["rangedPortrait"];
  rangedCast?(e: import("@upclass/shared").ActionEvent, elapsed: number): void;
  rangedBolt?(e: import("@upclass/shared").MageBoltEvent, elapsed: number): void;
  fireBurst?(origin: {x:number; y:number}):void;
  hunterPulse?(event:NonNullable<import("@upclass/shared").HitEvent["hunterPulse"]>):void;
  dewRestore?(event:NonNullable<import("@upclass/shared").HitEvent["dew"]>): void;
  trackMark?(targetId:string | undefined, count:number):void;
  knifeContact?(id:string,fx:NonNullable<import('@upclass/shared').HitEvent['knife']>):void;
  confirmMark?(targetId:string, event:NonNullable<import("@upclass/shared").HitEvent["huntMark"]>):void;
  rangedImpact?(actionId: string, hitIndex?: number, targetId?: string, status?: import("@upclass/shared").HitEvent["mageStatus"], brand?: {x:number;y:number;remaining:number;casterId:string;finisher?:boolean}, seed?: {x:number;y:number;remaining:number;own:boolean}, thorns?:import("@upclass/shared").HitEvent["thorns"], pillarCenter?:{x:number;y:number}, magePath?:import("@upclass/shared").HitEvent["magePath"]): void;
  cancelRanged?(id: string): void;
  createGround(width: number, height: number): void;
  /** (G10.50) กรอบธงบนจอ (ธงจบบทสอน) ระหว่างแสดง: ป้ายเมืองและป้ายประตูที่แตะกรอบไม่วาด */
  setBannerBox?(read: () => ScreenRect | undefined): void;
  /** (G15.44) กรอบ HUD บนจอที่เลขดาเมจห้ามเริ่ม (กรอบมอน แถบบน แผนที่ย่อกับเควส แชต ฮอตบาร์ เมนู) */
  setNumberKeepOut?(read: () => readonly ScreenRect[]): void;
  /** (G15.66) กรอบ HUD บนจอที่ป้ายชื่อมอนและป้ายชื่อคนอื่นห้ามทับ */
  setLabelKeepOut?(read: () => readonly ScreenRect[]): void;
  /** (G10.50) กล่อง LEVEL UP เหนือหัวเรา (CSS px จากมุมซ้ายบนของแคนวาส) ให้ธงหลบ */
  levelUpSlot?(): ScreenRect | undefined;
  createPlayer(init: { id: string; isSelf: boolean }): PlayerSprite;
  createMonster(init: { id: string; typeId: string }): MonsterSprite;
  createDrop(init: { grade?: string; id: string; itemTypeId: string; qty: number }): DropSprite;
  /** hostile = ท่าของมอน วาดเป็นวงเตือนสีแดง ท่าของผู้เล่นวาดจาง ๆ */
  createTelegraph(area: AreaShape, opts: { hostile: boolean; actorId?: string; moveId?: string; actionId?: string }): TelegraphHandle;
  /** ภาพรอยฟัน เล่นแล้วหายเอง */
  playSwing(spec: SwingSpec): void;
  /** เลขดาเมจ ฉากรับประกันว่าเรียกครั้งเดียวต่อการโดน 1 ครั้ง */
  showDamage(spec: DamageSpec): void;
  /** (U8 ข้อเสนอ) มานาตัวเราจาก S2C.growth ไว้วาดหลอด MP ใต้หลอด HP เหนือหัว · ยังไม่เรียก = ไม่มีหลอด */
  setOwnMp?(mp: number, maxMp: number): void;
  /** แสงเลเวลอัปที่ตัวผู้เล่น เรียกครั้งเดียวต่อรางวัลที่เซิร์ฟเวอร์ยืนยัน */
  playLevelUp?(actorId: string): void;
  /** (G5.85) พักหายใจลึกของมือใหม่ (เราและคนอื่น): วงแสงใบไม้ลอยขึ้นตามตัว */
  playBreath?(actorId: string, elapsedMs?: number): void;
  /** (G11.41) ข้อความแชตเด้งบนหัว ข้อความใหม่แทนข้อความเก่า หายเอง · undefined = เอาออก */
  showSpeech?(actorId: string, text: string | undefined): void;
  /** ภาพของลอยเข้าตัวหลังเซิร์ฟเวอร์ยืนยันว่าเก็บสำเร็จ เรียกครั้งเดียวต่อคำขอ */
  playPickup?(spec: { at: Vec2; itemTypeId: string; actorId: string }): void;
  /** (G16.40) เสียงของตัวเรา ตรงกลาง: dash buy sell potion quest deny warp */
  playSound?(kind: string): void;
  /** (G5.91) โหลดภาพอาชีพแรก (นักธนู นักเวท) และชุดที่จะได้ (gears) ไว้ก่อน · เรียกซ้ำได้ */
  preloadJobArt?(gears?: readonly import("../logic/warrior-look.ts").WornGear[]): void;
  /** (G5.91) ภาพของอาชีพนี้และของที่สวม (gear) ครบ วาดได้ทั้งตัวไหม · เรียกแล้วเริ่มโหลดชิ้นที่ยังขาด */
  jobArtReady?(job: import("../logic/class-change.ts").JobKey, gear?: import("../logic/warrior-look.ts").WornGear): boolean;
  /** ท่าของมอนที่ไม่มีวงเตือน (เช่น สไลม์เบียด) elapsedMs = ท่าเริ่มไปแล้วกี่มิลลิวินาที */
  playMonsterMove?(spec: { actorId: string; moveId: string; elapsedMs: number; targetId?: string }): void;
  /**
   * ผังของประกอบบนแมพ (เพิ่ม 12 ธ.ค. โดยลูกทีม ค) ฉากเรียกหลัง createGround และทุกครั้งที่เปลี่ยนแมพ
   * - layout.paintedInGround = true: ภาพของประกอบติดอยู่ในพื้นแล้ว ตัววาดภาพจริงไม่ต้องวาดซ้ำ
   * - showColliders = true (เปิดด้วย ?debug=collide): วาดเส้นขอบชนจาก collision ทุกชิ้น ให้เทียบกับภาพได้
   * ตัววาดวาดอย่างเดียว ไม่ตัดสินการชนเอง (ฉากและเซิร์ฟเวอร์ใช้ rules/collision.ts)
   */
  setMapLayout?(layout: MapLayout, opts: { collision: CollisionWorld; showColliders: boolean }): void;
  /** (ลูกทีม ค เพิ่ม 12 ธ.ค.) NPC ในเมือง ฉากสร้างเมื่อเข้าแมพและลบเมื่อออกแมพ · ตัวที่อยู่ล่างจอบังตัวที่อยู่บน (เรียงกับผู้เล่นตามเท้า) */
  createNpc?(init: NpcInit): NpcSprite;
  /** (G15.88) NPC นักผจญภัยเดินเล่นในเมือง ส่งเวลาเซิร์ฟเวอร์ทุกเฟรม · จำนวนคงที่ตลอดที่อยู่ในเมือง · undefined = เอาออกทั้งหมด */
  setAdventurers?(view: { serverNow: number; count: number; touch: boolean } | undefined): void;
  /** (แชมป์ G10.19) เครื่องหมายเควสเหนือป้าย NPC: accept = ! ทอง · report = ? เขียว · undefined = ไม่มี (ตัวที่มีเครื่องหมายไม่แสดงปุ่ม E) */
  setQuestMark?(mark: { npcId: string; kind: "accept" | "report" } | undefined): void;
  setQuestMarks?(marks: readonly { npcId: string; kind: "accept" | "report" }[]): void;
  surveyMarkAt?(p: {x:number;y:number}):boolean;
  /** (แชมป์ G10.19) จุดในพิกัดโลกโดนเครื่องหมายเควสที่วาดล่าสุดไหม · คืนรหัส NPC */
  questMarkAt?(p: { x: number; y: number }): string | undefined;
  /** (แชมป์ G10.60) ขอบบนของป้ายชื่อ NPC รวม ! / ? ในพิกัดโลก · undefined = ไม่มีป้าย */
  npcPlateTop?(npcId: string): number | undefined;
  /**
   * (ลูกทีม ค เพิ่ม 13 ธ.ค. v72) ภาพผู้พูด: ภาพนิ่งของคนในฉากที่ยืนตรงจุดนี้ + ทิศของตัวนั้น
   * "loading" = กำลังเตรียม (ถามใหม่เฟรมถัดไป) · undefined = ไม่มีภาพ (ตัววาดแบบไม่มีภาพ หรือไม่มีคนยืนตรงจุด)
   */
  speakerArt?(at: Vec2): SpeakerArt | "loading" | undefined;
  /**
   * (ลูกทีม ง เพิ่ม 14 ธ.ค.) แสงจุดคลิกเดิน V96.4 ของตัวเราในเครื่อง (logic/walk-marker.ts) ฉากส่งรายการที่ยังจางอยู่ทุกเฟรม
   * วาดเป็นพิกเซลโลกหลังพื้น สะพาน และท่าพุ่ง ก่อนตัวละครและวงเตือน · ภาพอย่างเดียว ไม่มีผลกับการเดิน
   */
  setWalkMarkers?(list: readonly WalkMarkerView[]): void;
  /** (G12.21) วงระยะล่าของ AUTO บนพื้น (พิกัดโลก) ส่งทุกเฟรม · undefined = ไม่มีวง */
  setHuntRing?(ring: HuntRing | undefined): void;
  /** (G10.87) แสง ไอคอน และแถบเวลาที่จุดสำรวจของเควสเรา ส่งทุกเฟรม · undefined = ไม่มี */
  setSurvey?(mark: SurveyMark | undefined): void;
  /**
   * (G16.8 แชมป์) มุมของท่าที่เซิร์ฟเวอร์ประกาศ (ActionEvent.angle) สำหรับท่าที่เล่นภาพไปก่อนแล้ว
   * ภาพพื้นที่โดน (พัดดาบกวาด) ใช้มุมเดียวกับที่เซิร์ฟเวอร์ตรวจ · ทิศที่ตัวละครหันไม่เปลี่ยน
   */
  setSwingAngle?(actorId: string, moveId: string, angle: number): void;
  /** (G5.19 แชมป์) ทางพุ่งของแทงเปิดทางจากเซิร์ฟเวอร์ (ActionEvent.path พิกเซลโลก) · ภาพยังไม่เริ่มก็เก็บไว้ */
  setStrikePath?(actorId: string, moveId: string, path: { x: number; y: number; toX: number; toY: number }): void;
  /** ปิดและลบของบนจอเมื่อฉากปิด */
  destroy?(): void;
}

/** ภาพนิ่งของผู้พูด (เฟรม 0 ของท่าพัก หักขอบใส) ความละเอียดเต็ม */
export interface SpeakerArt {
  sprite: string;
  flip: boolean;
  image: CanvasImageSource & { width: number; height: number };
}

export interface PlayerStats {
  appearance?: string;
  jobLabel?: string;
  equipmentClass?: import("@upclass/shared/data/equipment.ts").EquipmentClass;
  outfitPortrait?: { url: string; canvas: HTMLCanvasElement };
  rangedPortrait?: { job: "Archer" | "Mage" | "Cleric"; url: string; canvas: HTMLCanvasElement };
  name: string;
  level: number;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
}

/** (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ของที่สวมอยู่ 1 ช่อง ตามที่เซิร์ฟเวอร์ยืนยัน (ไม่อยู่ใน BagLine) */
export interface EquippedLine {
  quality?: import("@upclass/shared/data/meadow-quality.ts").Quality;
  forgeLevel?: number;
  slot: string;
  stackId: string;
  itemTypeId: string;
  name: string;
}

export interface BagLine {
  quality?: import("@upclass/shared/data/meadow-quality.ts").Quality;
  forgeLevel?: number;
  stackId: string;
  name: string;
  qty: number;
  /** ชนิดไอเทมตาม ITEM_TYPES ใช้เลือกไอคอน */
  itemTypeId?: string;
  /** (ลูกทีม ค เพิ่ม รอบ 11) กองนี้ล็อกอยู่ตามที่เซิร์ฟเวอร์ยืนยัน (ItemStack.locked) */
  locked?: boolean;
  /** (G7.159) ช่องในกระเป๋าที่ผู้เล่นจัดไว้ */
  cell?: number;
}

/** ช่องลัดที่มีระบบจริงในวง 1 */
export type HotbarSlot = "basic" | "skill1";

export interface MinimapDot extends Vec2 {
  id: string;
}

/** ข้อมูลมินิแมป พิกัดโลกจริง */
export interface MinimapView {
  mapId: string;
  mapName: string;
  width: number;
  height: number;
  self?: Vec2;
  /** ส่วนของโลกที่กล้องเห็นอยู่จริง (cam.worldView · พิกัดโลก) เปลี่ยนตามซูม 100–150% · ลูกทีม ก รอบ 9 เพิ่ม ให้ HUD วาดกรอบมุมมอง */
  view?: { x: number; y: number; width: number; height: number };
  /** (G12.21) วงระยะล่าของ AUTO (พิกัดโลก) */
  ring?: HuntRing;
  players: MinimapDot[];
  monsters: (MinimapDot & { typeId?: string })[];
  drops: MinimapDot[];
  /** (G9.105) NPC สำคัญของแมพ · face = ไฟล์ภาพหน้า หรือ "board" */
  npcs?: readonly { x: number; y: number; face: string }[];
  questPins?: readonly import("../logic/main-quest-marker.ts").QuestMapPin[];
}

export interface PerfStats {
  /** ผู้เล่นที่อยู่ในเกมตอนนี้ทุกแมพรวมกัน */
  players: number;
  /** (G15.87) ผู้เล่นที่เข้าเล่นใน 24 ชั่วโมงล่าสุด · undefined = ไม่แสดง */
  played?: number | undefined;
  fps: number;
  pingMs: number;
}

export type NoticeTone = "info" | "good" | "warn";

/** แถบข้อมูลบนจอ ข้อความทุกข้อความเป็นภาษาไทยที่ฉากเตรียมให้แล้ว */
/** (ลูกทีม ค เพิ่ม 12 ธ.ค.) ภารกิจ 1 รายการในตัวติดตาม ค่าจาก S2C.quest ชื่อจาก QUESTS ใน data/quests.ts */
export interface QuestLine {
  questId: string;
  title: string;
  objective: string;
  progress: number;
  goal: number;
  completed: boolean;
  /** (แชมป์ G10.19) หน่วยท้ายจำนวน เช่น "ขวด" "ตัว" (V110: ซื้อยา 0/1 ขวด) */
  unit?: string;
  /** (แชมป์ G10.65) เควสที่เพิ่งขึ้นเอง (เควสเลือกเส้นทางอาชีพ): กรอบเควสติดป้าย NEW */
  fresh?: true;
  /**
   * (แชมป์ G10.68) หนึ่งถึงสองประโยค: ไปหาใคร ที่ไหน ทำอะไร เพื่ออะไร · คงเดิมตลอดทั้งเควส (เดินถึงแล้วไม่เปลี่ยน)
   * ไม่มี = กล่องแบบเดิม (เป้าหมาย + ตัวเลข) สำหรับภารกิจเก่าจาก S2C.quest
   */
  about?: string;
  /** (แชมป์ G10.68) ส่วนของเควสเรียงตามลำดับ ชื่อคงที่ทั้งเควส เปลี่ยนแค่ตัวเลขกับเครื่องหมายถูก */
  parts?: QuestPart[];
  /** (แชมป์ G10.67) ปุ่มของเควสนี้ อยู่ในกล่องของเควสนี้เอง (นำทาง หยุดนำทาง คุย) · ไม่มี = ไม่มีปุ่ม */
  guide?: QuestGuide;
}

/** (แชมป์ G10.68) ส่วนหนึ่งของเควสในแถวล่างของกล่อง · ตัวเลขมาจากเซิร์ฟเวอร์ ไม่รู้ = แสดงแค่เป้า (เช่น "3 ตัว") */
export interface QuestPart {
  label: string;
  /** ไม่มี = ยังไม่รู้ยอด (เช่นเข้าเกมใหม่กลางเควสในเมือง) */
  progress?: number;
  /** ไม่มี = ส่วนที่ทำครั้งเดียว (คุย ตรวจ ส่ง) */
  goal?: number;
  unit?: string;
  done: boolean;
  /** ส่วนที่ต้องทำตอนนี้ (ตัวหนา) */
  now?: true;
}

/** (แชมป์ G10.67) ปุ่มในกล่องเควส · walking = กำลังนำทางให้เควสนี้ (ปุ่มขึ้น "หยุดนำทาง" กล่องเด่นขึ้น) · ปุ่มไม่ยืนยันอะไรแทนผู้เล่น */
export interface QuestGuide {
  label: string;
  walking: boolean;
  onPress: () => void;
}

/** (ลูกทีม ค เพิ่ม r8) ชนิดบรรทัดแชทระบบ: ระบบ (เข้าแมพ ภารกิจ) · ได้รับ (เก็บของ) · ต่อสู้ (EXP) · ขาย · (G11.4) chat = ข้อความผู้เล่น */
export type ChatKind = "system" | "loot" | "combat" | "trade" | "chat";

export interface ChatLine {
  kind: ChatKind;
  text: string;
  /** (แชมป์ G11.4) ข้อความผู้เล่นจาก S2C.chat (kind "chat" เท่านั้น) */
  chat?: ChatEvent;
}

/** (ลูกทีม ค เพิ่ม r8) ปุ่มเมนูที่ฉากรับไปทำ */
export type HudMenuId = "quest" | "map" | "party" | "friends" | "guild" | "mage-skills" | "storage" | "market";

/** (ลูกทีม ค เพิ่ม r8) ร้านรับซื้อที่เปิดอยู่ */
export interface ShopView {
  forgeBag?: import("@upclass/shared").InventorySnapshot;
  forgePending?: boolean;
  forgeOutcome?: import("@upclass/shared/data/forge.ts").ForgeDecision;
  npcId: string;
  /** ชื่อร้าน/ชื่อ NPC */
  title: string;
  /** ราคาต่อชิ้นที่เซิร์ฟเวอร์บอก (ว่าง = ร้านไม่ได้บอกราคา ขายไม่ได้) */
  offers: { itemTypeId: string; price: number }[];
  /** มีคำขอขายรอคำตอบอยู่ */
  pending: boolean;
  /** (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) สินค้าแท็บซื้อจากเซิร์ฟเวอร์ (ว่าง = ร้านยังไม่มีระบบซื้อ แท็บซื้อแสดงว่าง) */
  stock?: { itemTypeId: string; price: number }[];
  /** (ลูกทีม ค เพิ่ม รอบ 11) รายการซื้อคืนจากเซิร์ฟเวอร์ ใหม่สุดก่อน (เวลาเป็นนาฬิกาเซิร์ฟเวอร์) */
  buyback?: { quality?: import("@upclass/shared/data/meadow-quality.ts").Quality; forgeLevel?: number; entryId: string; itemTypeId: string; qty: number; price: number; soldAt: number; expiresAt: number }[];
  /** (ลูกทีม ค เพิ่ม รอบ 11) เซิร์ฟเวอร์รองรับตะกร้าและซื้อคืน · false = ขายได้ครั้งละ 1 รายการ ซื้อคืนปิด */
  cart?: boolean;
  /** (ลูกทีม ค เพิ่ม รอบ 11) ชื่อ NPC ในการ์ดพ่อค้าข้างกระเป๋า */
  npcName?: string;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) มีคำขอซื้อรอคำตอบอยู่ */
  buyPending?: boolean;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ซื้อทั้งตะกร้าหลายชนิดในคำขอเดียวได้ · ไม่มี = 1 ชนิดต่อคำขอ */
  buyCart?: boolean;
  canBrew?: boolean;
  brewPending?: boolean;
}

/** (ลูกทีม ค เพิ่ม รอบ 11) ผลคำขอร้าน/ล็อกที่หน้าต่างต้องรู้ (ข้อความแจ้งเตือนฉากขึ้นเอง) */
export interface ShopOutcome {
  kind: "sell" | "buyback" | "lock" | "buy" | "brew";
  ok: boolean;
  /** ขาย/ซื้อคืนไม่สำเร็จเพราะบรรทัดหนึ่ง: stackId / entryId ที่ติด (ชี้บรรทัดในตะกร้า) */
  failedKey?: string;
  /** ล็อก: กองที่ขอ */
  stackId?: string;
}

/**
 * (ลูกทีม ค เพิ่ม รอบ 11) คำขอที่หน้าต่างร้าน/กระเป๋าให้ฉากส่ง (หน้าต่างไม่ส่งเอง)
 * คืน false = ไม่ได้ส่ง (ไม่ได้เชื่อมต่อ มีคำขอค้าง หรือเซิร์ฟเวอร์ไม่รองรับ) · เงินและของเปลี่ยนเมื่อเซิร์ฟเวอร์ตอบเท่านั้น
 */
/**
 * มานา Job Lv Job EXP จาก S2C.growth · (แชมป์ เพิ่ม 15 ธ.ค. G4.4) ช่องที่เหลือเป็นตัวเลือก ฉากส่ง GrowthSnapshot ทั้งก้อนมาอยู่แล้ว
 * หน้าต่างสเตตัส V88 ใช้ stats statsAdded statPoints · หน้าต่างสกิลใช้ skillRanks skillPoints
 */
export interface GrowthView {
  /** (G4.22 ทีม G) อาชีพจาก S2C.growth · หน้าตัวละครใช้ดูผลแต้มก่อนกด + */
  jobId?: string;
  mp: number;
  maxMp: number;
  jobLevel: number;
  jobExp: number;
  jobExpToNext: number;
  jobMaxLevel?: number;
  stats?: StatBlock;
  statsAdded?: StatBlock;
  statPoints?: number;
  /** (G4.35) เซิร์ฟเวอร์เพิ่งคืนแต้มสเตตัสทั้งหมดให้ (มีครั้งเดียว) · HUD บอกผู้เล่น */
  statsRefunded?: number;
  /** (G5.111) เซิร์ฟเวอร์เพิ่งคืนแต้มสกิลทั้งหมดให้ (มีครั้งเดียว) */
  skillsRefunded?: number;
  skillRanks?: Record<string, number>;
  skillPoints?: number;
  /** (G5.82) ผังสกิลจาก S2C.growth.skillTree · "novice" = หน้าต่างสกิลแสดงผัง Novice */
  skillTree?: string;
  /** (G4.8) รีเซ็ตแต้มสกิลตอนนี้ต้องใช้ตั๋วคืนวิชา (เลยเลเวลฟรีแล้ว) · เซิร์ฟเวอร์บอก */
  skillResetNeedsTicket?: boolean;
  /** (G5.78) DEX จากเนตรเวหาที่รวมใน stats แล้ว (S2C.growth.sightDex · Archer ทาง Novice) */
  sightDex?: number;
  /** (แชมป์ เพิ่ม 19 ธ.ค. G4.20) ค่าพลังต่อสู้ที่เซิร์ฟเวอร์คิด · แสดงผ่าน logic/combat-stats-view.ts */
  combat?: CombatStatsView;
}

/** (แชมป์ เพิ่ม 15 ธ.ค. G4.4) ผลคำขอเติบโต: stats = ลงแต้มสเตตัส · skills = ลงแต้มสกิล */
export interface GrowthOutcome {
  /** (G4.8) reset = ผลรีเซ็ตแต้มสกิล */
  kind: "stats" | "skills" | "reset";
  ok: boolean;
  /** (G15.72) อัปสกิลไม่สำเร็จ: เหตุผลที่แสดงในหน้าสกิล */
  text?: string;
}

export interface ShopActions {
  setFashion?(settings: import("@upclass/shared/fashion.ts").FashionSettings): boolean;
  forge?: (stackId: string, level: number) => boolean;
  brew?(itemTypeId: string, qty: number): boolean;
  sellCart(lines: { stackId: string; qty: number }[]): boolean;
  buyback(lines: { entryId: string; qty: number }[]): boolean;
  lock(stackId: string, locked: boolean): boolean;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อจาก shop.stock · เซิร์ฟเวอร์รับ 1 ชนิดต่อคำขอ ไม่เกิน BUY_MAX_QTY · ไม่มี = ปุ่มยืนยันซื้อปิด */
  buy?(lines: { itemTypeId: string; qty: number }[]): boolean;
  /** (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) สวมกองนี้ / ถอดช่องนี้ · false = ไม่ได้ส่ง (มีคำขอค้าง ไม่ได้เชื่อมต่อ เซิร์ฟเวอร์ไม่รองรับ) · ไม่มี = ไม่มีปุ่มสวม/ถอด */
  useBoost?(stackId:string):boolean;
  useStatResetCard?(stackId: string): boolean;
  /** (G4.66) คืนแต้มสเตตัสฟรีถึงเลเวล 30 · ไม่ใช้การ์ด */
  resetStatsFree?(): boolean;
  openSkillResetCard?(): boolean;
  /** (G7.175) ใช้ใบวาปกลับเมือง 1 ใบ · false = ไม่ได้ส่ง (ฉากบอกเหตุผลแล้ว) */
  useTownScroll?(): boolean;
  useExpansion?(itemTypeId:string): boolean;
  /** (G1.41) เปิดหน้าเปลี่ยนชื่อและสีผม (ยังไม่ใช้การ์ด) */
  openRemake?(): boolean;
  /** (G7.159 G7.160) ย้ายกองไปช่องนี้ (มีของ = สลับ) · จัดกระเป๋าทั้งใบ */
  moveStack?(stackId: string, cell: number): boolean;
  arrangeBag?(): boolean;
  /** (G7.161) ทิ้งของหลังยืนยันในกล่องแล้ว · canDiscard = เซิร์ฟเวอร์นี้ทิ้งได้ */
  discard?(stackId: string, qty: number, sure: boolean): boolean;
  canDiscard?(): boolean;
  /** (G7.205) slot = ช่องประดับที่จะลง (1 หรือ 2) · ของอย่างอื่นไม่ต้องส่ง */
  equip?(stackId: string, slot?: AccessorySlot): boolean;
  unequip?(slot: string): boolean;
  /** (แชมป์ เพิ่ม 15 ธ.ค. G4.4) ยืนยันแต้มสเตตัสที่จัดไว้ (C2S.allocateStats ครั้งเดียว) · add = แต้มที่เพิ่มต่อค่า */
  allocateStats?(add: Partial<StatBlock>): boolean;
  /** (แชมป์ เพิ่ม 15 ธ.ค. G4.6) อัปสกิลจากหน้าต่างสกิล (C2S.learnSkills ครั้งเดียว) · ranks = ระดับเป้าหมายหลังยืนยัน */
  learnSkills?(ranks: Record<string, number>): boolean;
  /** (G4.8) ปุ่มรีเซ็ตแต้ม: ส่ง C2S.resetSkills · false = ไม่ได้ส่ง */
  resetSkills?(): boolean;
  /** (G4.8) สถานะที่ปุ่มรีเซ็ตแต้มต้องรู้ก่อนกด */
  resetInfo?(): { pending: boolean; canSend: boolean; tickets: number; atTrainer: boolean };
  /** (G4.41) พาไปหาครูนาเดีย (รีเซ็ตแต้มสกิลได้ที่ครูเท่านั้น) */
  goReset?(): void;
  /** (แชมป์ G5.84) ปุ่ม "เส้นทางอาชีพ" ในหน้าสกิลของ Novice: เปิดหน้าเส้นทางอาชีพ (Novice → Warrior / Archer / Mage) */
  openClassPath?(): void;
}

/** (ลูกทีม ก รอบ 19) ปุ่มในกล่องสถานะการเชื่อมต่อ เช่น "ลองอีกครั้ง" */
export interface ConnectionAction {
  label: string;
  run: () => void;
}

export interface HudView {
  /** action = ปุ่มในกล่องสถานะ (ไม่มี = ไม่มีปุ่ม) */
  setConnection(status: LinkStatus, text: string, hint?: string, action?: ConnectionAction): void;
  setPlayerStats(stats: PlayerStats): void;
  setGuardStatus?(remainingMs:number, defPct:number): void;
  setBag(lines: BagLine[], maxSlots?:number): void;
  setSkillText(text: string, ready: boolean): void;
  setPerf(stats: PerfStats): void;
  setHelp(text: string): void;
  notice(text: string, tone: NoticeTone): void;
  /** (G15.36) เก็บของสำเร็จ: แถวเล็กเหนือแชต สีตามระดับ · ไม่มี = ฉากใช้ notice */
  loot?(pick: import("../logic/loot-feed.ts").LootPick): void;
  /** เรียกทุกเฟรม ใช้ขยับข้อความแจ้งเตือนและจัดตำแหน่งเมื่อจอเปลี่ยนขนาด */
  update(now: number, width: number, height: number): void;
  /** คูลดาวน์ของช่องลัด เหลือ 0 คือพร้อม · ค่ามาจากท่าที่เซิร์ฟเวอร์ยืนยัน */
  setCooldown?(slot: HotbarSlot, remainingMs: number, totalMs: number): void;
  /** เงิน (จำนวนเหรียญในกระเป๋าที่เซิร์ฟเวอร์ยืนยัน) */
  setWallet?(coins: number): void;
  /** มานา Job Lv Job EXP จาก S2C.growth ล่าสุด · ยังไม่เรียก = HUD ขึ้น "—" จาง ๆ */
  setGrowth?(g: GrowthView): void;
  /** จำนวนคำขอเป็นเพื่อนที่ได้รับจากเซิร์ฟเวอร์ */
  setFriendRequests?(count: number): void;
  setGuildRequests?(count: number): void;
  /** (G15.32) ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร (Novice Lv.10 ขึ้นไป) · undefined = ซ่อน */
  setClassChoice?(open: (() => void) | undefined): void;
  /** (G7.115) จอแรกปิดแล้ว (เข้าเกมเสร็จ) · HUD โหลดภาพที่ยังไม่รีบตอนว่าง */
  arrived?(): void;
  /** (แชมป์ เพิ่ม 15 ธ.ค. G4.4) ผลคำขอลงแต้มสเตตัส/สกิล ครั้งเดียวต่อคำขอ (หน้าต่างเลิกรอ) */
  growthOutcome?(o: GrowthOutcome): void;
  /** (G4.41) เปิดหน้าสกิลพร้อมกล่องรีเซ็ตแต้ม (จากหน้าคุยของครูนาเดีย) · Mage = ปิดหน้าต่างอื่นอย่างเดียว ฉากเปิดผัง Mage เอง */
  openSkillReset?(): void;
  /** มินิแมป เรียกราว 5 ครั้งต่อวินาที */
  setMinimap?(view: MinimapView): void;
  /**
   * (ลูกทีม ค เพิ่ม 12 ธ.ค.) ตัวติดตามภารกิจใต้มินิแมป เรียกเมื่อความคืบหน้าเปลี่ยน · รายการว่าง = ซ่อน
   * (แชมป์ G10.67) เควสละหนึ่งกล่อง ปุ่มนำทางอยู่ใน QuestLine.guide ของกล่องนั้น (แทน setQuestGuide ปุ่มเดียวเดิม)
   */
  setQuests?(lines: QuestLine[]): void;
  /** (ลูกทีม ค เพิ่ม 12 ธ.ค. รอบ 2) false = แมพนี้ต่อสู้ไม่ได้ (เมือง) ซ่อนช่องลัดโจมตีและข้อความสกิล */
  setCombatAvailable?(available: boolean): void;
  /** (ลูกทีม ค เพิ่ม 13 ธ.ค. v71) แตะตัวติดตามภารกิจ = เปิดรายการภารกิจแบบอ่านอย่างเดียว (ฉากเปิดแผง ไม่ส่งคำขอ) */
  onTrackerOpen?(handler: () => void): void;
  /** (แชมป์ G10.19) กระเป๋า V88 เปิดอยู่ไหม · เปิดกระเป๋าจากปุ่มในตัวติดตามขั้นสวมดาบ */
  bagOpen?(): boolean;
  openBag?(): void;
  /**
   * (r8 13 ธ.ค. หัวหน้ากำหนดชื่อ) Dash บนช่องลัดช่องแรก: เวลาพร้อมใช้และคูลดาวน์รวม เป็นมิลลิวินาทีของ performance.now() ในเครื่อง
   * null = ยังไม่มีข้อมูล Dash (ช่องแสดงพร้อมใช้ไม่มีเงา) · ลูกทีม ง เป็นผู้เรียก
   */
  setDash?(s: { readyAtMs: number; cooldownMs: number } | null): void;
  /** (ลูกทีม ค เพิ่ม r8) บรรทัดข้อความระบบในกล่องแชท ฉากเรียกครั้งเดียวต่อเหตุการณ์ที่เซิร์ฟเวอร์ยืนยัน */
  addChat?(line: ChatLine): void;
  /** (แชมป์ G11.4) แผงแชต A · ฉากต่อกับเซิร์ฟเวอร์ด้วย scenes/chat-control.ts · ไม่มี = แชตผู้เล่นยังไม่เปิด */
  readonly chat?: ChatPanel;
  /** (ลูกทีม ค เพิ่ม r8) ปุ่มเมนูที่ฉากต้องทำเอง: ภารกิจ = เปิดรายการภารกิจ · แผนที่ = เปิดแผนที่ใหญ่ (กระเป๋าและตั้งค่า HUD เปิดเอง) */
  onAuto?(handler: (settings: boolean) => void): void;
  setAuto?(running: boolean): void;
  onMenu?(handler: (id: HudMenuId) => void): void;
  pressShortcut?(action: import("../logic/menu-shortcuts.ts").MenuShortcut): void;
  /**
   * (ลูกทีม ค เพิ่ม r8) หน้าร้านรับซื้อ เปิดหลังเซิร์ฟเวอร์ตอบ InteractionEvent kind "shop"
   * แถวสร้างจากราคาที่ร้านบอกกับของในกระเป๋า (setBag) · กดขาย = onSell (ฉากส่งคำขอ C2S.sell เอง) · HUD ไม่ส่งอะไรเอง
   * onClose: หน้าต่างปิดด้วยตัวเอง (Esc ปุ่มปิด คลิกพื้นหลัง) หรือถูกสั่งปิด ฉากล้างสถานะร้าน
   */
  openShop?(view: ShopView, onSell: (itemTypeId: string, qty: number) => void, onClose?: () => void): void;
  /** (ลูกทีม ค เพิ่ม r8) อัปเดตร้านที่เปิดอยู่ เช่นมีคำขอขายค้าง (ปุ่มขายกดไม่ได้) */
  updateShop?(view: ShopView): void;
  closeShop?(): void;
  /** (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) ฉากบอกช่องทางส่งคำขอร้านและล็อก ครั้งเดียวตอนสร้างฉาก */
  /** (G15.73) บันทึกอัปเดตที่ยังไม่อ่าน · เรียกได้ทุกเฟรม · undefined = ยังไม่รู้ */
  unreadNews?(level: number): number | undefined;
  /** (G17.77) อ่านรายการล่าสุดในแผงหลังอัปเดตแล้ว: ค้างเรื่องเดียว = อ่านครบ */
  readNews?(): void;
  setMailbox?(state: import("@upclass/shared/mailbox.ts").MailboxState, send: (action: import("@upclass/shared/mailbox.ts").MailboxAction) => boolean): void;
  setBattlePass?(state: import("@upclass/shared/battle-pass.ts").BattlePassState, send: (action:import("@upclass/shared/battle-pass.ts").BattlePassAction)=>boolean):void;
  openMarket?(access?: import("../logic/market-access.ts").MarketAccess): void;
  closeMarket?(): void;
  setMarket?(state: import("@upclass/shared/market.ts").MarketState, send: (action: import("@upclass/shared/market.ts").MarketAction) => boolean): void;
  setBoosts?(state:import("@upclass/shared/boosts.ts").BoostState, claim:()=>void, refresh:()=>void, dailySend?:(action:import("@upclass/shared/boosts.ts").DailyRewardAction)=>boolean):void;
  /** (G11.118) ไอคอนบัฟปาร์ตี้ในแถบบัฟ ตามจำนวนสมาชิกที่ออนไลน์ */
  setPartyBuff?(online: number): void;
  /** (G4.62) ไอคอนบัฟพักในเมือง (ค่าสูงสุดของเลือดและมานา) · 0, 0 = ไม่แสดง */
  setTownRest?(maxHp: number, maxMp: number): void;
  setShopActions?(actions: ShopActions): void;
  /** (ลูกทีม ค เพิ่ม รอบ 11) ล็อกของได้ไหมตอนนี้ (ห้องเมืองเท่านั้น ทุ่งแสดงว่าใช้ไม่ได้) */
  setLockAvailable?(available: boolean): void;
  /** (G3.6 แชมป์) แผงฟื้นอัตโนมัติแบบ C ใต้ตัวเรา (ทุ่งใบอ่อน) · view จาก reviveView หรือ ReviveChoice · anchor = จุดเท้าตัวเราบนจอ · choose = กดปุ่ม (G3.8) */
  setRevive?(view: ReviveView, anchor: Vec2 | undefined, choose?: (mode: import("@upclass/shared").ReviveMode) => void, ask?: () => void): void;
  /** (ลูกทีม ค เพิ่ม รอบ 11) ผลคำขอร้าน/ล็อก ครั้งเดียวต่อคำขอ */
  shopOutcome?(o: ShopOutcome): void;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) หน้าช่องยาบนแถบลัด 1–8 (ไอคอน จำนวน จาง คูลดาวน์) · ช่องที่ไม่อยู่ในรายการ = ว่าง */
  setItemSlots?(faces: ItemSlotFace[]): void;
  /** (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ของที่สวมอยู่ทั้งหมด (แทนที่ทั้งชุด) · แสดงที่ช่องในหน้าต่างตัวละคร V88 */
  setEquipped?(lines: EquippedLine[]): void;
  setFashion?(settings: import("@upclass/shared/fashion.ts").FashionSettings): void;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ผู้เล่นลากของลงช่อง/ออกจากช่อง · from "bag" = จากกระเป๋า · to undefined = ปล่อยนอกช่อง */
  onItemSlotDrop?(handler: (drop: { from: string; itemTypeId: string; to: string | undefined }) => void): void;
  /** (ลูกทีม ง เพิ่ม 14 ธ.ค. เฟส 2) หน้าช่องสกิลบนแถบลัด 1–8 (ไอคอน ชื่อ จาง คูลดาวน์) · ช่องที่ไม่อยู่ในรายการ = ไม่มีสกิล */
  setSkillSlots?(faces: SkillSlotFace[]): void;
  /** (ลูกทีม ง เฟส 2) ผู้เล่นลากสกิลลงช่อง/ออกจากช่อง · from "skill" = จากหน้าต่างสกิล · อื่น ๆ = ปุ่มช่องเดิม · to undefined = ปล่อยนอกช่อง */
  onArcherSkill?(handler: (skillId:string) => void): void;
  /** (G2.14) คลิกช่องแถบลัด (key = ช่องใน HOTBAR_SLOTS) หรือกล่อง Shift (key = "dash") = ทางเดียวกับกดปุ่ม */
  onSlotPress?(handler: (key: string) => void): void;
  /** (G2.27) หน้าของแถบลัดที่เปิดอยู่ และปุ่มเลือกหน้า */
  setBarPage?(page: BarPage): void;
  onBarPage?(handler: (page: BarPage) => void): void;
  setRootsStatus?(rank:number, activeMs:number, shield:number): void;
  setBurstStatus?(rank:number, activeMs:number): void;
  setStepStatus?(rank:number,activeMs:number):void;
  setWingStatus?(rank:number, activeMs:number, bow?:boolean): void;
  onSkillSlotDrop?(handler: (drop: { from: string; skillId: string; to: string | undefined }) => void): void;
  /** (ลูกทีม ง เฟส 2) เริ่มลากสกิลจาก pointerdown นี้ (หน้าต่างสกิลของทีม ค และ hook ทดสอบตอน dev) */
  beginSkillDrag?(skillId: string, e: PointerEvent): void;
  /** (G2.21) แถบลัดให้ปุ่มบนจอมือถือใช้ */
  readonly touch?: HudTouch;
  /** (ลูกทีม ค เพิ่ม r8) มีหน้าต่างของ HUD เปิดอยู่ (กระเป๋า ร้าน ตั้งค่า) ฉากใช้ตัดสินว่า Esc ปิดอะไร */
  windowOpen?(): boolean;
  /** (G11.12 แชมป์ ทีม E) ขนาด HUD ที่ผู้เล่นเลือกตอนนี้ (75–110) ให้กรอบปาร์ตี้ย่อ/ขยายตาม */
  hudPercent?(): number;
  /** ปิดและลบของบนจอเมื่อฉากปิด */
  destroy?(): void;
}

/** ตัวสร้างตัววาดทั้งชุดสำหรับหนึ่งฉาก Codex สร้างตัวใหม่ที่หน้าตาแบบเดียวกันนี้ */
export type RendererFactory = (scene: Phaser.Scene) => { world: WorldRenderer; hud: HudView; warm?: FirstUseWarmer };

/**
 * (G18.12 แชมป์) ตัวเตรียมภาพที่ผู้เล่นจ่ายแค่ครั้งแรก (สกิลของอาชีพเรา ภาพโดน สตัน ตายของมอนในแมพ เลขดาเมจ เลเวลอัป แสงของตก)
 * ทำใต้จอโหลดหลังของในจอครบ ทีละชิ้นต่อเฟรม · จอโหลดนับเป็นอีกกลุ่มของ restShare() · ไม่มี (ตัววาดชั่วคราว) = ไม่เตรียม
 */
export interface FirstUseWarmer {
  /** อาชีพของเรา (growth.jobId) และชนิดมอนในแมพ · เรียกซ้ำได้ เพิ่มเฉพาะงานใหม่ */
  plan(input: { jobId: string | undefined; monsterTypes: readonly string[] }): void;
  /** งานที่ทำแล้ว/งานที่พร้อมทำ (ของที่ยังไม่พร้อมไม่นับ จอโหลดไม่รอ) */
  items(): { done: number; total: number };
  /** จอโหลดขึ้นอยู่และของในจอครบ = ทำงานได้ · ปิด = หยุดทันที (ไม่วาดหลังจอเปิด) */
  setActive(on: boolean): void;
  /**
   * (G5.91) วาดตัวของอาชีพที่กำลังจะเปลี่ยนหนึ่งครั้งบนแคนวาสที่ไม่แสดง ก่อนจังหวะสลับชุด (gear = ของที่จะสวมจริง)
   * เรียกทุกเฟรมที่ต้องการ (หน้าเลือกอาชีพเปิดอยู่ · แสงกำลังรอ) · true = วาดแล้วหรือไม่ต้องรอ · ภาพต้องโหลดครบก่อน (jobArtReady)
   */
  bodyReady?(jobId: string, look: { gear: import("../logic/warrior-look.ts").WornGear; appearance?: string; starterOutfit?: boolean }): boolean;
  /** (G5.91) หลังเปลี่ยนอาชีพสด: เตรียมภาพสกิลของอาชีพใหม่ทีละชิ้นบนแคนวาสที่ไม่แสดง · on = ตอนนี้ว่าง (ไม่สู้ ไม่มีจอโหลด) */
  quietSkills?(jobId: string | undefined, on: boolean): void;
  /** (G18.82 รอบ 2) หน้าต่างของฉากที่เปิดใต้จอโหลดแรกได้ (แผนที่ ปาร์ตี้) · ไม่ส่ง = ไม่เตรียม */
  setWindows?(windows: Partial<Record<"map" | "party" | "panel" | "hotbar", { open(): void; close(): void; isOpen(): boolean }>>): void;
  destroy?(): void;
}
