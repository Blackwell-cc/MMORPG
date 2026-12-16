// (G10.22 แชมป์ 16 ธ.ค. 2026) เควสหลัก 6 ตอน "ทางกลับของฮันเตอร์" · แหล่งความจริงเดียว = data/Quest/main-story/quests.json ของ Codex
// คัดเข้าด้วย tools/sync-main-story.mjs → main-story.generated.ts แล้วตรวจและแปลงที่นี่ (loadMainStory) · ห้ามคัดลอกตัวเลขไปไว้ที่อื่น
//
// สิ่งที่ไฟล์นี้ตัดสิน (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และไคลเอนต์ · ไม่มีสถานะ ไม่แตะเครือข่ายหรือฐานข้อมูล):
//   - ข้อมูลถูกรูปแบบไหม (validateMainStory) · ค่าที่ยังว่าง (null) เป็น "รอกำหนด" ไม่ใช่ 0
//   - ตอนไหนเปิดใช้ได้ (episodeGate) · ตอนที่ขาดค่าเจ้าของ รหัส NPC หรือพิกัด ล็อกพร้อมรายการที่ขาด
//   - สถานะของตัวละคร locked → available → active → ready → completed (storyStatus) คำนวณจากเซฟ ไม่เก็บซ้ำ
//   - ขั้นไหนเปิดให้นับ (openObjectives) ตามลำดับ after · ใครได้เครดิตล่า (storyKillCredit = ตีโดนจริงเท่านั้น)
// ตอน 1 (main-return-01) เป็นตัวเชื่อมบทสอน G10.2 (guild-journey) เท่านั้น: จบเมื่อบทสอนบันทึก reported · ไม่มีเซฟของตัวเอง ไม่ให้ของซ้ำ
//   (รางวัลส่งงานตอน 1 G10.2 จ่ายในรายการส่ง guild-journey · ที่นี่แสดงอย่างเดียว kind "external")
// ตัวเลขที่เจ้าของรับแล้ว (G10.26 · quests.json รูปแบบ 2): เป้าล่า 3/8/12 · รางวัลส่งรวม 800 Base / 400 Job / 128 เหรียญ / ยาเล็ก 12
// รายละเอียดการบันทึก: packages/server/src/persistence/schema.ts รุ่น 11 · การตัดสินคำขอ: packages/server/src/story/
import { MAIN_STORY_CUE_IDS, MAIN_STORY_RAW } from "./main-story.generated.ts";
import { ITEM } from "./items.ts";
import { FIELD_MONSTER_TYPE_IDS } from "./slime.ts";

/** คีย์ที่จองไว้ (G10.24) เรียงตามตอน */
export const MAIN_STORY_KEYS = ["main-return-01", "main-return-02", "main-return-03", "main-return-04", "main-return-05", "main-return-06"] as const;
export type MainStoryId = (typeof MAIN_STORY_KEYS)[number];
/** ตอนที่เป็นตัวเชื่อมบทสอน (ไม่มีเซฟของตัวเอง) */
export const MAIN_STORY_TUTORIAL_EPISODE: MainStoryId = "main-return-01";
/** รุ่นโครงขั้นที่โค้ดนี้เข้าใจ (formatVersion ของไฟล์) · เก็บคู่กับทุกตอนที่รับ เพื่อย้ายรุ่นเซฟเมื่อโครงขั้นเปลี่ยน */
export const MAIN_STORY_FORMAT = 2;
/** ป้ายของตอนที่ยังขาดค่า (แสดงในข้อมูลและหน้าจอ ไม่เดาค่า) */
export const PENDING_LABEL = "รอกำหนด";

export type StoryObjectiveKind = "external-tutorial-step" | "kill" | "interaction-confirm" | "inspect-confirm";
const OBJECTIVE_KINDS: readonly StoryObjectiveKind[] = ["external-tutorial-step", "kill", "interaction-confirm", "inspect-confirm"];

export interface StoryObjectiveDef {
  key: string;
  kind: StoryObjectiveKind;
  text: string | null;
  /** kill = รหัสชนิดมอน · interaction/inspect = คีย์ใน points · external = null */
  target: string | null;
  /** ขั้นที่ต้องครบก่อน (คีย์ในตอนเดียวกัน) */
  after: readonly string[];
  /** จำนวนที่ต้องทำ · null = รอกำหนด (goalParameter ยังว่าง) */
  goal: number | null;
  goalParameter: string | null;
  /** ขั้นของบทสอน G10.2 (เฉพาะตอน 1) */
  sourceStep: string | null;
}

export interface StoryGrant {
  coins: number;
  /** Base EXP (reward.experience) */
  baseExp: number;
  /** Job EXP (reward.jobExperience) · ไม่คูณจาก Base ซ้ำ */
  jobExp: number;
  items: readonly { itemTypeId: string; qty: number }[];
}

