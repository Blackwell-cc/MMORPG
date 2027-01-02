import { CLASS_SKILLS, classOfSkill, skillOf, SUPPORT_SKILLS } from "./class-books.ts";
import { FIRST_CLASSES, type FirstClass } from "./novice.ts";
import { NPC_BY_ID } from "./npcs.ts";
import { TOWN_DUMMY } from "./town-dummy.ts";

export const CLASS_POWER_ID = "trainer-class-power";
export const CLASS_POWER_TITLE = "พลังแห่งอาชีพ";
export const CLASS_POWER_TARGET = {
  mapId: "meadow-01", typeId: "goblin.rookie", minLevel: 8, maxLevel: 10,
  quantity: 20, enforceLevelFilter: true,
} as const;
export const CLASS_POWER_HUNT_POINT = { id: "class-power-hunt", mapId: "meadow-01", x: 2160, y: 2800, label: "กอบลินฝึกหัด Lv8–10" } as const;
const trainer = NPC_BY_ID.get("trainer")!;
export const CLASS_POWER_POINTS = {
  "class-power-trainer": { id: trainer.id, mapId: trainer.mapId, x: trainer.x, y: trainer.y, label: trainer.name },
  "class-power-dummy": { id: TOWN_DUMMY.id, mapId: TOWN_DUMMY.mapId, x: TOWN_DUMMY.x, y: TOWN_DUMMY.y, label: TOWN_DUMMY.name },
} as const;
export const CLASS_POWER_QUEST = {
  id: CLASS_POWER_ID, episode: 94, lane: "trainer-skill", category: "tutorial", title: CLASS_POWER_TITLE,
  mapName: "ลานฝึกนาเดีย", recommendedLevel: [10, 12], minPlayerLevel: 10, prerequisites: [],
  acceptor: "class-power-trainer", submitTo: "class-power-trainer",
  objectives: [
    { key: "learn", kind: "skill-confirm", target: "class-power-trainer", goal: 1 },
    { key: "dummy", kind: "dummy-skill", target: "class-power-dummy", goal: 1 },
    { key: "hunt", kind: "kill", target: CLASS_POWER_TARGET, goal: CLASS_POWER_TARGET.quantity },
  ],
  reward: { experience: 350, jobExperience: 300, coins: 60, items: [{ itemTypeId: "potion.hp-s", qty: 3 }, { itemTypeId: "potion.mp-s", qty: 4 }] },
  acceptCues: [], readyCues: [], completedCues: [], scenes: [],
} as const;
export function classPowerEligible(level: number, job: string): job is FirstClass {
  return level >= 10 && (FIRST_CLASSES as readonly string[]).includes(job);
}
/** An actual learned combat skill, not basic attacks, buffs or support-only skills. */
export function classPowerCombatSkill(job: string, id: string, ranks: Readonly<Record<string, number>>): boolean {
  const skill = skillOf(id);
  return classOfSkill(id) === job && !!skill?.inGame && skill.kind === "active" && !SUPPORT_SKILLS.has(id) && id !== "warrior.rally" && (ranks[id] ?? 0) > 0;
}
export function classPowerLearned(job: string, ranks: Readonly<Record<string, number>>): boolean {
  return classPowerEligible(10, job) && [...CLASS_SKILLS[job].book.keys()].some(id => classPowerCombatSkill(job, id, ranks));
}
const advice: Record<FirstClass, { skill: string; stats: string; practice: string; hunt: string; finish: string }> = {
  warrior: { skill: "แทงเปิดทาง", stats: "นักรบอย่างเธอลองเพิ่ม STR เพื่อโจมตี และ VIT เพื่อยืนสู้ได้นานขึ้นได้", practice: "เข้าใกล้หุ่นแล้วลองแทงเปิดทาง ดูระยะก่อนออกท่า", hunt: "เข้าใกล้ทีละตัว พอศัตรูยกอาวุธให้หลบข้างแล้วค่อยสวน", finish: "ดาบหนักแค่ไหนก็ต้องรู้จังหวะลงมือ เธอทำได้ดีแล้ว" },
  mage: { skill: "Fire Ball", stats: "นักเวทลองเพิ่ม INT เพื่อพลังเวท และเลือก DEX ตามแนวที่ชอบได้นะ", practice: "ถือคทา เล็งหุ่นแล้วร่าย Fire Ball รอให้คาถาโดนเป้าจริง", hunt: "เวทใช้มานาเยอะ รักษาระยะกับกอบลินและอย่าให้มันเดินมาถึงตัว", finish: "เธอเริ่มรู้แล้วว่าควรร่ายเมื่อไรและถอยตอนไหน" },
  archer: { skill: "สามศรไล่เงา", stats: "นักธนูลองเพิ่ม DEX เพื่อพลังยิง และ AGI ให้คล่องตัวขึ้น", practice: "ถือธนู เล็งหุ่นแล้วใช้สามศรไล่เงาจากระยะที่ยิงถึง", hunt: "ยิงจากระยะห่าง ถ้ากอบลินวิ่งเข้าใกล้ให้ขยับออกแล้วค่อยยิงต่อ", finish: "ลูกศรที่ยิงถูกจังหวะมีค่ากว่าการยิงรัวจนถูกล้อม" },
  assassin: { skill: "วายุสะบั้น", stats: "นักฆ่าลองเพิ่ม AGI เพื่อความคล่องและพลังโจมตี ส่วน LUK ช่วยเรื่องคริติคอล", practice: "ถือมีดของอาชีพแล้วใช้วายุสะบั้นใส่หุ่น ดูทิศที่ฟันให้ดี", hunt: "เข้าโจมตีแล้วขยับออกเมื่อมอนเตรียมฟาด อย่าอยู่กลางฝูงนาน", finish: "เธอรู้จักใช้ความคล่องตัวให้เป็นประโยชน์แล้ว" },
  "soul-binder": { skill:"มือจากสุสาน", stats:"เพิ่ม INT เพื่อพลังเวทและ VIT เพื่อพลังชีวิต", practice:"ลองโจมตีหุ่นด้วยเคียว แล้วลองใช้มือจากสุสาน", hunt:"ใช้มือจากสุสานชะลอศัตรู แล้วเข้ากวาดด้วยเคียว", finish:"เธอเริ่มควบคุมวิญญาณได้แล้ว" },
  cleric: { skill: "ศรสุริยัน", stats: "นักบวชลองเพิ่ม INT เพื่อพลังเวทและ VIT เพื่อยืนช่วยเพื่อนได้นานขึ้น", practice: "เล็งหุ่นแล้วใช้ศรสุริยัน ลองท่าโจมตีให้โดนก่อน ส่วนท่ารักษาไว้ช่วยยามเจ็บ", hunt: "รักษาระยะ ยิงแสงใส่กอบลินทีละตัว และเติมเลือดเมื่อจำเป็น", finish: "เธอใช้แสงปกป้องตัวเองได้แล้ว ต่อไปก็ใช้ช่วยเพื่อนได้ด้วย" },
};
const say = (text: string) => ({ speaker: "นาเดีย", text });
export function classPowerDialogue(job: string, stage: "available" | "learn" | "dummy" | "hunt" | "ready" | "complete") {
  if (!classPowerEligible(10, job)) return [];
  const a = advice[job];
  switch (stage) {
    case "available": return [say("เปลี่ยนอาชีพแล้วสินะ คราวนี้มาฝึกใช้พลังที่เพิ่งได้มากัน"), say(a.stats), say(`เปิดหน้าสกิลแล้วลองเรียน ${a.skill} หรือท่าโจมตีที่เธอชอบอย่างน้อยหนึ่งท่า หุ่นฝึกอยู่ข้างลานนี้เอง`), say(`เมื่อซ้อมจนโจมตีโดนหุ่นแล้ว ออกไปล่ากอบลินฝึกหัด ${CLASS_POWER_TARGET.quantity} ตัวที่ทุ่งใบอ่อน แล้วกลับมาเล่าให้ฟังนะ`)];
    case "learn": return [say(`เรียนสกิลโจมตีสักท่าหนึ่ง เช่น ${a.skill} แล้ววางลงแถบลัด ถ้ามีท่าที่เรียนไว้แล้วก็ใช้ท่านั้นได้`), say("เมื่อพร้อมแล้วกดยืนยันให้ครูตรวจสกิลนะ")];
    case "dummy": return [say(a.practice), say("โจมตีด้วยสกิลให้โดนหุ่นหนึ่งครั้ง แล้วข้าจะให้เธอออกล่าจริง")];
    case "hunt": return [say(`ดีแล้ว! คราวนี้ไปทุ่งใบอ่อน ล่ากอบลินฝึกหัดเลเวล 8–10 ให้ครบ ${CLASS_POWER_TARGET.quantity} ตัว`), say(a.hunt)];
    case "ready": return [say("กลับมาแล้วเหรอ ล่าครบตามที่ครูขอแล้วสินะ มารับรางวัลก่อนพักได้เลย")];
    case "complete": return [say(a.finish), say("รับยาไว้เติมเสบียง แล้วออกเดินทางต่อได้เลย ถ้าอยากฝึกเพิ่มก็กลับมาหาครูได้เสมอ")];
  }
}
