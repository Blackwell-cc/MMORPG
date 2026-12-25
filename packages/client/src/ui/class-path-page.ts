// (G5.84 แชมป์ 25 ธ.ค. 2026) หน้าเส้นทางอาชีพของ Novice: เปิดจากปุ่ม "เส้นทางอาชีพ" ในหน้าสกิล และหลังคุยกับครูนาเดีย (G10.65)
// Novice ซ้าย → Warrior / Archer / Mage ขวา · กดอาชีพ = ดูสายคลาส 2 → คลาส 3 ก่อนตัดสินใจ · "เลือกอาชีพนี้" ต้องกดยืนยันอีกครั้ง
// ส่ง C2S.changeJob ตัวเดิม (changeFirstClass) เซิร์ฟเวอร์ตัดสินผล · กรอบ ปุ่ม ฟอนต์ของหน้าเส้นทางอาชีพเดิม (CareerDialog · .wc-sheet)
import type { ChangeJobResult, StatBlock } from "@upclass/shared";
import type { FirstClass } from "@upclass/shared/data/novice.ts";
import { CareerDialog, button, type CareerContext } from "./career-dialog.ts";
import { el } from "./town-panels.ts";
import { worldArtUrl } from "../art/world/assets.ts";
import { changeJobText, choicePreview } from "../logic/novice-choice.ts";
import { CHOOSE_NOTE, IN_DEVELOPMENT, type ChooseState, type PathClass } from "../logic/class-path.ts";

export interface ClassPathDeps extends CareerContext {
  paths(): PathClass[];
  state(): ChooseState;
  /** ส่งคำขอเปลี่ยนอาชีพ · false = ส่งไม่ได้ (หลุดการเชื่อมต่อ) */
  choose(job: FirstClass): boolean;
  goToTrainer(): void;
  /**
   * (G15.49) ภาพ Novice ของผู้เล่นภาพเดียวกับหน้าตัวละคร (ตัวละครตัวเองกับชุดที่สวม · world.outfitPortrait) ·
   * ให้เฉพาะตอนยังเป็น Novice: อาชีพอื่นไม่มีภาพ Novice ของตัวเอง ช่องซ้ายเหลือแค่ตัวหนังสือเหมือนเดิม
   */
  portrait?(): string | undefined;
}

const art = (import.meta.env?.BASE_URL ?? "/") + "art/";
/** ภาพที่มีอยู่แล้วของหน้าเส้นทางอาชีพเดิม · Mage ยังไม่มีภาพ */
// (G9.100) ภาพตัวฐาน Warrior: ที่อยู่เดียวกับหน้าเกม (WORLD_ART.idle) ไบต์เดียวกับ v109-base.png เดิม = ได้จากแคช ไม่โหลดซ้ำ
const PORTRAIT: Partial<Record<FirstClass, string>> = { warrior: worldArtUrl("idle"), archer: art + "archer-career/archer.webp" };
/** C17 ใน data/Town/trainer.md คำต่อคำ: ระหว่างรอผลจากเซิร์ฟเวอร์ */
const CHECKING = "กำลังตรวจสอบอาชีพของคุณ";

