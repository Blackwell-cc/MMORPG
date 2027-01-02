// (G15.70 แชมป์ ทีม C 31 ธ.ค. 2026 เจ้าของสั่ง) การตั้งค่าของผู้เล่นที่เซิร์ฟเวอร์จำให้ · เปลี่ยนเครื่อง เบราว์เซอร์ หรือลิงก์แล้วยังอยู่
// *** รายชื่อค่าอยู่ที่ PLAYER_SETTINGS ท้ายไฟล์ที่เดียว ***
// เพิ่มค่าใหม่: 1) เพิ่มตัวแปลงและหนึ่งบรรทัดใน PLAYER_SETTINGS 2) ผูกกับที่เก็บในเครื่องใน client logic/player-storage.ts
//   ลืมข้อไหน client/test/settings-list.test.ts จะตก
// ตัวแปลงชุดเดียวใช้ทั้งหน้าเกมและเซิร์ฟเวอร์ · ค่าพวกนี้ไม่ตัดสินผลใด ๆ ในเกม
// ไฟล์นี้ต้องเบา (หน้าเกมโหลดก่อนตัวเกม): ไม่ import ตารางมอน แมพ หรือสกิล

type Bag = Record<string, unknown>;
const isBag = (v: unknown): v is Bag => !!v && typeof v === "object" && !Array.isArray(v);
/** อ่าน JSON ที่เก็บเป็นข้อความ · เสีย = undefined */
export function readJson(raw: string | null | undefined): unknown {
  if (!raw) return undefined;
  try { return JSON.parse(raw) as unknown; } catch { return undefined; }
}

// ---------- เสียง (G15.5) ----------

export interface SoundSettings { on: boolean; master: number; combat: number; steps: number; pickup: number }
/** ค่าเริ่มต้น (แชมป์เลือก ตามที่ handoff ให้เลือก): ฝีเท้าเบาลงเพราะดังถี่ระหว่างเดินฟาร์ม */
export const SOUND_DEFAULTS: Readonly<SoundSettings> = { on: true, master: 80, combat: 100, steps: 50, pickup: 100 };

function level(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}
/** เสีย ไม่ครบ หรือเกินช่วง = ค่าเริ่มต้นหรือบีบเข้า 0–100 ทีละช่อง */
export function cleanSound(v: unknown): SoundSettings {
  const o = isBag(v) ? v : {};
  return {
    on: typeof o.on === "boolean" ? o.on : SOUND_DEFAULTS.on,
    master: level(o.master, SOUND_DEFAULTS.master),
    combat: level(o.combat, SOUND_DEFAULTS.combat),
    steps: level(o.steps, SOUND_DEFAULTS.steps),
    pickup: level(o.pickup, SOUND_DEFAULTS.pickup),
  };
}

// ---------- สวิตช์การแสดงผล (G15.16 G15.17) ----------

export const DISPLAY_KEYS = ["playerNames", "damageNumbers", "targetName", "targetRing", "dodgeText"] as const;
export type DisplayKey = (typeof DISPLAY_KEYS)[number];
export type DisplaySettings = Record<DisplayKey, boolean>;
/** ค่าเริ่มต้นเปิดทุกอย่าง (เหมือนก่อนมีสวิตช์) */
export const DISPLAY_DEFAULTS: Readonly<DisplaySettings> = { playerNames: true, damageNumbers: true, targetName: true, targetRing: true, dodgeText: true };
export function cleanDisplay(v: unknown): DisplaySettings {
  const o = isBag(v) ? v : {}, out = { ...DISPLAY_DEFAULTS };
  for (const k of DISPLAY_KEYS) if (typeof o[k] === "boolean") out[k] = o[k];
  return out;
}

// ---------- ขนาด HUD ----------

/** (G15.16) 50–110% ทีละ 5 · เริ่มที่ 85% ตามแบบ V34 */
export const HUD_PERCENT = { default: 85, min: 50, max: 110, step: 5 } as const;
/** ไม่ใช่ตัวเลข = ค่าเริ่มต้น · เกินช่วงบีบเข้า */
export function cleanHud(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
  return Number.isFinite(n) ? Math.min(HUD_PERCENT.max, Math.max(HUD_PERCENT.min, Math.round(n))) : HUD_PERCENT.default;
}

// ---------- เงื่อนไขเลือกขายอัตโนมัติในร้าน ----------