export type StoryReward =
  /** ระบบอื่นจ่าย (ตอน 1 = G10.2 ในรายการส่ง guild-journey) · ตัวเชื่อมห้ามจ่ายซ้ำ */
  | ({ kind: "external"; authority: string } & StoryGrant)
  /** เซิร์ฟเวอร์เควสหลักจ่ายครั้งเดียวตอนส่ง ในรายการเดียวกับการจบ */
  | ({ kind: "configured"; authority: string } & StoryGrant)
  /** ยังไม่กำหนด (ทุกช่อง null) · ตอนนี้รอกำหนด ส่งไม่ได้ */
  | { kind: "unconfigured" }
  | { kind: "none" };

export interface StorySceneDef {
  key: string;
  cues: readonly string[];
  trigger: string;
  repeatable: boolean;
  objective: string | null;
  onceGroup: string | null;
}

export interface StoryQuestDef {
  id: MainStoryId;
  episode: number;
  title: string;
  recommendedLevel: readonly [number, number];
  prerequisites: readonly MainStoryId[];
  /** ref ของคนให้และคนรับส่ง (คีย์ใน entities) */
  acceptor: string;
  submitTo: string;
  objectives: readonly StoryObjectiveDef[];
  acceptCues: readonly string[];
  readyCues: readonly string[];
  completedCues: readonly string[];
  scenes: readonly StorySceneDef[];
  repeatRules: readonly { cue: string; condition: string }[];
  reward: StoryReward;
  unlock: MainStoryId | null;
  /** เรื่องที่ Codex บันทึกว่ายังขาด (รวมภาพและฉาก) · แสดงอย่างเดียว ไม่ใช้ตัดสินเปิดใช้ */
  blockers: readonly string[];
}

export interface StoryEntity {
  name: string;
  ref: string;
  npcId: string | null;
  mapId: string | null;
  interactive: boolean;
}

export interface StoryPoint {
  key: string;
  mapId: string | null;
  x: number | null;
  y: number | null;
  /** ref ของคนที่ยืนที่จุดนี้ (ถ้ามี) */
  binding: string | null;
  status: string;
}

export interface MainStory {
  formatVersion: number;
  packageId: string;
  /** Codex เปิดใช้ชุดนี้ในเกมแล้ว (source.runtimeEnabled) · false = ทุกตอนรอกำหนด */
  runtimeEnabled: boolean;
  /** ตามชื่อ ref (mina, kai, ...) */
  entities: ReadonlyMap<string, StoryEntity>;
  parameters: Readonly<Record<string, number | null>>;
  points: ReadonlyMap<string, StoryPoint>;
  quests: readonly StoryQuestDef[];
  byId: ReadonlyMap<MainStoryId, StoryQuestDef>;
  /** (G10.26) รับประกันเยลลี่ในบทสอน */
  jelly: JellyGuaranteeRule;
}

/** (G10.26 เจ้าของรับ) เยลลี่ที่ตัวละครมีสิทธิ์เก็บอย่างน้อย minQty ชิ้นในสไลม์ withinKills ตัวแรกที่ได้เครดิตหลังสมัครกิลด์ */
export interface JellyGuaranteeRule {
  monsterTypeId: string;
  itemTypeId: string;
  minQty: number;
  withinKills: number;
  /** ตัวที่ตรวจและชดเชย (= withinKills) */
  topUpAtKill: number;
}

export interface ValidateOptions {
  /** รหัสคิวที่มีจริง (ไม่ใส่ = ไม่ตรวจคิว) */
  cueIds?: readonly string[];
  /** รหัสมอนที่มีจริง (ไม่ใส่ = มอนทุ่งในเกม) */
  monsterTypeIds?: readonly string[];
  /** รหัสไอเทมที่มีจริง (ไม่ใส่ = ITEM ของเกม) */
  itemTypeIds?: readonly string[];
}

// ---------- อ่านและตรวจ ----------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isPosInt = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 1;
const strArr = (v: unknown): string[] | null => (Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]) : null);

/**
 * ตรวจ quests.json แล้วแปลงเป็นชนิดข้อมูล · คืน errors ทั้งหมดที่พบ (ว่าง = ใช้ได้)
 * ค่าที่ยังไม่กำหนด (goal null, reward unconfigured, npcId null, พิกัด null) ไม่ใช่ข้อผิดพลาด แต่ต้องเป็น null จริง ห้ามเป็น 0
 */
