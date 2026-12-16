// (G10.22 แชมป์ 16 ธ.ค. 2026) เควสหลักตอน 2–6 (main-return-02..06) บนเครื่องภารกิจเดียวกับบทสอน G10.2 / ตอน 1 G10.27 · ไม่มีตารางใหม่
// กติกาข้อมูลอยู่ที่ @upclass/shared/data/main-story.ts (แหล่งเดียว quests.json รูปแบบ 3 · ล่าตามชนิด แมพ ช่วงเลเวล) · ที่นี่เพิ่มสิ่งที่ต้องดูโลกจริง: แมพ ระยะ ลำดับ
// การบันทึก (ตาราง quest_progress / quest_events เดิม แบบเดียวกับ tutorial-service.ts):
//   - แถวหลัก `main-return-0N` เป้า 2: 1 = รับแล้ว · 2 = ส่งแล้ว (commitQuestStep ให้เหรียญ ไอเทม Base/Job EXP ในรายการเดียวกับการจบ)
//   - ตัวนับขั้น `main-return-0N.<ขั้น>` เป้าตามข้อมูล (advanceQuest กันนับซ้ำด้วยรหัสเหตุการณ์ ไม่เกินเป้า)
//   - ฉากครั้งเดียว `main-return.flag.<ชื่อ>` เป้า 1
//   รหัสเหตุการณ์คงที่ (step:accept, step:submit, confirm:<จุด>, kill:<รหัสรางวัลการฆ่า>) จึงส่งซ้ำ สองหน้าต่าง หรือหลังปิดเปิดได้ผลครั้งเดียว
// ตอน 1 ไม่ทำที่นี่: จบเมื่อบทสอน guild-journey บันทึก reported (หลักชัย 3) · รางวัลตอน 1 และเยลลี่รับประกันเป็นของ G10.2/G10.27
// ยังไม่ผูกห้องหรือข้อความเครือข่าย (รอบทสอนรวม main และแจ้งทีม A ก่อน) · ห้องเรียก snapshot/accept/confirm/submit/onKill
import type { QuestRecord, WorldStore } from "@upclass/shared";
import {
  decideAccept,
  decideObjective,
  decideSubmit,
  episodeGate,
  loadMainStory,
  MAIN_STORY_TUTORIAL_EPISODE,
  openObjectives,
  storyStatus,
  type EpisodeGate,
  type MainStory,
  type MainStoryId,
  type StoryContext,
  type GameMonsterSpawn,
  type StoryGrant,
  type StoryHuntTarget,
  type StoryObjectiveKind,
  type StoryQuestSave,
  type StoryRefusal,
  type StoryStatus,
} from "@upclass/shared/data/main-story.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { TUTORIAL_MILESTONES, TUTORIAL_QUEST_ID } from "@upclass/shared/data/tutorial.ts";
import type { BagRules, TutorialLedger } from "../persistence/types.ts";

/** แถวหลักของตอน: 1 รับแล้ว 2 ส่งแล้ว */
export const STORY_MAIN_GOAL = 2;
export const storyCounterId = (questId: MainStoryId, objectiveKey: string) => `${questId}.${objectiveKey}`;
const FLAG_PREFIX = "main-return.flag.";
export const storyFlagId = (flag: string) => `${FLAG_PREFIX}${flag}`;

/** ตำแหน่งของผู้เล่นตอนส่งคำขอ (ห้องอ่านจากสถานะของตัวเอง ไม่เชื่อค่าจากไคลเอนต์) */
export interface StoryPlace {
  mapId: string;
  x: number;
  y: number;
}

export type StoryFailReason = StoryRefusal | "too-far" | "wrong-map" | "bad-request" | "bag-full";

export interface StoryLevels {
  level: number;
  exp: number;
  jobLevel: number;
  jobExp: number;
}

export type StoryResult =
  | {
      ok: true;
      kind: "accept" | "confirm" | "submit";
      questId: MainStoryId;
      objectiveKey?: string;
      progress?: number;
      goal?: number;
      /** ส่งงาน: รางวัลที่ให้ และเลเวลหลังรับ (ห้องตั้งค่าในหน่วยความจำตามนี้ ไม่งั้นรางวัลล่าครั้งถัดไปถูกมองว่าถอยหลัง) */
      reward?: StoryGrant;
      after?: StoryLevels;
    }
  | { ok: false; reason: StoryFailReason };

