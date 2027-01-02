import { moveForClass } from "@upclass/shared/data/novice-skills.ts";
import { FIRST_MAP, type ItemStack, type MonsterView, type PlayerView } from "@upclass/shared";
import type { QuestHunt } from "../logic/quest-hunt.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { equipmentOf, handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { isTownDummy } from "@upclass/shared/data/town-dummy.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";
import { skillMoveOf, skillMpOf } from "../logic/novice-tree.ts";
import { rangedTrial } from "@upclass/shared/data/archer.ts";
import { shotRange } from "../logic/archer-reach.ts";
import { KNIFE_HOLD } from "@upclass/shared/data/assassin.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { NEAR_BOX, inBox, nearCentre } from "@upclass/shared/rules/near-box.ts";
import { autoSkillOk, distance, huntSupplies, autoChoice, canHunt, huntOrder, huntingSkills, autoArea, autoSites, AreaSync, SITE_SKIP_MS, siteTaken, siteWait,
  autoJump, behindGate, byGate, defendChoice, gateSkills, GATE_KEEP, isHuntSkill, THREAT_REACH, huntTypes, autoBuffs, autoSkillRank, questChoice, AUTO_RADIUS,
  type AutoChoice, type AutoSite, type HuntOrder, type Point } from "../logic/auto-hunt.ts";
import { AutoCoins } from "../logic/auto-coins.ts";
import { HEAL_SKILLS } from "@upclass/shared/data/class-books.ts";
import { BuffClock, dueBuff, dueHeal, healWalk, HEAL_WALK_ID, instantBuff, type Friend } from "../logic/auto-buff.ts";
import { isSoulSkill, soulReach } from "../logic/soul-cast.ts";
import { buffsInTurn, purseHolds, saveForAid, skillsInTurn, SkillTurns, type Purse } from "../logic/skill-turns.ts";
import { keepPhase, type LootPhase } from "../logic/auto-loot-after.ts";
import { CONTACT_RADIUS } from "../logic/walk-pickup.ts";
import { LOOT_GAP_MS, LOOT_ROOM_REACH, touchedDrops, wantsDrop, type AutoDrop } from "../logic/auto-loot.ts";
import { BOSS_AWAY_ID, BOSS_FALLS, BOSS_SKIP_MS, BossAway, BossFalls, BossHomes, isFieldBoss, throughArena, targetsAtLevel } from "../logic/auto-boss.ts";
import { bossTypesOf } from "@upclass/shared/data/field-bosses.ts";
import { AUTO_STALL_SKIP_MS, SaveSoon, StallWatch, ThreatWatch, endingStep, releaseStalled, type AutoEnding, autoBlip, autoLiveChoice, autoPress, autoProblemStep } from "../logic/auto-live.ts";
import { collisionFor, layoutFor } from "../logic/map-collision.ts";
import { waterBetween } from "../logic/auto-water.ts";
import { huntRing, ringOnView, type HuntRing } from "../logic/hunt-ring.ts";
import { STEP_BACK, STEP_BACK_ID, stepBackDone, stepReachable } from "../logic/auto-step-back.ts";
import { autoKey, loadAuto, saveAuto, savedTargets } from "../logic/auto-save.ts";
import { UPDATE_TEXT } from "../ui/update-notice.ts";
import { FARM_BACK_MS, FARM_LOST_MS, type Farm } from "../logic/farm-resume.ts";
import { playerStorage, settingsSync } from "../logic/player-storage.ts";
import { playerSlot } from "../logic/player-slot.ts";
import { handWords } from "../logic/touch-mode.ts";
import { dropClaim, dropHidden } from "../logic/world-rules.ts";
import type { FieldStateLike } from "../net/link.ts";
import { AutoRangeBar } from "../ui/auto-range-bar.ts";
import { AutoWindow } from "../ui/auto-window.ts";
import type { HudView } from "../view/renderer.ts";
import type { PartyControl } from "./party-control.ts";
import type { PotionControl } from "./potion-control.ts";

/** ผู้เล่นอื่นอยู่ใกล้มอนเท่านี้ (หน่วยโลก) ถึงนับว่ากำลังสู้ตัวนั้นอยู่ */
const CONTEST_RADIUS = 420;
interface Situation {
  state?: FieldStateLike | undefined;
  me?: PlayerView | undefined;
  ranks: Record<string, number> | undefined;
  bag: Iterable<ItemStack>;
  mp: number | undefined;
  maxMp: number;
  connected: boolean;
  blocked: boolean;
  serverNow: number;
}
interface Host {
  clericPortrait?(): string | undefined;
  /** (G11.99) กำลังประลองหรือประกาศผลอยู่ = เริ่ม AUTO ไม่ได้ */
  dueling?(): boolean;
  hud: HudView;
  party: PartyControl;
  potions: PotionControl;
  read(): Situation;
  mapName(mapId:string):string;
  /** (G18.69) จุดเกิดมอนของแมพปัจจุบันจากห้อง [ชนิด, x, y] · ยังไม่มา = ว่าง */
  sites?():readonly (readonly [string, number, number])[];
  /** (G18.73) รู้ชนิดมอนครบแล้ว: ห้องไม่ได้ส่งเฉพาะมอนใกล้ตัว หรือจุดเกิดของแมพนี้มาถึงแล้ว */
  sitesReady?():boolean;
  /** (G18.73) รหัสในห้องตอนนี้ · เปลี่ยน = ห้องใหม่ (ห้องไม่มีพื้นที่ล่าของเราแล้ว) */
  sessionId?():string|undefined;
  /** (G18.69) ส่งพื้นที่ล่าแบบรัศมีให้ห้อง · undefined = ปิด · false = ยังส่งไม่ได้ (หลุดอยู่) */
  sendArea?(area:{x:number;y:number;r:number} | undefined):boolean;
  available(id:string):boolean;
  /** (G15.89) วิญญาณของ Soul Binder · ไม่มี = อาชีพที่จ่ายแค่มานา */
  purse?(): Purse | undefined;
  /** Archer และ Mage: สกิลนี้ยิงได้ตอนนี้ไหม (คูลดาวน์ มานา และเพิ่งยิงจบท่าก่อน) */
  rangedSkillReady(id:string):boolean;
  /** (G12.23) คูลดาวน์ของสกิลนี้หมดแล้วไหม ทุกอาชีพ (หน้าเดียวกับแถบลัด) */
  offCooldown(id:string):boolean;
  /** (G12.22) ตัวเราบนจอ (นำหน้าตำแหน่งที่ห้องรู้เล็กน้อย) */
  feet(): Point | undefined;
  /** (G12.22) ขอเก็บชิ้นนี้ไปแล้ว (รอคำตอบ หรือได้แล้วและกำลังหายจากพื้น) */
  requested(dropId:string):boolean;
  /** (G6.85) Archer และ Mage: ส่งหรือร่ายสกิล (ไม่ใช่ยิงธรรมดา) ค้างอยู่ · ไม่ส่งมา = ไม่ค้าง */
  castBusy?():boolean;
  /** (G3.18) กำลังดึงเพื่อนที่ล้มขึ้น: AUTO พักจนจบหรือยกเลิก · ข้อความ = พักเพราะอย่างอื่น (G10.87 สำรวจ) */
  helping?():boolean|string;
  /** (G12.20) เป้าล่าของเควสหลักที่ตามอยู่ (ยังไม่ครบ) · ไม่มี = เลือกตัวใกล้สุดเหมือนเดิม */
  questHunt?():QuestHunt|undefined;
  /** (G12.31) แมพนี้ไม่มีเป้าล่าของเควสนี้แล้ว: ไปส่งได้ หรือมีขั้นต่อไป · undefined = ไม่ใช่เควสที่ตามอยู่ หรือยังไม่รู้ */
  afterHunt?(questId:string):"submit"|"next"|undefined;
  cancel():void;
  act(order:HuntOrder,now:number):boolean;
}
/** origin ตั้งตอนกดเริ่มเท่านั้น: เปลี่ยนรัศมีระหว่างล่าใช้จุดเริ่มเดิม · lostAt = เวลาที่สัญญาณ/สถานะห้องเริ่มหาย (G12.15) */
type Run = { mapId:string; /** (G12.49) ชื่อตัวละครที่กำลังล่า */ name:string; origin:Point; party:string|undefined; following:string|undefined; focus?:string; next:number; lostAt?:number; paused?:string;
  /** (G18.69) จุดเกิดที่กำลังเดินไปหรือยืนรอ (เดินอิสระแล้วไม่เห็นเป้า) */
  site?:string;
  /** (G18.73) เริ่มยืนรอที่จุดเกิดนั้นเมื่อไร (ไม่มีอะไรให้ตี) */
  siteWaitAt?:number;
  /** (G3.18) พักเพราะกำลังช่วยเพื่อน */
  helping?:boolean;
  /** (G18.73) ตำแหน่งตอนตัดสินใจครั้งก่อน (จับการที่ห้องย้ายตัวเรา) */
  lastAt?:Point;
  /** (G6.85) จุดที่กำลังถอยไป · เริ่มถอยเมื่อไร · ห้ามถอยครั้งใหม่ก่อนเวลานี้ */
  stepGoal?:Point; stepAt?:number; stepUntil?:number;
  /** (G12.22) ขอเก็บของครั้งต่อไปได้เมื่อไร */
  lootAt?:number;
  /** (G12.27) โหมดตีให้หมดก่อน: กำลังเดินเก็บอยู่ · ตีปิดตัวที่ค้างระหว่างเก็บแล้วเก็บต่อ */
  loot?:LootPhase | undefined;
  /** (G12.33) กำลังจะหยุดด้วยเหตุนี้ สู้ตัวที่ตีเราให้จบก่อน */
  ending?:AutoEnding;
  /** (G12.31) รอบนี้เปิดเองเมื่อนำทางเควสถึงจุดล่า: ล่าชนิดนี้ด้วยแม้ไม่ได้ติ๊ก (questChoice) */
  hunt?:QuestHunt;
  /** (G12.31) เควสที่กำลังล่าให้ในรอบนี้ · ครบแล้วบอกครั้งเดียวและล่าต่อ */
  questId?:string;
  /** (G12.37) บอกไปแล้วว่าล่าครบ: E พาไปขั้นต่อไปได้ */
  questDone?:boolean;
  /** (G12.37) รอบนี้กำลังล่าให้บทสอน */
  guided?:boolean };