export function validateMainStory(raw: unknown, options: ValidateOptions = {}): { story: MainStory | null; errors: string[] } {
  const errors: string[] = [];
  const err = (where: string, what: string) => errors.push(`${where}: ${what}`);
  if (!isObj(raw)) return { story: null, errors: ["ไฟล์: ไม่ใช่วัตถุ JSON"] };
  if (raw.formatVersion !== MAIN_STORY_FORMAT) err("formatVersion", `ต้องเป็น ${MAIN_STORY_FORMAT} (ได้ ${String(raw.formatVersion)}) · โครงใหม่ต้องปรับโค้ดและแผนย้ายเซฟก่อน`);
  if (raw.packageId !== "main-return") err("packageId", `ต้องเป็น main-return`);
  const runtimeEnabled = isObj(raw.status) && raw.status.runtimeEnabled === true;

  const entities = new Map<string, StoryEntity>();
  if (!isObj(raw.entities)) err("entities", "ไม่มี");
  else
    for (const [name, e] of Object.entries(raw.entities)) {
      if (!isObj(e) || typeof e.ref !== "string" || e.ref === "") {
        err(`entities.${name}`, "ต้องมี ref");
        continue;
      }
      if (entities.has(e.ref)) err(`entities.${name}`, `ref ${e.ref} ซ้ำ`);
      const npcId = e.npcId ?? null;
      if (npcId !== null && (typeof npcId !== "string" || npcId === "")) err(`entities.${name}.npcId`, "ต้องเป็นข้อความหรือ null");
      entities.set(e.ref, {
        name,
        ref: e.ref,
        npcId: typeof npcId === "string" ? npcId : null,
        mapId: typeof e.mapId === "string" ? e.mapId : null,
        interactive: e.interactive !== false,
      });
    }

  const parameters: Record<string, number | null> = {};
  if (!isObj(raw.parameters)) err("parameters", "ไม่มี");
  else
    for (const [k, v] of Object.entries(raw.parameters)) {
      if (v === null) parameters[k] = null;
      else if (isPosInt(v)) parameters[k] = v;
      else err(`parameters.${k}`, `ต้องเป็นจำนวนเต็มตั้งแต่ 1 หรือ null (รอกำหนด) ได้ ${JSON.stringify(v)}`);
    }

  const points = new Map<string, StoryPoint>();
  if (!isObj(raw.points)) err("points", "ไม่มี");
  else
    for (const [key, p] of Object.entries(raw.points)) {
      if (!isObj(p)) {
        err(`points.${key}`, "ไม่ใช่วัตถุ");
        continue;
      }
      const coord = (c: "x" | "y") => (p[c] === null || p[c] === undefined ? null : Number.isFinite(p[c]) ? (p[c] as number) : (err(`points.${key}.${c}`, "ต้องเป็นตัวเลขหรือ null"), null));
      const point: StoryPoint = {
        key,
        mapId: typeof p.mapId === "string" ? p.mapId : null,
        x: coord("x"),
        y: coord("y"),
        binding: typeof p.binding === "string" ? p.binding : null,
        status: typeof p.status === "string" ? p.status : "",
      };
      if (point.binding && !entities.has(point.binding)) err(`points.${key}.binding`, `ไม่มีคน ${point.binding}`);
      const placed = [point.mapId, point.x, point.y].filter((v) => v !== null).length;
      if (placed !== 0 && placed !== 3) err(`points.${key}`, "mapId x y ต้องมีครบหรือว่างทั้งหมด");
      points.set(key, point);
    }

  const cueSet = options.cueIds ? new Set(options.cueIds) : null;
  const monsters = new Set(options.monsterTypeIds ?? FIELD_MONSTER_TYPE_IDS);
  const items = new Set<string>(options.itemTypeIds ?? Object.values(ITEM));
  const checkCues = (where: string, v: unknown): string[] => {
    const list = strArr(v);
    if (!list) {
      err(where, "ต้องเป็นรายการรหัสคิว");
      return [];
    }
    if (cueSet) for (const c of list) if (!cueSet.has(c)) err(where, `ไม่มีคิว ${c} ใน dialogue.json`);
    return list;
  };

  const quests: StoryQuestDef[] = [];
  const rawQuests = Array.isArray(raw.quests) ? raw.quests : (err("quests", "ไม่มีรายการ"), []);
  if (rawQuests.length !== MAIN_STORY_KEYS.length) err("quests", `ต้องมี ${MAIN_STORY_KEYS.length} ตอน (ได้ ${rawQuests.length})`);
  rawQuests.forEach((q: unknown, i: number) => {
    const id = MAIN_STORY_KEYS[i];
    const at = `quests[${i}]`;
    if (!isObj(q) || !id) return err(at, "ไม่ใช่ตอนที่รู้จัก");
    if (q.id !== id) return err(at, `ต้องเป็น ${id} ตามลำดับ (ได้ ${String(q.id)})`);
    const where = id;
    if (q.episode !== i + 1) err(where, `episode ต้องเป็น ${i + 1}`);
    const prereq = strArr(q.prerequisites) ?? (err(where, "prerequisites ต้องเป็นรายการ"), []);
    const want = i === 0 ? [] : [MAIN_STORY_KEYS[i - 1]];
    if (JSON.stringify(prereq) !== JSON.stringify(want)) err(where, `prerequisites ต้องเป็น ${JSON.stringify(want)}`);
    for (const role of ["acceptor", "submitTo"] as const)
      if (typeof q[role] !== "string" || !entities.has(q[role] as string)) err(where, `${role} ต้องเป็น ref ใน entities`);

    const objectives: StoryObjectiveDef[] = [];
    const seen = new Set<string>();
    const rawObjectives = Array.isArray(q.objectives) ? q.objectives : (err(where, "ไม่มี objectives"), []);
    if (rawObjectives.length === 0) err(where, "ต้องมีอย่างน้อย 1 ขั้น");
    for (const o of rawObjectives) {
      if (!isObj(o) || typeof o.key !== "string" || o.key === "") {
        err(where, "ขั้นต้องมี key");
        continue;
      }
      const ow = `${where}.${o.key}`;
      if (seen.has(o.key)) err(ow, "key ซ้ำ");
      const kind = OBJECTIVE_KINDS.find((k) => k === o.kind);
      if (!kind) {
        err(ow, `ไม่รู้จักชนิด ${String(o.kind)}`);
        continue;
      }
      if ((kind === "external-tutorial-step") !== (id === MAIN_STORY_TUTORIAL_EPISODE)) err(ow, "ขั้นบทสอนใช้ได้เฉพาะตอน 1 และตอน 1 ใช้ได้แต่ขั้นบทสอน");
      const after = strArr(o.after ?? []) ?? (err(ow, "after ต้องเป็นรายการ"), []);
      // after ชี้ได้เฉพาะขั้นที่อยู่ก่อนหน้า (ไม่มีวงวน)
      for (const a of after) if (!seen.has(a)) err(ow, `after ${a} ต้องเป็นขั้นที่อยู่ก่อนหน้าในตอนเดียวกัน`);
      let goal: number | null = null;
      const goalParameter = typeof o.goalParameter === "string" ? o.goalParameter : null;
      if (kind === "external-tutorial-step") {
        if (typeof o.sourceStep !== "string" || o.sourceStep === "") err(ow, "ต้องมี sourceStep");
      } else if (o.goal === null || o.goal === undefined) {
        if (!goalParameter) err(ow, "goal ว่างต้องชี้ goalParameter");
        else if (!(goalParameter in parameters)) err(ow, `ไม่มี parameters.${goalParameter}`);
        else goal = parameters[goalParameter] ?? null;
      } else if (isPosInt(o.goal)) {
        if (goalParameter) err(ow, "มี goal แล้วห้ามมี goalParameter");
        goal = o.goal;
      } else err(ow, `goal ต้องเป็นจำนวนเต็มตั้งแต่ 1 หรือ null (ห้าม 0 · ค่าที่ขาดไม่ใช่ศูนย์) ได้ ${JSON.stringify(o.goal)}`);
      const target = typeof o.target === "string" ? o.target : null;
      if (kind === "kill" && (!target || !monsters.has(target))) err(ow, `target ต้องเป็นมอนที่มีในเกม (ได้ ${String(o.target)})`);
      if ((kind === "interaction-confirm" || kind === "inspect-confirm") && (!target || !points.has(target))) err(ow, `target ต้องเป็นคีย์ใน points (ได้ ${String(o.target)})`);
      if (kind === "interaction-confirm" && target && !points.get(target)?.binding) err(ow, "จุดคุยต้องผูกคน (binding)");
      if (kind !== "external-tutorial-step" && o.credit !== "server-confirmed-after-accept") err(ow, "credit ต้องเป็น server-confirmed-after-accept");
      seen.add(o.key);
      objectives.push({
        key: o.key,
        kind,
        text: typeof o.text === "string" ? o.text : null,
        target,
        after,
        goal,
        goalParameter,
        sourceStep: typeof o.sourceStep === "string" ? o.sourceStep : null,
      });
    }

    const reward = parseReward(q.reward, where, err, id === MAIN_STORY_TUTORIAL_EPISODE, items);
    const effect = isObj(q.completionEffect) ? q.completionEffect : (err(where, "ไม่มี completionEffect"), {} as Obj);
    const wantUnlock = MAIN_STORY_KEYS[i + 1] ?? null;
    if ((effect.unlock ?? null) !== wantUnlock) err(where, `completionEffect.unlock ต้องเป็น ${String(wantUnlock)}`);
    if (effect.changeClass === true) err(where, "เควสหลักห้ามเปลี่ยนอาชีพ");

    const scenes: StorySceneDef[] = [];
    if (!Array.isArray(q.scenes)) err(where, "scenes ต้องเป็นรายการ");
    else
      for (const s of q.scenes) {
        if (!isObj(s) || typeof s.key !== "string") {
          err(where, "ฉากต้องมี key");
          continue;
        }
        const objective = typeof s.objective === "string" ? s.objective : null;
        if (objective && !seen.has(objective)) err(`${where}.scene.${s.key}`, `ไม่มีขั้น ${objective}`);
        scenes.push({
          key: s.key,
          cues: checkCues(`${where}.scene.${s.key}`, s.cues),
          trigger: typeof s.trigger === "string" ? s.trigger : "",
          repeatable: s.repeatable === true,
          objective,
          onceGroup: typeof s.onceGroup === "string" ? s.onceGroup : null,
        });
      }
    const repeatRules = Array.isArray(q.repeatRules)
      ? q.repeatRules.filter(isObj).map((r) => ({ cue: String(r.cue), condition: String(r.condition) }))
      : (err(where, "repeatRules ต้องเป็นรายการ"), []);
    if (cueSet) for (const r of repeatRules) if (!cueSet.has(r.cue)) err(`${where}.repeatRules`, `ไม่มีคิว ${r.cue}`);
    const level = Array.isArray(q.recommendedLevel) && q.recommendedLevel.length === 2 && q.recommendedLevel.every(isPosInt) ? (q.recommendedLevel as [number, number]) : (err(where, "recommendedLevel ต้องเป็น [ต่ำ, สูง]"), [1, 1] as [number, number]);
    if (q.recommendedLevelIsGate === true) err(where, "ช่วงเลเวลเป็นคำแนะนำ ห้ามใช้เป็นเงื่อนไขรับ");

    quests.push({
      id,
      episode: i + 1,
      title: typeof q.title === "string" ? q.title : id,
      recommendedLevel: level,
      prerequisites: i === 0 ? [] : [MAIN_STORY_KEYS[i - 1]!],
      acceptor: String(q.acceptor),
      submitTo: String(q.submitTo),
      objectives,
      acceptCues: checkCues(`${where}.acceptCues`, q.acceptCues),
      readyCues: checkCues(`${where}.readyCues`, q.readyCues),
      completedCues: checkCues(`${where}.completedCues`, q.completedCues),
      scenes,
      repeatRules,
      reward,
      unlock: wantUnlock,
      blockers: strArr(q.blockers) ?? [],
    });
  });

  const jelly = parseJelly(raw.tutorialJellyGuarantee, err, monsters, items);

  if (errors.length > 0) return { story: null, errors };
  return {
    story: {
      formatVersion: MAIN_STORY_FORMAT,
      packageId: "main-return",
      runtimeEnabled,
      entities,
      parameters,
      points,
      quests,
      byId: new Map(quests.map((q) => [q.id, q])),
      jelly,
    },
    errors,
  };
}

