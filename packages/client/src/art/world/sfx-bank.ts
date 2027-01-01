// (G16.33 · แชมป์ดูแลเสียงทั้งหมด) เสียงจริงที่ผสมแล้ว เล่นแทนเสียงสังเคราะห์ของ Codex
// (G16.35) รอบ 4: เดิน ฟัน คริ แก้วแตก สกิล จาก Freesound CC0 · เสียงดังซ้ายขวาตามตำแหน่ง และเบาลงตามระยะ
// ไฟล์เสียง: public/audio/sfx/<id>.mp3 (mono) · สูตรผสมและที่มา: audio/melee-pack/game-mix.json, game-mix-round4.json และ audio/README.md
// ไฟล์ยังโหลดไม่เสร็จ โหลดไม่ได้ หรือเหตุการณ์ที่ยังไม่มีไฟล์ (เลเวลอัป ของตก ฯลฯ) → world.ts ใช้เสียงสังเคราะห์เดิม
// ไม่มี DOM: เทสต์ด้วย node ได้ (test/sfx-bank.test.ts)
import { youngleafKey } from "./youngleaf-look.ts";

/** ชุดไฟล์ของแต่ละเสียง: เล่นสุ่มสลับ ไม่ซ้ำไฟล์เดิมติดกัน */
export const SFX_POOLS = {
  // (G16.39) แชมป์เลือกจากหน้ารอบ 4: ฟันไม่โดน S2 · ตีโดนมอน S3 · คริ C3 · โล่มอนแตก G1
  swing: ["swing_s2"],
  hit: ["hit_s3"],
  crit: ["crit_c3"],
  sweepHit: ["sweep_hit_1", "sweep_hit_2"],
  skillCharge: ["skill_charge"],
  skillBurst: ["skill_burst"],
  guardBreak: ["break_g1"],
  hurt: ["hurt_1", "hurt_2", "hurt_3"],
  roar: ["roar_1"],
  roarShort: ["roar_short"],
  land: ["land_1", "land_2", "land_3"],
  deathSquish: ["death_squish_1", "death_squish_2"],
  deathSoft: ["death_soft_1"],
  deathCrunch: ["death_crunch_1", "death_crunch_2"],
  deathHeavy: ["death_heavy_1", "death_heavy_2"],
  step: ["step_g1", "step_g2", "step_g3", "step_g4", "step_g5", "step_g6"],
  coin: ["coin_1"],
  // (G16.40) แชมป์เลือกจากหน้ารอบ 7: Dash d7 · ซื้อขาย m1 · ดื่มยา p1 · ภารกิจ q1 · ทำไม่ได้ x3 · วาร์ป t3
  // (G16.41) เก็บไอเท็มกลับเป็นเสียงสังเคราะห์เดิม แชมป์ว่าเหมาะกว่า i1
  dash: ["dash_d7"], money: ["coin_m1"], potion: ["potion_p1"],
  quest: ["quest_q1"], deny: ["deny_x3"], warp: ["warp_t3"],
  // (G16.43) แชมป์เลือกจากหน้ารอบ 8: เปิดหน้าคุย k2 · รับภารกิจ a10 · กดปุ่มในหน้าคุย c1
  talk: ["talk_k2"], questAccept: ["accept_a10"], click: ["click_c1"],
  // (G16.48) แชมป์เลือกจากหน้ารอบ 9: ปุ่มทั่วไป u1 (= c1) · เปิดหน้าต่าง o4 · ปิดหน้าต่าง x2 · แท็บและช่อง t3 · สวมอุปกรณ์ e4
  uiOpen: ["open_o4"], uiClose: ["close_x2"], uiTab: ["tab_t3"], equip: ["equip_e4"],
  // (G5.87 · รอเจ้าของเลือก) สกิลมือใหม่ของตัวเอง ชุด A และ B (ไม่ใช้ไฟล์ของ Warrior) · ชุดที่เล่นจริง = NOVICE_SFX ด้านล่าง
  // สูตร ที่มา (CC0 ทุกชั้น) และตัวเลขเทียบเสียงเดิม: audio/novice-skills/g587-recipes.json
  nvSlashWindA: ["nv_slash_a_wind"], nvSlashCutA: ["nv_slash_a_cut"], nvSlashHitA: ["nv_slash_a_hit"],
  nvSlashWindB: ["nv_slash_b_wind"], nvSlashCutB: ["nv_slash_b_cut"], nvSlashHitB: ["nv_slash_b_hit"],
  nvPushBrace: ["nv_push_brace"], nvPushDrive: ["nv_push_drive"], nvPushImpactA: ["nv_push_a_impact"], nvPushImpactB: ["nv_push_b_impact"],
  nvPushExtra: ["nv_push_extra"], nvPushMiss: ["nv_push_miss"],
} as const satisfies Record<string, readonly string[]>;
export type SfxPool = keyof typeof SFX_POOLS;

