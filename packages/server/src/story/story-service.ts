// (G10.22 แชมป์ 16 ธ.ค. 2026) บริการเควสหลัก 6 ตอน: เซิร์ฟเวอร์ตัดสินรับ นับ ยืนยัน ส่ง และบันทึกผ่าน StoryLedger (ฐานข้อมูลรุ่น 11)
// กติกาข้อมูลอยู่ที่ @upclass/shared/data/main-story.ts · ที่นี่เพิ่มสิ่งที่ต้องดูโลกจริง: แมพ ระยะถึงคนหรือจุด และคำขอซ้ำ
// ยังไม่ผูกห้องหรือข้อความเครือข่าย (รอ G10.2 รวมเข้า main) · ห้องเรียก snapshot/accept/confirm/submit/onKill ตามชื่อ
// - คำขอที่สำเร็จแล้วส่งรหัสเดิมซ้ำ (รวมหลังปิดเปิดเซิร์ฟเวอร์) = ผลเดิม ไม่นับหรือให้รางวัลซ้ำ · รหัสเดิมแต่คนละคำขอ = bad-request
// - คำขอที่ถูกปฏิเสธไม่บันทึก (แก้เหตุแล้วส่งรหัสเดิมใหม่ได้)
// - ล่ามอนนับเฉพาะตอนที่รับแล้วและขั้นที่ถึงลำดับ ไม่ยกยอดจากก่อนรับ · ห้องส่งเฉพาะผู้เล่นที่ตีโดนจริง (storyKillCredit)
// - ตอนที่ "รอกำหนด" (ขาดค่าเจ้าของ รหัส NPC พิกัด หรือยังไม่ต่อบทสอน) รับไม่ได้ · ตอนที่รับไปแล้วยังนับและส่งได้ตามเป้าที่ล็อกไว้
import {
  decideAccept,
  decideObjective,
  decideSubmit,
  episodeGate,
  loadMainStory,
  MAIN_STORY_FORMAT,
  MAIN_STORY_KEYS,
  objectiveDone,
  openObjectives,
  storyStatus,
  type EpisodeGate,
  type MainStory,
  type MainStoryId,
  type StoryContext,
  type StoryGrant,
  type StoryObjectiveKind,
  type StoryQuestSave,
  type StoryRefusal,
  type StoryStatus,
} from "@upclass/shared/data/main-story.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import type { StoryLedger, StoryProgressAfter, StoryRecord, StoryRequestKind } from "../persistence/story-ledger.ts";
import type { BagRules } from "../persistence/types.ts";

/** ตำแหน่งของผู้เล่นตอนส่งคำขอ (ห้องอ่านจากสถานะของตัวเอง ไม่เชื่อค่าจากไคลเอนต์) */
export interface StoryPlace {
  mapId: string;
  x: number;
  y: number;
}

export type StoryFailReason = StoryRefusal | "too-far" | "wrong-map" | "bad-request" | "bag-full";

export type StoryResult =
  | {
      ok: true;
      kind: StoryRequestKind;
      questId: MainStoryId;
      objectiveKey?: string;
      progress?: number;
      goal?: number;
      /** ส่งงาน: รางวัลที่ให้ และเลเวลหลังรับ (ห้องตั้งค่าในหน่วยความจำตามนี้) */
      reward?: StoryGrant;
      after?: StoryProgressAfter;
    }
  | { ok: false; reason: StoryFailReason };

/** สิ่งที่ไคลเอนต์ (ทีมหน้าจอ) ใช้แสดงหน้าคุยและเครื่องหมาย · ทุกค่ามาจากเซิร์ฟเวอร์ */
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
    objectives: { key: string; kind: StoryObjectiveKind; text: string | null; target: string | null; progress: number; goal: number | null; open: boolean }[];
  }[];
  flags: string[];
}

export interface StoryServiceDeps {
  ledger: StoryLedger;
  /** ไม่ใส่ = ข้อมูลจริงของ Codex (loadMainStory) · เทสต์ใส่ชุดที่เติมค่าแล้ว */
  story?: MainStory;
  /**
   * บทสอน G10.2 (guild-journey) บันทึก reported แล้วหรือยัง · ไม่ใส่ = ยังไม่ต่อบทสอน: ทุกตอน "รอกำหนด" (tutorial:G10.2)
   * ห้ามใช้ first-steps เดิมแทน
   */
  tutorialReported?: (playerId: string) => Promise<boolean>;
  bagRules: (itemTypeId: string) => BagRules;
  /** ตำแหน่ง NPC (ไม่ใส่ = ทะเบียน NPC ของเกม) */
  npcPlace?: (npcId: string) => StoryPlace | undefined;
  /** ระยะคุยหรือตรวจจุด (ไม่ใส่ = TALK_RANGE เดียวกับ NPC อื่น) */
  reach?: number;
}

