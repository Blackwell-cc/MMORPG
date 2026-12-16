// (G10.22 แชมป์ 16 ธ.ค. 2026) บันทึกเควสหลัก 6 ตอน (ฐานข้อมูลรุ่น 11) · ชนิดข้อมูลและ SQL แยกไฟล์ ลดการชนในไฟล์ระบบบันทึกหลัก
// ทุก commit ทำในรายการเดียว (SqliteSaveBackend.#transaction) ไม่สำเร็จไม่เปลี่ยนอะไร · คำขอที่สำเร็จแล้วส่งรหัสเดิมซ้ำได้ผลเดิม
// การตัดสินว่ารับ นับ ส่งได้ไหม อยู่ที่ shared/data/main-story.ts และ server/src/story/story-service.ts · ที่นี่ตรวจซ้ำเฉพาะสิ่งที่ต้องดูฐานข้อมูล
import type { DatabaseSync, SQLInputValue, StatementSync } from "node:sqlite";
import type { JellyGuaranteeRule, JellyProgress, MainStoryId, StoryGrant, StoryQuestSave } from "@upclass/shared/data/main-story.ts";
import type { BagRules } from "./types.ts";

export interface StoryRecord {
  /** ตอน 2–6 ที่รับแล้ว เรียงตามรหัส */
  quests: StoryQuestSave[];
  /** ฉากครั้งเดียวและเรื่องที่รู้แล้ว เรียงตามชื่อ */
  flags: string[];
}

export type StoryRequestKind = "accept" | "confirm" | "submit";

/** ผลที่บันทึกไว้ของคำขอที่สำเร็จ (บริการเป็นคนกำหนดรูป) */
export interface StoryRequestRecord {
  requestId: string;
  kind: StoryRequestKind;
  questId: string;
  result: unknown;
}

export interface StoryAcceptCommit {
  playerId: string;
  requestId: string;
  questId: MainStoryId;
  /** MAIN_STORY_FORMAT ตอนรับ */
  format: number;
  /** ทุกขั้นของตอนพร้อมเป้าที่ล็อก (goal ตั้งแต่ 1) */
  objectives: readonly { key: string; goal: number }[];
  result: unknown;
}

export interface StoryProgressCommit {
  playerId: string;
  questId: MainStoryId;
  objectiveKey: string;
  /** เหตุการณ์นี้นับได้ครั้งเดียวต่อตอน (รหัสรางวัลการฆ่า หรือ confirm:<requestId>) */
  eventId: string;
  /** ยืนยันจุด: บันทึกผลของคำขอคู่กัน (ส่งซ้ำได้ผลเดิม) · ล่ามอนไม่มีคำขอ */
  request?: { requestId: string; result: unknown };
}

export interface StoryCompleteCommit {
  playerId: string;
  requestId: string;
  questId: MainStoryId;
  /**
   * รางวัลของตอน ให้ในรายการเดียวกับการจบ: เหรียญ ไอเทม Base EXP และ Job EXP (คิดเลเวลจากค่าในฐานข้อมูลตอนนั้น)
   * จด applied_rewards รหัส story:<questId> ไว้ด้วย · Job ตันแล้วไม่ได้ Job EXP เพิ่ม (applyJobExpGain)
   */
  grant?: StoryGrant;
  bagRules: (itemTypeId: string) => BagRules;
  /** สร้างผลที่บันทึกคู่คำขอ จากค่าหลังรับรางวัล (ไม่มีรางวัล = null) */
  result: (after: StoryProgressAfter | null) => unknown;
}

/** เลเวลหลังรับรางวัลส่งงาน · ห้องใช้ตั้งค่าในหน่วยความจำให้ตรงฐานข้อมูล (ไม่งั้นรางวัลล่าครั้งถัดไปจะถูกมองว่าถอยหลัง) */
export interface StoryProgressAfter {
  level: number;
  exp: number;
  leveledUp: boolean;
  jobLevel: number;
  jobExp: number;
  jobLeveledUp: boolean;
  /** EXP ที่เพิ่มจริง (ชนเพดานแล้วอาจน้อยกว่ารางวัล) */
  baseExpGained: number;
  jobExpGained: number;
}

