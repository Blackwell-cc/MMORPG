// (แชมป์ G10.60 · 23 ธ.ค. 2026) เครื่องหมายจุดหมายเควสหลัก
// (แชมป์ G10.64 · 25 ธ.ค. 2026) เลิกป้ายข้อความลอยทั้งหมด: เจ้าของเจอป้าย "ไค" "ลูน่า" ในเมืองและ "เห็ดปุ๊กปิ๊ก Lv2–3" กลางทุ่ง
// ลอยบนพื้นโดยไม่มีคน · จุดคุยทุกจุดเป็นคนที่ยืนอยู่จริง (npcs.ts) จึงใช้ ! / ? เหนือป้ายชื่อของคนนั้นอย่างเดียว
// จุดที่ไม่ใช่คน (ป้ายไม้ในทุ่ง ทางอ้อม ที่ล่ามอน) ไม่มีป้ายลอย: ใช้ปุ่มนำทาง กรอบเควส และแผนที่ย่อแทน
import { NPCS } from "@upclass/shared/data/npcs.ts";
import type { MainQuestPoint, MainQuestView } from "@upclass/shared/data/main-quests.ts";
import type { QuestMarkKind } from "./tutorial.ts";

/** จุดหมายห่างจากเท้า NPC ไม่เกินนี้ถือว่ายืนตรงตัว NPC (พิกเซลโลก) */
export const ON_NPC = 24;

export interface MarkerNpc {
  readonly id: string;
  readonly mapId: string;
  readonly x: number;
  readonly y: number;
  /** ชื่อบนป้าย "ชื่อ · หน้าที่" */
  readonly name: string;
}

export interface MainQuestMarker {
  /** ! (รับได้) / ? (อย่างอื่น) เหนือป้ายชื่อ NPC · คลิกแล้วเหมือนกดคุยเควสหลัก */
  mark?: { npcId: string; kind: QuestMarkKind };
}

/** NPC ที่ยืนตรงจุดหมายนี้ · undefined = จุดหมายไม่ใช่คน */
export function questPointNpc(point: MainQuestPoint, npcs: readonly MarkerNpc[]): string | undefined {
  return npcs.find((n) => n.mapId === point.mapId && Math.hypot(n.x - point.x, n.y - point.y) <= ON_NPC)?.id;
}

/** @param accept เควสหลักรอรับอยู่ (! ทอง) · false = ส่ง/ตรวจ (? เขียว) */
export function mainQuestMarker(point: MainQuestPoint, npcs: readonly MarkerNpc[], accept: boolean): MainQuestMarker {
  const npcId = questPointNpc(point, npcs);
  return npcId ? { mark: { npcId, kind: accept ? "accept" : "report" } } : {};
}

export interface QuestMapPin { id:string; x:number; y:number; mapId:string; kind:"accept"|"report"|"survey"; label:string; questId?:string }

/** One pin per location; keep the current route and tutorial choices ahead of other offers. */
export function questMapPins(view:MainQuestView|undefined, survey:MainQuestPoint|undefined, extra:readonly QuestMapPin[]=[]):QuestMapPin[] {
  const pins:QuestMapPin[]=[...extra];
  if(view?.canAccept||view?.canSubmit) pins.push({...view.npc,kind:view.canSubmit?"report":"accept",label:view.title,questId:view.questId});
  else if(view?.status==="active"&&view.objective&&view.objective.key!=="hunt"&&view.objective.key!=="dummy"&&questPointNpc(view.objective.target,NPCS))pins.push({...view.objective.target,kind:"report",label:view.title,questId:view.questId});
  for(const route of view?.routes??[]) if(route.marker) pins.push({...route.marker.point,kind:route.marker.kind,label:route.title,questId:route.questId});
  if(survey) pins.push({...survey,kind:"survey",label:survey.label,questId:view?.questId});
  const unique=new Map<string,QuestMapPin>();
  for(const pin of pins) {
    const key=pin.mapId+":"+pin.x+":"+pin.y;
    if(!unique.has(key))unique.set(key,pin);
  }
  return [...unique.values()];
}
