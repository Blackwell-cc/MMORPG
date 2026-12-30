// ตัวจำลองแบบเก็บในหน่วยความจำ เจ้าของไฟล์: หัวหน้า
// ใช้ทดสอบและเปิดเล่นในเครื่องระหว่างรอระบบจริงของลูกทีม ข เท่านั้น
// ปิดเซิร์ฟเวอร์แล้วข้อมูลหาย ไม่กันการเก็บพร้อมกันระดับฐานข้อมูล ห้ามใช้จริง
import { isAppearance, appearanceFields } from "@upclass/shared/rules/appearance.ts";
import { randomUUID } from "node:crypto";
import {
  LOOT_PRIORITY_MS,
  PICKUP_RANGE,
  type DropRecord,
  type ItemStack,
  type LootService,
  type PickupResult,
  type PlayerProgress,
  type SaveStore,
} from "@upclass/shared";
import { dropLifetimeMs } from "@upclass/shared/rules/drop-lifetime.ts";
import type { ServerServices } from "../services.ts";
import { createMemoryGrowthLedger } from "../growth/memory-growth.ts";
import { createStorageService } from "../items/storage-service.ts";
import { createMemoryStorageLedger } from "./memory-storage.ts";
import { REMAKE_CARD } from "@upclass/shared/data/remake-card.ts";
import { decideName, decideRemake, nameLooksTaken } from "../persistence/name-choice.ts";
import { createMemoryFriendLedger } from "./memory-friends.ts";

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

  // (แชมป์ 16 ธ.ค. G1.2) ชื่อที่ตั้งเอง: playerId → กุญแจชื่อ · คำขอที่สำเร็จ: playerId|requestId → ชื่อ
  const chosenKeys = new Map<string, string>();
  const nameRequests = new Map<string, string>();
  const remakes = new Map<string, { name: string; appearance?: string }>();

  const save: SaveStore = {
    async loadOrCreatePlayer(playerKey, name) {
      const id = keyToId.get(playerKey);
      if (id) return { ...players.get(id)! };
      const progress: PlayerProgress = { playerId: randomUUID(), name, level: 1, exp: 0 };
      keyToId.set(playerKey, progress.playerId);
      players.set(progress.playerId, progress);
      return { ...progress };
    },
    async applyKillReward({ rewardId, playerId, newLevel, newExp, newJobLevel, newJobExp, rewardJobId }) {
      const p = players.get(playerId);
      if (!p) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      if (!rewards.has(rewardId)) {
        rewards.add(rewardId);
        p.level = newLevel;
        p.exp = newExp;
        if (newJobLevel !== undefined && newJobExp !== undefined) growth.recordJob(playerId, newJobLevel, newJobExp, rewardJobId);
      }
      return { ...p };
    },
    async applyDeathLoss({ playerId, level, exp }) {
      const p = players.get(playerId);
      if (p && p.level === level && exp < p.exp) p.exp = exp;
    },
    async getInventory(playerId) {
      return (bags.get(playerId) ?? []).map((s) => ({ ...s }));
    },
    async nameChoice(playerId) {
      const p = players.get(playerId);
      if (!p) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      return { name: p.name, chosen: chosenKeys.has(playerId) };
    },
    async chooseName({ requestId, playerId, name, appearance }) {
      if (appearance !== undefined && !isAppearance(appearance)) throw new RangeError("Invalid appearance");
      const p = players.get(playerId);
      if (!p) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const prior = nameRequests.get(`${playerId}|${requestId}`);
      if (prior !== undefined) return { ok: true, name: prior, ...appearanceFields(p.appearance) };
      const d = decideName({ name: p.name, chosen: chosenKeys.has(playerId) }, name, (key) => [...chosenKeys].some(([id, k]) => k === key && id !== playerId));
      if (!d.ok) return { ok: false, reason: d.reason, name: d.name };
      if (d.write) {
        p.name = d.name;
        if (appearance) p.appearance = appearance;
        chosenKeys.set(playerId, d.key);
      }
      nameRequests.set(`${playerId}|${requestId}`, d.name);
      return { ok: true, name: d.name, ...appearanceFields(p.appearance) };
    },
    // (G1.41) กติกาเดียวกับ SQLite · ตัวจำลองไม่มีการแจกการ์ด (ใส่ในกระเป๋าเองตอนทดสอบ)
    async remakeCharacter({ requestId, playerId, blocked, ...asked }) {
      const p = players.get(playerId);
      if (!p) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const prior = remakes.get(`${playerId}|${requestId}`);
      if (prior) return { ok: true, ...prior, repeated: true };
      const fail = (reason: NonNullable<typeof blocked>) => ({ ok: false, reason, name: p.name, ...appearanceFields(p.appearance) });
      if (blocked) return fail(blocked);
      const bag = bags.get(playerId) ?? [];
      const card = bag.find((s) => s.itemTypeId === REMAKE_CARD.itemTypeId && !s.locked);
      if (!card) return fail("no-card");
      const next = decideRemake({ name: p.name, look: p.appearance, job: "novice" }, asked, (wanted) => nameLooksTaken(wanted, [...chosenKeys.keys()].filter((id) => id !== playerId).map((id) => players.get(id)!.name)));
      if (!next.ok) return fail(next.reason);
      if (--card.qty === 0) bag.splice(bag.indexOf(card), 1);
      if (next.look) p.appearance = next.look;
      const done = { name: (p.name = next.name), ...appearanceFields(p.appearance) };
      chosenKeys.set(playerId, next.key);
      remakes.set(`${playerId}|${requestId}`, done);
      return { ok: true, ...done };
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
          expiresAt: now + dropLifetimeMs(spec.itemTypeId, spec.quality?.grade),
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

  // (แชมป์ ทีม E 16 ธ.ค. G11.17) เพื่อนและคำขอ อ่านตัวละครชุดเดียวกับ save
  const friends = createMemoryFriendLedger({
    card: (id) => {
      const p = players.get(id);
      return p ? { name: p.name, level: p.level } : undefined;
    },
    all: () => [...players.values()].map((p) => ({ playerId: p.playerId, name: p.name })),
    chosenKey: (id) => chosenKeys.get(id),
  });

  return { save, loot, growth, storage, friends };
}