export const SELL_CATEGORIES = ["use", "weapon", "gear", "material"] as const;
export type SellCategory = (typeof SELL_CATEGORIES)[number];
/** หมวดที่ให้เลือก และเก็บไว้ชนิดละกี่ชิ้น */
export interface SellRule { categories: SellCategory[]; keep: number }
export const SELL_KEEP_MAX = 999;
export function cleanSellRule(v: unknown): SellRule {
  const o = isBag(v) ? v : {}, picked = o.categories;
  return {
    categories: Array.isArray(picked) ? SELL_CATEGORIES.filter((c) => picked.includes(c)) : ["material"],
    keep: typeof o.keep === "number" && Number.isFinite(o.keep) ? Math.min(SELL_KEEP_MAX, Math.max(0, Math.floor(o.keep))) : 0,
  };
}

// ---------- AUTO ของตัวละคร ----------

export const AUTO_RADIUS = { min: 5, max: 30, step: 5 } as const;
/** ตัวเลือกเปิดปิดของ AUTO ทั้งหมด */
export const AUTO_FLAGS = ["basic", "fair", "roam", "back", "loot", "gear", "follow", "leave", "lootAfter", "hold"] as const;
/** รูปที่บันทึก: targets = มอนที่ติ๊ก off = มอนที่เอาติ๊กออก แยกตามแมพ · v = รุ่นของค่า */
export type AutoSave = Partial<Record<(typeof AUTO_FLAGS)[number], boolean>> & {
  v?: number; hp?: number; mp?: number; radius?: number; skills?: string[];
  targets?: Record<string, string[]>; off?: Record<string, string[]>;
};
const ID = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const SKILLS_MAX = 160, MAPS_MAX = 64, KINDS_MAX = 64;
const ids = (v: unknown[], max: number) => [...new Set(v.filter((id): id is string => typeof id === "string" && ID.test(id)))].slice(0, max);
function perMap(v: unknown): Record<string, string[]> | undefined {
  if (!isBag(v)) return undefined;
  // แมพที่แก้ล่าสุดอยู่ท้าย (saveAuto)
  const maps = Object.entries(v).filter(([map, list]) => ID.test(map) && Array.isArray(list)).slice(-MAPS_MAX);
  return Object.fromEntries(maps.map(([map, list]) => [map, ids(list as unknown[], KINDS_MAX)]));
}
const step5 = (n: unknown, min: number, max: number): n is number => typeof n === "number" && n % 5 === 0 && n >= min && n <= max;
/**
 * เก็บเฉพาะช่องที่รู้จักและค่าถูก · ช่องที่ผิดหายไปทีละช่อง (หน้าเกมใส่ค่าเริ่มต้นเอง และกรองสกิลหรือมอนที่ไม่มีแล้ว)
 * ก้อนใหญ่เกินที่เก็บได้: แมพที่จำรายชื่อที่เอาออกไว้แล้วไม่ต้องส่งรายชื่อที่ติ๊ก แล้วจึงตัดแมพที่แก้นานสุดก่อน
 */
export function cleanAuto(v: unknown): AutoSave | undefined {
  if (!isBag(v)) return undefined;
  const out: AutoSave = {};
  if (typeof v.v === "number" && Number.isInteger(v.v) && v.v >= 0 && v.v <= 999) out.v = v.v;
  for (const k of ["hp", "mp"] as const) if (step5(v[k], 0, 95)) out[k] = v[k];
  if (step5(v.radius, AUTO_RADIUS.min, AUTO_RADIUS.max)) out.radius = v.radius;
  for (const k of AUTO_FLAGS) if (typeof v[k] === "boolean") out[k] = v[k];
  if (Array.isArray(v.skills)) out.skills = ids(v.skills, SKILLS_MAX);
  const off = perMap(v.off), targets = perMap(v.targets);
  if (targets) out.targets = targets;
  if (off) out.off = off;
  if (fits(out)) return out;
  for (const map of Object.keys(off ?? {})) delete out.targets?.[map];
  while (!fits(out)) {
    const oldest = Object.keys(out.targets ?? {})[0] ?? undefined, first = Object.keys(out.off ?? {})[0];
    if (oldest !== undefined) delete out.targets![oldest];
    else if (first !== undefined) delete out.off![first];
    else return undefined;
  }
  return out;
}

// ---------- ตัวเลขแจ้งเตือนบนปุ่ม (G15.73) ----------

/** รหัสบันทึกอัปเดตล่าสุดที่อ่านแล้ว (รูปเดียวกับ UpdateNews.id) */
const newsId = (v: unknown): unknown => (typeof v === "string" && /^[a-z0-9-]{4,40}$/.test(v) ? v : undefined);
/** เวลาเซิร์ฟเวอร์ของการขายล่าสุดที่เห็นแล้ว · 0 = ยังไม่เคยขาย */
const soldAt = (v: unknown): unknown => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : undefined);

