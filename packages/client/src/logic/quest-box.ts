import { storyOffer } from "./quest-offer.ts";
import {CLASS_POWER_ID,CLASS_POWER_TARGET} from "@upclass/shared/data/class-power-quest.ts";
import { POTION_SHOP_INTRO_TARGET } from "@upclass/shared/data/tutorial.ts";
// (G10.67 G10.68 แชมป์ 25 ธ.ค. 2026 · เจ้าของสั่งหลังลองเล่นรอบ 4) ข้อความในกล่องเควสขวาจอ เควสละหนึ่งกล่อง
// - about: หนึ่งถึงสองประโยค บอกครบในครั้งเดียว ไปหาใคร ที่ไหน ทำอะไร เพื่ออะไร · คงเดิมตลอดทั้งเควส
// - parts: ส่วนของเควสเรียงตามลำดับ ชื่อคงที่ เปลี่ยนแค่ตัวเลขกับเครื่องหมายถูก
// - ขั้นที่เป็นแค่การเดิน (ออกประตูไปทุ่ง กลับเมือง) รวมกับงานถัดไปที่ฝั่งแสดงผลเท่านั้น เซิร์ฟเวอร์ยังนับขั้นเดิม
// เครื่องผู้เล่นไม่ตัดสินอะไร: ตัวเลขและเครื่องหมายถูกมาจากข้อความของเซิร์ฟเวอร์ (S2C.tutorial · S2C.mainQuest) · ไม่รู้ = ไม่เดา
// บทพูดของ Codex (data/Quest) ไม่ถูกแก้: ข้อความนี้เป็นของกรอบเควสเท่านั้น
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, mainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { TUTORIAL_GOALS, TUTORIAL_TARGETS, type TutorialStepId } from "@upclass/shared/data/tutorial.ts";
import type { TutorialEvent, TutorialTarget } from "../net/tutorial-protocol.ts";
import type { QuestPart } from "../view/renderer.ts";
import { TH } from "./text-th.ts";
import { TUTORIAL_TEXT } from "./tutorial.ts";

/** ชื่อเล่นของคน (ป้ายเต็มคือ "มีนา · เจ้าหน้าที่กิลด์") */
const shortName = (label: string) => label.split(" · ")[0]!;

/**
 * (G10.72) เครื่องหมาย ! / ? ในเมืองมีได้จุดเดียว: เลือกอาชีพ > บทสอน > เควสหลัก > เควสเลือกทำ (รู้จักร้านยา)
 * เควสเลือกทำจึงไม่บังคนที่เควสหลักรออยู่ · main = เครื่องหมายที่ขึ้นเป็นของเควสหลัก (คลิกแล้วกดเควสหลัก)
 */
export function townMark<M extends { npcId: string }>(p: { classMark?: M | undefined; tutorial?: M | undefined; intro?: boolean | undefined; main?: M | undefined }): { mark: M; main: boolean } | undefined {
  if (p.classMark) return { mark: p.classMark, main: false };
  if (p.tutorial && !p.intro) return { mark: p.tutorial, main: false };
  if (p.main) return { mark: p.main, main: true };
  return p.tutorial ? { mark: p.tutorial, main: false } : undefined;
}

// ---------- บทสอน (เควสแรกของมีนา) ----------

export const TUTORIAL_ABOUT = "ล่าสไลม์ใบไม้ในทุ่งใบอ่อน ขายเยลลี่ให้โทบี้ที่ตลาดกลาง แล้วหามีนาหน้ากิลด์ รับยาและเงิน";

/**
 * ยอดของบทสอนที่เซิร์ฟเวอร์บอกมาแล้วในรอบนี้ (แสดงผลอย่างเดียว ไม่บันทึก)
 * เซิร์ฟเวอร์ส่งเฉพาะขั้นปัจจุบัน: ระหว่างขั้นเดิน (go-field return-town) จำยอดล่าสุดที่เห็นไว้แสดงต่อ
 * เข้าเกมใหม่กลางขั้นเดิน = ยังไม่รู้ยอด แสดงแค่เป้า (เช่น "สไลม์ 3 ตัว") ไม่ติ๊กถูกเอง
 */