/** (G12.31) โดนมอนตีภายในเท่านี้ก่อนหน้า = กำลังโดนตีอยู่ */
const HURT_MS = 1000;

/** ผู้ช่วยส่งคำสั่งผ่านเส้นทางเดียวกับผู้เล่น ไม่มี timer ทำงานหลังปิดฉาก */
export class AutoControl {
  private readonly win: AutoWindow;
  /** (G12.21) แถบเล็กปรับระยะบนจอเกม (หน้าตั้งค่าพับอยู่) */
  private readonly range: AutoRangeBar;
  // (G12.24) ค่าตั้ง AUTO ชุดเดียวต่อตัวละคร ใช้ทุกแมพ · แยกตามแมพเฉพาะมอนที่ติ๊ก (logic/auto-save.ts)
  private config = autoChoice(null);
  private configMap: string = FIRST_MAP.id;
  /** ชนิดมอนที่เลือกเป็นเป้าได้ในแมพนี้: ทุ่งใบอ่อนตามรายการเดิม แมพอื่นเอาจากมอนที่ห้องส่งมา เรียงตามเลเวลแล้วชื่อ */
  private typesOf(mapId:string, state?:FieldStateLike):string[] {
    // (G12.35) บอสของแมพมีให้ติ๊กเสมอ แม้ตอนนี้ยังไม่เกิด · ทุ่งใบอ่อนขึ้นตามลำดับภาพเดิมก่อน แล้วต่อด้วยชนิดอื่นที่ห้องมี
    const first = mapId === FIRST_MAP.id ? FIELD_MONSTER_TYPE_IDS : [];
    const known = new Set<string>([...first, ...bossTypesOf(mapId)]);
    state?.monsters?.forEach(m => { if (!isTownDummy(m)) known.add(m.typeId); });
    // (G18.69) ห้องที่ส่งเฉพาะมอนใกล้ตัว: ชนิดที่อยู่ไกลมาจากจุดเกิดของห้อง
    // (G18.73) จุดเกิดยังไม่มา: เก็บชนิดที่บันทึกไว้ (ไม่ตัดเป้าทั้งรอบล่าและค่าที่บันทึก)
    const sites = this.host.sites?.() ?? [];
    const ids = huntTypes(known, sites.map(([typeId]) => typeId), this.host.sitesReady?.() ?? true, this.saved(mapId), (id) => !!MONSTER_TYPES[id]);
    const info = (id:string) => MONSTER_TYPES[id];
    const rank = (id:string) => first.includes(id) ? first.indexOf(id) : isFieldBoss(id) ? 1000 : 100;
    return ids.sort((a,b) => rank(a)-rank(b) || (info(a)?.level ?? 0)-(info(b)?.level ?? 0) || (info(a)?.name ?? a).localeCompare(info(b)?.name ?? b,"th"));
  }
  // (G12.15) ค่าในเกมเปลี่ยนทันที · เขียนลงเครื่องเมื่อเลิกขยับราว 200 ms (ลากแถบเลื่อนไม่เขียนทุกพิกเซล)
  private readonly saver = new SaveSoon<{mapId:string; config:AutoChoice; types?:readonly string[] | undefined}>(({mapId, config, types}) => this.save(mapId, config, types));
  private save(mapId:string, config:AutoChoice, types?:readonly string[]) {
    try { saveAuto(playerStorage, playerSlot(), mapId, config, types); }
    catch { this.host.hud.notice("ใช้การตั้งค่าได้เฉพาะหน้านี้", "info"); }
  }
  /** (G18.73) มอนที่ติ๊กไว้ของแมพนี้ (อ่านอย่างเดียว) */
  private saved(mapId:string):unknown {
    this.saver.flush();
    try { return savedTargets(playerStorage, playerSlot(), mapId); }
    catch { return null; }
  }
  /** keep (G12.24) = ใช้จริงในแมพนี้: ยังไม่มีชุดรวม บันทึกทันที แมพถัดไปจึงได้ชุดเดียวกันแม้ผู้เล่นไม่แก้อะไร */
  private load(mapId:string, types:readonly string[], keep = false) {
    this.saver.flush();
    this.types = types;
    this.configMap = mapId;
    try {
      const { config, fresh } = loadAuto(playerStorage, playerSlot(), mapId, types, FIRST_MAP.id);
      this.config = config;
      if (keep && fresh) this.save(mapId, config, this.allTypes());
    }
    catch { this.config = autoChoice({ ...this.config, targets: undefined }, types); }
  }
  /** มอนที่เลือกได้ของแมพใน configMap · (G12.35) ส่งไปบันทึกเฉพาะเมื่อรู้ครบทุกชนิดแล้ว */
  private types: readonly string[] = [];
  private allTypes() { return this.host.sitesReady?.() ?? true ? this.types : undefined; }
  private run: Run | undefined;
  private readonly avoid = new Map<string,number>();
  /** (G12.16) เป้าที่ตีไม่เข้า (เลือด+โล่ไม่ลดใหม่ราว 8 วินาที) ข้ามไปตัวถัดไปราว 20 วินาที */
  private readonly stall = new StallWatch();
  /** (G12.16) มอนที่ข้ามเพราะตีไม่เข้า (อยู่ใน avoid) · ตายหรือเกิดใหม่ = เอาออกจาก avoid ทันที */
  private readonly stalled = new Set<string>();
  // ข้อมูลการชนต่อแมพ (AUTO ใช้ได้ทุกแมพ · โหลดครั้งแรกที่ใช้แล้วจำไว้)
  private readonly sights = new Map<string,ReturnType<typeof collisionFor>>();
  /** (G6.85) ประตูย้ายแมพของแมพนี้ (ถอยไม่เข้าใกล้ ไม่งั้น AUTO หยุดเพราะใกล้ประตู) */
  private gatesOf(mapId:string) {
    return layoutFor(mapId)?.links?.filter(link=>link.to) ?? [];
  }
  private sightOf(mapId:string) {
    let s = this.sights.get(mapId);
    if (!s) this.sights.set(mapId, s = collisionFor(mapId, FIRST_MAP));
    return s;
  }

