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
import type { ItemLedger, UseRecord } from "../persistence/types.ts";

export function createMemoryServices(): ServerServices {
  const players = new Map<string, PlayerProgress>();
  const keyToId = new Map<string, string>();
  const rewards = new Set<string>();
  const bags = new Map<string, ItemStack[]>();
  const drops = new Map<string, DropRecord>();
  const pickups = new Map<string, PickupResult>();
  // (ลูกทีม ข เพิ่ม 14 ธ.ค.) ระบบเติบโต: Job EXP จาก applyKillReward เก็บที่นี่ด้วย ย้ายห้องแล้วไม่หาย
  const growth = createMemoryGrowthLedger();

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
          x: x + i * 16,
          y,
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

  // (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ใช้ของจากกระเป๋าชุดเดียวกัน · คำขอที่สำเร็จจำไว้ (ส่งซ้ำได้ผลเดิม ไม่หักซ้ำ)
  const uses = new Map<string, UseRecord>();
  const items: ItemLedger = {
    async findUse(playerId, requestId) {
      const r = uses.get(`${playerId}\u0000${requestId}`);
      return r ? { ...r } : undefined;
    },
    async commitUse({ requestId, playerId, stackId, itemTypeId }) {
      const key = `${playerId}\u0000${requestId}`;
      const prior = uses.get(key);
      if (prior) return { record: { ...prior }, repeated: true };
      if (!players.has(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const bag = bags.get(playerId) ?? [];
      const i = bag.findIndex((s) => s.stackId === stackId);
      const stack = bag[i];
      if (!stack || stack.itemTypeId !== itemTypeId || stack.qty < 1) return { reason: "stack-not-found" };
      stack.qty -= 1;
      if (stack.qty === 0) bag.splice(i, 1);
      const record: UseRecord = { requestId, stackId, itemTypeId, qtyLeft: stack.qty };
      uses.set(key, record);
      return { record: { ...record }, repeated: false };
    },
  };

  return { save, loot, growth, items };
}