export class TutorialTally {
  /** รับเควสแล้วไหม · undefined = ยังไม่รู้ */
  accepted?: boolean;
  hunt?: number;
  loot?: number;
  sold?: number;
  step?: TutorialEvent["step"];

  see(e: TutorialEvent): void {
    const prev = this.step;
    this.step = e.step;
    const p = Math.max(0, Math.floor(e.progress));
    const D = TUTORIAL_GOALS.defeat, S = TUTORIAL_GOALS.sell;
    switch (e.step) {
      case "join-guild":
        this.accepted = false;
        this.hunt = this.loot = this.sold = 0;
        return;
      case "go-field":
        // เพิ่งรับเควส = ยอดเริ่มที่ 0 · ไม่อย่างนั้นคงยอดที่เห็นล่าสุด (ล่าครบแล้วแต่กลับเมืองก่อนเก็บเยลลี่ = ยังต้องเก็บ)
        if (prev === "join-guild") this.hunt = this.loot = this.sold = 0;
        this.accepted = true;
        if ((this.hunt ?? 0) >= D && (this.loot ?? 0) >= 1) this.loot = 0;
        return;
      case "hunt-slime":
        this.accepted = true;
        this.hunt = p;
        return;
      case "collect-loot":
        this.accepted = true;
        this.hunt = D;
        this.loot = p;
        return;
      case "return-town":
        // ในทุ่งแล้วยังไม่รับเควส = กลับไปรับ · รับแล้ว = ล่าและเก็บครบแล้ว (ไม่ครบเซิร์ฟเวอร์ส่งขั้นล่า/เก็บ)
        if (this.accepted === true) {
          this.hunt = D;
          this.loot = 1;
        }
        return;
      case "sell-loot":
        this.accepted = true;
        this.hunt = D;
        this.loot = 1;
        this.sold = p;
        return;
      case "report-guild":
        this.accepted = true;
        this.hunt = D;
        this.loot = 1;
        this.sold = S;
        return;
      default:
        return;
    }
  }
}

/** ส่วนของบทสอนตามขั้นปัจจุบัน · รับเควสยังไม่ได้ = ส่วนเดียว "รับเควสกับมีนา" */
export function tutorialParts(step: TutorialStepId, t: TutorialTally): QuestPart[] {
  if (step === "join-guild" || (step === "return-town" && t.accepted === false)) {
    return [{ label: "รับเควสกับมีนา", done: false, now: true }];
  }
  const D = TUTORIAL_GOALS.defeat, S = TUTORIAL_GOALS.sell;
  const known = t.accepted === true;
  const part = (label: string, goal: number, unit: string, value: number | undefined): QuestPart => ({
    label, goal, unit, done: known && value !== undefined && value >= goal,
    ...(known && value !== undefined ? { progress: Math.min(goal, value) } : {}),
  });
  const parts: QuestPart[] = [
    part("สไลม์", D, "ตัว", t.hunt),
    part("เยลลี่", 1, "ชิ้น", t.loot),
    part("ขาย", S, "ชิ้น", t.sold),
    { label: "ส่งมีนา", done: false },
  ];
  if (!known) return parts;
  const now = parts.find((p) => !p.done);
  if (now) now.now = true;
  return parts;
}

/**
 * (G10.68) ขั้นเดินรวมกับงานถัดไป: ขั้นที่ผู้เล่นต้องทำจริงตอนนี้
 * ออกไปทุ่ง = ล่าสไลม์ (ล่าครบแล้ว = เก็บเยลลี่) · กลับเมือง = ขาย (ขายแล้ว = ส่งเควส · ยังไม่รับ = รับเควส) · ไม่รู้ยอด = ขั้นเดิม
 */
export function tutorialShownStep(step: TutorialStepId, t: TutorialTally): TutorialStepId {
  if (step === "go-field") return (t.hunt ?? 0) >= TUTORIAL_GOALS.defeat ? "collect-loot" : "hunt-slime";
  if (step === "return-town" && t.accepted === true) return (t.sold ?? 0) >= TUTORIAL_GOALS.sell ? "report-guild" : "sell-loot";
  if (step === "return-town" && t.accepted === false) return "join-guild";
  return step;
}

