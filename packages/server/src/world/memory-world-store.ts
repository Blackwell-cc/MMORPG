// แมพล่าสุดและภารกิจแบบในหน่วยความจำ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ใช้เมื่อบริการไม่มีช่อง world (เช่น createMemoryServices ของหัวหน้า) กติกาเหมือนตัว SQLite แต่หายเมื่อปิดเซิร์ฟเวอร์

import type { QuestRecord, WorldStore } from "@upclass/shared";

interface QuestRow {
  progress: number;
  goal: number;
  events: Set<string>;
}

export function createMemoryWorldStore(): WorldStore {
  const lastMap = new Map<string, string>();
  const quests = new Map<string, Map<string, QuestRow>>();
  const view = (questId: string, r: QuestRow): QuestRecord => ({
    questId,
    progress: r.progress,
    goal: r.goal,
    completed: r.progress >= r.goal,
  });

  return {
    async setLastMap(playerId, mapId) {
      lastMap.set(playerId, mapId);
    },
    async getLastMap(playerId) {
      return lastMap.get(playerId) ?? null;
    },
    async getQuests(playerId) {
      return [...(quests.get(playerId) ?? new Map<string, QuestRow>())].map(([id, r]) => view(id, r));
    },
    async advanceQuest({ playerId, questId, eventId, goal }) {
      if (!Number.isSafeInteger(goal) || goal < 1) throw new TypeError("goal ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
      let mine = quests.get(playerId);
      if (!mine) quests.set(playerId, (mine = new Map()));
      let row = mine.get(questId);
      if (!row) mine.set(questId, (row = { progress: 0, goal, events: new Set() }));
      let changed = false;
      if (!row.events.has(eventId)) {
        row.events.add(eventId);
        if (row.progress < row.goal) {
          row.progress += 1;
          changed = true;
        }
      }
      return { quest: view(questId, row), changed };
    },
  };
}
