// แมพล่าสุดและภารกิจแบบในหน่วยความจำ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ใช้เมื่อบริการไม่มีช่อง world (เช่น createMemoryServices ของหัวหน้า) กติกาเหมือนตัว SQLite แต่หายเมื่อปิดเซิร์ฟเวอร์

import type { QuestRecord, SavedSpot, SavedVitals, SpotToSave, WorldStore } from "@upclass/shared";

interface QuestRow {
  progress: number;
  goal: number;
  events: Set<string>;
}

export function createMemoryWorldStore(): WorldStore {
  const lastMap = new Map<string, string>();
  const lastSpot = new Map<string, SavedSpot>();
  const vitals = new Map<string, SavedVitals>();
  const put = (id: string, mapId: string, s: SpotToSave) => {
    lastSpot.set(id, { mapId, x: s.x, y: s.y });
    if (s.hp !== undefined && s.mp !== undefined) vitals.set(id, { mapId, hp: s.hp, mp: s.mp });
    else vitals.delete(id);
  };
  const visited = new Map<string, Set<string>>();
  const quests = new Map<string, Map<string, QuestRow>>();
  const hotbars = new Map<string, string>();
  const view = (questId: string, r: QuestRow): QuestRecord => ({
    questId,
    progress: r.progress,
    goal: r.goal,
    completed: r.progress >= r.goal,
  });

  return {
    async setLastMap(playerId, mapId, spot) {
      lastMap.set(playerId, mapId);
      visited.set(playerId, (visited.get(playerId) ?? new Set()).add(mapId));
      if (spot) put(playerId, mapId, spot);
      else {
        lastSpot.delete(playerId);
        vitals.delete(playerId);
      }
    },
    async saveSpots(mapId, spots) {
      for (const s of spots) if (lastMap.get(s.playerId) === mapId) put(s.playerId, mapId, s);
    },
    async getLastSpot(playerId) {
      const s = lastSpot.get(playerId);
      return s ? { ...s } : null;
    },
    async getLastVitals(playerId) {
      const v = vitals.get(playerId);
      return v ? { ...v } : null;
    },
    async visitedMaps(playerId) {
      return [...(visited.get(playerId) ?? [])];
    },
    async getHotbar(playerId) {
      return hotbars.get(playerId) ?? null;
    },
    async saveHotbar(playerId, layout) {
      hotbars.set(playerId, layout);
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