/** จุดหมายของปุ่มนำทางบทสอน: ขั้นเดินพาไปถึงงานถัดไปเลย (นำทางข้ามประตูให้เอง) ไม่หยุดแค่หน้าประตู · ไม่รู้ยอด = ประตูตามเซิร์ฟเวอร์ */
export function tutorialWalkTarget(e: TutorialEvent, t: TutorialTally): TutorialTarget | null {
  if (e.potionShopIntro === "active") return POTION_SHOP_INTRO_TARGET;
  if (e.step === "done") return e.target;
  const shown = tutorialShownStep(e.step, t);
  return shown === e.step ? e.target : TUTORIAL_TARGETS[shown];
}

/** คำแนะนำบนจอของขั้นเดินที่รวมกับงานถัดไปแล้ว */
const WALK_HINT: Readonly<Partial<Record<TutorialStepId, string>>> = {
  "hunt-slime": "เดินเข้าวงแสงที่ประตูทิศเหนือไปทุ่งใบอ่อน แล้วคลิกซ้ายที่สไลม์เพื่อโจมตี",
  "sell-loot": "ได้ของครบแล้ว เดินผ่านประตูเดิมกลับเมือง ไปขายเยลลี่ให้โทบี้ที่ตลาดกลาง",
};

/**
 * (G10.68) คำแนะนำบนจอเมื่อขั้นของเซิร์ฟเวอร์เปลี่ยน · shown = งานจริงที่คำแนะนำนี้พูดถึง
 * ฉากไม่ขึ้นประกาศซ้ำเมื่อ shown เท่าเดิม: เดินถึงทุ่งหรือถึงเมืองแล้วไม่มีข้อความใหม่
 */
export function tutorialHint(step: TutorialStepId, t: TutorialTally): { shown: TutorialStepId; text: string } {
  const shown = tutorialShownStep(step, t);
  return { shown, text: (shown !== step && WALK_HINT[shown]) || TUTORIAL_TEXT[shown].hint };
}

// ---------- เควสหลักตอน 2–6 ----------

/** ข้อความกรอบเควสของแต่ละตอน · ส่วน = ชื่อสั้นของเป้าหมายแต่ละข้อ (key ตามข้อมูลเควส) */
export const STORY_TEXT: Readonly<Record<string, { about: string; parts: Readonly<Record<string, string>> }>> = {
  ...Object.fromEntries(MAIN_QUEST_DATA.filter(q => "about" in q).map(q => [q.id, { about: "about" in q ? q.about : "", parts: Object.fromEntries(q.objectives.map(o => [o.key, o.kind === "kill" ? "ล่า" : "สำรวจ"])) }])),
  "main-return-02": {
    about: "มีนาให้ล่าเห็ดปุ๊กปิ๊ก Lv 2–3 ในทุ่งใบอ่อน แล้วถามไคข้างกิลด์ว่าทางลัดกลับเมืองใช้ได้ไหม",
    parts: { hunt: "เห็ด", "hear-return-route": "คุยไค" },
  },
  "main-return-03": {
    about: "ลูน่าให้ล่ากระต่ายใบอ่อน Lv 4–5 ในทุ่งใบอ่อน แล้วดูป้ายเก่าแถวนั้นว่าตรงกับแผนที่ในสมุดไหม",
    parts: { hunt: "กระต่าย", "inspect-front": "ป้ายเก่า" },
  },
  "main-return-04": {
    about: "มีนาให้ล่าปูหินลำธาร Lv 6–7 ในทุ่งใบอ่อน อ่านหลังป้ายเก่า แล้วดูทางอ้อมว่ากลับเมืองได้ไหม",
    parts: { hunt: "ปู", "inspect-back": "หลังป้าย", "survey-return": "ทางอ้อม" },
  },
  "main-return-05": {
    about: "มีนาให้ล่าด้วงลูกโอ๊ก Lv 8 ในทุ่งใบอ่อน แล้วเทียบต้นฉบับรายงานที่กิลด์ จะได้แก้ให้ครบ",
    parts: { hunt: "ด้วง", "compare-report": "เทียบรายงาน" },
  },
  "main-return-06": {
    about: "มีนาให้ล่ากอบลินฝึกหัด Lv 9 ในทุ่งใบอ่อน แล้วดูรายงานฉบับใหม่ที่กิลด์ว่าตรงกับที่เห็นไหม",
    parts: { hunt: "กอบลิน", "review-report": "ดูรายงาน" },
  },
};