const style = `
.cp-host{position:absolute;font:500 16px Prompt,Tahoma,sans-serif}
.cp-map{display:grid;grid-template-columns:330px 1fr;gap:26px 46px;padding:26px 30px;height:100%;box-sizing:border-box}
.cp-novice,.cp-profile{background:#153e42;color:#fff2d4;border:2px solid #a46c45;border-radius:13px;padding:24px;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:10px}
.cp-novice small,.cp-profile small,.cp-class small{color:#efc783;font-weight:bold;letter-spacing:.06em}
.cp-novice h3{font-size:34px}
/* (G15.49) ภาพ Novice ช่องซ้าย: กล่องขนาดเดียวกับภาพ Warrior / Archer ในการ์ดขวา (กว้าง 190 สูงเท่าการ์ด ~210) ตัวละครจึงขนาดเท่ากัน */
.cp-novice .cp-face{width:190px;height:210px;align-self:center}
.cp-classes{display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:18px;min-height:0}
.cp-class{display:flex;align-items:center;gap:22px;padding-right:20px;border-radius:13px;border:2px solid #a46c45;background:#fff5df;box-shadow:0 3px #80653b33;overflow:hidden}
.cp-class small{color:#8a5a26}
.cp-class h3{font-size:26px}
.cp-class p{color:#41524f;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.cp-class .cp-text{flex:1}
.cp-face{position:relative;overflow:hidden;width:190px;height:100%;flex:none;background:#153e42;display:grid;place-items:center;color:#efc783;font-weight:bold}
.cp-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.cp-class button,.cp-choose button.cp-go{color:#312616;border:1px solid #ba8841;background:linear-gradient(#ffe7a5,#daaa54)}
.cp-detail{display:grid;grid-template-columns:380px 1fr;gap:24px;padding:24px;height:100%;box-sizing:border-box}
.cp-profile .cp-face{width:100%;height:250px;border-radius:11px;background:#0e2e31}
.cp-profile pre{margin:0;font:inherit;font-size:15px;white-space:pre-wrap;color:#ffe9bd}
.cp-right{display:flex;flex-direction:column;gap:16px;min-height:0}
.cp-right h3{font-size:24px}
.cp-branches{display:grid;gap:14px;overflow:auto}
.cp-branch{display:grid;grid-template-columns:1fr 34px 1fr;align-items:stretch;gap:8px}
.cp-step{border:1px solid #ac8b55;border-radius:12px;background:#fff5df;padding:12px 16px}
.cp-step small{color:#8a5a26;font-weight:bold}
.cp-step b{display:block;font-size:20px}
.cp-step p{font-size:15px;color:#41524f;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.cp-arrow{align-self:center;text-align:center;font-size:26px;color:#966832}
.cp-soon{border:1px dashed #ac8b55;border-radius:12px;padding:30px;text-align:center;font-size:22px;color:#6b5a3d;background:#fff5df}
.cp-choose{margin-top:auto;display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-top:2px solid #b59560;padding-top:16px}
.cp-choose span{flex:1;min-width:240px;font-weight:600}
.wc-compact .cp-map,.wc-compact .cp-detail{grid-template-columns:1fr;height:auto}
.wc-compact .cp-classes{grid-template-rows:repeat(3,minmax(150px,auto))}
.wc-compact .cp-branch{grid-template-columns:1fr}
.wc-compact .cp-arrow{transform:rotate(90deg)}
`;

function face(parent: HTMLElement, job: FirstClass | "novice", label: string, src = job === "novice" ? undefined : PORTRAIT[job]) {
  const box = el("div", "cp-face", parent);
  box.setAttribute("aria-hidden", "true");
  if (src) {
    const img = el("img", "", box);
    img.alt = "";
    img.draggable = false;
    img.src = src;
  } else box.textContent = label;
}

export class ClassPathPage extends CareerDialog<PathClass> {
  private confirming: FirstClass | undefined;
  private waiting = false;
  private status: HTMLElement | undefined;
  private chooseRow: HTMLElement | undefined;

  constructor(host: HTMLElement, private readonly deps: ClassPathDeps) {
    // หน้าต่างนี้อยู่ใต้ body ตรง ๆ (ไม่ได้อยู่ในหน้าสกิลที่ตั้งฟอนต์ไว้): ครอบด้วยกล่องที่ตั้งฟอนต์ของเกม
    super(el("div", "cp-host", host), deps, "เส้นทางอาชีพ");
    if (!host.querySelector("style.cp-theme")) el("style", "cp-theme", host).textContent = style;
  }

  protected map(focus?: string) {
    this.current = undefined;
    this.confirming = undefined;
    this.title.textContent = "เส้นทางอาชีพ";
    this.note.textContent = "กดอาชีพเพื่อดูสายถัดไปก่อนตัดสินใจ";
    this.backBtn.textContent = "ปิด";
    this.content.replaceChildren();
    const map = el("div", "cp-map", this.content);
    const novice = el("article", "cp-novice", map);
    novice.dataset.career = "novice";
    const me = this.deps.portrait?.();
    if (me) face(novice, "novice", "Novice", me);
    el("small", "", novice).textContent = "NOVICE";
    el("h3", "", novice).textContent = "Novice";
    el("p", "", novice).textContent = this.deps.growth()?.jobId === "novice" ? "อาชีพปัจจุบัน" : "อาชีพเริ่มต้น";
    const list = el("div", "cp-classes", map);
    for (const job of this.deps.paths()) {
      const card = el("article", "cp-class", list);
      card.dataset.career = job.id;
      face(card, job.id, job.english);
      const text = el("div", "cp-text", card);
      el("small", "", text).textContent = job.english.toUpperCase();
      el("h3", "", text).textContent = job.name;
      el("p", "", text).textContent = job.text ?? IN_DEVELOPMENT;
      const view = button(card, "ดูสายถัดไป  ›", () => this.detail(job));
      view.setAttribute("aria-label", "ดูสายถัดไปของ " + job.name);
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + (focus ?? "warrior") + '"] button');
    target?.focus({ preventScroll: true });
  }