/** (G5.87) ชุดเสียงสกิลมือใหม่: "now" = เสียงเดิมที่ยืม Warrior (ไม่โหลดไฟล์ใหม่) · "a" / "b" = ชุดใหม่ */
export type NoviceSfxSet = "now" | "a" | "b";
/**
 * (G5.87) ค่าเดียวที่เปลี่ยนเมื่อเจ้าของเลือก: "a" หรือ "b" · ก่อนนั้นคง "now" (เกมเหมือนเดิมทุกอย่าง)
 * ลองฟังในเกมก่อนเลือก: ?novicesfx=a หรือ ?novicesfx=b (?novicesfx=now = เดิม) · พักหายใจลึกยังเป็นเสียงดื่มยา (ยังไม่มีไฟล์อัดเสียงหายใจ)
 */
export const NOVICE_SFX_CHOICE: NoviceSfxSet = "now";

/** ชุดที่ใช้: ?novicesfx= ก่อน (ลองฟัง) แล้วจึงค่าที่เลือกไว้ */
export function noviceSfxSet(search = "", chosen: NoviceSfxSet = NOVICE_SFX_CHOICE): NoviceSfxSet {
  const q = new URLSearchParams(search).get("novicesfx");
  return q === "now" || q === "a" || q === "b" ? q : chosen;
}
export const NOVICE_SFX: NoviceSfxSet = noviceSfxSet(typeof location !== "undefined" ? location.search : "");

/**
 * จังหวะเสียงสกิลมือใหม่ · ฟันฉับ (ท่า warrior.skill1): wind ตอนเริ่มท่า · cut ตอนดาบถึง 258ms (โดนหรือไม่ก็ดัง) · hit ต่อตัวที่โดน (ตัวเรา)
 * โล่ผลัก (ท่า warrior.bash): brace 0 · drive 206ms · impact 302ms (โดน) · extra ตัวที่ 2–3 · miss (ไม่โดน 452ms)
 */
export type NoviceBeat = "wind" | "cut" | "hit" | "brace" | "drive" | "impact" | "extra" | "miss";
export const NOVICE_SETS = {
  a: { wind: "nvSlashWindA", cut: "nvSlashCutA", hit: "nvSlashHitA", brace: "nvPushBrace", drive: "nvPushDrive", impact: "nvPushImpactA", extra: "nvPushExtra", miss: "nvPushMiss" },
  b: { wind: "nvSlashWindB", cut: "nvSlashCutB", hit: "nvSlashHitB", brace: "nvPushBrace", drive: "nvPushDrive", impact: "nvPushImpactB", extra: "nvPushExtra", miss: "nvPushMiss" },
} as const satisfies Record<Exclude<NoviceSfxSet, "now">, Record<NoviceBeat, SfxPool>>;
const NOVICE_POOLS = new Set<SfxPool>([...Object.values(NOVICE_SETS.a), ...Object.values(NOVICE_SETS.b)]);

/** ไฟล์ของชุดเสียงมือใหม่ ("now" = ไม่มี) */
export function noviceFiles(set: NoviceSfxSet): string[] {
  return set === "now" ? [] : [...new Set(Object.values(NOVICE_SETS[set]).flatMap((p) => SFX_POOLS[p]))];
}