type StoryObjective = (typeof MAIN_QUEST_DATA)[number]["objectives"][number];
const storyData = (id: string) => MAIN_QUEST_DATA.find((q) => q.id === id);
const objectiveGoal = (o: StoryObjective): number | undefined =>
  o.kind === "kill" ? (MAIN_QUEST_GOALS[o.goalParameter] ?? o.target.quantity) : undefined;

/** ชนิดของเป้าหมายข้อนี้ (kill interaction-confirm inspect-confirm) · ไม่มีในข้อมูล = undefined */
export function storyObjectiveKind(questId: string, key: string): string | undefined {
  if(questId===CLASS_POWER_ID)return key==="learn"?"interaction-confirm":key==="hunt"?"kill":"dummy-skill";
  if(questId==="smith-first-forge")return key==="hunt"?"kill":"interaction-confirm";
  return storyData(questId)?.objectives.find((o) => o.key === key)?.kind;
}

/** ข้อความกรอบของตอนนี้ · ตอนที่ไม่มีในตาราง = ประโยคจากเป้าหมายในข้อมูลเควส */
export function storyAbout(questId: string): string {
  if(questId===CLASS_POWER_ID)return `เรียนสกิลประจำอาชีพ ซ้อมกับหุ่น แล้วล่ากอบลินฝึกหัด ${CLASS_POWER_TARGET.quantity} ตัวก่อนกลับไปหานาเดีย`;
  if(questId==="smith-first-forge")return "เตรียมแร่ 1 วัสดุเสริม 8 และ 50 เหรียญ ให้บรอนตีของ Lv.10–14 หรืออาวุธฝึกอาชีพเป็น +1";
  const text = STORY_TEXT[questId]?.about;
  if (text) {
    const local=questId.startsWith("regional-")||questId.startsWith("survey-")?storyOffer(questId)?.recipient:undefined;
    return local?text.replace(/^(มีนา|ไค|ลูน่า)(?= ·)/,local):text;
  }
  const q = storyData(questId);
  if (!q) return "";
  return `ทำตามเป้าหมาย แล้วกลับไปส่งกับ${storyOffer(questId)?.recipient??shortName(mainQuestPoint(q.submitTo).label)}`;
}

