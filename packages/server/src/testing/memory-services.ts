// ตัวจำลองแบบเก็บในหน่วยความจำ เจ้าของไฟล์: หัวหน้า
// ใช้ทดสอบและเปิดเล่นในเครื่องระหว่างรอระบบจริงของลูกทีม ข เท่านั้น
// ปิดเซิร์ฟเวอร์แล้วข้อมูลหาย ไม่กันการเก็บพร้อมกันระดับฐานข้อมูล ห้ามใช้จริง
import { randomUUID } from "node:crypto";
import {
  DROP_LIFETIME_MS,
  LOOT_PRIORITY_MS,
  PICKUP_RANGE,
  type DropRecord,
  type ItemStack,
  type LootService,
  type PickupResult,
  type PlayerProgress,
  type SaveStore,
} from "@upclass/shared";
import type { ServerServices } from "../services.ts";
import { createMemoryGrowthLedger } from "../growth/memory-growth.ts";
import { createStorageService } from "../items/storage-service.ts";
import { createMemoryStorageLedger } from "./memory-storage.ts";

export function createMemoryServices(): ServerServices {
  const players = new Map<string, PlayerProgress>();
  const keyToId = new Map<string, string>();
  const rewards = new Set<string>();
  const bags = new Map<string, ItemStack[]>();
  const drops = new Map<string, DropRecord>();
  const pickups = new Map<string, PickupResult>();
  // (ลูกทีม ข เพิ่ม 14 ธ.ค.) ระบบเติบโต: Job EXP จาก applyKillReward เก็บที่นี่ด้วย ย้ายห้องแล้วไม่หาย
  const growth = createMemoryGrowthLedger();
  // (คลัง N10 · will 14 ธ.ค.) ใช้กระเป๋าชุดเดียวกับ getInventory
  const storage = createStorageService(createMemoryStorageLedger(bags, (id) => players.has(id)));

  const save: SaveStore = {
    async loadOrCreatePlayer(playerKey, name) {
      const id = keyToId.get(playerKey);
      if (id) return { ...players.get(id)! };
      const progress: PlayerProgress = { playerId: randomUUID(), name, level: 1, exp: 0 };
      keyToId.set(playerKey, progress.playerId);
      players.set(progress.playerId, progress);
      return { ...progress };
    },
    async applyKillReward({ rewardId, playerId, newLevel, newExp, newJobLevel, newJobExp }) {
      const p = players.get(playerId);
      if (!p) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      if (!rewards.has(rewardId)) {
        rewards.add(rewardId);
        p.level = newLevel;
        p.exp = newExp;
        if (newJobLevel !== undefined && newJobExp !== undefined) growth.recordJob(playerId, newJobLevel, newJobExp);
      }
      return { ...p };
    },
    async getInventory(playerId) {
      return (bags.get(playerId) ?? []).map((s) => ({ ...s }));
    },
    async close() {},
  };

  const loot: LootService = {
    spawnDrops({ x, y, topDamagePlayerId, drops: specs, now }) {
      return specs.map((spec, i) => {
        const record: DropRecord = {
          dropId: randomUUID(),
          itemTypeId: spec.itemTypeId,
          qty: spec.qty,
          // (G7.21 แชมป์ 15 ธ.ค.) ห้องส่งตำแหน่งที่วางแล้วมาได้ (เหมือนตัวจริงใน loot-service.ts)
          x: Number.isFinite(spec.x) ? spec.x! : x + i * 16,
          y: Number.isFinite(spec.y) ? spec.y! : y,
          priorityOwnerId: topDamagePlayerId,
          priorityUntil: now + LOOT_PRIORITY_MS,
          expiresAt: now + DROP_LIFETIME_MS,
        };
        drops.set(record.dropId, record);
        return { ...record };
      });
    },
    async pickup({ requestId, playerId, playerX, playerY, dropId, now }) {
      const seen = pickups.get(requestId);
      if (seen) return seen;
      const drop = drops.get(dropId);
      let result: PickupResult;
      if (!drop) result = { requestId, dropId, ok: false, reason: "not-found" };
      else if (drop.priorityOwnerId && drop.priorityOwnerId !== playerId && now < drop.priorityUntil)
        result = { requestId, dropId, ok: false, reason: "not-yet-yours" };
      else if (Math.hypot(drop.x - playerX, drop.y - playerY) > PICKUP_RANGE)
        result = { requestId, dropId, ok: false, reason: "too-far" };
      else {
        drops.delete(dropId);
        const bag = bags.get(playerId) ?? [];
        const stack: ItemStack = { stackId: randomUUID(), itemTypeId: drop.itemTypeId, qty: drop.qty };
        bag.push(stack);
        bags.set(playerId, bag);
        result = { requestId, dropId, ok: true, stack: { ...stack } };
      }
      pickups.set(requestId, result);
      return result;
    },
    expire(now) {
      const gone: string[] = [];
      for (const [id, d] of drops) if (d.expiresAt <= now) { drops.delete(id); gone.push(id); }
      return gone;
    },
    listDrops() {
      return [...drops.values()].map((d) => ({ ...d }));
    },
  };

  return { save, loot, growth, storage };
}