/** ทุกไฟล์ใน public/audio/sfx (รวมชุดมือใหม่ที่ไม่ได้ใช้) */
export const SFX_FILES_ALL: readonly string[] = [...new Set(Object.values(SFX_POOLS).flat())];
/** ทุกไฟล์ที่เกมโหลด (ไม่ซ้ำ) · (G5.87) ชุดมือใหม่โหลดเฉพาะชุดที่ใช้ ในรอบเดียวกับเสียงอื่น ("now" = 43 ไฟล์เท่าเดิม) */
export const SFX_FILES: readonly string[] = [
  ...new Set([
    ...(Object.keys(SFX_POOLS) as SfxPool[]).filter((p) => !NOVICE_POOLS.has(p)).flatMap((p) => SFX_POOLS[p]),
    ...noviceFiles(NOVICE_SFX),
  ]),
];

/** เสียงเล่นพร้อมกันได้กี่ตัวต่อชุด เกินแล้วค่อย ๆ ตัดตัวที่เก่าสุด (ฝูงมอนไม่กลายเป็นเสียงอื้อ) */
const MAX_VOICES: Partial<Record<SfxPool, number>> = {
  step: 2,
  roar: 2,
  roarShort: 2,
  skillCharge: 2,
  skillBurst: 2,
  guardBreak: 2,
  dash: 1,
  money: 2,
  quest: 1,
  deny: 1,
  warp: 1,
  talk: 1,
  questAccept: 1,
  click: 2,
  uiOpen: 1,
  uiClose: 1,
  uiTab: 2,
  equip: 1,
  // (G5.87) มือใหม่หลายคนในจอ: เสียงเงื้อ ฟัน ตั้งโล่ ดัน ไม่ซ้อนเกินสอง
  nvSlashWindA: 2, nvSlashWindB: 2, nvSlashCutA: 2, nvSlashCutB: 2, nvPushBrace: 2, nvPushDrive: 2, nvPushMiss: 2,
};
const DEFAULT_VOICES = 3;

/**
 * ลดทุกเสียงจริงลง ~9 dB (วัดในเบราว์เซอร์ 16 ธ.ค. ด้วย OfflineAudioContext: ไฟล์ดังกว่าเสียงสังเคราะห์ของ Codex 14–16 dB)
 * หลังลดแล้วเสียงโดนยังหนักกว่าเดิม ~6 dB และเข้ากับเสียงสังเคราะห์ที่ยังเหลือ (เลเวลอัป ของตก สกิล G5.19) · ปรับตามที่แชมป์ฟัง
 */
export const SFX_TRIM = 0.35;

/** เนื้อมอนแต่ละชนิด: เลือกเสียงโดน เสียงตาย และเสียงร้อง (voice = ระดับเสียงคำราม · ไม่มี = มอนไม่ร้อง) */
export type MonsterBody = "soft" | "flesh" | "shell" | "big";
interface MonsterSound {
  body: MonsterBody;
  death: SfxPool;
  voice?: number;
}
export const MONSTER_SOUND: Readonly<Record<string, MonsterSound>> = {
  "leaf-slime": { body: "soft", death: "deathSquish" },
  puffcap: { body: "soft", death: "deathSquish" },
  "sprout-bun": { body: "flesh", death: "deathSoft" },
  "pebble-crab": { body: "shell", death: "deathCrunch" },
  "acorn-beetle": { body: "big", death: "deathCrunch", voice: 0.72 },
  "rookie-goblin": { body: "big", death: "deathHeavy", voice: 1 },
};

/** รหัสเสียงของมอนจากรหัสชนิดในเกม (สไลม์และชนิดที่ยังไม่รู้จัก = สไลม์) */
export function monsterTag(typeId: string): string {
  return youngleafKey(typeId) ?? "leaf-slime";
}

export interface SfxChoice {
  pool: SfxPool;
  /** ความดัง (คูณกับระดับกลุ่มของหน้าตั้งค่าเสียง) */
  gain: number;
  /** ความเร็วเล่น 1 = เดิม · ต่ำกว่า 1 = ต่ำและหนักขึ้น */
  pitch: number;
  /** สุ่มขยับสูงต่ำ ± สัดส่วนนี้ทุกครั้ง ไม่ให้ซ้ำจนน่าเบื่อ */
  jitter: number;
  /** ชุดที่ต้องเฟดหยุดก่อนเล่น (ตีโดน: หยุดเสียงฟันลม ให้ได้ยินเสียงโดนแทน) */
  cut?: readonly SfxPool[];
}

