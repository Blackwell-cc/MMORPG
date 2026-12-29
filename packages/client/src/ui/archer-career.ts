import { button, CareerDialog, lockSign, withLock, type CareerContext } from "./career-dialog.ts";
import { el } from "./town-panels.ts";
import "./archer-career.css";
import { NOT_OPEN_MAP, firstClassNote, type PathJob } from "../logic/class-path.ts";

type JobId = "archer" | "drake" | "dragonbane" | "nightstalker" | "eclipse";
interface Job {
  id: JobId;
  from?: JobId;
  tier: 1 | 2 | 3;
  name: string;
  english: string;
  branch: "forest" | "dragon" | "night";
  place: string;
  story: string;
  // Source coordinates of the approved portraits. Align the eye line and soles, not the hood.
  portrait: [width: number, height: number, center: number, eye: number, floor: number];
}

const jobs: Job[] = [
  {
    id: "archer", tier: 1, branch: "forest", name: "นักธนู", english: "Archer",
    place: "ชายป่าแสงอรุณ",
    story: "จากชายป่าที่ฝึกฟังเสียงลม นักธนูเลือกตามรอยเกล็ดมังกรขึ้นสู่ยอดเขา หรือแกะรอยเงาจันทร์เข้าไปในป่าลึก",
    portrait: [500, 520, 252, 193, 492],
  },
  {
    id: "drake", from: "archer", tier: 2, branch: "dragon", name: "พรานเกล็ดมังกร", english: "Drake Ranger",
    place: "หุบผามังกร",
    story: "พรานบนสันผาอ่านทิศลมจากเงาปีกเหนือหุบเขา เขาสวมเกราะเกล็ดสีน้ำเงินและประดับบ่าด้วยกะโหลกมังกรสีงาช้าง",
    portrait: [1254, 1254, 628, 463, 1187],
  },
  {
    id: "dragonbane", from: "drake", tier: 3, branch: "dragon", name: "จ้าวศรพิฆาตมังกร", english: "Dragonbane",
    place: "ยอดเขามังกรฟ้า",
    story: "เหนือทะเลเมฆ มังกรฟ้าขดตัวตามกระแสลม แสงจากดวงตาของมันสะท้อนบนเกราะบ่าและทอดยาวตลอดสายธนู",
    portrait: [1229, 1280, 620, 455, 1185],
  },
  {
    id: "nightstalker", from: "archer", tier: 2, branch: "night", name: "พรานรัตติกาล", english: "Nightstalker",
    place: "ป่าจันทร์เสี้ยว",
    story: "ใต้เงาปราสาท พรานในฮู้ดขลิบเงินกลืนไปกับกิ่งไม้ เหลือเพียงชายผ้าสีแดงที่ไหวปะปนกับใบเมเปิล",
    portrait: [1229, 1280, 611, 454, 1180],
  },
  {
    id: "eclipse", from: "nightstalker", tier: 3, branch: "night", name: "จ้าวศรสุริยคราส", english: "Eclipse Hunter",
    place: "วิหารสุริยคราส",
    story: "ยามแสงสุดท้ายลับขอบดวงอาทิตย์ พรานรัตติกาลปลดฮู้ดออก เผยตราสุริยคราสสีทองที่เข้าคู่กับคันธนูและผ้าคลุมขนนกดำ",
    portrait: [1254, 1254, 635, 461, 1190],
  },
];
/** (G5.84) ข้อมูลสายนักธนูให้หน้าเส้นทางอาชีพของ Novice (ui/class-path-page.ts) · คำอธิบาย = story เดิม */
export const ARCHER_PATH: readonly PathJob[] = jobs.map((j) => ({ id: j.id, name: j.name, english: j.english, tier: j.tier, ...(j.from ? { from: j.from } : {}), text: j.story }));
const paths = { dragon: "สายมังกร", night: "สายรัตติกาล" };
const title = "เส้นทางอาชีพนักธนู";
const art = (import.meta.env?.BASE_URL ?? "/") + "art/archer-career/";
const scenery = (tier: number) => art + (tier === 1 ? "woodland" : "kingdoms") + ".webp?v=5";
/** (G5.90) ภาพของหน้านี้ โหลดล่วงหน้าตอนเควสเลือกอาชีพเปิด */
export const ARCHER_CAREER_PICTURES = [scenery(1), scenery(2), ...jobs.map((j) => art + j.id + ".webp")];