function parseReward(v: unknown, where: string, err: (w: string, m: string) => void, tutorial: boolean, items: ReadonlySet<string>): StoryReward {
  const at = `${where}.reward`;
  if (!isObj(v)) {
    err(where, "ไม่มี reward");
    return { kind: "unconfigured" };
  }
  if (v.kind === "unconfigured") {
    // ค่าที่หายห้ามแปลงเป็นศูนย์: ยังไม่กำหนดต้องเป็น null ทุกช่อง
    for (const k of ["coins", "experience", "jobExperience", "items"]) if (v[k] !== null && v[k] !== undefined) err(`${at}.${k}`, "ยังไม่กำหนดต้องเป็น null");
    if (tutorial) err(at, "ตอน 1 ต้องมีรางวัลที่ G10.2 จ่าย");
    return { kind: "unconfigured" };
  }
  if (v.kind === "none") return { kind: "none" };
  if (v.kind !== "configured") {
    err(at, `ไม่รู้จักชนิด ${String(v.kind)}`);
    return { kind: "unconfigured" };
  }
  // ค่าทุกช่องต้องมีจริง (ไม่มี null แทน 0)
  const whole = (x: unknown, k: string) => (Number.isSafeInteger(x) && (x as number) >= 0 ? (x as number) : (err(`${at}.${k}`, `ต้องเป็นจำนวนเต็มตั้งแต่ 0 ได้ ${JSON.stringify(x)}`), 0));
  const list = Array.isArray(v.items) ? v.items : (err(`${at}.items`, "ต้องเป็นรายการ (ไม่มีของ = [])"), []);
  const grantItems = list.map((it: unknown) => {
    const o = isObj(it) ? it : {};
    const itemTypeId = typeof o.itemTypeId === "string" ? o.itemTypeId : "";
    if (!items.has(itemTypeId)) err(`${at}.items`, `ไม่มีไอเทม ${String(o.itemTypeId)} ในเกม`);
    if (itemTypeId === ITEM.coin) err(`${at}.items`, "เหรียญใช้ช่อง coins");
    return { itemTypeId, qty: isPosInt(o.qty) ? o.qty : (err(`${at}.items`, "qty ต้องตั้งแต่ 1"), 1) };
  });
  const grant: StoryGrant = { coins: whole(v.coins, "coins"), baseExp: whole(v.experience, "experience"), jobExp: whole(v.jobExperience, "jobExperience"), items: grantItems };
  if (v.grantOnceOnSubmit !== true) err(at, "รางวัลต้องให้ครั้งเดียวตอนส่ง (grantOnceOnSubmit)");
  const authority = typeof v.authority === "string" ? v.authority : "";
  if (tutorial) {
    // ตอน 1: G10.2 จ่ายในรายการส่งบทสอน ตัวเชื่อมห้ามจ่ายเพิ่ม
    if (v.additionalGrant !== false) err(at, "ตอนที่ใช้บทสอนห้ามให้ของเพิ่ม (additionalGrant ต้องเป็น false)");
    if (!authority.startsWith("G10.2/")) err(at, "ตอน 1 ต้องจ่ายโดย G10.2");
    return { kind: "external", authority, ...grant };
  }
  if (authority !== "G10.22/quest-completion") err(at, `authority ต้องเป็น G10.22/quest-completion ได้ ${authority}`);
  return { kind: "configured", authority, ...grant };
}