/** สิ่งที่ไคลเอนต์ (G10.28) ใช้แสดงหน้าคุยและเครื่องหมาย · ทุกค่ามาจากเซิร์ฟเวอร์ */
export interface StorySnapshot {
  quests: {
    id: MainStoryId;
    episode: number;
    title: string;
    status: StoryStatus;
    gate: { open: boolean; label: EpisodeGate["label"]; missing: string[] };
    /** รางวัลส่งงาน (ตอน 1 = G10.2 จ่าย) · null = รอกำหนด */
    reward: (StoryGrant & { paidBy: string }) | null;
    /** NPC ให้และรับส่ง (null = ยังไม่มีรหัส) */
    acceptorNpcId: string | null;
    submitNpcId: string | null;
    objectives: {
      key: string;
      kind: StoryObjectiveKind;
      text: string | null;
      target: string | null;
      /** ขั้นล่า: ชนิด แมพ ช่วงเลเวล (ไคลเอนต์ใช้แสดงเป้าและชี้ทาง ไม่ใช้ตัดสิน) */
      hunt: StoryHuntTarget | null;
      progress: number;
      goal: number | null;
      open: boolean;
    }[];
  }[];
  flags: string[];
}

export type StoryStore = Pick<WorldStore, "getQuests" | "advanceQuest"> & Pick<TutorialLedger, "commitQuestStep" | "tutorialProgress">;

export interface StoryServiceDeps {
  store: StoryStore;
  /** ไม่ใส่ = ข้อมูลจริงของ Codex (loadMainStory) · เทสต์ใส่ชุดที่เติมรหัสคนและพิกัด */
  story?: MainStory;
  bagRules: (itemTypeId: string) => BagRules;
  /** ตำแหน่ง NPC (ไม่ใส่ = ทะเบียน NPC ของเกม) */
  npcPlace?: (npcId: string) => StoryPlace | undefined;
  /** ระยะคุยหรือตรวจจุด (ไม่ใส่ = TALK_RANGE เดียวกับ NPC อื่น) */
  reach?: number;
  /** มอนที่มีในเกม ใช้ล็อกตอนที่ยังหาเป้าไม่ได้ (ไม่ใส่ = มอนทุ่งที่ห้องวาง) */
  monsters?: readonly GameMonsterSpawn[];
}