export type StoryAcceptOutcome = { outcome: "accepted" } | { outcome: "replay"; record: StoryRequestRecord } | { outcome: "exists" };
export type StoryProgressOutcome =
  | { outcome: "advanced"; progress: number; goal: number }
  | { outcome: "replay"; record: StoryRequestRecord }
  | { outcome: "duplicate" }
  | { outcome: "not-active" }
  | { outcome: "full" };
export type StoryCompleteOutcome =
  | { outcome: "completed"; after: StoryProgressAfter | null; result: unknown }
  | { outcome: "replay"; record: StoryRequestRecord }
  | { outcome: "not-active" }
  | { outcome: "not-ready" }
  | { outcome: "bag-full" };

/**
 * (รุ่น 11) เควสหลักต่อตัวละคร · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 * - accept: สร้างตอนพร้อมทุกขั้น (ยอด 0) · มีตอนนี้แล้ว = exists ไม่ทับ
 * - progress: เพิ่มยอดขั้น 1 เฉพาะตอนที่ active ขั้นยังไม่เต็ม และ eventId ใหม่ · ไม่ข้ามลำดับเอง (บริการตรวจ after ก่อนเรียก)
 * - complete: ทุกขั้นครบ → จบ + รางวัล ในรายการเดียว · กระเป๋าเต็ม = ย้อนทั้งหมด
 */
export interface StoryLedger {
  storyOf(playerId: string): Promise<StoryRecord>;
  findStoryRequest(playerId: string, requestId: string): Promise<StoryRequestRecord | undefined>;
  commitStoryAccept(input: StoryAcceptCommit): Promise<StoryAcceptOutcome>;
  commitStoryProgress(input: StoryProgressCommit): Promise<StoryProgressOutcome>;
  commitStoryComplete(input: StoryCompleteCommit): Promise<StoryCompleteOutcome>;
  /** จดฉากครั้งเดียวหรือเรื่องที่รู้ · true = จดใหม่ · false = มีอยู่แล้ว */
  addStoryFlag(playerId: string, flag: string): Promise<boolean>;
  /**
   * (G10.26) รับประกันเยลลี่: ความคืบหน้า และของชดเชย dropId นี้ถูกเก็บเข้ากระเป๋าแล้วหรือยัง (pickup_requests.claimed_drop_id)
   * ไม่มีแถว = { kills: 0, outcome: null }
   */
  jellyOf(playerId: string, dropId: string): Promise<JellyProgress & { claimed: boolean }>;
  /** นับสไลม์ที่ได้เครดิต 1 ตัว (ตัดสินด้วย decideJellyKill ในรายการเดียว) · รหัสการฆ่าเดิม = duplicate · ปิดช่วงแล้ว = closed ไม่จดรหัส */
  commitJellyKill(input: { playerId: string; eventId: string; naturalJelly: boolean; rule: JellyGuaranteeRule }): Promise<
    { outcome: "counted"; progress: JellyProgress; topUp: boolean } | { outcome: "duplicate" } | { outcome: "closed" }
  >;
}

type Row = Record<string, unknown>;
type Query = Omit<StatementSync, "get" | "all" | "run"> & {
  get(...a: SQLInputValue[]): Row | undefined;
  all(...a: SQLInputValue[]): Row[];
  run(...a: SQLInputValue[]): { changes: number | bigint };
};

export interface StoryStatements {
  questsOf: Query;
  questOf: Query;
  objectivesOf: Query;
  flagsOf: Query;
  requestOf: Query;
  insertQuest: Query;
  insertObjective: Query;
  insertEvent: Query;
  stepObjective: Query;
  completeQuest: Query;
  insertRequest: Query;
  insertFlag: Query;
  jellyOf: Query;
  upsertJelly: Query;
  insertJellyKill: Query;
  jellyKillOf: Query;
  claimOf: Query;
}