/** ส่วนของเควสหลักตามสถานะจากเซิร์ฟเวอร์ · ข้อที่ผ่านแล้ว = ถูก · ข้อปัจจุบัน = ตัวเลขจากเซิร์ฟเวอร์ · ข้อถัดไป = ยังไม่ทำ */
export function storyParts(view: MainQuestView): QuestPart[] {
  if(view.questId===CLASS_POWER_ID){
    if(view.status==="locked"||view.status==="complete")return [];
    if(view.status==="available")return [{label:"รับเควสกับครูนาเดีย",done:false,now:true}];
    const keys=["learn","dummy","hunt"],labels=["เรียนสกิลแล้วให้ครูตรวจ","ใช้สกิลให้โดนหุ่นฝึก","ล่ากอบลินฝึกหัด Lv8–10"],at=view.status==="ready"?3:keys.indexOf(view.objective?.key??"");
    const parts:QuestPart[]=keys.map((key,i)=>({label:labels[i]!,done:i<at,...(i===at?{now:true}:{}),...(key==="hunt"?{goal:CLASS_POWER_TARGET.quantity,unit:"ตัว",progress:i<at?CLASS_POWER_TARGET.quantity:i===at?view.objective?.progress??0:0}:{})}));
    parts.push({label:"กลับไปส่งครูนาเดีย",done:false,...(at===3?{now:true}:{})});return parts;
  }
  if(view.questId==="smith-first-forge"){
    if(view.status==="locked"||view.status==="complete")return [];
    if(view.status==="available")return [{label:"รับเควสกับบรอน",done:false,now:true}];
    const p=view.forgePreparation,done=view.status==="ready",review=p?.reviewExisting;
    return [
      {label:"แร่ถ้ำผลึก",goal:1,progress:done||review?1:Math.min(1,p?.ore??0),done:done||!!review||(p?.ore??0)>=1},
      {label:"วัสดุเสริมใช้ปนกันได้",goal:8,progress:done||review?8:Math.min(8,p?.common??0),done:done||!!review||(p?.common??0)>=8},
      {label:review&&!done?"คุยบรอนทบทวนของที่ตีแล้ว":"ตีของหรืออาวุธฝึกอาชีพเป็น +1",done,...(!done?{now:true}: {})},
      {label:"ปิดร้านแล้วส่งบรอน",done:false,...(done?{now:true}: {})},
    ];
  }
  const q = storyData(view.questId);
  if (!q || view.status === "locked" || view.status === "complete") return [];
  if (view.status === "available") return [{ label: `รับเควสกับ${shortName(view.npc.label)}${view.npc.mapId==="town-01"?"หน้ากิลด์":""}`, done: false, now: true }];
  const names = STORY_TEXT[view.questId]?.parts ?? {};
  const at = view.status === "ready" ? q.objectives.length : q.objectives.findIndex((o) => o.key === view.objective?.key);
  const parts: QuestPart[] = q.objectives.map((o, i): QuestPart => {
    const label = names[o.key] ?? (o.kind === "kill" ? "ล่า" : "ตรวจ");
    const goal = objectiveGoal(o);
    const unit = o.kind === "kill" ? "ตัว" : undefined;
    const base: QuestPart = { label, done: at < 0 ? false : i < at, ...(goal !== undefined ? { goal } : {}), ...(unit ? { unit } : {}) };
    if (i === at && view.objective) {
      base.now = true;
      if (goal !== undefined) base.progress = Math.min(goal, Math.max(0, view.objective.progress));
    }
    return base;
  });
  // มีนากับลูน่ายืนหน้ากิลด์ทั้งคู่ (เทสต์ quest-boxes ตรวจตำแหน่งใน npcs.ts)
  parts.push({ label: `ส่ง${shortName(view.npc.label)}${view.npc.mapId==="town-01"?"หน้ากิลด์":""}`, done: false, ...(view.status === "ready" ? { now: true as const } : {}) });
  return parts;
}

// ---------- ชื่อที่ห้ามตัดกลางบรรทัด ----------

/** ภาษาไทยไม่มีช่องว่างระหว่างคำ เบราว์เซอร์จึงตัดบรรทัดกลางชื่อได้ (ครูนา|เดีย ตลาด|กลาง) · ชื่อคน มอน และที่ต้องอยู่บรรทัดเดียว */
const KEEP_NAMES: readonly string[] = [
  "ครูนาเดีย", "มีนา", "ลูน่า", "โทบี้", "สไลม์ใบไม้", "เห็ดปุ๊กปิ๊ก", "กระต่ายใบอ่อน", "ปูหินลำธาร", "ด้วงลูกโอ๊ก", "กอบลินฝึกหัด",
  "ตลาดกลาง", "ลานฝึก", "ป้ายเก่า", "ทางอ้อม", "ทางลัด", "“เลือกอาชีพ”", ...Object.values(TH.mapNames),
];
const KEEP = new RegExp(`(${[...KEEP_NAMES].sort((a, b) => b.length - a.length).join("|")}|\\(?Lv \\d+(?:–\\d+)?\\)?)`);

/** ตัดข้อความเป็นท่อน · keep = ห้ามตัดกลางท่อนนี้ (ต่อกันแล้วได้ข้อความเดิมทุกตัวอักษร) */
export function nameRuns(text: string): { text: string; keep: boolean }[] {
  return text.split(KEEP).map((s, i) => ({ text: s, keep: i % 2 === 1 })).filter((r) => r.text !== "");
}

// ---------- ข้อความในแถวล่าง ----------

/** ข้อความของส่วนหนึ่ง (ไม่รวมเครื่องหมายถูก) · ผ่านแล้ว = ชื่ออย่างเดียว · รู้ยอด = "สไลม์ 2/3" · ไม่รู้ = "สไลม์ 3 ตัว" */
export function partText(p: QuestPart): string {
  if (p.done || p.goal === undefined) return p.label;
  if (p.progress !== undefined) return `${p.label} ${p.progress}/${p.goal}`;
  return `${p.label} ${p.goal}${p.unit ? ` ${p.unit}` : ""}`;
}