  constructor(el:HTMLElement,private readonly host:Host) {
    this.win = new AutoWindow(el);
    this.range = new AutoRangeBar(el);
    this.load(FIRST_MAP.id, [...FIELD_MONSTER_TYPE_IDS, ...bossTypesOf(FIRST_MAP.id)]);
    host.hud.onAuto?.(settings => this.toggle(settings));
    // (G15.70) ปรับแล้วรีเฟรช ปิดหน้า หรือเปลี่ยนตัวละครภายใน 200 ms: เดิมค่าที่หน่วงไว้หายทั้งก้อน
    this.offs = [
      settingsSync.beforeFlush(() => this.saver.flush()),
      playerStorage.onApplied(autoKey(playerSlot()), () => this.load(this.configMap, this.types)),
    ];
  }
  get active() { return !!this.run; }
  /** (G12.49) AUTO ที่หยุดเพราะหลุดจากเซิร์ฟเวอร์ ไม่ใช่เพราะผู้เล่น · back = ต่อได้อีกครั้งเมื่อไร */
  private lost:{farm:Farm; at:number; back?:number}|undefined;
  /** (G12.49) กำลังฟาร์มที่ไหน · ผู้เล่นหยุดเอง หรือกำลังจะหยุดเอง = ไม่มี */
  get farm():Farm|undefined {
    const r = this.run;
    if (!r) return this.lost && performance.now() - this.lost.at < FARM_LOST_MS ? this.lost.farm : undefined;
    return r.ending || !r.name ? undefined : {name:r.name, map:r.mapId, x:r.origin.x, y:r.origin.y,
      ...(r.hunt || r.questId ? {quest:true as const} : {}), ...(r.following ? {friend:r.following} : {})};
  }
  /** (G12.49) รีเฟรชหลังอัปเดตแล้ว: ล่าต่อรอบจุดเดิมด้วยค่าตั้งเดิม · false = ยังไม่พร้อมหรือเริ่มไม่ได้ */
  resume(farm:Farm, hunt?:QuestHunt):boolean {
    if (this.run) return true;
    const s = this.host.read();
    if (!s.connected || !s.me || s.me.hp <= 0 || s.state?.mapId !== farm.map) return false;
    const types = this.typesOf(farm.map, s.state);
    this.load(farm.map, types, true);
    if (huntSupplies(this.config, s.me, s.mp, s.maxMp, s.bag).stop || this.begin(farm.map, types, hunt, UPDATE_TEXT.farmBack)) return false;
    this.run!.origin = {x:farm.x, y:farm.y};
    return true;
  }
  /** (G2.15) ปุ่ม Z = กดปุ่ม AUTO (เริ่ม/หยุด ไม่เปิดหน้าตั้งค่า) */
  press() { this.toggle(false); }
  /** (G12.37) รอบนี้ล่าให้เควสครบแล้ว และบอกผู้เล่นว่ากด E ไปต่อได้ */
  get questDone():boolean { return !!this.run?.questDone; }
  /** (G2.21) กดค้างปุ่ม AUTO บนจอมือถือ = หน้าตั้งค่า */
  openSettings() { this.toggle(true); }
  get open() { return this.win.isOpen; }

  /** (G4.26) เงินของรอบ AUTO (ประมาณ): เริ่มนับใหม่ตอนเปิด AUTO ค้างไว้ตอนหยุด · นับเฉพาะผลที่เซิร์ฟเวอร์ยืนยัน */
  private readonly coins = new AutoCoins();
  private moneyAt = 0;
  private money(now = performance.now()) { return this.coins.view(now, this.host.read().bag); }
  /** เซิร์ฟเวอร์ยืนยันว่าเก็บของได้ qty ชิ้น (คำตอบซ้ำของคำขอเดิมไม่นับ) */
  picked(requestId:string, itemTypeId:string, qty:number) {
    if (this.run) this.coins.picked(requestId, itemTypeId, qty, performance.now());
  }
  /** (G12.29) มอนที่กำลังตีเรา · จำไว้แม้ยังไม่เปิด AUTO (เปิดกลางวงแล้วสู้ตัวนั้นก่อนเลย) */
  private readonly threats = new ThreatWatch();
  /** (G12.29) มอนตัวนี้ง้างท่าใส่เรา หรือตีโดนเรา (ฉากส่งต่อจากเหตุการณ์ของห้อง) */
  struck(monsterId:string, hit = false) {
    const now = performance.now();
    if (!hit) return this.threats.struck(monsterId, now);
    this.threats.hurt(monsterId, now);
    const typeId = this.host.read().state?.monsters?.get(monsterId)?.typeId;
    if (typeId && isFieldBoss(typeId)) this.bossFalls.hurt(typeId, now);
  }
  /** (G12.42) ล้มเพราะบอสตัวเดิมซ้ำ: AUTO เว้นบอสตัวนั้นชั่วคราว */
  private readonly bossFalls = new BossFalls();
  private fellAt = Number.NEGATIVE_INFINITY;
  /** เราเพิ่งล้มเพราะโดนตี · นับเฉพาะตอน AUTO ล่าอยู่ (สถานะเลือดหมดอาจมาถึงก่อนและปิด AUTO ไปแล้วชั่วครู่) */
  fell() {
    const now = performance.now();
    if (!this.run && now - this.fellAt > 2000) return;
    const typeId = this.bossFalls.fell(now);
    if (typeId) this.host.hud.addChat?.({ kind:"system", text:`ล้มเพราะ${MONSTER_TYPES[typeId]?.name ?? "บอส"} ${BOSS_FALLS} ครั้ง AUTO จะเว้นบอสตัวนี้ ${BOSS_SKIP_MS / 60_000} นาที · ${handWords("คลิก", "แตะ")}บอสเพื่อกลับไปตี` });
  }
  /** (G12.42) ผู้เล่นคลิกหรือแตะมอนตัวนี้เอง: ถ้าเป็นบอสที่เว้นไว้ กลับมาตีได้ทันที */
  pointed(typeId:string | undefined) {
    if (typeId && isFieldBoss(typeId)) this.bossFalls.forgive(typeId);
  }
  /** (G12.31) เพิ่งโดนมอนตี (ฉากใช้ตอนนำทางเควสใกล้ถึงจุดล่า) */
  get hurtNow() { return this.threats.hurtWithin(HURT_MS, performance.now()); }
  /** ค่าตั้งที่รอบนี้ใช้จริง */
  private get live():AutoChoice { return questChoice(this.config, this.run?.hunt); }
  /** (G12.23) บัฟที่ยังมีผลและที่เพิ่งขอ */
  private readonly buffs = new BuffClock();
  /** (G12.35) ลานบอสที่กำลังเลี่ยง */
  private readonly away = new BossAway();
  /** (G12.35) กลางลานของบอสที่เห็น */
  private readonly homes = new BossHomes();
  private buffSession: string | undefined;
  /** (G12.23) ท่าของเราที่เซิร์ฟเวอร์ยืนยัน (กดเองหรือ AUTO): จำเวลาบัฟที่ห้องไม่ได้ส่งมา · ห้องใหม่ = บัฟเดิมหมด */
  acted(e:{moveId:string; resolvesAt:number}) {
    this.buffRoom();
    this.turnsOwner();
    this.turns.acted(e.moveId);
    this.buffs.acted(e, this.host.read().ranks?.[e.moveId]);
  }
  /** (G12.36) ท่าไหนไม่ได้ใช้นานสุด (กดเองหรือ AUTO) · ห้องใหม่หรือเปลี่ยนอาชีพ = เริ่มนับใหม่ */
  private readonly turns = new SkillTurns();
  private turnsOwner() {
    const me = this.host.read().me;
    this.turns.own([this.host.sessionId?.(), me?.novice, me?.mageTrial, me?.clericTrial, me?.archerTrial, me?.assassinTrial, me?.soulBinder].map(v => v || "").join("|"));
  }
  /** (G12.35) ห้องปฏิเสธท่านี้ (เช่น ไม่มีที่ว่างหลังเป้า) */
  refused(skillId:string | undefined, reason:string) {
    if (this.run && skillId) this.turns.refused(skillId, performance.now(), reason);
  }
  private buffRoom() {
    const session = this.host.sessionId?.();
    if (session !== this.buffSession) { this.buffs.clear(); this.homes.clear(); }
    this.buffSession = session;
  }
  /** เซิร์ฟเวอร์ตอบผลใช้ยา (ใช้เองหรือ AUTO ใช้) · นับเฉพาะที่ใช้ได้จริง */
  used(r:{requestId:string; itemTypeId:string; ok:boolean}) {
    if (this.run && r.ok) this.coins.used(r.requestId, r.itemTypeId, performance.now());
  }