function cover(parent: HTMLElement, job: Job) {
  parent.dataset.career = job.id;
  parent.dataset.branch = job.branch;
  const scene = el("div", "ac-cover", parent);
  scene.setAttribute("aria-hidden", "true");
  scene.style.backgroundImage = 'url("' + scenery(job.tier) + '")';
  const [width, height, center, eye, floor] = job.portrait;
  const hero = el("img", "", scene);
  hero.alt = "";
  hero.draggable = false;
  hero.src = art + job.id + ".webp";
  const scale = 51 / (floor - eye);
  hero.style.height = height * scale + "%";
  hero.style.bottom = (6.5 - (height - floor) * scale) + "%";
  hero.style.transform = "translateX(-" + 100 * center / width + "%)";
  return scene;
}

export class ArcherCareer extends CareerDialog<Job> {
  constructor(host: HTMLElement, private readonly deps: CareerContext) {
    super(host, deps, title);
  }

  private place(job: Job) {
    return job.branch === "forest" ? firstClassNote(this.deps.growth()?.jobId, "archer") : paths[job.branch];
  }

  protected map(focus: JobId = "archer") {
    this.current = undefined;
    this.title.textContent = title;
    this.foot("เลือกตัวละครเพื่อดูภาพเต็ม · " + NOT_OPEN_MAP, "กลับสู่ผังสกิล", true);
    this.content.replaceChildren();
    const map = el("div", "wc-map ac-map", this.content);
    for (const tier of [1, 2, 3]) {
      const head = el("div", "wc-tier", map);
      head.textContent = "คลาส " + tier;
      lockSign(head, tier);
    }
    for (const job of jobs) {
      const card = el("article", "ac-card", map);
      card.dataset.tier = String(job.tier);
      lockSign(cover(card, job), job.tier);
      const body = el("div", "ac-label", card);
      el("small", "", body).textContent = this.place(job);
      el("h3", "", body).textContent = job.name;
      el("strong", "", body).textContent = job.english;
      const tag = el("span", "wc-mobile-tier", body);
      tag.textContent = "คลาส " + job.tier;
      lockSign(tag, job.tier);
      const show = button(body, "ดูตัวละคร　›", () => this.detail(job));
      show.setAttribute("aria-label", withLock("ดู" + job.name + " " + job.english + " คลาส " + job.tier, job.tier));
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    target.closest("article")?.scrollIntoView({ block: "nearest" });
  }

  private detail(job: Job) {
    this.current = job;
    this.title.textContent = title + "　·　คลาส " + job.tier;
    this.foot("ดูเส้นทางอาชีพได้โดยไม่เปลี่ยนคลาสของตัวละคร", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    const page = el("article", "ac-page", this.content);
    lockSign(cover(page, job), job.tier);
    const bio = el("div", "ac-info", page);
    el("small", "", bio).textContent = this.place(job) + "　/　คลาส " + job.tier;
    el("h3", "", bio).textContent = job.name;
    el("strong", "", bio).textContent = job.english;
    lockSign(bio, job.tier, "line");
    el("h4", "", bio).textContent = job.place;
    el("p", "", bio).textContent = job.story;
    const links = el("div", "ac-links", bio);
    for (const other of jobs) {
      if (other.from !== job.id && job.from !== other.id) continue;
      const label = (other.id === job.from ? "ย้อนดู" : "ดูต่อ") + "คลาส " + other.tier;
      const next = button(links, "", () => this.detail(other));
      cover(next, other);
      const caption = el("span", "", next);
      el("small", "", caption).textContent = label;
      el("b", "", caption).textContent = other.name;
      el("strong", "", caption).textContent = other.english;
      next.setAttribute("aria-label", withLock(label + " " + other.english, other.tier));
    }
    this.content.scrollTop = 0;
    this.focusBack();
  }
}
