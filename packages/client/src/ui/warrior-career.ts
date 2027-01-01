import { CareerDialog, button, lockSign, withLock, type CareerContext } from "./career-dialog.ts";
import "./archer-career.css";
import { el } from "./town-panels.ts";
// G5.24 · V52 แบบ A และสมุด V53 แยกการดูข้อมูลออกจากการเปลี่ยนอาชีพและการใช้แต้ม
import { SKILLS, type SkillKind } from "@upclass/shared/data/growth.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { warriorPortraits } from "./warrior-career-style.ts";
import { rankOf } from "../logic/skill-tree.ts";
import { advancedSkills, warriorRequirements } from "./warrior-career-data.ts";
import { NOT_OPEN_MAP, firstClassNote, type PathJob } from "../logic/class-path.ts";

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
  { id: "berserker", name: "นักรบคลั่ง", english: "Berserker", tier: 2, from: "warrior", role: "ขวานคู่โจมตีต่อเนื่อง", summary: "พุ่งเข้ากลางฝูง สลับฟันด้วยขวานคู่เพื่อสะสมแรง ก่อนกวาดศัตรูรอบตัว" },
  { id: "fenrir", name: "ราชันเฟนริร์", english: "Fenrir King", tier: 3, from: "berserker", role: "ไล่ล่าทำลายแนว", summary: "ขวานเพลิงคู่ทิ้งสะเก็ดไฟใส่ศัตรูที่อยู่ชิดกัน เมื่อโค่นเป้าหมายได้ก็ไล่ล่าตัวถัดไปทันที" },
  { id: "lionKnight", name: "อัศวินราชสีห์", english: "Lion Knight", tier: 2, from: "warrior", role: "ดาบใหญ่และโล่", summary: "กระโดดปักโล่เปิดเกราะ รวบศัตรูด้วยเสียงคำราม แล้วปักดาบระเบิดพื้น" },
  { id: "marshal", name: "จอมทัพราชสีห์", english: "Lionheart Marshal", tier: 3, from: "lionKnight", role: "บัญชาการแนวหน้า", summary: "ตั้งโล่คุ้มกันเพื่อนร่วมทีม รวมศัตรูไว้ตรงหน้าแล้วสวนกลับด้วยดาบใหญ่" },
];
/** (G5.84) ข้อมูลสายนักรบให้หน้าเส้นทางอาชีพของ Novice (ui/class-path-page.ts) */
export const WARRIOR_PATH: readonly PathJob[] = jobs.map((j) => ({ id: j.id, name: j.name, english: j.english, tier: j.tier, ...(j.from ? { from: j.from } : {}), text: j.summary }));
// เงื่อนไขตัวอย่าง V52 เท่านั้น ไม่ใช่เกณฑ์อนุมัติเลื่อนอาชีพของเซิร์ฟเวอร์
const filters = { all: "ทั้งหมด", active: "กดใช้", buff: "บัฟ", passive: "ติดตัว" };
interface CareerDeps extends CareerContext {
  effect(id: string, rank: number): string;
  /** กดสกิลคลาส 1 ในสมุด = ดูในผังสกิล · ไม่มี (หน้าเลือกอาชีพ) = ไม่มีปุ่ม */
  select?(id: string): void;
}

function cover(parent: HTMLElement, job: Career) {
  parent.dataset.career = job.id;
  const scene = el("div", "ac-cover", parent);
  scene.setAttribute("aria-hidden", "true");
  if (job.id === "warrior") {
    el("div", "wc-face", scene);
  } else {
    const image = el("img", "wc-hero", scene);
    image.alt = "";
    image.src = warriorPortraits[job.id];
  }
  lockSign(scene, job.tier);
}

function profile(parent: HTMLElement, job: Career) {
  cover(parent, job);
  const body = el("div", "wc-bio", parent);
  el("small", "", body).textContent = job.english.toUpperCase();
  el("h3", "", body).textContent = job.name;
  el("span", "wc-role", body).textContent = job.role;
  el("p", "", body).textContent = job.summary;
}

export class WarriorCareer extends CareerDialog<Career> {
  constructor(host: HTMLElement, private readonly deps: CareerDeps) {
    super(host, deps, "เส้นทางอาชีพนักรบ");
  }

  private level(tier: 1 | 2 | 3) {
    if (tier === 1) return firstClassNote(this.deps.growth()?.jobId, "warrior");
    const level = warriorRequirements[tier];
    return `ตัวละคร Lv. ${level} · อาชีพ Lv. ${level}`;
  }

