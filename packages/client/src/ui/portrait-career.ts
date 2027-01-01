import { button, CareerDialog, lockSign, withLock, type CareerContext } from "./career-dialog.ts";
import { NOT_OPEN_MAP } from "../logic/class-path.ts";
import { el } from "./town-panels.ts";
import "./archer-career.css";

export interface PortraitJob {
  id: string;
  from?: string;
  tier: 1 | 2 | 3;
  name: string;
  english: string;
  branch: string;
  place: string;
  story: string;
  // Align the eye line and soles, independent of hair, headgear and weapon bounds.
  portrait: "contain" | readonly [width: number, height: number, center: number, eye: number, floor: number];
}

interface Path<J extends PortraitJob> {
  title: string;
  jobs: readonly J[];
  label(job: J): string;
  scenery(job: J): string;
  portrait(job: J): string;
}

export class PortraitCareer<J extends PortraitJob> extends CareerDialog<J> {
  constructor(host: HTMLElement, context: CareerContext, private readonly path: Path<J>) {
    super(host, context, path.title);
  }

  private cover(parent: HTMLElement, job: J) {
    parent.dataset.career = job.id;
    parent.dataset.branch = job.branch;
    const scene = el("div", "ac-cover", parent);
    scene.setAttribute("aria-hidden", "true");
    scene.style.backgroundImage = 'url("' + this.path.scenery(job) + '")';
    const hero = el("img", "", scene);
    hero.alt = "";
    hero.draggable = false;
    hero.src = this.path.portrait(job);
    // Wide, tightly packed poses use both bounds to keep weapon tips in frame.
    if (job.portrait === "contain") {
      scene.classList.add("ac-fit");
      return scene;
    }
    const [width, height, center, eye, floor] = job.portrait;
    const scale = 51 / (floor - eye);
    hero.style.height = height * scale + "%";
    hero.style.bottom = (6.5 - (height - floor) * scale) + "%";
    hero.style.transform = "translateX(-" + 100 * center / width + "%)";
    return scene;
  }

  protected map(focus: J["id"] = this.path.jobs[0]!.id) {
    this.current = undefined;
    this.title.textContent = this.path.title;
    this.foot(this.context.advance ? "เลือกสายถาวรเมื่อเลเวลตัวละครและอาชีพถึง 50 · ดูรายละเอียดก่อนยืนยัน" : "เลือกตัวละครเพื่อดูภาพเต็ม · " + NOT_OPEN_MAP, "กลับสู่ผังสกิล", true);
    this.content.replaceChildren();
    const map = el("div", "wc-map ac-map", this.content);
    for (const tier of [1, 2, 3]) {
      const head = el("div", "wc-tier", map);
      head.textContent = "คลาส " + tier;
      if (!this.context.advance || tier !== 2) lockSign(head, tier);
    }
    for (const job of this.path.jobs) {
      const card = el("article", "ac-card", map);
      card.dataset.tier = String(job.tier);
      const offer = this.context.advance && job.tier === 2;
      const cover = this.cover(card, job);
      if (!offer) lockSign(cover, job.tier);
      const body = el("div", "ac-label", card);
      el("small", "", body).textContent = this.path.label(job);
      el("h3", "", body).textContent = job.name;
      el("strong", "", body).textContent = job.english;
      const tag = el("span", "wc-mobile-tier", body);
      tag.textContent = "คลาส " + job.tier;
      if (!offer) lockSign(tag, job.tier);
      const show = button(body, "ดูตัวละคร　›", () => this.detail(job));
      show.setAttribute("aria-label", offer ? "ดูและเลือก " + job.english : withLock("ดู" + job.name + " " + job.english + " คลาส " + job.tier, job.tier));
    }
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + focus + '"] button')!;
    target.focus({ preventScroll: true });
    target.closest("article")?.scrollIntoView({ block: "nearest" });
  }

  private detail(job: J) {
    this.current = job;
    this.title.textContent = this.path.title + "　·　คลาส " + job.tier;
    this.foot("ดูเส้นทางอาชีพได้โดยไม่เปลี่ยนคลาสของตัวละคร", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    const page = el("article", "ac-page", this.content);
    const offer = job.tier === 2 && this.context.advance;
    const cover = this.cover(page, job);
    if (!offer) lockSign(cover, job.tier);
    const bio = el("div", "ac-info", page);
    el("small", "", bio).textContent = this.path.label(job) + "　/　คลาส " + job.tier;
    el("h3", "", bio).textContent = job.name;
    el("strong", "", bio).textContent = job.english;
    if (!offer) lockSign(bio, job.tier, "line");
    else {
      const ready = (this.context.player()?.level ?? 0) >= 50 && (this.context.growth()?.jobLevel ?? 0) >= 50;
      const choose = button(bio, ready ? "ยืนยันเลือกสายนี้ถาวร" : "ต้องมี Lv. 50 และ Job Lv. 50", () => offer(job.id,job.name));
      choose.style.cssText = "display:block;margin-top:12px;padding:6px 18px";
      choose.disabled = !ready;
      this.foot("เลือกได้เพียงสายเดียว · เปลี่ยนกลับไม่ได้", "กลับสู่เส้นทางอาชีพ");
    }
    el("h4", "", bio).textContent = job.place;
    el("p", "", bio).textContent = job.story;
    const links = el("div", "ac-links", bio);
    for (const other of this.path.jobs) {
      if (other.from !== job.id && job.from !== other.id) continue;
      const label = (other.id === job.from ? "ย้อนดู" : "ดูต่อ") + "คลาส " + other.tier;
      const next = button(links, "", () => this.detail(other));
      this.cover(next, other);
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