const pick = (pool: SfxPool, gain: number, pitch = 1, jitter = 0.04): SfxChoice => ({ pool, gain, pitch, jitter });
/** (G16.39) แชมป์: ฟันไม่โดน = เสียงฟันลม S2 เต็ม ๆ · ตีโดน = ตัดฟันลม แล้วเป็น S3 (หรือ C3 ตอนคริ) */
const CUT_SWING: readonly SfxPool[] = ["swing"];

/**
 * เสียงจริงของเหตุการณ์ (ชื่อเดียวกับ cue() ใน world.ts) · tag = รหัสเสียงมอน หรือ "coin" ตอนเก็บเงิน
 * undefined = ยังไม่มีไฟล์ ใช้เสียงสังเคราะห์เดิม
 */
// Reuse the approved combat bank, including its mixer, spatial gain and mute control.
function damagePool(move: string): SfxChoice | undefined {
  if (/^(?:frostII\.(?:ice|shard|fang)|mage541\.ice)/i.test(move)) return pick("guardBreak", .68, 1.2);
  if (/^(?:stoneII\.(?:earth|break)|mage541\.earth)/i.test(move)) return pick("land", .95, .85);
  if (/^(?:stoneII\.|mage541\.lightning)/i.test(move)) return pick("sweepHit", .9, 1.28);
  if (/^(?:frostII\.|mage541\.fire)/i.test(move)) return pick("skillBurst", .78, 1.14);
  if (/^(?:archer|assassin|cleric|warrior)\./.test(move) && !/\.basic/.test(move))
    return pick("sweepHit", .94, move.startsWith("assassin.") ? 1.18 : 1);
  return undefined;
}

export function sfxFor(kind: string, index: number, critical: boolean, tag = ""): SfxChoice | undefined {
  const mon = Object.hasOwn(MONSTER_SOUND, tag) ? MONSTER_SOUND[tag] : undefined;
  switch (kind) {
    case "basic":
      // ทุกจังหวะคอมโบเสียงเดียวกัน ไม่สุ่มสูงต่ำ
      return pick("swing", 0.85, 1, 0);
    case "basicHit":
      if (!critical && tag) {
        const effect = damagePool(tag);
        if (effect) return effect;
      }
      return { ...(critical ? pick("crit", 1, 1, 0) : pick("hit", 1, 1, 0)), cut: CUT_SWING };
    case "critical":
      return { ...pick("crit", 1, 1, 0), cut: CUT_SWING };
    case "sweep":
      // ตอนดาบถึง (258ms): บูม พื้นแตกร้าว ไฟปะทุ ตรงกับคลื่นและรอยร้าวของท่า
      return pick("skillBurst", 1, 1, 0.02);
    case "sweepHit":
      return damagePool(tag) ?? pick("sweepHit", 1);
    case "charge":
      // ตอนเริ่มท่า: ไฟก่อตัวเบา ๆ ช่วงเงื้อ แล้วลมดาบหนักดังสุดราว 235ms (ฟาด 197–258ms)
      return pick("skillCharge", 1, 1, 0);
    case "guardBreak":
      // แชมป์เลือก G1 แก้วแตก · ดังกว่าเสียงโดนที่เล่นพร้อมกัน (แชมป์เคยบอกว่า BREAK เบาไป)
      return pick("guardBreak", 1.5, 1, 0.02);
    case "warriorHurt":
      return pick("hurt", 0.9);
    case "roar":
      return mon?.voice ? pick("roar", 0.7, mon.voice, 0.03) : undefined;
    case "slamWind":
      return mon?.voice ? pick("roarShort", 0.6, mon.voice, 0.03) : undefined;
    case "slamLand":
      return pick("land", 0.8, mon && mon.body !== "big" ? 1.15 : 0.95);
    case "death":
      return pick(mon?.death ?? "deathSquish", 0.85);
    case "step":
      return pick("step", 1, 1, 0.05);
    case "collect":
      // (G16.41) ไอเท็มอื่น = เสียงสังเคราะห์เดิม (แชมป์เลือก)
      return tag === "coin" ? pick("coin", 0.8, 1, 0.02) : undefined;
    case "dash":
      return pick("dash", 0.9, 1, 0.03);
    case "buy":
    case "sell":
      return pick("money", 0.9, 1, 0.02);
    case "potion":
      return pick("potion", 0.9, 1, 0.02);
    case "quest":
      return pick("quest", 0.9, 1, 0);
    case "deny":
      return pick("deny", 0.6, 1, 0);
    case "warp":
      return pick("warp", 0.8, 1, 0);
    case "talk":
      return pick("talk", 0.8, 1, 0.03);
    case "questAccept":
      return pick("questAccept", 0.9, 1, 0);
    case "click":
      return pick("click", 0.6, 1, 0.02);
    case "uiOpen":
      return pick("uiOpen", 0.7, 1, 0);
    case "uiClose":
      return pick("uiClose", 0.7, 1, 0);
    case "uiTab":
      return pick("uiTab", 0.55, 1, 0.03);
    case "equip":
      return pick("equip", 0.85, 1, 0.02);
    default:
      return undefined;
  }
}