export function prepareStoryStatements(db: DatabaseSync): StoryStatements {
  const q = (sql: string) => db.prepare(sql) as unknown as Query;
  return {
    questsOf: q("SELECT quest_id, status, format FROM story_quests WHERE player_id = ? ORDER BY quest_id"),
    questOf: q("SELECT quest_id, status, format FROM story_quests WHERE player_id = ? AND quest_id = ?"),
    objectivesOf: q("SELECT quest_id, objective_key, progress, goal FROM story_objectives WHERE player_id = ? ORDER BY quest_id, objective_key"),
    flagsOf: q("SELECT flag FROM story_flags WHERE player_id = ? ORDER BY flag"),
    requestOf: q("SELECT request_id, kind, quest_id, result_json FROM story_requests WHERE player_id = ? AND request_id = ?"),
    insertQuest: q(
      "INSERT INTO story_quests (player_id, quest_id, status, format, accepted_at, completed_at, updated_at) VALUES (?, ?, 'active', ?, ?, NULL, ?) ON CONFLICT (player_id, quest_id) DO NOTHING",
    ),
    insertObjective: q("INSERT INTO story_objectives (player_id, quest_id, objective_key, progress, goal, updated_at) VALUES (?, ?, ?, 0, ?, ?)"),
    insertEvent: q("INSERT INTO story_events (player_id, quest_id, event_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING"),
    stepObjective: q(
      "UPDATE story_objectives SET progress = progress + 1, updated_at = ? WHERE player_id = ? AND quest_id = ? AND objective_key = ? AND progress < goal",
    ),
    completeQuest: q(
      `UPDATE story_quests SET status = 'completed', completed_at = ?, updated_at = ?
       WHERE player_id = ? AND quest_id = ? AND status = 'active'
         AND NOT EXISTS (SELECT 1 FROM story_objectives o WHERE o.player_id = story_quests.player_id AND o.quest_id = story_quests.quest_id AND o.progress < o.goal)`,
    ),
    insertRequest: q("INSERT INTO story_requests (player_id, request_id, kind, quest_id, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)"),
    insertFlag: q("INSERT INTO story_flags (player_id, flag, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING"),
    jellyOf: q("SELECT kills, outcome FROM tutorial_jelly WHERE player_id = ?"),
    upsertJelly: q(
      `INSERT INTO tutorial_jelly (player_id, kills, outcome, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (player_id) DO UPDATE SET kills = excluded.kills, outcome = excluded.outcome, updated_at = excluded.updated_at`,
    ),
    insertJellyKill: q("INSERT INTO tutorial_jelly_kills (player_id, event_id, created_at) VALUES (?, ?, ?)"),
    jellyKillOf: q("SELECT 1 FROM tutorial_jelly_kills WHERE player_id = ? AND event_id = ?"),
    claimOf: q("SELECT player_id FROM pickup_requests WHERE claimed_drop_id = ?"),
  };
}

export function toStoryRecord(questRows: Row[], objectiveRows: Row[], flagRows: Row[]): StoryRecord {
  const quests = questRows.map((r): StoryQuestSave => {
    const questId = String(r.quest_id) as MainStoryId;
    const objectives: Record<string, { progress: number; goal: number }> = {};
    for (const o of objectiveRows) if (o.quest_id === questId) objectives[String(o.objective_key)] = { progress: Number(o.progress), goal: Number(o.goal) };
    return { questId, status: r.status === "completed" ? "completed" : "active", format: Number(r.format), objectives };
  });
  return { quests, flags: flagRows.map((r) => String(r.flag)) };
}

export function toStoryRequest(row: Row): StoryRequestRecord {
  return { requestId: String(row.request_id), kind: String(row.kind) as StoryRequestKind, questId: String(row.quest_id), result: JSON.parse(String(row.result_json)) };
}