  private detail(job: PathClass) {
    this.current = job;
    this.confirming = undefined;
    this.title.textContent = "เส้นทางอาชีพ　·　" + job.name;
    this.note.textContent = "ดูสายถัดไปได้โดยไม่เปลี่ยนอาชีพ";
    this.backBtn.textContent = "กลับสู่เส้นทางอาชีพ";
    this.content.replaceChildren();
    const page = el("div", "cp-detail", this.content);
    page.dataset.career = job.id;
    const side = el("article", "cp-profile", page);
    face(side, job.id, job.english);
    el("small", "", side).textContent = job.english.toUpperCase();
    el("h3", "", side).textContent = job.name;
    if (job.text) el("p", "", side).textContent = job.text;
    const p = this.deps.player(), g = this.deps.growth();
    if (p) el("pre", "", side).textContent = choicePreview(job.id, p.level, g?.statsAdded as Partial<StatBlock> | undefined);
    const right = el("section", "cp-right", page);
    el("h3", "", right).textContent = "สายถัดไป";
    if (!job.branches.length) el("div", "cp-soon", right).textContent = IN_DEVELOPMENT;
    else {
      const list = el("div", "cp-branches", right);
      for (const b of job.branches) {
        const row = el("div", "cp-branch", list);
        row.dataset.branch = b.second.id;
        this.step(row, b.second);
        el("div", "cp-arrow", row).textContent = "›";
        if (b.third) this.step(row, b.third);
        else el("div", "cp-step cp-soon", row).textContent = IN_DEVELOPMENT;
      }
    }
    this.chooseRow = el("div", "cp-choose", right);
    this.renderChoose();
    this.refresh();
  }

  private step(parent: HTMLElement, job: { tier: number; name: string; english: string; text?: string }) {
    const box = el("div", "cp-step", parent);
    el("small", "", box).textContent = "คลาส " + job.tier + " · " + job.english;
    el("b", "", box).textContent = job.name;
    if (job.text) el("p", "", box).textContent = job.text;
  }

  private renderChoose() {
    const row = this.chooseRow, job = this.current;
    if (!row || !job) return;
    row.replaceChildren();
    this.status = el("span", "", row);
    if (this.waiting) {
      this.status.textContent = CHECKING;
      return;
    }
    const state = this.deps.state();
    if (state === "trainer") {
      this.status.textContent = CHOOSE_NOTE.trainer;
      button(row, "ไปหาครูนาเดีย  ›", () => { this.close(); this.deps.goToTrainer(); }).classList.add("cp-go");
      return;
    }
    if (state !== "ready") {
      this.status.textContent = CHOOSE_NOTE[state];
      button(row, "เลือกอาชีพนี้", () => {}).disabled = true;
      return;
    }
    if (this.confirming !== job.id) {
      button(row, "เลือกอาชีพนี้", () => { this.confirming = job.id; this.renderChoose(); }).classList.add("cp-go");
      return;
    }
    this.status.textContent = "ยืนยันเลือก " + job.name + " ใช่ไหม";
    button(row, "ยืนยัน", () => {
      if (!this.deps.choose(job.id)) { this.confirming = undefined; this.renderChoose(); this.status!.textContent = changeJobText({ ok: false, reason: "save-error" }); return; }
      this.waiting = true;
      this.renderChoose();
    }).classList.add("cp-go");
    button(row, "ยกเลิก", () => { this.confirming = undefined; this.renderChoose(); });
  }

  /** ผลจากเซิร์ฟเวอร์ (สำเร็จ = ฉากโหลดใหม่เองตามเดิม) */
  result(e: Pick<ChangeJobResult, "ok" | "reason">) {
    if (!this.waiting) return;
    this.waiting = false;
    this.confirming = undefined;
    this.renderChoose();
    if (this.status) this.status.textContent = changeJobText(e);
  }

  /** เปิดหน้าเส้นทางอาชีพ · job = เปิดที่อาชีพนั้นเลย */
  show(job?: FirstClass) {
    if (!this.isOpen) this.open();
    const pick = job && this.deps.paths().find((p) => p.id === job);
    if (pick) this.detail(pick);
  }

  /** สถานะปุ่มเปลี่ยน (คุยกับครูแล้ว · ขึ้นเลเวล) วาดปุ่มใหม่ */
  update() {
    if (this.isOpen && this.current) this.renderChoose();
  }
}