/** (G5.87) เสียงจริงของจังหวะมือใหม่ในชุดที่ใช้ · undefined = ชุด "now" (เล่นเสียงเดิม) · ความดังเท่าที่วัดเทียบเสียงเดิมไว้ (gain 1) */
export function noviceSfx(beat: NoviceBeat, set: NoviceSfxSet = NOVICE_SFX): SfxChoice | undefined {
  if (set === "now") return undefined;
  // ตั้งโล่กับดันเป็นท่าเดิมทุกครั้ง ไม่สุ่มสูงต่ำ · ที่เหลือขยับนิดเดียว กดรัวแล้วไม่ซ้ำเป๊ะ
  return pick(NOVICE_SETS[set][beat], 1, 1, beat === "brace" || beat === "drive" ? 0 : 0.02);
}

/**
 * (G5.87) โดนหลายตัวในการร่ายครั้งเดียว (สกิลมือใหม่เท่านั้น อาชีพอื่นยังใช้กฎ 47ms เดิม): เสียงโดนไม่เกิน 3 ครั้ง ห่างกัน 24ms เบาลงทีละขั้น
 * ฟันฉับ: ตัวที่ 1 เต็ม · 2 = −4 dB · 3 = −7 dB · โล่ผลัก: ตัวที่ 1 = เสียงชน · 2 = เสียงตัวถัดไป −2 dB · 3 = −5 dB (ตามคลิปที่เจ้าของฟัง)
 */
export const NOVICE_HIT_GAP_S = 0.024;
export const NOVICE_HIT_MAX = 3;
const dbGain = (db: number): number => 10 ** (db / 20);
const NOVICE_HIT_GAIN = { slash: [1, dbGain(-4), dbGain(-7)], push: [1, dbGain(-2), dbGain(-5)] } as const;
export type NoviceSkill = keyof typeof NOVICE_HIT_GAIN;
export interface NoviceHitPlay {
  beat: NoviceBeat;
  /** หน่วงจากตอนนี้ (วินาที) */
  delayS: number;
  gain: number;
}

/** เสียงของตัวที่โดนลำดับ n (0 = ตัวแรก) · undefined = ครบ 3 แล้ว ไม่มีเสียงเพิ่ม */
export function noviceHitStep(skill: NoviceSkill, n: number): NoviceHitPlay | undefined {
  if (!Number.isInteger(n) || n < 0 || n >= NOVICE_HIT_MAX) return undefined;
  return { beat: skill === "slash" ? "hit" : n === 0 ? "impact" : "extra", delayS: n * NOVICE_HIT_GAP_S, gain: NOVICE_HIT_GAIN[skill][n]! };
}

/**
 * นับเสียงโดนของการร่ายหนึ่งครั้ง: ตัวที่ HitEvent มาช้ากว่าเฟรมแรกยังลงจังหวะ 24ms เดิม (ไม่ช้ากว่าตอนนี้)
 * open = จังหวะเสียงแรก (ชนหรือไม่โดน) · ไม่โดนแล้วมี HitEvent ตามมา = เสียงชนตอนนั้น
 */