  /** ค่าตั้งที่ล่าไม่ได้ (ใช้ตอนเริ่ม ตอนติ๊กในหน้าต่าง และระหว่างล่า) · ไม่มีปัญหา = undefined */
  private problem(config:AutoChoice, cur:Situation):string|undefined {
    const h = this.host;
    const skills = huntingSkills(config,h.potions.slots.entries(),cur.ranks);
    const error = canHunt(config, skills);
    if (error) return error;
    if (config.follow && !h.party.followPos()) return "เลือกติดตามสมาชิกในปาร์ตี้ก่อน";
    if (h.party.followingId() && !config.follow) return config.hold ? "เลิกติดตามสมาชิกก่อน จึงยืนอยู่กับที่ได้" : "เปิดล่าตามสมาชิก หรือเลิกติดตามก่อน";
    return undefined;
  }

  /**
   * (G12.21) วงระยะล่าที่ฉากต้องวาดเฟรมนี้ (พื้นและมินิแมป) · กำลังปรับ = ชัด · กำลังล่า = จาง · ไม่มี = undefined
   * me = ตำแหน่งตัวเราบนจอ · view = ส่วนของโลกที่กล้องเห็น
   */
  ring(mapId:string, me:Point|undefined, view:{x:number;y:number;width:number;height:number}):HuntRing|undefined {
    if (this.range.isOpen && this.configMap !== mapId) this.range.close();
    const ring = huntRing({config:this.live,setting:this.range.isOpen,origin:this.run?.origin,me,friend:this.live.follow ? this.host.party.followPos() : undefined});
    if (ring?.strong) this.range.setWide(ringOnView(ring, view) === "within");
    return ring;
  }
  /** (G12.21) พับหน้าตั้งค่า เหลือแถบปรับระยะ · กลับ = เปิดหน้าตั้งค่าใหม่ที่หน้าเดิม (อ่านแถบลัดและสถานะล่าใหม่) */
  private adjustRange(mapId:string, advanced:boolean) {
    this.win.close();
    this.range.open({metres:this.config.radius,...AUTO_RADIUS,covered:()=>this.win.isOpen || this.host.read().blocked,back:()=>this.toggle(true,advanced),change:radius=>{
      if (this.configMap !== mapId) return this.range.close();
      this.config = {...this.config,radius};
      this.saver.push({mapId, config:this.config, types:this.allTypes()});
    }});
  }

  private toggle(settings:boolean, advanced = false) {
    const h = this.host;
    const press = autoPress(!!this.run, settings);
    if (press === "stop") return this.stop("หยุดล่าแล้ว");
    const s = h.read();
    if (!s.state?.mapId) return h.hud.notice("รอเข้าแมพก่อน", "info");
    // (G12.15) เปิดหน้าตั้งค่าระหว่างล่าไม่หยุดล่า ไม่ยกเลิกทางที่เดินอยู่ · หน้าต่างอื่นเปิดค้าง = ไม่เปิดซ้อน (ล่าต่อ)
    if (!s.connected || !s.me || s.me.hp <= 0 || (settings && s.blocked)) return h.hud.notice("ปิดหน้าต่างอื่นและรอตัวละครพร้อมก่อน", "info");
    if (!settings && !this.run && h.dueling?.()) return h.hud.notice("กำลังประลองอยู่ ใช้ AUTO ไม่ได้", "info");
    if (settings) this.range.close();
    if (!this.run) h.cancel();
    const mapId = s.state.mapId;
    const types = this.typesOf(mapId, s.state);
    if (this.configMap !== mapId || !this.run) this.load(mapId, types, true);
    const start = () => this.begin(mapId, types);
    // (G12.15) ทุกการเปลี่ยนในหน้าต่างมีผลทันที: ล่าอยู่ใช้ค่าใหม่ตั้งแต่การตัดสินใจครั้งถัดไป · จุดเริ่ม (origin) ไม่เปลี่ยน
    const change = (draft:AutoChoice):string|undefined => {
      if (this.configMap !== mapId) return "ย้ายแมพแล้ว เปิดหน้าตั้งค่าใหม่";
      const was = this.config;
      const config = autoLiveChoice(draft, types);
      this.config = config;
      this.saver.push({mapId, config, types:this.allTypes()});
      // (G12.31) ผู้เล่นเปลี่ยนมอนที่ล่าหรือล่าตามเพื่อนเองระหว่างรอบของเควส: ใช้ตามที่เลือกตั้งแต่ตอนนี้
      if (this.run?.hunt && (config.follow !== was.follow || config.targets.join() !== was.targets.join())) delete this.run.hunt;
      return this.problem(this.live, h.read());
    };
    const go = ():string|undefined => {
      if (!this.run) return start();
      this.stop("หยุดล่าแล้ว");
      return undefined;
    };
    let note: string | undefined;
    if (press === "start") {
      note = start();
      if (!note) return;
      h.hud.notice(note,"warn");
      // (G12.38) หน้าต่างอื่นเปิดอยู่: บอกเหตุผลพอ ไม่เปิดหน้าตั้งค่าซ้อน
      if (s.blocked) return;
    }
    this.win.open({config:structuredClone(this.config),slots:h.potions.slots.entries(),
      clericPortrait:h.clericPortrait?.(), ranks:s.ranks ?? {}, mage:!!s.me.mageTrial,archer:!!s.me.archerTrial,area:h.mapName(mapId),types,isField:mapId === FIRST_MAP.id,inParty:!!h.party.partyId(),
      following:!!h.party.followPos(),running:!!this.run,money:this.money(),note:note ?? this.problem(this.live, s),change,go,party:()=>{ this.win.close(); h.party.toggleWindow(); },
      advanced,range:page=>this.adjustRange(mapId,page)});
  }

  /** เริ่มล่า ทางเดียวของปุ่ม AUTO ปุ่มเริ่มล่าในหน้าตั้งค่า และ (G12.31) เปิดเองที่จุดล่าของเควส (hunt) · คืนเหตุผลถ้าเริ่มไม่ได้ */
  private begin(mapId:string, types:readonly string[], hunt?:QuestHunt, said?:string):string|undefined {
    const h = this.host;
    const cur = h.read();
    const { me } = cur;
    if (!me || !cur.connected || !cur.state?.mapId || me.hp <= 0)
      return "ตัวละครยังไม่พร้อม";
    if (h.dueling?.()) return "กำลังประลองอยู่ ใช้ AUTO ไม่ได้";
    if (cur.state.mapId !== mapId) return "ย้ายแมพแล้ว เปิดหน้าตั้งค่าใหม่";
    if (!types.length && !hunt) return "ไม่มีมอนสเตอร์ให้ล่าในแมพนี้";
    const error = this.problem(questChoice(this.config, hunt), cur);
    if (error) return error;
    // (G7.64) ถืออาวุธของอาชีพตัวเองได้ · กฎเดียวกับเซิร์ฟเวอร์ (handsAllowCast)
    if (rangedTrial(me) && !handsAllowCast(me, me.gear)) return me.archerTrial ? "ถอดของที่ Archer ใช้ไม่ได้ออกจากมือก่อนใช้ธนู" : "ถอดของที่ Mage ใช้ไม่ได้ออกจากมือก่อนใช้คทา";
    h.cancel();
    this.away.clear();
    this.lost = undefined;
    this.run = {mapId,name:me.name ?? "",origin:{x:me.x,y:me.y},party:h.party.partyId(),following:h.party.followingId(),next:0,...(hunt && {hunt})};
    this.avoid.clear();
    this.stalled.clear();
    this.stall.clear();
    this.coins.start(performance.now());
    h.hud.setAuto?.(true);
    h.hud.notice(said ?? (hunt ? "ถึงจุดล่าแล้ว เปิด AUTO ให้" + (this.config.hold ? " · ยืนอยู่กับที่ตามที่ตั้งไว้" : "") : "AUTO เริ่มล่า · เดินเองหรือกด AUTO เพื่อหยุด"), "info");
    return undefined;
  }