export interface StoryService {
  readonly story: MainStory;
  snapshot(playerId: string): Promise<StorySnapshot>;
  accept(input: { playerId: string; questId: string; at: StoryPlace }): Promise<StoryResult>;
  /** ยืนยันจุดตรวจหรือคุยตามขั้น (กดยืนยันเท่านั้น การเดินถึงหรือเปิดหน้าต่างไม่นับ) */
  confirm(input: { playerId: string; questId: string; pointKey: string; at: StoryPlace }): Promise<StoryResult>;
  submit(input: { playerId: string; questId: string; at: StoryPlace }): Promise<StoryResult>;
  /**
   * ห้องเรียกต่อผู้เล่นที่ตีโดนจริง (storyKillCredit / แถว byDamage) ในคิวบันทึกของผู้เล่นนั้น หลังบทสอนนับ
   * eventId = รหัสรางวัลการฆ่าเดิม `${roomId}:${monsterId}:${life}:${playerId}` (ส่งซ้ำไม่นับซ้ำ)
   * mapId = แมพของห้อง · level = เลเวลจากนิยามมอนฝั่งเซิร์ฟเวอร์ (m.def.level) ห้ามรับจากไคลเอนต์
   */
  onKill(input: { playerId: string; typeId: string; mapId: string; level: number; eventId: string }): Promise<{ questId: MainStoryId; objectiveKey: string; progress: number; goal: number }[]>;
  /** จดฉากครั้งเดียวของตัวละครนี้ · true = จดใหม่ */
  markFlag(playerId: string, flag: string): Promise<boolean>;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 128;

export function createStoryService(deps: StoryServiceDeps): StoryService {
  const story = deps.story ?? loadMainStory();
  const { store } = deps;
  const reach = deps.reach ?? TALK_RANGE;
  const npcPlace = deps.npcPlace ?? ((id: string) => NPC_BY_ID.get(id));
  // บทสอนอยู่ในเครื่องภารกิจเดียวกันแล้ว ตอน 1 อ่านผล reported จากแถว guild-journey
  const gateOptions = { tutorialLinked: true, ...(deps.monsters ? { monsters: deps.monsters } : {}) };

  /** อ่านแถวภารกิจครั้งเดียว แล้วแปลงเป็นสถานะเควสหลัก */
  async function context(playerId: string): Promise<{ rows: Map<string, QuestRecord>; ctx: StoryContext }> {
    const rows = new Map((await store.getQuests(playerId)).map((q) => [q.questId, q]));
    const saves = new Map<MainStoryId, StoryQuestSave>();
    for (const def of story.quests) {
      if (def.id === MAIN_STORY_TUTORIAL_EPISODE) continue;
      const main = rows.get(def.id)?.progress ?? 0;
      if (main < 1) continue;
      const objectives: Record<string, { progress: number; goal: number }> = {};
      for (const o of def.objectives) {
        const row = rows.get(storyCounterId(def.id, o.key));
        // เป้าที่บันทึกแล้วชนะค่าในข้อมูล (ข้อมูลเปลี่ยนภายหลังไม่ล้างหรือเลื่อนยอดของคนที่ค้างกลางตอน)
        objectives[o.key] = { progress: row?.progress ?? 0, goal: row?.goal ?? o.goal ?? 1 };
      }
      saves.set(def.id, { questId: def.id, status: main >= STORY_MAIN_GOAL ? "completed" : "active", objectives });
    }
    const tutorialReported = (rows.get(TUTORIAL_QUEST_ID)?.progress ?? 0) >= TUTORIAL_MILESTONES;
    return { rows, ctx: { saves, tutorialReported } };
  }

  function nearPerson(ref: string, at: StoryPlace): StoryFailReason | null {
    const npcId = story.entities.get(ref)?.npcId;
    const place = npcId ? npcPlace(npcId) : undefined;
    if (!place) return "pending";
    return nearPlace(place, at);
  }
  function nearPlace(place: StoryPlace, at: StoryPlace): StoryFailReason | null {
    if (place.mapId !== at.mapId) return "wrong-map";
    return Math.hypot(place.x - at.x, place.y - at.y) <= reach ? null : "too-far";
  }
  function validPlace(at: unknown): at is StoryPlace {
    const p = at as StoryPlace;
    return !!p && isText(p.mapId) && Number.isFinite(p.x) && Number.isFinite(p.y);
  }

  return {
    story,

    async snapshot(playerId) {
      const { rows, ctx } = await context(playerId);
      return {
        quests: story.quests.map((def) => {
          const gate = episodeGate(story, def.id, gateOptions);
          const save = ctx.saves.get(def.id);
          const open = new Set(save ? openObjectives(def, save).map((o) => o.key) : []);
          return {
            id: def.id,
            episode: def.episode,
            title: def.title,
            status: storyStatus(story, def.id, ctx),
            gate: { open: gate.open, label: gate.label, missing: gate.missing.map((m) => m.key) },
            reward:
              def.reward.kind === "configured" || def.reward.kind === "external"
                ? { coins: def.reward.coins, baseExp: def.reward.baseExp, jobExp: def.reward.jobExp, items: def.reward.items, paidBy: def.reward.authority }
                : null,
            acceptorNpcId: story.entities.get(def.acceptor)?.npcId ?? null,
            submitNpcId: story.entities.get(def.submitTo)?.npcId ?? null,
            objectives: def.objectives.map((o) => ({
              key: o.key,
              kind: o.kind,
              text: o.text,
              target: o.target,
              hunt: o.hunt,
              progress: save?.objectives[o.key]?.progress ?? 0,
              goal: save?.objectives[o.key]?.goal ?? o.goal,
              open: open.has(o.key),
            })),
          };
        }),
        flags: [...rows.values()]
          .filter((q) => q.questId.startsWith(FLAG_PREFIX) && q.progress >= 1)
          .map((q) => q.questId.slice(FLAG_PREFIX.length))
          .sort(),
      };
    },

    async accept({ playerId, questId, at }) {
      if (!isText(questId) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const { ctx } = await context(playerId);
      const decision = decideAccept(story, questId, ctx, gateOptions);
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const def = story.byId.get(questId as MainStoryId)!;
      const where = nearPerson(def.acceptor, at);
      if (where) return { ok: false, reason: where };
      const r = await store.commitQuestStep({ playerId, questId: def.id, goal: STORY_MAIN_GOAL, expectProgress: 0, eventId: "step:accept", bagRules: deps.bagRules });
      // stale = อีกหน้าต่างรับไปก่อนแล้ว
      return r === "advanced" ? { ok: true, kind: "accept", questId: def.id } : { ok: false, reason: "already-active" };
    },

    async confirm({ playerId, questId, pointKey, at }) {
      if (!isText(questId) || !isText(pointKey) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const { ctx } = await context(playerId);
      const decision = decideObjective(story, questId, ctx.saves.get(questId as MainStoryId), { kind: "confirm", pointKey });
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const point = story.points.get(pointKey)!;
      if (point.mapId === null || point.x === null || point.y === null) return { ok: false, reason: "pending" };
      const where = nearPlace({ mapId: point.mapId, x: point.x, y: point.y }, at);
      if (where) return { ok: false, reason: where };
      const def = story.byId.get(questId as MainStoryId)!;
      const goal = ctx.saves.get(def.id)!.objectives[decision.objectiveKey]!.goal;
      const r = await store.advanceQuest({ playerId, questId: storyCounterId(def.id, decision.objectiveKey), eventId: `confirm:${pointKey}`, goal });
      if (!r.changed) return { ok: false, reason: "not-open" };
      return { ok: true, kind: "confirm", questId: def.id, objectiveKey: decision.objectiveKey, progress: r.quest.progress, goal: r.quest.goal };
    },

    async submit({ playerId, questId, at }) {
      if (!isText(questId) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const { ctx } = await context(playerId);
      const decision = decideSubmit(story, questId, ctx);
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const def = story.byId.get(questId as MainStoryId)!;
      const where = nearPerson(def.submitTo, at);
      if (where) return { ok: false, reason: where };
      // รางวัลยังไม่กำหนด = ส่งไม่ได้ (ไม่ให้ 0 แทน)
      const reward = def.reward;
      if (reward.kind === "unconfigured") return { ok: false, reason: "pending" };
      const grant: StoryGrant | undefined =
        reward.kind === "configured" ? { coins: reward.coins, baseExp: reward.baseExp, jobExp: reward.jobExp, items: reward.items } : undefined;
      const r = await store.commitQuestStep({
        playerId,
        questId: def.id,
        goal: STORY_MAIN_GOAL,
        expectProgress: 1,
        eventId: "step:submit",
        ...(grant ? { grant: { coins: grant.coins, baseExp: grant.baseExp, jobExp: grant.jobExp, items: grant.items.map((it) => ({ ...it })) } } : {}),
        bagRules: deps.bagRules,
      });
      if (r === "bag-full") return { ok: false, reason: "bag-full" };
      // stale = อีกหน้าต่างส่งไปก่อนแล้ว (รางวัลครั้งเดียว)
      if (r !== "advanced") return { ok: false, reason: "completed" };
      const after = await store.tutorialProgress(playerId);
      return { ok: true, kind: "submit", questId: def.id, ...(grant ? { reward: grant } : {}), after };
    },

    async onKill({ playerId, typeId, mapId, level, eventId }) {
      if (!isText(typeId) || !isText(mapId) || !isText(eventId) || !Number.isSafeInteger(level)) return [];
      const { ctx } = await context(playerId);
      const out: { questId: MainStoryId; objectiveKey: string; progress: number; goal: number }[] = [];
      for (const [id, save] of ctx.saves) {
        if (save.status !== "active") continue;
        const decision = decideObjective(story, id, save, { kind: "kill", typeId, mapId, level });
        if (!decision.ok) continue;
        const goal = save.objectives[decision.objectiveKey]!.goal;
        const r = await store.advanceQuest({ playerId, questId: storyCounterId(id, decision.objectiveKey), eventId: `kill:${eventId}`, goal });
        if (r.changed) out.push({ questId: id, objectiveKey: decision.objectiveKey, progress: r.quest.progress, goal: r.quest.goal });
      }
      return out;
    },

    async markFlag(playerId, flag) {
      if (!isText(flag)) return false;
      return (await store.advanceQuest({ playerId, questId: storyFlagId(flag), eventId: "once", goal: 1 })).changed;
    },
  };
}