export class NoviceHitSpread {
  private at = -1;
  private n = 0;
  constructor(readonly skill: NoviceSkill) {}

  get opened(): boolean {
    return this.at >= 0;
  }

  /** เสียงโดนที่ให้ไปแล้ว */
  get count(): number {
    return this.n;
  }

  open(now: number): void {
    if (this.at < 0) this.at = now;
  }

  next(now: number): NoviceHitPlay | undefined {
    this.open(now);
    const step = noviceHitStep(this.skill, this.n);
    if (!step) return undefined;
    this.n++;
    return { ...step, delayS: Math.max(0, this.at + step.delayS - now) };
  }
}

/** ตำแหน่งเสียง: pan -1 ซ้ายสุด ถึง 1 ขวาสุด · gain คูณความดัง (ไกลแล้วเบาลง) */
export interface SfxPlace {
  pan: number;
  gain: number;
}
/** เสียงของตัวเราเอง = กลางพอดี เต็มเสียง */
export const CENTER: SfxPlace = { pan: 0, gain: 1 };
/** ซ้ายขวาไม่เกินนี้ เสียงยังเข้าสองหูเสมอ (ไม่แยกหูจนแปลก) */
export const MAX_PAN = 0.55;
/** ใกล้กว่านี้ (หน่วยโลก) ยังดังเต็ม · ที่ขอบระยะได้ยินเหลือ FAR_GAIN */
export const NEAR = 160;
export const FAR_GAIN = 0.35;

/**
 * ตำแหน่งเสียงจากระยะห่างจากตัวเรา (dx, dy หน่วยโลก) และระยะได้ยิน
 * ซ้ายขวาตาม dx เทียบราวครึ่งจอ (range * 0.6) · ความดังลดเป็นเส้นตรงจาก NEAR ถึงขอบระยะ
 */
export function placeFor(dx: number, dy: number, range: number): SfxPlace {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || range <= NEAR) return CENTER;
  const pan = Math.max(-1, Math.min(1, dx / (range * 0.6))) * MAX_PAN;
  const t = Math.max(0, Math.min(1, (Math.hypot(dx, dy) - NEAR) / (range - NEAR)));
  return { pan: Math.round(pan * 1000) / 1000, gain: 1 - (1 - FAR_GAIN) * t };
}

type Fetcher = (url: string) => Promise<{ ok: boolean; arrayBuffer(): Promise<ArrayBuffer> }>;
interface Voice {
  src: AudioBufferSourceNode;
  gain: GainNode;
  pan?: StereoPannerNode;
}

/** (G16.51) ไฟล์เสียงที่ไม่มา (เน็ตหลุดหรือช้า) ขอซ้ำ 4 รอบ ห่างขึ้นเรื่อย ๆ แล้วเลิก · เดิมขาดจนกว่าจะรีเฟรช */
export const SFX_RETRY_MS: readonly number[] = [2000, 6000, 20_000, 60_000];
/** ไฟล์ที่ค้างนานกว่านี้นับว่าไม่มาในรอบนี้ (มาทีหลังยังใช้ได้) */
export const SFX_TIMEOUT_MS = 45_000;

function idleWait(ms: number): Promise<void> {
  return new Promise((done) => {
    const t: unknown = setTimeout(done, ms);
    // ในเทสต์ (node) ตัวจับเวลาไม่ควรรั้งไม่ให้จบ
    (t as { unref?: () => void }).unref?.();
  });
}

function within(job: Promise<void>, ms: number): Promise<void> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((_, no) => {
    t = setTimeout(() => no(new Error("timeout")), ms);
  });
  return Promise.race([job, late]).finally(() => clearTimeout(t));
}

/** คลังเสียงที่ถอดรหัสแล้ว: โหลดครั้งเดียวตั้งแต่เปิดเกม แล้วเล่นทันทีไม่ต้องรอเครือข่าย */
export class SfxBank {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly lastId = new Map<SfxPool, string>();
  private readonly voices = new Map<SfxPool, Voice[]>();
  private loading: Promise<void> | undefined;
  /** ระบบเสียงล่าสุดของหน้า (ใช้ถอดรหัสรอบที่ขอซ้ำ) */
  private audio: BaseAudioContext | undefined;
  /** ไฟล์ที่ยังไม่ได้ (ขอซ้ำสำเร็จแล้วลดลง) */
  failed = 0;
  /** นับครั้งที่เล่นต่อชุด (อ่านตอนพัฒนาผ่าน __upclassSfx) */
  readonly played: Partial<Record<SfxPool, number>> = {};