  private nearGate(mapId:string, me:Point) {
    return !!layoutFor(mapId)?.links?.some(link=>link.to && distance(me,link) < link.radius+75);
  }

  /**
   * (G12.31 เจ้าของสั่ง 30 ธ.ค. 2026) นำทางเควสถึงจุดล่าแล้ว เปิด AUTO ให้เลย (เดิมยืนเฉย ๆ โดนมอนตีจนล้ม)
   * เงื่อนไขเดียวกับกดปุ่ม AUTO · คืน false = ยังไม่พร้อม (สัญญาณหลุดชั่วครู่) ให้ฉากลองใหม่เฟรมหน้า
   */
  startForQuest(hunt:QuestHunt):boolean {
    if (this.run) return true;
    const h = this.host, s = h.read();
    if (!s.state?.mapId || !s.me || !s.connected) return false;
    if (s.me.hp <= 0) return true;
    // (G12.38 เจ้าของสั่ง 31 ธ.ค. 2026) เปิดหน้าต่างตัวละคร กระเป๋า แผนที่ หรืออะไรค้างไว้ก็เริ่มเลย ไม่รอให้ปิด
    const mapId = s.state.mapId;
    const types = this.typesOf(mapId, s.state);
    this.load(mapId, types, true);
    // ข้อนี้ปุ่ม AUTO เริ่มแล้วหยุดเองทันทีใน tick: ที่นี่บอกเหตุผลแทนข้อความว่าเปิดให้แล้ว
    const error = huntSupplies(this.config, s.me, s.mp, s.maxMp, s.bag).stop ?? this.begin(mapId, types, hunt);
    if (error) h.hud.notice("ถึงจุดล่าแล้ว แต่เปิด AUTO ไม่ได้ · " + error, "warn");
    return true;
  }

  /** (G5.121 เจ้าของสั่ง 29 ธ.ค.) สกิลที่เพิ่งเรียน: ติ๊กให้ AUTO ใช้เลย · ติดตัวหรือกดเองเท่านั้น = ข้าม */
  learned(ids:readonly string[]) {
    const add = ids.filter(id => autoSkillOk(id) && !this.config.skills.includes(id));
    if (!add.length) return;
    this.config = {...this.config, skills:[...this.config.skills,...add]};
    this.saver.push({mapId:this.configMap, config:this.config});
  }

  pickupFailed(id:string, full:boolean) {
    if (!this.run) return;
    if (full) return this.finish("กระเป๋าเต็ม", performance.now());
    this.avoid.set(id,performance.now()+3000);
  }

  /**
   * (G12.33) เหตุหยุดที่ตัวละครยังสู้ได้ (กระเป๋าเต็ม ใกล้ประตู เรื่องปาร์ตี้ ค่าตั้งที่ล่าไม่ได้): เลิกหาเป้าและเลิกเก็บของ
   * แต่สู้ตัวที่ตีเราให้จบก่อน แล้ว tick หยุดพร้อมเหตุผลนี้ · ผู้เล่นปิดเอง ล้ม เปลี่ยนแมพ หลุด = stop ทันที
   */
  private finish(why:string, now:number) {
    if (this.run) this.run.ending ??= {why, since:now};
  }

  /** (G12.49) หยุดเพราะหลุดจากเซิร์ฟเวอร์: จำไว้ว่าฟาร์มที่ไหน เผื่อเป็นการปิดอัปเดต */
  private lose(reason:string) {
    const farm = this.farm;
    this.stop(reason);
    if (farm) this.lost = {farm, at:performance.now()};
  }

