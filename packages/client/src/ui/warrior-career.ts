// G5.24 · V52 แบบ A และสมุด V53 แยกการดูข้อมูลออกจากการเปลี่ยนอาชีพและการใช้แต้ม
import { SKILLS, type SkillKind } from "@upclass/shared/data/growth.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { rankOf } from "../logic/skill-tree.ts";
import type { GrowthView } from "../view/renderer.ts";
import { keepInside } from "./shop-d2.ts";
import { el } from "./town-panels.ts";
import { advancedSkills } from "./warrior-career-data.ts";
import { careerStyle } from "./warrior-career-style.ts";

type ClassId = "warrior" | keyof typeof advancedSkills;
interface Career {
  id: ClassId;
  name: string;
  english: string;
  tier: 1 | 2 | 3;
  from?: ClassId;
  role: string;
  summary: string;
}
const jobs: Career[] = [
  { id: "warrior", name: "นักรบ", english: "Warrior", tier: 1, role: "ดาบและโล่", summary: "กวาดดาบใส่ศัตรูเป็นกลุ่ม สลับใช้โล่ขัดจังหวะและเปิดทางให้ตัวเอง" },
  { id: "blade", name: "อัศวินคมดาบ", english: "Blade Knight", tier: 2, from: "warrior", role: "โจมตีต่อเนื่อง", summary: "พุ่งตัดแนวศัตรูแล้วหมุนดาบกวาดฝูง ต่อคอมโบได้ขณะเคลื่อนที่" },
  { id: "master", name: "จ้าวคมดาบ", english: "Swordmaster", tier: 3, from: "blade", role: "ปิดฉากรวดเร็ว", summary: "ใช้คมคู่ฟันรัวทั่วแนวหน้า แล้วปิดฉากศัตรูเลือดหนาด้วยการโจมตีหนัก" },
  { id: "paladin", name: "พาลาดิน", english: "Paladin", tier: 2, from: "warrior", role: "แนวหน้าป้องกัน", summary: "ดึงศัตรูเข้าหาตัว ยกโล่รับแรงปะทะ แล้วกวาดทั้งฝูงด้วยคมแสง" },
  { id: "royal", name: "พาลาดินหลวง", english: "Royal Paladin", tier: 3, from: "paladin", role: "พิทักษ์ปาร์ตี้", summary: "ยืนรับแรงโจมตีแทนเพื่อน รวบศัตรูไว้ในวงแล้วปล่อยแสงกวาดล้าง" },
];
// เงื่อนไขตัวอย่าง V52 เท่านั้น ไม่ใช่เกณฑ์อนุมัติเลื่อนอาชีพของเซิร์ฟเวอร์
const levels = ["", "อาชีพปัจจุบัน", "ตัวละคร Lv. 50 · อาชีพ Lv. 50", "ตัวละคร Lv. 80 · อาชีพ Lv. 50"];
const filters = { all: "ทั้งหมด", active: "กดใช้", buff: "บัฟ", passive: "ติดตัว" };
interface CareerDeps {
  player(): { name: string; level: number } | undefined;
  growth(): GrowthView | undefined;
  effect(id: string, rank: number): string;
  select(id: string): void;
}

function button(parent: HTMLElement, title: string, click: () => void) {
  const btn = el("button", "", parent);
  btn.type = "button";
  btn.textContent = title;
  btn.onclick = click;
  return btn;
}

function profile(parent: HTMLElement, job: Career) {
  parent.dataset.career = job.id;
  el("div", "wc-face", parent).setAttribute("aria-hidden", "true");
  const body = el("div", "wc-bio", parent);
  el("small", "", body).textContent = job.english.toUpperCase();
  el("h3", "", body).textContent = job.name;
  el("span", "wc-role", body).textContent = job.role;
  el("p", "", body).textContent = job.summary;
  return body;
}

export class WarriorCareer {
  private readonly dialog: HTMLDialogElement;
  private readonly sheet: HTMLElement;
  private readonly title: HTMLElement;
  private readonly info: HTMLElement;
  private readonly content: HTMLElement;
  private readonly note: HTMLElement;
  private readonly backBtn: HTMLButtonElement;
  private current?: Career;

  constructor(host: HTMLElement, private readonly deps: CareerDeps) {
    this.dialog = el("dialog", "wc-dialog", host);
    this.dialog.setAttribute("aria-label", "เส้นทางอาชีพนักรบ");
    keepInside(this.dialog);
    el("style", "", this.dialog).textContent = careerStyle;
    this.sheet = el("div", "wc-sheet", this.dialog);
    const top = el("header", "", this.sheet);
    this.title = el("h2", "", top);
    this.info = el("span", "", top);
    button(top, "×", () => this.close()).setAttribute("aria-label", "กลับสู่ผังสกิล");
    this.content = el("div", "wc-body", this.sheet);
    const bottom = el("footer", "", this.sheet);
    this.note = el("span", "", bottom);
    this.backBtn = button(bottom, "", () => this.back());
    this.dialog.oncancel = e => { e.preventDefault(); this.back(); };
  }

  get isOpen() { return this.dialog.open; }

  layout() {
    if (!this.isOpen) return;
    // Keep the exact 1500 × 876 board proportions on wide screens. Narrow screens reflow in CSS.
    const scale = Math.min(1, (innerWidth - 32) / 1500, (innerHeight - 32) / 876);
    const compact = scale < 0.67;
    this.sheet.classList.toggle("wc-compact", compact);
    this.sheet.style.zoom = String(compact ? 1 : scale);
  }