export interface StoryService {
  readonly story: MainStory;
  snapshot(playerId: string): Promise<StorySnapshot>;
  accept(input: { playerId: string; requestId: string; questId: string; at: StoryPlace }): Promise<StoryResult>;
  /** ยืนยันจุดตรวจหรือคุยตามขั้น (กดยืนยันเท่านั้น การเดินถึงหรือเปิดหน้าต่างไม่นับ) */
  confirm(input: { playerId: string; requestId: string; questId: string; pointKey: string; at: StoryPlace }): Promise<StoryResult>;
  submit(input: { playerId: string; requestId: string; questId: string; at: StoryPlace }): Promise<StoryResult>;
  /** ห้องเรียกหลังบันทึกรางวัลการฆ่า ต่อผู้เล่นที่ได้เครดิต · eventId = รหัสรางวัลการฆ่าเดิม (ส่งซ้ำไม่นับซ้ำ) */
  onKill(input: { playerId: string; typeId: string; eventId: string }): Promise<{ questId: MainStoryId; objectiveKey: string; progress: number; goal: number }[]>;
  /** จดฉากครั้งเดียวหรือเรื่องที่รู้แล้วของตัวละครนี้ · true = จดใหม่ */
  markFlag(playerId: string, flag: string): Promise<boolean>;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 128;

export function createStoryService(deps: StoryServiceDeps): StoryService {
  const story = deps.story ?? loadMainStory();
  const reach = deps.reach ?? TALK_RANGE;
  const npcPlace = deps.npcPlace ?? ((id: string) => NPC_BY_ID.get(id));
  const gateOptions = { tutorialLinked: deps.tutorialReported !== undefined };

  async function context(playerId: string): Promise<{ record: StoryRecord; ctx: StoryContext }> {
    const record = await deps.ledger.storyOf(playerId);
    const saves = new Map<MainStoryId, StoryQuestSave>(record.quests.map((q) => [q.questId, q]));
    const tutorialReported = deps.tutorialReported ? await deps.tutorialReported(playerId) : false;
    return { record, ctx: { saves, tutorialReported } };
  }

  /** ผู้เล่นยืนอยู่ในระยะของคนตาม ref หรือไม่ */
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

  /** คำขอเดิม: คนละชนิดหรือคนละตอน = bad-request · ตรงกัน = ผลเดิม */
  async function replay(playerId: string, requestId: string, kind: StoryRequestKind, questId: string): Promise<StoryResult | undefined> {
    const prior = await deps.ledger.findStoryRequest(playerId, requestId);
    if (!prior) return undefined;
    if (prior.kind !== kind || prior.questId !== questId) return { ok: false, reason: "bad-request" };
    return prior.result as StoryResult;
  }

  return {
    story,

    async snapshot(playerId) {
      const { record, ctx } = await context(playerId);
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
              progress: save?.objectives[o.key]?.progress ?? 0,
              // เป้าที่ล็อกตอนรับก่อน ไม่งั้นค่าในข้อมูล (null = รอกำหนด)
              goal: save?.objectives[o.key]?.goal ?? o.goal,
              open: open.has(o.key),
            })),
          };
        }),
        flags: record.flags,
      };
    },

    async accept({ playerId, requestId, questId, at }) {
      if (!isText(requestId) || !isText(questId) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const prior = await replay(playerId, requestId, "accept", questId);
      if (prior) return prior;
      const { ctx } = await context(playerId);
      const decision = decideAccept(story, questId, ctx, gateOptions);
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const def = story.byId.get(questId as MainStoryId)!;
      const where = nearPerson(def.acceptor, at);
      if (where) return { ok: false, reason: where };
      const result: StoryResult = { ok: true, kind: "accept", questId: def.id };
      const out = await deps.ledger.commitStoryAccept({ playerId, requestId, questId: def.id, format: MAIN_STORY_FORMAT, objectives: decision.objectives, result });
      if (out.outcome === "replay") return out.record.result as StoryResult;
      if (out.outcome === "exists") return { ok: false, reason: "already-active" };
      return result;
    },

    async confirm({ playerId, requestId, questId, pointKey, at }) {
      if (!isText(requestId) || !isText(questId) || !isText(pointKey) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const prior = await replay(playerId, requestId, "confirm", questId);
      if (prior) return prior;
      const { ctx } = await context(playerId);
      const decision = decideObjective(story, questId, ctx.saves.get(questId as MainStoryId), { kind: "confirm", pointKey });
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const point = story.points.get(pointKey)!;
      if (point.mapId === null || point.x === null || point.y === null) return { ok: false, reason: "pending" };
      const where = nearPlace({ mapId: point.mapId, x: point.x, y: point.y }, at);
      if (where) return { ok: false, reason: where };
      const def = story.byId.get(questId as MainStoryId)!;
      const goal = ctx.saves.get(def.id)!.objectives[decision.objectiveKey]?.goal ?? 1;
      const done = (ctx.saves.get(def.id)!.objectives[decision.objectiveKey]?.progress ?? 0) + 1;
      const result: StoryResult = { ok: true, kind: "confirm", questId: def.id, objectiveKey: decision.objectiveKey, progress: done, goal };
      const out = await deps.ledger.commitStoryProgress({
        playerId,
        questId: def.id,
        objectiveKey: decision.objectiveKey,
        eventId: `confirm:${requestId}`,
        request: { requestId, result },
      });
      switch (out.outcome) {
        case "advanced":
          return result;
        case "replay":
          return out.record.result as StoryResult;
        case "not-active":
          return { ok: false, reason: "not-active" };
        default:
          return { ok: false, reason: "not-open" };
      }
    },

    async submit({ playerId, requestId, questId, at }) {
      if (!isText(requestId) || !isText(questId) || !validPlace(at)) return { ok: false, reason: "bad-request" };
      const prior = await replay(playerId, requestId, "submit", questId);
      if (prior) return prior;
      const { ctx } = await context(playerId);
      const decision = decideSubmit(story, questId, ctx);
      if (!decision.ok) return { ok: false, reason: decision.reason };
      const def = story.byId.get(questId as MainStoryId)!;
      const where = nearPerson(def.submitTo, at);
      if (where) return { ok: false, reason: where };
      // รางวัลยังไม่กำหนด = ส่งไม่ได้ (ไม่ให้ 0 แทน) · ตอนที่รับแล้วแต่เจ้าของยังไม่เลือกรางวัลจึงค้างที่ "พร้อมส่ง"
      const reward = def.reward;
      if (reward.kind === "unconfigured") return { ok: false, reason: "pending" };
      const grant: StoryGrant | undefined =
        reward.kind === "configured" ? { coins: reward.coins, baseExp: reward.baseExp, jobExp: reward.jobExp, items: reward.items } : undefined;
      const out = await deps.ledger.commitStoryComplete({
        playerId,
        requestId,
        questId: def.id,
        grant,
        bagRules: deps.bagRules,
        result: (after): StoryResult => ({ ok: true, kind: "submit", questId: def.id, ...(grant ? { reward: grant } : {}), ...(after ? { after } : {}) }),
      });
      switch (out.outcome) {
        case "completed":
          return out.result as StoryResult;
        case "replay":
          return out.record.result as StoryResult;
        case "bag-full":
          return { ok: false, reason: "bag-full" };
        case "not-ready":
          return { ok: false, reason: "not-ready" };
        default:
          return { ok: false, reason: "not-active" };
      }
    },

    async onKill({ playerId, typeId, eventId }) {
      if (!isText(typeId) || !isText(eventId)) return [];
      const { ctx } = await context(playerId);
      const out: { questId: MainStoryId; objectiveKey: string; progress: number; goal: number }[] = [];
      for (const id of MAIN_STORY_KEYS) {
        const save = ctx.saves.get(id);
        if (!save || save.status !== "active") continue;
        const decision = decideObjective(story, id, save, { kind: "kill", typeId });
        if (!decision.ok) continue;
        const res = await deps.ledger.commitStoryProgress({ playerId, questId: id, objectiveKey: decision.objectiveKey, eventId: `kill:${eventId}` });
        if (res.outcome === "advanced") out.push({ questId: id, objectiveKey: decision.objectiveKey, progress: res.progress, goal: res.goal });
      }
      return out;
    },

    markFlag(playerId, flag) {
      if (!isText(flag)) return Promise.resolve(false);
      return deps.ledger.addStoryFlag(playerId, flag);
    },
  };
}

/** ตอนนี้ของตัวละครพร้อมส่งหรือยัง (ทุกขั้นครบ) · สำหรับข้อความคุยซ้ำ */
export function storyReady(save: StoryQuestSave | undefined, story: MainStory): boolean {
  if (!save) return false;
  const def = story.byId.get(save.questId);
  return !!def && save.status === "active" && def.objectives.every((o) => objectiveDone(save, o.key));
}