function parseJelly(v: unknown, err: (w: string, m: string) => void, monsters: ReadonlySet<string>, items: ReadonlySet<string>): JellyGuaranteeRule {
  const at = "tutorialJellyGuarantee";
  const g = isObj(v) ? v : (err(at, "ไม่มี"), {} as Obj);
  if (!isObj(g.approval) || g.approval.status !== "owner-approved") err(at, "ต้องเป็นค่าที่เจ้าของรับ");
  if (g.questId !== "guild-journey") err(at, "ผูกกับบทสอน guild-journey เท่านั้น");
  if (typeof g.monsterTypeId !== "string" || !monsters.has(g.monsterTypeId)) err(at, `ไม่มีมอน ${String(g.monsterTypeId)}`);
  if (typeof g.itemTypeId !== "string" || !items.has(g.itemTypeId)) err(at, `ไม่มีไอเทม ${String(g.itemTypeId)}`);
  const pos = (k: string) => (isPosInt(g[k]) ? (g[k] as number) : (err(`${at}.${k}`, "ต้องเป็นจำนวนเต็มตั้งแต่ 1"), 1));
  const rule: JellyGuaranteeRule = {
    monsterTypeId: String(g.monsterTypeId),
    itemTypeId: String(g.itemTypeId),
    minQty: pos("minimumEligibleQty"),
    withinKills: pos("withinFirstCreditedKills"),
    topUpAtKill: pos("topUpAtKill"),
  };
  // โค้ดนี้รองรับเฉพาะกติกาที่รับแล้ว: ชดเชยตอนตัวสุดท้ายของช่วง เติมให้ถึง 1 ชิ้น นับเฉพาะเครดิตไม่ซ้ำ ของปกติก็นับ เก็บสิทธิ์ถาวร
  if (rule.topUpAtKill !== rule.withinKills) err(at, "topUpAtKill ต้องเท่ากับ withinFirstCreditedKills");
  if (rule.minQty !== 1 || g.topUp !== "only-shortfall-to-1") err(at, "รองรับเฉพาะเติมให้ถึง 1 ชิ้น");
  for (const k of ["countOnlyUniqueCreditedKills", "naturalDropCounts", "checkCurrentNaturalRollBeforeTopUp", "persistentEntitlement", "normalLootTableUnchanged"])
    if (g[k] !== true) err(`${at}.${k}`, "ต้องเป็น true (กติกาที่เจ้าของรับ)");
  return rule;
}