  open() {
    this.dialog.showModal();
    this.layout();
    this.map();
    this.refresh();
  }

  close() {
    if (this.isOpen) this.dialog.close();
    this.current = undefined;
  }

  back() {
    if (this.current) this.map(this.current.id);
    else this.close();
  }

  refresh() {
    if (!this.isOpen) return;
    const p = this.deps.player(), g = this.deps.growth();
    this.info.textContent = [p && p.name, p && "ตัวละคร Lv. " + p.level, g && "อาชีพ Lv. " + g.jobLevel].filter(Boolean).join("　·　");
    if (this.current?.id !== "warrior") return;
    for (const row of this.content.querySelectorAll<HTMLElement>("[data-study]")) {
      const id = row.dataset.study!;
      const rank = g?.skillRanks ? rankOf(g.skillRanks, id) : 0;
      row.querySelector("button")!.textContent = (rank ? "Lv. " + rank : "ดูในผัง") + "  ›";
      row.querySelector("p")!.textContent = this.deps.effect(id, rank);
    }
  }

  private map(focus: ClassId = "warrior") {
    this.current = undefined;
    this.title.textContent = "เส้นทางอาชีพนักรบ";
    this.note.textContent = "เลือกดูสกิลของแต่ละอาชีพได้จากปุ่มใต้คำอธิบาย · ระดับที่ใช้เลื่อนคลาสเป็นตัวอย่าง";
    this.backBtn.textContent = "กลับสู่ผังสกิล";
    this.content.replaceChildren();
    const map = el("div", "wc-map", this.content);
    for (const tier of [1, 2, 3]) {
      const head = el("div", "wc-tier", map);
      head.textContent = "คลาส " + tier;
      el("small", "", head).textContent = levels[tier]!;
    }
    for (const job of jobs) {
      const card = el("article", "wc-card", map);
      el("div", "wc-mobile-tier", card).textContent = "คลาส " + job.tier + " · " + levels[job.tier];
      const body = profile(card, job);
      const view = button(body, "ดูสกิลทั้งหมด   ›", () => this.book(job));
      view.setAttribute("aria-label", "ดูสกิลทั้งหมดของ" + job.name);
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    target.scrollIntoView({block: "nearest"});
  }

  private book(job: Career) {
    this.current = job;
    this.title.textContent = "สกิล" + job.name;
    this.note.textContent = job.from ? "ตัวอย่างสกิลประจำอาชีพ · ยังอยู่ระหว่างออกแบบ" : "แสดงระดับที่ยืนยันแล้ว · เลือกสกิลเพื่อกลับไปดูรายละเอียดในผังนักรบ";
    this.backBtn.textContent = "กลับสู่เส้นทางอาชีพ";
    this.content.replaceChildren();
    this.content.scrollTop = 0;
    const directory = el("div", "wc-directory", this.content);
    const side = el("article", "wc-profile", directory);
    profile(side, job);
    const parent = jobs.find(j => j.id === job.from);
    el("div", "wc-parent", side).textContent = "คลาส " + job.tier + (parent ? " · ต่อจาก" + parent.name : "");
    el("p", "", side).textContent = levels[job.tier]!;
    const book = el("div", "wc-book", directory);
    const bar = el("div", "wc-filters", book);
    const entries = el("div", "wc-entries", book);
    entries.tabIndex = 0;
    entries.setAttribute("role", "region");
    entries.setAttribute("aria-label", "รายการสกิล");
    const abilities = job.id === "warrior" ? SKILLS.filter(s => s.id.startsWith("warrior.")) : advancedSkills[job.id];
    for (const skill of abilities) {
      const row = el("div", "wc-ability", entries);
      row.dataset.kind = skill.kind;
      const icon = el("i", "wc-icon", row);
      icon.setAttribute("aria-hidden", "true");
      const desc = el("div", "", row);
      el("b", "", desc).textContent = skill.name;
      el("span", "wc-kind", desc).textContent = filters[skill.kind];
      const effect = el("p", "", desc);
      if ("tile" in skill) {
        icon.classList.add("wc-advanced");
        icon.style.backgroundPosition = (skill.tile % 6) * 20 + "% " + Math.floor(skill.tile / 6) * 25 + "%";
        effect.textContent = skill.effect;
      } else {
        row.dataset.study = skill.id;
        icon.style.backgroundImage = 'url("' + skillArt(skill.id) + '")';
        button(row, "ดูในผัง  ›", () => { this.close(); this.deps.select(skill.id); });
      }
    }
    for (const key of Object.keys(filters) as (SkillKind | "all")[]) {
      const count = abilities.filter(s => key === "all" || s.kind === key).length;
      const tab = button(bar, filters[key] + "　" + count, () => {
        for (const child of bar.children) child.setAttribute("aria-pressed", String(child === tab));
        for (const row of entries.querySelectorAll<HTMLElement>(".wc-ability")) row.hidden = key !== "all" && row.dataset.kind !== key;
        entries.scrollTop = 0;
      });
      tab.setAttribute("aria-pressed", String(key === "all"));
      tab.disabled = !count;
    }
    this.refresh();
    bar.querySelector("button")?.focus({preventScroll: true});
  }
}