  constructor(
    private readonly base: string,
    private readonly fetcher: Fetcher = (url) => fetch(url),
    private readonly wait: (ms: number) => Promise<void> = idleWait,
    private readonly timeoutMs = SFX_TIMEOUT_MS,
  ) {}

  get loaded(): number {
    return this.buffers.size;
  }

  /**
   * โหลดและถอดรหัสทุกไฟล์ (เรียกซ้ำได้ โหลดครั้งเดียว) · ไฟล์เสียไม่ทำให้ไฟล์อื่นหยุด
   * (G16.51) คืน promise ของรอบแรก (คิวภาพนับช่องถึงแค่นั้น) · ไฟล์ที่ไม่มาขอซ้ำเบื้องหลังตาม SFX_RETRY_MS แล้วเลิก
   */
  load(audio: BaseAudioContext): Promise<void> {
    this.audio = audio;
    if (!this.loading) {
      this.loading = this.fetchAll(SFX_FILES);
      void this.loading.then(() => this.retryMissing());
    }
    return this.loading;
  }

  private async fetchAll(ids: readonly string[]): Promise<void> {
    await Promise.all(ids.map((id) => within(this.fetchOne(id), this.timeoutMs).catch(() => undefined)));
    this.failed = ids.filter((id) => !this.buffers.has(id)).length;
  }

  private async fetchOne(id: string): Promise<void> {
    const res = await this.fetcher(`${this.base}${id}.mp3`);
    if (!res.ok) throw new Error(id);
    const bytes = await res.arrayBuffer();
    this.buffers.set(id, await this.audio!.decodeAudioData(bytes));
  }

  private async retryMissing(): Promise<void> {
    for (const ms of SFX_RETRY_MS) {
      if (this.failed === 0) return;
      await this.wait(ms);
      await this.fetchAll(SFX_FILES.filter((id) => !this.buffers.has(id)));
    }
  }

  /** เลือกไฟล์ในชุดที่โหลดแล้ว ไม่ซ้ำไฟล์ล่าสุดถ้ามีให้เลือกมากกว่าหนึ่ง */
  choose(pool: SfxPool, rand: () => number = Math.random): { id: string; buffer: AudioBuffer } | undefined {
    const ready = SFX_POOLS[pool].filter((id) => this.buffers.has(id));
    if (ready.length === 0) return undefined;
    const last = this.lastId.get(pool);
    const options = ready.length > 1 ? ready.filter((id) => id !== last) : ready;
    const id = options[Math.min(options.length - 1, Math.floor(rand() * options.length))]!;
    this.lastId.set(pool, id);
    return { id, buffer: this.buffers.get(id)! };
  }

  /** เฟดหยุดทุกเสียงที่กำลังเล่นในชุดนี้ (สั้นพอไม่ให้ดังคลิก) */
  fadeOut(pool: SfxPool, now: number, tau = 0.012): void {
    const list = this.voices.get(pool);
    if (!list) return;
    for (const v of list.splice(0)) {
      v.gain.gain.setTargetAtTime(0, now, tau);
      try {
        v.src.stop(now + tau * 5);
      } catch {
        // หยุดไปแล้ว
      }
    }
  }

  /** เล่นเข้าทางเสียงของกลุ่ม (dest) · false = ยังไม่มีไฟล์ ให้ผู้เรียกใช้เสียงสังเคราะห์ · delayS = เริ่มช้ากว่าตอนนี้ (G5.87 โดนหลายตัว) */
  play(
    audio: BaseAudioContext,
    dest: AudioNode,
    choice: SfxChoice,
    rand: () => number = Math.random,
    place: SfxPlace = CENTER,
    delayS = 0,
  ): boolean {
    return this.playVoice(audio, dest, choice, rand, place, delayS) !== undefined;
  }