/** ความคืบหน้ารับประกันเยลลี่ของตัวละคร (บันทึกถาวร) · outcome null = ยังอยู่ในช่วงนับ */
export interface JellyProgress {
  kills: number;
  outcome: "natural" | "top-up" | null;
}

/**
 * ล่าสไลม์ที่ได้เครดิต 1 ตัว (หลังสมัครกิลด์ รหัสการฆ่าไม่ซ้ำ) · naturalJelly = ผลสุ่มของตัวนี้มีเยลลี่ที่ตัวละครนี้มีสิทธิ์เก็บ
 * คืน null = ปิดช่วงแล้ว (เคยได้เยลลี่หรือเคยชดเชย หรือนับครบแล้ว) ไม่นับเพิ่ม · topUp = ต้องวางเยลลี่ชดเชย 1 ชิ้นตอนนี้
 */
export function decideJellyKill(rule: JellyGuaranteeRule, state: JellyProgress, naturalJelly: boolean): { next: JellyProgress; topUp: boolean } | null {
  if (state.outcome !== null || state.kills >= rule.withinKills) return null;
  const kills = state.kills + 1;
  if (naturalJelly) return { next: { kills, outcome: "natural" }, topUp: false };
  if (kills >= rule.topUpAtKill) return { next: { kills, outcome: "top-up" }, topUp: true };
  return { next: { kills, outcome: null }, topUp: false };
}

let cached: MainStory | undefined;
/** ข้อมูลเควสหลักที่ตรวจแล้ว (โหลดครั้งเดียว) · ข้อมูลผิดรูปแบบ = error ทันที ไม่เปิดเกมด้วยข้อมูลเสีย */
export function loadMainStory(): MainStory {
  if (cached) return cached;
  const { story, errors } = validateMainStory(MAIN_STORY_RAW, { cueIds: MAIN_STORY_CUE_IDS });
  if (!story) throw new Error(`ข้อมูลเควสหลักผิดรูปแบบ ${errors.length} จุด:\n${errors.join("\n")}`);
  cached = story;
  return story;
}