  override refresh() {
    super.refresh();
    if (!this.isOpen) return;
    const g = this.deps.growth();
    if (this.current?.id !== "warrior") return;
    for (const row of this.content.querySelectorAll<HTMLElement>("[data-study]")) {
      const id = row.dataset.study!;
      const rank = g?.skillRanks ? rankOf(g.skillRanks, id) : 0;
      const view = row.querySelector("button");
      if (view) view.textContent = (rank ? "Lv. " + rank : "ดูในผัง") + "  ›";
      row.querySelector("p")!.textContent = this.deps.effect(id, rank);
    }
  }

  protected map(focus: ClassId = "warrior") {
    this.current = undefined;
    this.title.textContent = "เส้นทางอาชีพนักรบ";
    this.foot("เลือกตัวละครเพื่อดูสกิล · " + NOT_OPEN_MAP, "กลับสู่ผังสกิล", true);
    this.content.replaceChildren();
    const map = el("div", "wc-map ac-map", this.content);
    for (const tier of [1, 2, 3]) {
      const head = el("div", "wc-tier", map);
      head.textContent = "คลาส " + tier;
      lockSign(head, tier);
    }
    for (const job of jobs) {
      const card = el("article", "wc-card ac-card", map);
      card.dataset.tier = String(job.tier);
      cover(card, job);
      const body = el("div", "ac-label", card);
      const wolf = job.id === "berserker" || job.id === "fenrir";
      el("small", "", body).textContent = job.tier === 1 ? this.level(1) : wolf ? "สายหมาป่า" : "สายราชสีห์";
      el("h3", "", body).textContent = job.name;
      el("strong", "", body).textContent = job.english;
      const tag = el("span", "wc-mobile-tier", body);
      tag.textContent = "คลาส " + job.tier;
      lockSign(tag, job.tier);
      if (job.tier !== 1) {
        const level = warriorRequirements[job.tier];
        el("span", "wc-requirement", body).textContent = `Lv. ${level} · Job Lv. ${level}`;
      }
      const view = button(body, "ดูสกิลทั้งหมด   ›", () => this.book(job));
      view.setAttribute("aria-label", withLock("ดูสกิลทั้งหมดของ" + job.name, job.tier));
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    if (focus === "warrior") this.content.scrollTop = 0;
    else target.closest("article")?.scrollIntoView({ block: "nearest" });
  }

  private book(job: Career) {
    this.current = job;
    this.title.textContent = "สกิล" + job.name;
    this.foot(job.tier === 2 ? "ดูสกิลล่วงหน้าได้ทั้ง 8 ท่า · ยังไม่เปิดให้เรียนหรือใช้งาน" : job.from ? "ตัวอย่างสกิลประจำอาชีพ · ยังอยู่ระหว่างออกแบบ"
      : this.deps.select ? "แสดงระดับที่ยืนยันแล้ว · เลือกสกิลเพื่อกลับไปดูรายละเอียดในผังนักรบ" : "สกิลที่เรียนได้หลังเปลี่ยนเป็นนักรบ", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    this.content.scrollTop = 0;
    const directory = el("div", "wc-directory", this.content);
    const side = el("article", "wc-profile", directory);
    profile(side, job);
    const parent = jobs.find(j => j.id === job.from);
    el("div", "wc-parent", side).textContent = "คลาส " + job.tier + (parent ? " · ต่อจาก" + (job.tier === 3 ? "คลาส 2 " : "") + parent.name : "");
    lockSign(side, job.tier, "line");
    el("p", "", side).textContent = this.level(job.tier);
    if (job.tier === 3) el("p", "wc-continuous", side).textContent = "นับเลเวลต่อจากคลาส 2 สายเดิม";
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
        const columns = job.tier === 2 ? 4 : 6;
        const rows = job.tier === 2 ? 4 : 5;
        icon.classList.add(job.tier === 2 ? "wc-warrior-ii" : "wc-advanced");
        icon.style.backgroundPosition = `${(skill.tile % columns) * 100 / (columns - 1)}% ${Math.floor(skill.tile / columns) * 100 / (rows - 1)}%`;
        effect.textContent = skill.effect;
      } else {
        row.dataset.study = skill.id;
        icon.style.backgroundImage = 'url("' + skillArt(skill.id) + '")';
        const select = this.deps.select;
        if (select) button(row, "ดูในผัง  ›", () => { this.close(); select(skill.id); });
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