  stop(reason:string) {
    this.lost = undefined;
    if (!this.run) return;
    this.run = undefined;
    this.syncArea(undefined, performance.now());
    this.coins.stop(performance.now());
    this.host.cancel();
    this.host.hud.setAuto?.(false);
    if (this.win.isOpen) this.win.setMoney(this.money());
    this.win.setRunning(false, reason ? "AUTO · " + reason : undefined);
    if (reason) this.host.hud.notice("AUTO · " + reason,"info");
  }
  /**
   * (G12.15) สถานะการเชื่อมต่อ: ต่อใหม่ชั่วครู่ (reconnecting offline connecting) ไม่หยุดล่าทันที ให้เวลา AUTO_BLIP_MS
   * ต่อได้แล้วแต่หายนานกว่านั้น หรือย้ายห้อง ถูกย้าย เลิกต่อ = หยุด "ขาดการเชื่อมต่อ"
   */
  linkStatus(status:string, now:number) {
    const r = this.run;
    if (!r) return;
    if (status === "reconnecting" || status === "offline" || status === "connecting") {
      r.lostAt ??= now;
      return;
    }
    if (status === "connected") {
      if (r.lostAt !== undefined && autoBlip(r.lostAt, false, now).stop) return this.lose("ขาดการเชื่อมต่อ");
      delete r.lostAt;
      return;
    }
    this.lose("ขาดการเชื่อมต่อ");
  }
  private readonly offs: readonly (() => void)[];
  destroy() {
    this.saver.flush();
    for (const off of this.offs) off();
    this.win.destroy();
    this.range.destroy();
    this.run = undefined;
  }
  /** (G18.69) พื้นที่ล่าที่ห้องรู้ล่าสุด · หยุดแล้วส่งปิด ลองซ้ำจนส่งได้ */
  private readonly area = new AreaSync();
  /** (G18.73) รหัสในห้องที่ส่งพื้นที่ล่าล่าสุด */
  private areaSession: string | undefined;
  /** near (G18.73) = ห้องส่งเฉพาะมอนใกล้ตัว (state.nearMonsters): พื้นที่ที่ไม่เปลี่ยนส่งซ้ำทุก 5 วินาที · สวิตช์ปิดเหมือนเดิม */
  private syncArea(next:{x:number;y:number;r:number} | undefined, now:number, near = false) {
    this.area.push(next, now, a => this.host.sendArea?.(a) ?? false, near);
  }
  private siteCache: { raw: readonly (readonly [string, number, number])[]; sites: AutoSite[] } | undefined;
  private siteList(): AutoSite[] {
    const raw = this.host.sites?.();
    if (!raw?.length) return [];
    if (this.siteCache?.raw !== raw) this.siteCache = { raw, sites: autoSites(raw) };
    return this.siteCache.sites;
  }
  /** (G12.22) ของที่ AUTO เก็บได้ตอนนี้: ของเรา ตรงตามที่ติ๊ก ไม่ได้ข้ามไว้ และยังไม่ได้ขอ · within = เฉพาะที่ห่างไม่เกินนี้ */
  private dropList(cur:Situation, within = Number.POSITIVE_INFINITY):AutoDrop[] {
    const list: AutoDrop[] = [];
    const me = cur.me!, gates = this.gatesOf(cur.state!.mapId!);
    cur.state!.drops.forEach((d,id)=>{
      if (distance(me,d) > within) return;
      const gear = !!equipmentOf(d.itemTypeId);
      if (!wantsDrop(this.config, gear) || this.avoid.has(id) || this.host.requested(id)) return;
      if (dropHidden(d,me.id) || dropClaim(d,me.id,cur.serverNow,this.host.party.partyId()) === "other") return;
      if (behindGate(gates, me, d, CONTACT_RADIUS)) return; // (G12.37)
      list.push({id, x:d.x, y:d.y, gear, ...(d.expiresAt && {left:d.expiresAt - cur.serverNow})});
    });
    return list;
  }
  tick(now:number) {
    const r = this.run;
    if (!r) {
      if (this.area.on) this.syncArea(undefined, now);
      // (G12.49) ต่อเกมได้แล้วและไม่ใช่การอัปเดต: ผู้เล่นเล่นต่อเอง
      if (this.lost && this.host.read().connected) {
        this.lost.back ??= now;
        if (now - this.lost.back > FARM_BACK_MS) this.lost = undefined;
      }
      return;
    }
    const h = this.host, cur = h.read(), live = this.live;
    const c = {...live, targets:targetsAtLevel(live.targets, cur.me?.level ?? 99)};
    const {state,me,connected,bag,ranks,serverNow,mp,maxMp} = cur;
    // (G12.15) ห้องหรือตัวเราหายจากสถานะ หรือหลุดชั่วครู่: รอได้ AUTO_BLIP_MS แล้วค่อยหยุด · ย้ายแมพจริงหยุดทันที
    if (!state || !me || !connected) {
      const blip = autoBlip(r.lostAt, false, now);
      if (blip.lostAt !== undefined) r.lostAt = blip.lostAt;
      if (blip.stop) this.lose(connected ? "ออกจากพื้นที่ล่า" : "ขาดการเชื่อมต่อ");
      return;
    }
    delete r.lostAt;
    if (state.mapId !== r.mapId) return this.stop("ออกจากพื้นที่ล่า");
    if (me.hp <= 0) {
      this.buffs.clear();
      this.fellAt = now;
      return this.stop("ตัวละครล้ม");
    }
    // (G12.37) ใกล้ประตูไม่หยุดแล้ว: ล่าต่อโดยไม่เดินเข้าวงและไม่ใช้ท่าพุ่ง
    const gate = this.nearGate(state.mapId, me), gates = this.gatesOf(state.mapId);
    if (c.leave && r.party && r.party !== h.party.partyId()) this.finish("ออกจากปาร์ตี้", now);
    if (r.following !== h.party.followingId()) this.finish("เปลี่ยนการติดตาม", now);
    // (G4.26) หน้าต่างเปิดระหว่างล่า: แถบเงินตามทุกครึ่งวินาที
    if (this.win.isOpen && now >= this.moneyAt) {
      this.moneyAt = now + 500;
      this.win.setMoney(this.coins.view(now, bag));
    }
    // (G3.18) กำลังดึงเพื่อนที่ล้มขึ้น: ยืนนิ่ง ไม่ตี ไม่เก็บของ (ดื่มยาได้) จบหรือยกเลิกแล้วล่าต่อเอง
    const busy = h.helping?.() ?? false;
    const helping = !!busy;
    if (helping !== !!r.helping) {
      r.helping = helping;
      this.stall.clear();
      delete r.siteWaitAt; delete r.stepGoal; delete r.stepAt; delete r.paused;
      r.next = now;
      this.win.setRunning(true, helping ? `AUTO พักอยู่ · ${typeof busy === "string" ? busy : "กำลังช่วยเพื่อน"}` : undefined);
    }
    if (helping) {
      const drink = huntSupplies(c, me, mp, maxMp, bag).use;
      if (drink) h.potions.autoUse(drink);
      return;
    }
    // (G12.22) ทุกเฟรม: ขอทุกชิ้นที่เท้าแตะโดยไม่หยุดเดิน แล้วเลือกที่ไปต่อทันที (ไม่รอรอบตัดสินใจ)
    const feet = h.feet() ?? me;
    if (!r.paused && !r.ending && now >= (r.lootAt ?? 0)) {
      const touched = touchedDrops(feet, me, this.dropList(cur, LOOT_ROOM_REACH));
      for (const id of touched) h.act({kind:"pickup",id},now);
      if (touched.length) {
        r.lootAt = now + LOOT_GAP_MS;
        r.next = Math.min(r.next, now);
      }
    }
    if (now < r.next) return;
    r.next = now + 140;
    // (G18.73) ห้องส่งเฉพาะมอนใกล้ตัว: ห้องใหม่ หรือห้องย้ายตัวเรา = ส่งพื้นที่ล่าอีกครั้ง · ย้ายไกลเกิน 2,500 จากจุดเริ่ม = ใช้ตำแหน่งใหม่เป็นจุดเริ่ม
    const near = state.nearMonsters === true;
    const session = h.sessionId?.();
    if (session !== this.areaSession) {
      this.areaSession = session;
      if (near) this.area.invalidate();
    }
    const jump = autoJump(r.lastAt, me, r.origin, near && !c.follow);
    r.lastAt = { x: me.x, y: me.y };
    r.origin = jump.origin;
    if (jump.moved && near) this.area.invalidate();
    const friend = c.follow ? h.party.followPos() : undefined;
    if (c.follow && !friend) this.finish("ไม่พบสมาชิกที่ติดตาม", now);
    // (G12.35) กำลังเลี่ยงลานบอส: ล่ารอบจุดที่เดินออกมา จนบอสสงบ
    const anchor = (this.away.home && this.away.goal) || (friend ?? r.origin);
    this.syncArea(autoArea(c, anchor), now, near);
    if (rangedTrial(me) && !handsAllowCast(me, me.gear)) return this.stop(me.archerTrial ? "ต้องใช้ธนู" : "ต้องใช้คทา");
    const supplies = huntSupplies(c,me,mp,maxMp,bag);
    if (supplies.stop) this.finish(supplies.stop, now);
    if (supplies.use) h.potions.autoUse(supplies.use);
    const ranged = rangedTrial(me);
    // (G12.15) ค่าตั้งที่ล่าไม่ได้ (เช่นไม่เหลือท่าโจมตี): หน้าต่างเปิดอยู่ = พักรอให้แก้ บอกเหตุผลในหน้าต่าง · ปิดแล้ว = หยุดพร้อมเหตุผล
    // (G12.33) กำลังจะหยุดอยู่แล้วไม่ดูซ้ำ · พักหรือหยุดก็ยังสู้ตัวที่ตีเรา (pause ใช้หลังเลือกเป้าด้านล่าง)
    const problem = r.ending ? undefined : this.problem(c, cur);
    const step = autoProblemStep(problem, this.win.isOpen || this.range.isOpen);
    if (step === "stop") this.finish(problem!, now);
    const pause = step === "pause" ? problem! : undefined;
    if (pause && r.paused !== pause) {
      r.paused = pause;
      h.cancel();
      this.win.setRunning(true, "AUTO พักอยู่ · " + pause);
    }
    if (r.paused && !pause) {
      delete r.paused;
      this.win.setRunning(true);
    }
    const only = !!r.ending || !!pause;
    const slots = h.potions.slots.entries();
    const ticked = huntingSkills(only ? defendChoice(c, gate) : c,slots,ranks);
    const skills = byGate(gates, me, GATE_KEEP.dash) ? gateSkills(ticked, c.basic) : ticked;
    // (G12.10) มานาไม่พอไม่หยุด: ready ด้านล่างตัดสกิลที่จ่ายมานาไม่ได้ huntOrder จึงตีธรรมดาแทน หรือรอถ้าปิดตีธรรมดา
    const mobs: MonsterView[] = [];
    // (G3.12) หุ่นวัดดาเมจในเมืองไม่ใช่เป้าของ AUTO
    const arm = rangedTrial(me) ? THREAT_REACH : me.assassinTrial ? KNIFE_HOLD.auto : 132;
    state.monsters.forEach((m) => { if (m.mode !== "dead" && m.hp > 0 && !isTownDummy(m) && !behindGate(gates, me, m, arm)) mobs.push(m); });
    // (G12.36) เรียงตามท่าที่ไม่ได้ใช้นานสุด และเก็บมานาให้ท่าที่ถึงคิว (skill-turns.ts)
    this.turnsOwner();
    const buffIds = autoBuffs(c,slots,ranks), holds = purseHolds([...skills,...buffIds],h.purse?.(),{turns:this.turns,now,basic:c.basic});
    const turnScene = {turns:this.turns,now,mp,maxMp,basic:c.basic,cost:(id:string)=>skillMpOf(id,ranks),
      cooled:(id:string)=>ranged ? h.rangedSkillReady(id) || h.offCooldown(id) : !holds.has(id) && h.available(skillMoveOf(id))};
    // (G12.48) Soul Binder: ท่าไม่มีในตารางท่าดาบ ความพร้อม (คูลดาวน์ วิญญาณ) มาจากห้อง ระยะของแต่ละท่าต่างกัน
    let ready = skillsInTurn(skills, turnScene).flatMap(id => {
      // Archer และ Mage: ความพร้อมตัดสินที่ฉาก (ระยะตัดสินใน huntOrder ด้วยระยะยิงเดียวกับตีธรรมดา)
      if (ranged) return h.rangedSkillReady(id) ? [{id,reach:Number.POSITIVE_INFINITY}] : [];
      if (isSoulSkill(id)) return h.available(id) ? [{id,reach:soulReach(id)}] : [];
      // (G2.12) สกิล Novice: ฟันฉับ/โล่ผลัก ส่งและเล่นเป็นท่าเดิม มานาตามตาราง Novice
      const moveId = skillMoveOf(id);
      const move = moveForClass(getMove(moveId), !!me.novice);
      return move && h.available(moveId) && mp !== undefined && mp >= skillMpOf(id, ranks) ? [{id:moveId,reach:skillReach(move)}] : [];
    });
    for (const [key,until] of this.avoid) if (until <= now) this.avoid.delete(key);
    // (G12.16) ตัวที่ข้ามไว้ตายหรือหายไป (คนอื่นฆ่า แล้วเกิดใหม่รหัสเดิม): ตีได้อีก
    releaseStalled(this.stalled, this.avoid, id => mobs.some(m => m.id === id));
    // (G12.31) เควสล่าครบแล้ว: ล่าต่อ แค่บอกครั้งเดียวว่าไปส่งได้
    const quest = h.questHunt?.();
    // บทสอนไม่มีรหัสเควส: จำว่ารอบนี้ล่าให้บทสอน พ้นขั้นล่าแล้ว = E ไปต่อได้
    if (quest) { delete r.questDone; r.guided = !quest.questId; }
    else if (r.guided) { delete r.guided; r.questDone = true; }
    if (quest?.questId) r.questId = quest.questId;
    else if (r.questId) {
      const after = h.afterHunt?.(r.questId);
      if (after) {
        delete r.questId;
        r.questDone = true;
        const why = after === "submit" ? "ไปส่งเควส" : "ไปทำขั้นต่อไป";
        h.hud.notice("ล่าครบแล้ว · " + handWords("กดนำทางหรือ E ", "แตะนำทาง") + why, "good");
      }
    }
    // (G12.35) บอสนับทุกตัว รวมตัวที่ยืนในวงประตู (ไม่อยู่ใน mobs ตาม G12.37) ไม่งั้นไม่เดินหนีบอสที่ตีเรา
    const bosses: MonsterView[] = [];
    // (G12.42) บอสถูกปราบแล้ว = เริ่มนับครั้งที่ล้มใหม่
    state.monsters.forEach((m) => { if (isFieldBoss(m.typeId) && (m.mode !== "dead" && m.hp > 0 || this.bossFalls.forgive(m.typeId))) bosses.push(m); });
    this.homes.note(bosses);
    this.threats.keep(id => mobs.some(m => m.id === id) || bosses.some(m => m.id === id), now);
    // (G12.35) บอสที่ไม่ได้ติ๊กตีเรา หรือกำลังจะหยุดกลางบอส: ออกจากลานก่อน · ติ๊กบอสที่เห็นอยู่ = เลิกเลี่ยง
    // (G12.43) บอสที่เว้นอยู่ (ล้ม 2 ครั้ง) = เหมือนไม่ได้ติ๊ก และเลี่ยงลานจนเลิกเว้น · ยืนอยู่กับที่ = ไม่เดิน สวนตัวที่ตีเราอย่างเดิม
    for (const b of bosses) this.bossFalls.note(b.typeId, r.mapId, this.homes.of(b));
    const arenas = r.ending || c.hold ? [] : this.bossFalls.arenas(r.mapId, now);
    const shun = r.ending ? bosses : bosses.filter(m => !c.targets.includes(m.typeId) || (!c.hold && this.bossFalls.skips(m.typeId, now)));
    if (shun.length || arenas.length || !bosses.length) this.away.update(shun, id => this.threats.has(id, now), now, b => this.homes.of(b), arenas, me);
    else this.away.clear();
    const drops = this.dropList(cur);
    // ข้ามมอนที่ถูกตีแล้ว "เฉพาะ" ตัวที่มีผู้เล่นอื่นอยู่ใกล้ (ผู้เล่นอื่นกำลังสู้อยู่) · มอนที่เราเองตีทิ้งไว้หรือที่สกิลกวาดโดนเพิ่ม ต้องไม่ถูกทิ้งให้ยืนนิ่ง
    const others: (Point & {id:string})[] = [];
    state.players?.forEach((q) => { if (q.id !== me.id && q.hp > 0) others.push({x:q.x,y:q.y,id:q.id}); });
    // (G18.73) จุดเกิดที่คนอื่นอยู่ใกล้กว่าเรา (เท่ากันตัดสินด้วยรหัส) และกล่องใกล้ตัวของเรา (กล่องเดียวกับที่ห้องส่งมอน)
    const taken = (s:Point) => siteTaken(me, others, s);
    const size = layoutFor(r.mapId) ?? FIRST_MAP;
    const centre = nearCentre(me, size);
    const seen = (p:Point) => inBox(centre, p, NEAR_BOX.add);
    // (G6.85) ถอยครั้งก่อนถึงจุดแล้วหรือเดินนานเกิน: เลิกถอย (เวลาพักนับจากตอนเริ่มถอย)
    if (r.stepGoal && stepBackDone(r.stepGoal, r.stepAt ?? now, me, now)) { delete r.stepGoal; delete r.stepAt; }
    const sight = this.sightOf(r.mapId);
    const stepBack = ranged ? {ranged, hp:me.hp, maxHp:me.maxHp, now, until:r.stepUntil ?? 0, busy:h.castBusy?.() ?? false, goal:r.stepGoal,
      reachable:(a:Point,b:Point) => stepReachable(sight, waterBetween(r.mapId), this.gatesOf(r.mapId), a, b)} : undefined;
    const plan = (defend:boolean) => huntOrder({me,feet,anchor:defend ? me : anchor,config:defend ? defendChoice(c, gate) : c,defend,contested:m=>others.some(o=>distance(o,m) < CONTEST_RADIUS),mage:!!me.mageTrial,melee:me.assassinTrial ? KNIFE_HOLD.auto : undefined,archer:!!me.archerTrial,archerReach:shotRange(me,serverNow),mobs,drops:defend ? [] : drops,ready,focus:r.focus,sites:this.siteList().filter(s => !byGate(gates, s, GATE_KEEP.stand)),site:r.site,
      avoid:id=>this.avoid.has(id),clear:p=>lineOfSight(sight,me,p),water:waterBetween(r.mapId),seen,taken,threat:id=>this.threats.has(id,now),quest,
      skipBoss:!!r.ending,arena:m=>this.homes.of(m),spare:id=>this.bossFalls.skips(id,now),off:this.away.home || arenas.length ? p => this.away.inside(p) || throughArena(me, p, arenas) : undefined,stepBack,collecting:r.loot});
    // (G12.33) ปิดตีธรรมดาไว้และมานาไม่พอทุกท่า: ตัวที่ตีเราอยู่ตีธรรมดาใส่ ไม่ยืนรอมานาให้ตี
    const attacks = skills.filter(isHuntSkill);
    const starved = !c.basic && mp !== undefined && attacks.length > 0 && attacks.every(id => mp < skillMpOf(id, ranks));
    let order = plan(only || starved);
    if (starved && !only && order.kind === "wait") order = plan(false);
    // (G12.35) ยังอยู่ในลานบอสที่ตีเรา: เดินออกก่อนเรื่องอื่น (ฮีลด้านล่างยังทำได้) · ยืนอยู่กับที่ = ไม่เดินตามที่ตั้งไว้
    const exit = pause || c.hold ? undefined : this.away.step(me, p => stepReachable(sight, undefined, gates, p, p) && !isBlocked(sight, p.x, p.y, PLAYER.bodyRadius) && !this.nearGate(r.mapId, p), p => stepReachable(sight, waterBetween(r.mapId), gates, me, p));
    if (exit) order = {kind:"approach", id:BOSS_AWAY_ID, point:exit, gap:20};
    if (r.ending) {
      const chased = mobs.some(m => m.mode === "chase" && distance(me,m) <= THREAT_REACH);
      if (endingStep(r.ending, order.kind !== "wait", chased, now)) return this.stop(r.ending.why);
      if (!r.ending.told) {
        r.ending.told = true;
        this.win.setRunning(true, "สู้ตัวที่ตีเราให้จบก่อนหยุด · " + r.ending.why);
      }
    } else if (pause && order.kind === "wait") {
      if (r.focus) { h.act(order, now); delete r.focus; }
      return;
    }
    // (G12.36) ฮีลหรือบัฟที่ถึงเวลาแต่มานาไม่พอ: ไม่ให้ท่าโจมตีกินมานาก่อน ตีธรรมดาระหว่างรอ
    this.buffRoom();
    const buffs = buffsInTurn(buffIds.filter(id => !holds.has(id)), skills, turnScene);
    const care = {now,serverNow,me,mp,rank:(id:string)=>autoSkillRank(id,ranks),ready:(id:string)=>h.offCooldown(id) && (!isSoulSkill(id) || h.available(id)),clock:this.buffs};
    if (order.kind === "attack" && order.skill) {
      const rich = {...care,mp:Number.POSITIVE_INFINITY,foe:distance(me,order.target)};
      const heal = dueHeal(buffs, rich, c.hp)?.skill;
      if (saveForAid(heal ?? dueBuff(buffs, rich), order.skill, !!heal, turnScene)) {
        ready = [];
        order = plan(only || starved);
      }
    }
    r.loot = keepPhase(r.loot, order, r.focus);
    // (G5.128) Cleric: ฮีลตัวเองหรือเพื่อนก่อนเรื่องอื่น (เดินเก็บของ ถอย หรือไม่มีมอนก็ฮีล)
    const team: Friend[] = [];
    if (buffs.some(id => HEAL_SKILLS.has(id))) state.players?.forEach((q,sid) => {
      if (q.id !== me.id && q.hp > 0 && h.party.isMember(q.id)) team.push({id:sid,hp:q.hp,maxHp:q.maxHp,away:distance(me,q),clear:lineOfSight(sight,me,q)});
    });
    const heal = dueHeal(buffs, {...care,foe:undefined}, c.hp, team);
    if (heal && h.act({kind:"buff",...heal},now)) {
      this.buffs.asked(heal.skill, now);
      return;
    }
    if (exit) {
      if (!h.act(order, now)) this.away.fail();
      return;
    }
    // (G12.45) เพื่อนเจ็บอยู่หลังสิ่งกีดขวางหรือไกลเกินฮีล: เดินอ้อมไปจนเห็นกัน แล้วฮีลในเฟรมถัดไป
    // ตั้งให้ยืนอยู่กับที่ กำลังจบ หรือเพื่อนอยู่ในลานบอสที่เราเลี่ยงหรือในวงประตู = ไม่เดินไป
    if (!heal && !c.hold && !r.ending && !pause) {
      const far = healWalk(buffs, {...care,foe:undefined}, c.hp, team.filter(f => !this.avoid.has(HEAL_WALK_ID + f.id)));
      const at = far && state.players?.get(far.id);
      if (far && at && !this.nearGate(r.mapId, at) && !this.away.inside(at) && !throughArena(me, at, arenas)) {
        if (h.act({kind:"approach", id:HEAL_WALK_ID + far.id, point:{x:at.x,y:at.y}, gap:60}, now)) return;
        this.avoid.set(HEAL_WALK_ID + far.id, now + 3500);
      }
    }
    // (G12.22) ยังเหลือชิ้นที่เท้าแตะ (กองใหญ่กว่าหนึ่งครั้งที่ขอได้): เดินหรือยืนต่อ ขอที่เหลือในเฟรมถัด ๆ ไป
    if (order.kind === "pickup") {
      r.next = Math.max(now, r.lootAt ?? 0);
      return;
    }
    if (order.kind === "approach" && order.id === STEP_BACK_ID) {
      // เริ่มถอยครั้งใหม่: จำจุด เวลาเริ่ม และพักก่อนถอยครั้งต่อไป · ไม่แตะจุดเกิดที่จำไว้และเป้าเดิม (ถอยเสร็จยิงตัวเดิมต่อ)
      if (!r.stepGoal) { r.stepGoal = order.point; r.stepAt = now; r.stepUntil = now + STEP_BACK.pauseMs; }
      if (!h.act(order,now)) { delete r.stepGoal; delete r.stepAt; }
      return;
    }
    // (G12.23) บัฟที่ติ๊กไว้: หมดหรือใกล้หมดและกำลังสู้ = ร่ายก่อนตี · ร่ายไม่ได้ในจังหวะนี้ (ท่าเดิมยังไม่จบ) = ตีต่อ ลองใหม่รอบหน้า
    const foe = order.kind === "attack" ? order.target : order.kind === "approach" ? mobs.find(m => m.id === order.id) : undefined;
    const buff = dueBuff(buffs, {...care,foe:foe && distance(me,foe)});
    if (buff && h.act({kind:"buff",skill:buff},now)) {
      this.buffs.asked(buff, now);
      if (!instantBuff(buff)) return;
    }
    // (G18.69) จำจุดเกิดที่เลือก (ไม่เดินสลับจุด) · เห็นเป้าแล้วเลิกจำ
    if (order.kind === "approach" && order.id.startsWith("site:")) r.site = order.id;
    else if (order.kind === "wait" && order.site) r.site = order.site;
    else if (order.kind !== "wait") delete r.site;
    // (G18.73) ยืนรอที่จุดเกิดราว 5 วินาทีไม่มีอะไรให้ตี: ข้ามจุดนี้ 15 วินาที ไปจุดถัดไป
    const waiting = siteWait(order, r.siteWaitAt, now);
    if (waiting.give) {
      this.avoid.set(waiting.give, now + SITE_SKIP_MS);
      delete r.site;
      delete r.siteWaitAt;
    } else if (waiting.waitAt === undefined) delete r.siteWaitAt;
    else r.siteWaitAt = waiting.waitAt;
    if (order.kind === "attack") {
      // (G12.16) ตีไม่เข้า เช่นยิงข้ามลำธารแล้วเซิร์ฟเวอร์คืนเลือดเต็มทุกครั้ง: ข้ามตัวนี้ไปตัวถัดไป ไม่หยุดล่า ไม่ขึ้นข้อความ
      if (this.stall.attack(order.target, now, isFieldBoss(order.target.typeId))) {
        this.avoid.set(order.target.id, now + AUTO_STALL_SKIP_MS);
        this.stalled.add(order.target.id);
        delete r.focus;
        return;
      }
      r.focus = order.target.id;
      this.threats.hold(r.focus, now);
    }
    else if (r.focus && !mobs.some(m=>m.id===r.focus)) {
      // เป้าตายหรือหายไป: มอนเกิดใหม่ใช้รหัสเดิม (เช่น band-m17) ล้างค่าต่ำสุดของชีวิตก่อน ไม่งั้นตัวใหม่ถูกข้ามทั้งที่เลือดลดอยู่ (G12.16 พบ 23 ธ.ค.)
      delete r.focus;
      this.stall.clear();
    }
    const sent = h.act(order,now);
    if (!sent && order.kind === "approach") this.avoid.set(order.id,now+3500);
  }
}
