// (G10.67 G10.68 แชมป์ 25 ธ.ค. 2026 · เจ้าของสั่งหลังลองเล่นรอบ 4) กล่องเควสขวาจอ: เควสละหนึ่งกล่อง ปุ่มนำทางอยู่ในกล่องของเควสนั้น
// - แตะตัวกล่อง = เปิดสมุดเควสเหมือนเดิม · กดปุ่มในกล่อง = นำทาง/คุย/หยุดนำทาง ของเควสนั้นเท่านั้น
// - ปุ่มกล่องกับปุ่มนำทางเป็นพี่น้องกัน (ปุ่มซ้อนในปุ่มไม่ได้) ปุ่มนำทางลอยมุมขวาบน ชื่อเควสเว้นที่ให้ (.has-go)
// - ทั้งสองปุ่มกันคลิกไม่ให้ทะลุไปเดิน/ตีในเกม · ใช้กรอบ ไอคอน และสีปุ่มเดิมของ HUD (v71) ไม่มีภาพใหม่
import { tapWords } from "../../logic/touch-text.ts";
import { nameRuns, partText } from "../../logic/quest-box.ts";
import { TH } from "../../logic/text-th.ts";
import type { QuestLine } from "../../view/renderer.ts";
import { QUEST_UI, questArt } from "../ui/v71-art.ts";

export interface QuestBoxActions {
  /** แตะตัวกล่อง: เปิดสมุดเควส */
  open(): void;
  /** กดปุ่มของกล่องลำดับนี้ (ตัวกดอ่านปุ่มล่าสุดของกล่องนั้นเอง) */
  press(index: number): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = cls;
  parent?.append(node);
  return node;
};

/** กดปุ่มของ HUD แล้วเกมต้องไม่นับเป็นการกดเมาส์ (เหมือนปุ่มอื่นของ HUD) */
const keepClickFromGame = (node: HTMLElement) => {
  node.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  node.addEventListener("pointerdown", (e) => e.stopPropagation());
};

/**
 * คีย์วาดใหม่ · (G10.19) ชื่อ เป้าหมาย และหน่วยอยู่ในคีย์ด้วย: ขั้นบทสอนติดกันที่เป็น 0 / 1 ทั้งคู่ยังเปลี่ยนข้อความ (V110)
 * (G15.41) fresh · (G10.67 G10.68) ข้อความยาว ส่วน และป้ายปุ่มของแต่ละกล่อง (ตัวกดของปุ่มไม่อยู่ในคีย์)
 */
export function questBoxKey(lines: readonly QuestLine[]): string {
  return JSON.stringify(lines.map((l) => [l.questId, l.title, l.objective, l.progress, l.goal, l.completed, l.unit ?? "", l.fresh ? 1 : 0, l.about ?? "", l.parts ?? [], l.guide ? [l.guide.label, l.guide.walking] : 0]));
}

/**
 * กล่องของเควสหนึ่ง · v71: หัวเรื่อง + ไอคอนประกาศ
 * (G10.68) มีข้อความยาว: ข้อความคงที่ทั้งเควส + แถวส่วนของเควส (ตัวเลข เครื่องหมายถูก ส่วนที่ต้องทำตอนนี้ตัวหนา)
 * ภารกิจแบบเดิม (ไม่มี about): บรรทัดเป้าหมาย + เครื่องหมายถูก "สำเร็จ" หรือ "0 / 1" (quest-ui-v71.md)
 */
export function questBox(q: QuestLine, index: number, act: QuestBoxActions): HTMLElement {
  const box = el("div", "ahud-qbox");
  box.dataset.quest = q.questId;
  box.classList.toggle("has-go", !!q.guide);
  box.classList.toggle("walking", !!q.guide?.walking);
  const card = el("button", q.about ? "ahud-tracker ahud-quest about" : "ahud-tracker ahud-quest", box);
  card.type = "button";
  card.setAttribute("aria-label", `${TH.town.trackerOpen} · ${q.title}`);
  keepClickFromGame(card);
  card.addEventListener("click", () => act.open());
  const title = el("div", "ahud-tracker-title", card);
  if (q.fresh) {
    // (G15.41 แชมป์ 25 ธ.ค. 2026) เควสที่เพิ่งขึ้นเอง: ป้าย NEW แทนไอคอนประกาศ (ข้างไอคอนจะดันชื่อจนถูกตัด) · สูงไม่เกินไอคอน แถวจึงสูงเท่าเดิม
    el("i", "ahud-new", title).textContent = TH.town.questNew;
  } else {
    const notice = el("img", "", title);
    notice.alt = "";
    notice.src = questArt(QUEST_UI.notice);
  }
  el("span", "", title).textContent = q.title;
  if (q.about) {
    // ชื่อคน มอน และที่ไม่ถูกตัดกลางบรรทัด
    const about = el("p", "ahud-quest-about", card);
    for (const r of nameRuns(q.about)) {
      if (r.keep) el("span", "keep", about).textContent = r.text;
      else about.append(r.text);
    }
    if (q.parts?.length) {
      const row = el("div", "ahud-quest-parts", card);
      for (const p of q.parts) {
        const part = el("span", p.done ? "done" : p.now ? "now" : "", row);
        if (p.done) {
          const check = el("img", "", part);
          check.alt = "";
          check.src = questArt(QUEST_UI.check);
        }
        part.append(partText(p));
      }
    }
  } else {
    const row = el("div", q.completed ? "ahud-tracker-line done" : "ahud-tracker-line", card);
    el("span", "", row).textContent = tapWords(q.objective);
    const status = el("b", "", row);
    if (q.completed) {
      const check = el("img", "", status);
      check.alt = "";
      check.src = questArt(QUEST_UI.check);
    }
    status.append(q.completed ? TH.town.questDone : TH.town.questProgress(q.progress, q.goal) + (q.unit ? ` ${q.unit}` : ""));
    row.dataset.quest = q.questId;
  }
  if (q.guide) {
    // (แชมป์ G10.19) สีเดียวกับปุ่มยืนยันในกล่องสนทนา · (G10.67) กำลังนำทาง = ปุ่มสีน้ำตาล "หยุดนำทาง" และกล่องเรืองขึ้น
    const go = el("button", q.guide.walking ? "ahud-quest-go walking" : "ahud-quest-go", box);
    go.type = "button";
    go.textContent = q.guide.label;
    keepClickFromGame(go);
    go.addEventListener("click", () => act.press(index));
  }
  return box;
}
