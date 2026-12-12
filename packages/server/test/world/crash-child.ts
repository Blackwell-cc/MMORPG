// โปรเซสลูกของ restart-saves.test.ts (ไม่ใช่ไฟล์เทสต์): บันทึกตามลำดับเกมจริงแล้วตายทันทีแบบถูกฆ่า (ไม่ปิดไฟล์บันทึก)
// เจ้าของไฟล์: ลูกทีม ข · ใช้: node --import tsx crash-child.ts <ไฟล์ sqlite> <playerKey> [map-last]
// map-last (13 ธ.ค.): รายการสุดท้ายก่อนตายเป็นแมพล่าสุด (เขียนแบบไม่รอดิสก์) กลับมาทุ่ง
import { FIRST_MAP } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

const [file, playerKey, mode] = process.argv.slice(2);
if (!file || !playerKey) throw new Error("ต้องส่งไฟล์และ playerKey");
const services = createDurableServices(file);
const me = await services.save.loadOrCreatePlayer(playerKey, "Crash");
await services.world.setLastMap(me.playerId, "meadow-01");
const reward = { rewardId: "crash:slime-1:1", playerId: me.playerId, expGained: 12, newLevel: 1, newExp: 12 };
await services.save.applyKillReward(reward);
const [drop] = services.loot.spawnDrops({
  monsterId: "slime-1",
  x: 100,
  y: 100,
  topDamagePlayerId: me.playerId,
  drops: [{ itemTypeId: ITEM.coin, qty: 3 }],
  now: 1000,
});
const pick = { requestId: "crash:pick-1", playerId: me.playerId, playerX: 100, playerY: 100, dropId: drop!.dropId, now: 1001 };
const picked = await services.loot.pickup(pick);
await services.world.setLastMap(me.playerId, TOWN_MAP_ID);
await services.world.advanceQuest({ playerId: me.playerId, questId: FIRST_STEPS_QUEST.id, eventId: "crash:talk-1", goal: FIRST_STEPS_QUEST.goal });
if (mode === "map-last") await services.world.setLastMap(me.playerId, FIRST_MAP.id);
// บอกพ่อแม่ว่าทำอะไรไปแล้ว (ทุกอย่างที่ตอบกลับแล้ว = เกมจริงแจ้งผู้เล่นแล้ว) แล้วตายทันที ไม่เรียก close()
process.stdout.write(JSON.stringify({ playerId: me.playerId, reward, pick, picked }) + "\n", () => {
  process.kill(process.pid, "SIGKILL");
});
