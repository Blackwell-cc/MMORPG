import { CareerDialog, button, type CareerContext } from "./career-dialog.ts";
import { firstClassNote, type PathJob } from "../logic/class-path.ts";
import { el } from "./town-panels.ts";
import "./archer-career.css";
import "./mage-career.css";

type JobId = "mage" | "frostfire" | "frostfire-archmage" | "thunderstone" | "skyshatter";
interface MageJob extends PathJob {
  id: JobId;
  branch: "academy" | "frostfire" | "thunderstone";
  text: string;
  // Coordinates in the 512 × 512 transparent image, measured from the same
  // eye line and boot baseline as the Archer career portraits.
  portrait: [center: number, eye: number, floor: number];
}

const jobs: MageJob[] = [
  { id: "mage", tier: 1, branch: "academy", name: "นักเวท", english: "Mage", portrait: [256, 204, 480],
    text: "ฝึกใช้คทาและตำราเวท ควบคุมพลังไฟ น้ำแข็ง สายฟ้า และดิน ก่อนเลือกสายเชี่ยวชาญ" },
  { id: "frostfire", from: "mage", tier: 2, branch: "frostfire", name: "จอมเวทเพลิงเหมันต์", english: "Frostfire Mage", portrait: [225, 176, 445],
    text: "ผสานพลังไฟและน้ำแข็ง เน้นคอมโบเวทและกวาดศัตรูเป็นกลุ่ม" },
  { id: "frostfire-archmage", from: "frostfire", tier: 3, branch: "frostfire", name: "จ้าวเวทอัคคีเหมันต์", english: "Frostfire Archmage", portrait: [225, 177, 448],
    text: "เชี่ยวชาญเพลิงและเหมันต์ขั้นสูง ต่อยอดคอมโบและพลังทำลายล้างเป็นวงกว้าง" },
  { id: "thunderstone", from: "mage", tier: 2, branch: "thunderstone", name: "จอมเวทอัสนีพิภพ", english: "Thunderstone Mage", portrait: [256, 165, 450],
    text: "ผสานสายฟ้าและดิน เน้นควบคุมสนามและโจมตีจุดอ่อนด้วยพลังเวท" },
  { id: "skyshatter", from: "thunderstone", tier: 3, branch: "thunderstone", name: "จ้าวเวททลายฟ้าดิน", english: "Skyshatter Archmage", portrait: [246, 165, 449],
    text: "เชี่ยวชาญอัสนีและพิภพขั้นสูง ต่อยอดแรงปะทะ การควบคุมพื้นที่ และการโจมตีรุนแรง" },
];

export const MAGE_PATH: readonly PathJob[] = jobs.map(({ id, tier, name, english, from, text }) =>
  ({ id, tier, name, english, ...(from ? { from } : {}), text }));
const art = (import.meta.env?.BASE_URL ?? "/") + "art/mage-career/";
const portrait = (id: JobId) => art + id + ".webp?v=8";
const scenery = (id: JobId) => art + id + "-scene.webp?v=8";
export const MAGE_CAREER_PICTURES = [...jobs.map(job => portrait(job.id)), ...jobs.map(job => scenery(job.id))];
const title = "เส้นทางอาชีพนักเวท";
const branches = { frostfire: "สายเพลิงเหมันต์", thunderstone: "สายอัสนีพิภพ" };

function cover(parent: HTMLElement, job: MageJob) {
  parent.dataset.career = job.id;
  parent.dataset.branch = job.branch;
  const frame = el("div", "ac-cover mc-cover", parent);
  frame.setAttribute("aria-hidden", "true");
  frame.style.backgroundImage = 'url("' + scenery(job.id) + '")';
  const hero = el("img", "", frame);
  hero.alt = "";
  hero.draggable = false;
  hero.src = portrait(job.id);
  const [center, eye, floor] = job.portrait;
  const scale = 51 / (floor - eye);
  hero.style.height = 512 * scale + "%";
  hero.style.bottom = (6.5 - (512 - floor) * scale) + "%";
  hero.style.transform = "translateX(-" + 100 * center / 512 + "%)";
}

export class MageCareer extends CareerDialog<MageJob> {
  constructor(host: HTMLElement, private readonly deps: CareerContext) {
    super(host, deps, title);
  }

  private branch(job: MageJob) {
    return job.branch === "academy" ? firstClassNote(this.deps.growth()?.jobId, "mage") : branches[job.branch];
  }

  protected map(focus: JobId = "mage") {
    this.current = undefined;
    this.title.textContent = title;
    this.foot("เลือกตัวละครเพื่อดูภาพและเส้นทางของแต่ละสาย", "กลับสู่ผังสกิล", true);
    this.content.replaceChildren();
    const map = el("div", "wc-map ac-map mc-map", this.content);
    for (const tier of [1, 2, 3]) el("div", "wc-tier", map).textContent = "คลาส " + tier;
    for (const job of jobs) {
      const card = el("article", "ac-card", map);
      card.dataset.tier = String(job.tier);
      cover(card, job);
      const label = el("div", "ac-label", card);
      el("small", "", label).textContent = this.branch(job);
      el("h3", "", label).textContent = job.name;
      el("strong", "", label).textContent = job.english;
      el("span", "wc-mobile-tier", label).textContent = "คลาส " + job.tier;
      const show = button(label, "ดูตัวละคร　›", () => this.detail(job));
      show.setAttribute("aria-label", "ดู" + job.name + " " + job.english + " คลาส " + job.tier);
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    target.closest("article")?.scrollIntoView({ block: "nearest" });
  }

  private detail(job: MageJob) {
    this.current = job;
    this.title.textContent = title + "　·　คลาส " + job.tier;
    this.foot(job.tier === 1 ? "ชุดตัวอย่างของนักเวท" : "แนวทางอาชีพขั้นสูง · สกิลอยู่ระหว่างออกแบบ", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    const page = el("article", "ac-page mc-page", this.content);
    cover(page, job);
    const bio = el("div", "ac-info", page);
    el("small", "", bio).textContent = this.branch(job) + "　/　คลาส " + job.tier;
    el("h3", "", bio).textContent = job.name;
    el("strong", "", bio).textContent = job.english;
    el("p", "", bio).textContent = job.text;
    const links = el("div", "ac-links", bio);
    for (const other of jobs) {
      if (other.from !== job.id && job.from !== other.id) continue;
      const direction = (other.id === job.from ? "ย้อนดู" : "ดูต่อ") + "คลาส " + other.tier;
      const next = button(links, "", () => this.detail(other));
      cover(next, other);
      const caption = el("span", "", next);
      el("small", "", caption).textContent = direction;
      el("b", "", caption).textContent = other.name;
      el("strong", "", caption).textContent = other.english;
      next.setAttribute("aria-label", direction + " " + other.english);
    }
    this.content.scrollTop = 0;
    this.focusBack();
  }
}
