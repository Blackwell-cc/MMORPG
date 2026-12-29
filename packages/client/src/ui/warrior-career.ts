import { CareerDialog, button, lockSign, withLock, type CareerContext } from "./career-dialog.ts";
import "./archer-career.css";
import { el } from "./town-panels.ts";
// G5.24 · V52 แบบ A และสมุด V53 แยกการดูข้อมูลออกจากการเปลี่ยนอาชีพและการใช้แต้ม
import { SKILLS, type SkillKind } from "@upclass/shared/data/growth.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { PORTRAIT_KEY } from "./warrior-career-style.ts";
import { rankOf } from "../logic/skill-tree.ts";
import { advancedSkills } from "./warrior-career-data.ts";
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
  { id: "blade", name: "อัศวินคมดาบ", english: "Blade Knight", tier: 2, from: "warrior", role: "โจมตีต่อเนื่อง", summary: "พุ่งตัดแนวศัตรูแล้วหมุนดาบกวาดฝูง ต่อคอมโบได้ขณะเคลื่อนที่" },
  { id: "master", name: "จ้าวคมดาบ", english: "Swordmaster", tier: 3, from: "blade", role: "ปิดฉากรวดเร็ว", summary: "ใช้คมคู่ฟันรัวทั่วแนวหน้า แล้วปิดฉากศัตรูเลือดหนาด้วยการโจมตีหนัก" },
  { id: "paladin", name: "พาลาดิน", english: "Paladin", tier: 2, from: "warrior", role: "แนวหน้าป้องกัน", summary: "ดึงศัตรูเข้าหาตัว ยกโล่รับแรงปะทะ แล้วกวาดทั้งฝูงด้วยคมแสง" },
  { id: "royal", name: "พาลาดินหลวง", english: "Royal Paladin", tier: 3, from: "paladin", role: "พิทักษ์ปาร์ตี้", summary: "ยืนรับแรงโจมตีแทนเพื่อน รวบศัตรูไว้ในวงแล้วปล่อยแสงกวาดล้าง" },
];
/** (G5.84) ข้อมูลสายนักรบให้หน้าเส้นทางอาชีพของ Novice (ui/class-path-page.ts) */
export const WARRIOR_PATH: readonly PathJob[] = jobs.map((j) => ({ id: j.id, name: j.name, english: j.english, tier: j.tier, ...(j.from ? { from: j.from } : {}), text: j.summary }));
// เงื่อนไขตัวอย่าง V52 เท่านั้น ไม่ใช่เกณฑ์อนุมัติเลื่อนอาชีพของเซิร์ฟเวอร์
const levels = ["", "", "ตัวละคร Lv. 50 · อาชีพ Lv. 50", "ตัวละคร Lv. 80 · อาชีพ Lv. 50"];
const filters = { all: "ทั้งหมด", active: "กดใช้", buff: "บัฟ", passive: "ติดตัว" };
interface CareerDeps extends CareerContext {
  effect(id: string, rank: number): string;
  /** กดสกิลคลาส 1 ในสมุด = ดูในผังสกิล · ไม่มี (หน้าเลือกอาชีพ) = ไม่มีปุ่ม */
  select?(id: string): void;
}

let keyed = false;
/** โหลดตัวกรองพื้นเขียว (667 ไบต์) ไว้ก่อนเปิดหน้า: เบราว์เซอร์เก็บไว้ตราบที่ยังมีชิ้นในหน้าใช้อยู่ (ชิ้นขนาด 0 มองไม่เห็น) */
function warmKey() {
  if (keyed) return;
  keyed = true;
  const probe = el("i", "", document.body);
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;pointer-events:none;filter:" + PORTRAIT_KEY;
}

function cover(parent: HTMLElement, job: Career) {
  parent.dataset.career = job.id;
  const scene = el("div", "ac-cover", parent);
  scene.setAttribute("aria-hidden", "true");
  el("div", "wc-face", scene);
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
    warmKey();
  }

  private level(tier: 1 | 2 | 3) {
    return tier === 1 ? firstClassNote(this.deps.growth()?.jobId, "warrior") : levels[tier]!;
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
      const blade = job.id === "blade" || job.id === "master";
      el("small", "", body).textContent = job.tier === 1 ? this.level(1) : blade ? "สายคมดาบ" : "สายพิทักษ์";
      el("h3", "", body).textContent = job.name;
      el("strong", "", body).textContent = job.english;
      const tag = el("span", "wc-mobile-tier", body);
      tag.textContent = "คลาส " + job.tier;
      lockSign(tag, job.tier);
      const view = button(body, "ดูสกิลทั้งหมด   ›", () => this.book(job));
      view.setAttribute("aria-label", withLock("ดูสกิลทั้งหมดของ" + job.name, job.tier));
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    target.closest("article")?.scrollIntoView({ block: "nearest" });
  }

  private book(job: Career) {
    this.current = job;
    this.title.textContent = "สกิล" + job.name;
    this.foot(job.from ? "ตัวอย่างสกิลประจำอาชีพ · ยังอยู่ระหว่างออกแบบ"
      : this.deps.select ? "แสดงระดับที่ยืนยันแล้ว · เลือกสกิลเพื่อกลับไปดูรายละเอียดในผังนักรบ" : "สกิลที่เรียนได้หลังเปลี่ยนเป็นนักรบ", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    this.content.scrollTop = 0;
    const directory = el("div", "wc-directory", this.content);
    const side = el("article", "wc-profile", directory);
    profile(side, job);
    const parent = jobs.find(j => j.id === job.from);
    el("div", "wc-parent", side).textContent = "คลาส " + job.tier + (parent ? " · ต่อจาก" + parent.name : "");
    lockSign(side, job.tier, "line");
    el("p", "", side).textContent = this.level(job.tier);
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