// ---------- รายชื่อค่าทั้งหมด ----------

/** หนึ่งค่าไม่เกินเท่านี้ (ไบต์ของ JSON) */
// G6.228 · Native high-level rosters add selectable monster profiles. Keep the existing recent-map retention budget.
export const SETTING_BYTES = 5120;
/** ทุกค่ารวมกันในคำขอเดียว */
export const SETTINGS_REQUEST_BYTES = 12_288;
// ทุกตัวอักษรในค่าเป็น ASCII (รหัสและตัวเลข) ความยาวข้อความจึงเท่าจำนวนไบต์
function fits(v: unknown): boolean { return JSON.stringify(v).length <= SETTING_BYTES; }

export interface SettingRule {
  /** account = ทุกตัวละครของบัญชี · character = แยกทีละตัวละคร */
  scope: "account" | "character";
  /** แปลงค่าที่อ่านมา (JSON แล้ว) ให้เป็นค่าที่รู้จัก · undefined = ใช้ไม่ได้ ไม่เก็บ */
  clean(value: unknown): unknown;
}
const known = (clean: (v: unknown) => unknown) => (v: unknown): unknown => (isBag(v) ? clean(v) : undefined);
const percent = (v: unknown): unknown => (typeof v === "number" && Number.isFinite(v) ? cleanHud(v) : undefined);

/** (G15.79) ภาษาที่ผู้เล่นเลือก */
const language = (v: unknown): "th" | "en" | undefined => v === "th" || v === "en" ? v : undefined;

export const PLAYER_SETTINGS = {
  /** (G15.79) ภาษาที่เลือกไว้ล่าสุด ใช้กับเครื่องใหม่ที่ยังไม่เคยเลือก (client logic/language.ts) */
  language: { scope: "account", clean: language },
  sound: { scope: "account", clean: known(cleanSound) },
  display: { scope: "account", clean: known(cleanDisplay) },
  /** ขนาด HUD แยกคอมกับมือถือ เพราะจอต่างกัน */
  hudPc: { scope: "account", clean: percent },
  hudTouch: { scope: "account", clean: percent },
  sellRule: { scope: "account", clean: known(cleanSellRule) },
  auto: { scope: "character", clean: cleanAuto },
  newsRead: { scope: "account", clean: newsId },
  /** (G17.75) ประกาศใหญ่กลางจอที่บัญชีนี้เห็นแล้ว: ขึ้นครั้งเดียวทุกเครื่อง */
  signSeen: { scope: "account", clean: newsId },
  soldSeen: { scope: "character", clean: soldAt },
  /** (G11.121) รอบเควสกิลด์ล่าสุดที่หัวหน้าหรือรองหัวหน้าเปิดดูแล้ว (เวลาเริ่มรอบ) */
  guildQuestSeen: { scope: "character", clean: soldAt },
} as const satisfies Record<string, SettingRule>;
export type SettingName = keyof typeof PLAYER_SETTINGS;
export const SETTING_NAMES = Object.keys(PLAYER_SETTINGS) as SettingName[];
export type SettingValues = Partial<Record<SettingName, unknown>>;

/** เก็บเฉพาะค่าที่รู้จักและรูปถูก (ใช้ทั้งสองฝั่ง) */
export function cleanSettings(raw: unknown): SettingValues {
  const out: SettingValues = {};
  if (!isBag(raw)) return out;
  for (const name of SETTING_NAMES) {
    if (!Object.hasOwn(raw, name)) continue;
    const value = PLAYER_SETTINGS[name].clean(raw[name]);
    if (value !== undefined && fits(value)) out[name] = value;
  }
  return out;
}

/** ค่าชุดหนึ่งของเจ้าของหนึ่ง (บัญชีหรือตัวละคร) */
export interface SettingsShelf {
  /** ป้ายของเจ้าของ (แฮชสั้น ไม่ใช่รหัสบัญชี) หน้าเกมใช้ดูว่าค่าในเครื่องเป็นของใคร */
  owner: string;
  /** เซิร์ฟเวอร์เคยรับค่าของเจ้าของนี้แล้ว · false = ครั้งแรก หน้าเกมส่งค่าในเครื่องขึ้นไป */
  known: boolean;
  values: SettingValues;
}
/** POST /account-api/settings {slot, job} */
export interface SettingsReply { account: SettingsShelf; character?: SettingsShelf }
/** POST /account-api/settings-save · owner กันแท็บเก่าของบัญชีอื่นเขียนทับ (คุกกี้ใช้ร่วมกันทุกแท็บ) */
export interface SettingsSave { slot: string; job?: string; account: string; character?: string; values: SettingValues }