  /** (G5.87) play() ที่คืนโหนดความดังของเสียงนี้: สกิลเก็บไว้ตัดตอนท่าถูกยกเลิกหรือปิดเสียง (StrikeRun.mute) · undefined = ยังไม่มีไฟล์ */
  playVoice(
    audio: BaseAudioContext,
    dest: AudioNode,
    choice: SfxChoice,
    rand: () => number = Math.random,
    place: SfxPlace = CENTER,
    delayS = 0,
  ): GainNode | undefined {
    const got = this.choose(choice.pool, rand);
    if (!got) return undefined;
    const now = audio.currentTime;
    for (const pool of choice.cut ?? []) this.fadeOut(pool, now, 0.015);
    const active = this.voices.get(choice.pool) ?? [];
    const limit = MAX_VOICES[choice.pool] ?? DEFAULT_VOICES;
    while (active.length >= limit) {
      // ตัดตัวเก่าสุดแบบเฟดสั้น ไม่ให้ดังคลิก
      const old = active.shift()!;
      old.gain.gain.setTargetAtTime(0, now, 0.012);
      try {
        old.src.stop(now + 0.06);
      } catch {
        // หยุดไปแล้ว
      }
    }
    const src = audio.createBufferSource();
    src.buffer = got.buffer;
    src.playbackRate.value = choice.pitch * (1 + (rand() * 2 - 1) * choice.jitter);
    const gain = audio.createGain();
    gain.gain.value = SFX_TRIM * choice.gain * place.gain * (1 + (rand() * 2 - 1) * 0.08);
    src.connect(gain);
    // ซ้ายขวา: เฉพาะเสียงที่ไม่อยู่กลาง และเบราว์เซอร์มี StereoPanner
    const pan = place.pan !== 0 && typeof audio.createStereoPanner === "function" ? audio.createStereoPanner() : undefined;
    if (pan) {
      pan.pan.value = place.pan;
      gain.connect(pan);
      pan.connect(dest);
    } else gain.connect(dest);
    const voice: Voice = { src, gain, pan };
    active.push(voice);
    this.voices.set(choice.pool, active);
    src.onended = () => {
      const list = this.voices.get(choice.pool);
      const i = list ? list.indexOf(voice) : -1;
      if (list && i !== -1) list.splice(i, 1);
      gain.disconnect();
      pan?.disconnect();
    };
    src.start(now + Math.max(0, delayS));
    this.played[choice.pool] = (this.played[choice.pool] ?? 0) + 1;
    return gain;
  }
}

/** คลังเดียวของเกม */
export const SFX = new SfxBank(`${import.meta.env?.BASE_URL ?? "/"}audio/sfx/`);

/**
 * (G9.80) เสียงจริง (43 ไฟล์ 429 kB) โหลดหลังจอแรกเปิด ไม่แย่งเน็ตกับจอแรก
 * want() = มีบริบทเสียงแล้ว (สร้างตอนโหลดเกม หรือกดปุ่มครั้งแรก) จำไว้ ยังไม่โหลดจนกว่า allow()
 * allow() = จอแรกปิดแล้ว เริ่มโหลด · ระหว่างยังไม่มา SFX.play คืน false ทันที ผู้เรียกใช้เสียงสังเคราะห์ ไม่มีเสียงค้างเล่นทีหลัง
 */
export class SfxLoadGate {
  private audio: BaseAudioContext | undefined;
  private open = false;
  constructor(private readonly bank: Pick<SfxBank, "load">) {}

  get allowed(): boolean {
    return this.open;
  }

  want(audio: BaseAudioContext): void {
    // (G16.51) ระบบเสียงของหน้าเปลี่ยนตัวได้ (ตัวเดิมปิดหรือค้าง) ใช้ตัวล่าสุด
    this.audio = audio;
    if (this.open) void this.bank.load(this.audio);
  }

  /** (G9.80 ต่อ 5 แก้) คืน promise ของการโหลด: คิวภาพที่ปล่อยแล้วนับช่องจนเสียงครบ */
  allow(): Promise<void> | undefined {
    this.open = true;
    return this.audio ? this.bank.load(this.audio) : undefined;
  }
}
export const SFX_GATE = new SfxLoadGate(SFX);
if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassSfx: SFX });