// ---------- ตอนไหนเปิดใช้ได้ ----------

export interface EpisodeGate {
  open: boolean;
  /** "รอกำหนด" เมื่อยังเปิดไม่ได้ */
  label: typeof PENDING_LABEL | null;
  /**
   * สิ่งที่ขาด (เรียงคงที่) · ownerDecision = ต้องให้เจ้าของเลือก
   * runtime:disabled · goal:<parameter> · reward · npc:<ref> · point:<key> · tutorial:G10.2
   */
  missing: readonly { key: string; ownerDecision: boolean }[];
}

export interface GateOptions {
  /** ระบบบทสอน G10.2 ต่อเข้ามาแล้ว (ตอน 1 และการรับตอน 2 ต้องอ่านผล reported) */
  tutorialLinked: boolean;
}

/** ตอนนี้เปิดใช้ในเกมได้หรือยัง · ไม่เดาค่า: ขาดอะไรก็ล็อกพร้อมรายการ */
export function episodeGate(story: MainStory, id: MainStoryId, options: GateOptions): EpisodeGate {
  const q = story.byId.get(id);
  if (!q) throw new Error(`ไม่มีตอน ${id}`);
  const missing: { key: string; ownerDecision: boolean }[] = [];
  const add = (key: string, ownerDecision = false) => {
    if (!missing.some((m) => m.key === key)) missing.push({ key, ownerDecision });
  };
  if (!story.runtimeEnabled) add("runtime:disabled");
  if (!options.tutorialLinked) add("tutorial:G10.2");
  const needNpc = (ref: string) => {
    if (!story.entities.get(ref)?.npcId) add(`npc:${ref}`);
  };
  if (id !== MAIN_STORY_TUTORIAL_EPISODE) {
    needNpc(q.acceptor);
    needNpc(q.submitTo);
    for (const o of q.objectives) {
      if (o.goal === null) add(`goal:${o.goalParameter}`, true);
      if (o.kind === "interaction-confirm" || o.kind === "inspect-confirm") {
        const p = story.points.get(o.target!)!;
        if (p.mapId === null) add(`point:${p.key}`);
        if (p.binding) needNpc(p.binding);
      }
    }
    if (q.reward.kind === "unconfigured") add("reward", true);
  }
  return { open: missing.length === 0, label: missing.length === 0 ? null : PENDING_LABEL, missing };
}

/** ค่าที่ต้องให้เจ้าของเลือกทั้งชุด (ไม่ซ้ำ) · ใช้รายงานและหน้าตรวจ */
export function ownerDecisionsPending(story: MainStory): string[] {
  const out = new Set<string>();
  for (const q of story.quests) for (const m of episodeGate(story, q.id, { tutorialLinked: true }).missing) if (m.ownerDecision) out.add(`${q.id} ${m.key}`);
  return [...out];
}

// ---------- สถานะของตัวละคร ----------

export type StoryStatus = "locked" | "available" | "active" | "ready" | "completed";

/** สิ่งที่เซิร์ฟเวอร์บันทึกต่อตัวละครต่อตอน (ตอน 2–6) · ตอนที่ไม่มีแถว = ยังไม่รับ */
export interface StoryQuestSave {
  questId: MainStoryId;
  status: "active" | "completed";
  /** รุ่นโครงขั้นตอนรับ (MAIN_STORY_FORMAT ตอนนั้น) */
  format: number;
  /** ยอดที่นับแล้ว และเป้าที่ล็อกไว้ตอนรับ (ข้อมูลเปลี่ยนเป้าภายหลังไม่ล้างหรือเลื่อนยอดของคนที่ค้างกลางตอน) */
  objectives: Readonly<Record<string, { progress: number; goal: number }>>;
}

export interface StoryContext {
  saves: ReadonlyMap<MainStoryId, StoryQuestSave>;
  /** บทสอน guild-journey บันทึก reported แล้ว (ตอน 1 จบ) · first-steps เดิมไม่นับ */
  tutorialReported: boolean;
}

export function isStoryQuestDone(id: MainStoryId, ctx: StoryContext): boolean {
  return id === MAIN_STORY_TUTORIAL_EPISODE ? ctx.tutorialReported : ctx.saves.get(id)?.status === "completed";
}

/** ขั้นที่ครบแล้ว */
export function objectiveDone(save: StoryQuestSave, key: string): boolean {
  const o = save.objectives[key];
  return !!o && o.progress >= o.goal;
}

/** ขั้นที่นับได้ตอนนี้: ยังไม่ครบ และขั้นใน after ครบหมดแล้ว */
export function openObjectives(def: StoryQuestDef, save: StoryQuestSave): StoryObjectiveDef[] {
  if (save.status !== "active") return [];
  return def.objectives.filter((o) => !objectiveDone(save, o.key) && o.after.every((a) => objectiveDone(save, a)));
}

export function storyStatus(story: MainStory, id: MainStoryId, ctx: StoryContext): StoryStatus {
  const def = story.byId.get(id);
  if (!def) throw new Error(`ไม่มีตอน ${id}`);
  if (id === MAIN_STORY_TUTORIAL_EPISODE) return ctx.tutorialReported ? "completed" : "available";
  const save = ctx.saves.get(id);
  if (save?.status === "completed") return "completed";
  if (save) return def.objectives.every((o) => objectiveDone(save, o.key)) ? "ready" : "active";
  return def.prerequisites.every((p) => isStoryQuestDone(p, ctx)) ? "available" : "locked";
}

// ---------- การตัดสินคำขอ (ไม่มีผลข้างเคียง · เซิร์ฟเวอร์บันทึกตามผล) ----------

export type StoryRefusal =
  | "unknown-quest"
  | "pending" // ตอนนี้ "รอกำหนด" (ขาดค่าเจ้าของ รหัส NPC พิกัด หรือยังไม่ต่อบทสอน)
  | "tutorial-episode" // ตอน 1 รับและส่งผ่านบทสอน G10.2 เท่านั้น
  | "locked" // ตอนก่อนหน้ายังไม่จบ
  | "already-active"
  | "completed"
  | "not-active"
  | "not-ready"
  | "not-open" // ขั้นนี้ยังไม่ถึงลำดับ หรือครบแล้ว
  | "wrong-target";

export type AcceptDecision = { ok: true; objectives: { key: string; goal: number }[] } | { ok: false; reason: StoryRefusal };

export function decideAccept(story: MainStory, id: string, ctx: StoryContext, gate: GateOptions): AcceptDecision {
  const def = story.byId.get(id as MainStoryId);
  if (!def) return { ok: false, reason: "unknown-quest" };
  if (def.id === MAIN_STORY_TUTORIAL_EPISODE) return { ok: false, reason: "tutorial-episode" };
  if (!episodeGate(story, def.id, gate).open) return { ok: false, reason: "pending" };
  const status = storyStatus(story, def.id, ctx);
  if (status === "locked") return { ok: false, reason: "locked" };
  if (status === "completed") return { ok: false, reason: "completed" };
  if (status !== "available") return { ok: false, reason: "already-active" };
  // gate เปิดแล้วจึงมี goal ครบทุกขั้น
  return { ok: true, objectives: def.objectives.map((o) => ({ key: o.key, goal: o.goal! })) };
}

/** ขั้นไหนได้เครดิตจากการกระทำนี้ (ล่ามอนชนิด typeId หรือยืนยันจุด pointKey) · นับเฉพาะตอนที่รับแล้วและขั้นที่ถึงลำดับ */
export function decideObjective(
  story: MainStory,
  id: string,
  save: StoryQuestSave | undefined,
  action: { kind: "kill"; typeId: string } | { kind: "confirm"; pointKey: string },
): { ok: true; objectiveKey: string } | { ok: false; reason: StoryRefusal } {
  const def = story.byId.get(id as MainStoryId);
  if (!def || def.id === MAIN_STORY_TUTORIAL_EPISODE) return { ok: false, reason: "unknown-quest" };
  if (!save) return { ok: false, reason: "not-active" };
  if (save.status === "completed") return { ok: false, reason: "completed" };
  const matches = (o: StoryObjectiveDef) =>
    action.kind === "kill" ? o.kind === "kill" && o.target === action.typeId : (o.kind === "inspect-confirm" || o.kind === "interaction-confirm") && o.target === action.pointKey;
  const open = openObjectives(def, save).find(matches);
  if (open) return { ok: true, objectiveKey: open.key };
  return { ok: false, reason: def.objectives.some(matches) ? "not-open" : "wrong-target" };
}

export function decideSubmit(story: MainStory, id: string, ctx: StoryContext): { ok: true } | { ok: false; reason: StoryRefusal } {
  const def = story.byId.get(id as MainStoryId);
  if (!def) return { ok: false, reason: "unknown-quest" };
  if (def.id === MAIN_STORY_TUTORIAL_EPISODE) return { ok: false, reason: "tutorial-episode" };
  const status = storyStatus(story, def.id, ctx);
  if (status === "completed") return { ok: false, reason: "completed" };
  if (status === "ready") return { ok: true };
  return { ok: false, reason: status === "active" ? "not-ready" : "not-active" };
}

/**
 * ใครได้เครดิตล่าของเควสหลัก: ผู้เล่นที่ตีโดนมอนตัวนี้จริง (ดาเมจมากกว่า 0 ในชีวิตนี้ของมอน) · แบบเดียวกับบทสอน (byDamage)
 * อยู่ใกล้ เป็นปาร์ตี้ หรือเก็บของได้ ไม่นับ · เรียงตามรหัสเพื่อให้ผลคงที่
 */
export function storyKillCredit(damageBy: Iterable<readonly [playerId: string, damage: number]>): string[] {
  const out: string[] = [];
  for (const [playerId, damage] of damageBy) if (damage > 0 && !out.includes(playerId)) out.push(playerId);
  return out.sort();
}
